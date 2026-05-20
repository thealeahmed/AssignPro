import express from "express";
import { auth, adminOnly } from "../middleware/auth.js";
import { Product } from "../models/Product.js";
import { cacheMiddleware } from "../middleware/cache.js";

const router = express.Router();

// Helper function to generate SEO slug
const generateSeoSlug = (text) => {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
};

// Helper function to generate schema markup
const generateSchemaMarkup = (product) => {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": product.name,
    "description": product.description,
    "image": product.imageUrl,
    "brand": {
      "@type": "Brand",
      "name": product.brand || "AssignPro"
    },
    "offers": {
      "@type": "Offer",
      "price": product.price,
      "priceCurrency": "USD",
      "availability": product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock"
    },
    "aggregateRating": product.rating ? {
      "@type": "AggregateRating",
      "ratingValue": product.rating,
      "ratingCount": product.views || 0
    } : undefined
  };
};

/**
 * Dynamic sitemap.xml for Google/Bing indexing
 */
router.get("/sitemap.xml", cacheMiddleware(86400), async (req, res) => {
  try {
    const products = await Product.find({}).select("_id updatedAt seo").lean();
    const baseUrl = process.env.FRONTEND_URL || "http://localhost:5173";

    let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${baseUrl}/</loc>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${baseUrl}/about</loc>
    <changefreq>monthly</changefreq>
    <priority>0.5</priority>
  </url>
  <url>
    <loc>${baseUrl}/contact</loc>
    <changefreq>monthly</changefreq>
    <priority>0.5</priority>
  </url>`;

    products.forEach((product) => {
      const slug = product.seo?.seoSlug || product._id;
      xml += `
  <url>
    <loc>${baseUrl}/products/${slug}</loc>
    <lastmod>${product.updatedAt.toISOString().split("T")[0]}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`;
    });

    xml += "\n</urlset>";

    res.header("Content-Type", "application/xml");
    res.send(xml);
  } catch (err) {
    res.status(500).send("Error generating sitemap");
  }
});

/**
 * Dynamic robots.txt
 */
router.get("/robots.txt", cacheMiddleware(86400), (req, res) => {
  const baseUrl = process.env.FRONTEND_URL || "http://localhost:5173";
  const robots = `User-agent: *
Allow: /
Disallow: /admin/
Disallow: /cart
Disallow: /orders
Disallow: /login
Disallow: /register

Sitemap: ${baseUrl}/api/seo/sitemap.xml
`;
  res.header("Content-Type", "text/plain");
  res.send(robots);
});

// GET SEO settings for an entity
router.get("/:entityType/:entityId", cacheMiddleware(3600), async (req, res) => {
  try {
    const { entityType, entityId } = req.params;
    
    if (entityType !== "product") {
      return res.status(400).json({ message: "Invalid entity type" });
    }

    const product = await Product.findById(entityId);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    return res.json({
      seo: product.seo || {},
      legacySeo: {
        seoTitle: product.seoTitle,
        seoDescription: product.seoDescription,
        metaKeywords: product.metaKeywords
      }
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

// UPDATE SEO settings for an entity
router.put("/:entityType/:entityId", auth, adminOnly, async (req, res) => {
  try {
    const { entityType, entityId } = req.params;
    const seoData = req.body;

    if (entityType !== "product") {
      return res.status(400).json({ message: "Invalid entity type" });
    }

    const product = await Product.findById(entityId);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    // Update SEO fields
    product.seo = {
      pageTitle: seoData.pageTitle || product.seo?.pageTitle || "",
      metaDescription: seoData.metaDescription || product.seo?.metaDescription || "",
      metaKeywords: seoData.metaKeywords || product.seo?.metaKeywords || "",
      canonicalUrl: seoData.canonicalUrl || product.seo?.canonicalUrl || "",
      robotsTag: seoData.robotsTag || product.seo?.robotsTag || "index, follow",
      seoSlug: seoData.seoSlug || generateSeoSlug(product.name),
      schemaMarkup: seoData.schemaMarkup || product.seo?.schemaMarkup || {},
      openGraphTags: {
        title: seoData.openGraphTags?.title || product.seo?.openGraphTags?.title || "",
        description: seoData.openGraphTags?.description || product.seo?.openGraphTags?.description || "",
        image: seoData.openGraphTags?.image || product.seo?.openGraphTags?.image || product.imageUrl || "",
        type: seoData.openGraphTags?.type || product.seo?.openGraphTags?.type || "product",
        url: seoData.openGraphTags?.url || product.seo?.openGraphTags?.url || ""
      },
      twitterCardTags: {
        title: seoData.twitterCardTags?.title || product.seo?.twitterCardTags?.title || "",
        description: seoData.twitterCardTags?.description || product.seo?.twitterCardTags?.description || "",
        image: seoData.twitterCardTags?.image || product.seo?.twitterCardTags?.image || product.imageUrl || "",
        card: seoData.twitterCardTags?.card || product.seo?.twitterCardTags?.card || "summary_large_image"
      }
    };

    await product.save();

    return res.json({
      message: "SEO settings updated successfully",
      seo: product.seo
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

// AUTO-GENERATE SEO settings for an entity
router.post("/:entityType/:entityId/generate", auth, adminOnly, async (req, res) => {
  try {
    const { entityType, entityId } = req.params;

    if (entityType !== "product") {
      return res.status(400).json({ message: "Invalid entity type" });
    }

    const product = await Product.findById(entityId);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    // Auto-generate SEO data
    const seoSlug = generateSeoSlug(product.name);
    const schemaMarkup = generateSchemaMarkup(product);

    product.seo = {
      pageTitle: `${product.name} - Buy Online | AssignPro`,
      metaDescription: `Buy ${product.name} at best price. ${product.description.substring(0, 100)}...`,
      metaKeywords: `${product.name}, ${product.category}, ${product.brand}, buy online`,
      canonicalUrl: `${process.env.FRONTEND_URL || "http://localhost:5173"}/products/${product._id}`,
      robotsTag: "index, follow",
      seoSlug,
      schemaMarkup,
      openGraphTags: {
        title: `${product.name} - AssignPro`,
        description: `Discover ${product.name} on AssignPro. ${product.description.substring(0, 80)}...`,
        image: product.imageUrl,
        type: "product",
        url: `${process.env.FRONTEND_URL || "http://localhost:5173"}/products/${product._id}`
      },
      twitterCardTags: {
        title: `${product.name} - AssignPro`,
        description: `${product.name}: $${product.price}. ⭐ ${product.rating}`,
        image: product.imageUrl,
        card: "summary_large_image"
      }
    };

    await product.save();

    return res.json({
      message: "SEO settings auto-generated successfully",
      seo: product.seo
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

// Update specific SEO field
router.patch("/:entityType/:entityId/field", auth, adminOnly, async (req, res) => {
  try {
    const { entityType, entityId } = req.params;
    const { field, value } = req.body;

    if (entityType !== "product") {
      return res.status(400).json({ message: "Invalid entity type" });
    }

    if (!field || !value) {
      return res.status(400).json({ message: "Field and value are required" });
    }

    const product = await Product.findById(entityId);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    // Handle nested fields
    if (field.includes(".")) {
      const parts = field.split(".");
      let target = product.seo || {};
      
      for (let i = 0; i < parts.length - 1; i++) {
        target[parts[i]] = target[parts[i]] || {};
        target = target[parts[i]];
      }
      
      target[parts[parts.length - 1]] = value;
    } else {
      product.seo[field] = value;
    }

    await product.save();

    return res.json({
      message: `SEO field ${field} updated successfully`,
      seo: product.seo
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

export default router;
