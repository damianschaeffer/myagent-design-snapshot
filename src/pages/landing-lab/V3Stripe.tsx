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
 * V3 Stripe-polished — MyAgent landing variant
 *
 * Warm polished professional aesthetic. Light-weight (300) headline typography
 * is Stripe's signature anti-convention — authority through confidence, not
 * volume. Navy heading (#061b31) instead of pure black. Blue-tinted shadows
 * (rgba(50,50,93,0.25)) replace stark Vercel rings. Subtle magenta-to-blue
 * gradient decoration on hero. MyAgent blue replaces Stripe purple as brand.
 *
 * Citations: saas-cache/stripe.md
 * Brand swap: Stripe purple #533afd → MyAgent blue #2563EB per §"BRAND RULE"
 *
 * Shared with V1.1/V2: real testimonials, industry chips, $99/mo anchor,
 * demo iframes, Header/Footer, framer-motion scroll reveals.
 */

// stripe.md:69-71 — sohne-var with ss01; fallback stack
const STRIPE_FONT_STACK: React.CSSProperties = {
  fontFamily:
    '"sohne-var", "SF Pro Display", "Inter Variable", -apple-system, system-ui, "Segoe UI", Roboto, sans-serif',
  fontFeatureSettings: '"ss01"',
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

// stripe.md:109-116 — Primary Purple → MyAgent blue swap
const PrimaryCTA = ({
  label,
  size = "md",
}: {
  label: string;
  size?: "md" | "lg";
}) => {
  const pad = size === "lg" ? "12px 24px" : "10px 20px";
  const fs = size === "lg" ? 16 : 15;
  return (
    <button
      onClick={openTrialModal}
      style={{
        background: "#2563EB",
        color: "#ffffff",
        padding: pad,
        borderRadius: 4,
        fontSize: fs,
        fontWeight: 400,
        border: "none",
        cursor: "pointer",
        transition: "background 150ms, box-shadow 150ms",
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        boxShadow: "rgba(50,50,93,0.15) 0px 4px 8px",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = "#1D4ED8";
        e.currentTarget.style.boxShadow = "rgba(50,50,93,0.25) 0px 8px 16px";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = "#2563EB";
        e.currentTarget.style.boxShadow = "rgba(50,50,93,0.15) 0px 4px 8px";
      }}
    >
      {label}
      <ArrowRight style={{ width: 16, height: 16 }} />
    </button>
  );
};

// stripe.md:118-125 — Ghost / Outlined
const GhostLink = ({ href, label }: { href: string; label: string }) => (
  <a
    href={href}
    style={{
      background: "transparent",
      color: "#2563EB",
      padding: "10px 20px",
      borderRadius: 4,
      fontSize: 15,
      fontWeight: 400,
      border: "1px solid #b9b9f9",
      textDecoration: "none",
      transition: "background 150ms",
      display: "inline-flex",
      alignItems: "center",
    }}
    onMouseEnter={(e) =>
      (e.currentTarget.style.background = "rgba(37, 99, 235, 0.05)")
    }
    onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
  >
    {label}
  </a>
);

// stripe.md:87 — Caption label
const Kicker = ({ children }: { children: React.ReactNode }) => (
  <p
    style={{
      fontSize: 13,
      fontWeight: 400,
      color: "#2563EB",
      margin: 0,
      textTransform: "uppercase",
      letterSpacing: "0.08em",
    }}
  >
    {children}
  </p>
);

// stripe.md:153-159 — Neutral pill with warm tint
const IndustryChip = ({ label }: { label: string }) => (
  <span
    style={{
      background: "#ffffff",
      color: "#273951",
      padding: "4px 12px",
      borderRadius: 4,
      fontSize: 13,
      fontWeight: 400,
      border: "1px solid #e5edf5",
      display: "inline-flex",
      alignItems: "center",
      whiteSpace: "nowrap",
      boxShadow: "rgba(50,50,93,0.08) 0px 1px 2px",
    }}
  >
    {label}
  </span>
);

// stripe.md:144-150 — Card with blue-tinted multi-layer shadow (the signature)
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
      padding: 28,
      display: "flex",
      flexDirection: "column",
      gap: 16,
      minHeight: 200,
      border: "1px solid #e5edf5",
      boxShadow:
        "rgba(50,50,93,0.12) 0px 15px 35px -10px, rgba(0,0,0,0.05) 0px 8px 18px -8px",
    }}
  >
    <p
      style={{
        fontSize: 16,
        fontWeight: 300,
        lineHeight: 1.5,
        color: "#061b31",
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
          border: "1px solid #e5edf5",
        }}
      />
      <div>
        <p
          style={{
            fontSize: 14,
            fontWeight: 400,
            color: "#061b31",
            margin: 0,
          }}
        >
          {name}
        </p>
        <p
          style={{
            fontSize: 12,
            color: "#64748d",
            margin: 0,
          }}
        >
          {role}
        </p>
      </div>
    </div>
  </div>
);

