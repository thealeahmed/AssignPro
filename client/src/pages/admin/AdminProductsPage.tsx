import { type FormEvent, useEffect, useState } from "react";
import { api } from "../../api";
import { useAuth } from "../../state/AuthContext";
import { useToast } from "../../components/Toast";
import { SEOInfo } from "../../components/SEOInfo";
import { SEOChatbot } from "../../components/SEOChatbot";
import type { Product } from "../../types/domain";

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

const getStockPercentage = (stock: number, max: number = 100) => {
  return Math.min((stock / max) * 100, 100);
};

const getStockStatus = (stock: number) => {
  if (stock > 20) return "success";
  if (stock >= 10) return "warning";
  return "danger";
};

export const AdminProductsPage = () => {
  const { user } = useAuth();
  const toast = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [seoEditingId, setSeoEditingId] = useState<string | null>(null);
  const [seoData, setSeoData] = useState<any>(null);
  const [seoLoading, setSeoLoading] = useState(false);
  const [editForm, setEditForm] = useState({
    name: "",
    description: "",
    category: "",
    price: 0,
    stock: 0,
    seoTitle: "",
    seoDescription: "",
    metaKeywords: ""
  });

  const load = () => api.get("/products").then((r) => setProducts(r.data));
  useEffect(() => {
    if (user?.role === "ADMIN") load();
  }, [user]);

  const loadSeoData = async (productId: string) => {
    try {
      setSeoLoading(true);
      const { data } = await api.get(`/seo/product/${productId}`);
      setSeoData(data.seo);
      setSeoEditingId(productId);
    } catch (err) {
      toast.error("Error", "Failed to load SEO settings");
    } finally {
      setSeoLoading(false);
    }
  };

  const updateSeoField = async (field: string, value: any) => {
    if (!seoEditingId) return;
    try {
      setSeoLoading(true);
      const { data } = await api.patch(`/seo/product/${seoEditingId}/field`, { field, value });
      setSeoData(data.seo);
      toast.success("SEO updated", `${field} saved successfully`);
    } catch (err) {
      toast.error("Error", "Failed to update SEO field");
    } finally {
      setSeoLoading(false);
    }
  };

  const generateSeo = async () => {
    if (!seoEditingId) return;
    try {
      setSeoLoading(true);
      const { data } = await api.post(`/seo/product/${seoEditingId}/generate`);
      setSeoData(data.seo);
      toast.success("SEO Generated", "Auto-generated SEO settings for this product!");
    } catch (err) {
      toast.error("Error", "Failed to generate SEO settings");
    } finally {
      setSeoLoading(false);
    }
  };

  if (user?.role !== "ADMIN") return <p>Admin access required.</p>;

  const add = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    await api.post("/products", {
      name: fd.get("name"),
      description: fd.get("description"),
      category: fd.get("category"),
      seoTitle: fd.get("seoTitle"),
      seoDescription: fd.get("seoDescription"),
      metaKeywords: fd.get("metaKeywords"),
      price: Number(fd.get("price")),
      stock: Number(fd.get("stock"))
    });
    toast.success("Product added", "Changes are live on the catalog.");
    e.currentTarget.reset();
    load();
  };

  const startEdit = (p: Product) => {
    setEditingId(p._id);
    setEditForm({
      name: p.name,
      description: p.description,
      category: p.category || "",
      price: p.price,
      stock: p.stock,
      seoTitle: p.seoTitle || "",
      seoDescription: p.seoDescription || "",
      metaKeywords: p.metaKeywords || ""
    });
    loadSeoData(p._id);
  };

  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingId) return;
    await api.put(`/products/${editingId}`, editForm);
    toast.success("Product updated", "SEO/meta and details saved.");
    setEditingId(null);
    load();
  };

  return (
    <section>
      <p className="page-title">Admin Products</p>
      <p className="page-sub">Create, edit, and delete products. SEO/meta changes reflect on the frontend.</p>

      <div className="four-col" style={{ marginBottom: 16 }}>
        <div className="stat-card">
          <div className="stat-label">Total Products</div>
          <div className="stat-val">{products.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Categories</div>
          <div className="stat-val">{new Set(products.map((p) => p.category || "General")).size}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Low Stock</div>
          <div className="stat-val">{products.filter((p) => p.stock < 10).length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">SEO Filled</div>
          <div className="stat-val">{products.filter((p) => (p.seoTitle || "").trim().length > 0).length}</div>
        </div>
      </div>

      <div className="two-col">
        <div className="card">
          <p style={{ fontFamily: "'Playfair Display', serif", color: "var(--brand-primary)", marginBottom: 12 }}>
            Add Product
          </p>
          <form onSubmit={add}>
            <div className="form-group">
              <label className="form-label">Name</label>
              <input className="form-input" name="name" required placeholder="Service name" />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-input" name="description" required placeholder="Short description" />
            </div>
            <div className="two-col" style={{ gap: 12 }}>
              <div className="form-group">
                <label className="form-label">Category</label>
                <input className="form-input" name="category" placeholder="Engineering, IT, Psychology..." />
              </div>
              <div className="form-group">
                <label className="form-label">Price ($)</label>
                <input className="form-input" name="price" type="number" step="0.01" required placeholder="e.g. 45.00" />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Stock</label>
              <input className="form-input" name="stock" type="number" required placeholder="e.g. 100" />
            </div>
            <div className="form-group">
              <label className="form-label">SEO Title</label>
              <input className="form-input" name="seoTitle" placeholder="SEO title" />
            </div>
            <div className="form-group">
              <label className="form-label">SEO Description</label>
              <textarea className="form-input" name="seoDescription" placeholder="SEO description" />
            </div>
            <div className="form-group">
              <label className="form-label">Meta Keywords</label>
              <input className="form-input" name="metaKeywords" placeholder="comma,separated,keywords" />
            </div>
            <button className="btn btn-primary" type="submit" style={{ width: "100%" }}>
              Add Product →
            </button>
          </form>
        </div>

        {editingId ? (
          <div className="card">
            <p style={{ fontFamily: "'Playfair Display', serif", color: "var(--brand-primary)", marginBottom: 12 }}>
              Edit Product
            </p>
            <form onSubmit={save}>
              <div className="form-group">
                <label className="form-label">Name</label>
                <input
                  className="form-input"
                  value={editForm.name}
                  onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-input"
                  value={editForm.description}
                  onChange={(e) => setEditForm((p) => ({ ...p, description: e.target.value }))}
                />
              </div>
              <div className="two-col" style={{ gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <input
                    className="form-input"
                    value={editForm.category}
                    onChange={(e) => setEditForm((p) => ({ ...p, category: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Price ($)</label>
                  <input
                    className="form-input"
                    type="number"
                    step="0.01"
                    value={editForm.price}
                    onChange={(e) => setEditForm((p) => ({ ...p, price: Number(e.target.value) }))}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Stock</label>
                <input
                  className="form-input"
                  type="number"
                  value={editForm.stock}
                  onChange={(e) => setEditForm((p) => ({ ...p, stock: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">SEO Title</label>
                <input
                  className="form-input"
                  value={editForm.seoTitle}
                  onChange={(e) => setEditForm((p) => ({ ...p, seoTitle: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">SEO Description</label>
                <textarea
                  className="form-input"
                  value={editForm.seoDescription}
                  onChange={(e) => setEditForm((p) => ({ ...p, seoDescription: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Meta Keywords</label>
                <input
                  className="form-input"
                  value={editForm.metaKeywords}
                  onChange={(e) => setEditForm((p) => ({ ...p, metaKeywords: e.target.value }))}
                />
              </div>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button className="btn btn-primary" type="submit">
                  Save Changes →
                </button>
                <button className="btn btn-ghost" type="button" onClick={() => setEditingId(null)}>
                  Cancel
                </button>
              </div>
            </form>

            {editingId && seoEditingId === editingId && (
              <SEOInfo
                product={products.find(p => p._id === editingId)!}
                seo={seoData}
                onUpdate={updateSeoField}
                onGenerate={generateSeo}
                isLoading={seoLoading}
              />
            )}
          </div>
        ) : null}
      </div>

      <div className="products-grid">
        {products.map((p) => {
          const categoryInfo = getCategoryInfo(p.category);
          const stockPercentage = getStockPercentage(p.stock);
          const stockStatus = getStockStatus(p.stock);

          return (
            <div key={p._id} className={`product-card ${categoryInfo.class}`}>
              <div
                className="product-card-image"
                style={{ background: categoryInfo.gradient }}
              >
                <div className="product-card-image-content">{categoryInfo.emoji}</div>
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
                  <div className="product-card-stock-bar">
                    <div
                      className={`product-card-stock-fill ${stockStatus}`}
                      style={{ width: `${stockPercentage}%` }}
                    ></div>
                  </div>
                  <div className="product-card-stock-text">
                    {p.stock} in stock {p.seoTitle ? "· SEO: Yes" : ""}
                  </div>
                </div>

                <div className="product-card-actions">
                  <button className="btn btn-secondary btn-sm" onClick={() => startEdit(p)}>
                    ✏️ Edit
                  </button>
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={async () => {
                      await api.delete(`/products/${p._id}`);
                      toast.error("Product deleted", "Removed from catalog.");
                      load();
                    }}
                  >
                    🗑 Delete
                  </button>
                </div>
              </div>

              <div className="product-card-price-section">
                <div className="product-card-price">
                  ${p.price.toFixed(2)}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <SEOChatbot />

      {products.length === 0 && (
        <div style={{ textAlign: "center", padding: "40px 20px", color: "var(--brand-gray-600)" }}>
          <p style={{ fontSize: "16px", marginBottom: "8px" }}>No products yet</p>
          <p style={{ fontSize: "14px" }}>Create your first product using the form on the left</p>
        </div>
      )}
    </section>
  );
};

