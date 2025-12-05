// ===============================
// SETUP & IMPORT
// ===============================
require('dotenv').config();
const crypto = require("crypto");
const express = require('express');
const app = express();
const path = require('path');
const axios = require('axios');
const mysql = require('mysql2/promise');
const session = require('express-session');
const fs = require('fs');
const QRCode = require('qrcode');
const qrcodeTerminal = require('qrcode-terminal');
const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');

// ===============================
// MULTI SESSION SUPPORT
// ===============================
const SESSIONS = ['session1','session2', 'session3'];
let waClients = {};       // simpan semua instance WAWebJS
let qrCodes = {};         // simpan QR masing-masing session
let connectionStatus = {}; // status koneksi tiap sesi


// Buat variabel-variabel ini global agar bisa diakses oleh API
global.SESSIONS = SESSIONS;
global.waClients = waClients;
global.qrCodes = qrCodes;
global.connectionStatus = connectionStatus;


// ===============================
// EXPRESS SETUP (PASTIKAN DI AWAL)
// ===============================
app.use(express.json({ limit: "200mb" }));
app.use(express.urlencoded({ extended: true, limit: "200mb" }));

// Static file dan view engine
app.use(express.static(path.join(__dirname, 'public')));
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// ===============================
// SESSION SETUP
// ===============================
app.use(session({
  secret: 'rahasia-super-aman',
  resave: false,
  saveUninitialized: false
}));

// ✅ Tambahkan ini setelah session diaktifkan
app.use((req, res, next) => {
  res.locals.session = req.session;
  next();
});

const webAuth = require("./src/web/auth");
app.use("/", webAuth);


// ✅ Tambahkan setelah res.locals.session
app.use((req, res, next) => {
  // API tidak perlu redirect login (biar fetch() tidak error)
  if (req.path.startsWith('/api/')) return next();

  // Jika user sudah login
  if (req.session.user) return next();

  // Boleh akses login page dan root
  if (req.path === '/login' || req.path === '/') return next();

  // Selain itu redirect ke login
  return res.redirect('/login');
});


// ===============================
// ROUTE IMPORT
// ===============================


// ✅ API (Publik / tanpa login)
const APIusers = require("./src/api/APIusers");
app.use("/api", APIusers);

const APIcontext = require("./src/api/APIcontext");
app.use("/api", APIcontext);

const APIsystemPrompt = require("./src/api/APIsystemPrompt");
app.use("/api", APIsystemPrompt);

const APIchatHistory = require("./src/api/APIchathistory");
app.use("/api", APIchatHistory);

const APIunanswered = require("./src/api/APIunanswered");
app.use("/api", APIunanswered);

const APIconnect = require("./src/api/APIconnect");
app.use("/api", APIconnect);

const APIsendwa = require("./src/api/APIsendwa");
app.use("/api", APIsendwa);

const APItoggleAI = require("./src/api/APItoggleAI");
app.use("/api", APItoggleAI);





// Web Users (EJS)
const webUsers = require("./src/web/users"); 
app.use("/", webUsers);

const webSystemPrompt = require("./src/web/systemPrompt");
app.use("/", webSystemPrompt);

const webContext = require("./src/web/context");
app.use("/", webContext);

const webChatHistory = require("./src/web/chatHistory");
app.use("/", webChatHistory);

const webUnanswered = require("./src/web/unanswered");
app.use("/", webUnanswered);

const webConnect = require("./src/web/connect");
app.use("/", webConnect);


// ===============================
// DB CONNECTION
// ===============================
const db = mysql.createPool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

db.on?.('error', (err) => {
    console.error('❌ Koneksi DB error:', err);
    if (err.code === 'PROTOCOL_CONNECTION_LOST') {
        console.log("🔄 DB terputus, pool akan reconnect otomatis...");
    }
});


// ===============================
// GLOBAL CONFIG FOR AI ON/OFF
// ===============================
const CONFIG_PATH = path.join(__dirname, "config.json");

// baca status awal
let aiEnabled = true;
if (fs.existsSync(CONFIG_PATH)) {
  const raw = JSON.parse(fs.readFileSync(CONFIG_PATH));
  aiEnabled = raw.ai_enabled;
}

