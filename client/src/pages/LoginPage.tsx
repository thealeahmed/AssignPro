import { type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../state/AuthContext";
import { useToast } from "../components/Toast";

export const LoginPage = () => {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const result = await login(String(fd.get("email")), String(fd.get("password")));
    if (!result.ok) {
      toast.error("Login failed", result.message);
      return;
    }
    toast.success("Welcome back", "Signed in successfully.");
    navigate("/");
  };

  if (user) return <Navigate to="/" />;

  return (
    <div className="auth-wrap">
      <aside className="auth-side">
        <div>
          <div style={{ fontSize: 22, marginBottom: 16 }}>📚</div>
          <h2>Welcome Back</h2>
          <p>Sign in to track your orders, manage wishlist, and continue checkout.</p>
        </div>
        <div>
          <div className="feature">
            <span className="brand-dot"></span>24/7 expert support
          </div>
          <div className="feature">
            <span className="brand-dot"></span>Secure payment
          </div>
          <div className="feature">
            <span className="brand-dot"></span>On-time delivery
          </div>
        </div>
      </aside>

      <form onSubmit={submit} className="auth-form">
        <h3>Sign In</h3>
        <p>
          Don&apos;t have an account?{" "}
          <Link className="link" to="/register">
            Register free
          </Link>
        </p>
        <div className="form-group">
          <label className="form-label">Email Address</label>
          <input className="form-input" name="email" required placeholder="you@email.com" />
        </div>
        <div className="form-group">
          <label className="form-label">Password</label>
          <input className="form-input" name="password" required type="password" placeholder="••••••••" />
        </div>
        <button className="btn btn-primary" type="submit">
          Sign In →
        </button>
      </form>
    </div>
  );
};

