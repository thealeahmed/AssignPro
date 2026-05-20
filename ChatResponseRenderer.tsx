/**
 * ChatResponseRenderer.tsx
 *
 * Renders every response `type` returned by the backend.
 * All types listed here are the SINGLE source of truth — no magic strings elsewhere.
 *
 * Types handled:
 *   cards            – product list (browse / search results)
 *   recommendations  – same as cards but with inline "Add to Cart" buttons
 *   product_detail   – single product details
 *   cart_view        – current cart with "Proceed to Checkout" CTA
 *   cart_updated     – confirmation that cart was updated
 *   checkout_form    – in-chat checkout form (no page redirect needed)
 *   order_placed     – success confirmation
 *   order_tracking   – order timeline
 *   product_created / product_updated / product_deleted  – admin feedback
 *   seo_generated    – SEO preview (admin)
 *   confirmation     – yes/no confirmation buttons
 *   clarification    – quick-reply chips
 *   auth             – login prompt
 *   validation_error – field error list
 *   error            – generic error (fallback)
 *   text (default)   – plain message
 */

import React, { useState } from "react";
import { Link } from "react-router-dom";

// ── Props ──────────────────────────────────────────────────────────────────

interface ResponseProps {
  response: {
    type: string;
    reply: string;
    data?: any;
    action?: string;
    itemId?: string;
    errors?: string[];
    options?: any[];
    suggestions?: string[];
  };
  onConfirm?: (message: string, action: string, itemId: string) => void;
  onAction?:  (action: string, params: any) => void;
}

// ── Component ──────────────────────────────────────────────────────────────

