const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.post("/api/chat", async (req, res) => {
  try {
    const apiKey = process.env.GROQ_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        error: "Groq API key is missing. Check Render environment variables."
      });
    }

    const messages = Array.isArray(req.body.messages)
      ? req.body.messages
      : req.body.message
        ? [{ role: "user", content: req.body.message }]
        : [];

    if (!messages.length) {
      return res.status(400).json({
        error: "Message is required"
      });
    }

    const safeMessages = [
      {
        role: "system",
        content: "You are ZYRON AI, a helpful and intelligent AI assistant."
      },
      ...messages
        .filter(m =>
          ["user", "assistant"].includes(m.role) &&
          typeof m.content === "string"
        )
        .map(m => ({
          role: m.role,
          content: m.content
        }))
    ];

    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "openai/gpt-oss-120b",
          messages: safeMessages,
          temperature: 0.7,
          max_completion_tokens: 2048
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Groq API error:", data);
      return res.status(response.status).json({
        error: data.error?.message || "AI API request failed"
      });
    }

    res.json({
      reply: data.choices?.[0]?.message?.content ||
        "No response generated."
    });

  } catch (error) {
    console.error("Server error:", error);

    res.status(500).json({
      error: "Internal server error"
    });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`ZYRON AI running on port ${PORT}`);
});
