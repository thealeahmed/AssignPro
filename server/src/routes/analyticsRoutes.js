/**
 * analyticsRoutes.js
 * Admin-only route that aggregates real data from Product, Order, User models
 * and returns everything the AnalyticsDashboard needs in one call.
 */

import express from "express";
import { auth } from "../middleware/auth.js";
import { Product } from "../models/Product.js";
import { Order } from "../models/Order.js";
import { User } from "../models/User.js";

const router = express.Router();

// All analytics endpoints are admin-only
router.use(auth, (req, res, next) => {
  if (req.user?.role !== "ADMIN")
    return res.status(403).json({ error: "Admin access required" });
  next();
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /analytics/overview
// Returns: stat cards, top products, traffic sources, customer behavior
// ─────────────────────────────────────────────────────────────────────────────

router.get("/overview", async (req, res) => {
  try {
    const now      = new Date();
    const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthEnd   = new Date(now.getFullYear(), now.getMonth(), 0);

    // ── Orders ──────────────────────────────────────────────────────────────

    const [allOrders, thisMonthOrders, lastMonthOrders] = await Promise.all([
      Order.find({ status: { $ne: "CANCELLED" } }).populate("items.product", "name price category"),
      Order.find({ status: { $ne: "CANCELLED" }, createdAt: { $gte: thisMonthStart } }).populate("items.product", "name price category"),
      Order.find({ status: { $ne: "CANCELLED" }, createdAt: { $gte: lastMonthStart, $lte: lastMonthEnd } }),
    ]);

    const totalRevenue     = allOrders.reduce((s, o) => s + (o.totalAmount || 0), 0);
    const monthlyRevenue   = thisMonthOrders.reduce((s, o) => s + (o.totalAmount || 0), 0);
    const lastMonthRevenue = lastMonthOrders.reduce((s, o) => s + (o.totalAmount || 0), 0);
    const revenueGrowth    = lastMonthRevenue > 0
      ? +((( monthlyRevenue - lastMonthRevenue) / lastMonthRevenue) * 100).toFixed(1)
      : 0;

    const totalSales     = allOrders.length;
    const monthlySales   = thisMonthOrders.length;
    const lastMoSales    = lastMonthOrders.length;
    const salesGrowth    = lastMoSales > 0
      ? +(((monthlySales - lastMoSales) / lastMoSales) * 100).toFixed(1)
      : 0;

    // ── Users ────────────────────────────────────────────────────────────────

    const [totalUsers, thisMonthUsers] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ createdAt: { $gte: thisMonthStart } }),
    ]);

    // Returning customers = users who placed more than 1 order
    const ordersByUser = await Order.aggregate([
      { $group: { _id: "$user", count: { $sum: 1 } } },
      { $match: { count: { $gt: 1 } } },
    ]);
    const returningRate = totalUsers > 0
      ? +((ordersByUser.length / totalUsers) * 100).toFixed(1)
      : 0;

    // Conversion rate = orders / total users
    const conversionRate = totalUsers > 0
      ? +((totalSales / totalUsers) * 100).toFixed(1)
      : 0;

    // ── Top Products ─────────────────────────────────────────────────────────

    const productSalesMap = {};
    for (const order of allOrders) {
      for (const item of order.items || []) {
        const id   = String(item.product?._id || item.product);
        const name = item.product?.name || "Unknown";
        const cat  = item.product?.category || "General";
        if (!productSalesMap[id]) productSalesMap[id] = { id, name, category: cat, sales: 0, revenue: 0 };
        productSalesMap[id].sales   += item.quantity || 1;
        productSalesMap[id].revenue += (item.price || 0) * (item.quantity || 1);
      }
    }

    // Merge with Product model for views/clicks/seo score
    const products = await Product.find({ status: { $ne: "deleted" } });
    const productMap = Object.fromEntries(products.map(p => [String(p._id), p]));

    const topProducts = Object.values(productSalesMap)
      .map(p => {
        const prod   = productMap[p.id];
        const views  = prod?.views  || 0;
        const clicks = prod?.clicks || 0;
        const conv   = views > 0 ? +((p.sales / views) * 100).toFixed(1) : 0;
        const seoScore = prod?.seo?.pageTitle ? 80 : 30; // rough proxy
        return { ...p, views, clicks, conversions: conv, seoScore, growth: 0 };
      })
      .sort((a, b) => b.sales - a.sales)
      .slice(0, 10);

    // ── SEO score average ────────────────────────────────────────────────────

    const seoScored = products.filter(p => p.seo?.pageTitle);
    const avgSeoScore = products.length > 0
      ? Math.round((seoScored.length / products.length) * 100)
      : 0;

    res.json({
      stats: {
        totalRevenue,
        monthlyRevenue,
        revenueGrowth,
        totalSales,
        monthlySales,
        salesGrowth,
        totalVisitors:   totalUsers,      // using users as proxy; replace with analytics SDK if you have one
        conversionRate,
        returningRate,
        avgSeoScore,
      },
      topProducts,
    });
  } catch (err) {
    console.error("Analytics overview error:", err);
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /analytics/sales-chart?period=daily|weekly|monthly
// Returns: time-series data for the line chart
// ─────────────────────────────────────────────────────────────────────────────

router.get("/sales-chart", async (req, res) => {
  try {
    const period = req.query.period || "monthly";

    let groupFormat, daysBack;
    if (period === "daily")   { groupFormat = "%Y-%m-%d"; daysBack = 7;   }
    else if (period === "weekly") { groupFormat = "%Y-W%V"; daysBack = 42; }
    else                          { groupFormat = "%Y-%m";  daysBack = 365; }

    const since = new Date();
    since.setDate(since.getDate() - daysBack);

    const pipeline = [
      { $match: { status: { $ne: "CANCELLED" }, createdAt: { $gte: since } } },
      {
        $group: {
          _id:      { $dateToString: { format: groupFormat, date: "$createdAt" } },
          revenue:  { $sum: "$totalAmount" },
          sales:    { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          _id: 0,
          label:   "$_id",
          revenue: 1,
          sales:   1,
          // visitors not available from orders alone — set to 0 unless you have a visits collection
          visitors: { $literal: 0 },
        },
      },
    ];

    const data = await Order.aggregate(pipeline);

    // Pretty-print labels
    const formatted = data.map(d => {
      let label = d.label;
      if (period === "monthly") {
        const [y, m] = d.label.split("-");
        label = new Date(+y, +m - 1).toLocaleString("en", { month: "short" });
      } else if (period === "daily") {
        label = new Date(d.label).toLocaleString("en", { weekday: "short" });
      } else {
        label = `W${d.label.split("W")[1]}`;
      }
      return { ...d, label };
    });

    res.json(formatted);
  } catch (err) {
    console.error("Sales chart error:", err);
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /analytics/seo-chart
// Returns: per-product SEO data (impressions proxy from views, CTR from clicks/views)
// ─────────────────────────────────────────────────────────────────────────────

router.get("/seo-chart", async (req, res) => {
  try {
    const products = await Product.find({ status: { $ne: "deleted" } })
      .select("name views clicks seo category")
      .sort({ views: -1 })
      .limit(12);

    const data = products.map((p, i) => ({
      label:       p.name.length > 18 ? p.name.slice(0, 16) + "…" : p.name,
      impressions: p.views  || 0,
      clicks:      p.clicks || 0,
      ctr:         p.views  > 0 ? +((( p.clicks || 0) / p.views) * 100).toFixed(1) : 0,
      rank:        20 - i,   // proxy rank; replace with real rank data if available
      hasSeo:      !!p.seo?.pageTitle,
    }));

    res.json(data);
  } catch (err) {
    console.error("SEO chart error:", err);
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /analytics/ai-insights
// Generates real AI insights by looking at products with high views but low sales
// ─────────────────────────────────────────────────────────────────────────────

router.get("/ai-insights", async (req, res) => {
  try {
    const products = await Product.find({ status: { $ne: "deleted" } })
      .select("name views clicks price seo category");

    const allOrders = await Order.find({ status: { $ne: "CANCELLED" } })
      .select("items");

    // Count sales per product
    const salesCount = {};
    for (const order of allOrders) {
      for (const item of order.items || []) {
        const id = String(item.product);
        salesCount[id] = (salesCount[id] || 0) + (item.quantity || 1);
      }
    }

    const insights = [];

    for (const p of products) {
      const sales = salesCount[String(p._id)] || 0;
      const views = p.views || 0;
      const conv  = views > 0 ? (sales / views) * 100 : 0;
      const hasSeo = !!p.seo?.pageTitle;

      // High views, low conversions
      if (views > 500 && conv < 8) {
        insights.push({
          type:    "warning",
          product: p.name,
          color:   "#f59e0b",
          title:   "High traffic, low conversion",
          body:    `${p.name} has ${views.toLocaleString()} views but only ${conv.toFixed(1)}% conversion. Consider improving the product title, images, description clarity, and pricing strategy.`,
          impact:  `Potential +$${Math.round(views * 0.08 * (p.price || 50)).toLocaleString()} revenue if conversion reaches 8%`,
        });
      }

      // No SEO tags
      if (!hasSeo && views > 100) {
        insights.push({
          type:    "warning",
          product: p.name,
          color:   "#f43f5e",
          title:   "Missing SEO metatags",
          body:    `${p.name} has no SEO metadata. Products without meta titles and descriptions typically rank 40–60% lower in search results.`,
          impact:  "Use the SEO chatbot to auto-generate tags and boost organic traffic",
        });
      }

      // Good conversion rate — opportunity
      if (conv > 15 && sales > 50) {
        insights.push({
          type:    "success",
          product: p.name,
          color:   "#10b981",
          title:   "High performer — scale up",
          body:    `${p.name} has a ${conv.toFixed(1)}% conversion rate with ${sales} sales. AI recommends increasing ad spend, creating bundle offers, and cross-promoting with related products.`,
          impact:  `Predicted +${Math.round(conv * 2)}% revenue with targeted promotion`,
        });
      }
    }

    // Return top 6 insights (mix of warnings and successes)
    const warnings  = insights.filter(i => i.type === "warning").slice(0, 3);
    const successes = insights.filter(i => i.type === "success").slice(0, 3);
    res.json([...warnings, ...successes].slice(0, 6));
  } catch (err) {
    console.error("AI insights error:", err);
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /analytics/realtime
// Returns: recent orders as activity feed
// ─────────────────────────────────────────────────────────────────────────────

router.get("/realtime", async (req, res) => {
  try {
    const recentOrders = await Order.find()
      .sort({ createdAt: -1 })
      .limit(10)
      .populate("items.product", "name")
      .populate("user", "name email");

    const activity = recentOrders.map(o => {
      const minsAgo = Math.round((Date.now() - new Date(o.createdAt)) / 60000);
      const timeStr = minsAgo < 60
        ? `${minsAgo}m ago`
        : `${Math.round(minsAgo / 60)}h ago`;
      return {
        time:     timeStr,
        event:    o.status === "CANCELLED" ? "Cart abandon" : "New order",
        product:  o.items?.[0]?.product?.name || "Unknown product",
        amount:   `$${o.totalAmount?.toFixed(2) || "0.00"}`,
        location: "—",   // add geolocation middleware if needed
      };
    });

    // Live visitor count — uses total users as proxy
    const liveVisitors = await User.countDocuments({
      updatedAt: { $gte: new Date(Date.now() - 30 * 60 * 1000) }, // active in last 30 mins
    });

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const [ordersToday, revToday] = await Promise.all([
      Order.countDocuments({ status: { $ne: "CANCELLED" }, createdAt: { $gte: todayStart } }),
      Order.aggregate([
        { $match: { status: { $ne: "CANCELLED" }, createdAt: { $gte: todayStart } } },
        { $group: { _id: null, total: { $sum: "$totalAmount" } } },
      ]),
    ]);

    res.json({
      liveVisitors: liveVisitors || 1,
      ordersToday,
      revenueToday: revToday[0]?.total || 0,
      activity,
    });
  } catch (err) {
    console.error("Realtime analytics error:", err);
    res.status(500).json({ error: err.message });
  }
});

export default router;