const ChatResponseRenderer: React.FC<ResponseProps> = ({ response, onConfirm, onAction }) => {
  const { type, reply, data, action, itemId, errors, options } = response;

  switch (type) {

    // ── Product cards (browse / search) ─────────────────────────────────────
    case "cards":
      return (
        <div className="r-cards">
          <p className="r-text">{reply}</p>
          <div className="product-card-list">
            {Array.isArray(data) && data.map((p: any) => (
              <Link key={p._id} to={`/products/${p._id}`} className="p-card">
                <span className="p-card-emoji">📦</span>
                <div className="p-card-info">
                  <strong>{p.name}</strong>
                  <span>${p.price?.toFixed(2)}</span>
                </div>
                {p.rating && <span className="p-card-rating">⭐ {p.rating.toFixed(1)}</span>}
              </Link>
            ))}
          </div>
        </div>
      );

    // ── Recommendations (with inline Add-to-Cart) ────────────────────────────
    case "recommendations":
      return (
        <div className="r-cards">
          <p className="r-text">{reply}</p>
          <div className="product-card-list">
            {Array.isArray(data) && data.map((p: any) => (
              <div key={p._id} className="p-card rec-card">
                <span className="p-card-emoji">⭐</span>
                <div className="p-card-info">
                  <strong>{p.name}</strong>
                  <span>${p.price?.toFixed(2)}</span>
                  {p.category && <small>{p.category}</small>}
                </div>
                <button
                  className="btn-add-cart"
                  onClick={() => onAction?.("add_to_cart_direct", { name: p.name, id: p._id })}
                  title="Add to cart"
                >
                  🛒+
                </button>
              </div>
            ))}
          </div>
          <p className="r-hint">Tap 🛒+ to add any item to your cart instantly.</p>
        </div>
      );

    // ── Product detail ────────────────────────────────────────────────────────
    case "product_detail":
      return (
        <div className="r-detail">
          <p className="r-text">{reply}</p>
          {data && (
            <div className="detail-card">
              <div className="detail-row"><span>💰 Price</span><strong>${data.price?.toFixed(2)}</strong></div>
              <div className="detail-row"><span>📦 Stock</span><span>{data.stock} units</span></div>
              <div className="detail-row"><span>📁 Category</span><span>{data.category || "General"}</span></div>
              {data.rating && <div className="detail-row"><span>⭐ Rating</span><span>{data.rating}/5</span></div>}
              <div className="detail-actions">
                <button className="btn-primary" onClick={() => onAction?.("add_to_cart_direct", { name: data.name, id: data._id })}>
                  🛒 Add to Cart
                </button>
                <Link to={`/products/${data._id}`} className="btn-secondary">View Page →</Link>
              </div>
            </div>
          )}
        </div>
      );

    // ── Cart view ──────────────────────────────────────────────────────────────
    case "cart_view":
      return (
        <div className="r-cart">
          <p className="r-text">{reply}</p>
          {data?.items && data.items.length > 0 && (
            <>
              <div className="cart-list">
                {data.items.map((item: any, i: number) => (
                  <div key={i} className="cart-row">
                    <span className="cart-name">{item.product?.name}</span>
                    <span className="cart-qty">×{item.quantity}</span>
                    <span className="cart-sub">${item.subtotal?.toFixed(2)}</span>
                  </div>
                ))}
                <div className="cart-total">
                  <span>Total</span>
                  <strong>${data.total?.toFixed(2)}</strong>
                </div>
              </div>
              {/* ← THE checkout button — single source of truth */}
              <button
                className="btn-checkout-cta"
                onClick={() => onAction?.("checkout_now", {})}
              >
                🛒 Proceed to Checkout
              </button>
            </>
          )}
        </div>
      );

    // ── Cart updated (add / remove confirmation) ──────────────────────────────
    case "cart_updated":
      return (
        <div className="r-success-small">
          <p className="r-text">{reply}</p>
          <div className="success-row">
            <button className="btn-secondary-sm" onClick={() => onAction?.("select", { label: "show my cart" })}>
              👁 View Cart
            </button>
            <button className="btn-primary-sm" onClick={() => onAction?.("checkout_now", {})}>
              🛒 Checkout
            </button>
          </div>
        </div>
      );

    // ── In-chat Checkout Form ─────────────────────────────────────────────────
    case "checkout_form":
      return <InChatCheckoutForm reply={reply} data={data} onAction={onAction} />;

    // ── Order placed ───────────────────────────────────────────────────────────
    case "order_placed":
      return (
        <div className="r-order-placed">
          <p className="r-text">{reply}</p>
          <div className="placed-badge">✅ Order Confirmed!</div>
          {data?.orderId && (
            <div className="placed-id">Order ID: <code>#{data.orderId}</code></div>
          )}
          <Link to="/orders" className="btn-secondary" style={{ display: "block", marginTop: 10, textAlign: "center" }}>
            View My Orders →
          </Link>
        </div>
      );

    // ── Order tracking ─────────────────────────────────────────────────────────
    case "order_tracking":
      return (
        <div className="r-tracking">
          <p className="r-text">{reply}</p>
          {data?.trackingHistory && (
            <div className="timeline">
              {data.trackingHistory.map((e: any, i: number) => (
                <div key={i} className="timeline-entry">
                  <span className="tl-dot" />
                  <div>
                    <strong>{e.status}</strong>
                    {e.note && <p className="tl-note">{e.note}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      );

    // ── Admin: product created / updated / deleted ─────────────────────────────
    case "product_created":
    case "product_updated":
    case "product_deleted":
      return (
        <div className="r-admin-success">
          <p className="r-text">{reply}</p>
          {data && type !== "product_deleted" && (
            <div className="admin-summary">
              <span>📦 {data.name}</span>
              <span>💰 ${data.price?.toFixed(2)}</span>
              <span>📊 Stock: {data.stock}</span>
            </div>
          )}
        </div>
      );

    // ── SEO generated (admin) ──────────────────────────────────────────────────
    case "seo_generated":
      return (
        <div className="r-seo">
          <p className="r-text">{reply}</p>
          {data?.seo && (
            <div className="seo-card">
              <div className="seo-field">
                <label>📄 Page Title</label>
                <p>{data.seo.pageTitle}</p>
              </div>
              <div className="seo-field">
                <label>📝 Meta Description</label>
                <p>{data.seo.metaDescription}</p>
              </div>
              <div className="seo-field">
                <label>🏷️ Keywords</label>
                <p>{data.seo.metaKeywords}</p>
              </div>
              {data.seo.seoSlug && (
                <div className="seo-field">
                  <label>🔗 Slug</label>
                  <p>/{data.seo.seoSlug}</p>
                </div>
              )}
              <p className="seo-note">✏️ Review & customise before publishing.</p>
            </div>
          )}
        </div>
      );

    // ── Confirmation (yes/no) ──────────────────────────────────────────────────
    case "confirmation":
      return (
        <div className="r-confirm">
          <p className="r-text">{reply}</p>
          <div className="confirm-btns">
            <button className="btn-confirm" onClick={() => onConfirm?.(`confirm ${action}`, action || "", itemId || "")}>
              ✓ Confirm
            </button>
            <button className="btn-cancel" onClick={() => onConfirm?.("cancel", action || "", itemId || "")}>
              ✕ Cancel
            </button>
          </div>
        </div>
      );

    // ── Clarification quick-reply chips ────────────────────────────────────────
    case "clarification":
      return (
        <div className="r-clarification">
          <p className="r-text">{reply}</p>
          {options && (
            <div className="clarify-chips">
              {options.map((opt: string, i: number) => (
                <button key={i} className="clarify-chip" onClick={() => onAction?.("select", { label: opt })}>
                  {opt}
                </button>
              ))}
            </div>
          )}
        </div>
      );

    // ── Auth required ──────────────────────────────────────────────────────────
    case "auth":
      return (
        <div className="r-auth">
          <p className="r-text">{reply}</p>
          <Link to="/login" className="btn-primary" style={{ display: "block", textAlign: "center", textDecoration: "none", marginTop: 8 }}>
            🔑 Log In
          </Link>
        </div>
      );

    // ── Validation errors ──────────────────────────────────────────────────────
    case "validation_error":
      return (
        <div className="r-validation">
          <p className="r-text">{reply}</p>
          {errors && (
            <ul className="error-list">
              {errors.map((e: string, i: number) => <li key={i}>{e}</li>)}
            </ul>
          )}
        </div>
      );

    // ── Default / plain text ───────────────────────────────────────────────────
    default:
      return (
        <div className="r-text-block">
          {reply.split("\n").map((line: string, i: number) => (
            <p key={i}>{line || <br />}</p>
          ))}
        </div>
      );
  }
};

// ── In-chat Checkout Form (sub-component) ────────────────────────────────────

const InChatCheckoutForm: React.FC<{ reply: string; data: any; onAction?: (a: string, p: any) => void }> = ({ reply, data, onAction }) => {
  const [form, setForm] = useState({
    email: "", phone: "", address: "", city: "", postalCode: "", paymentMethod: "Credit Card",
  });
  const [submitting, setSubmitting] = useState(false);

  const fields = data?.formFields || [
    { name: "email",         label: "Email",          type: "email",  placeholder: "you@example.com" },
    { name: "phone",         label: "Phone",          type: "tel",    placeholder: "+1 (555) 000-0000" },
    { name: "address",       label: "Address",        type: "text",   placeholder: "123 Main St" },
    { name: "city",          label: "City",           type: "text",   placeholder: "New York" },
    { name: "postalCode",    label: "Postal Code",    type: "text",   placeholder: "10001" },
    { name: "paymentMethod", label: "Payment Method", type: "select", options: ["Credit Card", "Debit Card", "PayPal", "Bank Transfer"] },
  ];

  const handleSubmit = () => {
    setSubmitting(true);
    onAction?.("submit_checkout", form);
  };

  return (
    <div className="r-checkout-form">
      <p className="r-text">{reply}</p>
      {data?.items && (
        <div className="mini-cart-summary">
          {data.items.map((item: any, i: number) => (
            <div key={i} className="mini-cart-row">
              <span>{item.product?.name} ×{item.quantity}</span>
              <span>${item.subtotal?.toFixed(2)}</span>
            </div>
          ))}
          <div className="mini-cart-total">Total: <strong>${data.total?.toFixed(2)}</strong></div>
        </div>
      )}
      <div className="checkout-fields">
        {fields.map((f: any) => (
          <div key={f.name} className="cf-group">
            <label>{f.label}</label>
            {f.type === "select" ? (
              <select value={(form as any)[f.name]} onChange={e => setForm({ ...form, [f.name]: e.target.value })}>
                {(f.options || []).map((o: string) => <option key={o}>{o}</option>)}
              </select>
            ) : (
              <input
                type={f.type}
                placeholder={f.placeholder}
                value={(form as any)[f.name]}
                onChange={e => setForm({ ...form, [f.name]: e.target.value })}
              />
            )}
          </div>
        ))}
      </div>
      <button className="btn-checkout-submit" onClick={handleSubmit} disabled={submitting}>
        {submitting ? "Placing Order…" : "✅ Place Order"}
      </button>
    </div>
  );
};

export default ChatResponseRenderer;

// ── Injected styles ───────────────────────────────────────────────────────────

const rendererStyles = `
.r-text, .r-text-block p { margin: 0 0 6px; font-size: 13px; line-height: 1.5; color: #1a1a2e; white-space: pre-wrap; word-break: break-word; }
.r-hint { font-size: 11px; color: #888; margin: 4px 0 0; }

/* Cards */
.product-card-list { display: flex; flex-direction: column; gap: 6px; margin-top: 8px; }
.p-card {
  display: flex; align-items: center; gap: 10px; padding: 8px 10px;
  background: white; border: 1px solid #e8e8f0; border-radius: 8px;
  text-decoration: none; color: inherit; transition: all 0.18s;
}
.p-card:hover { border-color: #667eea; background: #f8f8ff; }
.p-card-emoji { font-size: 18px; flex-shrink: 0; }
.p-card-info { flex: 1; display: flex; flex-direction: column; gap: 2px; }
.p-card-info strong { font-size: 12.5px; font-weight: 600; }
.p-card-info span  { font-size: 12px; color: #667eea; font-weight: 500; }
.p-card-info small { font-size: 11px; color: #999; }
.p-card-rating { font-size: 11px; color: #f9a825; flex-shrink: 0; }

/* Recommendations extras */
.rec-card { cursor: default; }
.btn-add-cart {
  background: #667eea; color: white; border: none; border-radius: 6px;
  padding: 5px 8px; font-size: 13px; cursor: pointer; flex-shrink: 0;
  transition: background 0.18s;
}
.btn-add-cart:hover { background: #5568d3; }

/* Product detail */
.detail-card { background: #f8f8ff; border-radius: 8px; padding: 10px; margin-top: 6px; font-size: 12.5px; }
.detail-row { display: flex; justify-content: space-between; padding: 4px 0; border-bottom: 1px solid #eee; }
.detail-row:last-of-type { border: none; }
.detail-actions { display: flex; gap: 8px; margin-top: 10px; }

/* Cart view */
.cart-list { background: #f8f8ff; border-radius: 8px; overflow: hidden; font-size: 12.5px; margin-top: 8px; }
.cart-row { display: flex; gap: 8px; padding: 6px 10px; border-bottom: 1px solid #ebebf5; align-items: center; }
.cart-name { flex: 1; }
.cart-qty  { color: #888; }
.cart-sub  { font-weight: 600; color: #667eea; }
.cart-total { display: flex; justify-content: space-between; padding: 8px 10px; background: #eeeeff; font-size: 13px; }
.btn-checkout-cta {
  display: block; width: 100%; margin-top: 10px; padding: 11px;
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: white; border: none; border-radius: 10px; font-size: 14px;
  font-weight: 700; cursor: pointer; letter-spacing: 0.02em;
  box-shadow: 0 4px 14px rgba(102,126,234,0.35);
  transition: all 0.2s; animation: checkoutPulse 2.5s infinite;
}
.btn-checkout-cta:hover { transform: translateY(-2px); box-shadow: 0 6px 20px rgba(102,126,234,0.45); }
@keyframes checkoutPulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.02)} }

/* Cart updated */
.r-success-small .r-text { margin-bottom: 6px; }
.success-row { display: flex; gap: 8px; }

/* In-chat checkout form */
.r-checkout-form { width: 100%; }
.mini-cart-summary { background: #f0f0ff; border-radius: 8px; padding: 8px 10px; margin: 8px 0; font-size: 12px; }
.mini-cart-row { display: flex; justify-content: space-between; padding: 3px 0; }
.mini-cart-total { display: flex; justify-content: space-between; margin-top: 6px; padding-top: 6px; border-top: 1px solid #ddd; font-size: 13px; }
.checkout-fields { display: flex; flex-direction: column; gap: 8px; margin: 10px 0; }
.cf-group { display: flex; flex-direction: column; gap: 3px; }
.cf-group label { font-size: 11px; font-weight: 600; color: #555; }
.cf-group input, .cf-group select {
  padding: 7px 10px; border: 1.5px solid #ddd; border-radius: 6px;
  font-size: 12.5px; outline: none; transition: border-color 0.18s;
}
.cf-group input:focus, .cf-group select:focus { border-color: #667eea; }
.btn-checkout-submit {
  display: block; width: 100%; padding: 11px;
  background: linear-gradient(135deg, #4caf50, #2e7d32);
  color: white; border: none; border-radius: 10px;
  font-size: 14px; font-weight: 700; cursor: pointer;
  box-shadow: 0 4px 12px rgba(76,175,80,0.3); transition: all 0.2s;
}
.btn-checkout-submit:hover:not(:disabled) { transform: translateY(-1px); }
.btn-checkout-submit:disabled { opacity: 0.6; cursor: not-allowed; }

/* Order placed */
.placed-badge { background: #4caf50; color: white; padding: 8px 14px; border-radius: 20px; display: inline-block; font-size: 13px; font-weight: 600; margin-top: 6px; }
.placed-id { font-size: 12px; color: #666; margin-top: 6px; }
.placed-id code { background: #f0f0f0; padding: 2px 6px; border-radius: 4px; }

/* Tracking */
.timeline { padding: 6px 0; }
.timeline-entry { display: flex; align-items: flex-start; gap: 10px; padding: 6px 0; font-size: 12.5px; }
.tl-dot { width: 8px; height: 8px; border-radius: 50%; background: #667eea; flex-shrink: 0; margin-top: 4px; }
.tl-note { margin: 2px 0 0; font-size: 11px; color: #777; }

/* Admin */
.r-admin-success .r-text { margin-bottom: 6px; }
.admin-summary { display: flex; gap: 10px; flex-wrap: wrap; background: #f0fff4; padding: 8px 10px; border-radius: 8px; font-size: 12px; }

/* SEO card */
.seo-card { background: #f8f8ff; border-radius: 8px; overflow: hidden; margin-top: 8px; }
.seo-field { padding: 8px 10px; border-bottom: 1px solid #eee; font-size: 12px; }
.seo-field label { display: block; font-weight: 600; color: #444; margin-bottom: 2px; font-size: 11px; }
.seo-field p { margin: 0; color: #333; }
.seo-note { font-size: 11px; color: #888; padding: 6px 10px; margin: 0; }

/* Confirmation */
.confirm-btns { display: flex; gap: 8px; margin-top: 8px; }

/* Auth / Validation */
.error-list { margin: 6px 0 0 0; padding-left: 18px; font-size: 12px; color: #c0392b; }
.error-list li { margin: 3px 0; }

/* Shared buttons */
.btn-primary {
  background: #667eea; color: white; border: none; border-radius: 7px;
  padding: 8px 14px; font-size: 12.5px; font-weight: 600; cursor: pointer;
  transition: background 0.18s; text-decoration: none; display: inline-block;
}
.btn-primary:hover { background: #5568d3; }
.btn-secondary {
  background: #f0f0f7; color: #667eea; border: 1px solid #d8d8ec;
  border-radius: 7px; padding: 8px 14px; font-size: 12.5px; font-weight: 600;
  cursor: pointer; transition: all 0.18s; text-decoration: none; display: inline-block;
}
.btn-secondary:hover { background: #e8e8ff; }
.btn-primary-sm  { background: #667eea; color: white; border: none; border-radius: 6px; padding: 6px 12px; font-size: 12px; cursor: pointer; }
.btn-secondary-sm { background: #f0f0f7; color: #555; border: 1px solid #ddd; border-radius: 6px; padding: 6px 12px; font-size: 12px; cursor: pointer; }
.btn-confirm { flex:1; background: #667eea; color: white; border: none; border-radius: 7px; padding: 8px; font-size: 12.5px; cursor: pointer; }
.btn-cancel  { flex:1; background: #f0f0f0; color: #666;   border: none; border-radius: 7px; padding: 8px; font-size: 12.5px; cursor: pointer; }

.clarify-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.clarify-chip {
  background: #f0f0f7; border: 1px solid #d8d8ec; border-radius: 20px;
  padding: 5px 12px; font-size: 12px; cursor: pointer; color: #5a5aaa;
  transition: all 0.18s;
}
.clarify-chip:hover { background: #667eea; color: white; border-color: #667eea; }
`;

if (typeof document !== "undefined") {
  const el = document.createElement("style");
  el.textContent = rendererStyles;
  document.head.appendChild(el);
}
