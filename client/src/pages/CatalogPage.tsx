import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { api } from "../api";
import { useAuth } from "../state/AuthContext";
import { useToast } from "../components/Toast";
import type { Product } from "../types/domain";

const categoryMap: Record<string, any> = {
  IT: { emoji: "💻", class: "cat-it", color: "#3b82f6", gradient: "linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)" },
  Engineering: { emoji: "⚙️", class: "cat-eng", color: "#10b981", gradient: "linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)" },
  Business: { emoji: "📊", class: "cat-biz", color: "#f59e0b", gradient: "linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)" },
  Law: { emoji: "⚖️", class: "cat-law", color: "#6366f1", gradient: "linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%)" },
  Medical: { emoji: "🏥", class: "cat-med", color: "#ef4444", gradient: "linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%)" },
  General: { emoji: "📝", class: "cat-gen", color: "#6b7280", gradient: "linear-gradient(135deg, #f9fafb 0%, #f3f4f6 100%)" },
};

const getCategoryInfo = (category: string | undefined) => {
  return categoryMap[category || ""] || categoryMap.General;
};

export const CatalogPage = () => {
  const { user } = useAuth();
  const toast = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [savedItems, setSavedItems] = useState<Set<string>>(new Set());

  useEffect(() => {
    api.get("/products").then((res) => setProducts(res.data));
    
    if (user) {
      api.get("/users/me/wishlist").then((res) => {
        setSavedItems(new Set(res.data.map((item: any) => item._id)));
      }).catch(() => {});
    }
  }, [user]);

  const addWishlist = async (productId: string) => {
    if (!user) {
      toast.warning("Please login to save items", "error");
      return;
    }
    try {
      if (savedItems.has(productId)) {
        await api.post("/users/me/wishlist/remove", { productId });
        setSavedItems(prev => {
          const next = new Set(prev);
          next.delete(productId);
          return next;
        });
        toast.success("Removed from wishlist", "success");
      } else {
        await api.post("/users/me/wishlist/add", { productId });
        setSavedItems(prev => new Set(prev).add(productId));
        toast.success("Added to wishlist", "success");
      }
    } catch (err) {
      toast.error("Failed to update wishlist", "error");
    }
  };

  const addCart = async (productId: string) => {
    if (!user) {
      toast.warning("Please login to add items to cart", "error");
      return;
    }
    try {
      await api.post("/cart/add", { productId, quantity: 1 });
      toast.success("Added to cart", "success");
    } catch (err) {
      toast.error("Failed to add to cart", "error");
    }
  };

  return (
    <section>
      <Helmet>
        <title>Premium Assignment Help Services | AssignPro</title>
        <meta name="description" content="Browse our catalog of premium assignment help services across IT, Engineering, Psychology, Business, and more. Quality academic assistance at your fingertips." />
        <meta name="keywords" content="assignment help, academic services, university support, homework help, engineering assignments, IT projects" />
        <link rel="canonical" href={window.location.origin} />
        <meta property="og:title" content="Premium Assignment Help Services | AssignPro" />
        <meta property="og:description" content="Quality academic assistance across all major disciplines." />
        <meta property="og:image" content={`${window.location.origin}/hero.png`} />
        <meta property="og:type" content="website" />
      </Helmet>
      <p className="page-title">Our Services</p>
      <p className="page-sub">Browse premium assignment help across IT, Data Science, Business, Law, and more.</p>

      <div className="products-grid">
        {products.map((p) => {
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
                    className={`btn btn-sm save-btn ${savedItems.has(p._id) ? "save-btn--saved" : ""}`}
                    onClick={() => addWishlist(p._id)}
                    title="Add to wishlist"
                  >
                    {savedItems.has(p._id) ? "★ Saved" : "♡ Save"}
                  </button>
                  <Link 
                    className="btn btn-details btn-sm" 
                    to={`/products/${p._id}`} 
                    style={{ flex: 1, textAlign: "center" }}
                    onClick={() => user && api.post(`/products/${p._id}/click`)}
                  >
                    Details <span className="details-arrow">→</span>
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
                >
                  Add to Cart
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {products.length === 0 && (
        <div style={{ textAlign: "center", padding: "40px 20px", color: "var(--brand-gray-600)" }}>
          <p style={{ fontSize: "16px", marginBottom: "8px" }}>Loading services...</p>
        </div>
      )}
    </section>
  );
};

