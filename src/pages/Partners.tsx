import { motion } from "framer-motion";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import {
  Share2,
  Gift,
  DollarSign,
  Heart,
  Shield,
  Users,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  Zap,
  Star,
  Crown,
  TrendingUp
} from "lucide-react";

/**
 * FUTURE SUPABASE SCHEMA NOTES:
 * 
 * referrals table:
 * - id: uuid (primary key)
 * - referrer_id: uuid (references auth.users)
 * - referred_id: uuid (references auth.users, nullable until signup complete)
 * - referred_email: text (email of referred user)
 * - status: enum ('pending', 'converted', 'active', 'cancelled')
 * - commission_amount: decimal (accumulated commission)
 * - created_at: timestamp
 * - converted_at: timestamp (nullable)
 * 
 * referral_codes table:
 * - id: uuid (primary key)
 * - user_id: uuid (references auth.users)
 * - code: text (unique referral code)
 * - clicks: integer (default 0)
 * - conversions: integer (default 0)
 * - created_at: timestamp
 * - is_active: boolean (default true)
 * 
 * TODO: Add referral link generation in user dashboard after login
 */

const SHARE_STEPS = [
  {
    icon: Gift,
    title: "You Got Something Amazing",
    description: "We built a free AI-powered business page for you — complete with a smart assistant, SEO optimization, and a professional online presence."
  },
  {
    icon: Share2,
    title: "Share It With a Friend",
    description: "Know another business owner? Just share their name. We'll build one for them too — completely free. No strings, no catch."
  },
  {
    icon: Sparkles,
    title: "You Both Level Up",
    description: "When your friend activates their page, you both unlock premium features — custom domain, priority AI, and more. Everyone wins."
  }
];

const REWARD_TIERS = [
  {
    icon: Star,
    trigger: "Friend views their page",
    reward: "Extended free trial (14 → 21 days)",
    color: "text-primary"
  },
  {
    icon: Zap,
    trigger: "Friend activates their trial",
    reward: "Premium features unlocked for you",
    color: "text-success"
  },
  {
    icon: Crown,
    trigger: "3+ friends activated",
    reward: "VIP status — priority support & early access",
    color: "text-yellow-400"
  }
];

const PARTNER_STEPS = [
  {
    icon: Share2,
    title: "Share Your Link",
    description: "Get your unique partner link from your dashboard and share it with your network."
  },
  {
    icon: Gift,
    title: "They Save 30%",
    description: "Your referral gets 30% off their subscription forever — a permanent discount on every payment."
  },
  {
    icon: DollarSign,
    title: "You Earn 30%",
    description: "Earn 30% recurring commission for the lifetime of each referral. Monthly payouts, no caps, no limits."
  }
];

const BREAKDOWN = [
  { label: "To You (Partner)", percentage: 30, color: "bg-primary", description: "Your recurring commission" },
  { label: "Customer Discount", percentage: 30, color: "bg-success", description: "Savings for your referral" },
  { label: "Our Operations", percentage: 40, color: "bg-muted-foreground/50", description: "Infrastructure, support, development" }
];

const TRUST_POINTS = [
  "No pressure, no quotas, no MLM games",
  "Share because it's genuinely useful",
  "Everyone gets the same free experience",
  "Upgrade to earn commissions when you're ready"
];