// fungsi untuk update config
function setAIStatus(status) {
  aiEnabled = status;
  fs.writeFileSync(CONFIG_PATH, JSON.stringify({ ai_enabled: status }, null, 2));
  console.log(`⚙️ AI Auto Reply diubah menjadi: ${status ? 'ON' : 'OFF'}`);
}

// ===============================
// CALL BIGMODEL (fungsi lama dipertahankan)
// ===============================
async function callBigModel(messages, retries = 3) {
    const apiKey = process.env.BIGMODEL_API_KEY;
    for (let attempt = 1; attempt <= retries; attempt++) {
        try {
            const response = await axios.post(
                'https://open.bigmodel.cn/api/paas/v4/chat/completions',
                {
                    model: "glm-4",
                    messages,
                    max_tokens: 900
                },
                {
                    headers: {
                        'Authorization': `Bearer ${apiKey}`,
                        'Content-Type': 'application/json'
                    },
                    timeout: 60000
                }
            );
            return response.data.choices?.[0]?.message?.content || '';
        } catch (err) {
            console.error(`❌ BigModel gagal (percobaan ${attempt}):`, err.message);
            if (attempt < retries) {
                await new Promise(r => setTimeout(r, 2000));
                continue;
            }
            return null;
        }
    }
}

// ===============================
// SYSTEM PROMPT (fungsi lama dipertahankan)
// ===============================
let promptCache = { data: null, lastUpdate: 0 };
async function getSystemPrompt(departemen) {
    const now = Date.now();

    // gunakan cache per departemen
    if (promptCache[departemen] && (now - promptCache[departemen].lastUpdate) < 60000) {
        return promptCache[departemen].data;
    }

    // ambil system prompt sesuai departemen
    const [introRows] = await db.query(
        `SELECT prompt FROM system_prompt WHERE departemen = ? ORDER BY id DESC LIMIT 1`,
        [departemen]
    );

    const [rows] = await db.query(`
        SELECT kategori, context 
        FROM context
        WHERE departemen = ?
        ORDER BY kategori, id ASC
    `, [departemen]);

    let prompt = introRows.length > 0
        ? introRows[0].prompt + '\n\n'
        : `Kamu adalah asisten virtual Boothlab khusus departemen ${departemen}.`;

    const grouped = rows.reduce((acc, row) => {
        if (!acc[row.kategori]) acc[row.kategori] = [];
        acc[row.kategori].push(`- ${row.context}`);
        return acc;
    }, {});

    for (const [kategori, items] of Object.entries(grouped)) {
        prompt += `📌 *${kategori.toUpperCase()}*\n${items.join('\n')}\n\n`;
    }

    promptCache[departemen] = { data: prompt, lastUpdate: now };

    return prompt;
}


function ringkasJawaban(teks) {
    return teks.length > 1500 ? teks.substring(0, 1400) + '...' : teks;
}

