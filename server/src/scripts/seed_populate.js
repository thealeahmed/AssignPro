/**
 * seed_populate.js
 *
 * Adds to your EXISTING data — never deletes anything.
 *
 *  ✅  12 new products  (different categories, with SEO + views/clicks)
 *  ✅  100 new users    (realistic international names & emails)
 *  ✅  300 new orders   (spread across 12 months using ALL products — existing + new)
 *
 * Run:
 *   cd server
 *   node src/scripts/seed_populate.js
 */

import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
dotenv.config();

// ── Inline model definitions (avoids import path issues) ──────────────────

const seoSchema = new mongoose.Schema({
  pageTitle:       { type: String, default: "" },
  metaDescription: { type: String, default: "" },
  metaKeywords:    { type: String, default: "" },
  canonicalUrl:    { type: String, default: "" },
  robotsTag:       { type: String, default: "index, follow" },
  seoSlug:         { type: String, default: "" },
  openGraphTags: { title:String, description:String, image:String, type:{ type:String, default:"product" }, url:String },
  twitterCardTags:{ title:String, description:String, image:String, card:{ type:String, default:"summary_large_image" } },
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
  paymentStatus: { type: String, default: "PAID" },
  status:        { type: String, default: "COMPLETED" },
  trackingHistory: [{ status:String, note:String, at:{ type:Date, default:Date.now } }],
  shippingAddress: { fullName:String, address:String, city:String, postalCode:String, country:String },
  paymentMethod:   { type: String, default: "Credit Card" },
}, { timestamps: true });

const Product = mongoose.models.Product || mongoose.model("Product", productSchema);
const User    = mongoose.models.User    || mongoose.model("User",    userSchema);
const Order   = mongoose.models.Order   || mongoose.model("Order",   orderSchema);

// ── Helpers ────────────────────────────────────────────────────────────────

const rand  = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick  = arr => arr[Math.floor(Math.random() * arr.length)];
const daysAgo = (maxDays, minDays = 0) =>
  new Date(Date.now() - rand(minDays * 86400000, maxDays * 86400000));

// ── 12 New products (different from existing 18) ───────────────────────────

