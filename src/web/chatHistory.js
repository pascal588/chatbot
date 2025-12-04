const express = require("express");
const router = express.Router();

// =============================================
//  GET /history — Render saja (tanpa DB & logika)
// =============================================
router.get("/history", (req, res) => {
  res.render("history", {
    currentDepartemen: "Semua",
    title: "History",
  });
});

module.exports = router;
