import express from "express";
import { Product } from "../models/Product.js";
import { auth, adminOnly } from "../middleware/auth.js";
import { User } from "../models/User.js";
import { Order } from "../models/Order.js";
import { cacheMiddleware, invalidateCache } from "../middleware/cache.js";

const router = express.Router();

// Cache products list for 5 minutes
router.get("/", cacheMiddleware(300), async (_req, res) => {
  const products = await Product.find().sort({ createdAt: -1 }).lean();
  return res.json(products);
});

// Cache search results for 1 minute (more volatile)
router.get("/search", cacheMiddleware(60), async (req, res) => {
  const { query = "", category = "", brand = "", minPrice, maxPrice, rating } = req.query;
  const where = {};

  if (query) {
    where.$or = [{ name: { $regex: query, $options: "i" } }, { description: { $regex: query, $options: "i" } }];
  }
  if (category) where.category = { $regex: category, $options: "i" };
  if (brand) where.brand = { $regex: brand, $options: "i" };
  if (rating) where.rating = { $gte: Number(rating) || 0 };
  if (minPrice || maxPrice) {
    where.price = {};
    if (minPrice) where.price.$gte = Number(minPrice);
    if (maxPrice) where.price.$lte = Number(maxPrice);
  }

  const products = await Product.find(where).sort({ createdAt: -1 }).limit(40).lean();
  return res.json(products);
});

// Cache suggestions for 1 hour
router.get("/suggestions", cacheMiddleware(3600), async (req, res) => {
  const q = String(req.query.q || "").trim();
  if (!q) return res.json([]);
  const products = await Product.find({ name: { $regex: q, $options: "i" } }).select("name category brand").limit(8).lean();
  const suggestions = products.map((p) => `${p.name}${p.brand ? ` (${p.brand})` : ""}`);
  return res.json(suggestions);
});

router.get("/recommendations/me", auth, async (req, res) => {
  const user = await User.findById(req.user._id).select("viewedProducts clickedProducts").lean();
  const interactedIds = [...(user.viewedProducts || []), ...(user.clickedProducts || [])].map((id) => String(id));

  const viewed = interactedIds.length ? await Product.find({ _id: { $in: interactedIds } }).select("category").lean() : [];
  const preferredCategories = [...new Set(viewed.map((p) => p.category).filter(Boolean))];

  const purchasedOrders = await Order.find({ user: req.user._id }).select("items.product").lean();
  const purchasedIds = purchasedOrders.flatMap((o) => o.items.map((item) => String(item.product)));

  const trending = await Product.find().sort({ views: -1, clicks: -1, rating: -1, createdAt: -1 }).limit(20).lean();
  const byCategory = preferredCategories.length
    ? await Product.find({ category: { $in: preferredCategories } }).sort({ rating: -1, views: -1 }).limit(20).lean()
    : [];

  const merged = [...byCategory, ...trending].filter(
    (p, idx, arr) =>
      !purchasedIds.includes(String(p._id)) && arr.findIndex((x) => String(x._id) === String(p._id)) === idx
  );
  return res.json(merged.slice(0, 12));
});

router.post("/:id/view", auth, async (req, res) => {
  const product = await Product.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } }, { new: true }).lean();
  if (!product) return res.status(404).json({ message: "Product not found" });
  await User.findByIdAndUpdate(req.user._id, { $addToSet: { viewedProducts: product._id } });
  return res.json({ ok: true });
});

router.post("/:id/click", auth, async (req, res) => {
  const product = await Product.findByIdAndUpdate(req.params.id, { $inc: { clicks: 1 } }, { new: true }).lean();
  if (!product) return res.status(404).json({ message: "Product not found" });
  await User.findByIdAndUpdate(req.user._id, { $addToSet: { clickedProducts: product._id } });
  return res.json({ ok: true });
});

// Cache individual product for 10 minutes
router.get("/:id", cacheMiddleware(600), async (req, res) => {
  const product = await Product.findById(req.params.id).lean();
  if (!product) {
    return res.status(404).json({ message: "Product not found" });
  }
  return res.json(product);
});

router.post("/", auth, adminOnly, async (req, res) => {
  try {
    const product = await Product.create(req.body);
    invalidateCache(/\/api\/products/); // Invalidate all product related caches
    return res.status(201).json(product);
  } catch {
    return res.status(400).json({ message: "Invalid product payload" });
  }
});

router.put("/:id", auth, adminOnly, async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }
    invalidateCache(/\/api\/products/);
    return res.json(product);
  } catch {
    return res.status(400).json({ message: "Invalid product payload" });
  }
});

router.delete("/:id", auth, adminOnly, async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) {
    return res.status(404).json({ message: "Product not found" });
  }
  invalidateCache(/\/api\/products/);
  return res.json({ message: "Product deleted" });
});

export default router;
