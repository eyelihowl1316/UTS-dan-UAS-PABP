const express = require("express");
const bcrypt = require("bcryptjs");
const authorize = require("../middlewares_helpers/authorize");
const {dbRun, dbGet,dbAll,} = require("../middlewares_helpers/sqlite3_helpers");

const router = express.Router();

router.get("/admins", authorize("owner"), async (req, res) => {
    try {
        const rows = await dbAll(
            "SELECT id, name, email, role, created_at FROM users WHERE role = 'admin' ORDER BY created_at DESC",
        );
        res.json({ success: true, message: "OK", data: rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: "Terjadi kesalahan pada server." });
    }
});

router.post("/admins", authorize("owner"), async (req, res) => {
    try {
        const name = String(req.body.name || "").trim();
        const email = String(req.body.email || "")
        .trim()
        .toLowerCase();
        const password = String(req.body.password || "");

        if (name.length < 2 || password.length < 8 || !email.includes("@")) {
        return res
            .status(400)
            .json({ success: false, message: "Data tidak valid." });
        }

        const existing = await dbGet("SELECT id FROM users WHERE email = ?", [
        email,
        ]);
        if (existing) {
        return res
            .status(409)
            .json({ success: false, message: "Email sudah terdaftar." });
        }

        const hash = await bcrypt.hash(password, 10);
        const result = await dbRun(
            "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, 'admin')",
            [name, email, hash],
        );

        res.status(201).json({
        success: true,
        message: "Admin berhasil dibuat.",
        data: { id: result.lastID, name, email, role: "admin" },
        });
    } catch (err) {
        console.error(err);
        res
        .status(500)
        .json({ success: false, message: "Terjadi kesalahan pada server." });
    }
});

router.delete("/admins/:id", authorize("owner"), async (req, res) => {
    try {
        const id = Number(req.params.id);
        const result = await dbRun(
            "DELETE FROM users WHERE id = ? AND role = 'admin'",
            [id],
        );
        if (!result.changes) {
        return res.status(404).json({ success: false, message: "Admin tidak ditemukan." });
        }
        res.json({ success: true, message: "Admin berhasil dihapus.", data: null });
    } catch (err) {
        console.error(err);
        res
        .status(500)
        .json({ success: false, message: "Terjadi kesalahan pada server." });
    }
});

module.exports = router;
