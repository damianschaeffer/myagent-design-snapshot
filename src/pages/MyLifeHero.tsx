import { useRef, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Phone, MessageSquare, LayoutDashboard, Globe, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import BrandSymbol from "@/components/BrandSymbol";
import CallDemoLive from "@/components/landing/CallDemoLive";
import WidgetDemoLive from "@/components/landing/WidgetDemoLive";

/**
 * MyLife Landing Page — Immersive, show-don't-tell experience
 * Inspired by rork.com/max: dark background, massive type, video demos, minimal copy.
 *
 * Animation technique: CSS transitions + IntersectionObserver (no heavy libraries).
 * Videos: autoplay muted looping MP4s in CSS device frames.
 */

// ─── Scroll-reveal hook (rork pattern) ────────────────────────────
function useScrollReveal() {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setVisible(true); },
      { threshold: 0.15 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return { ref, visible };
}

// ─── CSS iPhone Frame ─────────────────────────────────────────────
const IPhoneFrame = ({ videoSrc, poster, children }: { videoSrc?: string; poster?: string; children?: React.ReactNode }) => (
  <div className="relative mx-auto" style={{ width: 280, height: 580 }}>
    {/* Phone body */}
    <div className="absolute inset-0 rounded-[44px] bg-[#1a1a1a] border-[3px] border-[#333] shadow-2xl shadow-black/60 overflow-hidden">
      {/* Dynamic Island */}
      <div className="absolute top-3 left-1/2 -translate-x-1/2 w-[90px] h-[28px] bg-black rounded-full z-20" />
      {/* Status bar */}
      <div className="absolute top-4 left-8 text-[11px] text-white/70 font-medium z-20">9:41</div>
      <div className="absolute top-4 right-8 flex items-center gap-1 z-20">
        <div className="flex gap-[2px]">
          {[12,10,8,6].map((h,i) => <div key={i} className="w-[3px] rounded-sm bg-white/70" style={{height:h}} />)}
        </div>
        <div className="w-[18px] h-[9px] rounded-[2px] border border-white/70 ml-1 relative">
          <div className="absolute inset-[1px] rounded-[1px] bg-white/70" style={{width:'70%'}} />
        </div>
      </div>
      {/* Screen content */}
      <div className="absolute inset-[3px] rounded-[41px] overflow-hidden bg-black">
        {videoSrc ? (
          <video
            src={videoSrc}
            poster={poster}
            autoPlay muted loop playsInline
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : children}
      </div>
      {/* Home indicator */}
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-[120px] h-[4px] bg-white/30 rounded-full z-20" />
    </div>
  </div>
);

// ─── CSS Browser Frame ────────────────────────────────────────────
const BrowserFrame = ({ videoSrc, poster, children }: { videoSrc?: string; poster?: string; children?: React.ReactNode }) => (
  <div className="relative mx-auto max-w-3xl w-full">
    <div className="rounded-xl bg-[#1a1a1a] border border-white/[0.08] shadow-2xl shadow-black/60 overflow-hidden">
      {/* Title bar */}
      <div className="flex items-center gap-2 px-4 py-3 bg-[#0d0d0d] border-b border-white/[0.06]">
        <div className="flex gap-1.5">
          <div className="w-3 h-3 rounded-full bg-[#ff5f57]" />
          <div className="w-3 h-3 rounded-full bg-[#febc2e]" />
          <div className="w-3 h-3 rounded-full bg-[#28c840]" />
        </div>
        <div className="flex-1 mx-8">
          <div className="mx-auto max-w-sm h-6 rounded-md bg-white/[0.06] flex items-center justify-center">
            <span className="text-[11px] text-white/30">yourbusiness.com</span>
          </div>
        </div>
      </div>
      {/* Browser content */}
      <div className="relative aspect-[16/9] bg-black">
        {videoSrc ? (
          <video
            src={videoSrc}
            poster={poster}
            autoPlay muted loop playsInline
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : children}
      </div>
    </div>
  </div>
);

// ─── Animated placeholders (cinematic fallbacks until real videos) ──
const HeroDemoAnimation = () => (
  <div className="absolute inset-0 bg-[#050508] overflow-hidden">
    {/* Simulated dashboard with animated data flowing in */}
    <div className="absolute inset-0 flex">
      {/* Sidebar */}
      <div className="w-[15%] border-r border-white/[0.04] p-3 flex flex-col gap-2">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="h-3 rounded bg-white/[0.04]" style={{ width: `${60 + Math.random() * 30}%`, animationDelay: `${i * 0.2}s` }} />
        ))}
      </div>
      {/* Main content */}
      <div className="flex-1 p-4 flex flex-col gap-3">
        {/* Top stats row */}
        <div className="flex gap-3">
          {["from-blue-500/10 to-blue-600/5", "from-emerald-500/10 to-emerald-600/5", "from-violet-500/10 to-violet-600/5", "from-amber-500/10 to-amber-600/5"].map((color, i) => (
            <div key={i} className={`flex-1 h-16 rounded-lg bg-gradient-to-br ${color} border border-white/[0.04] animate-pulse`} style={{ animationDelay: `${i * 0.3}s`, animationDuration: '3s' }} />
          ))}
        </div>
        {/* Activity feed */}
        <div className="flex-1 flex gap-3">
          <div className="flex-[2] rounded-lg border border-white/[0.04] bg-white/[0.01] p-3 flex flex-col gap-2 overflow-hidden">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center gap-2 animate-[slideInRight_0.6s_ease-out_both]" style={{ animationDelay: `${1 + i * 0.4}s` }}>
                <div className="w-6 h-6 rounded-full bg-primary/20 shrink-0" />
                <div className="h-3 rounded bg-white/[0.05] flex-1" />
                <div className="h-3 w-12 rounded bg-primary/10" />
              </div>
            ))}
          </div>
          {/* Right panel */}
          <div className="flex-1 rounded-lg border border-white/[0.04] bg-white/[0.01] p-3 flex flex-col gap-2">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-10 rounded bg-white/[0.02] border border-white/[0.03] animate-pulse" style={{ animationDelay: `${2 + i * 0.5}s`, animationDuration: '4s' }} />
            ))}
          </div>
        </div>
      </div>
    </div>
    {/* Incoming call notification overlay */}
    <div className="absolute top-4 right-4 w-64 animate-[slideInRight_0.5s_ease-out_2s_both]">
      <div className="rounded-xl bg-[#1a1a2e]/90 backdrop-blur-xl border border-primary/20 p-3 shadow-lg shadow-primary/10">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-green-500/20 flex items-center justify-center">
            <Phone className="w-4 h-4 text-green-400" />
          </div>
          <div className="flex-1">
            <div className="text-xs text-white/80 font-medium">Incoming Call</div>
            <div className="text-[10px] text-white/50">Sarah Johnson — Acme Corp</div>
          </div>
        </div>
      </div>
    </div>
    {/* Ambient glow */}
    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[60%] h-[60%] bg-primary/[0.03] rounded-full blur-[80px] pointer-events-none" />
  </div>
);

