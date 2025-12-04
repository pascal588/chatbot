// src/web/connect.js
const express = require("express");
const router = express.Router();


// Render halaman EJS saja — data nanti di-load lewat API
router.get("/connect" , (req, res) => {
  res.render("connect", { title: "Connect" });
});

module.exports = router;