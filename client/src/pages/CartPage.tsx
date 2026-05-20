import { useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../state/AuthContext";
import { useToast } from "../components/Toast";
import { StripePaymentForm } from "../components/StripePaymentForm";
import { FileUploadWidget } from "../components/FileUploadWidget";
import { FileList } from "../components/FileList";
import type { CartItem } from "../types/domain";

// Category mapping for colors, gradients, and emojis
const categoryMap: Record<string, { gradient: string; emoji: string; color: string }> = {
  engineering: { gradient: "var(--gradient-engineering)", emoji: "🔧", color: "#F4A261" },
  it: { gradient: "var(--gradient-it)", emoji: "💻", color: "#2A6496" },
  data: { gradient: "var(--gradient-it)", emoji: "📊", color: "#2A6496" },
  science: { gradient: "var(--gradient-it)", emoji: "🔬", color: "#2A6496" },
  psychology: { gradient: "var(--gradient-psychology)", emoji: "🧠", color: "#7B68A6" },
  business: { gradient: "var(--gradient-business)", emoji: "💼", color: "#2D9B6F" },
};

const getDefaultCategoryInfo = () => ({
  gradient: "var(--gradient-general)",
  emoji: "📚",
  color: "#1A3C5E"
});

const getCategoryInfo = (category?: string) => {
  if (!category) return getDefaultCategoryInfo();
  const lower = category.toLowerCase();
  
  for (const [key, info] of Object.entries(categoryMap)) {
    if (lower.includes(key)) return info;
  }
  
  return getDefaultCategoryInfo();
};

export const CartPage = () => {
  const { user } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState<"info" | "files" | "payment">("info"); // Checkout step
  const [paymentIntentId, setPaymentIntentId] = useState<string | null>(null);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [requirementFiles, setRequirementFiles] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    fullName: user?.name || "",
    email: user?.email || "",
    address: "",
    city: "",
    postalCode: "",
    paymentMethod: "card"
  });

  const load = () => api.get("/cart").then((r) => setItems(r.data));

  useEffect(() => {
    if (user) load();
  }, [user]);

  if (!user) return <p>Please login to view cart.</p>;

  const totalPrice = items.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
  const tax = totalPrice * 0.1;
  const finalTotal = totalPrice + tax;

  const handleCheckout = async () => {
    if (!formData.fullName || !formData.address || !formData.city || !formData.postalCode) {
      toast.warning("Missing information", "Please fill in all delivery details");
      return;
    }

    setLoading(true);
    try {
      // Create order first (without payment yet)
      const { data: order } = await api.post("/orders", {
        shippingAddress: {
          fullName: formData.fullName,
          address: formData.address,
          city: formData.city,
          postalCode: formData.postalCode,
          country: "USA"
        },
        paymentMethod: formData.paymentMethod,
        status: "pending"
      });
      
      setOrderId(order._id);
      // Move to file upload step
      setCheckoutStep("files");
      toast.success("Order created", "Now upload your project requirements");
    } catch (e: any) {
      toast.error("Order creation failed", e?.response?.data?.message || "Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleProceedToPayment = () => {
    // Files are optional, but order is created
    setCheckoutStep("payment");
  };

  const handlePaymentSuccess = async (paymentIntentId: string) => {
    if (!orderId) return;
    
    setLoading(true);
    try {
      await api.post(`/orders/${orderId}/checkout`, {
        paymentDetails: {
          method: "card",
          status: "PAID",
          paymentIntentId,
          timestamp: new Date()
        }
      });
      toast.success("Payment successful!", `Order ID: ${orderId}`);
      handleOrderComplete();
    } catch (e: any) {
      toast.error("Payment confirmation failed", e?.response?.data?.message || "Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleOrderComplete = () => {
    setItems([]);
    setShowCheckout(false);
    setCheckoutStep("info");
    setOrderId(null);
    setPaymentIntentId(null);
    setRequirementFiles([]);
    setFormData({ 
      fullName: user?.name || "", 
      email: user?.email || "", 
      address: "", 
      city: "", 
      postalCode: "", 
      paymentMethod: "card" 
    });
    load();
  };

  const handlePayPalPayment = async () => {
    if (!orderId) return;
    
    setLoading(true);
    try {
      await api.post(`/orders/${orderId}/checkout`, {
        paymentDetails: {
          method: "paypal",
          status: "PAID",
          timestamp: new Date()
        }
      });
      toast.success("Payment successful!", `Order ID: ${orderId}`);
      handleOrderComplete();
    } catch (e: any) {
      toast.error("Payment confirmation failed", e?.response?.data?.message || "Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const removeItem = async (productId: string) => {
    await api.post("/cart/remove", { productId });
    toast.info("Removed from cart", "Item removed.");
    load();
  };

  return (
    <section>
      <p className="page-title">Shopping Cart</p>
      <p className="page-sub">{items.length === 0 ? "Your cart is empty" : `${items.length} item${items.length !== 1 ? "s" : ""} in cart`}</p>

      {items.length === 0 ? (
        <div style={{ textAlign: "center", padding: "60px 20px", color: "var(--brand-gray-600)" }}>
          <p style={{ fontSize: "18px", marginBottom: "20px" }}>Your cart is empty</p>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 280px", gap: "20px" }}>
          <div className="products-grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))" }}>
            {items.map((i) => {
              const categoryInfo = getCategoryInfo(i.product.category);

              return (
                <div key={i.product._id} className="product-card">
                  <div
                    className="product-card-image"
                    style={{ background: categoryInfo.gradient }}
                  >
                    <div className="product-card-image-content">{categoryInfo.emoji}</div>
                    <div className="product-card-header">
                      <div className="product-card-badge">
                        <span className="product-card-badge-dot" style={{ backgroundColor: categoryInfo.color }}></span>
                        {i.product.category || "General"}
                      </div>
                    </div>
                  </div>

                  <div className="product-card-body">
                    <h3 className="product-card-name">{i.product.name}</h3>
                    <p className="product-card-description">{i.product.description}</p>

                    <div style={{ marginTop: "auto", paddingTop: "12px" }}>
                      <div style={{ fontSize: "12px", color: "var(--brand-gray-600)", marginBottom: "8px" }}>
                        Qty: <strong>{i.quantity}</strong> × ${i.product.price} = <strong>${i.quantity * i.product.price}</strong>
                      </div>
                    </div>

                    <div className="product-card-actions">
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => removeItem(i.product._id)}
                        style={{ flex: 1 }}
                      >
                        🗑 Remove
                      </button>
                    </div>
                  </div>

                  <div className="product-card-price-section">
                    <div className="product-card-price">
                      ${i.product.price.toFixed(2)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="card" style={{ height: "fit-content", position: "sticky", top: "20px" }}>
            <p style={{ fontFamily: "'Playfair Display', serif", color: "var(--brand-primary)", fontSize: "18px", fontWeight: 700, marginBottom: 16 }}>
              Order Summary
            </p>

            <div style={{ marginBottom: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8, fontSize: "14px", color: "var(--brand-gray-600)" }}>
                <span>Subtotal:</span>
                <span>${totalPrice.toFixed(2)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8, fontSize: "14px", color: "var(--brand-gray-600)" }}>
                <span>Tax (10%):</span>
                <span>${tax.toFixed(2)}</span>
              </div>
            </div>

            <div style={{ borderTop: "1px solid var(--brand-gray-200)", paddingTop: 12, marginBottom: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "16px", fontWeight: 600, color: "var(--brand-primary)" }}>
                <span>Total:</span>
                <span>${finalTotal.toFixed(2)}</span>
              </div>
            </div>

            <button
              className="btn btn-cart"
              disabled={items.length === 0}
              onClick={() => setShowCheckout(true)}
              style={{ width: "100%", justifyContent: "center", marginBottom: 10 }}
            >
              Proceed to Checkout →
            </button>
          </div>
        </div>
      )}

      {/* Checkout Modal */}
      {showCheckout && (
        <div style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: "rgba(0, 0, 0, 0.5)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 2000,
          padding: "20px"
        }}>
          <div style={{
            background: "#fff",
            borderRadius: "16px",
            padding: "32px",
            maxWidth: "600px",
            width: "100%",
            maxHeight: "90vh",
            overflowY: "auto",
            boxShadow: "0 10px 40px rgba(0, 0, 0, 0.2)"
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
              <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: "28px", fontWeight: 700, color: "var(--brand-primary)", margin: 0 }}>
                {checkoutStep === "info" ? "Delivery Details" : checkoutStep === "files" ? "Upload Requirements" : "Payment"}
              </h2>
              <button onClick={() => { setShowCheckout(false); setCheckoutStep("info"); }} style={{ background: "none", border: "none", fontSize: "24px", cursor: "pointer", color: "var(--brand-gray-400)" }}>
                ✕
              </button>
            </div>

            {/* Step indicator */}
            <div style={{ display: "flex", gap: "8px", marginBottom: "24px", alignItems: "center" }}>
              <div style={{ flex: 1, height: "3px", background: checkoutStep === "info" || checkoutStep === "files" || checkoutStep === "payment" ? "var(--brand-primary)" : "var(--brand-gray-200)", borderRadius: "2px" }} />
              <span style={{ fontSize: "12px", fontWeight: 600, color: "var(--brand-gray-600)" }}>Step {checkoutStep === "info" ? 1 : checkoutStep === "files" ? 2 : 3} of 3</span>
              <div style={{ flex: 1, height: "3px", background: checkoutStep === "files" || checkoutStep === "payment" ? "var(--brand-primary)" : "var(--brand-gray-200)", borderRadius: "2px" }} />
              <div style={{ flex: 1, height: "3px", background: checkoutStep === "payment" ? "var(--brand-primary)" : "var(--brand-gray-200)", borderRadius: "2px" }} />
            </div>

            {/* Delivery Information Step */}
            {checkoutStep === "info" && (
              <>
                <div style={{ marginBottom: "24px" }}>
                  <h3 style={{ fontSize: "16px", fontWeight: 600, color: "var(--brand-primary)", marginBottom: "12px" }}>Delivery Information</h3>
                  <div className="form-group">
                    <label className="form-label">Full Name</label>
                    <input className="form-input" type="text" value={formData.fullName} onChange={(e) => setFormData({ ...formData, fullName: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input className="form-input" type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} disabled />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Address</label>
                    <input className="form-input" type="text" value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} placeholder="Street address" />
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                    <div className="form-group">
                      <label className="form-label">City</label>
                      <input className="form-input" type="text" value={formData.city} onChange={(e) => setFormData({ ...formData, city: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">ZIP Code</label>
                      <input className="form-input" type="text" value={formData.postalCode} onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })} />
                    </div>
                  </div>
                </div>

                {/* Payment Method Selection */}
                <div style={{ marginBottom: "24px" }}>
                  <h3 style={{ fontSize: "16px", fontWeight: 600, color: "var(--brand-primary)", marginBottom: "12px" }}>Payment Method</h3>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                    <label style={{ padding: "12px 16px", border: formData.paymentMethod === "card" ? "2px solid var(--brand-primary)" : "1px solid var(--brand-gray-200)", borderRadius: "8px", cursor: "pointer", display: "flex", alignItems: "center", gap: "8px" }}>
                      <input type="radio" name="payment" value="card" checked={formData.paymentMethod === "card"} onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })} />
                      <span>💳 Credit Card</span>
                    </label>
                    <label style={{ padding: "12px 16px", border: formData.paymentMethod === "paypal" ? "2px solid var(--brand-primary)" : "1px solid var(--brand-gray-200)", borderRadius: "8px", cursor: "pointer", display: "flex", alignItems: "center", gap: "8px" }}>
                      <input type="radio" name="payment" value="paypal" checked={formData.paymentMethod === "paypal"} onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })} />
                      <span>🅿️ PayPal</span>
                    </label>
                  </div>
                </div>



                {/* Order Summary */}
                <div style={{ background: "var(--brand-gray-50)", padding: "16px", borderRadius: "8px", marginBottom: "24px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px", fontSize: "14px" }}>
                    <span>Subtotal:</span>
                    <span>${totalPrice.toFixed(2)}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "12px", fontSize: "14px", color: "var(--brand-gray-600)" }}>
                    <span>Tax (10%):</span>
                    <span>${tax.toFixed(2)}</span>
                  </div>
                  <div style={{ borderTop: "1px solid var(--brand-gray-200)", paddingTop: "12px", display: "flex", justifyContent: "space-between", fontSize: "16px", fontWeight: 700, color: "var(--brand-primary)" }}>
                    <span>Total:</span>
                    <span>${finalTotal.toFixed(2)}</span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                  <button className="btn btn-secondary" onClick={() => setShowCheckout(false)} disabled={loading} style={{ width: "100%", justifyContent: "center" }}>
                    Cancel
                  </button>
                  <button className="btn btn-cart" onClick={handleCheckout} disabled={loading} style={{ width: "100%", justifyContent: "center" }}>
                    {loading ? "Processing..." : `Next: Upload Files →`}
                  </button>
                </div>
              </>
            )}

            {/* File Upload Step */}
            {checkoutStep === "files" && (
              <>
                <div style={{ marginBottom: "24px" }}>
                  <p style={{ fontSize: "14px", color: "var(--brand-gray-600)", marginBottom: "16px" }}>
                    📎 Upload your project requirements, specifications, or reference files (Optional)
                  </p>
                  <FileUploadWidget 
                    orderId={orderId || ""} 
                    type="requirement"
                    onUploadSuccess={(file) => setRequirementFiles([...requirementFiles, file])}
                    disabled={!orderId}
                  />
                  <FileList files={requirementFiles} orderId={orderId || ""} type="requirement" canDelete={true} />
                </div>

                {/* Order Summary */}
                <div style={{ background: "var(--brand-gray-50)", padding: "16px", borderRadius: "8px", marginBottom: "24px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px", fontSize: "14px" }}>
                    <span>Subtotal:</span>
                    <span>${totalPrice.toFixed(2)}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "12px", fontSize: "14px", color: "var(--brand-gray-600)" }}>
                    <span>Tax (10%):</span>
                    <span>${tax.toFixed(2)}</span>
                  </div>
                  <div style={{ borderTop: "1px solid var(--brand-gray-200)", paddingTop: "12px", display: "flex", justifyContent: "space-between", fontSize: "16px", fontWeight: 700, color: "var(--brand-primary)" }}>
                    <span>Total:</span>
                    <span>${finalTotal.toFixed(2)}</span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                  <button className="btn btn-secondary" onClick={() => setCheckoutStep("info")} disabled={loading} style={{ width: "100%", justifyContent: "center" }}>
                    ← Back
                  </button>
                  <button className="btn btn-cart" onClick={handleProceedToPayment} disabled={loading} style={{ width: "100%", justifyContent: "center" }}>
                    {loading ? "Processing..." : `Continue to Payment →`}
                  </button>
                </div>
              </>
            )}

            {/* Payment Step */}
            {checkoutStep === "payment" && (
              <>
                <div style={{ marginBottom: "24px" }}>
                  <h3 style={{ fontSize: "16px", fontWeight: 600, color: "var(--brand-primary)", marginBottom: "12px" }}>Payment Method: {formData.paymentMethod === "card" ? "💳 Credit Card" : "🅿️ PayPal"}</h3>
                  
                  {formData.paymentMethod === "card" && (
                    <StripePaymentForm 
                      amount={finalTotal} 
                      onSuccess={handlePaymentSuccess}
                      onError={(error) => toast.error("Payment Error", error)}
                      loading={loading}
                    />
                  )}

                  {formData.paymentMethod === "paypal" && (
                    <div style={{ textAlign: "center", padding: "20px" }}>
                      <p style={{ fontSize: "14px", color: "var(--brand-gray-600)", marginBottom: "16px" }}>
                        You will be redirected to PayPal to complete your payment.
                      </p>
                      <button 
                        className="btn btn-cart" 
                        onClick={handlePayPalPayment}
                        disabled={loading}
                        style={{ width: "100%", justifyContent: "center" }}
                      >
                        {loading ? "Processing..." : `Complete PayPal Payment • $${finalTotal.toFixed(2)}`}
                      </button>
                    </div>
                  )}
                </div>

                {/* Order Summary */}
                <div style={{ background: "var(--brand-gray-50)", padding: "16px", borderRadius: "8px", marginBottom: "24px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px", fontSize: "14px" }}>
                    <span>Subtotal:</span>
                    <span>${totalPrice.toFixed(2)}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "12px", fontSize: "14px", color: "var(--brand-gray-600)" }}>
                    <span>Tax (10%):</span>
                    <span>${tax.toFixed(2)}</span>
                  </div>
                  <div style={{ borderTop: "1px solid var(--brand-gray-200)", paddingTop: "12px", display: "flex", justifyContent: "space-between", fontSize: "16px", fontWeight: 700, color: "var(--brand-primary)" }}>
                    <span>Total:</span>
                    <span>${finalTotal.toFixed(2)}</span>
                  </div>
                </div>

                {/* Back Button */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "12px" }}>
                  <button 
                    className="btn btn-secondary" 
                    onClick={() => setCheckoutStep("files")} 
                    disabled={loading} 
                    style={{ width: "100%", justifyContent: "center" }}
                  >
                    ← Back to Files
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

