import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { api } from "../api";
import { useAuth } from "../state/AuthContext";
import { useToast } from "../components/Toast";
import type { Product } from "../types/domain";

export const ProductDetailsPage = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const [product, setProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    api.get(`/products/${id}`).then((res) => {
      setProduct(res.data);
      if (user) api.post(`/products/${id}/view`);
    });
  }, [id, user]);

  const addToCart = async () => {
    if (!user || !product) return toast.warning("Sign in required", "Please login to add to cart.");
    await api.post("/cart/add", { productId: product._id, quantity });
    toast.success("Added to cart", product.name);
  };

  const addToWishlist = async () => {
    if (!user || !product) return toast.warning("Sign in required", "Please login to use wishlist.");
    await api.post("/users/me/wishlist/add", { productId: product._id });
    toast.success("Saved", "Added to wishlist.");
  };

  if (!product) return <p className="muted">Loading...</p>;

  // Use the new SEO object if available, otherwise fallback to legacy or defaults
  const seo = product.seo || {};
  const title = seo.pageTitle || product.seoTitle || `${product.name} | Services`;
  const description = seo.metaDescription || product.seoDescription || product.description.slice(0, 155);
  const keywords = seo.metaKeywords || product.metaKeywords || product.category || "assignment services, academic help";
  const canonicalUrl = seo.canonicalUrl || `${window.location.origin}/products/${product._id}`;
  const ogTags = seo.openGraphTags || {};
  const twitterTags = seo.twitterCardTags || {};

  const getCategoryInfo = (category?: string) => {
    const defaultInfo = { emoji: "📝", gradient: "linear-gradient(135deg,#eef2ff,#e0e7ff)", color: "#3b82f6" };
    if (!category) return defaultInfo;
    const lower = category.toLowerCase();
    if (lower.includes("it")) return { emoji: "💻", gradient: "linear-gradient(135deg,#eff6ff,#dbeafe)", color: "#3b82f6" };
    if (lower.includes("engineering")) return { emoji: "⚙️", gradient: "linear-gradient(135deg,#ecfdf5,#d1fae5)", color: "#10b981" };
    if (lower.includes("business")) return { emoji: "📊", gradient: "linear-gradient(135deg,#fffbeb,#fef3c7)", color: "#f59e0b" };
    if (lower.includes("law")) return { emoji: "⚖️", gradient: "linear-gradient(135deg,#eef2ff,#e0e7ff)", color: "#6366f1" };
    if (lower.includes("medical") || lower.includes("health")) return { emoji: "🏥", gradient: "linear-gradient(135deg,#fef2f2,#fee2e2)", color: "#ef4444" };
    return defaultInfo;
  };

  const categoryInfo = getCategoryInfo(product.category);
  const stock = product.stock ?? 0;
  const stockPercentage = Math.min(100, Math.max(0, stock));
  const stockColor = stock > 10 ? "#10b981" : stock > 0 ? "#f59e0b" : "#ef4444";
  const stockStatus = stock > 10 ? "In Stock" : stock > 0 ? "Low Stock" : "Out of Stock";

  // JSON-LD Structured Data for Google
  const structuredData = seo.schemaMarkup || {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": product.name,
    "description": product.description,
    "image": product.imageUrl || `${window.location.origin}/hero.png`,
    "brand": {
      "@type": "Brand",
      "name": product.brand || "AssignPro"
    },
    "offers": {
      "@type": "Offer",
      "price": product.price,
      "priceCurrency": "USD",
      "availability": product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      "url": canonicalUrl
    }
  };

  return (
    <section>
      <Helmet>
        <title>{title}</title>
        <meta name="description" content={description} />
        <meta name="keywords" content={keywords} />
        <link rel="canonical" href={canonicalUrl} />
        <meta name="robots" content={seo.robotsTag || "index, follow"} />

        {/* Open Graph / Facebook */}
        <meta property="og:type" content={ogTags.type || "product"} />
        <meta property="og:title" content={ogTags.title || title} />
        <meta property="og:description" content={ogTags.description || description} />
        <meta property="og:image" content={ogTags.image || product.imageUrl} />
        <meta property="og:url" content={ogTags.url || canonicalUrl} />

        {/* Twitter */}
        <meta name="twitter:card" content={twitterTags.card || "summary_large_image"} />
        <meta name="twitter:title" content={twitterTags.title || title} />
        <meta name="twitter:description" content={twitterTags.description || description} />
        <meta name="twitter:image" content={twitterTags.image || product.imageUrl} />

        {/* Structured Data */}
        <script type="application/ld+json">
          {JSON.stringify(structuredData)}
        </script>
      </Helmet>

      {/* Hero Section with Product Details */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: "40px",
        marginBottom: "40px",
        alignItems: "start"
      }}>
        {/* Left: Product Image Hero */}
        <div>
          <div style={{
            background: categoryInfo.gradient,
            borderRadius: "16px",
            padding: "60px 40px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            minHeight: "400px",
            position: "relative",
            overflow: "hidden",
            boxShadow: "var(--shadow-lg)"
          }}>
            <div style={{
              fontSize: "120px",
              opacity: 0.9,
              textAlign: "center"
            }}>
              {categoryInfo.emoji}
            </div>
            {/* Decorative gradient overlay */}
            <div style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: "radial-gradient(circle at 20% 50%, rgba(255,255,255,0.1), transparent)",
              pointerEvents: "none"
            }} />
          </div>

          {/* Stock Status Indicator */}
          <div style={{ marginTop: "20px" }}>
            <div style={{ fontSize: "12px", color: "var(--brand-gray-500)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "8px", fontWeight: 600 }}>
              Stock Status
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <div style={{ flex: 1 }}>
                <div style={{
                  height: "8px",
                  background: "var(--brand-gray-200)",
                  borderRadius: "4px",
                  overflow: "hidden"
                }}>
                  <div style={{
                    height: "100%",
                    width: `${stockPercentage}%`,
                    background: stockColor,
                    transition: "width 0.6s ease-out"
                  }} />
                </div>
              </div>
              <span style={{ fontSize: "12px", fontWeight: 600, color: stockColor, minWidth: "70px" }}>
                {stock} left
              </span>
            </div>
            <div style={{ fontSize: "11px", color: "var(--brand-gray-600)", marginTop: "6px" }}>
              {stockStatus}
            </div>
          </div>
        </div>

        {/* Right: Product Details */}
        <div>
          {/* Breadcrumb */}
          <div style={{ fontSize: "12px", color: "var(--brand-gray-500)", marginBottom: "16px", textTransform: "uppercase", letterSpacing: "0.05em" }}>
            {product.category || "General"} {categoryInfo.emoji}
          </div>

          {/* Title */}
          <h1 style={{
            fontSize: "32px",
            fontFamily: "Playfair Display, serif",
            fontWeight: 700,
            color: "var(--brand-gray-900)",
            lineHeight: 1.2,
            marginBottom: "12px"
          }}>
            {product.name}
          </h1>

          {/* Price */}
          <div style={{
            fontSize: "40px",
            fontWeight: 700,
            color: "var(--brand-primary)",
            marginBottom: "20px"
          }}>
            ${product.price.toFixed(2)}
          </div>

          {/* Description */}
          <div style={{
            fontSize: "14px",
            color: "var(--brand-gray-700)",
            lineHeight: 1.8,
            marginBottom: "24px",
            padding: "16px",
            background: "var(--brand-gray-50)",
            borderRadius: "10px",
            borderLeft: `4px solid ${categoryInfo.color}`
          }}>
            {product.description}
          </div>

          {/* Quantity Selector */}
          <div style={{ marginBottom: "24px" }}>
            <label style={{ fontSize: "12px", color: "var(--brand-gray-600)", textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: 600, display: "block", marginBottom: "8px" }}>
              Quantity
            </label>
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <button
                className="btn btn-secondary"
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                style={{ minWidth: "40px", padding: "8px 12px" }}
              >
                −
              </button>
              <input
                type="number"
                min={1}
                max={stock}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Math.min(stock, Number(e.target.value))))}
                style={{
                  width: "60px",
                  padding: "8px",
                  textAlign: "center",
                  border: "1px solid var(--brand-gray-300)",
                  borderRadius: "6px",
                  fontSize: "14px",
                  fontWeight: 600
                }}
              />
              <button
                className="btn btn-secondary"
                onClick={() => setQuantity(Math.min(stock, quantity + 1))}
                style={{ minWidth: "40px", padding: "8px 12px" }}
              >
                +
              </button>
              <span style={{ fontSize: "12px", color: "var(--brand-gray-600)", marginLeft: "8px" }}>
                Max: {stock}
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{ display: "flex", gap: "12px", marginBottom: "24px" }}>
            <button
              className="btn btn-cart"
              onClick={addToCart}
              style={{ flex: 1, padding: "12px 24px", fontSize: "14px" }}
            >
              Add to Cart →
            </button>
            <button
              className="btn btn-secondary"
              onClick={addToWishlist}
              style={{ flex: 1, padding: "12px 24px", fontSize: "14px" }}
            >
              ❤ Wishlist
            </button>
          </div>

          {/* Admin SEO Section */}
          {user?.role === "ADMIN" ? (
            <div style={{
              padding: "16px",
              background: "#F8F9FA",
              borderRadius: "10px",
              borderLeft: "4px solid var(--brand-gray-300)"
            }}>
              <div style={{
                fontSize: "12px",
                fontFamily: "Playfair Display, serif",
                color: "var(--brand-primary)",
                marginBottom: "12px",
                fontWeight: 600,
                textTransform: "uppercase"
              }}>
                🔐 Admin - SEO / Meta
              </div>
              <div style={{ fontSize: "11px", color: "var(--brand-gray-700)", lineHeight: 1.6 }}>
                <div style={{ marginBottom: "8px" }}>
                  <strong>Title:</strong> {product.seoTitle || "(not set)"}
                </div>
                <div style={{ marginBottom: "8px" }}>
                  <strong>Description:</strong> {product.seoDescription || "(not set)"}
                </div>
                <div>
                  <strong>Keywords:</strong> {product.metaKeywords || "(not set)"}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Related Services Section */}
      <div style={{ marginTop: "60px" }}>
        <h2 style={{
          fontSize: "24px",
          fontFamily: "Playfair Display, serif",
          fontWeight: 700,
          color: "var(--brand-gray-900)",
          marginBottom: "24px"
        }}>
          Related Services
        </h2>
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
          gap: "20px"
        }}>
          <div style={{ textAlign: "center", padding: "40px 20px", color: "var(--brand-gray-500)", fontSize: "14px" }}>
            More services coming soon in this category...
          </div>
        </div>
      </div>
    </section>
  );
};