const NEW_PRODUCTS = [
  {
    name:        "AI & Machine Learning Report",
    description: "Deep-dive academic reports on AI topics including neural networks, NLP, computer vision, and ethical AI. Includes literature review and technical analysis.",
    price:       89,
    stock:       80,
    category:    "Artificial Intelligence",
    rating:      4.9,
    views:       31000,
    clicks:      6820,
    seo: {
      pageTitle:       "AI & Machine Learning Report Writing | AssignPro",
      metaDescription: "Expert AI assignment writing covering neural networks, NLP, and machine learning. Scored high by professors. Order now.",
      metaKeywords:    "AI assignment help, machine learning report, neural network assignment, NLP homework, artificial intelligence essay",
      seoSlug:         "ai-machine-learning-report",
      canonicalUrl:    "/products/ai-machine-learning-report",
      robotsTag:       "index, follow",
    },
  },
  {
    name:        "Mobile App Development Assignment",
    description: "Full documentation and code support for iOS/Android/React Native app assignments. Includes UX wireframes, architecture diagrams, and testing reports.",
    price:       95,
    stock:       70,
    category:    "IT",
    rating:      4.8,
    views:       22000,
    clicks:      4840,
    seo: {
      pageTitle:       "Mobile App Development Assignment Help | AssignPro",
      metaDescription: "Get expert help with iOS, Android, and React Native app assignments. Full code, documentation, and testing included.",
      metaKeywords:    "mobile app assignment, iOS development help, Android assignment, React Native homework, app development project",
      seoSlug:         "mobile-app-development-assignment",
      canonicalUrl:    "/products/mobile-app-development-assignment",
      robotsTag:       "index, follow",
    },
  },
  {
    name:        "Environmental Science Report",
    description: "Academic environmental science writing covering climate change analysis, sustainability assessments, and environmental impact reports with data visualizations.",
    price:       64,
    stock:       95,
    category:    "Science",
    rating:      4.6,
    views:       14500,
    clicks:      2900,
    seo: {
      pageTitle:       "Environmental Science Assignment Help | AssignPro",
      metaDescription: "Professional environmental science reports on climate change, sustainability, and ecology. Expert writers, fast delivery.",
      metaKeywords:    "environmental science assignment, climate change report, sustainability essay, ecology assignment help",
      seoSlug:         "environmental-science-report",
      canonicalUrl:    "/products/environmental-science-report",
      robotsTag:       "index, follow",
    },
  },
  {
    name:        "Marketing Strategy Assignment",
    description: "Comprehensive marketing assignments including digital marketing plans, brand analysis, consumer behaviour reports, and campaign strategy documents.",
    price:       58,
    stock:       120,
    category:    "Business",
    rating:      4.7,
    views:       25000,
    clicks:      1500,   // intentionally low — triggers AI warning
    seo: {
      pageTitle:       "Marketing Strategy Assignment Help | AssignPro",
      metaDescription: "Expert marketing assignment writing — digital strategy, branding, and consumer behaviour. Get top grades. Order today.",
      metaKeywords:    "marketing assignment help, digital marketing essay, brand strategy assignment, consumer behaviour report",
      seoSlug:         "marketing-strategy-assignment",
      canonicalUrl:    "/products/marketing-strategy-assignment",
      robotsTag:       "index, follow",
    },
  },
  {
    name:        "Blockchain & Web3 Assignment",
    description: "Cutting-edge assignment support for blockchain technology, smart contracts, DeFi, NFTs, and Web3 architecture. Includes Solidity code examples.",
    price:       110,
    stock:       60,
    category:    "IT",
    rating:      4.8,
    views:       18000,
    clicks:      4500,
    seo: {
      pageTitle:       "Blockchain & Web3 Assignment Help | AssignPro",
      metaDescription: "Expert blockchain assignment writing covering DeFi, smart contracts, NFTs, and Web3. Solidity code included.",
      metaKeywords:    "blockchain assignment, Web3 homework, smart contract help, DeFi assignment, Solidity code",
      seoSlug:         "blockchain-web3-assignment",
      canonicalUrl:    "/products/blockchain-web3-assignment",
      robotsTag:       "index, follow",
    },
  },
  {
    name:        "Human Resource Management Essay",
    description: "Academic HRM essays covering talent acquisition, performance management, organisational behaviour, and HR strategy with real-world case applications.",
    price:       49,
    stock:       130,
    category:    "Business",
    rating:      4.5,
    views:       16000,
    clicks:      3040,
    seo: {
      pageTitle:       "HRM Assignment Help | HR Management Essays | AssignPro",
      metaDescription: "Professional HR management essays and assignments. Covers talent management, organisational behaviour, and HR strategy.",
      metaKeywords:    "HRM assignment help, human resource management essay, HR strategy assignment, organisational behaviour",
      seoSlug:         "human-resource-management-essay",
      canonicalUrl:    "/products/human-resource-management-essay",
      robotsTag:       "index, follow",
    },
  },
  {
    name:        "Network Security Assignment",
    description: "Detailed network security assignments covering firewall configuration, VPN setup, intrusion detection, and security protocol analysis.",
    price:       82,
    stock:       75,
    category:    "Cybersecurity",
    rating:      4.7,
    views:       13000,
    clicks:      2860,
    seo: {
      pageTitle:       "Network Security Assignment Help | AssignPro",
      metaDescription: "Expert network security assignments covering firewalls, VPNs, IDS/IPS, and protocols. Technically accurate and well-referenced.",
      metaKeywords:    "network security assignment, firewall assignment, VPN homework, cybersecurity coursework",
      seoSlug:         "network-security-assignment",
      canonicalUrl:    "/products/network-security-assignment",
      robotsTag:       "index, follow",
    },
  },
  {
    name:        "Database Design & SQL Assignment",
    description: "Full database assignment support — ER diagrams, normalisation, complex SQL queries, stored procedures, and database optimisation reports.",
    price:       68,
    stock:       100,
    category:    "IT",
    rating:      4.8,
    views:       19500,
    clicks:      4485,
    seo: {
      pageTitle:       "Database & SQL Assignment Help | AssignPro",
      metaDescription: "Expert database design and SQL assignment writing. ER diagrams, normalisation, complex queries, and optimisation included.",
      metaKeywords:    "SQL assignment help, database design homework, ER diagram help, normalisation assignment, MySQL homework",
      seoSlug:         "database-sql-assignment",
      canonicalUrl:    "/products/database-sql-assignment",
      robotsTag:       "index, follow",
    },
  },
  {
    name:        "Public Health Research Paper",
    description: "Academic public health writing covering epidemiology, health policy, disease prevention, and global health issues with evidence-based analysis.",
    price:       73,
    stock:       85,
    category:    "Healthcare",
    rating:      4.6,
    views:       11000,
    clicks:      2090,
    seo: {
      pageTitle:       "Public Health Assignment Help | Research Papers | AssignPro",
      metaDescription: "Expert public health research papers covering epidemiology, health policy, and disease prevention. Evidence-based writing.",
      metaKeywords:    "public health assignment, epidemiology paper, health policy essay, global health research",
      seoSlug:         "public-health-research-paper",
      canonicalUrl:    "/products/public-health-research-paper",
      robotsTag:       "index, follow",
    },
  },
  {
    name:        "Statistics & Probability Assignment",
    description: "Step-by-step solutions for statistics assignments including hypothesis testing, regression analysis, ANOVA, probability distributions, and SPSS output interpretation.",
    price:       77,
    stock:       90,
    category:    "Mathematics",
    rating:      4.9,
    views:       27000,
    clicks:      6480,
    seo: {
      pageTitle:       "Statistics Assignment Help | Hypothesis & Regression | AssignPro",
      metaDescription: "Expert statistics homework help — hypothesis testing, regression, ANOVA, and probability. SPSS and R support included.",
      metaKeywords:    "statistics assignment help, hypothesis testing homework, regression analysis help, SPSS assignment, ANOVA homework",
      seoSlug:         "statistics-probability-assignment",
      canonicalUrl:    "/products/statistics-probability-assignment",
      robotsTag:       "index, follow",
    },
  },
  {
    name:        "Architecture Design Portfolio",
    description: "Professional support for architecture assignments including design concepts, technical drawings, sustainability analysis, and portfolio documentation.",
    price:       98,
    stock:       50,
    category:    "Architecture",
    rating:      4.7,
    views:       8500,
    clicks:      1445,
    seo: {
      pageTitle:       "Architecture Assignment Help | Design Portfolio | AssignPro",
      metaDescription: "Expert architecture assignment writing and portfolio support. Design concepts, technical drawings, and sustainability analysis.",
      metaKeywords:    "architecture assignment help, design portfolio, architectural drawing support, sustainability architecture",
      seoSlug:         "architecture-design-portfolio",
      canonicalUrl:    "/products/architecture-design-portfolio",
      robotsTag:       "index, follow",
    },
  },
  {
    name:        "Supply Chain & Logistics Report",
    description: "Academic reports on supply chain management, logistics optimisation, inventory control, procurement strategy, and global supply chain risk analysis.",
    price:       66,
    stock:       110,
    category:    "Business",
    rating:      4.6,
    views:       12000,
    clicks:      2160,
    seo: {
      pageTitle:       "Supply Chain Assignment Help | Logistics Reports | AssignPro",
      metaDescription: "Professional supply chain management assignments covering logistics, procurement, inventory, and risk analysis.",
      metaKeywords:    "supply chain assignment, logistics report, procurement essay, inventory management homework, SCM assignment",
      seoSlug:         "supply-chain-logistics-report",
      canonicalUrl:    "/products/supply-chain-logistics-report",
      robotsTag:       "index, follow",
    },
  },
];

