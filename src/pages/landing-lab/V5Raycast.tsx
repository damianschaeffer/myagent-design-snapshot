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
 * V5 Raycast-playful — MyAgent landing variant
 *
 * "Inside a precision instrument" aesthetic — near-black blue-tinted
 * background (#07080a), macOS-native button shadows with inset highlights,
 * pill-shaped CTAs (86px radius), positive letter-spacing (0.2-0.4px) for
 * airy feel on dark, weight 500 body text, warm ambient glow behind hero.
 *
 * Citations: saas-cache/raycast.md
 * Brand swap: Raycast Red (#FF6363) dropped; MyAgent blue (#2563EB) is the
 * single accent. Pill CTAs + macOS button shadows preserve the Raycast
 * "physical tool" character.
 *
 * Shared with V1-V4: real testimonials, industry chips, $99/mo anchor,
 * demo iframes, Header/Footer, framer-motion scroll reveals.
 */

// raycast.md:65-68 — Inter with OpenType ss03 globally
const RAYCAST_FONT_STACK: React.CSSProperties = {
  fontFamily:
    'Inter, "Inter Fallback", "SF Pro Text", -apple-system, system-ui, "Segoe UI", Roboto, sans-serif',
  fontFeatureSettings: '"calt", "kern", "liga", "ss03"',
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

// raycast.md:103,176 — CTA (Download) style: semi-transparent white pill, macOS-native button shadow
// SWAP: Using MyAgent blue as base, keeping the pill + layered inset shadow
const PrimaryPill = ({
  label,
  size = "md",
}: {
  label: string;
  size?: "md" | "lg";
}) => {
  const pad = size === "lg" ? "14px 28px" : "10px 22px";
  const fs = size === "lg" ? 16 : 15;
  return (
    <button
      onClick={openTrialModal}
      style={{
        background: "#2563EB",
        color: "#ffffff",
        padding: pad,
        borderRadius: 86, // raycast.md:167 — full pill, signature move
        fontSize: fs,
        fontWeight: 600,
        letterSpacing: "0.3px",
        border: "none",
        cursor: "pointer",
        transition: "background 150ms, box-shadow 150ms",
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        // raycast.md:176 Level 3 Button: white highlight top, dark inset bottom = macOS-native press
        boxShadow:
          "rgba(255, 255, 255, 0.18) 0px 1px 0px 0px inset, rgba(37, 99, 235, 0.4) 0px 0px 0px 1px, rgba(0, 0, 0, 0.3) 0px -1px 0px 0px inset, rgba(0, 0, 0, 0.3) 0px 4px 12px -2px",
      }}
      onMouseEnter={(e) => (e.currentTarget.style.background = "#1D4ED8")}
      onMouseLeave={(e) => (e.currentTarget.style.background = "#2563EB")}
    >
      {label}
      <ArrowRight style={{ width: 16, height: 16 }} />
    </button>
  );
};

// raycast.md:101 — Secondary: transparent, thin white border, subtle drop shadow
const GhostPill = ({ href, label }: { href: string; label: string }) => (
  <a
    href={href}
    style={{
      background: "transparent",
      color: "#f9f9f9",
      padding: "10px 22px",
      borderRadius: 86,
      fontSize: 15,
      fontWeight: 500,
      letterSpacing: "0.3px",
      border: "1px solid rgba(255, 255, 255, 0.1)",
      textDecoration: "none",
      transition: "opacity 150ms, border-color 150ms",
      display: "inline-flex",
      alignItems: "center",
      boxShadow:
        "rgba(255, 255, 255, 0.05) 0px 1px 0px 0px inset, rgba(0, 0, 0, 0.2) 0px 4px 8px -4px",
    }}
    onMouseEnter={(e) => {
      e.currentTarget.style.opacity = "0.7"; // raycast.md:104 — opacity transition signature
      e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.2)";
    }}
    onMouseLeave={(e) => {
      e.currentTarget.style.opacity = "1";
      e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.1)";
    }}
  >
    {label}
  </a>
);

// raycast.md:84 — Caption: 14px weight 500, 0.2px tracking
const Kicker = ({ children }: { children: React.ReactNode }) => (
  <p
    style={{
      fontSize: 14,
      fontWeight: 500,
      color: "#9c9c9d",
      margin: 0,
      textTransform: "uppercase",
      letterSpacing: "0.12em",
    }}
  >
    {children}
  </p>
);

// raycast.md:136 — Neutral badge, #1b1c1e bg, 6px radius
const IndustryChip = ({ label }: { label: string }) => (
  <span
    style={{
      background: "#1b1c1e",
      color: "#f9f9f9",
      padding: "6px 14px",
      borderRadius: 6,
      fontSize: 13,
      fontWeight: 500,
      letterSpacing: "0.2px",
      display: "inline-flex",
      alignItems: "center",
      whiteSpace: "nowrap",
      boxShadow:
        "rgba(255, 255, 255, 0.05) 0px 1px 0px 0px inset, rgba(27, 28, 30, 1) 0px 0px 0px 1px, rgba(0, 0, 0, 0.3) 0px 1px 2px",
    }}
  >
    {label}
  </span>
);

// raycast.md:106-108 — Elevated card: double-ring containment with inset highlights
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
      background: "#101111",
      borderRadius: 12,
      padding: 24,
      display: "flex",
      flexDirection: "column",
      gap: 16,
      minHeight: 200,
      // raycast.md:175 Level 2 Ring: double-ring technique
      boxShadow:
        "rgb(27, 28, 30) 0px 0px 0px 1px, rgb(7, 8, 10) 0px 0px 0px 2px, rgba(0, 0, 0, 0.3) 0px 8px 24px -8px, rgba(255, 255, 255, 0.03) 0px 1px 0px 0px inset",
    }}
  >
    <p
      style={{
        fontSize: 15,
        fontWeight: 400,
        lineHeight: 1.55,
        color: "#f9f9f9",
        letterSpacing: "0.1px",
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
          boxShadow:
            "rgba(255, 255, 255, 0.1) 0px 0px 0px 1px, rgba(0, 0, 0, 0.4) 0px 2px 4px",
        }}
      />
      <div>
        <p
          style={{
            fontSize: 14,
            fontWeight: 600,
            color: "#f9f9f9",
            margin: 0,
            letterSpacing: "0.1px",
          }}
        >
          {name}
        </p>
        <p
          style={{
            fontSize: 12,
            color: "#9c9c9d",
            margin: 0,
            letterSpacing: "0.2px",
          }}
        >
          {role}
        </p>
      </div>
    </div>
  </div>
);

