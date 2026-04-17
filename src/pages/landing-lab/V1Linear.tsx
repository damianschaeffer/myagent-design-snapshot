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
 * V1.1 Linear-minimal (trust + industry + pricing) — MyAgent landing variant
 *
 * V1 scored 30.6 on God's Eye (under 31.97 baseline). Three fixes added:
 *   1. Trust strip (testimonials from real customers, already in production)
 *   2. Industry chips under hero (signal "for your industry" in <1s)
 *   3. Pricing anchor "From $99/mo" (from config/stripeTiers.ts — Starter tier)
 *
 * Citations: tokens per ~/Developer/my-agent-ai/.claude/skills/references/saas-cache/linear.md
 * Brand swap: Linear #5e6ad2 → MyAgent #2563EB per UNIFIED-HOMEPAGE-POLISH-HANDOFF.md §"BRAND RULE"
 * Testimonials: real customers from Index.tsx:534-555
 * Pricing: $99/mo Starter tier from config/stripeTiers.ts
 *
 * Primary CTA: Start free trial → window dispatches 'open-trial-signup' (App.tsx:117-125)
 * Zero touches to existing routes. Mounted at /landing-lab/v1.
 */

// linear.md:69,71 — Inter Variable with cv01/ss03 features (non-negotiable)
const LINEAR_FONT_STACK: React.CSSProperties = {
  fontFamily:
    'Inter Variable, "SF Pro Display", -apple-system, system-ui, "Segoe UI", Roboto, sans-serif',
  fontFeatureSettings: '"cv01", "ss03"',
};

// Matches MyLifeHero.tsx:17-32 scroll reveal pattern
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

// linear.md:132-138 — Primary CTA with MyAgent brand swap
const PrimaryCTA = ({
  label,
  size = "md",
}: {
  label: string;
  size?: "md" | "lg";
}) => {
  const pad = size === "lg" ? "14px 28px" : "12px 22px";
  const fs = size === "lg" ? 16 : 15;
  return (
    <button
      onClick={openTrialModal}
      style={{
        background: "#2563EB",
        color: "#ffffff",
        padding: pad,
        borderRadius: 6,
        fontSize: fs,
        fontWeight: 510,
        letterSpacing: "-0.165px",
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
};

// linear.md:116-123 — Ghost button
const GhostLink = ({ href, label }: { href: string; label: string }) => (
  <a
    href={href}
    style={{
      background: "rgba(255,255,255,0.02)",
      color: "#e2e4e7",
      padding: "12px 22px",
      borderRadius: 6,
      fontSize: 15,
      fontWeight: 510,
      border: "1px solid rgb(36, 40, 44)",
      textDecoration: "none",
      transition: "background 150ms",
      display: "inline-flex",
      alignItems: "center",
    }}
    onMouseEnter={(e) =>
      (e.currentTarget.style.background = "rgba(255,255,255,0.04)")
    }
    onMouseLeave={(e) =>
      (e.currentTarget.style.background = "rgba(255,255,255,0.02)")
    }
  >
    {label}
  </a>
);

// linear.md:94 — Uppercase 12px label
const Kicker = ({ children }: { children: React.ReactNode }) => (
  <p
    style={{
      fontSize: 12,
      fontWeight: 510,
      letterSpacing: "0.4px",
      textTransform: "uppercase",
      color: "#8a8f98",
      margin: 0,
    }}
  >
    {children}
  </p>
);

// linear.md:200-207 — Neutral pill
const IndustryChip = ({ label }: { label: string }) => (
  <span
    style={{
      background: "transparent",
      color: "#d0d6e0",
      padding: "6px 14px",
      borderRadius: 9999,
      fontSize: 13,
      fontWeight: 510,
      border: "1px solid rgb(35, 37, 42)",
      display: "inline-flex",
      alignItems: "center",
      letterSpacing: "-0.13px",
      whiteSpace: "nowrap",
    }}
  >
    {label}
  </span>
);

// linear.md:164-169 — Card + testimonial pattern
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
      background: "rgba(255,255,255,0.02)",
      border: "1px solid rgba(255,255,255,0.08)",
      borderRadius: 8,
      padding: 24,
      display: "flex",
      flexDirection: "column",
      gap: 16,
      minHeight: 200,
    }}
  >
    <p
      style={{
        fontSize: 15,
        fontWeight: 400,
        lineHeight: 1.6,
        color: "#f7f8f8",
        letterSpacing: "-0.165px",
        margin: 0,
        flex: 1,
      }}
    >
      "{quote}"
    </p>
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <img
        src={avatar}
        alt={name}
        style={{
          width: 40,
          height: 40,
          borderRadius: "50%",
          objectFit: "cover",
          border: "1px solid rgba(255,255,255,0.08)",
        }}
      />
      <div>
        <p
          style={{
            fontSize: 14,
            fontWeight: 590,
            color: "#f7f8f8",
            margin: 0,
            letterSpacing: "-0.182px",
          }}
        >
          {name}
        </p>
        <p
          style={{
            fontSize: 12,
            color: "#8a8f98",
            margin: 0,
            letterSpacing: "-0.13px",
          }}
        >
          {role}
        </p>
      </div>
    </div>
  </div>
);

