const express = require("express");
const router = express.Router();
const db = require("../db"); // koneksi global pool

// ======================
// 🔹 Ambil semua context
// ======================
router.get("/context", async (req, res) => {
  try {
    const departemen = req.query.departemen;
    let query = "SELECT * FROM context";
    const params = [];

    if (departemen && departemen !== "Semua") {
      query += " WHERE departemen = ?";
      params.push(departemen);
    }

    query += " ORDER BY id DESC";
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
    const [rows] = await db.query("SELECT * FROM context WHERE id = ?", [req.params.id]);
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
    let { context, kategori, departemen } = req.body;

    if (!context || !kategori || !departemen)
      return res.status(400).json({ success: false, message: "Semua field wajib diisi" });

    departemen = departemen.replace(/\u00A0/g, " "); // hilangkan NBSP

    // ✅ Jika "Semua", masukkan ke dua departemen
    if (departemen === "Semua") {
      const departemens = ["Teknikal Support", "Marketing"];
      for (const d of departemens) {
        await db.query(
          "INSERT INTO context (context, kategori, departemen) VALUES (?, ?, ?)",
          [context, kategori, d]
        );
      }
      return res.json({
        success: true,
        message: "✅ Context berhasil ditambahkan ke Teknikal Support dan Marketing",
      });
    }

    // Jika departemen spesifik
    await db.query(
      "INSERT INTO context (context, kategori, departemen) VALUES (?, ?, ?)",
      [context, kategori, departemen]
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
    let { context, kategori, departemen } = req.body;

    if (!context || !kategori || !departemen)
      return res.status(400).json({ success: false, message: "Field tidak boleh kosong" });

    const [check] = await db.query("SELECT id FROM context WHERE id = ?", [req.params.id]);
    if (check.length === 0)
      return res.status(404).json({ success: false, message: "Context tidak ditemukan" });

    departemen = departemen.replace(/\u00A0/g, " ");

    // ✅ Jika "Semua", update ke dua departemen juga
    if (departemen === "Semua") {
      const departemens = ["Teknikal Support", "Marketing"];
      for (const d of departemens) {
        await db.query(
          "UPDATE context SET context = ?, kategori = ?, departemen = ? WHERE id = ?",
          [context, kategori, d, req.params.id]
        );
      }
      return res.json({
        success: true,
        message: "✅ Context diperbarui untuk semua departemen",
      });
    }

    await db.query(
      "UPDATE context SET context = ?, kategori = ?, departemen = ? WHERE id = ?",
      [context, kategori, departemen, req.params.id]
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
