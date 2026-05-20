import dotenv from "dotenv";
// Use global `fetch` available in modern Node.js (v18+). Removed node-fetch dependency.

dotenv.config();

const GROQ_API_KEY = process.env.GROQ_API_KEY || process.env.GROK_API_KEY || process.env.GEMINI_API_KEY;

export const generateSEOWithAI = async (product) => {
  const prompt = `
You are an expert SEO specialist for an e-commerce platform.
Generate comprehensive SEO metadata for this product. Return ONLY valid JSON, no markdown.

Product Information:
- Name: ${product.productName}
- Description: ${product.description || "No description provided"}
- Category: ${product.category || "General"}
- Price: ${product.price ? `$${product.price}` : "Not specified"}

Generate the following JSON object:
{
  "pageTitle": "SEO-optimised page title (50-60 chars), include product name and a benefit",
  "metaDescription": "Compelling meta description (150-160 chars) that drives clicks, include a call to action",
  "metaKeywords": "8-12 comma-separated keywords including product name, category, related terms",
  "seoSlug": "url-friendly-slug-from-product-name",
  "canonicalUrl": "/products/url-friendly-slug-from-product-name",
  "robotsTag": "index, follow",
  "openGraphTags": {
    "title": "Open Graph title (same or similar to pageTitle)",
    "description": "OG description (same or similar to metaDescription)",
    "type": "product"
  },
  "twitterCardTags": {
    "title": "Twitter card title",
    "description": "Twitter card description (shorter, punchy)",
    "card": "summary_large_image"
  }
}

Rules:
- pageTitle: include the exact product name, be specific, 50-60 characters
- metaDescription: mention price or value prop if known, end with a CTA like "Order now" or "Get yours today"
- metaKeywords: start with the product name, then synonyms, category terms, and buyer intent keywords
- seoSlug: lowercase, hyphens only, derived from product name

Return ONLY the JSON object. No explanation, no markdown.
`;

  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${GROQ_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: "You are a precise SEO specialist. Always return valid JSON only, no markdown, no explanation." },
        { role: "user", content: prompt },
      ],
      temperature: 0.3,
      max_tokens: 1024,
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Groq API error ${response.status}: ${err}`);
  }

  const json = await response.json();
  const rawText = json.choices?.[0]?.message?.content || "";
  const cleaned = rawText.replace(/```json\s*/gi, "").replace(/```\s*/g, "").trim();
  return JSON.parse(cleaned);
};

export default generateSEOWithAI;
