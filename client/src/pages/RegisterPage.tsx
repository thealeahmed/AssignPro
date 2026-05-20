import { type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../state/AuthContext";
import { useToast } from "../components/Toast";

export const RegisterPage = () => {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const result = await register(String(fd.get("name")), String(fd.get("email")), String(fd.get("password")));
    if (!result.ok) {
      toast.error("Registration failed", result.message);
      return;
    }
    toast.success("Account created", "You are now signed in.");
    navigate("/");
  };

  if (user) return <Navigate to="/" />;

  return (
    <div className="auth-wrap">
      <aside className="auth-side" style={{ background: "var(--brand-accent)" }}>
        <div>
          <div style={{ fontSize: 22, marginBottom: 16 }}>✨</div>
          <h2>Start Stress-Free</h2>
          <p>Join students who trust us with assignments, projects, and deadline support.</p>
        </div>
        <div>
          <div className="feature">
            <span className="brand-dot" style={{ background: "#fff" }}></span>Free revisions
          </div>
          <div className="feature">
            <span className="brand-dot" style={{ background: "#fff" }}></span>Confidential service
          </div>
          <div className="feature">
            <span className="brand-dot" style={{ background: "#fff" }}></span>Verified experts
          </div>
        </div>
      </aside>

      <form onSubmit={submit} className="auth-form">
        <h3>Create Account</h3>
        <p>
          Already registered?{" "}
          <Link className="link" to="/login">
            Sign in
          </Link>
        </p>
        <div className="form-group">
          <label className="form-label">Full Name</label>
          <input className="form-input" name="name" required placeholder="Ali Khan" />
        </div>
        <div className="form-group">
          <label className="form-label">Email Address</label>
          <input className="form-input" name="email" required placeholder="you@email.com" />
        </div>
        <div className="form-group">
          <label className="form-label">Password</label>
          <input className="form-input" name="password" required type="password" placeholder="Create a password" />
          <div className="form-hint">Minimum 8 characters recommended.</div>
        </div>
        <button className="btn btn-accent" type="submit">
          Create Free Account →
        </button>
      </form>
    </div>
  );
};

