const express = require("express");
const router = express.Router();

// =============================================
//  GET /history — Render saja (tanpa DB & logika)
// =============================================
router.get("/history", (req, res) => {
  const departemen_id = req.query.departemen_id || "Semua";

  res.render("history", {
    currentDepartemen: departemen_id,
    title: "History",
  });
});


module.exports = router;
