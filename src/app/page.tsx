import Link from "next/link";
import { ArrowRight, MapPin, Shield, Zap, Star, ArrowUpRight } from "lucide-react";
import { getT } from "@/i18n/server";

export default async function HomePage() {
  const { t } = await getT();
  const home = t.home;
  const icons = [
    <Zap key="zap" size={19} strokeWidth={1.5} />,
    <Shield key="shield" size={19} strokeWidth={1.5} />,
    <MapPin key="map" size={19} strokeWidth={1.5} />,
  ];

  return (
    <main className="ryvo-home">
      <section className="hero-shell">
        <div className="hero-content">
          <div className="hero-eyebrow"><Star size={12} fill="currentColor" />{home.badge}</div>
          <h1 className="hero-title font-display">
            {home.heroTitle}<br />
            <span>{home.heroHighlight}</span>
          </h1>
          <p className="hero-copy">{home.heroDescription}</p>
          <div className="hero-actions">
            <Link href="/vehicles" className="btn-primary">
              {home.browseFleet}<ArrowRight size={16} className="rtl-flip" />
            </Link>
            <Link href="/login" className="hero-secondary">{home.signIn}</Link>
          </div>
        </div>
      </section>

      <section className="home-stats" aria-label="Ryvo at a glance">
        {home.stats.map((stat) => (
          <div className="home-stat" key={stat.label}>
            <strong>{stat.value}</strong>
            <span>{stat.label}</span>
          </div>
        ))}
      </section>

      <section className="home-section">
        <div className="section-kicker">{home.badge}</div>
        <h2 className="section-heading">{home.featuresTitle}</h2>
        <p className="section-description">{home.featuresDescription}</p>
        <div className="feature-grid">
          {home.features.map((feature, index) => (
            <article className="feature-card" key={feature.title}>
              <div className="feature-icon">{icons[index]}</div>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="home-section" style={{ paddingTop: 0 }}>
        <div className="home-cta">
          <div className="section-kicker">{home.badge}</div>
          <h2>{home.ctaTitle}</h2>
          <p>{home.ctaDescription}</p>
          <Link href="/vehicles" className="btn-primary">
            {home.browseFleet}<ArrowUpRight size={16} className="rtl-flip" />
          </Link>
        </div>
      </section>

      <footer className="home-footer">
        <div style={{ maxWidth: 1360, margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 14 }}>
          <span className="font-display" style={{ fontSize: 30, direction: "ltr", unicodeBidi: "isolate" }}>ryvo<span style={{ color: "var(--accent)" }}>.</span></span>
          <span style={{ fontSize: 12, color: "var(--text-muted)" }}>{home.footer}</span>
        </div>
      </footer>
    </main>
  );
}