const V1Linear = () => (
  <div
    style={{
      ...LINEAR_FONT_STACK,
      background: "#08090a",
      color: "#f7f8f8",
      minHeight: "100vh",
    }}
  >
    <Header />

    {/* ─── Section 1 — Hero ───────────────────────────────────────── */}
    <section
      style={{
        position: "relative",
        minHeight: "92vh",
        display: "flex",
        alignItems: "center",
      }}
    >
      <div
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          padding: "0 24px",
          width: "100%",
        }}
      >
        <Reveal>
          <Kicker>MyAgent · AI that answers every call</Kicker>
        </Reveal>

        <Reveal delay={0.1}>
          <h1
            style={{
              fontSize: "clamp(48px, 7.5vw, 96px)",
              fontWeight: 510,
              lineHeight: 1.0,
              letterSpacing: "-0.022em",
              color: "#f7f8f8",
              margin: "32px 0 0 0",
              maxWidth: "90%",
            }}
          >
            Your phone. <span style={{ color: "#2563EB" }}>Answered.</span>
          </h1>
        </Reveal>

        <Reveal delay={0.2}>
          <p
            style={{
              fontSize: 18,
              fontWeight: 400,
              lineHeight: 1.6,
              letterSpacing: "-0.165px",
              color: "#d0d6e0",
              margin: "32px 0 0 0",
              maxWidth: 640,
            }}
          >
            MyAgent answers your calls, books your meetings, and captures
            every lead — 24/7, in a voice that sounds like yours.
          </p>
        </Reveal>

        {/* V1.1 FIX 2: Industry chips — "for your industry" signal */}
        <Reveal delay={0.28}>
          <div
            style={{
              marginTop: 24,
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
            <PrimaryCTA label="Start free trial" />
            <GhostLink href="#see-it-work" label="See it work ↓" />
          </div>
        </Reveal>

        {/* V1.1 FIX 3: Pricing anchor */}
        <Reveal delay={0.5}>
          <p
            style={{
              fontSize: 14,
              color: "#8a8f98",
              letterSpacing: "-0.165px",
              margin: "20px 0 0 0",
            }}
          >
            From{" "}
            <span style={{ color: "#f7f8f8", fontWeight: 590 }}>$99/mo</span>{" "}
            · 14-day free trial · No credit card required
          </p>
        </Reveal>
      </div>

      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: 128,
          pointerEvents: "none",
          background: "linear-gradient(to bottom, transparent, #0f1011)",
        }}
      />
    </section>

    {/* ─── V1.1 FIX 1: Trust Strip ──────────────────────────────── */}
    <section
      style={{
        background: "#0f1011",
        padding: "64px 0",
        borderTop: "1px solid rgba(255,255,255,0.05)",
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
              fontWeight: 510,
              color: "#8a8f98",
              letterSpacing: "-0.182px",
              textAlign: "center",
              margin: "0 0 40px 0",
            }}
          >
            Real owners. Real calls handled. Real sleep at night.
          </p>
        </Reveal>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: 16,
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

    {/* TODO: Seedance 2.0 hero clip drop-in here */}

    {/* ─── Section 2 — Watch Sophia work ─────────────────────────── */}
    <section
      id="see-it-work"
      style={{
        background: "#0f1011",
        padding: "96px 0",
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
          <Kicker>01 — The call</Kicker>
        </Reveal>

        <Reveal delay={0.1}>
          <h2
            style={{
              fontSize: "clamp(32px, 5vw, 56px)",
              fontWeight: 510,
              lineHeight: 1.05,
              letterSpacing: "-0.022em",
              color: "#f7f8f8",
              margin: "16px 0 0 0",
              maxWidth: 900,
            }}
          >
            Watch <span style={{ color: "#2563EB" }}>Sophia</span> take a
            real call.
          </h2>
        </Reveal>

        <Reveal delay={0.2}>
          <p
            style={{
              fontSize: 18,
              lineHeight: 1.6,
              color: "#8a8f98",
              letterSpacing: "-0.165px",
              margin: "24px 0 0 0",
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
              borderRadius: 12,
              overflow: "hidden",
              border: "1px solid rgba(255,255,255,0.08)",
              boxShadow: "rgba(0,0,0,0.4) 0px 2px 12px",
              background: "#191a1b",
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
        background: "#08090a",
        padding: "96px 0",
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
          <Kicker>02 — The dashboard</Kicker>
        </Reveal>

        <Reveal delay={0.1}>
          <h2
            style={{
              fontSize: "clamp(32px, 5vw, 56px)",
              fontWeight: 510,
              lineHeight: 1.05,
              letterSpacing: "-0.022em",
              color: "#f7f8f8",
              margin: "16px 0 0 0",
              maxWidth: 900,
            }}
          >
            <span style={{ color: "#2563EB" }}>One</span> dashboard. Every
            call. Every task.
          </h2>
        </Reveal>

        <Reveal delay={0.2}>
          <p
            style={{
              fontSize: 18,
              lineHeight: 1.6,
              color: "#8a8f98",
              letterSpacing: "-0.165px",
              margin: "24px 0 0 0",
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
              borderRadius: 12,
              overflow: "hidden",
              border: "1px solid rgba(255,255,255,0.08)",
              boxShadow: "rgba(0,0,0,0.4) 0px 2px 12px",
              background: "#191a1b",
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
            <PrimaryCTA label="Start free trial" size="lg" />
          </div>
        </Reveal>

        <Reveal delay={0.65}>
          <p
            style={{
              fontSize: 14,
              color: "#8a8f98",
              letterSpacing: "-0.165px",
              textAlign: "center",
              margin: "20px 0 0 0",
            }}
          >
            From{" "}
            <span style={{ color: "#f7f8f8", fontWeight: 590 }}>$99/mo</span>{" "}
            · 14-day free trial · No credit card · Setup in under 10 minutes
          </p>
        </Reveal>
      </div>
    </section>

    <Footer />
  </div>
);

export default V1Linear;