export default function Partners() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="pt-20">
        {/* Hero Section */}
        <section className="relative py-20 md:py-32 overflow-hidden">
          {/* Background decoration */}
          <div className="absolute inset-0 -z-10">
            <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
            <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-success/10 rounded-full blur-3xl" />
          </div>

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="text-center max-w-4xl mx-auto"
            >
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6">
                <Gift className="w-4 h-4" />
                Referral Program
              </div>

              <h1 className="text-4xl md:text-6xl font-bold text-foreground mb-6">
                Got Your Free Page?{" "}
                <span className="text-primary">Share the Gift</span>
              </h1>

              <p className="text-xl md:text-2xl text-muted-foreground mb-8 leading-relaxed">
                We built something amazing for your business — for free.
                Know someone else who'd love one? Just share their name.
              </p>

              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button asChild size="lg" className="text-lg px-8">
                  <Link to="/auth">
                    Share With a Friend
                    <ArrowRight className="ml-2 w-5 h-5" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg" className="text-lg px-8">
                  <a href="#how-it-works">
                    See How It Works
                  </a>
                </Button>
              </div>
            </motion.div>
          </div>
        </section>

        {/* How It Works — Stage 1: Free Sharing */}
        <section id="how-it-works" className="py-20 bg-muted/30">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="text-center mb-16"
            >
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
                How Sharing Works
              </h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                No selling. No pitching. Just share something genuinely useful with people you care about.
              </p>
            </motion.div>

            <div className="grid md:grid-cols-3 gap-8">
              {SHARE_STEPS.map((step, index) => (
                <motion.div
                  key={step.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6, delay: index * 0.1 }}
                  className="relative"
                >
                  {index < SHARE_STEPS.length - 1 && (
                    <div className="hidden md:block absolute top-12 left-[60%] w-[80%] h-0.5 bg-gradient-to-r from-primary/50 to-transparent" />
                  )}

                  <div className="bg-card border border-border rounded-2xl p-8 text-center relative z-10 h-full">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 text-primary mb-6">
                      <step.icon className="w-8 h-8" />
                    </div>
                    <div className="absolute top-4 left-4 text-6xl font-bold text-muted/30">
                      {index + 1}
                    </div>
                    <h3 className="text-xl font-semibold text-foreground mb-3">
                      {step.title}
                    </h3>
                    <p className="text-muted-foreground">
                      {step.description}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Reward Tiers */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="mt-16 bg-card border border-border rounded-2xl p-8 md:p-12"
            >
              <h3 className="text-2xl font-bold text-foreground text-center mb-8">
                The More You Share, the More You Unlock
              </h3>
              <div className="grid md:grid-cols-3 gap-6">
                {REWARD_TIERS.map((tier, index) => (
                  <motion.div
                    key={tier.trigger}
                    initial={{ opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.4, delay: 0.4 + index * 0.1 }}
                    className="text-center p-6 rounded-xl bg-muted/50 border border-border"
                  >
                    <tier.icon className={`w-10 h-10 ${tier.color} mx-auto mb-3`} />
                    <p className="text-sm text-muted-foreground mb-2">{tier.trigger}</p>
                    <p className="font-semibold text-foreground">{tier.reward}</p>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </div>
        </section>

        {/* Stage 2: Partner Program for Paying Customers */}
        <section className="py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="text-center mb-16"
            >
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-success/10 text-success text-sm font-medium mb-6">
                <TrendingUp className="w-4 h-4" />
                For Paying Customers
              </div>
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
                Ready to Earn? Become a Partner
              </h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Love MyAgent enough to subscribe? Unlock our partner program and earn recurring commission for every customer you refer.
              </p>
            </motion.div>

            <div className="grid md:grid-cols-3 gap-8 mb-12">
              {PARTNER_STEPS.map((step, index) => (
                <motion.div
                  key={step.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6, delay: index * 0.1 }}
                >
                  <div className="bg-card border border-border rounded-2xl p-8 text-center h-full">
                    <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-success/10 text-success mb-5">
                      <step.icon className="w-7 h-7" />
                    </div>
                    <h3 className="text-lg font-semibold text-foreground mb-2">
                      {step.title}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {step.description}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Transparency Section */}
        <section className="py-20 bg-muted/30">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="text-center mb-16"
            >
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-success/10 text-success text-sm font-medium mb-6">
                <Shield className="w-4 h-4" />
                Full Transparency
              </div>
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
                Where Your Referrals Go
              </h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                We believe in radical transparency. Here's exactly how the revenue from your referrals is distributed.
              </p>
            </motion.div>

            <div className="grid lg:grid-cols-2 gap-12 items-center">
              {/* Breakdown visualization */}
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6 }}
                className="space-y-6"
              >
                {/* Progress bar visualization */}
                <div className="h-8 rounded-full overflow-hidden flex bg-muted">
                  {BREAKDOWN.map((item, index) => (
                    <motion.div
                      key={item.label}
                      initial={{ width: 0 }}
                      whileInView={{ width: `${item.percentage}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.8, delay: 0.2 + index * 0.1 }}
                      className={`${item.color} h-full flex items-center justify-center text-white text-sm font-semibold`}
                    >
                      {item.percentage}%
                    </motion.div>
                  ))}
                </div>

                {/* Legend */}
                <div className="space-y-4">
                  {BREAKDOWN.map((item, index) => (
                    <motion.div
                      key={item.label}
                      initial={{ opacity: 0, y: 10 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.4, delay: 0.4 + index * 0.1 }}
                      className="flex items-center gap-4"
                    >
                      <div className={`w-4 h-4 rounded-full ${item.color}`} />
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-foreground">{item.label}</span>
                          <span className="text-lg font-bold text-foreground">{item.percentage}%</span>
                        </div>
                        <span className="text-sm text-muted-foreground">{item.description}</span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </motion.div>

              {/* Trust points */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6 }}
                className="bg-card border border-border rounded-2xl p-8"
              >
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                    <Heart className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="text-xl font-semibold text-foreground">Our Commitment</h3>
                </div>

                <p className="text-muted-foreground mb-6 leading-relaxed">
                  We believe in transparent pricing. No hidden fees, no markup games. 
                  Just fair compensation for helping us grow and keeping AI accessible to everyone.
                </p>

                <ul className="space-y-3">
                  {TRUST_POINTS.map((point, index) => (
                    <motion.li
                      key={point}
                      initial={{ opacity: 0, x: 10 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.3, delay: 0.5 + index * 0.1 }}
                      className="flex items-center gap-3"
                    >
                      <CheckCircle2 className="w-5 h-5 text-success flex-shrink-0" />
                      <span className="text-foreground">{point}</span>
                    </motion.li>
                  ))}
                </ul>
              </motion.div>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-20 bg-gradient-to-br from-primary/10 via-background to-success/10">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-6">
                Know a Business Owner Who'd Love This?
              </h2>
              <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
                It takes 10 seconds. Just share their name — we'll build them a free AI-powered page and you'll both unlock premium features.
              </p>

              <div className="flex flex-col sm:flex-row gap-4 justify-center mb-8">
                <Button asChild size="lg" className="text-lg px-10">
                  <Link to="/auth">
                    Share With a Friend
                    <ArrowRight className="ml-2 w-5 h-5" />
                  </Link>
                </Button>
              </div>

              <p className="text-sm text-muted-foreground">
                Already a paying customer?{" "}
                <Link to="/admin/agents" className="text-primary hover:underline font-medium">
                  Unlock partner commissions in your dashboard
                </Link>
              </p>
            </motion.div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
