import dotenv from "dotenv";
dotenv.config();

// Support multiple environment variable names for convenience
const apiKey = process.env.GROQ_API_KEY || process.env.GROK_API_KEY || process.env.GEMINI_API_KEY;

if (!apiKey) {
  throw new Error("Missing AI API key. Set GROQ_API_KEY in your environment.");
}

/**
 * Parses response from Groq/OpenAI compatible APIs
 */
const parseAIResponse = (json) => {
  if (!json) return "";
  if (typeof json === "string") return json;

  // Handle OpenAI/Groq format
  if (json.choices && json.choices.length > 0) {
    const message = json.choices[0].message;
    if (message && message.content) {
      if (typeof message.content === "string") return message.content;
      if (Array.isArray(message.content)) {
        return message.content.map(item => item.text || "").join("");
      }
    }
  }

  // Fallback for other formats
  if (json.output?.[0]?.content) return json.output[0].content;
  if (json.text) return json.text;
  
  return JSON.stringify(json);
};

export const model = {
  /**
   * Generates content using Groq's API
   * Uses Llama 3 for fast, reliable responses
   */
  generateContent: async (message) => {
    try {
      const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          messages: [
            {
              role: "system",
              content: "You are a helpful AI assistant for AssignPro, an e-commerce platform for services and products. Be concise, professional, and friendly. You can help users browse products, manage their cart, track orders, and get recommendations."
            },
            {
              role: "user",
              content: message
            }
          ],
          temperature: 0.7,
          max_tokens: 1024
        })
      });

      const textBody = await response.text();
      
      if (!response.ok) {
        let errorMessage = response.statusText;
        try {
          const errorJson = JSON.parse(textBody);
          errorMessage = errorJson?.error?.message || errorJson?.message || JSON.stringify(errorJson);
        } catch {
          if (textBody?.trim()) errorMessage = textBody;
        }
        throw new Error(`Groq API error ${response.status}: ${errorMessage}`);
      }

      const json = JSON.parse(textBody);
      const parsedText = parseAIResponse(json);

      return {
        response: {
          text: async () => parsedText
        }
      };
    } catch (err) {
      console.error("AI Generation Error:", err.message);
      throw err;
    }
  }
};
