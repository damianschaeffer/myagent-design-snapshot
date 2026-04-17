import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import testimonialSarah from "@/assets/testimonial-sarah.jpg";
import testimonialMarcus from "@/assets/testimonial-marcus.jpg";
import testimonialEmily from "@/assets/testimonial-emily.jpg";
import testimonialJessica from "@/assets/testimonial-jessica.jpg";

/**
 * V4 Superhuman-premium — MyAgent landing variant
 *
 * Luxury-envelope aesthetic: dramatic dark-purple gradient hero (#1b1938
 * Mysteria) with warm-cream CTA (#e9e5dd), then curtain-lift into a
 * predominantly white body with Charcoal Ink (#292827) text. Tight display
 * line-height (0.96) for architectural compression. Two-radius system: 8px
 * buttons, 16px cards. Lavender glow (#cbb7fb) as sole accent color.
 *
 * Citations: saas-cache/superhuman.md
 * Brand note: Superhuman's Warm Cream CTA is the signature "luxury" move —
 * kept intact in hero. Final section CTA uses MyAgent blue (#2563EB) for
 * brand continuity across variants.
 *
 * Shared with V1.1/V2/V3: real testimonials, industry chips, $99/mo anchor,
 * demo iframes, Header/Footer, framer-motion scroll reveals.
 */

// superhuman.md:56 — Super Sans VF with system fallbacks (variable font, non-standard weight stops)
const SUPERHUMAN_FONT_STACK: React.CSSProperties = {
  fontFamily:
    '"Super Sans VF", "Inter Variable", system-ui, -apple-system, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, "Helvetica Neue", sans-serif',
};

function useReveal(threshold = 0.15) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setShown(true);
      },
      { threshold }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return { ref, shown };
}

const Reveal = ({
  children,
  delay = 0,
}: {
  children: React.ReactNode;
  delay?: number;
}) => {
  const { ref, shown } = useReveal();
  return (
    <div ref={ref}>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={shown ? { opacity: 1, y: 0 } : {}}
        transition={{
          duration: 0.5,
          delay,
          ease: [0.21, 0.47, 0.32, 0.98],
        }}
      >
        {children}
      </motion.div>
    </div>
  );
};

const openTrialModal = () => {
  window.dispatchEvent(new CustomEvent("open-trial-signup"));
};

// superhuman.md:92 — Warm Cream (hero signature) vs MyAgent blue (final section)
const CreamCTA = ({ label }: { label: string }) => (
  <button
    onClick={openTrialModal}
    style={{
      background: "#e9e5dd",
      color: "#292827",
      padding: "14px 28px",
      borderRadius: 8,
      fontSize: 16,
      fontWeight: 600,
      border: "none",
      cursor: "pointer",
      transition: "background 150ms, transform 150ms",
      display: "inline-flex",
      alignItems: "center",
      gap: 8,
    }}
    onMouseEnter={(e) => {
      e.currentTarget.style.background = "#f5f1e8";
      e.currentTarget.style.transform = "translateY(-1px)";
    }}
    onMouseLeave={(e) => {
      e.currentTarget.style.background = "#e9e5dd";
      e.currentTarget.style.transform = "translateY(0)";
    }}
  >
    {label}
    <ArrowRight style={{ width: 16, height: 16 }} />
  </button>
);

const BlueCTA = ({ label }: { label: string }) => (
  <button
    onClick={openTrialModal}
    style={{
      background: "#2563EB",
      color: "#ffffff",
      padding: "14px 28px",
      borderRadius: 8,
      fontSize: 16,
      fontWeight: 600,
      border: "none",
      cursor: "pointer",
      transition: "background 150ms",
      display: "inline-flex",
      alignItems: "center",
      gap: 8,
    }}
    onMouseEnter={(e) => (e.currentTarget.style.background = "#1D4ED8")}
    onMouseLeave={(e) => (e.currentTarget.style.background = "#2563EB")}
  >
    {label}
    <ArrowRight style={{ width: 16, height: 16 }} />
  </button>
);

// superhuman.md:94 — Ghost with translucent white border on dark hero
const HeroGhostLink = ({ href, label }: { href: string; label: string }) => (
  <a
    href={href}
    style={{
      background: "transparent",
      color: "rgba(255,255,255,0.95)",
      padding: "14px 28px",
      borderRadius: 8,
      fontSize: 16,
      fontWeight: 460,
      border: "1px solid rgba(255,255,255,0.2)",
      textDecoration: "none",
      transition: "background 150ms",
      display: "inline-flex",
      alignItems: "center",
    }}
    onMouseEnter={(e) =>
      (e.currentTarget.style.background = "rgba(255,255,255,0.05)")
    }
    onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
  >
    {label}
  </a>
);

