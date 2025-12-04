// src/web/unanswered.js
const express = require("express");
const router = express.Router();

// ===============================
// WEB ROUTE: /unanswered (Render saja)
// ===============================
router.get("/unanswered", (req, res) => {
  res.render("unanswered", {
    messages: [],                 // Kosong karena tidak ambil dari DB
    currentDepartemen: "Semua",    // Default value
    title: "Unanswered",
  });
});

module.exports = router;
