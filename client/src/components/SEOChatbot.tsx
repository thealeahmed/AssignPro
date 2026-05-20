/**
 * SEOChatbot.tsx  –  Admin-Only AI SEO Assistant
 *
 * Lives inside the admin panel. It:
 *   1. Reads every product from the DB
 *   2. Lets the admin say "generate SEO for all" or pick individual products
 *   3. Calls POST /chatbot/seo-generate which uses Groq to write:
 *        pageTitle, metaDescription, metaKeywords, seoSlug,
 *        openGraphTags, twitterCardTags, schemaMarkup
 *   4. Shows a live diff preview before saving
 *   5. Admin approves → PATCH /products/:id/seo  (saves to DB)
 *
 * Drop this anywhere in your admin panel JSX:
 *   import { SEOChatbot } from "./SEOChatbot";
 *   <SEOChatbot />
 */

import { useState, useEffect, useRef } from "react";
import { api } from "../api";

// ── Types ──────────────────────────────────────────────────────────────────

interface Product {
  _id: string;
  name: string;
  description?: string;
  category?: string;
  price?: number;
  seo?: SEOData;
}

interface SEOData {
  pageTitle?: string;
  metaDescription?: string;
  metaKeywords?: string;
  seoSlug?: string;
  canonicalUrl?: string;
  robotsTag?: string;
  openGraphTags?: { title: string; description: string; type: string };
  twitterCardTags?: { title: string; description: string; card: string };
}

interface SEOMessage {
  role: "user" | "bot" | "system";
  text?: string;
  type?: "text" | "seo_preview" | "seo_bulk_preview" | "progress" | "error";
  data?: any;
}

// ── Component ──────────────────────────────────────────────────────────────

