import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import {
  HelpCircle,
  ChevronDown,
  Shield,
  MessageCircle,
  Eye,
  Trash2,
  AlertTriangle,
  Lock,
  Brain,
  Phone,
  Users,
} from "lucide-react";

interface FAQItem {
  question: string;
  answer: string;
  icon: typeof Shield;
  iconColor: string;
}

const privacyFaqs: FAQItem[] = [
  {
    question: "Can my account owner read my conversations with my agent?",
    answer: `Here's the honest answer: yes, technically they can. Your conversations are stored so your agent can learn and improve over time. The account owner has access to conversation data for quality assurance, training, and handling escalations when your agent can't resolve something on its own.

That said — nobody is sitting there reading your transcripts for fun. The system automatically extracts structured insights (like "this person prefers email over phone calls") without anyone needing to read through every word you said. The raw transcripts exist mostly for debugging and quality improvement.

Think of it like a call center: calls are recorded, supervisors can listen, but they're not listening to every single call. They review when something goes wrong or to improve training.`,
    icon: Eye,
    iconColor: "#3B82F6",
  },
  {
    question: "Is it safe to talk to my agent about personal stuff?",
    answer: `Your agent is designed to be helpful, and part of being helpful is understanding you as a person — your preferences, your frustrations, your goals. That's how it gets better at its job.

We'd encourage you to share what's relevant and useful. If knowing you're stressed about a deadline helps your agent prioritize differently, that's valuable context. But also be aware that this isn't a private journal — it's a tool that has an operator behind it.

A good rule of thumb: share things you'd tell a trusted assistant at work. They know a lot about your life, they're discreet, but you probably wouldn't share your deepest secrets with them either.`,
    icon: MessageCircle,
    iconColor: "#10B981",
  },
  {
    question: "What happens to my data if I delete my account?",
    answer: `If you delete your account, your conversation history, learned preferences, contacts, tasks, and all personal data are permanently removed. We don't keep shadow copies or hidden backups of your personal information.

Aggregated, anonymized insights (like "80% of users prefer morning reminders") may persist since they can't be traced back to you, but your actual conversations and personal data are gone for good.`,
    icon: Trash2,
    iconColor: "#EF4444",
  },
  {
    question: "Can I delete specific conversations?",
    answer: `Not yet, but this is on our roadmap. We know there are conversations you might want to erase — a bad day, something you said in the heat of the moment, or just a conversation that's no longer relevant.

In the meantime, if there's a specific conversation you need removed, reach out to support and we'll handle it manually.`,
    icon: Trash2,
    iconColor: "#F59E0B",
  },
  {
    question: "Why does the agent need to remember things about me?",
    answer: `Imagine having an assistant who forgets everything about you every single day. "What's your name again? Where do you work? What did we talk about yesterday?" That would be useless.

Your agent remembers things so it can actually be helpful — knowing your contacts, your preferences, your schedule patterns, and what you've asked about before. The more context it has, the less you have to repeat yourself and the better its suggestions get.

You're always in control of what it learns. If it picks up something wrong, you can correct it.`,
    icon: Brain,
    iconColor: "#8B5CF6",
  },
  {
    question: "What about escalations? Will a human see my conversation?",
    answer: `When your agent encounters something it can't handle — a complex request, a complaint, or something that needs human judgment — it escalates to the account operator. That escalation includes the relevant conversation context so the human can actually help.

This is no different from any customer service interaction: when the automated system can't help, a human steps in and can see the conversation history. We think that's better than the alternative, which is starting from scratch every time.

The operator only sees what's needed for the escalation, and they're bound by the same privacy standards as any professional handling customer data.`,
    icon: AlertTriangle,
    iconColor: "#FB923C",
  },
  {
    question: "Is my data encrypted?",
    answer: `Yes. All data is encrypted in transit (TLS/HTTPS) and at rest (AES-256). Your conversations travel over encrypted connections and are stored in encrypted databases.

We use Supabase for our infrastructure, which provides enterprise-grade security including row-level security policies that ensure you can only access your own data — not anyone else's.`,
    icon: Lock,
    iconColor: "#06B6D4",
  },
];

