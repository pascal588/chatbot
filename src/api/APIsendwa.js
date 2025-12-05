// src/api/APIsendwa.js
const express = require("express");
const router = express.Router();
const db = require("../db");
const { MessageMedia } = require("whatsapp-web.js");

// mapping session -> departemen_id
const sessionDeptId = {
  session1: 8,  // Teknikal Support
  session2: 9,  // Marketing
  session3: 7   // API / Sistem
};

async function ensureContactExists(nomer) {
  const [rows] = await db.query("SELECT nomer FROM contact WHERE nomer = ?", [nomer]);
  if (rows.length === 0) {
    await db.query(
      "INSERT INTO contact (nomer, nama) VALUES (?, 'Tidak diketahui')",
      [nomer]
    );
  }
}

// ===============================
// API SEND WA — FIXED VERSION
// ===============================
router.post("/send", async (req, res) => {
  try {
    if (req.headers["authorization"] !== "thcV9kHASpGjTZHqkBHh") {
      return res.status(401).json({ success: false, error: "Unauthorized" });
    }

    const { session, target, countryCode, message, fileBase64, fileName, mimeType } = req.body;

    if (!sessionDeptId[session]) {
      return res.status(400).json({ success: false, error: "Session tidak valid" });
    }

    const departemen_id = sessionDeptId[session]; // ❤️ gunakan ID
    const client = waClients[session];

    if (!client || !connectionStatus[session]?.connected) {
      return res.json({ success: false, reason: "Session belum terhubung" });
    }

    // Format nomor WA
    let hp = target.replace("@c.us", "").replace(/^0+/, "");
    const fullNumber = hp.startsWith(countryCode)
      ? `${hp}@c.us`
      : `${countryCode}${hp}@c.us`;

    await ensureContactExists(fullNumber);

    const [contact] = await db.query("SELECT id FROM contact WHERE nomer = ?", [fullNumber]);
    const contactId = contact[0].id;

    let sent;

    // ============================
    // SEND MEDIA
    // ============================
    if (fileBase64 && mimeType) {
      const media = new MessageMedia(mimeType, fileBase64, fileName || "file");
      const isVideo = mimeType.startsWith("video");
      const isDoc = mimeType.startsWith("application");
      const isImage = mimeType.startsWith("image");

      sent = await client.sendMessage(fullNumber, media, {
        caption: isImage ? message : "",
        sendMediaAsDocument: isVideo || isDoc
      });

      const msgType =
        isImage ? "image" :
        isVideo ? "video" : "document";

      await db.query(
        `INSERT INTO historychat 
        (contact_id, group_name, departemen_id, pesan, pengirim, waktu,
         pertama_kali, terakhir_kali, type, mime, data, filename)
         VALUES (?, ?, ?, ?, 'me', NOW(), NOW(), NOW(), ?, ?, ?, ?)`,
        [
          contactId,
          session,
          departemen_id,
          message || "",
          msgType,
          mimeType,
          fileBase64,
          fileName || null
        ]
      );

      io.emit("newMessage", {
        nomer: fullNumber,
        pesan: message || "",
        pengirim: "me",
        type: msgType,
        waktu: new Date(),
        filename: fileName
      });
    }

    // ============================
    // SEND TEXT
    // ============================
    else {
      if (!message) {
        return res.status(400).json({ success: false, error: "Pesan kosong" });
      }

      sent = await client.sendMessage(fullNumber, message);

      await db.query(
        `INSERT INTO historychat
        (contact_id, group_name, departemen_id, pesan, pengirim, waktu,
         pertama_kali, terakhir_kali, type)
         VALUES (?, ?, ?, ?, 'me', NOW(), NOW(), NOW(), 'text')`,
        [contactId, session, departemen_id, message]
      );
    }

    return res.json({
      success: true,
      session,
      destination: fullNumber,
      messageId: sent.id._serialized
    });

  } catch (err) {
    console.error("❌ SEND WA ERROR:", err);
    return res.json({ success: false, reason: err.message });
  }
});

module.exports = router;
