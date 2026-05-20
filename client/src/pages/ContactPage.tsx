import { useState } from "react";

type FormState = { name: string; email: string; subject: string; message: string };
type Status = "idle" | "sending" | "success" | "error";

export const ContactPage = () => {
  const [form, setForm] = useState<FormState>({ name: "", email: "", subject: "", message: "" });
  const [status, setStatus] = useState<Status>("idle");

  const handle = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.message) return;
    setStatus("sending");
    // Simulate submission (replace with real API call)
    await new Promise((r) => setTimeout(r, 1500));
    setStatus("success");
    setForm({ name: "", email: "", subject: "", message: "" });
  };

  const contacts = [
    { icon: "📧", label: "Email", value: "support@assignpro.com", href: "mailto:support@assignpro.com" },
    { icon: "💬", label: "Live Chat", value: "Use the AI chatbot", href: "#" },
    { icon: "📍", label: "Location", value: "Remote — Worldwide", href: "#" },
    { icon: "🕐", label: "Hours", value: "24 / 7 — Always open", href: "#" },
  ];

  return (
    <div className="contact-page">
      {/* Header */}
      <div style={{ textAlign: "center", marginBottom: "36px" }}>
        <div className="about-hero-badge">Get In Touch</div>
        <h1 className="page-title" style={{ textAlign: "center", fontSize: "clamp(26px, 4vw, 42px)", margin: "14px 0 10px" }}>
          We'd Love to Hear From You
        </h1>
        <p style={{ color: "var(--brand-gray-600)", fontSize: "15px", maxWidth: "520px", margin: "0 auto", lineHeight: 1.7 }}>
          Questions, feedback, or a custom order? Our team responds within a few hours.
        </p>
      </div>

      <div className="contact-grid">
        {/* Info Cards */}
        <div className="contact-info-col">
          <h3 style={{ fontWeight: 700, fontSize: "18px", marginBottom: "20px", color: "var(--brand-primary)" }}>Contact Info</h3>
          {contacts.map((c) => (
            <a key={c.label} href={c.href} className="contact-info-card">
              <div className="contact-info-icon">{c.icon}</div>
              <div>
                <div className="contact-info-label">{c.label}</div>
                <div className="contact-info-val">{c.value}</div>
              </div>
            </a>
          ))}

          <div className="contact-faq-box">
            <h4>🤔 Common Questions</h4>
            <ul>
              <li><a href="#">How do I place an order?</a></li>
              <li><a href="#">What is your return policy?</a></li>
              <li><a href="#">How does payment work?</a></li>
              <li><a href="#">How fast is delivery?</a></li>
            </ul>
          </div>
        </div>

        {/* Form */}
        <div className="contact-form-col">
          <h3 style={{ fontWeight: 700, fontSize: "18px", marginBottom: "20px", color: "var(--brand-primary)" }}>Send a Message</h3>
          {status === "success" ? (
            <div className="contact-success">
              <div style={{ fontSize: "48px", marginBottom: "12px" }}>✅</div>
              <h3>Message Sent!</h3>
              <p>Thanks for reaching out. We'll get back to you shortly.</p>
              <button className="btn btn-primary" style={{ marginTop: "20px" }} onClick={() => setStatus("idle")}>
                Send Another
              </button>
            </div>
          ) : (
            <form className="contact-form" onSubmit={submit}>
              <div className="two-col" style={{ gap: "14px" }}>
                <div className="form-group">
                  <label className="form-label">Full Name *</label>
                  <input className="form-input" name="name" value={form.name} onChange={handle} placeholder="John Doe" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Email Address *</label>
                  <input className="form-input" name="email" type="email" value={form.email} onChange={handle} placeholder="you@example.com" required />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Subject</label>
                <select className="form-input" name="subject" value={form.subject} onChange={handle}>
                  <option value="">Select a topic...</option>
                  <option>General Inquiry</option>
                  <option>Order Support</option>
                  <option>Billing & Payments</option>
                  <option>Custom Request</option>
                  <option>Feedback</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Message *</label>
                <textarea
                  className="form-input"
                  name="message"
                  value={form.message}
                  onChange={handle}
                  placeholder="Tell us how we can help you..."
                  rows={6}
                  required
                  style={{ resize: "vertical" }}
                />
              </div>
              <button className="btn btn-primary" style={{ width: "100%", justifyContent: "center", padding: "14px" }} disabled={status === "sending"}>
                {status === "sending" ? "⏳ Sending..." : "Send Message →"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
