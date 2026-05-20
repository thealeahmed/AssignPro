/**
 * ChatResponseRenderer.tsx
 *
 * Renders every response `type` returned by the backend.
 * Shared modern "glassmorphism" theme.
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
              <span>{item.product?.name}</span>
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
.r-text, .r-text-block p { margin: 0 0 8px; font-size: 13.5px; line-height: 1.6; color: #cbd5e1; white-space: pre-wrap; word-break: break-word; }
.r-hint { font-size: 11px; color: #64748b; margin: 6px 0 0; }

/* Cards */
.product-card-list { display: flex; flex-direction: column; gap: 8px; margin-top: 10px; }
.p-card {
  display: flex; align-items: center; gap: 12px; padding: 10px 14px;
  background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255,255,255,0.08); border-radius: 12px;
  text-decoration: none; color: inherit; transition: all 0.2s;
}
.p-card:hover { border-color: rgba(99,102,241,0.5); background: rgba(99,102,241,0.1); transform: translateX(2px); }
.p-card-emoji { font-size: 20px; flex-shrink: 0; }
.p-card-info { flex: 1; display: flex; flex-direction: column; gap: 2px; }
.p-card-info strong { font-size: 13.5px; font-weight: 600; color: #f1f5f9; }
.p-card-info span  { font-size: 12px; color: #818cf8; font-weight: 700; }
.p-card-info small { font-size: 11px; color: #64748b; }
.p-card-rating { font-size: 11px; color: #fbbf24; flex-shrink: 0; font-weight: 700; }

/* Recommendations extras */
.rec-card { cursor: default; }
.btn-add-cart {
  background: linear-gradient(135deg, #6366f1, #8b5cf6); color: white; border: none; border-radius: 8px;
  padding: 6px 10px; font-size: 13px; cursor: pointer; flex-shrink: 0;
  transition: all 0.2s; box-shadow: 0 4px 12px rgba(99,102,241,0.3);
}
.btn-add-cart:hover { transform: scale(1.05); box-shadow: 0 6px 16px rgba(99,102,241,0.4); }

/* Product detail */
.detail-card { background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06); border-radius: 12px; padding: 14px; margin-top: 10px; }
.detail-row { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid rgba(255,255,255,0.04); font-size: 13px; }
.detail-row span { color: #64748b; }
.detail-row strong { color: #818cf8; font-family: 'DM Mono', monospace; }
.detail-row:last-of-type { border: none; }
.detail-actions { display: flex; flex-direction: column; gap: 8px; margin-top: 14px; }

/* Cart view */
.cart-list { background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06); border-radius: 12px; overflow: hidden; margin-top: 10px; }
.cart-row { display: flex; gap: 10px; padding: 10px 14px; border-bottom: 1px solid rgba(255,255,255,0.04); align-items: center; font-size: 13px; }
.cart-name { flex: 1; color: #e2e8f0; font-weight: 500; }
.cart-qty  { color: #64748b; font-weight: 700; }
.cart-sub  { font-weight: 700; color: #818cf8; }
.cart-total { display: flex; justify-content: space-between; padding: 12px 14px; background: rgba(99,102,241,0.1); border-top: 1px solid rgba(99,102,241,0.2); font-size: 14px; }
.cart-total strong { color: #818cf8; font-size: 16px; }

.btn-checkout-cta {
  display: block; width: 100%; margin-top: 12px; padding: 12px;
  background: linear-gradient(135deg, #0ea5e9, #6366f1);
  color: white; border: none; border-radius: 12px; font-size: 14px;
  font-weight: 700; cursor: pointer; letter-spacing: 0.02em;
  box-shadow: 0 8px 24px rgba(99,102,241,0.4);
  transition: all 0.25s; animation: cbPulseCTA 2s infinite;
}
.btn-checkout-cta:hover { transform: translateY(-2px); box-shadow: 0 12px 32px rgba(99,102,241,0.55); }
@keyframes cbPulseCTA { 0%,100%{transform:scale(1)} 50%{transform:scale(1.02)} }

/* Cart updated */
.r-success-small .r-text { margin-bottom: 10px; }
.success-row { display: flex; gap: 8px; }

/* In-chat checkout form */
.r-checkout-form { width: 100%; }
.mini-cart-summary { background: rgba(99,102,241,0.08); border-radius: 12px; padding: 12px; margin: 10px 0; font-size: 12.5px; }
.mini-cart-row { display: flex; justify-content: space-between; padding: 4px 0; color: #cbd5e1; }
.mini-cart-total { display: flex; justify-content: space-between; margin-top: 8px; padding-top: 8px; border-top: 1px solid rgba(255,255,255,0.08); font-size: 14px; color: #818cf8; }
.checkout-fields { display: flex; flex-direction: column; gap: 10px; margin: 14px 0; }
.cf-group { display: flex; flex-direction: column; gap: 4px; }
.cf-group label { font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; }
.cf-group input, .cf-group select {
  padding: 10px 14px; border: 1px solid rgba(255,255,255,0.1); border-radius: 10px;
  background: rgba(255,255,255,0.05); color: #f1f5f9;
  font-size: 13px; outline: none; transition: border-color 0.2s, box-shadow 0.2s;
}
.cf-group input:focus, .cf-group select:focus { border-color: rgba(99,102,241,0.5); box-shadow: 0 0 0 3px rgba(99,102,241,0.1); }
.btn-checkout-submit {
  display: block; width: 100%; padding: 12px;
  background: linear-gradient(135deg, #10b981, #059669);
  color: white; border: none; border-radius: 12px;
  font-size: 15px; font-weight: 700; cursor: pointer;
  box-shadow: 0 8px 24px rgba(16,185,129,0.3); transition: all 0.2s;
}
.btn-checkout-submit:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 10px 28px rgba(16,185,129,0.4); }
.btn-checkout-submit:disabled { opacity: 0.5; cursor: not-allowed; }

/* Order placed */
.placed-badge { background: #10b981; color: white; padding: 10px 18px; border-radius: 100px; display: inline-block; font-size: 14px; font-weight: 700; margin-top: 10px; box-shadow: 0 4px 12px rgba(16,185,129,0.3); }
.placed-id { font-size: 12px; color: #64748b; margin-top: 10px; }
.placed-id code { background: rgba(255,255,255,0.1); padding: 3px 8px; border-radius: 6px; color: #818cf8; font-family: 'DM Mono', monospace; }

/* Tracking */
.timeline { padding: 10px 0; border-left: 2px solid rgba(255,255,255,0.08); margin-left: 6px; padding-left: 20px; }
.timeline-entry { position: relative; padding: 12px 0; font-size: 13px; }
.timeline-entry::before { content: ''; position: absolute; left: -25px; top: 16px; width: 10px; height: 10px; border-radius: 50%; background: #6366f1; box-shadow: 0 0 10px rgba(99,102,241,0.5); }
.timeline-entry strong { color: #f1f5f9; display: block; margin-bottom: 2px; }
.tl-note { margin: 2px 0 0; font-size: 11.5px; color: #64748b; }

/* SEO card */
.seo-card { background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06); border-radius: 12px; overflow: hidden; margin-top: 10px; }
.seo-field { padding: 12px 14px; border-bottom: 1px solid rgba(255,255,255,0.04); font-size: 12.5px; }
.seo-field label { display: block; font-weight: 700; color: #64748b; margin-bottom: 4px; font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.05em; }
.seo-field p { margin: 0; color: #e2e8f0; line-height: 1.5; }
.seo-note { font-size: 11px; color: #475569; padding: 10px 14px; margin: 0; font-style: italic; }

/* Confirmation */
.confirm-btns { display: flex; gap: 10px; margin-top: 12px; }
.btn-confirm { flex:1; background: linear-gradient(135deg, #6366f1, #8b5cf6); color: white; border: none; border-radius: 10px; padding: 10px; font-size: 13px; font-weight: 700; cursor: pointer; box-shadow: 0 4px 12px rgba(99,102,241,0.3); transition: all 0.2s; }
.btn-cancel  { flex:1; background: rgba(255,255,255,0.05); color: #94a3b8; border: 1px solid rgba(255,255,255,0.1); border-radius: 10px; padding: 10px; font-size: 13px; font-weight: 600; cursor: pointer; transition: all 0.2s; }
.btn-confirm:hover { transform: translateY(-1px); box-shadow: 0 6px 16px rgba(99,102,241,0.4); }
.btn-cancel:hover { background: rgba(255,255,255,0.1); color: #f1f5f9; }

/* Shared buttons */
.btn-primary {
  background: linear-gradient(135deg, #6366f1, #8b5cf6); color: white; border: none; border-radius: 10px;
  padding: 10px 16px; font-size: 13px; font-weight: 700; cursor: pointer;
  transition: all 0.2s; text-decoration: none; display: inline-block; text-align: center;
  box-shadow: 0 4px 12px rgba(99,102,241,0.3);
}
.btn-primary:hover { transform: translateY(-1px); box-shadow: 0 6px 16px rgba(99,102,241,0.4); }

.btn-secondary {
  background: rgba(255,255,255,0.05); color: #a5b4fc; border: 1px solid rgba(255,255,255,0.1);
  border-radius: 10px; padding: 10px 16px; font-size: 13px; font-weight: 600;
  cursor: pointer; transition: all 0.2s; text-decoration: none; display: inline-block; text-align: center;
}
.btn-secondary:hover { background: rgba(255,255,255,0.1); color: white; }

.btn-primary-sm  { background: #6366f1; color: white; border: none; border-radius: 8px; padding: 7px 14px; font-size: 12px; font-weight: 700; cursor: pointer; }
.btn-secondary-sm { background: rgba(255,255,255,0.05); color: #94a3b8; border: 1px solid rgba(255,255,255,0.1); border-radius: 8px; padding: 7px 14px; font-size: 12px; font-weight: 600; cursor: pointer; }

.clarify-chips { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.clarify-chip {
  background: rgba(99,102,241,0.12); border: 1px solid rgba(99,102,241,0.25); border-radius: 20px;
  padding: 6px 14px; font-size: 12.5px; cursor: pointer; color: #a5b4fc;
  transition: all 0.2s; font-family: 'DM Sans', sans-serif;
}
.clarify-chip:hover { background: rgba(99,102,241,0.25); color: white; transform: translateY(-1px); }
`;

if (typeof document !== "undefined") {
  const el = document.createElement("style");
  el.textContent = rendererStyles;
  document.head.appendChild(el);
}
