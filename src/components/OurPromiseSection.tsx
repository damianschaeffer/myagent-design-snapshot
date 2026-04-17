import { motion } from 'framer-motion';
import { ShieldCheck, CalendarCheck, Gift, Heart, Lock, DoorOpen, Volume2, Clock, CreditCard, Check, Shield } from 'lucide-react';
import { useState } from 'react';
import { TrialSignupModal } from './TrialSignupModal';
import { Button } from './ui/button';
const PROMISE_CARDS = [{
  icon: ShieldCheck,
  title: "No Setup Fees. Ever.",
  description: "We don't charge you to get started. Your first month includes full setup, configuration, and your dedicated agent - all included.",
  color: "hsl(var(--primary))"
}, {
  icon: CalendarCheck,
  title: "14 Days Free. Everything.",
  description: "You will ALWAYS experience the value FIRST for FREE... BEFORE you are asked to buy ANY product/service.",
  color: "hsl(142 76% 36%)"
}, {
  icon: Gift,
  title: "Keep What We Build",
  description: "Even if you don't continue, everything we build together is yours. No obligation means no obligation.",
  color: "hsl(262 83% 58%)"
}, {
  icon: Heart,
  title: "We Integrate with YOU",
  description: "We integrate with YOUR life & systems. No new software to learn...ever.",
  color: "hsl(0 84% 60%)"
}, {
  icon: Lock,
  title: "Your Data Stays Yours",
  description: "We don't sell, share, or use your information for anything except helping YOU. Period.",
  color: "hsl(217 91% 60%)"
}, {
  icon: DoorOpen,
  title: "Cancel Anytime. Really.",
  description: "No contracts. No penalties. No guilt trips. If it's not working, we want you to tell us - not be trapped.",
  color: "hsl(25 95% 53%)"
}];

// Promise Card Component using UnifiedCard styling with transition support
const PromiseCard = ({
  card,
  scrollProgress = 1
}: {
  card: typeof PROMISE_CARDS[0];
  scrollProgress?: number;
}) => {
  const Icon = card.icon;

  // Keep cards visually identical to Superpower Packages (no dim/scale on side slides)
  const opacity = 1;
  const scale = 1;
  return <motion.div style={{
    opacity,
    scale
  }} transition={{
    duration: 0.3,
    ease: "easeOut"
  }} className="h-full">
      {/* Card matching Superpower Packages: p-5, border-top, same structure */}
      <div className="bg-card border border-border rounded-xl shadow-md hover:shadow-xl transition-shadow duration-300 p-5 h-full flex flex-col" style={{
      borderTopWidth: '4px',
      borderTopColor: card.color
    }}>
        <div className="flex flex-col items-center text-center flex-1">
          {/* Icon */}
          <div className="w-12 h-12 rounded-lg flex items-center justify-center mb-3 transition-transform duration-300 group-hover:scale-110" style={{
          backgroundColor: card.color
        }}>
            <Icon className="w-6 h-6 text-white" />
          </div>

          {/* Title - matching Superpower Packages text-xl, prevent wrapping to 3+ lines */}
          <h3 className="text-lg font-bold text-foreground mb-2 leading-tight">
            {card.title}
          </h3>

          {/* Description - show full text, no clamp */}
          <p className="text-sm text-muted-foreground leading-relaxed">
            {card.description}
          </p>
        </div>
      </div>
    </motion.div>;
};

// Promise Scroller Component (mimics Superpower Packages layout)
const PromiseScroller = () => {
  return <div className="relative">
      <motion.div className="flex gap-4 overflow-x-auto overflow-y-hidden pb-4 snap-x snap-mandatory scrollbar-thin scrollbar-thumb-muted scrollbar-track-transparent lg:overflow-visible lg:justify-center" initial={{
      opacity: 0
    }} whileInView={{
      opacity: 1
    }} viewport={{
      once: true,
      margin: "-50px"
    }} transition={{
      duration: 0.35
    }} style={{
      scrollbarWidth: 'thin'
    }}>
        {PROMISE_CARDS.map(card => <div key={card.title} className="flex-shrink-0 snap-center w-[260px] lg:w-[180px] xl:w-[200px]">
            <PromiseCard card={card} scrollProgress={1} />
          </div>)}
      </motion.div>
    </div>;
};
export const OurPromiseSection = () => {
  const [showTrialModal, setShowTrialModal] = useState(false);
  return <>
      <section id="our-promise" className="py-16 md:py-24 bg-gradient-to-b from-muted/20 via-muted/30 to-muted/20 dark:from-primary/5 dark:via-primary/10 dark:to-primary/5 scroll-mt-16">
        <div className="container mx-auto px-4 md:px-6">
          {/* Header */}
          <motion.div initial={{
          y: 20,
          opacity: 0
        }} whileInView={{
          y: 0,
          opacity: 1
        }} viewport={{
          once: true
        }} transition={{
          duration: 0.6
        }} className="text-center mb-12 md:mb-16">
            <motion.h1 initial={{
            y: 20,
            opacity: 0
          }} whileInView={{
            y: 0,
            opacity: 1
          }} viewport={{
            once: true
          }} transition={{
            duration: 0.5,
            delay: 0.1
          }} className="text-2xl md:text-3xl lg:text-4xl font-bold text-foreground">
              Our Promise to You
            </motion.h1>
            <motion.h2 initial={{
            y: 20,
            opacity: 0
          }} whileInView={{
            y: 0,
            opacity: 1
          }} viewport={{
            once: true
          }} transition={{
            duration: 0.5,
            delay: 0.2
          }} className="mt-4 text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
              Our Mission is to be Intentionally Different. Here's how...
            </motion.h2>
          </motion.div>

           {/* Matches Superpower Packages layout (no rotating carousel) */}
           <PromiseScroller />

          {/* CTA */}
          <motion.div initial={{
          y: 20,
          opacity: 0
        }} whileInView={{
          y: 0,
          opacity: 1
        }} viewport={{
          once: true
        }} transition={{
          duration: 0.5,
          delay: 0.6
        }} className="mt-12 md:mt-16 text-center">
            <Button onClick={() => setShowTrialModal(true)} className="px-6 py-2.5 h-11 rounded-lg text-base font-semibold bg-primary hover:bg-primary/90 hover:shadow-lg text-primary-foreground transition-all">
              Start My Free Trial
            </Button>
            
            <p className="text-sm text-muted-foreground mt-3">
              No lock-in contracts. Upgrade, downgrade, or cancel anytime.
            </p>
            
            {/* Trust Badges */}
            <div className="mt-6 flex flex-wrap justify-center items-center gap-4 md:gap-6">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Gift className="w-4 h-4 text-primary shrink-0" />
                <span className="text-xs md:text-sm">No Setup Fees</span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Clock className="w-4 h-4 text-primary shrink-0" />
                <span className="text-xs md:text-sm">14-Day Free Trial</span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <CreditCard className="w-4 h-4 text-primary shrink-0" />
                <span className="text-xs md:text-sm">No Credit Card Required</span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Check className="w-4 h-4 text-primary shrink-0" />
                <span className="text-xs md:text-sm">Cancel Anytime</span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Shield className="w-4 h-4 text-primary shrink-0" />
                <span className="text-xs md:text-sm">Your Data Stays Yours</span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <TrialSignupModal open={showTrialModal} onOpenChange={setShowTrialModal} />
    </>;
};
export default OurPromiseSection;