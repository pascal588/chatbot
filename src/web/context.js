const express = require("express");
const router = express.Router();

// ======================
// TAMPILKAN HALAMAN CONTEXT
// ======================
router.get("/context", (req, res) => {
  res.render("index", {
    prompts: [],
    departemenList: [],
    title: "Context",
    currentDepartemen: "Semua",
  });
});

// ======================
// TAMPILKAN FORM TAMBAH
// ======================
router.get("/context/new", (req, res) => {
  res.render("form", {
    prompt: { departemen: "" },
    action: "/context/new",
  });
});

// ======================
// HALAMAN DELETE (TAPI TANPA HAPUS DATA)
// ======================
router.get("/context/delete/:id", (req, res) => {
  res.render("delete", {
    id: req.params.id,
    title: "Hapus Context",
  });
});

module.exports = router;
