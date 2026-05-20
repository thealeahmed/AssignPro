import { useEffect, useState } from "react";
import { api } from "../../api";
import { useAuth } from "../../state/AuthContext";
import { useToast } from "../../components/Toast";
import type { AppUser } from "../../types/domain";

export const AdminUsersPage = () => {
  const { user } = useAuth();
  const toast = useToast();
  const [users, setUsers] = useState<AppUser[]>([]);

  const load = () => api.get("/users").then((r) => setUsers(r.data));

  useEffect(() => {
    if (user?.role === "ADMIN") load();
  }, [user]);

  if (user?.role !== "ADMIN") return <p>Admin access required.</p>;

  return (
    <section>
      <p className="page-title">User Management</p>
      <p className="page-sub">Manage roles, account status, and access controls.</p>

      <div className="four-col">
        <div className="stat-card">
          <div className="stat-label">Total Users</div>
          <div className="stat-val">{users.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Admins</div>
          <div className="stat-val">{users.filter((u) => u.role === "ADMIN").length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Disabled</div>
          <div className="stat-val">{users.filter((u) => !u.isActive).length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active</div>
          <div className="stat-val">{users.filter((u) => u.isActive).length}</div>
        </div>
      </div>

      <div style={{ marginTop: "40px", paddingTop: "32px", borderTop: "2px solid var(--brand-gray-200)" }}>
        <h3 style={{ fontSize: "18px", fontWeight: 600, color: "var(--brand-gray-900)", marginBottom: "24px" }}>All Users</h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: "20px" }}>
        {users.map((u) => {
          const roleColor = u.role === "ADMIN"
            ? { bg: "#D4F4E8", color: "#1A6B45" }
            : { bg: "#D6EBF7", color: "#0D5C8B" };

          const statusColor = u.isActive
            ? { bg: "#D4F4E8", color: "#1A6B45" }
            : { bg: "#FAD7D5", color: "#8B1A1A" };

          return (
            <div key={u._id} className="card" style={{ transition: "all 0.3s ease-out", display: "flex", flexDirection: "column" }} onMouseEnter={(e) => {
              e.currentTarget.style.transform = "translateY(-4px)";
              e.currentTarget.style.boxShadow = "var(--shadow-lg)";
            }} onMouseLeave={(e) => {
              e.currentTarget.style.transform = "translateY(0)";
              e.currentTarget.style.boxShadow = "var(--shadow-sm)";
            }}>
              {/* User Header */}
              <div style={{ marginBottom: "12px", paddingBottom: "12px", borderBottom: "1px solid var(--brand-gray-200)" }}>
                <div style={{ fontSize: "15px", fontWeight: 700, color: "var(--brand-gray-900)", marginBottom: "4px" }}>
                  {u.name}
                </div>
                <div style={{ fontSize: "12px", color: "var(--brand-gray-500)" }}>
                  {u.email}
                </div>
              </div>

              {/* Role & Status Grid */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "16px" }}>
                <div>
                  <div style={{ fontSize: "11px", color: "var(--brand-gray-400)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "6px", fontWeight: 600 }}>
                    Role
                  </div>
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: 500,
                      padding: "6px 12px",
                      borderRadius: "100px",
                      display: "inline-block",
                      background: roleColor.bg,
                      color: roleColor.color
                    }}
                  >
                    {u.role}
                  </span>
                </div>
                <div>
                  <div style={{ fontSize: "11px", color: "var(--brand-gray-400)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "6px", fontWeight: 600 }}>
                    Status
                  </div>
                  <span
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
                    {u.isActive ? "Active" : "Disabled"}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "auto" }}>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={async () => {
                    await api.patch(`/users/${u._id}/role`, {
                      role: u.role === "ADMIN" ? "USER" : "ADMIN"
                    });
                    toast.success("Role updated", `${u.email} is now ${u.role === "ADMIN" ? "USER" : "ADMIN"}.`);
                    load();
                  }}
                  style={{ flex: 1 }}
                >
                  {u.role === "ADMIN" ? "→ USER" : "→ ADMIN"}
                </button>
                <button
                  className={`btn ${u.isActive ? "btn-danger" : "btn-primary"} btn-sm`}
                  onClick={async () => {
                    await api.patch(`/users/${u._id}/status`, { isActive: !u.isActive });
                    toast.warning("User status changed", u.isActive ? "User disabled" : "User enabled");
                    load();
                  }}
                  style={{ flex: 1 }}
                >
                  {u.isActive ? "Disable" : "Enable"}
                </button>
              </div>
            </div>
          );
        })}
        </div>
      </div>
    </section>
  );
};

