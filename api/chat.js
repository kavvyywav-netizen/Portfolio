/**
 * Vercel Serverless Function: /api/chat
 * Proxies visitor questions to Google Gemini (or OpenAI) securely on the server.
 * API keys stay in Vercel Environment Variables and are NEVER exposed to the browser.
 */
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { message, portfolioContext } = req.body || {};
  if (!message || typeof message !== "string") {
    return res.status(400).json({ error: "Message is required" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    // Signal frontend to use its built-in deterministic portfolio assistant
    return res.status(503).json({ error: "LLM API key not configured" });
  }

  const systemPrompt = `You are Aria, Kavya's friendly, professional mini AI assistant on her personal portfolio website.
Kavya is an aspiring Generative AI Developer and Web Developer skilled in Python, Java, HTML, CSS, JavaScript, SQL, LLMs, and RAG.
Answer concisely (2-4 sentences), warmly, and accurately using ONLY this portfolio data:
${JSON.stringify(portfolioContext)}
If asked about sharing notes, tell the visitor to switch to the 'Share Notes' tab right above the chat box.`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [{ text: `${systemPrompt}\n\nVisitor question: ${message}` }]
            }
          ]
        })
      }
    );

    const data = await response.json();
    const reply =
      data?.candidates?.[0]?.content?.parts?.[0]?.text ||
      "I'm here to help you explore Kavya's completed AI projects, skills, and certifications!";

    return res.status(200).json({ reply });
  } catch (error) {
    return res.status(500).json({ error: "Failed to generate assistant response" });
  }
}