// raycast.md:126,132 — macOS-native window chrome for product screenshots
const WindowChrome = ({ children }: { children: React.ReactNode }) => (
  <div
    style={{
      borderRadius: 12,
      overflow: "hidden",
      background: "#101111",
      boxShadow:
        "rgba(27, 28, 30, 1) 0px 0px 0px 1px, rgba(255, 255, 255, 0.04) 0px 0px 0px 1px inset, rgba(0, 0, 0, 0.5) 0px 20px 40px -10px, rgba(0, 0, 0, 0.3) 0px 10px 20px -5px",
    }}
  >
    {/* macOS-style traffic light bar */}
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 8,
        padding: "12px 16px",
        background: "#07080a",
        borderBottom: "1px solid rgba(255, 255, 255, 0.05)",
      }}
    >
      <div
        style={{
          width: 12,
          height: 12,
          borderRadius: "50%",
          background: "#ff5f57",
        }}
      />
      <div
        style={{
          width: 12,
          height: 12,
          borderRadius: "50%",
          background: "#febc2e",
        }}
      />
      <div
        style={{
          width: 12,
          height: 12,
          borderRadius: "50%",
          background: "#28c840",
        }}
      />
    </div>
    {children}
  </div>
);

const V5Raycast = () => (
  <div
    style={{
      ...RAYCAST_FONT_STACK,
      background: "#07080a", // raycast.md:23 — near-black blue-tinted
      color: "#f9f9f9",
      minHeight: "100vh",
    }}
  >
    <Header />

    {/* ─── Section 1 — Hero with warm ambient glow ──────────────── */}
    <section
      style={{
        position: "relative",
        minHeight: "92vh",
        display: "flex",
        alignItems: "center",
        padding: "48px 0",
        overflow: "hidden",
      }}
    >
      {/* raycast.md:60 — Warm glow atmospheric accent */}
      <div
        style={{
          position: "absolute",
          top: "20%",
          right: "-10%",
          width: 900,
          height: 900,
          background:
            "radial-gradient(circle, rgba(37, 99, 235, 0.08) 0%, rgba(215, 201, 175, 0.04) 35%, rgba(7, 8, 10, 0) 70%)",
          pointerEvents: "none",
          filter: "blur(80px)",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: "10%",
          left: "-10%",
          width: 700,
          height: 700,
          background:
            "radial-gradient(circle, rgba(37, 99, 235, 0.06) 0%, rgba(7, 8, 10, 0) 70%)",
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
          <Kicker>MyAgent · Built for busy owners</Kicker>
        </Reveal>

        <Reveal delay={0.1}>
          <h1
            style={{
              // raycast.md:74 Display Hero: 64px weight 600, line-height 1.10
              fontSize: "clamp(44px, 7vw, 88px)",
              fontWeight: 600,
              lineHeight: 1.08,
              letterSpacing: "0px",
              color: "#f9f9f9",
              margin: "24px 0 0 0",
              maxWidth: "92%",
            }}
          >
            Your phone. <span style={{ color: "#2563EB" }}>Answered.</span>
          </h1>
        </Reveal>

        <Reveal delay={0.2}>
          <p
            style={{
              // raycast.md:79 Body Large: 18px weight 400, 0.2px tracking
              fontSize: 19,
              fontWeight: 500,
              lineHeight: 1.5,
              letterSpacing: "0.2px",
              color: "#cecece",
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
            <PrimaryPill label="Start free trial" />
            <GhostPill href="#see-it-work" label="See it work ↓" />
          </div>
        </Reveal>

        <Reveal delay={0.5}>
          <p
            style={{
              fontSize: 13,
              fontWeight: 500,
              color: "#9c9c9d",
              letterSpacing: "0.3px",
              margin: "20px 0 0 0",
            }}
          >
            From{" "}
            <span style={{ color: "#f9f9f9", fontWeight: 600 }}>$99/mo</span>{" "}
            · 14-day free trial · No credit card required
          </p>
        </Reveal>
      </div>
    </section>

    {/* ─── Trust Strip ────────────────────────────────────────────── */}
    <section
      style={{
        background: "#07080a",
        padding: "64px 0",
        borderTop: "1px solid rgba(255, 255, 255, 0.05)",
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
              fontSize: 13,
              fontWeight: 500,
              color: "#9c9c9d",
              textAlign: "center",
              margin: "0 0 40px 0",
              textTransform: "uppercase",
              letterSpacing: "0.15em",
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
        background: "#07080a",
        padding: "96px 0",
        borderTop: "1px solid rgba(255, 255, 255, 0.05)",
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
              fontWeight: 600,
              lineHeight: 1.1,
              letterSpacing: "0px",
              color: "#f9f9f9",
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
              fontSize: 19,
              fontWeight: 500,
              lineHeight: 1.5,
              letterSpacing: "0.2px",
              color: "#9c9c9d",
              margin: "20px 0 0 0",
              maxWidth: 640,
            }}
          >
            Not actors. Not slideshows. The actual product handling an
            actual conversation.
          </p>
        </Reveal>

        <Reveal delay={0.3}>
          <div style={{ marginTop: 48 }}>
            <WindowChrome>
              <iframe
                src="/demo-embed"
                title="MyAgent — watch Sophia take a real call"
                style={{
                  width: "100%",
                  height: "min(70vh, 720px)",
                  border: "none",
                  display: "block",
                  background: "#07080a",
                }}
                loading="lazy"
              />
            </WindowChrome>
          </div>
        </Reveal>
      </div>
    </section>

    {/* ─── Section 3 — Dashboard on autopilot ────────────────────── */}
    <section
      style={{
        background: "#07080a",
        padding: "96px 0",
        borderTop: "1px solid rgba(255, 255, 255, 0.05)",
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
              fontWeight: 600,
              lineHeight: 1.1,
              letterSpacing: "0px",
              color: "#f9f9f9",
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
              fontSize: 19,
              fontWeight: 500,
              lineHeight: 1.5,
              letterSpacing: "0.2px",
              color: "#9c9c9d",
              margin: "20px 0 0 0",
              maxWidth: 640,
            }}
          >
            Sophia runs in the background. You see everything, do nothing
            — or jump in anytime.
          </p>
        </Reveal>

        <Reveal delay={0.3}>
          <div style={{ marginTop: 48 }}>
            <WindowChrome>
              <iframe
                src="https://app.get-myagent.com/dashboard-demo-embed"
                title="MyAgent — your dashboard on autopilot"
                style={{
                  width: "100%",
                  height: "min(75vh, 800px)",
                  border: "none",
                  display: "block",
                  background: "#07080a",
                }}
                loading="lazy"
              />
            </WindowChrome>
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
            <PrimaryPill label="Start free trial" size="lg" />
          </div>
        </Reveal>

        <Reveal delay={0.65}>
          <p
            style={{
              fontSize: 13,
              fontWeight: 500,
              color: "#9c9c9d",
              letterSpacing: "0.3px",
              textAlign: "center",
              margin: "20px 0 0 0",
            }}
          >
            From{" "}
            <span style={{ color: "#f9f9f9", fontWeight: 600 }}>$99/mo</span>{" "}
            · 14-day free trial · No credit card · Setup in under 10 minutes
          </p>
        </Reveal>
      </div>
    </section>

    <Footer />
  </div>
);

export default V5Raycast;
