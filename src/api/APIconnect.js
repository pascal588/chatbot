// src/api/APIconnect.js
const express = require("express");
const router = express.Router();

// ===============================
// 🔹 API: Ambil status semua session WA
// ===============================
router.get("/connect", async (req, res) => {
  try {
    // Ambil variabel global dari index.js
    const { SESSIONS, qrCodes, connectionStatus } = global;

    if (!SESSIONS) {
      return res.status(500).json({
        success: false,
        message: "Sesi WhatsApp belum diinisialisasi di server.",
      });
    }

    const sessionData = SESSIONS.map((name) => ({
      name,
      qr: qrCodes?.[name] || null,
      connected: connectionStatus?.[name]?.connected || false,
      number: connectionStatus?.[name]?.number || null,
    }));

    res.json({
      success: true,
      data: sessionData,
    });
  } catch (err) {
    console.error("❌ APIconnect Error:", err);
    res.status(500).json({
      success: false,
      message: "Terjadi kesalahan saat mengambil status koneksi.",
    });
  }
});

module.exports = router;
