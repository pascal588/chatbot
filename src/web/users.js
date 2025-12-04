// src/web/users.js
const express = require("express");
const router = express.Router();
const db = require("../db"); // pakai koneksi database dari src/db.js

// ======================
// HALAMAN UTAMA USERS
// ======================
router.get("/users", (req, res) => {
  res.render("users-index", { title: "Users" });
});

// ======================
// ➕ HALAMAN TAMBAH USER
// ======================
router.get("/users/add", (req, res) => {
  res.render("users-form", {
    user: {},
    title: "Tambah User",
  });
});

// ======================
// ✏️ HALAMAN EDIT USER
// ======================
router.get("/users/edit/:id", (req, res) => {
  res.render("users-form", {
    user: null,    // atau bisa dihapus
    title: "Edit User",
  });
});


module.exports = router;
