
const { dbGet, dbRun } = require("../middlewares_helpers/sqlite3_helpers");
const bcrypt = require("bcryptjs");
const { success, fail, errorResponse } = require("../middlewares_helpers/http_helpers");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Mengambil profil berdasarkan akun yang sedang login
const get = async (req, res) => {
  try {
    const user = await dbGet(
      "SELECT id, name, email, phone, role FROM users WHERE id = ?",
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

// Memperbarui profil akun yang sedang login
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
      "UPDATE users SET name = ?, email = ?, phone = ? WHERE id = ?",
      [name, email, phone, req.user.id]
    );

    const user = await dbGet(
      "SELECT id, name, email, phone, role FROM users WHERE id = ?",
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

const updatePassword = async (req,res) => {
  const currentPassword=String(req.body.current_password||'');
  const newPassword=String(req.body.new_password||'');
  if(newPassword.length<8) return fail(res,400,'Password baru minimal 8 karakter.');
  try {
    const user=await dbGet('SELECT password FROM users WHERE id = ?',[req.user.id]);
    if(!user || !(await bcrypt.compare(currentPassword,user.password))) return fail(res,400,'Password saat ini tidak sesuai.');
    const hash=await bcrypt.hash(newPassword,10);
    await dbRun('UPDATE users SET password = ? WHERE id = ?',[hash,req.user.id]);
    success(res,200,'Password berhasil diperbarui.',null);
  } catch(error){errorResponse(res,error)}
};
module.exports = { get, update, updatePassword };
