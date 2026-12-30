
const {
  dbGet,
  dbRun,
} = require("../middlewares_helpers/sqlite3_helpers");

const bcrypt = require("bcryptjs");
const fs = require("fs");
const path = require("path");

const {
  success,
  fail,
  errorResponse,
} = require("../middlewares_helpers/http_helpers");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const get = async (req, res) => {
  try {
    const user = await dbGet(
      `SELECT id, name, email, phone, role, profile_image
       FROM users WHERE id = ?`,
      [req.user.id]
    );

    if (!user) {
      return fail(res, 404, "Pengguna tidak ditemukan.");
    }

    return success(res, 200, "Profil berhasil diambil.", user);
  } catch (error) {
    errorResponse(res, error);
  }
};

const update = async (req, res) => {
  const name = String(req.body.name || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();
  const phone = String(req.body.phone || "").trim();

  if (name.length < 2) {
    return fail(res, 400, "Nama minimal 2 karakter.");
  }

  if (!EMAIL_RE.test(email)) {
    return fail(res, 400, "Alamat email tidak valid.");
  }

  try {
    await dbRun(
      `UPDATE users
       SET name = ?, email = ?, phone = ?
       WHERE id = ?`,
      [name, email, phone, req.user.id]
    );

    const user = await dbGet(
      `SELECT id, name, email, phone, role, profile_image
       FROM users WHERE id = ?`,
      [req.user.id]
    );

    if (!user) {
      return fail(res, 404, "Pengguna tidak ditemukan.");
    }

    return success(res, 200, "Profil berhasil diperbarui.", user);
  } catch (error) {
    if (error.code === "SQLITE_CONSTRAINT") {
      return fail(res, 409, "Email sudah digunakan oleh akun lain.");
    }

    errorResponse(res, error);
  }
};

// Upload foto profil
const uploadPhoto = async (req, res) => {
  if (!req.file) {
    return fail(res, 400, "Silakan pilih foto terlebih dahulu.");
  }

  try {
    const user = await dbGet(
      "SELECT profile_image FROM users WHERE id = ?",
      [req.user.id]
    );

    if (!user) {
      fs.unlinkSync(req.file.path);
      return fail(res, 404, "Pengguna tidak ditemukan.");
    }

    const imagePath = `/uploads/profiles/${req.file.filename}`;

    await dbRun(
      "UPDATE users SET profile_image = ? WHERE id = ?",
      [imagePath, req.user.id]
    );

    // Hapus foto lama setelah foto baru berhasil disimpan
    if (user.profile_image) {
      const oldFilename = path.basename(user.profile_image);

      const oldPath = path.resolve(
        __dirname,
        "../../uploads/profiles",
        oldFilename
      );

      if (fs.existsSync(oldPath)) {
        fs.unlinkSync(oldPath);
      }
    }

    return success(
      res,
      200,
      "Foto profil berhasil diperbarui.",
      {
        profile_image: imagePath,
      }
    );
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    errorResponse(res, error);
  }
};

const updatePassword = async (req, res) => {
  const currentPassword = String(
    req.body.current_password || ""
  );

  const newPassword = String(
    req.body.new_password || ""
  );

  if (!currentPassword) {
    return fail(res, 400, "Password saat ini wajib diisi.");
  }

  if (newPassword.length < 8) {
    return fail(res, 400, "Password baru minimal 8 karakter.");
  }

  try {
    const user = await dbGet(
      "SELECT password FROM users WHERE id = ?",
      [req.user.id]
    );

    if (
      !user ||
      !(await bcrypt.compare(currentPassword, user.password))
    ) {
      return fail(res, 400, "Password saat ini tidak sesuai.");
    }

    const hash = await bcrypt.hash(newPassword, 10);

    await dbRun(
      "UPDATE users SET password = ? WHERE id = ?",
      [hash, req.user.id]
    );

    return success(
      res,
      200,
      "Password berhasil diperbarui.",
      null
    );
  } catch (error) {
    errorResponse(res, error);
  }
};

module.exports = {
  get,
  update,
  uploadPhoto,
  updatePassword,
};