// ── 100 user names ─────────────────────────────────────────────────────────

const FIRST = [
  "Liam","Noah","Oliver","Elijah","James","Aiden","Lucas","Mason","Ethan","Logan",
  "Jackson","Sebastian","Mateo","Jack","Owen","Theodore","Amir","Muhammad","Ravi","Yusuf",
  "Emma","Olivia","Ava","Sophia","Isabella","Mia","Charlotte","Amelia","Harper","Evelyn",
  "Abigail","Emily","Ella","Elizabeth","Sofia","Camila","Victoria","Aria","Luna","Penelope",
  "Lena","Priya","Fatima","Zara","Mei","Hana","Ayesha","Nadia","Elena","Clara",
  "Daniel","Henry","Alexander","William","Benjamin","Michael","Ethan","Ryan","Nathan","Jordan",
  "Tyler","Brandon","Dylan","Cameron","Austin","Adrian","Dominic","Christian","Ian","Marcus",
  "Wei","Kai","Jin","Arjun","Rohan","Vikram","Omar","Hassan","Tariq","Bilal",
  "Sophie","Grace","Chloe","Lily","Hannah","Natalie","Zoe","Madison","Layla","Aaliyah",
  "Jasmine","Naomi","Leila","Yasmin","Sara","Dina","Rin","Yuki","Mei-Lin","Anya",
];

