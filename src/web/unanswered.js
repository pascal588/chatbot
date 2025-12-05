// src/web/unanswered.js
const express = require("express");
const router = express.Router();

// Render halaman unanswered
router.get("/unanswered", (req, res) => {
  const departemen_id = req.query.departemen_id || "Semua";

  res.render("unanswered", {
    messages: [],
    currentDepartemen: departemen_id,
    title: "Unanswered"
  });
});

module.exports = router;