const CallDemoAnimation = () => (
  <div className="absolute inset-0 bg-[#050508] flex flex-col items-center pt-12 px-4">
    {/* Caller info */}
    <div className="animate-[fadeIn_0.5s_ease-out_0.5s_both] text-center mb-6">
      <div className="w-14 h-14 rounded-full bg-gradient-to-br from-primary/30 to-primary/10 mx-auto mb-2 flex items-center justify-center">
        <span className="text-lg font-semibold text-white/80">SJ</span>
      </div>
      <div className="text-sm font-medium text-white/90">Sarah Johnson</div>
      <div className="text-xs text-white/50">Acme Corp — 0:42</div>
    </div>
    {/* Transcript */}
    <div className="w-full flex-1 flex flex-col gap-2 overflow-hidden px-1">
      {[
        { text: "Hi, I'd like to schedule a consultation", align: "left", delay: "1s" },
        { text: "Of course! I'd be happy to help you with that. What day works best?", align: "right", delay: "2s" },
        { text: "How about Thursday afternoon?", align: "left", delay: "3.5s" },
        { text: "Perfect — I have 2pm and 4pm open. Which do you prefer?", align: "right", delay: "5s" },
      ].map((msg, i) => (
        <div key={i} className={`flex ${msg.align === "right" ? "justify-end" : "justify-start"} animate-[fadeIn_0.4s_ease-out_both]`} style={{ animationDelay: msg.delay }}>
          <div className={`max-w-[75%] rounded-2xl px-3 py-2 text-[10px] leading-relaxed ${msg.align === "right" ? "bg-primary/20 text-white/80" : "bg-white/[0.06] text-white/70"}`}>
            {msg.text}
          </div>
        </div>
      ))}
    </div>
    {/* Call controls */}
    <div className="flex gap-4 py-6 animate-[fadeIn_0.5s_ease-out_0.3s_both]">
      {[
        { label: "Mute", color: "bg-white/[0.08]" },
        { label: "Hold", color: "bg-white/[0.08]" },
        { label: "End", color: "bg-red-500/20" },
      ].map((btn) => (
        <div key={btn.label} className={`w-12 h-12 rounded-full ${btn.color} flex items-center justify-center`}>
          <span className="text-[8px] text-white/50">{btn.label}</span>
        </div>
      ))}
    </div>
  </div>
);

