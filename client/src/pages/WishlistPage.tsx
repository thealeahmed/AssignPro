import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../state/AuthContext";
import { useToast } from "../components/Toast";
import type { Product } from "../types/domain";

// Category mapping for colors, gradients, and emojis
const categoryMap: Record<string, { gradient: string; emoji: string; color: string; class: string }> = {
  engineering: { gradient: "var(--gradient-engineering)", emoji: "🔧", color: "#F4A261", class: "engineering" },
  it: { gradient: "var(--gradient-it)", emoji: "💻", color: "#2A6496", class: "it" },
  data: { gradient: "var(--gradient-it)", emoji: "📊", color: "#2A6496", class: "it" },
  science: { gradient: "var(--gradient-it)", emoji: "🔬", color: "#2A6496", class: "it" },
  psychology: { gradient: "var(--gradient-psychology)", emoji: "🧠", color: "#7B68A6", class: "psychology" },
  business: { gradient: "var(--gradient-business)", emoji: "💼", color: "#2D9B6F", class: "business" },
};

const getDefaultCategoryInfo = () => ({
  gradient: "var(--gradient-general)",
  emoji: "📚",
  color: "#1A3C5E",
  class: "general"
});

const getCategoryInfo = (category?: string) => {
  if (!category) return getDefaultCategoryInfo();
  const lower = category.toLowerCase();
  
  for (const [key, info] of Object.entries(categoryMap)) {
    if (lower.includes(key)) return info;
  }
  
  return getDefaultCategoryInfo();
};

export const WishlistPage = () => {
  const { user } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState<Product[]>([]);

  const load = () => api.get("/users/me/wishlist").then((r) => setItems(r.data));

  useEffect(() => {
    if (user) load();
  }, [user]);

  if (!user) return <p>Please login to view wishlist.</p>;

  const removeWishlist = async (productId: string) => {
    await api.post("/users/me/wishlist/remove", { productId });
    toast.success("Removed", "Removed from wishlist.");
    load();
  };

  const addCart = async (productId: string) => {
    await api.post("/cart/add", { productId, quantity: 1 });
    toast.success("Added to cart", "View your cart to checkout.");
  };

  return (
    <section>
      <p className="page-title">Saved Items</p>
      <p className="page-sub">Your curated wishlist of services and assignments.</p>

      {items.length === 0 ? (
        <div style={{ textAlign: "center", padding: "60px 20px", color: "var(--brand-gray-600)" }}>
          <p style={{ fontSize: "18px", marginBottom: "8px" }}>No saved items yet</p>
          <p style={{ fontSize: "14px", marginBottom: "20px" }}>Browse our services and add items to your wishlist</p>
          <Link className="btn btn-primary" to="/catalog">
            Browse Services →
          </Link>
        </div>
      ) : (
        <div className="products-grid">
          {items.map((p) => {
            const categoryInfo = getCategoryInfo(p.category);

            return (
              <div key={p._id} className={`product-card ${categoryInfo.class}`}>
                <div
                  className="product-card-image"
                  style={{ background: categoryInfo.gradient, cursor: "pointer" }}
                >
                  <Link to={`/products/${p._id}`} style={{ textDecoration: "none" }}>
                    <div className="product-card-image-content">{categoryInfo.emoji}</div>
                  </Link>
                  <div className="product-card-header">
                    <div className="product-card-badge">
                      <span className="product-card-badge-dot" style={{ backgroundColor: categoryInfo.color }}></span>
                      {p.category || "General"}
                    </div>
                  </div>
                </div>

                <div className="product-card-body">
                  <h3 className="product-card-name">{p.name}</h3>
                  <p className="product-card-description">{p.description}</p>

                  <div className="product-card-stock">
                    <div className="product-card-stock-text">
                      {p.stock > 0 ? `${p.stock} available` : "Out of stock"}
                    </div>
                  </div>

                  <div className="product-card-actions">
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => removeWishlist(p._id)}
                      title="Remove from wishlist"
                    >
                      ✕ Remove
                    </button>
                    <Link className="btn btn-secondary btn-sm" to={`/products/${p._id}`} style={{ flex: 1, textAlign: "center" }}>
                      Details →
                    </Link>
                  </div>
                </div>

                <div className="product-card-price-section">
                  <div className="product-card-price">
                    ${p.price.toFixed(2)}
                  </div>
                  <button
                    className="btn btn-cart"
                    onClick={() => addCart(p._id)}
                    style={{ width: "100%", marginTop: "8px", justifyContent: "center" }}
                    disabled={p.stock === 0}
                  >
                    Add to Cart
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

