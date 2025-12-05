const express = require("express");
const router = express.Router();
const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));

// ======================
// 📄 TAMPILKAN HALAMAN LIST CONTEXT
// ======================
router.get("/context", (req, res) => {
  const departemen = req.query.departemen || "Semua";

  res.render("index", {
    prompts: [],
    departemenList: [],
    title: "Context",
    currentDepartemen: departemen
  });
});


// ======================
// ➕ TAMPILKAN FORM TAMBAH (TANPA QUERY DB)
// ======================
router.get("/context/new", async (req, res) => {
  const departemen_id = req.query.departemen_id || null;

  // 🔥 Ambil kategori dari API (BUKAN DB LANGSUNG)
  const response = await fetch("http://localhost:3000/api/kategori");
  const kategoriResult = await response.json();

  res.render("form", {
    prompt: {
      id: null,
      context: "",
      kategori_id: "",
      departemen_id
    },
    kategoriList: kategoriResult.data || []   // 🔥 Data kategori dari API
  });
});


// ===========================
// ✏️ EDIT FORM (ambil data dan kategori dari API)
// ===========================
router.get("/context/edit/:id", async (req, res) => {
  try {
    const id = req.params.id;

    // Ambil kategori list via API
    const kategoriRes = await fetch("http://localhost:3000/api/kategori");
    const kategoriResult = await kategoriRes.json();

    // Ambil context yang mau diedit via API
    const response = await fetch(`http://localhost:3000/api/context/${id}`);
    const result = await response.json();

    if (!result.success) {
      return res.status(404).send("Context tidak ditemukan");
    }

    res.render("form", {
      prompt: result.data,
      kategoriList: kategoriResult.data || []
    });

  } catch (err) {
    console.error("❌ Error render edit:", err);
    res.status(500).send("Gagal membuka halaman edit.");
  }
});


// ======================
// 🗑️ HALAMAN DELETE
// ======================
router.get("/context/delete/:id", (req, res) => {
  res.render("delete", {
    id: req.params.id,
    title: "Hapus Context"
  });
});

module.exports = router;