const WidgetDemoAnimation = () => (
  <div className="absolute inset-0 bg-[#0a0a0f]">
    {/* Fake website content */}
    <div className="p-6 md:p-12">
      <div className="h-4 w-32 bg-white/[0.04] rounded mb-8" />
      <div className="h-8 w-3/4 bg-white/[0.03] rounded mb-3" />
      <div className="h-8 w-1/2 bg-white/[0.03] rounded mb-6" />
      <div className="h-4 w-2/3 bg-white/[0.02] rounded mb-2" />
      <div className="h-4 w-1/2 bg-white/[0.02] rounded" />
    </div>
    {/* Chat widget */}
    <div className="absolute bottom-4 right-4 w-72 animate-[slideUp_0.4s_ease-out_1s_both]">
      <div className="rounded-2xl bg-[#111118] border border-white/[0.08] shadow-2xl shadow-black/60 overflow-hidden">
        {/* Widget header */}
        <div className="bg-primary/10 px-4 py-3 border-b border-white/[0.06]">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            <span className="text-xs font-medium text-white/80">Agent Online</span>
          </div>
        </div>
        {/* Messages */}
        <div className="p-3 flex flex-col gap-2 min-h-[140px]">
          <div className="animate-[fadeIn_0.3s_ease-out_1.5s_both]">
            <div className="bg-white/[0.05] rounded-xl rounded-tl-sm px-3 py-2 text-[10px] text-white/70 max-w-[85%]">
              Hi! How can I help you today?
            </div>
          </div>
          <div className="flex justify-end animate-[fadeIn_0.3s_ease-out_2.5s_both]">
            <div className="bg-primary/20 rounded-xl rounded-tr-sm px-3 py-2 text-[10px] text-white/80 max-w-[85%]">
              Can I book an appointment for Tuesday?
            </div>
          </div>
          <div className="animate-[fadeIn_0.3s_ease-out_3.5s_both]">
            <div className="bg-white/[0.05] rounded-xl rounded-tl-sm px-3 py-2 text-[10px] text-white/70 max-w-[85%]">
              Absolutely! I have 10am and 2pm open. Which works for you?
            </div>
          </div>
        </div>
        {/* Input */}
        <div className="px-3 pb-3">
          <div className="h-8 rounded-lg bg-white/[0.04] border border-white/[0.06] flex items-center px-3">
            <span className="text-[10px] text-white/20">Type a message...</span>
          </div>
        </div>
      </div>
    </div>
  </div>
);