// ===============================
// CEK & INSERT CONTACT OTOMATIS
// ===============================
async function ensureContactExists(nomer) {
  try {
    // cek apakah nomor sudah ada
    const [rows] = await db.query(
      "SELECT nomer FROM contact WHERE nomer = ?",
      [nomer]
    );

    if (rows.length === 0) {
      // insert jika tidak ada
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

async function getContactIdByNumber(nomer) {
  const [rows] = await db.query("SELECT id FROM contact WHERE nomer = ?", [nomer]);
  return rows.length ? rows[0].id : null;
}

const DEPT_NAME = {
  8: "Teknikal Support",
  9: "Marketing",
  7: "API"
};


// ===============================
// INIT WA-WEBJS CLIENT
// ===============================
async function startSock(sessionName) {
  console.log(`🚀 Memulai sesi ${sessionName}...`);

  const client = new Client({
    authStrategy: new LocalAuth({ clientId: sessionName }),
    puppeteer: {
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    }
  });

  waClients[sessionName] = client;
  connectionStatus[sessionName] = { connected: false, number: null };

  // ===============================
  // QR CODE
  // ===============================
  client.on('qr', async qr => {
    try {
      const qrImage = await QRCode.toDataURL(qr);
      qrCodes[sessionName] = qrImage;

      console.log(`📱 [${sessionName}] QR baru siap, silakan scan di halaman /connect`);
      qrcodeTerminal.generate(qr, { small: true });
    } catch (err) {
      console.error(`❌ [${sessionName}] Gagal buat QR image:`, err.message);
    }
  });

  // ===============================
  // BERHASIL TERHUBUNG
  // ===============================
  client.on('ready', () => {
    const number = client.info.wid.user;
    connectionStatus[sessionName] = { connected: true, number };
    console.log(`✅ [${sessionName}] Terhubung ke nomor ${number}`);
  });

  // ===============================
// FUNGSI DETEKSI BALASAN AI TIDAK VALID
// ===============================
function isInvalidAIReply(reply) {
  if (!reply) return true;

  const invalidKeywords = [
    "saya tidak mengerti",
    "tidak mengerti",
    "di luar konteks",
    "hanya dapat menjawab",
    "mohon lebih spesifik",
    "tidak dipahami",
    "di luar layanan",
    "tidak memahami"
  ];

  const lower = reply.toLowerCase();
  return invalidKeywords.some(k => lower.includes(k));
}

async function isAiEnabledForDepartemen(departemen) {
  const [rows] = await db.query(
    "SELECT ai_enabled FROM departemen WHERE id = ?",
    [departemen]
  );
  return rows.length && rows[0].ai_enabled === 1;
}


// ===============================
// AUTO-REPLY + SIMPAN UNANSWERED
// ===============================
client.on('message', async msg => {
  try {
    const from = msg.from;
    const text = msg.body?.trim() || "";
    await ensureContactExists(from);

    // Abaikan grup
    if (msg.from.includes('@g.us')) return;

    // Tentukan departemen
    let departemen_id = null;
    let departemen_nama = null;

    if (sessionName === "session1") { departemen_id = 8; departemen_nama = "Teknikal Support"; }
    if (sessionName === "session2") { departemen_id = 9; departemen_nama = "Marketing"; }
    if (sessionName === "session3") { departemen_id = 7; departemen_nama = "API"; }



    // ==============================
    // 🔹 Jika pesan dikirim DARI KAMU (via HP/WA Web)
    // ==============================
    if (msg.fromMe) {
  const cid = await getContactIdByNumber(msg.to);

  await db.query(`
    INSERT INTO historychat 
    (contact_id, group_name, departemen_id, pesan, pengirim, waktu, pertama_kali, terakhir_kali, type)
    VALUES (?, ?, ?, ?, 'me', NOW(), NOW(), NOW(), 'text')
`, [ cid, sessionName, departemen_id, text ]); // FIXED


  io.emit("newMessage", { nomer: msg.to, pesan: text, pengirim: "me", type: "text", waktu: new Date() });
  return;
}

    // ==============================
    // ⚠️ SESSION 3 (API ONLY) — tidak auto-reply
    // ==============================
    if (sessionName === 'session3') {
      const cid = await getContactIdByNumber(from);

      await db.query(`
        INSERT INTO historychat
        (contact_id, group_name, departemen_id, pesan, pengirim, waktu, pertama_kali, terakhir_kali, type)
        VALUES (?, ?, ?, ?, 'user', NOW(), NOW(), NOW(), 'text')
      `, [ cid, sessionName, departemen_id, text ]);

      io.emit("newMessage", {
        nomer: from,
        pesan: text,
        pengirim: "user",
        type: "text",
        waktu: new Date()
      });

      return;
    }


    // ==============================
    // 🔹 Jika pesan dari USER (bukan kamu)
    // ==============================
    console.log(`💬 [${sessionName}] (${departemen_nama}) Pesan masuk dari ${from}: ${text}`);

    const cid = await getContactIdByNumber(from);

      await db.query(`
        INSERT INTO historychat
        (contact_id, group_name, departemen_id, pesan, pengirim, waktu, pertama_kali, terakhir_kali)
        VALUES (?, ?, ?, ?, 'user', NOW(), NOW(), NOW())
      `, [ cid, sessionName, departemen_id, text ]);


        await db.query(
      "UPDATE contact SET unread = unread + 1 WHERE nomer = ?",
      [from]
    );


    io.emit("newMessage", {
      nomer: from,
      pesan: text,
      pengirim: "user",
      type: "text",
      waktu: new Date()
    });

    // ===============================
    // 📥 HANDLE PESAN MEDIA DARI CUSTOMER
    // ===============================
    if (msg.hasMedia) {
        const media = await msg.downloadMedia();

        const fileBase64 = media.data;
        const mimeType = media.mimetype;
        const fileName = media.filename || `file_${Date.now()}`;

        let msgType = "document";
        if (mimeType.startsWith("image")) msgType = "image";
        if (mimeType.startsWith("video")) msgType = "video";
        if (mimeType.startsWith("audio")) msgType = "audio";

        // 🆕 Ambil contact_id dari tabel contact berdasarkan nomor pengirim
        const contactId = await getContactIdByNumber(msg.from);

        // Simpan ke database dengan contact_id (bukan nomer)
        await db.query(`
          INSERT INTO historychat
          (contact_id, group_name, departemen_id, pesan, pengirim, waktu, pertama_kali, terakhir_kali,
          type, mime, data, filename)
          VALUES (?, ?, ?, ?, 'user', NOW(), NOW(), NOW(), ?, ?, ?, ?)
        `, [
          contactId,
          sessionName,
          departemen_id,
          msg.caption || '',   // caption jika ada
          msgType,
          mimeType,
          fileBase64,
          fileName
        ]);

        // Kirim realtime ke UI
        io.emit("newMessage", {
          nomer: msg.from,
          pesan: msg.caption || "",
          pengirim: "user",
          type: msgType,
          waktu: new Date(),
          filename: fileName
        });

        console.log(`📥 Media masuk (${msgType}) dari ${msg.from} tersimpan ke DB.`);

        // Untuk session3: stop di sini (tidak auto-reply)
        if (sessionName === 'session3') return;

        // lanjut proses AI reply jika perlu (hanya caption)
        if (!msg.caption) return; // kalau foto tanpa caption, jangan kirim ke AI
        // NOTE: setelah ini lanjut ke bagian AI reply di kode kamu
      }



    // Proses AI reply seperti biasa...
    const systemPrompt = await getSystemPrompt(DEPT_NAME[departemen_id]); // FIXED
    const userMessages = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: text }
    ];

    // Cek AI berdasarkan departemen
      const ai_on = await isAiEnabledForDepartemen(departemen_id); // FIXED

      if (!ai_on) {
        console.log(`🤖 [${sessionName}] AI dimatikan untuk departemen ${departemen}, pesan dari ${from} tidak dijawab.`);
        return;
      }


    const aiReply = await callBigModel(userMessages);
    if (aiReply && !isInvalidAIReply(aiReply)) {

    const replyText = ringkasJawaban(aiReply);

    // Kirim pesan balasan ke user
    await client.sendMessage(from, replyText);

    // 🆕 Ambil ID contact berdasarkan nomor pengirim
    const contactId = await getContactIdByNumber(from);

    // Simpan ke database pakai contact_id, bukan nomer
    await db.query(`
      INSERT INTO historychat 
      (contact_id, group_name, departemen_id, pesan, pengirim, waktu, pertama_kali, terakhir_kali)
      VALUES (?, ?, ?, ?, 'me', NOW(), NOW(), NOW())
    `, [ contactId, sessionName, departemen_id, replyText ]);

    // Emit realtime ke UI agar muncul langsung
    io.emit("newMessage", {
      nomer: from,            // tetap kirim nomer ke frontend untuk identifikasi
      pesan: replyText,
      pengirim: "me",
      type: "text",
      waktu: new Date()
    });

    console.log(`🤖 [${sessionName}] Balasan dikirim ke ${from}`);
  }


  } catch (err) {
    console.error(`❌ [${sessionName}] Gagal proses pesan:`, err.message);
  }
});





  // ===============================
  // HANDLE DISCONNECT
  // ===============================
  client.on('disconnected', async reason => {
    console.log(`❌ [${sessionName}] Terputus: ${reason}`);

    connectionStatus[sessionName] = { connected: false, number: null };
    delete qrCodes[sessionName];

    if (reason === 'LOGOUT' || reason.includes('logged out')) {
      try {
        console.log(`🧹 [${sessionName}] Deteksi logout, menghapus auth lama...`);
        const authPath = path.join(__dirname, `.wwebjs_auth/session-${sessionName}`);

        if (fs.existsSync(authPath)) {
          fs.rmSync(authPath, { recursive: true, force: true });
          console.log(`🗑️ [${sessionName}] Auth lama dihapus.`);
        }

        await new Promise(r => setTimeout(r, 2000));

        console.log(`🔄 [${sessionName}] Restart session...`);
        await startSock(sessionName);

      } catch (err) {
        console.error(`❌ [${sessionName}] Gagal auto-reset:`, err.message);
      }
    } else {
      console.log(`⚠️ [${sessionName}] Terputus: ${reason}`);
    }
  });

  await client.initialize();
}

app.get('/reset-auth/:session', async (req, res) => {
  try {
    const { session } = req.params;
    const authPath = path.join(__dirname, `.wwebjs_auth/session-${session}`);

    // Kirim respon dulu agar browser tidak timeout
    res.send(`🔄 Reset sedang diproses untuk ${session}. Tunggu beberapa detik...`);

    // Lanjut proses di background (tidak blokir fetch)
    setTimeout(async () => {
      try {
        if (fs.existsSync(authPath)) {
          fs.rmSync(authPath, { recursive: true, force: true });
          console.log(`🗑️ Auth ${session} dihapus.`);
        }

        if (waClients[session]) {
          await waClients[session].destroy();
          delete waClients[session];
          connectionStatus[session] = { connected: false, number: null };
          delete qrCodes[session];
        }

        console.log(`🚀 Restarting session ${session}...`);
        await startSock(session);
      } catch (err) {
        console.warn(`⚠️ Tidak bisa reset ${session}:`, err.message);
      }
    }, 500); // delay 0.5 detik supaya tidak blokir response

  } catch (err) {
    console.error('❌ Gagal reset auth:', err.message);
    res.status(500).send('Terjadi kesalahan saat reset auth.');
  }
});

// ===============================
// SOCKET.IO REALTIME SETUP
// ===============================
const http = require('http');
const { Server } = require('socket.io');

const server = http.createServer(app);
const io = new Server(server, {
  pingTimeout: 60000,       // default 20000 — terlalu singkat
  pingInterval: 25000,      // jaga heartbeat supaya koneksi stabil
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});
global.io = io; // supaya bisa diakses dari mana pun

io.on("connection", (socket) => {
  console.log("⚡ Client terhubung ke Socket.IO:", socket.id);

  socket.on("disconnect", (reason) => {
    console.log("❌ Client terputus:", socket.id, "Reason:", reason);
  });

  socket.on("error", (err) => {
    console.error("⚠️ Socket error:", err);
  });
});


// ===============================
// START SERVER & MULTI BOT
// ===============================
server.listen(3000, () => {
  console.log('🌐 Server berjalan di http://localhost:3000 (Realtime aktif)');
});


(async () => {
  for (const s of SESSIONS) {
    console.log(`🚀 Memulai ${s}...`);
    let success = false;

    // Jalankan sesi dan tunggu sampai login sukses atau gagal
    await new Promise(async (resolve) => {
      await startSock(s);

      const checkStatus = setInterval(() => {
        const status = connectionStatus[s];

        if (status?.connected) {
          console.log(`✅ ${s} berhasil terhubung ke nomor ${status.number}`);
          success = true;
          clearInterval(checkStatus);
          resolve();
        }

        // Jika sesi gagal atau QR tidak diselesaikan setelah 90 detik
        if (!status?.connected && !qrCodes[s]) {
          console.log(`⚠️ ${s} gagal login atau QR tidak dipindai, lanjut ke sesi berikutnya...`);
          clearInterval(checkStatus);
          resolve();
        }
      }, 5000); // cek status tiap 5 detik

      // timeout otomatis biar tidak stuck
      setTimeout(() => {
        if (!success) {
          console.log(`⏰ Timeout: ${s} belum login setelah 2 menit, lanjut ke sesi berikutnya...`);
          clearInterval(checkStatus);
          resolve();
        }
      }, 120000);
    });
  }

  console.log("✅ Semua sesi sudah diproses.");
})();


