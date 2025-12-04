// src/db.js=
const mysql = require("mysql2/promise");
require("dotenv").config();

// Buat koneksi pool ke database MySQL
const db = mysql.createPool({
  host: process.env.DB_HOST,      // localhost
  user: process.env.DB_USER,      // root
  password: process.env.DB_PASS,  // (kosong)
  database: process.env.DB_NAME,  // waserver
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

// Tes koneksi saat server dijalankan
(async () => {
  try {
    const conn = await db.getConnection();
    console.log(`✅ Database "${process.env.DB_NAME}" Connected!`);
    conn.release();
  } catch (err) {
    console.error("❌ Database Connection Failed:", err.message);
  }
})();

module.exports = db;
