const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const { GoogleGenAI } = require('@google/genai');

const dbPath = path.join(__dirname, '..', 'data', 'db.json');

// Helper to read db
function readDb() {
  try {
    if (!fs.existsSync(dbPath)) {
      fs.writeFileSync(dbPath, JSON.stringify({ quizzes: [] }));
    }
    const data = fs.readFileSync(dbPath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error reading DB:', error);
    return { quizzes: [] };
  }
}

// Helper to write db
function writeDb(data) {
  try {
    fs.writeFileSync(dbPath, JSON.stringify(data, null, 2), 'utf8');
  } catch (error) {
    console.error('Error writing DB:', error);
  }
}

// GET /api/quizzes
router.get('/', (req, res) => {
  const db = readDb();
  res.json(db.quizzes);
});

// POST /api/quizzes/generate
router.post('/generate', async (req, res, next) => {
  try {
    const { text, apiKey, title, numQuestions } = req.body;
    if (!text || !apiKey || !title) {
      return res.status(400).json({ error: 'Missing required parameters: text, apiKey, and title are required.' });
    }

    const limit = Math.max(3, Math.min(15, parseInt(numQuestions || 5, 10)));

    const ai = new GoogleGenAI({ apiKey });
    
    const systemPrompt = `You are a strict JSON generator.
Generate a quiz based on the provided reading material.
Generate EXACTLY ${limit} multiple choice questions.
For each question, provide 4 options and the correct answer. The correct answer MUST be an exact textual match to one of the options.
Output ONLY a valid JSON array of question objects, with this structure:
[
  {
    "question": "Question text?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctAnswer": "Option A"
  }
]
No extra conversational text. Return only the JSON block.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite',
      contents: [
        { role: 'user', parts: [{ text: `${systemPrompt}\n\nReading Material:\n${text}` }] }
      ]
    });

    let rawText = response.text || '';
    
    // Clean up code blocks markdown if present
    rawText = rawText.trim();
    if (rawText.startsWith('```')) {
      rawText = rawText.replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim();
    }

    let questionsArray;
    try {
      questionsArray = JSON.parse(rawText);
    } catch (parseErr) {
      console.error('Failed to parse AI response as JSON:', rawText);
      return res.status(500).json({ error: 'Failed to generate a valid quiz JSON structure from the AI model.' });
    }

    const newQuiz = {
      id: Date.now().toString(),
      title,
      createdAt: new Date().toISOString(),
      questions: questionsArray
    };

    const db = readDb();
    db.quizzes.unshift(newQuiz);
    writeDb(db);

    res.json(newQuiz);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