const DashboardConvergenceAnimation = () => (
  <div className="absolute inset-0 bg-[#050508] overflow-hidden">
    {/* Four convergence events */}
    <div className="absolute inset-0 grid grid-cols-2 grid-rows-2 gap-3 p-6">
      {/* Call notification */}
      <div className="rounded-xl border border-white/[0.04] bg-white/[0.01] p-4 animate-[fadeIn_0.5s_ease-out_0.5s_both]">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-6 h-6 rounded-full bg-green-500/20 flex items-center justify-center">
            <Phone className="w-3 h-3 text-green-400" />
          </div>
          <span className="text-xs text-white/60 font-medium">New Call</span>
        </div>
        <div className="h-3 w-3/4 bg-white/[0.04] rounded mb-2" />
        <div className="h-3 w-1/2 bg-white/[0.03] rounded" />
      </div>
      {/* New contact */}
      <div className="rounded-xl border border-white/[0.04] bg-white/[0.01] p-4 animate-[fadeIn_0.5s_ease-out_1s_both]">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center">
            <span className="text-[8px] text-blue-400 font-bold">+</span>
          </div>
          <span className="text-xs text-white/60 font-medium">Contact Created</span>
        </div>
        <div className="h-3 w-2/3 bg-white/[0.04] rounded mb-2" />
        <div className="h-3 w-1/3 bg-primary/10 rounded" />
      </div>
      {/* Task created */}
      <div className="rounded-xl border border-white/[0.04] bg-white/[0.01] p-4 animate-[fadeIn_0.5s_ease-out_1.5s_both]">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-6 h-6 rounded-full bg-amber-500/20 flex items-center justify-center">
            <Sparkles className="w-3 h-3 text-amber-400" />
          </div>
          <span className="text-xs text-white/60 font-medium">Task Auto-Created</span>
        </div>
        <div className="h-3 w-full bg-white/[0.04] rounded mb-2" />
        <div className="h-3 w-2/3 bg-white/[0.03] rounded" />
      </div>
      {/* Calendar event */}
      <div className="rounded-xl border border-white/[0.04] bg-white/[0.01] p-4 animate-[fadeIn_0.5s_ease-out_2s_both]">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-6 h-6 rounded-full bg-violet-500/20 flex items-center justify-center">
            <span className="text-[8px] text-violet-400 font-bold">📅</span>
          </div>
          <span className="text-xs text-white/60 font-medium">Meeting Booked</span>
        </div>
        <div className="h-3 w-3/4 bg-white/[0.04] rounded mb-2" />
        <div className="h-3 w-1/2 bg-violet-500/10 rounded" />
      </div>
    </div>
    {/* Connection lines (converging to center) */}
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
      <div className="w-16 h-16 rounded-full bg-primary/[0.08] border border-primary/20 animate-pulse flex items-center justify-center" style={{ animationDuration: '2s' }}>
        <LayoutDashboard className="w-6 h-6 text-primary/40" />
      </div>
    </div>
    {/* Ambient glow */}
    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[40%] h-[40%] bg-primary/[0.04] rounded-full blur-[60px] pointer-events-none" />
  </div>
);

