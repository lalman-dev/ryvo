import Link from "next/link";
import { ArrowRight, MapPin, Shield, Zap, Star } from "lucide-react";
import { getT } from "@/i18n/server";

export default async function HomePage() {
  const { t } = await getT();
  const home = t.home;

  const icons = [
    <Zap key="zap" size={20} />,
    <Shield key="shield" size={20} />,
    <MapPin key="map" size={20} />,
  ];

  return (
    <main
      style={{
        backgroundColor: "var(--bg-primary)",
        color: "var(--text-primary)",
        minHeight: "100vh",
      }}
    >
      <section
        style={{
          position: "relative",
          paddingTop: "96px",
          paddingBottom: "96px",
          paddingLeft: "24px",
          paddingRight: "24px",
          overflow: "hidden",
        }}
      >
        <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          <div
            style={{
              position: "absolute",
              top: "80px",
              left: "50%",
              transform: "translateX(-50%)",
              width: "600px",
              height: "400px",
              backgroundColor: "var(--accent)",
              opacity: 0.06,
              borderRadius: "9999px",
              filter: "blur(120px)",
            }}
          />
        </div>

        <div
          style={{
            maxWidth: "960px",
            margin: "0 auto",
            textAlign: "center",
            position: "relative",
          }}
        >
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              backgroundColor: "var(--accent-subtle)",
              border: "1px solid var(--accent-border)",
              color: "var(--accent)",
              fontSize: "11px",
              fontWeight: 600,
              padding: "6px 16px",
              borderRadius: "9999px",
              marginBottom: "32px",
              letterSpacing: "0.06em",
              textTransform: "uppercase",
            }}
          >
            <Star size={11} fill="currentColor" />
            {home.badge}
          </div>

          <h1
            style={{
              fontSize: "clamp(40px, 7vw, 80px)",
              fontWeight: 800,
              letterSpacing: "-0.03em",
              lineHeight: 1.08,
              marginBottom: "24px",
              color: "var(--text-primary)",
            }}
          >
            {home.heroTitle}
            <br />
            <span style={{ color: "var(--accent)" }}>{home.heroHighlight}</span>
          </h1>

          <p
            style={{
              fontSize: "18px",
              color: "var(--text-secondary)",
              maxWidth: "480px",
              margin: "0 auto 40px",
              lineHeight: 1.7,
            }}
          >
            {home.heroDescription}
          </p>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "12px",
              flexWrap: "wrap",
            }}
          >
            <Link
              href="/vehicles"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                backgroundColor: "var(--accent)",
                color: "white",
                padding: "14px 28px",
                borderRadius: "12px",
                fontWeight: 600,
                fontSize: "14px",
                textDecoration: "none",
                transition: "background-color 0.2s",
              }}
            >
              {home.browseFleet}
              <ArrowRight size={16} className="rtl-flip" />
            </Link>

            <Link
              href="/login"
              style={{
                display: "inline-flex",
                alignItems: "center",
                padding: "14px 28px",
                borderRadius: "12px",
                fontWeight: 600,
                fontSize: "14px",
                textDecoration: "none",
                border: "1px solid var(--border-primary)",
                backgroundColor: "var(--bg-secondary)",
                color: "var(--text-secondary)",
                transition: "all 0.2s",
              }}
            >
              {home.signIn}
            </Link>
          </div>
        </div>
      </section>

      <section
        style={{
          borderTop: "1px solid var(--border-primary)",
          borderBottom: "1px solid var(--border-primary)",
          padding: "48px 24px",
        }}
      >
        <div
          style={{
            maxWidth: "768px",
            margin: "0 auto",
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: "32px",
            textAlign: "center",
          }}
        >
          {home.stats.map((stat) => (
            <div key={stat.label}>
              <div
                style={{
                  fontSize: "32px",
                  fontWeight: 800,
                  color: "var(--text-primary)",
                  marginBottom: "4px",
                }}
              >
                {stat.value}
              </div>
              <div style={{ fontSize: "13px", color: "var(--text-muted)" }}>
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section style={{ padding: "96px 24px" }}>
        <div style={{ maxWidth: "960px", margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: "56px" }}>
            <h2
              style={{
                fontSize: "32px",
                fontWeight: 700,
                color: "var(--text-primary)",
                marginBottom: "12px",
              }}
            >
              {home.featuresTitle}
            </h2>
            <p
              style={{
                color: "var(--text-secondary)",
                maxWidth: "380px",
                margin: "0 auto",
              }}
            >
              {home.featuresDescription}
            </p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
              gap: "20px",
            }}
          >
            {home.features.map((feature, index) => (
              <div
                key={feature.title}
                style={{
                  backgroundColor: "var(--bg-secondary)",
                  border: "1px solid var(--border-primary)",
                  borderRadius: "16px",
                  padding: "24px",
                  transition: "border-color 0.2s",
                }}
              >
                <div
                  style={{
                    width: "40px",
                    height: "40px",
                    backgroundColor: "var(--accent-subtle)",
                    border: "1px solid var(--accent-border)",
                    borderRadius: "12px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: "16px",
                    color: "var(--accent)",
                  }}
                >
                  {icons[index]}
                </div>

                <h3
                  style={{
                    fontWeight: 600,
                    color: "var(--text-primary)",
                    marginBottom: "8px",
                  }}
                >
                  {feature.title}
                </h3>

                <p
                  style={{
                    fontSize: "14px",
                    color: "var(--text-secondary)",
                    lineHeight: 1.6,
                  }}
                >
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section style={{ padding: "0 24px 96px" }}>
        <div style={{ maxWidth: "640px", margin: "0 auto" }}>
          <div
            style={{
              position: "relative",
              backgroundColor: "var(--bg-secondary)",
              border: "1px solid var(--border-primary)",
              borderRadius: "24px",
              padding: "64px 48px",
              textAlign: "center",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                position: "absolute",
                bottom: 0,
                left: "50%",
                transform: "translateX(-50%)",
                width: "320px",
                height: "160px",
                backgroundColor: "var(--accent)",
                opacity: 0.05,
                borderRadius: "9999px",
                filter: "blur(60px)",
                pointerEvents: "none",
              }}
            />

            <h2
              style={{
                fontSize: "32px",
                fontWeight: 700,
                color: "var(--text-primary)",
                marginBottom: "12px",
                position: "relative",
              }}
            >
              {home.ctaTitle}
            </h2>

            <p
              style={{
                color: "var(--text-secondary)",
                marginBottom: "32px",
                position: "relative",
              }}
            >
              {home.ctaDescription}
            </p>

            <Link
              href="/vehicles"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                backgroundColor: "var(--accent)",
                color: "white",
                padding: "14px 32px",
                borderRadius: "12px",
                fontWeight: 600,
                fontSize: "14px",
                textDecoration: "none",
                position: "relative",
              }}
            >
              {home.browseFleet}
              <ArrowRight size={16} className="rtl-flip" />
            </Link>
          </div>
        </div>
      </section>

      <footer
        style={{
          borderTop: "1px solid var(--border-primary)",
          padding: "32px 24px",
        }}
      >
        <div
          style={{
            maxWidth: "1280px",
            margin: "0 auto",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "12px",
          }}
        >
          <span
            style={{
              fontWeight: 700,
              color: "var(--text-primary)",
              direction: "ltr",
              unicodeBidi: "isolate",
            }}
          >
            ryvo<span style={{ color: "var(--accent)" }}>.</span>
          </span>

          <span style={{ fontSize: "13px", color: "var(--text-muted)" }}>
            {home.footer}
          </span>
        </div>
      </footer>
    </main>
  );
}
