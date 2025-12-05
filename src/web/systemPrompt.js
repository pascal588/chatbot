const express = require("express");
const router = express.Router();
const db = require("../db");

// =========================
// LIST RENDER
// =========================
router.get("/system_prompt", (req, res) => {
  res.render("system-index", {
    prompts: [],
    title: "System Prompt",
  });
});

// =========================
// FORM TAMBAH
// =========================
router.get("/system_prompt/new", (req, res) => {
  res.render("system-form", {
    prompt: {
      id: null,
      prompt: "",
      departemen_id: ""
    },
    action: "/system_prompt/new",
    title: "Tambah System Prompt"
  });
});

// =========================
// FORM EDIT
// =========================
router.get("/system_prompt/edit/:id", async (req, res) => {
  const id = req.params.id;

  const [rows] = await db.query(
    "SELECT * FROM system_prompt WHERE id = ?",
    [id]
  );

  res.render("system-form", {
    prompt: rows[0],              // 🔥 BERIKAN DATA KE FORM
    action: "/system_prompt/edit/" + id,
    title: "Edit System Prompt"
  });
});

module.exports = router;
