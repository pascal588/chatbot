// src/api/APIusers.js
const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("../db"); // koneksi DB yang tadi kamu buat
const router = express.Router();

// ======================
// API CRUD UNTUK USERS
// ======================

// 🔹 Ambil semua user
router.get("/users", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM users ORDER BY id DESC");
    res.json({ success: true, users: rows });
  } catch (err) {
    console.error("❌ Gagal ambil users:", err);
    res.status(500).json({ success: false, message: "Gagal mengambil data users" });
  }
});

// 🔹 Ambil satu user berdasarkan ID
router.get("/users/:id", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM users WHERE id = ?", [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: "User tidak ditemukan" });
    }
    res.json({ success: true, user: rows[0] });
  } catch (err) {
    console.error("❌ Gagal ambil user:", err);
    res.status(500).json({ success: false, message: "Gagal mengambil user" });
  }
});

// 🔹 Tambah user baru
router.post("/users", async (req, res) => {
  try {
    const { username, password, role } = req.body;

    if (!username || !password) {
      return res.status(400).json({ success: false, message: "Username dan password wajib diisi" });
    }

    const hashed = await bcrypt.hash(password, 10);
    await db.query(
      "INSERT INTO users (username, password, role) VALUES (?, ?, ?)",
      [username, hashed, role || "user"]
    );

    res.json({ success: true, message: "✅ User berhasil ditambahkan" });
  } catch (err) {
    console.error("❌ Gagal tambah user:", err);
    res.status(500).json({ success: false, message: "Gagal menambahkan user" });
  }
});

// 🔹 Update user
router.put("/users/:id", async (req, res) => {
  try {
    const { username, password, role } = req.body;

    if (!username) {
      return res.status(400).json({ success: false, message: "Username wajib diisi" });
    }

    if (password && password.trim() !== "") {
      const hashed = await bcrypt.hash(password, 10);
      await db.query(
        "UPDATE users SET username = ?, password = ?, role = ? WHERE id = ?",
        [username, hashed, role, req.params.id]
      );
    } else {
      await db.query(
        "UPDATE users SET username = ?, role = ? WHERE id = ?",
        [username, role, req.params.id]
      );
    }

    res.json({ success: true, message: "✅ User berhasil diperbarui" });
  } catch (err) {
    console.error("❌ Gagal update user:", err);
    res.status(500).json({ success: false, message: "Gagal memperbarui user" });
  }
});

// 🔹 Hapus user
router.delete("/users/:id", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM users WHERE id = ?", [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: "User tidak ditemukan" });
    }

    await db.query("DELETE FROM users WHERE id = ?", [req.params.id]);
    res.json({ success: true, message: "🗑️ User berhasil dihapus" });
  } catch (err) {
    console.error("❌ Gagal hapus user:", err);
    res.status(500).json({ success: false, message: "Gagal menghapus user" });
  }
});

// ✅ Export router agar bisa digunakan di app.js
module.exports = router;
