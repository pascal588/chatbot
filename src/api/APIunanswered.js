// src/api/APIunanswered.js
const express = require("express");
const router = express.Router();
const mysql = require("mysql2/promise");
require("dotenv").config();

const db = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
});

// =======================================
// GET /api/unanswered?departemen_id=9
// =======================================
router.get("/unanswered", async (req, res) => {
  try {
    const departemen_id = req.query.departemen_id || "Semua";

    let query = `
      SELECT u.*, d.nama AS departemen 
      FROM unanswered_messages u
      LEFT JOIN departemen d ON u.departemen_id = d.id
    `;

    let params = [];

    if (departemen_id !== "Semua") {
      query += " WHERE u.departemen_id = ?";
      params.push(departemen_id);
    }

    query += " ORDER BY u.created_at DESC";

    const [rows] = await db.query(query, params);

    res.json({
      success: true,
      departemen_id,
      count: rows.length,
      data: rows
    });

  } catch (err) {
    console.error("❌ Gagal ambil unanswered:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

module.exports = router;
