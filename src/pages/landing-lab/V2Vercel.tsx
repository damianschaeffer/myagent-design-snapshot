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
 * V2 Vercel-monolith — MyAgent landing variant
 *
 * Opposite of V1 Linear-minimal: WHITE canvas, dark text, shadow-as-border,
 * aggressive negative tracking. Single MyAgent blue accent on the hero word.
 *
 * Citations: tokens per saas-cache/vercel.md
 * Brand swap: Vercel's workflow colors dropped; MyAgent #2563EB reserved for
 *   the hero accent word only. Dark CTA (#171717) matches Vercel primary pattern.
 *
 * Shared across variants (from V1.1 learnings):
 *   - Real customer testimonials (already-in-production assets)
 *   - Industry chips under hero
 *   - $99/mo pricing anchor (config/stripeTiers.ts Starter)
 *   - Demo iframes (/demo-embed, dashboard-demo-embed)
 *
 * Zero touches to existing routes except additive route in App.tsx.
 */

// vercel.md:66-68 — Geist with ligatures; fallback to Inter which has similar character
const VERCEL_FONT_STACK: React.CSSProperties = {
  fontFamily:
    '"Geist", "Inter Variable", "SF Pro Display", -apple-system, system-ui, "Segoe UI", Roboto, Arial, sans-serif',
  fontFeatureSettings: '"liga"',
};

const MONO_STACK: React.CSSProperties = {
  fontFamily:
    '"Geist Mono", "SF Mono", "Roboto Mono", ui-monospace, Menlo, Monaco, "Courier New", monospace',
  fontFeatureSettings: '"liga"',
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

// vercel.md:113-118 — Dark pill CTA (primary pattern)
const PrimaryCTA = ({
  label,
  size = "md",
}: {
  label: string;
  size?: "md" | "lg";
}) => {
  const pad = size === "lg" ? "14px 28px" : "10px 20px";
  const fs = size === "lg" ? 16 : 15;
  return (
    <button
      onClick={openTrialModal}
      style={{
        background: "#171717",
        color: "#ffffff",
        padding: pad,
        borderRadius: 6,
        fontSize: fs,
        fontWeight: 500,
        border: "none",
        cursor: "pointer",
        transition: "background 150ms, transform 150ms",
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
      }}
      onMouseEnter={(e) => (e.currentTarget.style.background = "#000000")}
      onMouseLeave={(e) => (e.currentTarget.style.background = "#171717")}
    >
      {label}
      <ArrowRight style={{ width: 16, height: 16 }} />
    </button>
  );
};

// vercel.md:103-111 — White with shadow-border (secondary)
const GhostLink = ({ href, label }: { href: string; label: string }) => (
  <a
    href={href}
    style={{
      background: "#ffffff",
      color: "#171717",
      padding: "10px 20px",
      borderRadius: 6,
      fontSize: 15,
      fontWeight: 500,
      boxShadow: "rgba(0, 0, 0, 0.08) 0px 0px 0px 1px",
      textDecoration: "none",
      transition: "box-shadow 150ms, transform 150ms",
      display: "inline-flex",
      alignItems: "center",
    }}
    onMouseEnter={(e) =>
      (e.currentTarget.style.boxShadow =
        "rgba(0, 0, 0, 0.2) 0px 0px 0px 1px, rgba(0,0,0,0.04) 0px 2px 4px")
    }
    onMouseLeave={(e) =>
      (e.currentTarget.style.boxShadow = "rgba(0, 0, 0, 0.08) 0px 0px 0px 1px")
    }
  >
    {label}
  </a>
);

// vercel.md:89-91 — Mono uppercase tiny label (developer-console voice)
const Kicker = ({ children }: { children: React.ReactNode }) => (
  <p
    style={{
      ...MONO_STACK,
      fontSize: 12,
      fontWeight: 500,
      textTransform: "uppercase",
      color: "#666666",
      margin: 0,
      letterSpacing: "0.02em",
    }}
  >
    {children}
  </p>
);

// vercel.md:121-126 — Pill badge
const IndustryChip = ({ label }: { label: string }) => (
  <span
    style={{
      background: "#ebf5ff",
      color: "#0068d6",
      padding: "4px 12px",
      borderRadius: 9999,
      fontSize: 13,
      fontWeight: 500,
      display: "inline-flex",
      alignItems: "center",
      whiteSpace: "nowrap",
    }}
  >
    {label}
  </span>
);

// vercel.md:133-139 — Shadow-bordered card with inner #fafafa glow ring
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
      borderRadius: 8,
      padding: 24,
      display: "flex",
      flexDirection: "column",
      gap: 16,
      minHeight: 200,
      boxShadow:
        "rgba(0,0,0,0.08) 0px 0px 0px 1px, rgba(0,0,0,0.04) 0px 2px 2px, #fafafa 0px 0px 0px 1px inset",
    }}
  >
    <p
      style={{
        fontSize: 15,
        fontWeight: 400,
        lineHeight: 1.6,
        color: "#171717",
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
          width: 40,
          height: 40,
          borderRadius: "50%",
          objectFit: "cover",
          boxShadow: "rgba(0,0,0,0.08) 0px 0px 0px 1px",
        }}
      />
      <div>
        <p
          style={{
            fontSize: 14,
            fontWeight: 600,
            color: "#171717",
            margin: 0,
            letterSpacing: "-0.32px",
          }}
        >
          {name}
        </p>
        <p
          style={{
            fontSize: 12,
            color: "#666666",
            margin: 0,
          }}
        >
          {role}
        </p>
      </div>
    </div>
  </div>
);

