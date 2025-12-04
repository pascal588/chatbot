const fs = require("fs");
const path = require("path");

const CONFIG_PATH = path.join(__dirname, "../../config.json");

let aiEnabled = true;

// Baca nilai awal
if (fs.existsSync(CONFIG_PATH)) {
  const raw = JSON.parse(fs.readFileSync(CONFIG_PATH));
  aiEnabled = raw.ai_enabled;
}

function setAIStatus(status) {
  aiEnabled = status;
  fs.writeFileSync(CONFIG_PATH, JSON.stringify({ ai_enabled: status }, null, 2));
  console.log(`⚙️ AI Auto Reply diubah menjadi: ${status ? "ON" : "OFF"}`);
}

module.exports = { aiEnabled, setAIStatus };