export const SEOChatbot = () => {
  const [open, setOpen]       = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [input, setInput]     = useState("");
  const [messages, setMessages] = useState<SEOMessage[]>([
    {
      role: "bot",
      type: "text",
      text:
        "👋 Hi! I'm your **AI SEO Assistant**.\n\nI automatically generate SEO metatags for your products using AI to boost search visibility.\n\nTry:\n• **\"Generate SEO for all products\"** — bulk AI generation\n• **\"Generate SEO for [product name]\"** — single product\n• **\"Show products without SEO\"** — find gaps\n• **\"Preview SEO for [name]\"** — see current tags",
    },
  ]);

  const bodyRef = useRef<HTMLDivElement>(null);

  // Auto-scroll
  useEffect(() => {
    bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  // Load products on open
  useEffect(() => {
    if (open && products.length === 0) {
      api.get("/products").then(r => setProducts(r.data || [])).catch(() => {});
    }
  }, [open]);

  // ── Message handlers ───────────────────────────────────────────────────────

  const addMsg = (msg: SEOMessage) => setMessages(prev => [...prev, msg]);

  const findLatestUnsavedPreview = (productName?: string) => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i];
      if (!m.data || m.data.saved) continue;
      if (m.type === "seo_preview") {
        if (!productName || m.data.product?.name?.toLowerCase().includes(productName.toLowerCase())) {
          return { index: i, message: m };
        }
      }
      if (m.type === "seo_bulk_preview") {
        if (!productName) return { index: i, message: m };
        const match = m.data.results?.find((r: any) => r.product?.name?.toLowerCase().includes(productName.toLowerCase()));
        if (match) return { index: i, message: m };
      }
    }
    return null;
  };

  const sendMessage = async (text?: string) => {
    const msg = (text ?? input).trim();
    if (!msg || loading) return;
    setInput("");
    addMsg({ role: "user", text: msg });
    setLoading(true);

    const lower = msg.toLowerCase();

    try {
      // ── "show products without seo" ──────────────────────────────────────
      if (lower.includes("without seo") || lower.includes("missing seo") || lower.includes("no seo")) {
        const missing = products.filter(p => !p.seo?.pageTitle);
        if (missing.length === 0) {
          addMsg({ role: "bot", type: "text", text: "✅ All products already have SEO metatags!" });
        } else {
          addMsg({
            role: "bot", type: "text",
            text: `Found **${missing.length}** product(s) without SEO:\n\n${missing.map(p => `• ${p.name}`).join("\n")}\n\nSay **"generate SEO for all"** to fix them all at once.`,
          });
        }

      // ── "generate seo for all" ──────────────────────────────────────────
      } else if (lower.includes("generate seo for all") || lower.includes("bulk seo") || lower.includes("seo for all")) {
        const targets = products.filter(p => !p.seo?.pageTitle);
        if (targets.length === 0) {
          addMsg({ role: "bot", type: "text", text: "✅ All products already have SEO. Nothing to generate." });
        } else {
          addMsg({ role: "bot", type: "progress", text: `⚙️ Generating SEO for ${targets.length} product(s)…`, data: { total: targets.length, done: 0 } });
          await runBulkSEO(targets);
        }

      // ── "add seo" / "save seo" / "apply seo" ─────────────────────────────
      } else if (lower.includes("add seo") || lower.includes("save seo") || lower.includes("apply seo") || lower.includes("approve seo")) {
        const nameMatch = msg.match(/(?:for\s+)(["']?[^"']+["']?)$/i);
        const productName = nameMatch?.[1]?.replace(/^["']|["']$/g, "").trim();
        const preview = findLatestUnsavedPreview(productName);

        if (preview) {
          if (preview.message.type === "seo_preview") {
            saveSEO(preview.message.data.product._id, preview.message.data.seo, preview.index);
          } else if (preview.message.type === "seo_bulk_preview") {
            saveAllBulk(preview.message.data.results, preview.index);
          }
        } else {
          addMsg({ role: "bot", type: "text", text: "⚠️ I couldn't find a pending SEO preview to save. Ask for \"generate SEO for [product name]\" first, then say \"add SEO\" or click Apply to Product." });
        }

      // ── "generate seo for [name]" ────────────────────────────────────────
      } else if (lower.includes("generate seo") || lower.includes("create seo") || lower.includes("make seo")) {
        const nameMatch = msg.match(/(?:generate|create|make)\s+seo\s+(?:for\s+)?["']?(.+?)["']?\s*$/i);
        const productName = nameMatch?.[1]?.trim();
        const product = productName
          ? products.find(p => p.name.toLowerCase().includes(productName.toLowerCase()))
          : null;

        if (!product) {
          addMsg({ role: "bot", type: "text", text: `❌ Couldn't find a product matching "${productName}". Try:\n• Exact name\n• "show products without SEO" to see all` });
        } else {
          await generateSEOForProduct(product);
        }

      // ── "preview seo for [name]" ─────────────────────────────────────────
      } else if (lower.includes("preview seo") || lower.includes("show seo")) {
        const nameMatch = msg.match(/(?:preview|show)\s+seo\s+(?:for\s+)?["']?(.+?)["']?\s*$/i);
        const productName = nameMatch?.[1]?.trim();
        const product = productName
          ? products.find(p => p.name.toLowerCase().includes(productName.toLowerCase()))
          : null;

        if (!product) {
          addMsg({ role: "bot", type: "text", text: `❌ Product not found. Try: "preview SEO for [product name]"` });
        } else if (!product.seo?.pageTitle) {
          addMsg({ role: "bot", type: "text", text: `📭 "${product.name}" has no SEO yet.\nSay: **"generate SEO for ${product.name}"**` });
        } else {
          addMsg({ role: "bot", type: "seo_preview", data: { product, seo: product.seo, saved: true } });
        }

      // ── "list products" / "show products" ───────────────────────────────
      } else if (lower.includes("list product") || lower.includes("show product") || lower === "products") {
        addMsg({
          role: "bot", type: "text",
          text: `📦 You have **${products.length}** products:\n\n${products.map(p => `• ${p.name}${p.seo?.pageTitle ? " ✅" : " ❌"}`).join("\n")}\n\n(✅ = has SEO, ❌ = needs SEO)`,
        });

      // ── Help / default ────────────────────────────────────────────────────
      } else {
        addMsg({
          role: "bot", type: "text",
          text: `I can help you with:\n\n🔍 **"show products without SEO"** — find gaps\n⚡ **"generate SEO for all"** — bulk AI generation\n🎯 **"generate SEO for [name]"** — one product\n👁 **"preview SEO for [name]"** — view current tags\n📋 **"list products"** — see all with status\n\nWhat would you like to do?`,
        });
      }
    } catch {
      addMsg({ role: "bot", type: "error", text: "⚠️ Something went wrong. Please try again." });
    } finally {
      setLoading(false);
    }
  };

  // ── Generate SEO for one product ─────────────────────────────────────────

  const generateSEOForProduct = async (product: Product) => {
    addMsg({ role: "bot", type: "text", text: `🤖 Generating AI SEO for **"${product.name}"**…` });
    try {
      const { data } = await api.post("/chatbot/seo-generate", {
        productId: product._id,
        productName: product.name,
        description: product.description,
        category: product.category,
        price: product.price,
      });
      if (data.seo) {
        // Update local state
        setProducts(prev => prev.map(p => p._id === product._id ? { ...p, seo: data.seo } : p));
        addMsg({ role: "bot", type: "seo_preview", data: { product, seo: data.seo, saved: false } });
      } else {
        addMsg({ role: "bot", type: "error", text: `❌ Failed to generate SEO for "${product.name}".` });
      }
    } catch (e: any) {
      addMsg({ role: "bot", type: "error", text: `❌ Error: ${e?.response?.data?.error || e.message}` });
    }
  };

  // ── Bulk SEO generation ──────────────────────────────────────────────────

  const runBulkSEO = async (targets: Product[]) => {
    const results: { product: Product; seo: SEOData }[] = [];
    for (let i = 0; i < targets.length; i++) {
      const p = targets[i];
      try {
        const { data } = await api.post("/chatbot/seo-generate", {
          productId: p._id, productName: p.name,
          description: p.description, category: p.category, price: p.price,
        });
        if (data.seo) {
          results.push({ product: p, seo: data.seo });
          setProducts(prev => prev.map(pr => pr._id === p._id ? { ...pr, seo: data.seo } : pr));
        }
      } catch {}
    }
    if (results.length > 0) {
      addMsg({ role: "bot", type: "seo_bulk_preview", data: { results, saved: false } });
    } else {
      addMsg({ role: "bot", type: "error", text: "❌ SEO generation failed for all products." });
    }
  };

  // ── Save SEO to DB ────────────────────────────────────────────────────────

  const saveSEO = async (productId: string, seo: SEOData, msgIndex: number) => {
    try {
      await api.patch(`/products/${productId}/seo`, { seo });
      setMessages(prev => prev.map((m, i) => {
        if (i !== msgIndex) return m;
        return { ...m, data: { ...m.data, saved: true } };
      }));
    } catch {
      addMsg({ role: "bot", type: "error", text: "❌ Failed to save SEO. Please try again." });
    }
  };

  const saveAllBulk = async (results: { product: Product; seo: SEOData }[], msgIndex: number) => {
    await Promise.all(results.map(r => api.patch(`/products/${r.product._id}/seo`, { seo: r.seo })));
    setMessages(prev => prev.map((m, i) => i === msgIndex ? { ...m, data: { ...m.data, saved: true } } : m));
  };

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="seo-bot-container">
      {/* FAB */}
      <button className={`seo-bot-fab ${open ? "open" : ""}`} onClick={() => setOpen(!open)} title="AI SEO Assistant">
        {open ? "✕" : "🔍"}
      </button>

      {/* Panel */}
      {open && (
        <div className="seo-bot-panel">
          {/* Header */}
          <div className="seo-bot-header">
            <div className="seo-header-left">
              <span className="seo-header-icon">🤖</span>
              <div>
                <h4>AI SEO Assistant</h4>
                <span>Auto-generates metatags · Admin Only</span>
              </div>
            </div>
            <button onClick={() => setOpen(false)} title="Close">✕</button>
          </div>

          {/* Stats bar */}
          {products.length > 0 && (
            <div className="seo-stats-bar">
              <span>📦 {products.length} products</span>
              <span>✅ {products.filter(p => p.seo?.pageTitle).length} with SEO</span>
              <span className="seo-stat-warn">❌ {products.filter(p => !p.seo?.pageTitle).length} missing</span>
            </div>
          )}

          {/* Messages */}
          <div className="seo-bot-body" ref={bodyRef}>
            {messages.map((m, idx) => (
              <div key={idx} className={`seo-msg seo-msg-${m.role}`}>
                {m.role !== "user" && <span className="seo-msg-avatar">🤖</span>}
                <div className="seo-msg-content">
                  {m.type === "seo_preview" ? (
                    <SEOPreviewCard data={m.data} onSave={() => saveSEO(m.data.product._id, m.data.seo, idx)} />
                  ) : m.type === "seo_bulk_preview" ? (
                    <SEOBulkPreview data={m.data} onSaveAll={() => saveAllBulk(m.data.results, idx)} />
                  ) : (
                    <div className={`seo-msg-text ${m.type === "error" ? "seo-msg-error" : ""}`}>
                      {(m.text || "").split("\n").map((line, i) => (
                        <p key={i}>{line.replace(/\*\*(.*?)\*\*/g, "$1") || <br />}</p>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="seo-msg seo-msg-bot">
                <span className="seo-msg-avatar">🤖</span>
                <div className="seo-typing"><span /><span /><span /></div>
              </div>
            )}
          </div>

          {/* Quick actions */}
          {!loading && (
            <div className="seo-quick-actions">
              <button onClick={() => sendMessage("generate SEO for all")}>⚡ Generate All</button>
              <button onClick={() => sendMessage("show products without SEO")}>🔍 Find Gaps</button>
              <button onClick={() => sendMessage("list products")}>📋 List Products</button>
            </div>
          )}

          {/* Input */}
          <div className="seo-input-area">
            <input
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter") sendMessage(); }}
              placeholder='e.g. "generate SEO for all products"'
              disabled={loading}
            />
            <button onClick={() => sendMessage()} disabled={!input.trim() || loading}>➤</button>
          </div>
        </div>
      )}

      <style>{seoBotStyles}</style>
    </div>
  );
};

// ── SEO Preview Card ──────────────────────────────────────────────────────────

const SEOPreviewCard = ({ data, onSave }: { data: any; onSave: () => void }) => {
  const { product, seo, saved } = data;
  return (
    <div className="seo-preview-card">
      <div className="seo-card-title">
        📦 <strong>{product.name}</strong>
        {saved && <span className="seo-saved-badge">✅ Saved</span>}
      </div>

      <div className="seo-field-group">
        <label>📄 Page Title</label>
        <p>{seo.pageTitle}</p>
      </div>
      <div className="seo-field-group">
        <label>📝 Meta Description</label>
        <p>{seo.metaDescription}</p>
      </div>
      <div className="seo-field-group">
        <label>🏷️ Keywords</label>
        <div className="keyword-chips">
          {(seo.metaKeywords || "").split(",").map((k: string, i: number) => (
            <span key={i} className="keyword-chip">{k.trim()}</span>
          ))}
        </div>
      </div>
      {seo.seoSlug && (
        <div className="seo-field-group">
          <label>🔗 SEO Slug</label>
          <p>/{seo.seoSlug}</p>
        </div>
      )}
      {seo.openGraphTags?.title && (
        <div className="seo-field-group">
          <label>📱 Open Graph Title</label>
          <p>{seo.openGraphTags.title}</p>
        </div>
      )}

      {!saved && (
        <button className="seo-save-btn" onClick={onSave}>
          💾 Apply to Product
        </button>
      )}
    </div>
  );
};

// ── SEO Bulk Preview ──────────────────────────────────────────────────────────

const SEOBulkPreview = ({ data, onSaveAll }: { data: any; onSaveAll: () => void }) => {
  const { results, saved } = data;
  const [expanded, setExpanded] = useState<string | null>(null);
  return (
    <div className="seo-bulk-card">
      <div className="seo-bulk-header">
        <strong>⚡ Bulk SEO Generated</strong>
        <span>{results.length} products ready</span>
        {saved && <span className="seo-saved-badge">✅ All Saved</span>}
      </div>
      <div className="seo-bulk-list">
        {results.map(({ product, seo }: any) => (
          <div key={product._id} className="seo-bulk-item">
            <div className="seo-bulk-item-header" onClick={() => setExpanded(expanded === product._id ? null : product._id)}>
              <span>📦 {product.name}</span>
              <span>{expanded === product._id ? "▲" : "▼"}</span>
            </div>
            {expanded === product._id && (
              <div className="seo-bulk-detail">
                <p><strong>Title:</strong> {seo.pageTitle}</p>
                <p><strong>Description:</strong> {seo.metaDescription}</p>
                <p><strong>Keywords:</strong> {seo.metaKeywords}</p>
              </div>
            )}
          </div>
        ))}
      </div>
      {!saved && (
        <button className="seo-save-btn" onClick={onSaveAll}>
          💾 Save All to Database
        </button>
      )}
    </div>
  );
};

// ── Styles ─────────────────────────────────────────────────────────────────────

const seoBotStyles = `
.seo-bot-container { position: relative; z-index: 9998; }

.seo-bot-fab {
  position: fixed; bottom: 24px; right: 92px;
  width: 54px; height: 54px; border-radius: 50%;
  background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
  color: white; border: 2px solid #4ade80; cursor: pointer;
  font-size: 22px; display: flex; align-items: center; justify-content: center;
  box-shadow: 0 4px 20px rgba(74,222,128,0.3);
  transition: all 0.3s ease;
}
.seo-bot-fab:hover { transform: scale(1.08); box-shadow: 0 6px 28px rgba(74,222,128,0.4); }
.seo-bot-fab.open { background: linear-gradient(135deg, #374151, #1f2937); border-color: #f87171; }

.seo-bot-panel {
  position: fixed; bottom: 88px; right: 92px;
  width: 400px; max-height: 640px;
  background: #0f172a; border-radius: 16px;
  border: 1px solid #1e293b;
  box-shadow: 0 8px 48px rgba(0,0,0,0.5);
  display: flex; flex-direction: column;
  animation: seoSlideIn 0.3s cubic-bezier(0.34,1.56,0.64,1);
  overflow: hidden;
}
@keyframes seoSlideIn {
  from { opacity:0; transform: translateY(20px) scale(0.97); }
  to   { opacity:1; transform: translateY(0) scale(1); }
}

.seo-bot-header {
  background: linear-gradient(135deg, #1e293b, #0f172a);
  border-bottom: 1px solid #1e293b;
  padding: 14px 16px; display: flex; justify-content: space-between; align-items: center;
}
.seo-header-left { display: flex; align-items: center; gap: 10px; }
.seo-header-icon { font-size: 22px; }
.seo-bot-header h4 { margin: 0; color: #f0f9ff; font-size: 14px; font-weight: 600; }
.seo-bot-header span { font-size: 11px; color: #64748b; }
.seo-bot-header > button { background: none; border: none; color: #94a3b8; font-size: 18px; cursor: pointer; }

.seo-stats-bar {
  display: flex; gap: 12px; padding: 8px 16px;
  background: #1e293b; font-size: 12px; color: #94a3b8;
}
.seo-stats-bar span { display: flex; align-items: center; gap: 4px; }
.seo-stat-warn { color: #f87171 !important; }

.seo-bot-body {
  flex: 1; overflow-y: auto; padding: 14px;
  display: flex; flex-direction: column; gap: 10px;
}
.seo-bot-body::-webkit-scrollbar { width: 4px; }
.seo-bot-body::-webkit-scrollbar-thumb { background: #1e293b; border-radius: 4px; }

.seo-msg { display: flex; gap: 8px; }
.seo-msg-user { justify-content: flex-end; }
.seo-msg-bot  { justify-content: flex-start; }
.seo-msg-avatar { font-size: 16px; flex-shrink: 0; margin-top: 3px; }
.seo-msg-content { max-width: 310px; }

.seo-msg-text {
  background: #1e293b; color: #cbd5e1;
  padding: 10px 13px; border-radius: 10px; border-bottom-left-radius: 3px;
  font-size: 12.5px; line-height: 1.55;
}
.seo-msg-user .seo-msg-text {
  background: #3b82f6; color: white; border-radius: 10px; border-bottom-right-radius: 3px;
}
.seo-msg-text p { margin: 0 0 2px; }
.seo-msg-error { background: #2d1b1b !important; color: #f87171 !important; border-left: 3px solid #ef4444; }

.seo-typing { display: flex; gap: 5px; padding: 12px 14px; background: #1e293b; border-radius: 10px; }
.seo-typing span { width: 7px; height: 7px; border-radius: 50%; background: #4ade80; animation: seoBounce 1.3s infinite; }
.seo-typing span:nth-child(2) { animation-delay: 0.18s; }
.seo-typing span:nth-child(3) { animation-delay: 0.36s; }
@keyframes seoBounce { 0%,60%,100% { transform:translateY(0); opacity:0.5; } 30% { transform:translateY(-5px); opacity:1; } }

/* Quick actions */
.seo-quick-actions {
  display: flex; gap: 6px; padding: 6px 14px 4px; flex-wrap: wrap;
}
.seo-quick-actions button {
  background: #1e293b; border: 1px solid #334155; color: #94a3b8;
  border-radius: 20px; padding: 5px 11px; font-size: 11.5px; cursor: pointer;
  transition: all 0.18s;
}
.seo-quick-actions button:hover { background: #334155; color: #e2e8f0; }

/* Input */
.seo-input-area { display: flex; gap: 8px; padding: 10px 14px 12px; background: #0f172a; border-top: 1px solid #1e293b; }
.seo-input-area input {
  flex: 1; background: #1e293b; border: 1.5px solid #334155; border-radius: 8px;
  padding: 8px 12px; color: #e2e8f0; font-size: 12.5px; outline: none;
}
.seo-input-area input:focus { border-color: #4ade80; }
.seo-input-area input::placeholder { color: #475569; }
.seo-input-area button {
  background: #4ade80; color: #0f172a; border: none; border-radius: 8px;
  padding: 8px 13px; font-size: 15px; cursor: pointer; font-weight: 700; transition: background 0.18s;
}
.seo-input-area button:hover:not(:disabled) { background: #22c55e; }
.seo-input-area button:disabled { opacity: 0.45; cursor: not-allowed; }

/* SEO Preview Card */
.seo-preview-card {
  background: #1e293b; border: 1px solid #334155; border-radius: 10px;
  padding: 12px; font-size: 12.5px; max-width: 310px;
}
.seo-card-title {
  display: flex; align-items: center; gap: 8px;
  color: #f0f9ff; margin-bottom: 10px; font-size: 13px;
}
.seo-saved-badge {
  background: #064e3b; color: #4ade80; padding: 2px 8px;
  border-radius: 10px; font-size: 11px; margin-left: auto;
}

.seo-field-group { margin-bottom: 8px; }
.seo-field-group label { display: block; font-size: 10.5px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 3px; }
.seo-field-group p { margin: 0; color: #cbd5e1; line-height: 1.4; }

.keyword-chips { display: flex; flex-wrap: wrap; gap: 4px; }
.keyword-chip { background: #0f172a; border: 1px solid #334155; color: #94a3b8; padding: 2px 8px; border-radius: 10px; font-size: 11px; }

.seo-save-btn {
  display: block; width: 100%; margin-top: 10px; padding: 9px;
  background: linear-gradient(135deg, #4ade80, #22c55e);
  color: #0f172a; border: none; border-radius: 8px;
  font-size: 13px; font-weight: 700; cursor: pointer; transition: all 0.2s;
}
.seo-save-btn:hover { transform: translateY(-1px); box-shadow: 0 4px 12px rgba(74,222,128,0.3); }

/* Bulk Preview */
.seo-bulk-card { background: #1e293b; border: 1px solid #334155; border-radius: 10px; padding: 12px; max-width: 310px; }
.seo-bulk-header { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 10px; color: #f0f9ff; font-size: 13px; }
.seo-bulk-header span:last-of-type { color: #64748b; font-size: 12px; }
.seo-bulk-list { display: flex; flex-direction: column; gap: 4px; max-height: 200px; overflow-y: auto; }
.seo-bulk-item { background: #0f172a; border-radius: 6px; overflow: hidden; }
.seo-bulk-item-header { display: flex; justify-content: space-between; padding: 7px 10px; color: #cbd5e1; font-size: 12px; cursor: pointer; transition: background 0.18s; }
.seo-bulk-item-header:hover { background: #1e293b; }
.seo-bulk-detail { padding: 8px 10px; font-size: 11.5px; color: #94a3b8; border-top: 1px solid #1e293b; }
.seo-bulk-detail p { margin: 3px 0; }
.seo-bulk-detail strong { color: #64748b; }

@media (max-width: 480px) {
  .seo-bot-panel { width: calc(100vw - 32px); right: 16px; bottom: 80px; max-height: 80vh; }
  .seo-bot-fab { right: 86px; }
}
`;
