// src/api/APItoggleAI.js
const express = require("express");
const router = express.Router();
const db = require("../db");

// Import state AI global
const { aiEnabled, setAIStatus } = require("../state/aiState");

// =====================================================
// GET: STATUS AI PER DEPARTEMEN
// =====================================================
router.get("/toggle-ai-departemen", async (req, res) => {
  try {
    const departemen = req.query.departemen;

    if (!departemen) {
      return res.json({ ai_enabled: false });
    }

    const [rows] = await db.query(
      "SELECT ai_enabled FROM departemen WHERE departemen = ?",
      [departemen]
    );

    if (!rows.length) {
      return res.json({ ai_enabled: false });
    }

    res.json({ ai_enabled: rows[0].ai_enabled === 1 });
  } catch (err) {
    console.error("❌ Error toggle-ai-departemen:", err.message);
    res.status(500).json({ ai_enabled: false });
  }
});

// =====================================================
// POST: UPDATE STATUS AI PER DEPARTEMEN
// =====================================================
router.post("/toggle-ai-departemen", async (req, res) => {
  try {
    const { departemen, enabled } = req.body;

    await db.query(
      "UPDATE departemen SET ai_enabled = ? WHERE departemen = ?",
      [enabled ? 1 : 0, departemen]
    );

    res.json({ success: true });
  } catch (err) {
    console.error("❌ Error update ai departemen:", err.message);
    res.status(500).json({ success: false });
  }
});

// =====================================================
// GET: GLOBAL AI STATUS
// =====================================================
router.get("/toggle-ai", async (req, res) => {
  res.json({ ai_enabled: aiEnabled });
});

// =====================================================
// POST: UPDATE GLOBAL AI STATUS (from frontend)
// =====================================================
router.post("/toggle-ai", async (req, res) => {
  try {
    const { enabled } = req.body;

    setAIStatus(!!enabled);

    res.json({
      success: true,
      ai_enabled: enabled
    });
  } catch (err) {
    console.error("❌ Gagal update AI global:", err.message);
    res.status(500).json({ success: false });
  }
});

module.exports = router;
