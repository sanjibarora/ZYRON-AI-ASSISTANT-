const express = require("express");
const path = require("path");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "1mb" }));

// Serve index.html, style.css and app.js from the project directory.
app.use(express.static(__dirname));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    service: "ZYRON AI",
    aiConfigured: Boolean(process.env.GROQ_API_KEY)
  });
});

app.post("/api/chat", async (req, res) => {
  try {
    if (!process.env.GROQ_API_KEY) {
      return res.status(503).json({
        error: "AI engine is not configured. Add GROQ_API_KEY in the Render environment settings."
      });
    }

    // The frontend sends { messages: [...] }. Also accept { message: "..." }
    // for compatibility with older clients.
    const incoming = Array.isArray(req.body.messages)
      ? req.body.messages
      : (typeof req.body.message === "string"
          ? [{ role: "user", content: req.body.message }]
          : []);

    const messages = incoming
      .filter(m =>
        m &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.trim()
      )
      .slice(-30)
      .map(m => ({ role: m.role, content: m.content.slice(0, 12000) }));

    if (!messages.length || messages[messages.length - 1].role !== "user") {
      return res.status(400).json({ error: "A user message is required." });
    }

    const upstream = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.GROQ_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
        messages: [
          {
            role: "system",
            content: "You are ZYRON AI, a helpful, clear and intelligent AI assistant. Be accurate, safe and friendly."
          },
          ...messages
        ],
        temperature: 0.7
      })
    });

    const data = await upstream.json();

    if (!upstream.ok) {
      console.error("Groq API error:", data.error?.message || upstream.statusText);
      return res.status(upstream.status).json({
        error: data.error?.message || "The AI provider returned an error."
      });
    }

    const reply = data.choices?.[0]?.message?.content;
    if (!reply) {
      return res.status(502).json({ error: "The AI provider returned an empty response." });
    }

    res.json({ reply });
  } catch (error) {
    console.error("Chat route error:", error);
    res.status(500).json({ error: "ZYRON AI server error. Please try again." });
  }
});

app.listen(PORT, () => {
  console.log(`ZYRON AI server is running on port ${PORT}`);
});
