const express = require("express");
const router = express.Router();
const db = require("../db");

// ===================================================
// 🔹 GET semua system prompt
// ===================================================
router.get("/system_prompt", async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT sp.*, d.nama AS departemen_nama
      FROM system_prompt sp
      LEFT JOIN departemen d ON sp.departemen_id = d.id
      ORDER BY sp.id DESC
    `);

    res.json({ success: true, data: rows });

  } catch (err) {
    console.error("❌ API: Gagal ambil system_prompt:", err);
    res.status(500).json({ success: false, message: "Gagal ambil data system prompt" });
  }
});

// ===================================================
// 🔹 GET satu system prompt
// ===================================================
router.get("/system_prompt/:id", async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT sp.*, d.nama AS departemen_nama
      FROM system_prompt sp
      LEFT JOIN departemen d ON sp.departemen_id = d.id
      WHERE sp.id = ?
    `, [req.params.id]);

    if (rows.length === 0)
      return res.status(404).json({ success: false, message: "System Prompt tidak ditemukan" });

    res.json({ success: true, data: rows[0] });

  } catch (err) {
    console.error("❌ API: Gagal ambil system_prompt:", err);
    res.status(500).json({ success: false, message: "Gagal ambil system prompt" });
  }
});

// ===================================================
// 🔹 TAMBAH system prompt
// ===================================================
router.post("/system_prompt", async (req, res) => {
  try {
    const { prompt, departemen_id } = req.body;

    if (!prompt || !departemen_id)
      return res.status(400).json({ success: false, message: "Semua field wajib diisi" });

    await db.query(
      "INSERT INTO system_prompt (prompt, departemen_id) VALUES (?, ?)",
      [prompt, departemen_id]
    );

    res.json({ success: true, message: "✅ System Prompt berhasil ditambahkan" });

  } catch (err) {
    console.error("❌ API: Gagal tambah system_prompt:", err);
    res.status(500).json({ success: false, message: "Gagal menambah system prompt" });
  }
});

// ===================================================
// 🔹 UPDATE system prompt
// ===================================================
router.put("/system_prompt/:id", async (req, res) => {
  try {
    const { prompt, departemen_id } = req.body;

    if (!prompt || !departemen_id)
      return res.status(400).json({ success: false, message: "Field tidak boleh kosong" });

    const [check] = await db.query("SELECT id FROM system_prompt WHERE id = ?", [req.params.id]);

    if (check.length === 0)
      return res.status(404).json({ success: false, message: "System Prompt tidak ditemukan" });

    await db.query(
      "UPDATE system_prompt SET prompt=?, departemen_id=? WHERE id=?",
      [prompt, departemen_id, req.params.id]
    );

    res.json({ success: true, message: "✅ System Prompt berhasil diperbarui" });

  } catch (err) {
    console.error("❌ API: Gagal update system prompt:", err);
    res.status(500).json({ success: false, message: "Gagal update system prompt" });
  }
});

// ===================================================
// 🔹 HAPUS system prompt
// ===================================================
router.delete("/system_prompt/:id", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT id FROM system_prompt WHERE id = ?", [req.params.id]);

    if (rows.length === 0)
      return res.status(404).json({ success: false, message: "System Prompt tidak ditemukan" });

    await db.query("DELETE FROM system_prompt WHERE id=?", [req.params.id]);

    res.json({ success: true, message: "🗑️ System Prompt berhasil dihapus" });

  } catch (err) {
    console.error("❌ API: Gagal hapus system prompt:", err);
    res.status(500).json({ success: false, message: "Gagal hapus system prompt" });
  }
});

module.exports = router;