// ─── Section component ────────────────────────────────────────────
const Section = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => {
  const { ref, visible } = useScrollReveal();
  return (
    <div
      ref={ref}
      className={`transition-all duration-1000 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-10"} ${className}`}
    >
      {children}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════
// PAGE
// ═══════════════════════════════════════════════════════════════════
const MyLifeHero = () => {
  const handleCTA = () => {
    window.dispatchEvent(new CustomEvent("open-trial-signup"));
  };

  return (
    <div className="min-h-screen bg-[#171717] text-white flex flex-col selection:bg-primary/30">

      {/* ─── Minimal Nav ───────────────────────────────────────── */}
      <nav className="fixed top-0 inset-x-0 z-50 bg-black/80 border-b border-[#2e2e2e]/50" style={{ backdropFilter: 'blur(24px) saturate(1.8)' }}>
        <div className="max-w-6xl mx-auto flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2.5">
            <BrandSymbol size={28} color="#ffffff" />
            <span className="text-lg font-bold tracking-tight">
              My<span className="text-primary">Life</span>
            </span>
          </div>
          <Button
            onClick={handleCTA}
            className="rounded-full bg-primary hover:bg-primary/90 text-white text-sm font-medium px-5 py-2 h-auto"
          >
            Start Free Trial
          </Button>
        </div>
      </nav>

      {/* ─── Section 1: Hero ───────────────────────────────────── */}
      <section className="relative min-h-screen flex flex-col items-center justify-center px-6 pt-24 pb-16">
        {/* Ambient glow */}
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full bg-primary/[0.04] blur-[150px] pointer-events-none" />

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.8 }}
          className="relative z-10 text-center max-w-4xl mx-auto"
        >
          <h1 className="font-poppins font-bold text-5xl sm:text-6xl md:text-7xl lg:text-[80px] leading-[1.0] tracking-[-0.04em] mb-6">
            Everything.{" "}
            <span className="text-primary">One place.</span>
          </h1>
          <p className="text-lg md:text-xl text-white/50 max-w-xl mx-auto mb-10 leading-relaxed">
            Your calls, tasks, calendar, contacts, and money — managed by AI agents that work for you 24/7.
          </p>
          <Button
            onClick={handleCTA}
            className="rounded-full bg-primary hover:bg-primary/90 text-white text-base font-semibold px-8 py-3 h-auto shadow-lg shadow-primary/20"
          >
            Try it free
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </motion.div>

        {/* Hero video slot */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.6, duration: 1 }}
          className="relative z-10 mt-16 w-full max-w-4xl mx-auto"
        >
          <div className="rounded-2xl md:rounded-3xl overflow-hidden border border-white/[0.06] shadow-2xl shadow-black/80">
            {/* Replace with hero video: product dashboard in action */}
            <div className="relative aspect-video bg-gradient-to-br from-[#0a0a0a] to-[#111]">
              {/* VIDEO SLOT: Drop hero demo video here */}
              {/* <video src="/videos/mylife-hero-demo.mp4" autoPlay muted loop playsInline className="absolute inset-0 w-full h-full object-cover" /> */}
              <HeroDemoAnimation />
            </div>
          </div>
        </motion.div>

        {/* Scroll hint */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2, duration: 1 }}
          className="mt-16"
        >
          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
            className="flex flex-col items-center gap-2 text-white/20"
          >
            <span className="text-xs uppercase tracking-[0.2em]">Scroll</span>
            <ArrowRight className="w-4 h-4 rotate-90" />
          </motion.div>
        </motion.div>
      </section>

      {/* ─── Section 2: Call Handling ──────────────────────────── */}
      <section className="px-6 py-24 md:py-36">
        <Section>
          <div className="max-w-6xl mx-auto flex flex-col lg:flex-row items-center gap-16">
            <div className="lg:w-5/12 text-center lg:text-left">
              <h2 className="font-poppins font-bold text-3xl md:text-5xl lg:text-[56px] leading-[1.08] tracking-[-0.03em] mb-6">
                Your calls.{" "}
                <span className="text-primary">Answered.</span>
              </h2>
              <p className="text-lg text-white/50 leading-relaxed max-w-md">
                Your AI agent picks up, understands the caller, handles the conversation, and gives you a full summary. You never miss another call.
              </p>
            </div>
            <div className="lg:w-7/12 flex justify-center relative">
              {/* Ambient glow behind phone */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[500px] bg-primary/[0.06] rounded-full blur-[100px] pointer-events-none" />
              <IPhoneFrame>
                {/* VIDEO SLOT: Call handling animation */}
                {/* <video src="/videos/mylife-call-demo.mp4" autoPlay muted loop playsInline className="absolute inset-0 w-full h-full object-cover" /> */}
                <CallDemoLive />
              </IPhoneFrame>
            </div>
          </div>
        </Section>
      </section>

      {/* ─── Section 3: Website Widget ────────────────────────── */}
      <section className="px-6 py-24 md:py-36">
        <Section>
          <div className="max-w-6xl mx-auto flex flex-col lg:flex-row-reverse items-center gap-16">
            <div className="lg:w-5/12 text-center lg:text-left">
              <h2 className="font-poppins font-bold text-3xl md:text-5xl lg:text-[56px] leading-[1.08] tracking-[-0.03em] mb-6">
                Your website.{" "}
                <span className="text-primary whitespace-nowrap">Always on.</span>
              </h2>
              <p className="text-lg text-white/50 leading-relaxed max-w-md">
                An agent lives on your site, talks to visitors, answers questions, and books appointments — while you sleep.
              </p>
            </div>
            <div className="lg:w-7/12 relative">
              {/* Ambient glow behind browser */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80%] h-[80%] bg-primary/[0.04] rounded-full blur-[80px] pointer-events-none" />
              <BrowserFrame>
                <WidgetDemoLive />
              </BrowserFrame>
            </div>
          </div>
        </Section>
      </section>

      {/* ─── Section 4: Dashboard ─────────────────────────────── */}
      <section className="px-6 py-24 md:py-36">
        <Section>
          <div className="max-w-5xl mx-auto text-center mb-16">
            <h2 className="font-poppins font-bold text-3xl md:text-5xl lg:text-[56px] leading-[1.08] tracking-[-0.03em] mb-6">
              Everything flows to{" "}
              <span className="text-primary">one place.</span>
            </h2>
            <p className="text-lg text-white/50 max-w-2xl mx-auto leading-relaxed">
              Calls, messages, contacts, tasks, files — all in your dashboard. Nothing falls through the cracks.
            </p>
          </div>
          <div className="max-w-5xl mx-auto relative">
            {/* Ambient glow behind dashboard */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[70%] h-[70%] bg-primary/[0.04] rounded-full blur-[100px] pointer-events-none" />
            <div className="rounded-2xl md:rounded-3xl overflow-hidden border border-white/[0.06] shadow-2xl shadow-black/80 relative">
              <div className="relative aspect-[16/9] bg-gradient-to-br from-[#0a0a0a] to-[#111]">
                {/* VIDEO SLOT: Dashboard convergence animation */}
                {/* <video src="/videos/mylife-dashboard.mp4" autoPlay muted loop playsInline className="absolute inset-0 w-full h-full object-cover" /> */}
                <DashboardConvergenceAnimation />
              </div>
            </div>
          </div>
        </Section>
      </section>

      {/* ─── Section 5: Multiple Spaces ───────────────────────── */}
      <section className="px-6 py-24 md:py-36">
        <Section>
          <div className="max-w-5xl mx-auto text-center mb-16">
            <h2 className="font-poppins font-bold text-3xl md:text-5xl lg:text-[56px] leading-[1.08] tracking-[-0.03em] mb-6">
              One life.{" "}
              <span className="text-primary">Many passions.</span>
            </h2>
            <p className="text-lg text-white/50 max-w-2xl mx-auto leading-relaxed">
              Your business, your side project, your personal life — each with its own agents, its own site, all in one system.
            </p>
          </div>
          {/* Spaces bento grid */}
          <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              { title: "Your Business", desc: "CRM, calls, clients, invoices", color: "from-blue-500/10 to-blue-600/5", border: "border-blue-500/10", accent: "bg-blue-500", items: ["AI Receptionist", "Contact Manager", "Deal Pipeline"] },
              { title: "Your Side Project", desc: "Site, content, community", color: "from-emerald-500/10 to-emerald-600/5", border: "border-emerald-500/10", accent: "bg-emerald-500", items: ["Landing Page", "Email List", "Social Content"] },
              { title: "Your Life", desc: "Tasks, calendar, finances", color: "from-violet-500/10 to-violet-600/5", border: "border-violet-500/10", accent: "bg-violet-500", items: ["Task Manager", "Calendar", "Notes"] },
            ].map((space) => (
              <div
                key={space.title}
                className={`rounded-2xl bg-gradient-to-br ${space.color} border ${space.border} p-8 text-center group hover:scale-[1.02] transition-all duration-500 hover:shadow-lg hover:shadow-black/40`}
              >
                <div className={`w-3 h-3 rounded-full ${space.accent} opacity-40 mx-auto mb-4`} />
                <h3 className="text-lg font-semibold text-white/90 mb-1">{space.title}</h3>
                <p className="text-sm text-white/50 mb-5">{space.desc}</p>
                <div className="space-y-2">
                  {space.items.map((item) => (
                    <div key={item} className="text-xs text-white/25 bg-white/[0.03] rounded-lg py-1.5 px-3">
                      {item}
                    </div>
                  ))}
                </div>
                <div className="mt-5 h-px bg-white/[0.06]" />
                <p className="mt-4 text-xs text-primary/50 group-hover:text-primary/70 transition-colors">Own agent &middot; Own site &middot; Own rules</p>
              </div>
            ))}
          </div>
        </Section>
      </section>

      {/* ─── Section 6: The Offer ─────────────────────────────── */}
      <section className="px-6 py-24 md:py-36">
        <Section>
          <div className="max-w-5xl mx-auto text-center">
            <h2 className="font-poppins font-bold text-3xl md:text-5xl lg:text-[56px] leading-[1.08] tracking-[-0.03em] mb-6">
              We already{" "}
              <span className="text-primary">built yours.</span>
            </h2>
            <p className="text-lg text-white/50 max-w-2xl mx-auto leading-relaxed mb-16">
              Tell us your business name. We build your site, configure your CRM, and deploy your AI agent — before you even sign up.
            </p>

            {/* What you get - visual stack */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-16">
              {[
                { label: "Website", desc: "GEO-optimized, dark mode, mobile-first", icon: Globe },
                { label: "AI Agent", desc: "Answers calls & chats 24/7", icon: Sparkles },
                { label: "CRM", desc: "Contacts, deals, tasks — ready to use", icon: LayoutDashboard },
                { label: "Chat Widget", desc: "Installed on your site, branded", icon: MessageSquare },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-6 text-center group hover:border-primary/20 hover:bg-primary/[0.02] transition-all duration-500">
                  <item.icon className="w-8 h-8 text-primary/40 mx-auto mb-3 group-hover:text-primary/60 transition-colors" />
                  <h3 className="text-sm font-semibold text-white/80 mb-1">{item.label}</h3>
                  <p className="text-xs text-white/30 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>

            {/* Pricing */}
            <div className="rounded-2xl border border-primary/10 bg-primary/[0.02] p-8 md:p-12 max-w-lg mx-auto mb-12">
              <p className="text-xs text-primary/60 uppercase tracking-[0.2em] mb-4">Everything included</p>
              <div className="flex items-baseline justify-center gap-1 mb-2">
                <span className="text-5xl md:text-6xl font-bold text-white">$199</span>
                <span className="text-lg text-white/30">/mo</span>
              </div>
              <p className="text-white/30 text-sm mb-8">Free for 14 days &middot; No setup fees &middot; Cancel anytime</p>
              <Button
                onClick={handleCTA}
                className="rounded-full bg-primary hover:bg-primary/90 text-white text-base font-semibold px-10 py-3 h-auto shadow-lg shadow-primary/20 w-full md:w-auto"
              >
                Start free trial
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </div>
        </Section>
      </section>

      {/* ─── Section 7: Trust ─────────────────────────────────── */}
      <section className="px-6 py-16">
        <Section>
          <div className="max-w-4xl mx-auto">
            <div className="flex flex-wrap items-center justify-center gap-8 md:gap-16 text-white/20 text-sm">
              {["No contracts", "Cancel anytime", "14-day free trial", "SOC 2 compliant", "99.9% uptime"].map((item) => (
                <span key={item} className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary/40" />
                  {item}
                </span>
              ))}
            </div>
          </div>
        </Section>
      </section>

      {/* ─── Section 8: Final CTA ─────────────────────────────── */}
      <section className="px-6 py-24 md:py-36">
        <Section>
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="font-poppins font-bold text-3xl md:text-5xl lg:text-[64px] leading-[1.08] tracking-[-0.03em] mb-8">
              What will{" "}
              <span className="text-primary">you</span>{" "}
              build?
            </h2>
            <Button
              onClick={handleCTA}
              size="lg"
              className="rounded-full bg-primary hover:bg-primary/90 text-white text-lg font-semibold px-10 py-4 h-auto shadow-lg shadow-primary/20"
            >
              Get started
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </div>
        </Section>
      </section>

      {/* ─── Footer ───────────────────────────────────────────── */}
      <footer className="border-t border-white/[0.06] px-6 py-8">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <BrandSymbol size={20} color="#ffffff" />
            <span className="text-sm text-white/50">MyLife &middot; Powered by Natyv.AI</span>
          </div>
          <div className="flex gap-6 text-sm text-white/30">
            <a href="/privacy" className="hover:text-white/60 transition-colors">Privacy</a>
            <a href="/terms" className="hover:text-white/60 transition-colors">Terms</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default MyLifeHero;
