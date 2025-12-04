const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const db = require("../db"); // gunakan koneksi pool global dari src/db.js

// ======================
// HALAMAN LOGIN
// ======================
router.get("/login", (req, res) => {
  res.render("login", { title: "Login" });
});

// ======================
// REDIRECT ROOT → LOGIN
// ======================
router.get("/", (req, res) => {
  res.redirect("/login");
});

// ======================
// PROSES LOGIN
// ======================
router.post("/login", async (req, res) => {
  const username = req.body.username?.trim();
  const password = req.body.password?.trim();

  if (!username || !password) {
    return res.send("⚠️ Username dan password wajib diisi!");
  }

  try {
    const [rows] = await db.query("SELECT * FROM users WHERE username = ?", [username]);
    if (rows.length === 0) {
      return res.send("❌ Login gagal: username tidak ditemukan!");
    }

    const user = rows[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.send("❌ Login gagal: password salah!");
    }

    // ✅ Simpan ke session
    req.session.user = {
      id: user.id,
      username: user.username,
      role: user.role,
    };

    console.log(`✅ Login sukses oleh ${user.username} (${user.role})`);
    res.redirect("/context");
  } catch (error) {
    console.error("❌ Error saat login:", error);
    res.status(500).send("Terjadi kesalahan server");
  }
});

// ======================
// LOGOUT
// ======================
router.get("/logout", (req, res) => {
  req.session.destroy(() => {
    res.redirect("/login");
  });
});

module.exports = router;