// Video break — silent-video mood break between sections.
// Source MP4s generated by scripts/generate-hero-videos.ts (fal.ai Seedance 2.0).
// MyAgent's production voice is Gemini Live — these b-rolls are silent by design.
const VideoBreak = ({ src }: { src: string }) => {
  const { ref, shown } = useReveal();
  return (
    <section
      ref={ref}
      style={{
        background: "#ffffff",
        padding: "64px 0",
      }}
    >
      <div
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          padding: "0 24px",
        }}
      >
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={shown ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, ease: [0.21, 0.47, 0.32, 0.98] }}
          style={{
            borderRadius: 12,
            overflow: "hidden",
            background: "#000000",
            // stripe.md:148 — blue-tinted multi-layer shadow
            boxShadow:
              "rgba(50,50,93,0.25) 0px 30px 45px -30px, rgba(0,0,0,0.1) 0px 18px 36px -18px",
          }}
        >
          <video
            src={src}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            style={{
              width: "100%",
              display: "block",
              aspectRatio: "16 / 9",
              objectFit: "cover",
            }}
          />
        </motion.div>
      </div>
    </section>
  );
};

// Silent-video b-roll clips (see scripts/prompts/hero-clips.json)
const VID_SALON_HERO =
  "/videos/cinematic/salon-hero-fast-2026-04-17T14-53-47-171Z.mp4";
const VID_DASHBOARD_MOMENT =
  "/videos/cinematic/dashboard-moment-fast-2026-04-17T14-51-57-271Z.mp4";
const VID_END_OF_DAY =
  "/videos/cinematic/end-of-day-fast-2026-04-17T14-55-23-544Z.mp4";

