const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const qrcode = require('qrcode');
const { Client, LocalAuth } = require('whatsapp-web.js');
const { GoogleGenAI } = require('@google/genai');

const configPath = path.join(__dirname, '..', 'data', 'whatsapp_config.json');

// Global connection state
let clientStatus = 'disconnected'; // 'disconnected', 'connecting', 'qr', 'connected'
let qrCodeBase64 = '';
let client = null;

// Load Config Helpers
function readConfig() {
  try {
    if (!fs.existsSync(configPath)) {
      fs.writeFileSync(configPath, JSON.stringify({
        apiKey: '',
        kb: '',
        respondGroups: false,
        respondChannels: false,
        strictMode: false
      }, null, 2));
    }
    return JSON.parse(fs.readFileSync(configPath, 'utf8'));
  } catch (error) {
    console.error('Error reading whatsapp config:', error);
    return {};
  }
}

function writeConfig(cfg) {
  try {
    fs.writeFileSync(configPath, JSON.stringify(cfg, null, 2), 'utf8');
  } catch (error) {
    console.error('Error writing whatsapp config:', error);
  }
}

// Initialize Whatsapp Client
function initWhatsappClient() {
  if (client) {
    try {
      client.destroy();
    } catch (e) {
      console.error('Error destroying client:', e);
    }
  }

  clientStatus = 'connecting';
  qrCodeBase64 = '';

  client = new Client({
    authStrategy: new LocalAuth({
      clientId: "dxstech-edu-session"
    }),
    puppeteer: {
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu'
      ]
    }
  });

  client.on('qr', (qr) => {
    clientStatus = 'qr';
    qrcode.toDataURL(qr, (err, url) => {
      if (!err) {
        qrCodeBase64 = url;
      }
    });
  });

  client.on('ready', () => {
    clientStatus = 'connected';
    qrCodeBase64 = '';
    console.log('WhatsApp Web Client is ready!');
  });

  client.on('auth_failure', (msg) => {
    console.error('WhatsApp Auth failure:', msg);
    clientStatus = 'disconnected';
    qrCodeBase64 = '';
    // Reinitialize client
    setTimeout(initWhatsappClient, 5000);
  });

  client.on('disconnected', (reason) => {
    console.log('WhatsApp Client disconnected:', reason);
    clientStatus = 'disconnected';
    qrCodeBase64 = '';
    // Reinitialize client
    setTimeout(initWhatsappClient, 5000);
  });

  // Auto-responder message handling
  client.on('message', async (msg) => {
    try {
      const config = readConfig();
      if (!config.apiKey || !config.kb) return;

      // Group checks
      const isGroup = msg.from.endsWith('@g.us');
      if (isGroup && !config.respondGroups) {
        return;
      }

      // Channel checks / broadcast notifications checks (if applicable)
      // Usually channels are broadcast posts or read-only, but let's be safe
      const isChannel = msg.from.endsWith('@newsletter');
      if (isChannel && !config.respondChannels) {
        return;
      }

      // Initialize Gemini SDK
      const ai = new GoogleGenAI({ apiKey: config.apiKey });
      
      let systemPrompt = `You are a helpful automated assistant for DxSTech Edu.
Here is your knowledge base:
---
${config.kb}
---
Instructions:
`;

      if (config.strictMode) {
        systemPrompt += `If the answer to the user's question cannot be found or inferred directly from the knowledge base, you MUST respond EXACTLY with this phrase and NOTHING ELSE:
"Lo siento, solo puedo responder preguntas sobre la base de conocimiento proporcionada."`;
      } else {
        systemPrompt += `Answer the question using the knowledge base. If not in the knowledge base, you may answer using general knowledge but prioritize the knowledge base and stay friendly.`;
      }

      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite',
        contents: msg.body,
        config: {
          systemInstruction: systemPrompt
        }
      });

      const replyText = response.text || '';
      if (replyText.trim()) {
        await msg.reply(replyText);
      }
    } catch (err) {
      console.error('Error in whatsapp autoresponder:', err);
    }
  });

  client.initialize().catch((err) => {
    console.error('WhatsApp Client init error:', err);
    clientStatus = 'disconnected';
  });
}

// Start client initialization
initWhatsappClient();

// Endpoints
router.get('/status', (req, res) => {
  res.json({
    status: clientStatus,
    qr: qrCodeBase64
  });
});

router.get('/config', (req, res) => {
  res.json(readConfig());
});

router.post('/config', (req, res) => {
  const { apiKey, kb, respondGroups, respondChannels, strictMode } = req.body;
  const current = readConfig();

  const newConfig = {
    apiKey: apiKey !== undefined ? apiKey : current.apiKey,
    kb: kb !== undefined ? kb : current.kb,
    respondGroups: respondGroups !== undefined ? !!respondGroups : current.respondGroups,
    respondChannels: respondChannels !== undefined ? !!respondChannels : current.respondChannels,
    strictMode: strictMode !== undefined ? !!strictMode : current.strictMode
  };

  writeConfig(newConfig);
  res.json({ success: true, config: newConfig });
});

// Mass messaging with delay logic
router.post('/send', async (req, res) => {
  try {
    if (clientStatus !== 'connected' || !client) {
      return res.status(400).json({ error: 'WhatsApp client is not connected. Connect first.' });
    }

    const { numbers, message } = req.body;
    if (!numbers || !Array.isArray(numbers) || numbers.length === 0) {
      return res.status(400).json({ error: 'Numbers list must be a non-empty array' });
    }
    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Message must be a non-empty string' });
    }

    const results = [];
    for (let i = 0; i < numbers.length; i++) {
      let rawNumber = numbers[i].toString().trim();
      if (!rawNumber) continue;

      // Sanitize: remove +, spaces, dashes
      let cleanNumber = rawNumber.replace(/[\s\+\-]/g, '');

      // Append suffix if not present
      if (!cleanNumber.endsWith('@c.us')) {
        cleanNumber = `${cleanNumber}@c.us`;
      }

      // Safe sleep logic (1 second)
      if (i > 0) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }

      try {
        await client.sendMessage(cleanNumber, message);
        results.push({ number: rawNumber, status: 'success' });
      } catch (err) {
        console.error(`Failed to send to ${rawNumber}:`, err);
        results.push({ number: rawNumber, status: 'error', error: err.message });
      }
    }

    res.json({ results });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