const generalFaqs: FAQItem[] = [
  {
    question: "What exactly does my AI agent do?",
    answer: `Your AI agent handles phone calls, text messages, and tasks on your behalf. It answers calls with your business context, schedules appointments, manages your contacts, and learns from every interaction to get better over time.

Think of it as a tireless assistant that knows your business inside and out, available 24/7, and gets smarter the more you use it.`,
    icon: Phone,
    iconColor: "#2563EB",
  },
  {
    question: "Will callers know they're talking to an AI?",
    answer: `Your agent is designed to sound natural and helpful. Most callers won't notice they're speaking with an AI — and honestly, most don't care as long as they get the help they need.

That said, if a caller directly asks "am I talking to a robot?", your agent will be honest. We believe in transparency, and pretending to be human when directly asked crosses a line.`,
    icon: Users,
    iconColor: "#9333EA",
  },
  {
    question: "How does the agent learn about my business?",
    answer: `During setup, you share your business details — services, pricing, FAQs, common customer questions. Your agent starts with that foundation.

From there, it learns from every call and conversation. When you correct it or provide feedback, those learnings stick. Over time, it handles more and more on its own without needing your input.`,
    icon: Brain,
    iconColor: "#10B981",
  },
  {
    question: "What happens when the agent can't handle something?",
    answer: `Your agent knows its limits. When it encounters something outside its training — a complex complaint, an unusual request, or a situation requiring human judgment — it escalates to you or your team.

You can configure exactly when and how escalations happen: immediately for certain topics, after attempting a resolution, or only when the caller requests a human.`,
    icon: AlertTriangle,
    iconColor: "#EA580C",
  },
];

const sectionVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: { y: 0, opacity: 1 },
};

function FAQAccordion({ items }: { items: FAQItem[] }) {
  const [openIndex, setOpenIndex] = React.useState<number | null>(null);

  return (
    <div className="space-y-2">
      {items.map((faq, i) => {
        const isOpen = openIndex === i;
        const Icon = faq.icon;
        return (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04 }}
            className="bg-card border border-border rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow"
          >
            <button
              onClick={() => setOpenIndex(isOpen ? null : i)}
              className="w-full px-5 py-4 flex items-center gap-3 hover:bg-muted/30 transition-colors text-left"
            >
              <div
                className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                style={{ backgroundColor: `${faq.iconColor}15`, color: faq.iconColor }}
              >
                <Icon className="w-4 h-4" />
              </div>
              <span className="flex-1 text-sm md:text-base font-medium text-foreground">
                {faq.question}
              </span>
              <ChevronDown
                className={`w-4 h-4 text-muted-foreground shrink-0 transition-transform duration-200 ${
                  isOpen ? "rotate-180" : ""
                }`}
              />
            </button>
            <AnimatePresence>
              {isOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="px-5 pb-5 pt-1 border-t border-border">
                    <div className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line pl-12">
                      {faq.answer}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        );
      })}
    </div>
  );
}

const FAQ = () => {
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
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-500 to-teal-600 flex items-center justify-center mb-6 shadow-lg">
                <HelpCircle className="w-8 h-8 text-white" />
              </div>
              <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold gradient-text leading-relaxed mb-4">
                Frequently Asked Questions
              </h1>
              <p className="text-xl text-muted-foreground">
                Straight answers, no corporate jargon.
              </p>
            </motion.div>
          </div>
        </section>

        <div className="container mx-auto max-w-3xl px-4 pb-16 space-y-12">
          {/* Privacy & Data */}
          <motion.section
            variants={sectionVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <div className="flex items-center gap-2 mb-4">
              <Shield className="w-5 h-5 text-blue-400" />
              <h2 className="text-xl md:text-2xl font-bold text-foreground">
                Privacy & Your Data
              </h2>
            </div>
            <p className="text-sm text-muted-foreground mb-4">
              You deserve to know exactly how your data is handled.
            </p>
            <FAQAccordion items={privacyFaqs} />
          </motion.section>

          {/* General */}
          <motion.section
            variants={sectionVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <div className="flex items-center gap-2 mb-4">
              <HelpCircle className="w-5 h-5 text-cyan-400" />
              <h2 className="text-xl md:text-2xl font-bold text-foreground">
                General Questions
              </h2>
            </div>
            <FAQAccordion items={generalFaqs} />
          </motion.section>

          {/* Still have questions */}
          <motion.section
            variants={sectionVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-center"
          >
            <div className="bg-card border border-border rounded-xl p-8">
              <p className="text-sm text-muted-foreground mb-1">
                Still have questions?
              </p>
              <p className="text-sm text-muted-foreground">
                Reach us at{" "}
                <a
                  href="mailto:hello@get-myagent.com"
                  className="text-primary hover:underline font-medium"
                >
                  hello@get-myagent.com
                </a>{" "}
                — we respond within 24 hours.
              </p>
            </div>
          </motion.section>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default FAQ;
