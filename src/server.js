const express = require("express");
const cors = require("cors");
const { GoogleGenerativeAI } = require("@google/generative-ai");

const app = express();
app.use(cors());
app.use(express.json());

const PORT = 5000;
const CLINIC_NAME = "Prestige Aesthetics";

// IMPORTANT: API KEY MUST COME FROM ENVIRONMENT
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({
  model: "gemini-2.5-flash-preview-09-2025"
});

// CHAT ENDPOINT
app.post("/api/chat", async (req, res) => {
  try {
    const { messages } = req.body;
    const recentHistory = messages.slice(-10);

    const systemPrompt = `
You are the AI Medical Concierge for ${CLINIC_NAME}.
Tone: Professional, warm, premium.
Rules:
- Do NOT diagnose.
- If pricing is asked, say skin rejuvenation starts from PKR 18,000.
- Encourage booking a consultation.
- Keep responses under 3 sentences.
- End EVERY reply with:
"Disclaimer: This is for informational purposes only and not professional general medical information."
`;

    const chat = model.startChat({
      history: recentHistory.slice(0, -1).map(m => ({
        role: m.sender === "user" ? "user" : "model",
        parts: [{ text: m.text }]
      }))
    });

    const userMessage =
      systemPrompt + "\n\nUser: " +
      recentHistory[recentHistory.length - 1].text;

    const result = await chat.sendMessage(userMessage);
    res.json({ text: result.response.text() });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "AI service unavailable" });
  }
});

// SUMMARY ENDPOINT
app.post("/api/summarize", async (req, res) => {
  try {
    const { messages } = req.body;

    const transcript = messages
      .map(m => `${m.sender}: ${m.text}`)
      .join("\n");

    const prompt = `
Create an INTERNAL summary for the doctor.

Include:
1. Patient concerns
2. Mentioned treatments
3. Sentiment
4. Recommended next step

Conversation:
${transcript}
`;

    const result = await model.generateContent(prompt);
    res.json({ summary: result.response.text() });

  } catch (err) {
    res.status(500).json({ error: "Summary failed" });
  }
});

app.listen(PORT, () =>
  console.log(`AI Server running on port ${PORT}`)
);
