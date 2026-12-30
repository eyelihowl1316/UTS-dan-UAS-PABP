
const express = require("express");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const { dbRun, dbGet } = require("../middlewares_helpers/sqlite3_helpers");

const router = express.Router();

// Response helper
const reply = (res, status, message) =>
  res.status(status).json({
    success: status < 400,
    message,
    data: null,
    ...(status >= 400 && { error: message }),
  });

// Membuat tabel OTP jika belum tersedia
const ensureTable = () =>
  dbRun(`CREATE TABLE IF NOT EXISTS password_resets (
    email TEXT PRIMARY KEY,
    code_hash TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    created_at INTEGER NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0
  )`);

// POST /api/auth/forgot-password
router.post("/forgot-password", async (req, res) => {
  const message = "Jika email terdaftar, kode sudah dikirim.";

  try {
    const email = String(req.body.email || "")
      .trim()
      .toLowerCase();

    if (!email) {
      return reply(res, 400, "Email wajib diisi.");
    }

    // Pastikan konfigurasi tersedia
    if (!process.env.BREVO_API_KEY || !process.env.MAIL_FROM) {
      console.error("BREVO_API_KEY atau MAIL_FROM belum tersedia.");
      return reply(res, 500, "Konfigurasi email belum lengkap.");
    }

    await ensureTable();

    // Cek user
    const user = await dbGet(
      "SELECT id FROM users WHERE email = ? AND role = 'customer'",
      [email]
    );

    const last = await dbGet(
      "SELECT created_at FROM password_resets WHERE email = ?",
      [email]
    );

    // Cegah email tidak terdaftar dan spam OTP
    if (!user || (last && Date.now() - last.created_at < 60000)) {
      return reply(res, 200, message);
    }

    // Generate OTP 6 digit
    const code = String(crypto.randomInt(100000, 1000000));

    // Simpan OTP dalam bentuk hash
    await dbRun(
      `INSERT OR REPLACE INTO password_resets
      (email, code_hash, expires_at, created_at, attempts)
      VALUES (?, ?, ?, ?, 0)`,
      [
        email,
        await bcrypt.hash(code, 10),
        Date.now() + 10 * 60000,
        Date.now(),
      ]
    );

    // KIRIM EMAIL MELALUI BREVO API
    try {
      const response = await fetch(
        "https://api.brevo.com/v3/smtp/email",
        {
          method: "POST",
          headers: {
            accept: "application/json",
            "api-key": process.env.BREVO_API_KEY,
            "content-type": "application/json",
          },
          body: JSON.stringify({
            sender: {
              name: "MJBCourt",
              email: process.env.MAIL_FROM,
            },
            to: [
              {
                email: email,
              },
            ],
            subject: "Kode Reset Password MJBCourt",
            textContent: `Halo!

Kode verifikasi reset password kamu adalah:

${code}

Kode berlaku selama 10 menit.

Jika kamu tidak meminta reset password, abaikan email ini.

Terima kasih,
MJBCourt`,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(JSON.stringify(result));
      }

      console.log("Email OTP berhasil dikirim melalui Brevo!");
      console.log("Message ID:", result.messageId);

      return reply(res, 200, message);

    } catch (mailErr) {
      console.error("GAGAL MENGIRIM EMAIL BREVO:", mailErr);

      // Hapus OTP jika pengiriman gagal
      await dbRun(
        "DELETE FROM password_resets WHERE email = ?",
        [email]
      );

      return reply(
        res,
        500,
        "Gagal mengirim kode verifikasi ke email."
      );
    }

  } catch (err) {
    console.error("ERROR FORGOT PASSWORD:", err);

    return reply(
      res,
      500,
      "Terjadi kesalahan pada server."
    );
  }
});

// POST /api/auth/reset-password
router.post("/reset-password", async (req, res) => {
  try {
    const email = String(req.body.email || "")
      .trim()
      .toLowerCase();

    const code = String(req.body.code || "").trim();
    const password = String(req.body.password || "");

    if (!email || !code) {
      return reply(res, 400, "Email dan kode wajib diisi.");
    }

    if (!password || password.length < 8) {
      return reply(res, 400, "Password minimal 8 karakter.");
    }

    await ensureTable();

    // Tambah jumlah percobaan verifikasi
    await dbRun(
      "UPDATE password_resets SET attempts = attempts + 1 WHERE email = ?",
      [email]
    );

    const row = await dbGet(
      "SELECT * FROM password_resets WHERE email = ?",
      [email]
    );

    const valid =
      row &&
      row.attempts <= 5 &&
      row.expires_at > Date.now() &&
      (await bcrypt.compare(code, row.code_hash));

    if (!valid) {
      return reply(
        res,
        400,
        "Kode salah atau sudah kedaluwarsa."
      );
    }

    // Update password dengan bcrypt
    await dbRun(
      "UPDATE users SET password = ? WHERE email = ?",
      [await bcrypt.hash(password, 10), email]
    );

    // Hapus OTP setelah berhasil
    await dbRun(
      "DELETE FROM password_resets WHERE email = ?",
      [email]
    );

    console.log("Password berhasil direset:", email);

    return reply(res, 200, "Password berhasil diganti.");

  } catch (err) {
    console.error("ERROR RESET PASSWORD:", err);

    return reply(
      res,
      500,
      "Terjadi kesalahan pada server."
    );
  }
});

module.exports = router;