const V3Stripe = () => (
  <div
    style={{
      ...STRIPE_FONT_STACK,
      background: "#ffffff",
      color: "#061b31",
      minHeight: "100vh",
    }}
  >
    <Header />

    {/* ─── Section 1 — Hero with soft gradient atmosphere ────────── */}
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
      {/* stripe.md:190-192 — Soft ruby-to-magenta-to-blue atmospheric gradient */}
      <div
        style={{
          position: "absolute",
          top: -200,
          right: -200,
          width: 800,
          height: 800,
          background:
            "radial-gradient(circle, rgba(249,107,238,0.12) 0%, rgba(37,99,235,0.08) 40%, rgba(255,255,255,0) 70%)",
          pointerEvents: "none",
          filter: "blur(40px)",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: -300,
          left: -200,
          width: 700,
          height: 700,
          background:
            "radial-gradient(circle, rgba(234,34,97,0.06) 0%, rgba(37,99,235,0.04) 40%, rgba(255,255,255,0) 70%)",
          pointerEvents: "none",
          filter: "blur(50px)",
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
          <Kicker>MyAgent · AI that answers every call</Kicker>
        </Reveal>

        <Reveal delay={0.1}>
          <h1
            style={{
              // stripe.md:77 Display Hero: 56px weight 300 (signature) with -1.4px tracking
              fontSize: "clamp(44px, 7.2vw, 92px)",
              fontWeight: 300,
              lineHeight: 1.05,
              letterSpacing: "-0.025em",
              color: "#061b31",
              margin: "24px 0 0 0",
              maxWidth: "92%",
            }}
          >
            Your phone.{" "}
            <span
              style={{
                color: "#2563EB",
                fontWeight: 400,
              }}
            >
              Answered.
            </span>
          </h1>
        </Reveal>

        <Reveal delay={0.2}>
          <p
            style={{
              fontSize: 20,
              fontWeight: 300,
              lineHeight: 1.5,
              color: "#64748d",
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
            <PrimaryCTA label="Start free trial" />
            <GhostLink href="#see-it-work" label="See it work ↓" />
          </div>
        </Reveal>

        <Reveal delay={0.5}>
          <p
            style={{
              fontSize: 14,
              color: "#64748d",
              fontWeight: 300,
              margin: "20px 0 0 0",
            }}
          >
            From{" "}
            <span style={{ color: "#061b31", fontWeight: 400 }}>$99/mo</span>{" "}
            · 14-day free trial · No credit card required
          </p>
        </Reveal>
      </div>
    </section>

    {/* ─── Mood break — salon hero b-roll ─────────────────────────── */}
    <VideoBreak src={VID_SALON_HERO} />

    {/* ─── Trust Strip ────────────────────────────────────────────── */}
    <section
      style={{
        background: "#fafbfc",
        padding: "72px 0",
        borderTop: "1px solid #e5edf5",
        borderBottom: "1px solid #e5edf5",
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
              fontWeight: 400,
              color: "#2563EB",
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
              // stripe.md:79 Section: 32px weight 300, -0.64px
              fontSize: "clamp(32px, 5vw, 56px)",
              fontWeight: 300,
              lineHeight: 1.1,
              letterSpacing: "-0.025em",
              color: "#061b31",
              margin: "16px 0 0 0",
              maxWidth: 900,
            }}
          >
            Watch{" "}
            <span
              style={{
                color: "#2563EB",
                fontWeight: 400,
              }}
            >
              Sophia
            </span>{" "}
            take a real call.
          </h2>
        </Reveal>

        <Reveal delay={0.2}>
          <p
            style={{
              fontSize: 20,
              fontWeight: 300,
              lineHeight: 1.5,
              color: "#64748d",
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
              borderRadius: 8,
              overflow: "hidden",
              background: "#ffffff",
              border: "1px solid #e5edf5",
              boxShadow:
                "rgba(50,50,93,0.25) 0px 30px 45px -30px, rgba(0,0,0,0.1) 0px 18px 36px -18px",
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

    {/* ─── Mood break — dashboard moment b-roll ───────────────────── */}
    <VideoBreak src={VID_DASHBOARD_MOMENT} />

    {/* ─── Section 3 — Dashboard on autopilot ────────────────────── */}
    <section
      style={{
        background: "#fafbfc",
        padding: "96px 0",
        borderTop: "1px solid #e5edf5",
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
              fontSize: "clamp(32px, 5vw, 56px)",
              fontWeight: 300,
              lineHeight: 1.1,
              letterSpacing: "-0.025em",
              color: "#061b31",
              margin: "16px 0 0 0",
              maxWidth: 900,
            }}
          >
            <span
              style={{
                color: "#2563EB",
                fontWeight: 400,
              }}
            >
              One
            </span>{" "}
            dashboard. Every call. Every task.
          </h2>
        </Reveal>

        <Reveal delay={0.2}>
          <p
            style={{
              fontSize: 20,
              fontWeight: 300,
              lineHeight: 1.5,
              color: "#64748d",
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
              borderRadius: 8,
              overflow: "hidden",
              background: "#ffffff",
              border: "1px solid #e5edf5",
              boxShadow:
                "rgba(50,50,93,0.25) 0px 30px 45px -30px, rgba(0,0,0,0.1) 0px 18px 36px -18px",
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
              color: "#64748d",
              fontWeight: 300,
              textAlign: "center",
              margin: "20px 0 0 0",
            }}
          >
            From{" "}
            <span style={{ color: "#061b31", fontWeight: 400 }}>$99/mo</span>{" "}
            · 14-day free trial · No credit card · Setup in under 10 minutes
          </p>
        </Reveal>
      </div>
    </section>

    {/* ─── Mood break — end-of-day b-roll ──────────────────────────── */}
    <VideoBreak src={VID_END_OF_DAY} />

    <Footer />
  </div>
);

export default V3Stripe;
