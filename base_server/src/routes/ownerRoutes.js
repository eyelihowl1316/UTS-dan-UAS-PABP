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

router.get("/bank-accounts", authorize("owner"), async (req,res)=>{
 try{const rows=await dbAll("SELECT * FROM bank_accounts ORDER BY id DESC");res.json({success:true,message:"OK",data:rows})}
 catch(e){res.status(500).json({success:false,message:"Gagal mengambil rekening"})}
});
router.post("/bank-accounts", authorize("owner"), async (req,res)=>{
 const bank_name=String(req.body.bank_name||"").trim(),account_number=String(req.body.account_number||"").trim(),account_holder=String(req.body.account_holder||"").trim();
 if(!bank_name||!account_number||!account_holder)return res.status(400).json({success:false,message:"Semua data rekening wajib diisi."});
 try{const r=await dbRun("INSERT INTO bank_accounts(bank_name,account_number,account_holder,active) VALUES(?,?,?,1)",[bank_name,account_number,account_holder]);const row=await dbGet("SELECT * FROM bank_accounts WHERE id=?",[r.lastID]);res.status(201).json({success:true,message:"Rekening ditambahkan",data:row})}
 catch(e){res.status(500).json({success:false,message:"Gagal menambahkan rekening"})}
});
router.delete("/bank-accounts/:id", authorize("owner"), async (req,res)=>{
 try{const r=await dbRun("UPDATE bank_accounts SET active=0 WHERE id=?",[Number(req.params.id)]);if(!r.changes)return res.status(404).json({success:false,message:"Rekening tidak ditemukan"});res.json({success:true,message:"Rekening dinonaktifkan",data:null})}
 catch(e){res.status(500).json({success:false,message:"Gagal menonaktifkan rekening"})}
});
module.exports = router;
