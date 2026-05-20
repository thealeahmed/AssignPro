/**
 * seed.js  –  Run with:
 *   cd server
 *   node src/scripts/seed_demo.js
 *
 * Seeds realistic demo data:
 *   - 7 products  (with views, clicks, SEO tags)
 *   - 20 users
 *   - 120 orders spread across last 12 months
 *
 * Safe to run multiple times – checks for existing data first.
 */

import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
dotenv.config();

// ── Models ─────────────────────────────────────────────────────────────────

const seoSchema = new mongoose.Schema({
  pageTitle:       { type: String, default: "" },
  metaDescription: { type: String, default: "" },
  metaKeywords:    { type: String, default: "" },
  canonicalUrl:    { type: String, default: "" },
  robotsTag:       { type: String, default: "index, follow" },
  seoSlug:         { type: String, default: "" },
  openGraphTags: {
    title: String, description: String, image: String,
    type: { type: String, default: "product" }, url: String,
  },
  twitterCardTags: {
    title: String, description: String, image: String,
    card: { type: String, default: "summary_large_image" },
  },
}, { _id: false });

const productSchema = new mongoose.Schema({
  name:           { type: String, required: true },
  description:    { type: String, required: true },
  price:          { type: Number, required: true },
  stock:          { type: Number, default: 100 },
  category:       { type: String, default: "" },
  brand:          { type: String, default: "AssignPro" },
  rating:         { type: Number, default: 4.5 },
  views:          { type: Number, default: 0 },
  clicks:         { type: Number, default: 0 },
  imageUrl:       { type: String, default: "" },
  seoTitle:       { type: String, default: "" },
  seoDescription: { type: String, default: "" },
  metaKeywords:   { type: String, default: "" },
  seo:            { type: seoSchema, default: () => ({}) },
  status:         { type: String, default: "active" },
}, { timestamps: true });