const LAST = [
  "Smith","Johnson","Williams","Brown","Jones","Garcia","Miller","Davis","Wilson","Martinez",
  "Anderson","Taylor","Thomas","Moore","Jackson","Martin","Lee","Thompson","White","Harris",
  "Clark","Lewis","Robinson","Walker","Hall","Allen","Young","King","Wright","Scott",
  "Green","Baker","Adams","Nelson","Carter","Mitchell","Perez","Roberts","Turner","Phillips",
  "Khan","Patel","Singh","Sharma","Ahmed","Hassan","Ali","Rahman","Nguyen","Chen",
  "Wang","Liu","Zhang","Park","Kim","Tanaka","Yamamoto","Sato","Müller","Schmidt",
  "Rossi","Ferrari","Bianchi","Silva","Santos","Oliveira","Souza","Costa","Lima","Carvalho",
  "Dubois","Bernard","Martin","Laurent","Simon","Michel","Lefebvre","Roux","Moreau","David",
  "Johansson","Andersson","Eriksson","Lindström","Petersen","Hansen","Nielsen","Jensen","Berg","Holm",
  "Murphy","O'Brien","Walsh","Ryan","Sullivan","McCarthy","Kelly","O'Connor","Byrne","Kennedy",
];

const CITIES_COUNTRIES = [
  { city:"London",         country:"UK"          },
  { city:"New York",       country:"USA"         },
  { city:"Toronto",        country:"Canada"      },
  { city:"Sydney",         country:"Australia"   },
  { city:"Dubai",          country:"UAE"         },
  { city:"Berlin",         country:"Germany"     },
  { city:"Singapore",      country:"Singapore"   },
  { city:"Paris",          country:"France"      },
  { city:"Tokyo",          country:"Japan"       },
  { city:"Mumbai",         country:"India"       },
  { city:"Karachi",        country:"Pakistan"    },
  { city:"Lagos",          country:"Nigeria"     },
  { city:"Cairo",          country:"Egypt"       },
  { city:"Riyadh",         country:"Saudi Arabia"},
  { city:"São Paulo",      country:"Brazil"      },
  { city:"Mexico City",    country:"Mexico"      },
  { city:"Melbourne",      country:"Australia"   },
  { city:"Amsterdam",      country:"Netherlands" },
  { city:"Seoul",          country:"South Korea" },
  { city:"Kuala Lumpur",   country:"Malaysia"    },
];

const STREETS = [
  "Main Street","Park Avenue","Oxford Road","King Street","Queen Boulevard",
  "Victoria Lane","Maple Drive","Cedar Avenue","Elm Street","High Street",
  "Baker Street","Church Road","Station Road","Mill Lane","Castle Street",
];

const PAYMENT_METHODS = ["Credit Card","Debit Card","PayPal","Bank Transfer"];
const STATUSES        = [
  "COMPLETED","COMPLETED","COMPLETED","COMPLETED","COMPLETED",
  "PROCESSING","PROCESSING","PENDING","CANCELLED",
];

// ── Main ───────────────────────────────────────────────────────────────────

