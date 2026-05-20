export const AboutPage = () => {
  const team = [
    { name: "Ali Ahmad", role: "Co-Founder & CEO", emoji: "👨‍💼", bio: "Expert academic consultant with 8+ years helping students excel." },
    { name: "Ayesh Ahmad", role: "Head of Operations", emoji: "👩‍💼", bio: "Streamlines delivery pipelines and ensures every order is on time." },
    { name: "Rajab Kamran Fraz", role: "Lead Developer", emoji: "👨‍💻", bio: "Builds the tech backbone powering AssignPro's seamless experience." },
    { name: "Abubakar Amin", role: "Quality Assurance Lead", emoji: "👨‍🔬", bio: "Reviews every service output before it reaches our clients." },
  ];

  const stats = [
    { value: "12,400+", label: "Orders Completed", icon: "📦" },
    { value: "98%", label: "Client Satisfaction", icon: "⭐" },
    { value: "50+", label: "Expert Writers", icon: "✍️" },
    { value: "24/7", label: "Support Available", icon: "🕐" },
  ];

  const values = [
    { icon: "🎯", title: "Excellence", desc: "We pursue the highest quality in every assignment, every time." },
    { icon: "🔒", title: "Integrity", desc: "100% original work with strict confidentiality and data privacy." },
    { icon: "⚡", title: "Speed", desc: "Fast turnaround without compromising on depth or accuracy." },
    { icon: "🤝", title: "Partnership", desc: "We treat every client as a long-term partner, not just a transaction." },
    { icon: "💡", title: "Innovation", desc: "Continuously improving our tools, tech, and service offerings." },
    { icon: "🌍", title: "Accessibility", desc: "Affordable premium help for students and professionals worldwide." },
  ];

  return (
    <div className="about-page">
      {/* Hero */}
      <section className="about-hero">
        <div className="about-hero-badge">Our Story</div>
        <h1 className="page-title" style={{ textAlign: "center", fontSize: "clamp(28px, 5vw, 48px)", margin: "16px 0 12px" }}>
          Built for Learners,<br />Driven by Excellence
        </h1>
        <p style={{ textAlign: "center", color: "var(--brand-gray-600)", fontSize: "16px", maxWidth: "600px", margin: "0 auto 32px", lineHeight: 1.7 }}>
          AssignPro was founded with a single mission — to make academic and professional help accessible, affordable, and world-class.
        </p>
        <div className="about-stats-row">
          {stats.map((s) => (
            <div className="about-stat-card" key={s.label}>
              <span className="about-stat-icon">{s.icon}</span>
              <div className="about-stat-val">{s.value}</div>
              <div className="about-stat-label">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Mission */}
      <section className="about-mission">
        <div className="about-mission-text">
          <h2 className="about-section-title">Why AssignPro?</h2>
          <p>
            Every student and professional deserves access to expert help — not just those at elite institutions. We bridge the gap by connecting you with top-tier academics and industry professionals who deliver precise, original, and timely work.
          </p>
          <p style={{ marginTop: "14px" }}>
            Whether you need a full assignment, a last-minute essay, or expert coding help — our platform handles it all with a personal touch.
          </p>
        </div>
        <div className="about-mission-visual">
          <div className="about-mission-card">
            <span>🎓</span>
            <h4>Academic Services</h4>
            <p>Essays, research papers, dissertations & more across all disciplines.</p>
          </div>
          <div className="about-mission-card">
            <span>💻</span>
            <h4>Tech & Coding</h4>
            <p>Programming assignments, projects, and debugging — done right.</p>
          </div>
          <div className="about-mission-card">
            <span>📊</span>
            <h4>Business & Data</h4>
            <p>Case studies, reports, analysis, and professional presentations.</p>
          </div>
        </div>
      </section>

      {/* Values */}
      <section>
        <h2 className="about-section-title" style={{ textAlign: "center", marginBottom: "24px" }}>Our Core Values</h2>
        <div className="about-values-grid">
          {values.map((v) => (
            <div className="about-value-card" key={v.title}>
              <div className="about-value-icon">{v.icon}</div>
              <h4>{v.title}</h4>
              <p>{v.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Team */}
      <section style={{ marginTop: "48px" }}>
        <h2 className="about-section-title" style={{ textAlign: "center", marginBottom: "24px" }}>Meet the Team</h2>
        <div className="about-team-grid">
          {team.map((m) => (
            <div className="about-team-card" key={m.name}>
              <div className="about-team-avatar">{m.emoji}</div>
              <h4>{m.name}</h4>
              <span className="about-team-role">{m.role}</span>
              <p>{m.bio}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="about-cta">
        <h2>Ready to Get Started?</h2>
        <p>Join thousands of students and professionals who trust AssignPro.</p>
        <div style={{ display: "flex", gap: "12px", justifyContent: "center", flexWrap: "wrap" }}>
          <a href="/register" className="btn btn-accent btn-lg btn-pill">Order Now →</a>
          <a href="/contact" className="btn btn-outline btn-lg btn-pill" style={{ color: "#fff", border: "2px solid rgba(255,255,255,0.4)" }}>Contact Us</a>
        </div>
      </section>
    </div>
  );
};
