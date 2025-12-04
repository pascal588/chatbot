const express = require("express");
const router = express.Router();

// ======================
// LIST SYSTEM PROMPT (Render saja)
// ======================
router.get("/system_prompt", (req, res) => {
  res.render("system-index", {
    prompts: [],     // kosong karena tidak ambil dari DB
    title: "System Prompt",
  });
});

// ======================
// FORM EDIT SYSTEM PROMPT (Render saja)
// ======================
router.get("/system_prompt/edit/:id", (req, res) => {
  res.render("system-form", {
    prompt: {},      // tidak ambil dari DB
    action: "/system_prompt/edit/" + req.params.id,
    title: "Edit System Prompt",
  });
});

module.exports = router;