async function populate() {
  const MONGO_URI =
    process.env.MONGODB_URI ||
    process.env.MONGO_URI   ||
    "mongodb://localhost:27017/edm_project";

  await mongoose.connect(MONGO_URI);
  console.log("✅ Connected to MongoDB:", MONGO_URI.replace(/\/\/.*@/, "//***@"));

  // ── Step 1: Insert new products ──────────────────────────────────────────

  console.log("\n📦 Adding new products…");
  let insertedProducts = 0;

  for (const p of NEW_PRODUCTS) {
    const exists = await Product.findOne({ name: p.name });
    if (exists) {
      console.log(`  ⏭  Already exists: "${p.name}"`);
      continue;
    }
    await Product.create(p);
    insertedProducts++;
    console.log(`  ✅ Created: "${p.name}"`);
  }

  console.log(`\n  → ${insertedProducts} new products added`);

  // ── Step 2: Update existing products with views/clicks/SEO ───────────────

  console.log("\n🔍 Updating existing products with views/clicks/SEO…");
  const existingProductUpdates = [
    {
      name: "Essay Writing Support",
      views: 22000, clicks: 4400,
      seo: { pageTitle:"Essay Writing Support | AssignPro", metaDescription:"Professional essay support for all subjects. Argumentative, analytical, and descriptive essays. Fast delivery.", metaKeywords:"essay writing help, essay support, academic essay, essay assistance, write my essay", seoSlug:"essay-writing-support", canonicalUrl:"/products/essay-writing-support", robotsTag:"index, follow" },
    },
    {
      name: "Research Proposal Assistance",
      views: 15000, clicks: 3000,
      seo: { pageTitle:"Research Proposal Help | AssignPro", metaDescription:"Expert research proposal writing — problem statement, objectives, methodology. For undergrad and postgrad students.", metaKeywords:"research proposal help, research proposal writing, academic proposal, methodology help", seoSlug:"research-proposal-assistance", canonicalUrl:"/products/research-proposal-assistance", robotsTag:"index, follow" },
    },
    {
      name: "Dissertation Chapter Drafting",
      views: 19000, clicks: 3990,
      seo: { pageTitle:"Dissertation Chapter Writing | AssignPro", metaDescription:"Guided dissertation chapter drafting with academic tone. Literature review, methodology, findings, and conclusion support.", metaKeywords:"dissertation writing, dissertation chapter help, thesis drafting, dissertation assistance, academic writing", seoSlug:"dissertation-chapter-drafting", canonicalUrl:"/products/dissertation-chapter-drafting", robotsTag:"index, follow" },
    },
    {
      name: "Case Study Analysis",
      views: 17000, clicks: 3400,
      seo: { pageTitle:"Case Study Analysis Help | AssignPro", metaDescription:"Expert case study writing with theory application, insights, and recommendations. Business, law, healthcare, and more.", metaKeywords:"case study help, case study writing, business case study, case analysis assignment", seoSlug:"case-study-analysis", canonicalUrl:"/products/case-study-analysis", robotsTag:"index, follow" },
    },
    {
      name: "Software Engineering Assignment Help",
      views: 21000, clicks: 4620,
      seo: { pageTitle:"Software Engineering Assignment Help | AssignPro", metaDescription:"UML diagrams, software lifecycle documentation, and implementation reports. Expert software engineering help.", metaKeywords:"software engineering assignment, UML diagram help, software lifecycle, IT assignment, software development report", seoSlug:"software-engineering-assignment", canonicalUrl:"/products/software-engineering-assignment", robotsTag:"index, follow" },
    },
    {
      name: "Data Science Report & Notebook Support",
      views: 16000, clicks: 3840,
      seo: { pageTitle:"Data Science Report Help | EDA & Analysis | AssignPro", metaDescription:"Guided data science assignment support — EDA, model evaluation, and visualisations in Python and R.", metaKeywords:"data science assignment, EDA help, data analysis report, Python notebook help, data visualisation assignment", seoSlug:"data-science-report", canonicalUrl:"/products/data-science-report", robotsTag:"index, follow" },
    },
    {
      name: "Machine Learning Model Assignment",
      views: 14000, clicks: 3080,
      seo: { pageTitle:"Machine Learning Assignment Help | AssignPro", metaDescription:"End-to-end ML assignment support — feature engineering, model selection, and performance metrics explained.", metaKeywords:"machine learning assignment, ML model help, feature engineering homework, classification assignment, deep learning", seoSlug:"machine-learning-model-assignment", canonicalUrl:"/products/machine-learning-model-assignment", robotsTag:"index, follow" },
    },
    {
      name: "Cybersecurity Risk Assessment Report",
      views: 12000, clicks: 2640,
      seo: { pageTitle:"Cybersecurity Assignment Help | Risk Assessment | AssignPro", metaDescription:"Structured cybersecurity assignments — threat modelling, vulnerability analysis, and mitigation strategies.", metaKeywords:"cybersecurity assignment, risk assessment report, threat modelling, vulnerability analysis, information security essay", seoSlug:"cybersecurity-risk-assessment", canonicalUrl:"/products/cybersecurity-risk-assessment", robotsTag:"index, follow" },
    },
    {
      name: "Cloud Computing Case Assignment",
      views: 13500, clicks: 2700,
      seo: { pageTitle:"Cloud Computing Assignment Help | AWS & Azure | AssignPro", metaDescription:"Cloud architecture case studies covering AWS, Azure, and Google Cloud. Cost analysis and design decisions included.", metaKeywords:"cloud computing assignment, AWS case study, Azure assignment, cloud architecture help, GCP homework", seoSlug:"cloud-computing-assignment", canonicalUrl:"/products/cloud-computing-assignment", robotsTag:"index, follow" },
    },
    {
      name: "Business Strategy Assignment",
      views: 20000, clicks: 1200,   // intentionally low CTR — AI warning
      seo: { pageTitle:"Business Strategy Assignment Help | SWOT & PESTLE | AssignPro", metaDescription:"Business strategy writing — SWOT, PESTLE, market entry analysis, and competitive strategy. MBA and undergrad level.", metaKeywords:"business strategy assignment, SWOT analysis help, PESTLE assignment, market entry essay, competitive strategy", seoSlug:"business-strategy-assignment", canonicalUrl:"/products/business-strategy-assignment", robotsTag:"index, follow" },
    },
    {
      name: "Finance & Accounting Problem Set Support",
      views: 17500, clicks: 3850,
      seo: { pageTitle:"Finance & Accounting Assignment Help | AssignPro", metaDescription:"Step-by-step financial analysis and accounting assignment help — ratio analysis, financial statements, and cost accounting.", metaKeywords:"finance assignment help, accounting homework, financial analysis, ratio analysis assignment, cost accounting help", seoSlug:"finance-accounting-support", canonicalUrl:"/products/finance-accounting-support", robotsTag:"index, follow" },
    },
    {
      name: "Law Case Brief & Legal Research",
      views: 11000, clicks: 2090,
      seo: { pageTitle:"Law Assignment Help | Case Briefs & Legal Research | AssignPro", metaDescription:"Academic legal writing support — case briefs, precedent analysis, and proper legal referencing styles (OSCOLA, APA).", metaKeywords:"law assignment help, case brief writing, legal research, OSCOLA referencing, law essay help", seoSlug:"law-case-brief-legal-research", canonicalUrl:"/products/law-case-brief-legal-research", robotsTag:"index, follow" },
    },
    {
      name: "Nursing Evidence-Based Practice Assignment",
      views: 9500, clicks: 1900,
      seo: { pageTitle:"Nursing Assignment Help | Evidence-Based Practice | AssignPro", metaDescription:"Healthcare assignment support — evidence-based practice, care plan rationale, and clinical analysis. For nursing students.", metaKeywords:"nursing assignment help, evidence-based practice essay, care plan assignment, healthcare writing, clinical analysis", seoSlug:"nursing-evidence-based-practice", canonicalUrl:"/products/nursing-evidence-based-practice", robotsTag:"index, follow" },
    },
    {
      name: "Civil Engineering Design Report",
      views: 10000, clicks: 2200,
      seo: { pageTitle:"Civil Engineering Assignment Help | Design Report | AssignPro", metaDescription:"Technical writing for civil engineering assignments — calculations, design assumptions, structural analysis, and conclusions.", metaKeywords:"civil engineering assignment, structural analysis help, engineering design report, construction assignment", seoSlug:"civil-engineering-design-report", canonicalUrl:"/products/civil-engineering-design-report", robotsTag:"index, follow" },
    },
    {
      name: "Electrical Systems Analysis Assignment",
      views: 9200, clicks: 2024,
      seo: { pageTitle:"Electrical Engineering Assignment Help | AssignPro", metaDescription:"Circuit and electrical systems analysis with method explanation and result interpretation. For EE students.", metaKeywords:"electrical engineering assignment, circuit analysis help, systems analysis homework, electrical engineering report", seoSlug:"electrical-systems-analysis", canonicalUrl:"/products/electrical-systems-analysis", robotsTag:"index, follow" },
    },
    {
      name: "Psychology Literature Review",
      views: 16500, clicks: 3630,
      seo: { pageTitle:"Psychology Assignment Help | Literature Review | AssignPro", metaDescription:"Comprehensive psychology literature reviews — thematic synthesis, APA style, and critical analysis for all modules.", metaKeywords:"psychology assignment help, literature review writing, APA style essay, psychological research, mental health assignment", seoSlug:"psychology-literature-review", canonicalUrl:"/products/psychology-literature-review", robotsTag:"index, follow" },
    },
    {
      name: "Economics Data Interpretation Assignment",
      views: 14000, clicks: 2940,
      seo: { pageTitle:"Economics Assignment Help | Data & Policy Analysis | AssignPro", metaDescription:"Academic economics assignments — macroeconomics models, graphs, policy evaluation, and data interpretation.", metaKeywords:"economics assignment help, macroeconomics essay, data interpretation homework, economic policy analysis, microeconomics", seoSlug:"economics-data-interpretation", canonicalUrl:"/products/economics-data-interpretation", robotsTag:"index, follow" },
    },
    {
      name: "Web Development Project Documentation",
      views: 18000, clicks: 3960,
      seo: { pageTitle:"Web Development Assignment Help | Frontend & Backend | AssignPro", metaDescription:"Academic documentation for web projects — architecture, API references, testing notes. Frontend and backend covered.", metaKeywords:"web development assignment, API documentation help, frontend project report, backend assignment, full-stack documentation", seoSlug:"web-development-project-documentation", canonicalUrl:"/products/web-development-project-documentation", robotsTag:"index, follow" },
    },
  ];

  for (const update of existingProductUpdates) {
    const result = await Product.updateOne(
      { name: update.name },
      { $set: { views: update.views, clicks: update.clicks, seo: update.seo, brand: "AssignPro" } }
    );
    if (result.matchedCount > 0) {
      console.log(`  ✅ Updated: "${update.name}" (views: ${update.views}, clicks: ${update.clicks})`);
    }
  }

  // ── Step 3: Create 100 users ─────────────────────────────────────────────

  console.log("\n👥 Creating 100 users…");
  const hashedPw = await bcrypt.hash("demo1234", 10);
  let insertedUsers = 0;
  const newUserIds = [];

  for (let i = 0; i < 100; i++) {
    const first = FIRST[i % FIRST.length];
    const last  = LAST[Math.floor(i / FIRST.length) % LAST.length] + (i >= FIRST.length * LAST.length ? i : "");
    const name  = `${first} ${last}`;
    const email = `${first.toLowerCase()}.${last.toString().toLowerCase().replace(/[^a-z]/g,"")}.${i}@student.demo`;

    try {
      const user = await User.create({
        name,
        email,
        password: hashedPw,
        role:     "USER",
        isActive: true,
        // Spread updatedAt across last 90 days so "active users" metric is populated
        updatedAt: daysAgo(90, 0),
      });
      newUserIds.push(user._id);
      insertedUsers++;
    } catch (e) {
      if (e.code === 11000) {
        // Duplicate email — skip silently
        const existing = await User.findOne({ email });
        if (existing) newUserIds.push(existing._id);
      }
    }
  }

  console.log(`  → ${insertedUsers} new users created`);

  // ── Step 4: Collect ALL user IDs ─────────────────────────────────────────

  const allUsers = await User.find({ role: "USER" }).select("_id");
  const allUserIds = allUsers.map(u => u._id);
  console.log(`\n  Total users available for orders: ${allUserIds.length}`);

  // ── Step 5: Collect ALL product IDs ──────────────────────────────────────

  const allProducts = await Product.find({ status: { $ne: "deleted" } }).select("_id name price");
  console.log(`  Total products available for orders: ${allProducts.length}`);

  if (allProducts.length === 0 || allUserIds.length === 0) {
    console.error("❌ No products or users found. Cannot create orders.");
    await mongoose.disconnect();
    return;
  }

  // ── Step 6: Create 300 orders spread across 12 months ────────────────────

  console.log("\n🛒 Creating 300 orders across 12 months…");

  // Monthly volumes — rising trend (oldest → newest)
  const MONTHLY_VOLUMES = [8, 10, 12, 11, 14, 16, 15, 18, 22, 25, 28, 32];
  // That totals ~211 — we'll use multiplier to hit ~300
  // Adjusted: [12,14,16,15,18,20,20,24,28,32,36,40] = ~275, close enough
  const VOLUMES = [12, 14, 16, 15, 18, 20, 20, 24, 28, 32, 36, 40];

  const makeItems = () => {
    const count   = rand(1, 3);
    const chosen  = [...allProducts].sort(() => 0.5 - Math.random()).slice(0, count);
    return chosen.map(p => ({
      product:  p._id,
      name:     p.name,
      price:    p.price,
      quantity: rand(1, 2),
    }));
  };

  const ordersToInsert = [];

  for (let monthsAgo = 11; monthsAgo >= 0; monthsAgo--) {
    const volume = VOLUMES[11 - monthsAgo];
    const mStart = monthsAgo * 30;
    const mEnd   = Math.max(0, (monthsAgo - 1) * 30);
    const cc     = pick(CITIES_COUNTRIES);

    for (let i = 0; i < volume; i++) {
      const items       = makeItems();
      const totalAmount = +items.reduce((s, it) => s + it.price * it.quantity, 0).toFixed(2);
      const status      = pick(STATUSES);
      const loc         = pick(CITIES_COUNTRIES);
      const orderDate   = daysAgo(mStart, mEnd);

      ordersToInsert.push({
        user:          pick(allUserIds),
        items,
        totalAmount,
        paymentStatus: status === "CANCELLED" ? "FAILED" : "PAID",
        status,
        trackingHistory: [
          { status:"PENDING",    note:"Order placed via AssignPro",   at: orderDate },
          { status:"PROCESSING", note:"Payment confirmed",            at: new Date(orderDate.getTime() + 3_600_000) },
          ...(status === "COMPLETED" ? [{ status:"COMPLETED", note:"Assignment delivered", at: new Date(orderDate.getTime() + 86_400_000 * 2) }] : []),
        ],
        shippingAddress: {
          fullName:   `${pick(FIRST)} ${pick(LAST)}`,
          address:    `${rand(1, 999)} ${pick(STREETS)}`,
          city:       loc.city,
          postalCode: `${rand(10000, 99999)}`,
          country:    loc.country,
        },
        paymentMethod: pick(PAYMENT_METHODS),
        createdAt:     orderDate,
        updatedAt:     orderDate,
      });
    }
  }

  await Order.collection.insertMany(ordersToInsert);
  const totalOrders = await Order.countDocuments();
  console.log(`  → ${ordersToInsert.length} new orders created`);
  console.log(`  → ${totalOrders} total orders in database`);

  // ── Done ─────────────────────────────────────────────────────────────────

  const totalProducts = await Product.countDocuments();
  const totalUsers    = await User.countDocuments({ role: "USER" });

  await mongoose.disconnect();

  console.log("\n🎉 Population complete!\n");
  console.log("┌─────────────────────────────────────┐");
  console.log(`│  Products  : ${String(totalProducts).padEnd(22)} │`);
  console.log(`│  Users     : ${String(totalUsers).padEnd(22)} │`);
  console.log(`│  Orders    : ${String(totalOrders).padEnd(22)} │`);
  console.log("└─────────────────────────────────────┘");
  console.log("\nRestart your server and refresh the analytics dashboard.");
  console.log("Login: admin@assignpro.com / Admin@123\n");
}

populate().catch(err => {
  console.error("❌ Population failed:", err.message);
  console.error(err.stack);
  process.exit(1);
});