const V2Vercel = () => (
  <div
    style={{
      ...VERCEL_FONT_STACK,
      background: "#ffffff",
      color: "#171717",
      minHeight: "100vh",
    }}
  >
    <Header />

    {/* ─── Section 1 — Hero ───────────────────────────────────────── */}
    <section
      style={{
        position: "relative",
        minHeight: "90vh",
        display: "flex",
        alignItems: "center",
        padding: "48px 0",
      }}
    >
      <div
        style={{
          maxWidth: 1200, // vercel.md:189
          margin: "0 auto",
          padding: "0 24px",
          width: "100%",
        }}
      >
        <Reveal>
          <Kicker>MyAgent // AI that answers every call</Kicker>
        </Reveal>

        <Reveal delay={0.1}>
          <h1
            style={{
              // vercel.md:74 Display Hero: 48px 600 1.0 -2.4px to -2.88px
              fontSize: "clamp(44px, 7vw, 88px)",
              fontWeight: 600,
              lineHeight: 1.0,
              letterSpacing: "-0.048em",
              color: "#171717",
              margin: "32px 0 0 0",
              maxWidth: "92%",
            }}
          >
            Your phone. <span style={{ color: "#2563EB" }}>Answered.</span>
          </h1>
        </Reveal>

        <Reveal delay={0.2}>
          <p
            style={{
              // vercel.md:80 Body Large: 20px 400 1.80
              fontSize: 20,
              fontWeight: 400,
              lineHeight: 1.5,
              color: "#4d4d4d",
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

        <Reveal delay={0.5}>
          <p
            style={{
              fontSize: 14,
              color: "#666666",
              margin: "20px 0 0 0",
            }}
          >
            From{" "}
            <span style={{ color: "#171717", fontWeight: 600 }}>$99/mo</span>{" "}
            &middot; 14-day free trial &middot; No credit card required
          </p>
        </Reveal>
      </div>
    </section>

    {/* ─── Trust Strip ────────────────────────────────────────────── */}
    <section
      style={{
        background: "#ffffff",
        padding: "64px 0",
        borderTop: "1px solid #ebebeb",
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
              ...MONO_STACK,
              fontSize: 12,
              fontWeight: 500,
              color: "#666666",
              textTransform: "uppercase",
              textAlign: "center",
              margin: "0 0 40px 0",
              letterSpacing: "0.05em",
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

    {/* ─── Section 2 — Watch Sophia work ─────────────────────────── */}
    <section
      id="see-it-work"
      style={{
        background: "#ffffff",
        padding: "96px 0",
        borderTop: "1px solid #ebebeb",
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
          <Kicker>01 // The call</Kicker>
        </Reveal>

        <Reveal delay={0.1}>
          <h2
            style={{
              // vercel.md:76 Section Heading: 40px 600 1.20 -2.4px
              fontSize: "clamp(32px, 5vw, 56px)",
              fontWeight: 600,
              lineHeight: 1.1,
              letterSpacing: "-0.048em",
              color: "#171717",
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
              fontSize: 20,
              lineHeight: 1.5,
              color: "#4d4d4d",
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
              borderRadius: 12,
              overflow: "hidden",
              background: "#ffffff",
              boxShadow:
                "rgba(0,0,0,0.08) 0px 0px 0px 1px, rgba(0,0,0,0.04) 0px 2px 2px, rgba(0,0,0,0.04) 0px 8px 8px -8px",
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
        borderTop: "1px solid #ebebeb",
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
          <Kicker>02 // The dashboard</Kicker>
        </Reveal>

        <Reveal delay={0.1}>
          <h2
            style={{
              fontSize: "clamp(32px, 5vw, 56px)",
              fontWeight: 600,
              lineHeight: 1.1,
              letterSpacing: "-0.048em",
              color: "#171717",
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
              fontSize: 20,
              lineHeight: 1.5,
              color: "#4d4d4d",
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
              borderRadius: 12,
              overflow: "hidden",
              background: "#ffffff",
              boxShadow:
                "rgba(0,0,0,0.08) 0px 0px 0px 1px, rgba(0,0,0,0.04) 0px 2px 2px, rgba(0,0,0,0.04) 0px 8px 8px -8px",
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
              color: "#666666",
              textAlign: "center",
              margin: "20px 0 0 0",
            }}
          >
            From{" "}
            <span style={{ color: "#171717", fontWeight: 600 }}>$99/mo</span>{" "}
            &middot; 14-day free trial &middot; No credit card &middot;
            Setup in under 10 minutes
          </p>
        </Reveal>
      </div>
    </section>

    <Footer />
  </div>
);

export default V2Vercel;