// superhuman.md:77 — Caption 14px weight 500, tight tracking
const Kicker = ({
  children,
  onDark = false,
}: {
  children: React.ReactNode;
  onDark?: boolean;
}) => (
  <p
    style={{
      fontSize: 14,
      fontWeight: 500,
      color: onDark ? "#cbb7fb" : "#714cb6", // lavender glow on dark, amethyst on light
      margin: 0,
      textTransform: "uppercase",
      letterSpacing: "0.08em",
    }}
  >
    {children}
  </p>
);

// superhuman.md:99 — Content card: white, 16px radius, Parchment Border
const IndustryChip = ({ label }: { label: string }) => (
  <span
    style={{
      background: "rgba(255,255,255,0.08)",
      color: "rgba(255,255,255,0.95)",
      padding: "6px 14px",
      borderRadius: 8,
      fontSize: 14,
      fontWeight: 460,
      border: "1px solid rgba(255,255,255,0.2)",
      display: "inline-flex",
      alignItems: "center",
      whiteSpace: "nowrap",
    }}
  >
    {label}
  </span>
);

const TestimonialCard = ({
  avatar,
  quote,
  name,
  role,
}: {
  avatar: string;
  quote: string;
  name: string;
  role: string;
}) => (
  <div
    style={{
      background: "#ffffff",
      borderRadius: 16,
      padding: 28,
      display: "flex",
      flexDirection: "column",
      gap: 16,
      minHeight: 200,
      border: "1px solid #dcd7d3",
    }}
  >
    <p
      style={{
        fontSize: 16,
        fontWeight: 460,
        lineHeight: 1.5,
        color: "#292827",
        margin: 0,
        flex: 1,
      }}
    >
      &ldquo;{quote}&rdquo;
    </p>
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <img
        src={avatar}
        alt={name}
        style={{
          width: 44,
          height: 44,
          borderRadius: "50%",
          objectFit: "cover",
          border: "1px solid #dcd7d3",
        }}
      />
      <div>
        <p
          style={{
            fontSize: 15,
            fontWeight: 600,
            color: "#292827",
            margin: 0,
          }}
        >
          {name}
        </p>
        <p
          style={{
            fontSize: 13,
            fontWeight: 460,
            color: "#714cb6",
            margin: 0,
          }}
        >
          {role}
        </p>
      </div>
    </div>
  </div>
);

