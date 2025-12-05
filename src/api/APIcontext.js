const express = require("express");
const router = express.Router();
const db = require("../db");

// ======================
// 🔹 Ambil semua context
// ======================
router.get("/context", async (req, res) => {
  try {
    const departemenId = req.query.departemen;

    let query = `
      SELECT 
        c.*,
        d.nama AS departemen,
        k.nama AS kategori_nama
      FROM context c
      LEFT JOIN departemen d ON c.departemen_id = d.id
      LEFT JOIN kategori k ON c.kategori_id = k.id
    `;

    const params = [];

    if (departemenId && departemenId !== "Semua") {
      query += " WHERE c.departemen_id = ?";
      params.push(departemenId);
    }

    query += " ORDER BY c.id DESC";

    const [rows] = await db.query(query, params);
    res.json({ success: true, data: rows });

  } catch (err) {
    console.error("❌ API: Gagal ambil context:", err);
    res.status(500).json({ success: false, message: "Gagal ambil data context" });
  }
});

// ======================
// 🔹 Ambil satu context
// ======================
router.get("/context/:id", async (req, res) => {
  try {

    const [rows] = await db.query(`
      SELECT 
        c.*,
        d.nama AS departemen,
        k.nama AS kategori_nama
      FROM context c
      LEFT JOIN departemen d ON c.departemen_id = d.id
      LEFT JOIN kategori k ON c.kategori_id = k.id
      WHERE c.id = ?
    `, [req.params.id]);

    if (rows.length === 0)
      return res.status(404).json({ success: false, message: "Context tidak ditemukan" });

    res.json({ success: true, data: rows[0] });

  } catch (err) {
    console.error("❌ API: Gagal ambil 1 context:", err);
    res.status(500).json({ success: false, message: "Gagal ambil data" });
  }
});

// ======================
// 🔹 Tambah context baru
// ======================
router.post("/context", async (req, res) => {
  try {
    let { context, kategori_id, departemen_id } = req.body;

    if (!context || !kategori_id || !departemen_id)
      return res.status(400).json({ success: false, message: "Semua field wajib diisi" });

    // Jika pilih "Semua" → insert ke support (8) & marketing (9)
    if (departemen_id === "Semua") {
      const targetDeps = [8, 9];

      for (const d of targetDeps) {
        await db.query(
          "INSERT INTO context (context, kategori_id, departemen_id) VALUES (?, ?, ?)",
          [context, kategori_id, d]
        );
      }

      return res.json({
        success: true,
        message: "✅ Context berhasil ditambahkan ke Support & Marketing",
      });
    }

    // Insert normal
    await db.query(
      "INSERT INTO context (context, kategori_id, departemen_id) VALUES (?, ?, ?)",
      [context, kategori_id, departemen_id]
    );

    res.json({ success: true, message: "✅ Context berhasil ditambahkan" });

  } catch (err) {
    console.error("❌ API: Gagal tambah context:", err);
    res.status(500).json({ success: false, message: "Gagal menambah context" });
  }
});

// ======================
// 🔹 Update context
// ======================
router.put("/context/:id", async (req, res) => {
  try {
    let { context, kategori_id, departemen_id } = req.body;

    if (!context || !kategori_id || !departemen_id)
      return res.status(400).json({ success: false, message: "Field tidak boleh kosong" });

    const [check] = await db.query("SELECT id FROM context WHERE id = ?", [req.params.id]);
    if (check.length === 0)
      return res.status(404).json({ success: false, message: "Context tidak ditemukan" });

    // Jika pilih semua → update support & marketing saja
    if (departemen_id === "Semua") {
      const targetDeps = [8, 9];

      for (const d of targetDeps) {
        await db.query(
          "UPDATE context SET context=?, kategori_id=?, departemen_id=? WHERE id=?",
          [context, kategori_id, d, req.params.id]
        );
      }

      return res.json({
        success: true,
        message: "✅ Context berhasil diperbarui untuk Support & Marketing",
      });
    }

    // Update 1 departemen biasa
    await db.query(
      "UPDATE context SET context=?, kategori_id=?, departemen_id=? WHERE id=?",
      [context, kategori_id, departemen_id, req.params.id]
    );

    res.json({ success: true, message: "✅ Context berhasil diperbarui" });

  } catch (err) {
    console.error("❌ API: Gagal update context:", err);
    res.status(500).json({ success: false, message: "Gagal memperbarui context" });
  }
});

// ======================
// 🔹 Hapus context
// ======================
router.delete("/context/:id", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM context WHERE id = ?", [req.params.id]);

    if (rows.length === 0)
      return res.status(404).json({ success: false, message: "Context tidak ditemukan" });

    await db.query("DELETE FROM context WHERE id = ?", [req.params.id]);
    res.json({ success: true, message: "🗑️ Context berhasil dihapus" });

  } catch (err) {
    console.error("❌ API: Gagal hapus context:", err);
    res.status(500).json({ success: false, message: "Gagal hapus context" });
  }
});

module.exports = router;
