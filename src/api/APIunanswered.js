// src/api/APIunanswered.js
const express = require("express");
const router = express.Router();
const mysql = require("mysql2/promise");
require("dotenv").config();

// buat koneksi pool (boleh nanti diganti import db pool global)
const db = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
});

// ===============================
// GET /api/unanswered
// ===============================
router.get("/unanswered", async (req, res) => {
  try {
    const departemen = req.query.departemen || "Semua";

    let query = "SELECT * FROM unanswered_messages";
    let params = [];

    if (departemen !== "Semua") {
      query += " WHERE departemen = ?";
      params.push(departemen);
    }

    query += " ORDER BY created_at DESC";

    const [rows] = await db.query(query, params);
    res.json({
      success: true,
      departemen,
      count: rows.length,
      data: rows,
    });

  } catch (err) {
    console.error("❌ Gagal ambil data unanswered_messages:", err.message);
    res.status(500).json({
      success: false,
      message: "Terjadi kesalahan saat mengambil data.",
    });
  }
});

module.exports = router;