const V4Superhuman = () => (
  <div
    style={{
      ...SUPERHUMAN_FONT_STACK,
      background: "#ffffff",
      color: "#292827",
      minHeight: "100vh",
    }}
  >
    <Header />

    {/* ─── Section 1 — Dramatic dark purple hero (signature Superhuman move) ─ */}
    <section
      style={{
        position: "relative",
        minHeight: "92vh",
        display: "flex",
        alignItems: "center",
        padding: "64px 0",
        background:
          "linear-gradient(135deg, #1b1938 0%, #2a1e54 45%, #3d2870 100%)",
        overflow: "hidden",
      }}
    >
      {/* Lavender glow atmospheric accent — superhuman.md:172 */}
      <div
        style={{
          position: "absolute",
          top: -200,
          right: -200,
          width: 900,
          height: 900,
          background:
            "radial-gradient(circle, rgba(203,183,251,0.25) 0%, rgba(203,183,251,0.08) 40%, rgba(27,25,56,0) 70%)",
          pointerEvents: "none",
          filter: "blur(60px)",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: -300,
          left: -150,
          width: 700,
          height: 700,
          background:
            "radial-gradient(circle, rgba(113,76,182,0.3) 0%, rgba(27,25,56,0) 70%)",
          pointerEvents: "none",
          filter: "blur(70px)",
        }}
      />

      <div
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          padding: "0 24px",
          width: "100%",
          position: "relative",
          zIndex: 1,
        }}
      >
        <Reveal>
          <Kicker onDark>MyAgent · AI that answers every call</Kicker>
        </Reveal>

        <Reveal delay={0.1}>
          <h1
            style={{
              // superhuman.md:63 Display Hero: 64px weight 540, line-height 0.96 (signature compression)
              fontSize: "clamp(44px, 7.5vw, 96px)",
              fontWeight: 540,
              lineHeight: 0.96,
              letterSpacing: "-0.015em",
              color: "rgba(255,255,255,0.95)",
              margin: "24px 0 0 0",
              maxWidth: "92%",
            }}
          >
            Your phone. <span style={{ color: "#cbb7fb" }}>Answered.</span>
          </h1>
        </Reveal>

        <Reveal delay={0.2}>
          <p
            style={{
              // superhuman.md:73 Body: 16px weight 460, line-height 1.50
              fontSize: 20,
              fontWeight: 460,
              lineHeight: 1.5,
              color: "rgba(255,255,255,0.8)",
              margin: "28px 0 0 0",
              maxWidth: 640,
            }}
          >
            MyAgent answers your calls, books your meetings, and captures
            every lead — 24/7, in a voice that sounds like yours.
          </p>
        </Reveal>

        <Reveal delay={0.28}>
          <div
            style={{
              marginTop: 28,
              display: "flex",
              flexWrap: "wrap",
              gap: 8,
              maxWidth: 720,
            }}
          >
            <IndustryChip label="Plumbing" />
            <IndustryChip label="HVAC" />
            <IndustryChip label="Salon" />
            <IndustryChip label="Real Estate" />
            <IndustryChip label="Coaching" />
            <IndustryChip label="Restaurant" />
            <IndustryChip label="+ more" />
          </div>
        </Reveal>

        <Reveal delay={0.35}>
          <div
            style={{
              marginTop: 40,
              display: "flex",
              flexWrap: "wrap",
              gap: 12,
              alignItems: "center",
            }}
          >
            <CreamCTA label="Start free trial" />
            <HeroGhostLink href="#see-it-work" label="See it work ↓" />
          </div>
        </Reveal>

        <Reveal delay={0.5}>
          <p
            style={{
              fontSize: 14,
              fontWeight: 460,
              color: "rgba(255,255,255,0.7)",
              margin: "20px 0 0 0",
            }}
          >
            From{" "}
            <span style={{ color: "rgba(255,255,255,0.95)", fontWeight: 600 }}>
              $99/mo
            </span>{" "}
            · 14-day free trial · No credit card required
          </p>
        </Reveal>
      </div>

      {/* Curtain-lift transition to white — superhuman.md:50 */}
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: 120,
          pointerEvents: "none",
          background:
            "linear-gradient(to bottom, rgba(61,40,112,0), rgba(255,255,255,0.08))",
        }}
      />
    </section>

    {/* ─── Trust Strip (white canvas — the curtain lift) ─────────── */}
    <section
      style={{
        background: "#ffffff",
        padding: "80px 0",
      }}
    >
      <div
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          padding: "0 24px",
        }}
      >
        <Reveal>
          <p
            style={{
              fontSize: 14,
              fontWeight: 500,
              color: "#714cb6",
              textAlign: "center",
              margin: "0 0 48px 0",
              textTransform: "uppercase",
              letterSpacing: "0.08em",
            }}
          >
            Real owners. Real calls handled. Real sleep at night.
          </p>
        </Reveal>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: 20,
          }}
        >
          <Reveal delay={0.05}>
            <TestimonialCard
              avatar={testimonialJessica}
              quote="I used to lose 10-15 calls a day when I was with a client. Now every single one gets answered, and I never worry about the phone again."
              name="Jessica Miller"
              role="Owner, Style & Grace Salon"
            />
          </Reveal>
          <Reveal delay={0.12}>
            <TestimonialCard
              avatar={testimonialSarah}
              quote="I used to miss calls all the time when I was with a client. Now my agent handles everything perfectly and I actually sleep through the night."
              name="Sarah Chen"
              role="Salon Owner"
            />
          </Reveal>
          <Reveal delay={0.19}>
            <TestimonialCard
              avatar={testimonialMarcus}
              quote="I was nervous about AI — thought it would be complicated. Turns out I just talked to my agent for 10 minutes and it was completely ready to go."
              name="Marcus Rodriguez"
              role="Real Estate Agent"
            />
          </Reveal>
          <Reveal delay={0.26}>
            <TestimonialCard
              avatar={testimonialEmily}
              quote="My customers actually compliment how helpful my 'assistant' is. They have no idea it's AI. That's when I knew this was truly different."
              name="Emily Watson"
              role="Business Owner"
            />
          </Reveal>
        </div>
      </div>
    </section>

    {/* ─── Section 2 — Watch Sophia work ─────────────────────────── */}
    <section
      id="see-it-work"
      style={{
        background: "#ffffff",
        padding: "96px 0",
        borderTop: "1px solid #dcd7d3",
      }}
    >
      <div
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          padding: "0 24px",
        }}
      >
        <Reveal>
          <Kicker>01 · The call</Kicker>
        </Reveal>

        <Reveal delay={0.1}>
          <h2
            style={{
              // superhuman.md:64 Section Display: 48px weight 460 line 0.96
              fontSize: "clamp(32px, 5.2vw, 56px)",
              fontWeight: 460,
              lineHeight: 0.98,
              letterSpacing: "-0.015em",
              color: "#292827",
              margin: "16px 0 0 0",
              maxWidth: 900,
            }}
          >
            Watch <span style={{ color: "#714cb6" }}>Sophia</span> take a
            real call.
          </h2>
        </Reveal>

        <Reveal delay={0.2}>
          <p
            style={{
              fontSize: 20,
              fontWeight: 460,
              lineHeight: 1.5,
              color: "#292827",
              opacity: 0.7,
              margin: "20px 0 0 0",
              maxWidth: 640,
            }}
          >
            Not actors. Not slideshows. The actual product handling an
            actual conversation.
          </p>
        </Reveal>

        <Reveal delay={0.3}>
          <div
            style={{
              marginTop: 48,
              borderRadius: 16,
              overflow: "hidden",
              background: "#ffffff",
              border: "1px solid #dcd7d3",
            }}
          >
            <iframe
              src="/demo-embed"
              title="MyAgent — watch Sophia take a real call"
              style={{
                width: "100%",
                height: "min(70vh, 720px)",
                border: "none",
                display: "block",
              }}
              loading="lazy"
            />
          </div>
        </Reveal>
      </div>
    </section>

    {/* ─── Section 3 — Dashboard on autopilot ────────────────────── */}
    <section
      style={{
        background: "#ffffff",
        padding: "96px 0",
        borderTop: "1px solid #dcd7d3",
      }}
    >
      <div
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          padding: "0 24px",
        }}
      >
        <Reveal>
          <Kicker>02 · The dashboard</Kicker>
        </Reveal>

        <Reveal delay={0.1}>
          <h2
            style={{
              fontSize: "clamp(32px, 5.2vw, 56px)",
              fontWeight: 460,
              lineHeight: 0.98,
              letterSpacing: "-0.015em",
              color: "#292827",
              margin: "16px 0 0 0",
              maxWidth: 900,
            }}
          >
            <span style={{ color: "#714cb6" }}>One</span> dashboard. Every
            call. Every task.
          </h2>
        </Reveal>

        <Reveal delay={0.2}>
          <p
            style={{
              fontSize: 20,
              fontWeight: 460,
              lineHeight: 1.5,
              color: "#292827",
              opacity: 0.7,
              margin: "20px 0 0 0",
              maxWidth: 640,
            }}
          >
            Sophia runs in the background. You see everything, do nothing
            — or jump in anytime.
          </p>
        </Reveal>

        <Reveal delay={0.3}>
          <div
            style={{
              marginTop: 48,
              borderRadius: 16,
              overflow: "hidden",
              background: "#ffffff",
              border: "1px solid #dcd7d3",
            }}
          >
            <iframe
              src="https://app.get-myagent.com/dashboard-demo-embed"
              title="MyAgent — your dashboard on autopilot"
              style={{
                width: "100%",
                height: "min(75vh, 800px)",
                border: "none",
                display: "block",
              }}
              loading="lazy"
            />
          </div>
        </Reveal>

        <Reveal delay={0.5}>
          <div
            style={{
              marginTop: 64,
              display: "flex",
              justifyContent: "center",
            }}
          >
            <BlueCTA label="Start free trial" />
          </div>
        </Reveal>

        <Reveal delay={0.65}>
          <p
            style={{
              fontSize: 14,
              fontWeight: 460,
              color: "#292827",
              opacity: 0.6,
              textAlign: "center",
              margin: "20px 0 0 0",
            }}
          >
            From{" "}
            <span style={{ color: "#292827", opacity: 1, fontWeight: 600 }}>
              $99/mo
            </span>{" "}
            · 14-day free trial · No credit card · Setup in under 10 minutes
          </p>
        </Reveal>
      </div>
    </section>

    <Footer />
  </div>
);

export default V4Superhuman;
