import { useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../state/AuthContext";
import { FileUploadWidget } from "../components/FileUploadWidget";
import { FileList } from "../components/FileList";
import type { Order } from "../types/domain";

export const OrdersPage = () => {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);

  useEffect(() => {
    if (user) api.get("/orders/mine").then((r) => setOrders(r.data));
  }, [user]);

  if (!user) return <p>Please login to view orders.</p>;

  const getStatusColor = (status?: string) => {
    switch (status) {
      case "COMPLETED":
        return { bg: "#D4F4E8", color: "#1A6B45", badge: "badge-success" };
      case "CANCELLED":
        return { bg: "#FAD7D5", color: "#8B1A1A", badge: "badge-danger" };
      case "SHIPPED":
        return { bg: "#D6EBF7", color: "#0D5C8B", badge: "badge-info" };
      case "PROCESSING":
        return { bg: "#FEF0D9", color: "#9A5B00", badge: "badge-warning" };
      default:
        return { bg: "#FEF0D9", color: "#9A5B00", badge: "badge-warning" };
    }
  };

  const getPaymentColor = (status?: string) => {
    return status === "PAID"
      ? { bg: "#D4F4E8", color: "#1A6B45" }
      : { bg: "#FEF0D9", color: "#9A5B00" };
  };

  return (
    <section>
      <p className="page-title">Order Tracking</p>
      <p className="page-sub">Monitor status, payment, and timeline updates for each order.</p>

      {orders.length === 0 ? (
        <div style={{ textAlign: "center", padding: "60px 20px", color: "var(--brand-gray-600)" }}>
          <p style={{ fontSize: "18px", marginBottom: "8px" }}>No orders yet</p>
          <p style={{ fontSize: "14px" }}>Your orders will appear here once you make a purchase</p>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: "20px" }}>
          {orders.map((o) => {
            const statusColor = getStatusColor(o.status);
            const paymentColor = getPaymentColor(o.paymentStatus);

            return (
              <div key={o._id} className="card" style={{ display: "flex", flexDirection: "column", transition: "all 0.3s ease-out", cursor: "pointer" }} onMouseEnter={(e) => {
                e.currentTarget.style.transform = "translateY(-4px)";
                e.currentTarget.style.boxShadow = "var(--shadow-lg)";
              }} onMouseLeave={(e) => {
                e.currentTarget.style.transform = "translateY(0)";
                e.currentTarget.style.boxShadow = "var(--shadow-sm)";
              }}>
                {/* Order ID */}
                <div style={{ marginBottom: "12px", paddingBottom: "12px", borderBottom: "1px solid var(--brand-gray-200)" }}>
                  <div style={{ fontSize: "11px", color: "var(--brand-gray-400)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "4px", fontWeight: 600 }}>
                    Order ID
                  </div>
                  <div style={{ fontSize: "13px", fontFamily: "monospace", color: "var(--brand-gray-800)", fontWeight: 500, display: "flex", alignItems: "center", gap: "8px" }}>
                    {o._id?.slice(0, 12)}...
                    <button
                      onClick={() => setExpandedOrderId(expandedOrderId === o._id ? null : o._id)}
                      style={{
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        fontSize: "16px",
                        marginLeft: "auto"
                      }}
                    >
                      {expandedOrderId === o._id ? "▼" : "▶"}
                    </button>
                  </div>
                </div>

                {/* Status & Payment */}
                <div style={{ display: "flex", gap: "12px", marginBottom: "16px", flexWrap: "wrap" }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: "11px", color: "var(--brand-gray-400)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "6px", fontWeight: 600 }}>
                      Order Status
                    </div>
                    <span
                      className={statusColor.badge}
                      style={{
                        fontSize: "12px",
                        fontWeight: 500,
                        padding: "6px 12px",
                        borderRadius: "100px",
                        display: "inline-block",
                        background: statusColor.bg,
                        color: statusColor.color
                      }}
                    >
                      {o.status}
                    </span>
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: "11px", color: "var(--brand-gray-400)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "6px", fontWeight: 600 }}>
                      Payment
                    </div>
                    <span
                      style={{
                        fontSize: "12px",
                        fontWeight: 500,
                        padding: "6px 12px",
                        borderRadius: "100px",
                        display: "inline-block",
                        background: paymentColor.bg,
                        color: paymentColor.color
                      }}
                    >
                      {o.paymentStatus || "PENDING"}
                    </span>
                  </div>
                </div>

                {/* Total Amount */}
                <div style={{ marginBottom: "16px", paddingBottom: "16px", borderBottom: "1px solid var(--brand-gray-200)" }}>
                  <div style={{ fontSize: "13px", color: "var(--brand-gray-600)", marginBottom: "6px" }}>
                    Total Amount
                  </div>
                  <div style={{ fontSize: "24px", fontWeight: 700, color: "var(--brand-primary)" }}>
                    ${o.totalAmount.toFixed(2)}
                  </div>
                </div>

                {/* Timeline */}
                <div>
                  <div style={{ fontSize: "11px", color: "var(--brand-gray-400)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "8px", fontWeight: 600 }}>
                    Latest Updates
                  </div>
                  <div style={{ fontSize: "12px", color: "var(--brand-gray-600)", lineHeight: "1.6" }}>
                    {o.trackingHistory && o.trackingHistory.slice(-2).map((t, idx) => (
                      <div key={idx} style={{ marginBottom: idx === 0 ? "8px" : "0" }}>
                        <strong>{t.status}</strong> — {t.note || "No notes"}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Expanded Files Section */}
                {expandedOrderId === o._id && (
                  <div style={{ marginTop: "20px", paddingTop: "20px", borderTop: "2px solid var(--brand-gray-200)" }}>
                    {/* Requirement Files */}
                    {o.requirementFiles && o.requirementFiles.length > 0 && (
                      <div style={{ marginBottom: "20px" }}>
                        <FileList files={o.requirementFiles} orderId={o._id!} type="requirement" canDelete={true} />
                      </div>
                    )}

                    {/* Delivery Files */}
                    {o.deliveryFiles && o.deliveryFiles.length > 0 && (
                      <div style={{ marginBottom: "20px" }}>
                        <FileList files={o.deliveryFiles} orderId={o._id!} type="delivery" canDelete={user?.role === "ADMIN"} />
                      </div>
                    )}

                    {/* Upload Delivery Option (for admin only or when order is not completed) */}
                    {(user?.role === "ADMIN" || user?.role === "SELLER") && o.status !== "COMPLETED" && (
                      <FileUploadWidget 
                        orderId={o._id!} 
                        type="delivery"
                        onUploadSuccess={() => {
                          // Refresh orders after upload
                          api.get("/orders/mine").then((r) => setOrders(r.data));
                        }}
                      />
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

