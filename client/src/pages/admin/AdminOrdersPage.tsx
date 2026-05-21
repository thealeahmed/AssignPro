import { useEffect, useState } from "react";
import { api } from "../../api";
import { useAuth } from "../../state/AuthContext";
import { useToast } from "../../components/Toast";
import type { Order } from "../../types/domain";
import axios from "axios";

export const AdminOrdersPage = () => {
  const { user } = useAuth();
  const toast = useToast();
  const [orders, setOrders] = useState<Order[]>([]);

  const load = async () => {
    try {
      const r = await api.get("/orders");
      setOrders(r.data);
    } catch (error) {
      if (axios.isAxiosError(error)) {
        toast.error("Could not load orders", String(error.response?.data?.message || "Unauthorized"));
      } else {
        toast.error("Could not load orders", "Unexpected error");
      }
    }
  };

  useEffect(() => {
    if (user?.role === "ADMIN") load();
  }, [user]);

  if (user?.role !== "ADMIN") return <p>Admin access required.</p>;

  const setStatus = async (id: string, status: string) => {
    try {
      await api.patch(`/orders/${id}/status`, { status, note: "Updated by admin dashboard" });
      toast.success("Order updated", `Status set to ${status}.`);
      load();
    } catch (error) {
      if (axios.isAxiosError(error)) {
        toast.error("Update failed", String(error.response?.data?.message || "Network/CORS issue"));
      } else {
        toast.error("Update failed", "Unexpected error");
      }
    }
  };

  return (
    <section>
      <p className="page-title">Order Management</p>
      <p className="page-sub">Update statuses and monitor payment flow across all orders.</p>

      <div className="four-col" style={{ marginBottom: "40px" }}>
        <div className="stat-card">
          <div className="stat-label">Total Orders</div>
          <div className="stat-val">{orders.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Processing</div>
          <div className="stat-val">{orders.filter((o) => o.status === "PROCESSING").length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completed</div>
          <div className="stat-val">{orders.filter((o) => o.status === "COMPLETED").length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Pending</div>
          <div className="stat-val">{orders.filter((o) => o.status === "PENDING").length}</div>
        </div>
      </div>

      <div style={{ marginBottom: "20px", display: "flex", alignItems: "center", gap: "10px" }}>
        <h3 style={{ fontSize: "16px", fontWeight: 700, color: "var(--brand-primary)", margin: 0 }}>Recent Orders</h3>
        <div style={{ flex: 1, height: "1px", background: "var(--brand-gray-200)" }}></div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: "24px" }}>
        {orders.map((o) => {
          const getStatusColor = (status?: string) => {
            switch (status) {
              case "COMPLETED":
                return { bg: "#D4F4E8", color: "#1A6B45" };
              case "CANCELLED":
                return { bg: "#FAD7D5", color: "#8B1A1A" };
              case "SHIPPED":
                return { bg: "#D6EBF7", color: "#0D5C8B" };
              case "PROCESSING":
                return { bg: "#FEF0D9", color: "#9A5B00" };
              default:
                return { bg: "#FEF0D9", color: "#9A5B00" };
            }
          };

          const paymentColor = o.paymentStatus === "PAID"
            ? { bg: "#D4F4E8", color: "#1A6B45" }
            : { bg: "#FEF0D9", color: "#9A5B00" };

          const statusColor = getStatusColor(o.status);

          return (
            <div 
              key={o._id} 
              className="card" 
              style={{ 
                padding: "0", 
                overflow: "hidden", 
                transition: "all 0.3s ease",
                borderTop: `4px solid ${statusColor.color}`
              }} 
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = "translateY(-6px)";
                e.currentTarget.style.boxShadow = "0 20px 40px rgba(30,27,75,0.15)";
              }} 
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = "translateY(0)";
                e.currentTarget.style.boxShadow = "var(--shadow-sm)";
              }}
            >
              {/* Order ID Header Area */}
              <div style={{ padding: "20px 24px", background: "linear-gradient(to bottom, var(--brand-gray-50), #fff)", borderBottom: "1px solid var(--brand-gray-100)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "6px" }}>
                  <div style={{ fontSize: "11px", color: "var(--brand-gray-400)", textTransform: "uppercase", letterSpacing: "0.08em", fontWeight: 700 }}>
                    Order ID
                  </div>
                  <div style={{ fontSize: "10px", color: "var(--brand-gray-400)", fontWeight: 500 }}>
                    {o.createdAt ? new Date(o.createdAt).toLocaleDateString() : "N/A"}
                  </div>
                </div>
                <div style={{ fontSize: "14px", fontFamily: "'JetBrains Mono', monospace", color: "var(--brand-primary)", fontWeight: 600 }}>
                  #{o._id?.slice(-8).toUpperCase()}
                </div>
              </div>

              {/* Status & Payment Body */}
              <div style={{ padding: "18px 24px" }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", marginBottom: "20px" }}>
                  <div>
                    <div style={{ fontSize: "11px", color: "var(--brand-gray-400)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "8px", fontWeight: 600 }}>
                      Status
                    </div>
                    <span
                      style={{
                        fontSize: "12px",
                        fontWeight: 700,
                        padding: "6px 14px",
                        borderRadius: "6px",
                        display: "inline-flex",
                        alignItems: "center",
                        background: statusColor.bg,
                        color: statusColor.color,
                        boxShadow: `0 2px 8px ${statusColor.bg}`
                      }}
                    >
                      <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: statusColor.color, marginRight: "8px" }}></span>
                      {o.status}
                    </span>
                  </div>
                  <div>
                    <div style={{ fontSize: "11px", color: "var(--brand-gray-400)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "8px", fontWeight: 600 }}>
                      Payment
                    </div>
                    <span
                      style={{
                        fontSize: "12px",
                        fontWeight: 700,
                        padding: "6px 14px",
                        borderRadius: "6px",
                        display: "inline-flex",
                        alignItems: "center",
                        background: paymentColor.bg,
                        color: paymentColor.color,
                        boxShadow: `0 2px 8px ${paymentColor.bg}`
                      }}
                    >
                      <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: paymentColor.color, marginRight: "8px" }}></span>
                      {o.paymentStatus || "PENDING"}
                    </span>
                  </div>
                </div>

                {/* Amount Section */}
                <div style={{ padding: "16px 0", borderTop: "1px dashed var(--brand-gray-200)", marginBottom: "20px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ fontSize: "13px", color: "var(--brand-gray-600)", fontWeight: 500 }}>
                      Grand Total
                    </div>
                    <div style={{ fontSize: "24px", fontWeight: 800, color: "var(--brand-primary)", letterSpacing: "-0.5px" }}>
                      ${o.totalAmount.toFixed(2)}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div style={{ display: "flex", gap: "10px" }}>
                  <button 
                    className="btn btn-sm" 
                    onClick={() => setStatus(o._id, "PROCESSING")} 
                    style={{ 
                      flex: 1, 
                      padding: "10px", 
                      fontSize: "11px", 
                      background: "rgba(245, 158, 11, 0.08)",
                      color: "#b45309",
                      border: "1.5px solid rgba(245, 158, 11, 0.2)",
                      borderRadius: "8px",
                      fontWeight: 700,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px"
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(245, 158, 11, 0.15)"; e.currentTarget.style.borderColor = "#f59e0b"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(245, 158, 11, 0.08)"; e.currentTarget.style.borderColor = "rgba(245, 158, 11, 0.2)"; }}
                  >
                    <span>⚙️</span> Process
                  </button>
                  <button 
                    className="btn btn-sm" 
                    onClick={() => setStatus(o._id, "SHIPPED")} 
                    style={{ 
                      flex: 1, 
                      padding: "10px", 
                      fontSize: "11px", 
                      background: "rgba(6, 182, 212, 0.08)",
                      color: "#0e7490",
                      border: "1.5px solid rgba(6, 182, 212, 0.2)",
                      borderRadius: "8px",
                      fontWeight: 700,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px"
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(6, 182, 212, 0.15)"; e.currentTarget.style.borderColor = "#06b6d4"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(6, 182, 212, 0.08)"; e.currentTarget.style.borderColor = "rgba(6, 182, 212, 0.2)"; }}
                  >
                    <span>🚚</span> Ship
                  </button>
                  <button 
                    className="btn btn-sm" 
                    onClick={() => setStatus(o._id, "COMPLETED")} 
                    style={{ 
                      flex: 1.2, 
                      padding: "10px", 
                      fontSize: "11px", 
                      background: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
                      color: "#fff",
                      border: "none",
                      borderRadius: "8px",
                      fontWeight: 700,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                      boxShadow: "0 4px 12px rgba(16, 185, 129, 0.3)"
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.transform = "scale(1.03)"; e.currentTarget.style.boxShadow = "0 6px 18px rgba(16, 185, 129, 0.4)"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.transform = "scale(1)"; e.currentTarget.style.boxShadow = "0 4px 12px rgba(16, 185, 129, 0.3)"; }}
                  >
                    <span>✅</span> Done
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

