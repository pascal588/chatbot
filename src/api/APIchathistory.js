// src/api/APIchatHistory.js
const express = require("express");
const router = express.Router();
const db = require("../db"); // koneksi global pool

// ================================
// 🔹 GET: Semua Chat History
// ================================
router.get("/history", async (req, res) => {
  try {
    let departemen_id = req.query.departemen_id || "Semua";
    const role = req.session?.user?.role || "guest";

    // ========================================
    // ROLE-BASED DEPARTEMEN AUTO (PAKAI ID)
    // ========================================
    // Teknikal Support = 8
    // Marketing = 9
    // API / Sistem = 7

    if (role === "support") departemen_id = 8;
    if (role === "marketing") departemen_id = 9;

    // ===============================
    // Query database
    // ===============================
    let query = `
      SELECT 
        h.id,
        h.contact_id,
        h.pesan,
        h.pengirim,
        h.waktu,
        h.departemen_id,
        h.type,
        h.filename,
        h.mime,
        h.data,
        c.nomer,
        c.nama,
        c.unread
      FROM historychat h
      LEFT JOIN contact c ON c.id = h.contact_id
    `;

    const params = [];

    if (departemen_id !== "Semua") {
      query += " WHERE h.departemen_id = ?";
      params.push(departemen_id);
    }

    query += " ORDER BY c.nomer, h.waktu ASC";

    const [rows] = await db.query(query, params);

    // ===============================
    // Grup per nomor
    // ===============================
    const messages = [];
    const chatMap = {};

    rows.forEach((r) => {
      const nomer = r.nomer || "unknown";

      if (!chatMap[nomer]) {
        chatMap[nomer] = {
          nomer,
          nama: r.nama || "",
          unread: r.unread || 0,
          departemen_id: r.departemen_id || null,
          lastMessage: "",
          lastTime: null,
          lastType: "",
          lastFilename: "",
          history: [],
        };
        messages.push(chatMap[nomer]);
      }

      chatMap[nomer].history.push({
        from: r.pengirim,
        text: r.pesan,
        time: r.waktu,
        type: r.type,
        mime: r.mime,
        data: r.data,
        name: r.filename,
      });

      // Tentukan pesan terakhir
      if (!chatMap[nomer].lastTime || r.waktu > chatMap[nomer].lastTime) {
        if (!r.type || r.type === "text") {
          let isi = r.pesan || "";
          if (isi.length > 45) isi = isi.substring(0, 45) + "...";
          chatMap[nomer].lastMessage = isi;
          chatMap[nomer].lastFilename = null;
        } else {
          chatMap[nomer].lastMessage = r.filename || "Media";
          chatMap[nomer].lastFilename = r.filename;
        }

        chatMap[nomer].lastType = r.type;
        chatMap[nomer].lastTime = r.waktu;
      }
    });

    res.json({
      success: true,
      departemen_id,
      total: messages.length,
      messages,
    });
  } catch (err) {
    console.error("❌ API ERROR history:", err);
    res.status(500).json({
      success: false,
      message: "Gagal mengambil data history",
      error: err.message,
    });
  }
});

// ================================
// 🔹 GET: Detail chat per nomor
// ================================
router.get("/history/:nomer", async (req, res) => {
  try {
    const nomer = req.params.nomer;

    const [rows] = await db.query(
      `
      SELECT 
        h.id, h.pesan, h.pengirim, h.waktu, h.type, 
        h.filename, h.mime, h.data,
        c.nomer, c.nama, h.departemen_id
      FROM historychat h
      LEFT JOIN contact c ON c.id = h.contact_id
      WHERE c.nomer = ?
      ORDER BY h.waktu ASC
      `,
      [nomer]
    );

    if (rows.length === 0)
      return res.status(404).json({
        success: false,
        message: "Chat tidak ditemukan"
      });

    res.json({ success: true, data: rows });

  } catch (err) {
    console.error("❌ API ERROR detail chat:", err);
    res.status(500).json({
      success: false,
      message: "Gagal mengambil detail chat",
      error: err.message,
    });
  }
});

module.exports = router;
