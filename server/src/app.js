import express from "express";
import cors from "cors";
import compression from "compression";
import helmet from "helmet";
import fileUpload from "express-fileupload";
import authRoutes from "./routes/authRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import cartRoutes from "./routes/cartRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import chatbotRoutes from "./routes/chatbotRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import fileRoutes from "./routes/fileRoutes.js";
import seoRoutes from "./routes/seoRoutes.js";
import analyticsRoutes from "./routes/analyticsRoutes.js";

const app = express();

// Security Headers
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  contentSecurityPolicy: false, // Disable CSP for easier development, enable in strict production
}));

// Performance: Gzip/Brotli compression
app.use(compression());

const ALLOWED_ORIGINS = [
  "http://localhost:5173",
  "http://localhost:3000",
  "http://127.0.0.1:5173",
];

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || ALLOWED_ORIGINS.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error(`CORS: Origin ${origin} not allowed`));
    }
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: true,
  optionsSuccessStatus: 200
};

app.use(cors(corsOptions));
app.use(express.json());
app.use(fileUpload());

// Performance: Cache-Control for static assets
app.use("/uploads", express.static("uploads", {
  maxAge: "1d",
  setHeaders: (res) => {
    res.set("Cache-Control", "public, max-age=86400, immutable");
  }
}));

// Middleware to prevent caching on dynamic/auth routes by default
const noCache = (req, res, next) => {
  res.set("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.set("Pragma", "no-cache");
  res.set("Expires", "0");
  res.set("Surrogate-Control", "no-store");
  next();
};

app.get("/", (_req, res) => {
  res.json({ 
    message: "EDM Project API is running",
    health: "/api/health",
    version: "1.0.0"
  });
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

// Private/Dynamic routes (No cache)
app.use("/api/auth",      noCache, authRoutes);
app.use("/api/cart",      noCache, cartRoutes);
app.use("/api/orders",    noCache, orderRoutes);
app.use("/api/users",     noCache, userRoutes);
app.use("/api/payments",  noCache, paymentRoutes);
app.use("/api/files",     noCache, fileRoutes);
app.use("/api/analytics", noCache, analyticsRoutes);

// Public/SEO routes (Can be cached in their respective routers)
app.use("/api/products",  productRoutes);
app.use("/api/chatbot",   chatbotRoutes);
app.use("/api/seo",       seoRoutes);

export default app;
