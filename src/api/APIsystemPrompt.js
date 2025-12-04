const express = require("express");
const router = express.Router();
const db = require("../db"); // koneksi database global

// ======================
// 🔹 GET semua system prompt
// ======================
router.get("/system_prompt", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM system_prompt ORDER BY id DESC");
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error("❌ API: Gagal ambil system_prompt:", err);
    res.status(500).json({ success: false, message: "Gagal ambil data system prompt" });
  }
});

// ======================
// 🔹 GET 1 system prompt by ID
// ======================
router.get("/system_prompt/:id", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM system_prompt WHERE id = ?", [req.params.id]);
    if (rows.length === 0)
      return res.status(404).json({ success: false, message: "System Prompt tidak ditemukan" });

    res.json({ success: true, data: rows[0] });
  } catch (err) {
    console.error("❌ API: Gagal ambil 1 system_prompt:", err);
    res.status(500).json({ success: false, message: "Gagal ambil data system prompt" });
  }
});

// ======================
// 🔹 TAMBAH system prompt
// ======================
router.post("/system_prompt", async (req, res) => {
  try {
    const { prompt, departemen } = req.body;

    if (!prompt || !departemen)
      return res.status(400).json({ success: false, message: "Semua field wajib diisi" });

    await db.query(
      "INSERT INTO system_prompt (prompt, departemen) VALUES (?, ?)",
      [prompt, departemen]
    );

    res.json({ success: true, message: "✅ System Prompt berhasil ditambahkan" });
  } catch (err) {
    console.error("❌ API: Gagal tambah system_prompt:", err);
    res.status(500).json({ success: false, message: "Gagal menambah system prompt" });
  }
});

// ======================
// 🔹 UPDATE system prompt
// ======================
router.put("/system_prompt/:id", async (req, res) => {
  try {
    const { prompt, departemen } = req.body;

    if (!prompt || !departemen)
      return res.status(400).json({ success: false, message: "Field tidak boleh kosong" });

    const [check] = await db.query("SELECT * FROM system_prompt WHERE id = ?", [req.params.id]);
    if (check.length === 0)
      return res.status(404).json({ success: false, message: "System Prompt tidak ditemukan" });

    await db.query(
      "UPDATE system_prompt SET prompt = ?, departemen = ? WHERE id = ?",
      [prompt, departemen, req.params.id]
    );

    res.json({ success: true, message: "✅ System Prompt berhasil diperbarui" });
  } catch (err) {
    console.error("❌ API: Gagal update system_prompt:", err);
    res.status(500).json({ success: false, message: "Gagal memperbarui system prompt" });
  }
});

// ======================
// 🔹 HAPUS system prompt
// ======================
router.delete("/system_prompt/:id", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM system_prompt WHERE id = ?", [req.params.id]);
    if (rows.length === 0)
      return res.status(404).json({ success: false, message: "System Prompt tidak ditemukan" });

    await db.query("DELETE FROM system_prompt WHERE id = ?", [req.params.id]);
    res.json({ success: true, message: "🗑️ System Prompt berhasil dihapus" });
  } catch (err) {
    console.error("❌ API: Gagal hapus system_prompt:", err);
    res.status(500).json({ success: false, message: "Gagal hapus system prompt" });
  }
});

module.exports = router;
