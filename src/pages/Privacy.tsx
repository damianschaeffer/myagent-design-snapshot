import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTheme } from "next-themes";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Shield, Lock, Home, EyeOff, Settings2, CheckCircle, Mail, Download, Trash2, PenLine, HelpCircle, BellOff, FileSearch, Phone, Building2, Target, MessageSquareText, StickyNote, Mic } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import partnerGemini from "@/assets/partner-gemini.svg";
import partnerSupabase from "@/assets/partner-supabase.svg";
// partnerTwilio import removed — migrated to Telnyx (no logo asset yet)
const protectionItems = [
  {
    icon: Lock,
    title: "Encryption at Rest",
    description: "All data encrypted with AES-256. Even if our systems were breached, your data would be unreadable without your encryption keys.",
    color: "#2563EB",
  },
  {
    icon: Home,
    title: "Complete Isolation",
    description: "Row-Level Security (RLS) ensures Client A can never access Client B's data. Ever. Your secrets stay yours.",
    color: "#DC2626",
  },
  {
    icon: EyeOff,
    title: "Minimal Human Access",
    description: "Your account operator may access conversation data for quality assurance and escalations. We never sell or share your data with third parties.",
    color: "#9333EA",
  },
  {
    icon: Settings2,
    title: "Your Control",
    description: "Export your data anytime. Delete your account and all memories disappear. No questions asked.",
    color: "#EA580C",
  },
  {
    icon: CheckCircle,
    title: "Compliance Focused",
    description: "Built to meet GDPR and CCPA standards. We follow industry best practices for data protection and privacy.",
    color: "#16A34A",
  },
];

const dataItems = [
  { data: "Phone number", why: "To answer your business calls", protection: "Encrypted", icon: Phone, color: "#2563EB" },
  { data: "Business name", why: "Personalize your agent's identity", protection: "Isolated", icon: Building2, color: "#9333EA" },
  { data: "Goals & challenges", why: "Train your agent to help you best", protection: "Private", icon: Target, color: "#EA580C" },
  { data: "Call transcripts", why: "Remember context for future calls", protection: "Encrypted", icon: MessageSquareText, color: "#DC2626" },
  { data: "Customer notes", why: "Provide better service over time", protection: "Encrypted", icon: StickyNote, color: "#0891B2" },
  { data: "Phone recordings", why: "Quality assurance (optional)", protection: "You control", icon: Mic, color: "#16A34A" },
];

const partners = [
  { name: "Google Gemini", logoLight: partnerGemini, logoDark: partnerGemini, description: "Powers your agent's AI conversations. Your data is processed securely and not used to train Google's models.", color: "#9333EA", showName: false },
  { name: "Supabase", logoLight: partnerSupabase, logoDark: partnerSupabase, description: "Your database, encrypted and isolated. RLS ensures complete data separation.", color: "#16A34A", showName: true },
  { name: "Telnyx", logoLight: null as any, logoDark: null as any, description: "Handles phone calls and SMS. Phone numbers encrypted, call audio processed in real-time and not stored by Telnyx.", color: "#00C08B", showName: true },
];

const rights = [
  { title: "Export Your Data", description: "Download everything anytime — memories, transcripts, settings.", icon: Download, color: "#2563EB" },
  { title: "Delete Everything", description: "One click deletes your account and all memories. Gone forever.", icon: Trash2, color: "#DC2626" },
  { title: "Correct Information", description: "Update inaccurate details anytime in your settings.", icon: PenLine, color: "#9333EA" },
  { title: "Ask Questions", description: "Get answers about how your data is used. We're transparent.", icon: HelpCircle, color: "#EA580C" },
  { title: "Opt-Out", description: "Disable non-essential processing anytime.", icon: BellOff, color: "#0891B2" },
  { title: "Request Access", description: "Get a copy of all data we hold about you within 30 days.", icon: FileSearch, color: "#16A34A" },
];

const sectionVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: { y: 0, opacity: 1 },
};

const heroSubtitles = [
  "We protect your data with enterprise-grade security.",
  "Your agent, your rules, your data.",
];

