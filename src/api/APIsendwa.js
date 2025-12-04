// src/api/APIsendwa.js
const express = require("express");
const router = express.Router();
const db = require("../db");          // DB
const { MessageMedia } = require("whatsapp-web.js");

// Pastikan kamu mengimpor waClients, connectionStatus, ensureContactExists, io
// contoh:
// const { waClients, connectionStatus, ensureContactExists, io } = require("../waGlobals");

async function ensureContactExists(nomer) {
  try {
    const [rows] = await db.query(
      "SELECT nomer FROM contact WHERE nomer = ?",
      [nomer]
    );

    if (rows.length === 0) {
      await db.query(
        "INSERT INTO contact (nomer, nama) VALUES (?, ?)",
        [nomer, "Tidak diketahui"]
      );
      console.log(`📒 Contact baru ditambahkan: ${nomer}`);
    }
  } catch (err) {
    console.error("❌ Gagal insert contact:", err.message);
  }
}


// ===============================
// API SEND WA — FINAL VERSION
// ===============================
router.post("/send", async (req, res) => {
  try {
    const authHeader = req.headers['authorization'];
    if (!authHeader || authHeader !== 'thcV9kHASpGjTZHqkBHh') {
      return res.status(401).json({ success: false, error: 'Unauthorized' });
    }

    const { session, target, countryCode, message, fileBase64, fileName, mimeType } = req.body;

    const sessionDepartemen = {
      session1: "Teknikal Support",
      session2: "Marketing",
      session3: "API"
    };

    if (!session || !sessionDepartemen[session]) {
      return res.status(400).json({
        success: false,
        error: `Session "${session}" tidak valid`
      });
    }

    const client = waClients[session];
    if (!client || !connectionStatus[session]?.connected) {
      return res.json({
        success: false,
        status: "not_sent",
        reason: "Session belum terhubung"
      });
    }


    // ============================
    // Format Nomor
    // ============================
    let number = target.replace("@c.us", "").replace(/^0+/, "");

    const fullNumber = number.startsWith(countryCode)
      ? `${number}@c.us`
      : `${countryCode}${number}@c.us`;


    // ============================
    // Fungsi Ambil Contact ID
    // ============================
    async function getContactIdByNumber(nomer) {
      const [rows] = await db.query("SELECT id FROM contact WHERE nomer = ?", [nomer]);
      return rows.length ? rows[0].id : null;
    }

    let sentMessage;


    // ============================
    // KIRIM MEDIA
    // ============================
    if (fileBase64 && mimeType) {
      const media = new MessageMedia(mimeType, fileBase64, fileName || "file");

      const isVideo = mimeType.startsWith("video");
      const isDocument = mimeType.startsWith("application");
      const isImage = mimeType.startsWith("image");

      sentMessage = await client.sendMessage(fullNumber, media, {
        caption: isImage ? (message || "") : "",
        sendMediaAsDocument: isVideo || isDocument
      });

      const msgType =
        isImage ? "image" :
        isVideo ? "video" :
        "document";

      await ensureContactExists(fullNumber);
      const contactId = await getContactIdByNumber(fullNumber);

      await db.query(`
        INSERT INTO historychat
        (contact_id, group_name, departemen, pesan, pengirim, waktu,
        pertama_kali, terakhir_kali, type, mime, data, filename)
        VALUES (?, ?, ?, ?, 'me', NOW(), NOW(), NOW(), ?, ?, ?, ?)
      `, [
        contactId,
        session,
        sessionDepartemen[session],
        message || "",
        msgType,
        mimeType,
        fileBase64,
        fileName
      ]);

      io.emit("newMessage", {
        nomer: fullNumber,
        pesan: message || "",
        type: msgType,
        pengirim: "me",
        waktu: new Date(),
        filename: fileName || null
      });
    }

    // ============================
    // KIRIM TEXT ONLY
    // ============================
    else {
      if (!message) {
        return res.status(400).json({ success: false, error: 'Pesan atau file wajib diisi' });
      }

      sentMessage = await client.sendMessage(fullNumber, message);

      await ensureContactExists(fullNumber);
      const contactId = await getContactIdByNumber(fullNumber);

      await db.query(`
        INSERT INTO historychat
        (contact_id, group_name, departemen, pesan, pengirim, waktu,
        pertama_kali, terakhir_kali, type)
        VALUES (?, ?, ?, ?, 'me', NOW(), NOW(), NOW(), 'text')
      `, [
        contactId,
        session,
        sessionDepartemen[session],
        message
      ]);
    }


    return res.json({
      success: true,
      session,
      to: fullNumber,
      messageId: sentMessage.id._serialized,
      status: "sent"
    });

  } catch (err) {
    console.error("❌ API SEND ERROR:", err);
    return res.json({
      success: false,
      status: "not_sent",
      reason: err.message
    });
  }
});


// ===============================
// API CONTACT SAVE
// ===============================
router.post("/contact/save", async (req, res) => {
  const { nomer, nama } = req.body;

  if (!nomer || !nama) return res.status(400).json({ success: false });

  try {
    await db.query(`
      INSERT INTO contact (nomer, nama)
      VALUES (?, ?)
      ON DUPLICATE KEY UPDATE nama = VALUES(nama)
    `, [nomer, nama]);

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false });
  }
});


// ===============================
// API RESET UNREAD
// ===============================
router.post("/contact/reset-unread", async (req, res) => {
  const { nomer } = req.body;
  try {
    await db.query("UPDATE contact SET unread = 0 WHERE nomer = ?", [nomer]);
    res.json({ success: true });
  } catch (err) {
    res.json({ success: false });
  }
});


module.exports = router;
