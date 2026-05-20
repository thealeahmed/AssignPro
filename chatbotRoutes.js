/**
 * chatbotRoutes.js  –  UPGRADED
 *
 * Adds two new endpoints used by the SEO chatbot:
 *
 *   POST  /chatbot/seo-generate        – AI generates full SEO for a product
 *   PATCH /products/:id/seo            – Saves approved SEO to DB
 *
 * Existing endpoints are unchanged.
 */

import express from "express";
import { optionalAuth, auth } from "../middleware/auth.js";
import { Product } from "../models/Product.js";
import { chatOrchestrator } from "../chatbot/orchestrator.js";
import { actionLogger } from "../chatbot/logger.js";

const router = express.Router();

// ─────────────────────────────────────────────────────────────────────────────
//  Existing endpoints (unchanged)
// ─────────────────────────────────────────────────────────────────────────────

router.post("/message", optionalAuth, async (req, res) => {
  const message = String(req.body.message || "").trim();
  if (!message) return res.status(400).json({ success: false, error: "Message is required" });

  try {
    if (req.body.confirmationAction) {
      const result = await chatOrchestrator.handleConfirmation(
        message, req.body.confirmationAction, req.body.confirmationItemId, req.user, actionLogger
      );
      return res.json(result);
    }
    const response = await chatOrchestrator.handleMessage(message, req.user || null, actionLogger);
    return res.json(response);
  } catch (error) {
    actionLogger.log("message_handler_error", "error", { error: error.message }, req.user?._id);
    return res.status(500).json({ success: false, type: "error", error: "An error occurred." });
  }
});

router.get("/health", (_req, res) => res.json({ status: "ok", chatbot: "operational", timestamp: new Date().toISOString() }));

router.get("/analytics", auth, async (req, res) => {
  if (req.user?.role !== "ADMIN") return res.status(403).json({ error: "Admin access required" });
  try {
    const daysBack = parseInt(req.query.days) || 1;
    const logs = actionLogger.getLogs(daysBack);
    const analysis = actionLogger.analyze(logs);
    return res.json({ period: `Last ${daysBack} day(s)`, analysis, timestamp: new Date().toISOString() });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

router.get("/suggestions", async (req, res) => {
  const q = String(req.query.q || "").trim();
  if (!q || q.length < 2) return res.json([]);
  try {
    const products = await Product.find({ name: { $regex: q, $options: "i" }, status: { $ne: "deleted" } })
      .select("name category brand").limit(8);
    return res.json(products.map(p => `${p.name}${p.brand ? ` (${p.brand})` : ""}`));
  } catch {
    return res.json([]);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
//  NEW: AI SEO Generation endpoint
//
//  POST /chatbot/seo-generate
//  Body: { productId, productName, description, category, price }
//  Auth: Admin only
//
//  Calls Groq (Llama 3) to produce a full SEO object, then saves it to DB.
// ─────────────────────────────────────────────────────────────────────────────

const GROQ_API_KEY = process.env.GROQ_API_KEY || process.env.GROK_API_KEY || process.env.GEMINI_API_KEY;

const generateSEOWithAI = async (product) => {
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
        {
          role: "system",
          content: "You are a precise SEO specialist. Always return valid JSON only, no markdown, no explanation.",
        },
        { role: "user", content: prompt },
      ],
      temperature: 0.3, // Low temp for consistent, factual SEO output
      max_tokens: 1024,
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Groq API error ${response.status}: ${err}`);
  }

  const json = await response.json();
  const rawText = json.choices?.[0]?.message?.content || "";

  // Strip any accidental markdown code fences
  const cleaned = rawText.replace(/```json\s*/gi, "").replace(/```\s*/g, "").trim();
  return JSON.parse(cleaned);
};

router.post("/seo-generate", auth, async (req, res) => {
  // Admin only
  if (req.user?.role !== "ADMIN") {
    return res.status(403).json({ success: false, error: "Admin access required" });
  }

  const { productId, productName, description, category, price } = req.body;

  if (!productName) {
    return res.status(400).json({ success: false, error: "productName is required" });
  }

  try {
    // Generate SEO via AI
    const seo = await generateSEOWithAI({ productName, description, category, price });

    // Auto-save to DB if productId is provided
    if (productId) {
      await Product.findByIdAndUpdate(productId, { $set: { seo } }, { new: true });
      actionLogger.log("seo_generated", "success", { productId, productName }, req.user._id);
    }

    return res.json({
      success: true,
      productId,
      productName,
      seo,
    });
  } catch (err) {
    actionLogger.log("seo_generation_error", "error", { error: err.message, productName }, req.user._id);
    console.error("SEO generation error:", err.message);
    return res.status(500).json({ success: false, error: "Failed to generate SEO. Check your AI API key." });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
//  NEW: Save SEO to product
//
//  PATCH /products/:id/seo
//  Body: { seo: { pageTitle, metaDescription, ... } }
//  Auth: Admin only
// ─────────────────────────────────────────────────────────────────────────────

router.patch("/products/:id/seo", auth, async (req, res) => {
  if (req.user?.role !== "ADMIN") {
    return res.status(403).json({ success: false, error: "Admin access required" });
  }

  const { seo } = req.body;
  if (!seo) return res.status(400).json({ success: false, error: "seo object is required" });

  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { $set: { seo } },
      { new: true }
    );

    if (!product) return res.status(404).json({ success: false, error: "Product not found" });

    actionLogger.log("seo_saved", "success", { productId: product._id, productName: product.name }, req.user._id);

    return res.json({ success: true, product });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