const userSchema = new mongoose.Schema({
  name:     { type: String, required: true },
  email:    { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role:     { type: String, enum: ["ADMIN","USER"], default: "USER" },
  isActive: { type: Boolean, default: true },
  cart:     [{ product: mongoose.Schema.Types.ObjectId, quantity: Number }],
  updatedAt:{ type: Date, default: Date.now },
}, { timestamps: true });

const orderItemSchema = new mongoose.Schema({
  product:  { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
  name:     { type: String, required: true },
  price:    { type: Number, required: true },
  quantity: { type: Number, required: true },
}, { _id: false });

const orderSchema = new mongoose.Schema({
  user:          { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  items:         [orderItemSchema],
  totalAmount:   { type: Number, required: true },
  paymentStatus: { type: String, enum: ["PENDING","PAID","FAILED"], default: "PAID" },
  status:        { type: String, enum: ["PENDING","PROCESSING","SHIPPED","COMPLETED","CANCELLED"], default: "COMPLETED" },
  trackingHistory: [{
    status: String,
    note:   String,
    at:     { type: Date, default: Date.now },
  }],
  shippingAddress: { fullName: String, address: String, city: String, postalCode: String, country: String },
  paymentMethod:   { type: String, default: "Credit Card" },
}, { timestamps: true });

const Product = mongoose.models.Product || mongoose.model("Product", productSchema);
const User    = mongoose.models.User    || mongoose.model("User",    userSchema);
const Order   = mongoose.models.Order   || mongoose.model("Order",   orderSchema);

// ── Helpers ────────────────────────────────────────────────────────────────

const rand  = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick  = arr => arr[Math.floor(Math.random() * arr.length)];

/** Returns a date between `daysAgo` days ago and now */
const daysAgo = (max, min = 0) => {
  const ms = rand(min * 86400000, max * 86400000);
  return new Date(Date.now() - ms);
};

// ── Product definitions ────────────────────────────────────────────────────

const PRODUCT_DEFS = [
  {
    name:        "Essay Writing Pro",
    description: "Professional academic essay writing service. Covers all subjects — humanities, sciences, business. Delivered with plagiarism report. Grades guaranteed.",
    price:       49.99,
    category:    "Writing",
    rating:      4.8,
    views:       24000,
    clicks:      4800,
    seo: {
      pageTitle:       "Essay Writing Service | Expert Writers | AssignPro",
      metaDescription: "Get professionally written essays by subject experts. All academic levels. Fast turnaround. Order now and score higher.",
      metaKeywords:    "essay writing service, buy essay, academic essay help, essay writer online, custom essay",
      seoSlug:         "essay-writing-pro",
      canonicalUrl:    "/products/essay-writing-pro",
      robotsTag:       "index, follow",
      openGraphTags:   { title: "Essay Writing Pro", description: "Professional essays by expert writers.", type: "product" },
      twitterCardTags: { title: "Essay Writing Pro", description: "High-quality essays. Fast delivery.", card: "summary_large_image" },
    },
  },
  {
    name:        "Dissertation Help",
    description: "Full dissertation support from proposal to final submission. Includes literature review, methodology, data analysis, and editing.",
    price:       199.99,
    category:    "Research",
    rating:      4.9,
    views:       18500,
    clicks:      3200,
    seo: {
      pageTitle:       "Dissertation Help Service | PhD & Masters | AssignPro",
      metaDescription: "Expert dissertation writing and editing for PhD and Masters students. Full support from proposal to submission.",
      metaKeywords:    "dissertation help, dissertation writing service, PhD dissertation, thesis writing, dissertation editing",
      seoSlug:         "dissertation-help",
      canonicalUrl:    "/products/dissertation-help",
      robotsTag:       "index, follow",
      openGraphTags:   { title: "Dissertation Help", description: "Full PhD and Masters dissertation support.", type: "product" },
      twitterCardTags: { title: "Dissertation Help", description: "Expert dissertation writing service.", card: "summary_large_image" },
    },
  },
  {
    name:        "Research Analysis",
    description: "In-depth research analysis including qualitative and quantitative methods, statistical analysis with SPSS/R, and comprehensive reporting.",
    price:       89.99,
    category:    "Research",
    rating:      4.7,
    views:       21000,
    clicks:      3780,
    seo: {
      pageTitle:       "Research Analysis Service | Data & Stats | AssignPro",
      metaDescription: "Professional research analysis with SPSS, R, and qualitative methods. Accurate results, fast turnaround.",
      metaKeywords:    "research analysis, statistical analysis, SPSS help, data analysis service, qualitative research",
      seoSlug:         "research-analysis",
      canonicalUrl:    "/products/research-analysis",
      robotsTag:       "index, follow",
    },
  },
  {
    name:        "Code Assignment",
    description: "Expert coding assignment help for Python, Java, JavaScript, C++, SQL, and more. Includes comments, documentation, and working code.",
    price:       69.99,
    category:    "IT",
    rating:      4.8,
    views:       15000,
    clicks:      3300,
    seo: {
      pageTitle:       "Code Assignment Help | Python, Java, JS | AssignPro",
      metaDescription: "Get your coding assignments done by expert developers. Python, Java, JavaScript, C++ and more. Tested, documented code.",
      metaKeywords:    "coding assignment help, programming homework, python assignment, java help, code writing service",
      seoSlug:         "code-assignment",
      canonicalUrl:    "/products/code-assignment",
      robotsTag:       "index, follow",
    },
  },
  {
    name:        "Presentation Design",
    description: "Professional PowerPoint and Google Slides presentation design. Custom graphics, animations, and data visualization included.",
    price:       59.99,
    category:    "Design",
    rating:      4.5,
    views:       28000,
    clicks:      1960,   // intentionally low CTR — triggers AI warning
    seo: {
      pageTitle:       "Presentation Design Service | PowerPoint | AssignPro",
      metaDescription: "Custom professional presentations designed by experts. Stunning slides, animations, and infographics. Order today.",
      metaKeywords:    "presentation design, PowerPoint help, slide design service, professional slides, presentation maker",
      seoSlug:         "presentation-design",
      canonicalUrl:    "/products/presentation-design",
      robotsTag:       "index, follow",
    },
  },
  {
    name:        "Data Science Report",
    description: "Complete data science reports including EDA, machine learning models, visualizations, and written analysis. Python/R based.",
    price:       119.99,
    category:    "IT",
    rating:      4.9,
    views:       9800,
    clicks:      2156,
    seo: {
      pageTitle:       "Data Science Report Help | ML & Analytics | AssignPro",
      metaDescription: "Professional data science reports with EDA, machine learning, and visualizations. Python and R experts available.",
      metaKeywords:    "data science assignment, machine learning help, data analysis report, EDA assignment, Python data science",
      seoSlug:         "data-science-report",
      canonicalUrl:    "/products/data-science-report",
      robotsTag:       "index, follow",
    },
  },
  {
    name:        "Business Plan",
    description: "Comprehensive business plan writing including executive summary, market analysis, financial projections, and competitive landscape.",
    price:       149.99,
    category:    "Business",
    rating:      4.6,
    views:       19500,
    clicks:      1170,   // low CTR — triggers AI warning
    seo: {
      pageTitle:       "Business Plan Writing Service | AssignPro",
      metaDescription: "Get a professionally written business plan with financials, market analysis, and executive summary. Investor-ready.",
      metaKeywords:    "business plan writing, business plan service, startup business plan, investor business plan, business plan help",
      seoSlug:         "business-plan",
      canonicalUrl:    "/products/business-plan",
      robotsTag:       "index, follow",
    },
  },
];

// ── User names ─────────────────────────────────────────────────────────────

const NAMES = [
  "James Wilson","Emma Thompson","Oliver Brown","Sophia Davis","William Martinez",
  "Isabella Anderson","Benjamin Taylor","Charlotte Jackson","Lucas White","Mia Harris",
  "Henry Clark","Amelia Lewis","Alexander Robinson","Harper Walker","Daniel Hall",
  "Evelyn Young","Matthew Allen","Abigail Scott","Jackson King","Emily Wright",
];

const CITIES    = ["London","New York","Toronto","Sydney","Dubai","Berlin","Singapore","Paris","Tokyo","Mumbai"];
const COUNTRIES = ["UK","USA","Canada","Australia","UAE","Germany","Singapore","France","Japan","India"];

// ── Main seed function ──────────────────────────────────────────────────────

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI || "mongodb://localhost:27017/edm_project");
  console.log("✅ Connected to MongoDB");

  // ── 1. Products ──────────────────────────────────────────────────────────

  let productIds = [];
  const existingProducts = await Product.find({});

  if (existingProducts.length >= PRODUCT_DEFS.length) {
    console.log(`⏭  Products already seeded (${existingProducts.length} found). Using existing IDs.`);
    productIds = existingProducts.map(p => ({ id: p._id, name: p.name, price: p.price }));
  } else {
    await Product.deleteMany({});
    const created = await Product.insertMany(
      PRODUCT_DEFS.map(p => ({ ...p, stock: rand(80, 200) }))
    );
    productIds = created.map(p => ({ id: p._id, name: p.name, price: p.price }));
    console.log(`✅ Created ${created.length} products`);
  }

  // ── 2. Users ─────────────────────────────────────────────────────────────

  let userIds = [];
  const existingUsers = await User.find({ role: "USER" });

  if (existingUsers.length >= 15) {
    console.log(`⏭  Users already seeded (${existingUsers.length} found). Using existing IDs.`);
    userIds = existingUsers.map(u => u._id);
  } else {
    // Keep any existing admins
    await User.deleteMany({ role: "USER" });
    const hashedPw = await bcrypt.hash("demo1234", 10);
    const users = await User.insertMany(
      NAMES.map((name, i) => ({
        name,
        email:    name.toLowerCase().replace(" ", ".") + "@demo.com",
        password: hashedPw,
        role:     "USER",
        // Spread updatedAt over last 60 days so "active users" metric works
        updatedAt: daysAgo(60, 0),
      }))
    );
    userIds = users.map(u => u._id);
    console.log(`✅ Created ${users.length} users`);
  }

  // ── 3. Orders ────────────────────────────────────────────────────────────

  const existingOrders = await Order.countDocuments();
  if (existingOrders >= 100) {
    console.log(`⏭  Orders already seeded (${existingOrders} found). Skipping.`);
    await mongoose.disconnect();
    console.log("🎉 Seed complete — database already populated!");
    return;
  }

  await Order.deleteMany({});

  // We'll create orders spread across the last 365 days.
  // More recent months get more orders (growth trend).
  const orders = [];

  // Helper: pick 1-3 random products for an order
  const makeOrderItems = () => {
    const count  = rand(1, 3);
    const chosen = [...productIds].sort(() => 0.5 - Math.random()).slice(0, count);
    return chosen.map(p => ({
      product:  p.id,
      name:     p.name,
      price:    p.price,
      quantity: rand(1, 2),
    }));
  };

  // Month-by-month order volumes (index 0 = 12 months ago, 11 = this month)
  const MONTHLY_VOLUMES = [4, 5, 6, 5, 7, 8, 7, 9, 10, 11, 13, 15];
  const STATUSES        = ["COMPLETED","COMPLETED","COMPLETED","COMPLETED","PROCESSING","CANCELLED"];

  for (let monthsAgo = 11; monthsAgo >= 0; monthsAgo--) {
    const volume  = MONTHLY_VOLUMES[11 - monthsAgo];
    const mStart  = monthsAgo * 30;   // days ago start
    const mEnd    = Math.max(0, (monthsAgo - 1) * 30); // days ago end

    for (let i = 0; i < volume; i++) {
      const items       = makeOrderItems();
      const totalAmount = items.reduce((s, it) => s + it.price * it.quantity, 0);
      const status      = pick(STATUSES);
      const city        = pick(CITIES);
      const country     = COUNTRIES[CITIES.indexOf(city)];
      const orderDate   = daysAgo(mStart, mEnd);

      orders.push({
        user:          pick(userIds),
        items,
        totalAmount:   +totalAmount.toFixed(2),
        paymentStatus: status === "CANCELLED" ? "FAILED" : "PAID",
        status,
        trackingHistory: [
          { status: "PENDING",    note: "Order placed",             at: orderDate },
          { status: "PROCESSING", note: "Payment confirmed",        at: new Date(orderDate.getTime() + 3600000) },
          ...(status === "COMPLETED" ? [{ status:"COMPLETED", note:"Order fulfilled", at: new Date(orderDate.getTime() + 86400000 * 2) }] : []),
        ],
        shippingAddress: {
          fullName:   pick(NAMES),
          address:    `${rand(1,999)} ${pick(["Main St","Park Ave","Oxford Rd","King St","Queen Blvd"])}`,
          city,
          postalCode: `${rand(10000,99999)}`,
          country,
        },
        paymentMethod: pick(["Credit Card","Debit Card","PayPal","Bank Transfer"]),
        createdAt: orderDate,
        updatedAt: orderDate,
      });
    }
  }

  // Use insertMany with timestamps override
  await Order.collection.insertMany(orders);
  console.log(`✅ Created ${orders.length} orders across 12 months`);

  // ── 4. Update product views/clicks based on order frequency ───────────────
  // (Already set in PRODUCT_DEFS, but bump them to feel more real)
  for (const pDef of PRODUCT_DEFS) {
    await Product.updateOne(
      { name: pDef.name },
      { $set: { views: pDef.views, clicks: pDef.clicks } }
    );
  }
  console.log("✅ Updated product view/click counts");

  await mongoose.disconnect();
  console.log("\n🎉 Seed complete! Your dashboard will now show real data.\n");
  console.log("Summary:");
  console.log(`  Products : ${PRODUCT_DEFS.length}`);
  console.log(`  Users    : ${NAMES.length}`);
  console.log(`  Orders   : ${orders.length} (spread across 12 months)`);
  console.log("\nDemo user login: james.wilson@demo.com / demo1234");
}

seed().catch(err => { console.error("❌ Seed failed:", err.message); process.exit(1); });