const Privacy = () => {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const [subtitleIndex, setSubtitleIndex] = React.useState(0);

  React.useEffect(() => {
    const interval = setInterval(() => {
      setSubtitleIndex((prev) => (prev + 1) % heroSubtitles.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />

      <main className="flex-1">
        {/* Hero */}
        <section className="px-4 py-16 md:py-24 text-center">
          <div className="max-w-3xl mx-auto">
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.6 }}
              className="flex flex-col items-center"
            >
              <div className="w-16 h-16 rounded-2xl bg-[#2563EB] flex items-center justify-center mb-6 shadow-lg">
                <Shield className="w-8 h-8 text-white" />
              </div>
              <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold gradient-text leading-relaxed mb-4">
                Your Trust Is Our Foundation
              </h1>
              <div className="min-h-[2rem] relative w-full max-w-2xl mx-auto">
                <AnimatePresence mode="wait">
                  <motion.p
                    key={subtitleIndex}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.5 }}
                    className="text-xl text-muted-foreground absolute inset-0 flex items-center justify-center"
                  >
                    {heroSubtitles[subtitleIndex]}
                  </motion.p>
                </AnimatePresence>
              </div>
            </motion.div>
          </div>
        </section>

        <div className="container mx-auto max-w-6xl px-4 pb-16 space-y-20">
          {/* Your Data Belongs to You */}
          <motion.section
            variants={sectionVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-4 text-center">
              Your Data Belongs to You
            </h2>
            <div className="bg-card border border-border rounded-xl p-6 md:p-8 shadow-md" style={{ borderTopWidth: '4px', borderTopColor: '#2563EB' }}>
              <blockquote className="border-l-4 border-primary pl-4 italic text-muted-foreground mb-4 text-base">
                "Your agent works for you. Your data stays in your space, encrypted and isolated.
                We only access what's needed to keep your agent running at its best."
              </blockquote>
              <p className="text-muted-foreground leading-relaxed text-base">
                We built My Agent AI differently. Your data lives in YOUR space, encrypted and isolated
                with row-level security. Your account operator may access conversation data for quality
                assurance and to handle escalations your agent can't resolve alone — just like any
                professional service. We never sell your data or use it to train models for other customers.
              </p>
            </div>
          </motion.section>

           {/* How We Protect You */}
           <motion.section
             variants={sectionVariants}
             initial="hidden"
             whileInView="visible"
             viewport={{ once: true }}
             transition={{ duration: 0.5, delay: 0.1 }}
           >
              <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-4 text-center">
                How We Protect You
             </h2>
             {/* Desktop: 5 columns */}
             <div className="hidden sm:grid sm:grid-cols-5 gap-3">
               {protectionItems.map((item) => {
                 const Icon = item.icon;
                 return (
                   <div
                     key={item.title}
                      className="relative px-3 py-4 bg-card border border-border rounded-xl shadow-md hover:shadow-xl transition-shadow duration-300 flex flex-col items-center text-center"
                     style={{ borderTopWidth: '4px', borderTopColor: item.color }}
                   >
                     <div
                       className="w-12 h-12 rounded-lg flex items-center justify-center mb-4"
                       style={{ backgroundColor: item.color }}
                     >
                       <Icon className="w-6 h-6 text-white" />
                     </div>
                     <h4 className="font-bold text-lg text-foreground mb-2">{item.title}</h4>
                     <p className="text-sm text-muted-foreground leading-relaxed">{item.description}</p>
                   </div>
                 );
               })}
             </div>
             {/* Mobile: horizontal scroll carousel */}
             <div className="sm:hidden flex gap-3 overflow-x-auto snap-x snap-mandatory pb-2 -mx-4 px-4 scrollbar-hide">
               {protectionItems.map((item) => {
                 const Icon = item.icon;
                 return (
                   <div
                     key={item.title}
                     className="relative p-5 bg-card border border-border rounded-xl shadow-md hover:shadow-xl transition-shadow duration-300 flex flex-col items-center text-center snap-start flex-shrink-0 w-[75vw]"
                     style={{ borderTopWidth: '4px', borderTopColor: item.color }}
                   >
                     <div
                       className="w-12 h-12 rounded-lg flex items-center justify-center mb-4"
                       style={{ backgroundColor: item.color }}
                     >
                       <Icon className="w-6 h-6 text-white" />
                     </div>
                     <h4 className="font-bold text-lg text-foreground mb-2">{item.title}</h4>
                     <p className="text-sm text-muted-foreground leading-relaxed">{item.description}</p>
                   </div>
                 );
               })}
             </div>
           </motion.section>

           {/* What We Collect & Why */}
           <motion.section
             variants={sectionVariants}
             initial="hidden"
             whileInView="visible"
             viewport={{ once: true }}
             transition={{ duration: 0.5, delay: 0.1 }}
           >
              <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-4 text-center">
                What We Collect & Why
             </h2>
             <div className="hidden sm:grid sm:grid-cols-6 gap-3">
               {dataItems.map((item) => {
                 const Icon = item.icon;
                 return (
                   <div
                     key={item.data}
                      className="relative px-3 py-4 bg-card border border-border rounded-xl shadow-md hover:shadow-xl transition-shadow duration-300 flex flex-col items-center text-center"
                     style={{ borderTopWidth: '4px', borderTopColor: item.color }}
                   >
                     <div
                       className="w-12 h-12 rounded-lg flex items-center justify-center mb-4"
                       style={{ backgroundColor: item.color }}
                     >
                       <Icon className="w-6 h-6 text-white" />
                     </div>
                     <h4 className="font-bold text-lg text-foreground mb-2">{item.data}</h4>
                     <p className="text-sm text-muted-foreground leading-relaxed mb-3">{item.why}</p>
                     <span
                       className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium"
                       style={{ backgroundColor: `${item.color}15`, color: item.color }}
                     >
                       <Lock className="w-2.5 h-2.5" />
                       {item.protection}
                     </span>
                   </div>
                 );
               })}
             </div>
             {/* Mobile: horizontal scroll carousel */}
             <div className="sm:hidden flex gap-3 overflow-x-auto snap-x snap-mandatory pb-2 -mx-4 px-4 scrollbar-hide">
               {dataItems.map((item) => {
                 const Icon = item.icon;
                 return (
                   <div
                     key={item.data}
                     className="relative p-5 bg-card border border-border rounded-xl shadow-md hover:shadow-xl transition-shadow duration-300 flex flex-col items-center text-center snap-start flex-shrink-0 w-[75vw]"
                     style={{ borderTopWidth: '4px', borderTopColor: item.color }}
                   >
                     <div
                       className="w-12 h-12 rounded-lg flex items-center justify-center mb-4"
                       style={{ backgroundColor: item.color }}
                     >
                       <Icon className="w-6 h-6 text-white" />
                     </div>
                     <h4 className="font-bold text-lg text-foreground mb-2">{item.data}</h4>
                     <p className="text-sm text-muted-foreground leading-relaxed mb-3">{item.why}</p>
                     <span
                       className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium"
                       style={{ backgroundColor: `${item.color}15`, color: item.color }}
                     >
                       <Lock className="w-2.5 h-2.5" />
                       {item.protection}
                     </span>
                   </div>
                 );
               })}
             </div>
           </motion.section>

            {/* Your Rights */}
            <motion.section
              variants={sectionVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-4 text-center">
                Your Rights
              </h2>
              <div className="hidden sm:grid sm:grid-cols-6 gap-3">
                {rights.map((r) => {
                  const Icon = r.icon;
                  return (
                    <div
                      key={r.title}
                      className="relative px-3 py-4 bg-card border border-border rounded-xl shadow-md hover:shadow-xl transition-shadow duration-300 flex flex-col items-center text-center"
                      style={{ borderTopWidth: '4px', borderTopColor: r.color }}
                    >
                      <div
                        className="w-12 h-12 rounded-lg flex items-center justify-center mb-4"
                        style={{ backgroundColor: r.color }}
                      >
                        <Icon className="w-6 h-6 text-white" />
                      </div>
                      <h4 className="font-bold text-lg text-foreground mb-2">{r.title}</h4>
                      <p className="text-sm text-muted-foreground leading-relaxed">{r.description}</p>
                    </div>
                  );
                })}
              </div>
              {/* Mobile: horizontal scroll carousel */}
              <div className="sm:hidden flex gap-3 overflow-x-auto snap-x snap-mandatory pb-2 -mx-4 px-4 scrollbar-hide">
                {rights.map((r) => {
                  const Icon = r.icon;
                  return (
                    <div
                      key={r.title}
                      className="relative p-5 bg-card border border-border rounded-xl shadow-md hover:shadow-xl transition-shadow duration-300 flex flex-col items-center text-center snap-start flex-shrink-0 w-[75vw]"
                      style={{ borderTopWidth: '4px', borderTopColor: r.color }}
                    >
                      <div
                        className="w-12 h-12 rounded-lg flex items-center justify-center mb-4"
                        style={{ backgroundColor: r.color }}
                      >
                        <Icon className="w-6 h-6 text-white" />
                      </div>
                      <h4 className="font-bold text-lg text-foreground mb-2">{r.title}</h4>
                      <p className="text-sm text-muted-foreground leading-relaxed">{r.description}</p>
                    </div>
                  );
                })}
              </div>
            </motion.section>

           {/* Trusted Partners */}
           <motion.section
             variants={sectionVariants}
             initial="hidden"
             whileInView="visible"
             viewport={{ once: true }}
             transition={{ duration: 0.5, delay: 0.1 }}
           >
              <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-2 text-center">
                Trusted Partners Only
             </h2>
             <p className="text-sm text-muted-foreground mb-4 text-center">
               We use industry-leading services to operate. We carefully selected partners with strong 
               privacy practices and never share your data for their marketing purposes.
             </p>
              <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
                {partners.map((p) => (
                  <div
                    key={p.name}
                    className="relative px-3 py-4 bg-card border border-border rounded-xl shadow-md hover:shadow-xl transition-shadow duration-300 flex flex-col items-center text-center"
                    style={{ borderTopWidth: '4px', borderTopColor: p.color }}
                  >
                    {/* Logo - show icon + text side by side, or just name if no logo */}
                    {p.showName ? (
                      <div className="flex items-center gap-2 h-12 mb-4">
                        {(isDark ? p.logoDark : p.logoLight) && (
                          <img src={isDark ? p.logoDark : p.logoLight} alt={p.name} className="h-8 w-auto object-contain" loading="lazy" />
                        )}
                        <span className="text-2xl font-bold text-foreground">{p.name}</span>
                      </div>
                    ) : (
                      <div className="h-12 flex items-center justify-center mb-4">
                        <img
                          src={isDark ? p.logoDark : p.logoLight}
                          alt={p.name}
                          className="h-10 object-contain w-auto" loading="lazy"
                        />
                      </div>
                    )}
                    <p className="text-sm text-muted-foreground leading-relaxed">{p.description}</p>
                  </div>
                ))}
              </div>
           </motion.section>

          {/* SMS Messaging & Data Sharing Disclosure */}
          <motion.section
            variants={sectionVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-4 text-center">
              SMS Messaging & Data Sharing
            </h2>
            <div className="bg-card border border-border rounded-xl p-6 md:p-8 shadow-md space-y-4" style={{ borderTopWidth: '4px', borderTopColor: '#2563EB' }}>
              <p className="text-muted-foreground leading-relaxed text-base">
                When you create a MyAgent AI account, you may provide your phone number to receive transactional 
                SMS messages related to your account setup, including call forwarding codes, agent configuration 
                links, and service notifications from <strong className="text-foreground">MyAgent AI (Natyv Ventures LLC)</strong>.
              </p>
              <div className="bg-muted/50 border border-border rounded-lg p-4">
                <p className="text-sm font-semibold text-foreground mb-2">📋 SMS Opt-In Data Protection</p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  All the above categories exclude text messaging originator opt-in data and consent; 
                  this information will not be shared with any third parties. We do not sell, rent, 
                  or share your SMS opt-in consent data, phone number, or messaging preferences with 
                  any third parties or affiliates for marketing or promotional purposes.
                </p>
              </div>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex gap-2">
                  <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                  <span><strong className="text-foreground">Message frequency:</strong> Varies, typically 1–5 messages during initial account setup</span>
                </li>
                <li className="flex gap-2">
                  <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                  <span><strong className="text-foreground">Message & data rates</strong> may apply depending on your mobile plan</span>
                </li>
                <li className="flex gap-2">
                  <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Reply <strong className="text-foreground">STOP</strong> to any message to opt out at any time</span>
                </li>
                <li className="flex gap-2">
                  <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Reply <strong className="text-foreground">HELP</strong> for assistance or contact <a href="mailto:hello@get-myagent.com" className="text-primary hover:underline">hello@get-myagent.com</a></span>
                </li>
                <li className="flex gap-2">
                  <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Carriers are not liable for any delayed or undelivered messages</span>
                </li>
              </ul>
            </div>
          </motion.section>

          {/* Google Account Data */}
          <motion.section
            variants={sectionVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-4 text-center">
              Google Account Data
            </h2>
            <div className="bg-card border border-border rounded-xl p-6 md:p-8 shadow-md space-y-4" style={{ borderTopWidth: '4px', borderTopColor: '#4285F4' }}>
              <p className="text-muted-foreground leading-relaxed text-base">
                When you connect your Google account to MyAgent AI, you authorize your AI agent to access specific
                Google services on your behalf. We request only the permissions needed for your agent to function,
                and you can revoke access at any time from your{' '}
                <a href="https://myaccount.google.com/permissions" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Google Account settings</a>.
              </p>

              <div className="space-y-3">
                <h4 className="font-semibold text-foreground">What We Access & Why</h4>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li className="flex gap-2">
                    <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                    <span><strong className="text-foreground">Google Calendar (read & write):</strong> Your agent checks your schedule to provide daily briefings, meeting prep, and availability. It can create events when you ask (e.g., "schedule a call with Sarah on Thursday").</span>
                  </li>
                  <li className="flex gap-2">
                    <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                    <span><strong className="text-foreground">Google Contacts (read only):</strong> Your agent reads your contacts to recognize callers, personalize interactions, and provide context about people you interact with. We never modify your contacts.</span>
                  </li>
                  <li className="flex gap-2">
                    <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                    <span><strong className="text-foreground">Google Drive (selected files only):</strong> When you choose to share files with your agent, it can read those specific documents to answer your questions or extract information. We only access files you explicitly select — never your entire Drive.</span>
                  </li>
                </ul>
              </div>

              <div className="space-y-3">
                <h4 className="font-semibold text-foreground">How We Protect Your Google Data</h4>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li className="flex gap-2">
                    <Lock className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
                    <span>Google data is processed in real-time to serve your agent and is not stored permanently beyond what is needed for your LifeOS workspace (e.g., synced calendar events).</span>
                  </li>
                  <li className="flex gap-2">
                    <Lock className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
                    <span>We never use your Google data to train AI models, sell to third parties, or serve advertising.</span>
                  </li>
                  <li className="flex gap-2">
                    <Lock className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
                    <span>OAuth tokens are encrypted at rest and never exposed to other users or systems.</span>
                  </li>
                  <li className="flex gap-2">
                    <Lock className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
                    <span>You can disconnect your Google account at any time from your LifeOS Settings page, which immediately revokes all access.</span>
                  </li>
                </ul>
              </div>

              <div className="bg-muted/50 border border-border rounded-lg p-4">
                <p className="text-sm font-semibold text-foreground mb-2">Google API Services User Data Policy</p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  MyAgent AI's use and transfer to any other app of information received from Google APIs will adhere to the{' '}
                  <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Google API Services User Data Policy</a>,
                  including the Limited Use requirements.
                </p>
              </div>
            </div>
          </motion.section>

          {/* FAQ Link */}
          <motion.section
            variants={sectionVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-center"
          >
            <div className="p-8 md:p-10 bg-card border border-border rounded-xl" style={{ borderTopWidth: '4px', borderTopColor: '#06B6D4' }}>
              <HelpCircle className="w-10 h-10 text-cyan-400 mx-auto mb-3" />
              <h3 className="text-xl font-bold text-foreground mb-2">Have Questions?</h3>
              <p className="text-sm text-muted-foreground mb-5 max-w-md mx-auto">
                Straight answers about conversation privacy, data access, escalations, and more — written in plain English, not legal jargon.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <Link to="/faq">
                  <Button className="btn-gradient gap-2">
                    <HelpCircle className="w-4 h-4" />
                    Read Our FAQ
                  </Button>
                </Link>
                <Link to="/contact">
                  <Button variant="outline" className="gap-2">
                    <Mail className="w-4 h-4" />
                    Contact Privacy Team
                  </Button>
                </Link>
              </div>
            </div>
          </motion.section>

          <p className="text-center text-xs text-muted-foreground">
            My Agent AI (Natyv Ventures LLC) — Your trust is our foundation · Last updated: April 8, 2026 · GDPR Compliant · CCPA Compliant
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Privacy;
