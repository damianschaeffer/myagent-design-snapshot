import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import { ArrowRight, Clock, CreditCard, Check, Shield, Volume2, Gift } from "lucide-react";
import { BUSINESS_TIERS, formatBusinessPrice } from "@/config/businessTiers";
import { BENEFIT_GROUPS, TierKey, getNewFeaturesAtTier, TIER_ORDER } from "@/config/pricingBenefits";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import BrandText from "@/components/BrandText";
import sophiaAvatar from "@/assets/sophia-thumbnail.png";

// Map Business Tier ID to TierKey for service counting
const BUSINESS_ID_TO_TIER_KEY: Record<string, TierKey> = {
  starter: "coffeeDate",
  foundation: "goingSteady",
  essential: "movingIn",
  growth: "engagement",
  pro: "marriage",
  enterprise: "powerCouple",
};

// Get cumulative roles and services count for a tier
const getAccruedCounts = (tierId: string) => {
  const tierKey = BUSINESS_ID_TO_TIER_KEY[tierId];
  const tierIndex = TIER_ORDER.indexOf(tierKey);
  const includedTierKeys = TIER_ORDER.slice(0, tierIndex + 1);
  
  let totalRoles = 0;
  let totalServices = 0;
  
  includedTierKeys.forEach((key) => {
    const businessTier = BUSINESS_TIERS.find(t => BUSINESS_ID_TO_TIER_KEY[t.id] === key);
    if (businessTier) {
      totalRoles += businessTier.newHires.length;
    }
    
    BENEFIT_GROUPS.forEach((group) => {
      const newFeatures = getNewFeaturesAtTier(key, group);
      totalServices += newFeatures.length;
    });
  });
  
  return { totalRoles, totalServices };
};

// Typewriter phrases for the subheading
const TYPEWRITER_PHRASES = [
  "One agent. Infinite services.",
  "Start small. Scale when you're ready.",
  "Each package unlocks new superpowers.",
];

const TRUST_BADGES = [
  'No Setup Fees',
  'No Setup Fees',
  '14-Day Free Trial',
  'No Credit Card Required',
  'Cancel Anytime',
  'Your Data Stays Yours',
];

// Animation variants
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.1,
    },
  },
};

const cardVariants = {
  hidden: { opacity: 0, x: 20, scale: 0.98 },
  visible: { 
    opacity: 1, 
    x: 0, 
    scale: 1,
    transition: {
      type: "spring" as const,
      stiffness: 120,
      damping: 18,
    },
  },
};

// Typewriter subheading component with reset capability
const TypewriterSubheading = ({ resetTrigger }: { resetTrigger?: number }) => {
  const [currentPhraseIndex, setCurrentPhraseIndex] = useState(0);

  // Reset to first phrase when resetTrigger changes
  useEffect(() => {
    if (resetTrigger !== undefined && resetTrigger > 0) {
      setCurrentPhraseIndex(0);
    }
  }, [resetTrigger]);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentPhraseIndex((prev) => (prev + 1) % TYPEWRITER_PHRASES.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="h-8 md:h-10 flex items-center justify-center mb-8">
      <AnimatePresence mode="wait">
        <motion.p
          key={currentPhraseIndex}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.4 }}
          className="text-lg md:text-xl text-muted-foreground text-center"
        >
          {TYPEWRITER_PHRASES[currentPhraseIndex]}
        </motion.p>
      </AnimatePresence>
    </div>
  );
};

export const RelationshipJourney = () => {
  const navigate = useNavigate();
  const sectionRef = useRef<HTMLElement>(null);
  const wasInViewRef = useRef(false);
  const [resetTrigger, setResetTrigger] = useState(0);

  // Reset logo and typewriter when section enters viewport
  useEffect(() => {
    if (!sectionRef.current) return;
    
    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        const isCurrentlyInView = entry.isIntersecting;
        
        // If section just entered the viewport (was out, now in), trigger reset
        if (isCurrentlyInView && !wasInViewRef.current) {
          setResetTrigger(prev => prev + 1);
        }
        
        wasInViewRef.current = isCurrentlyInView;
      },
      { threshold: 0.2 } // Trigger when 20% of section is visible
    );
    
    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  const handleStepClick = (urlKey: string) => {
    // Navigate to comparison view instead of individual package view
    navigate(`/services?view=comparison&highlight=${urlKey}`);
    
    setTimeout(() => {
      const pricingSection = document.getElementById("pricing-section");
      if (pricingSection) {
        pricingSection.scrollIntoView({ behavior: "smooth" });
        window.dispatchEvent(new CustomEvent("highlight-pricing-plan", { detail: { planId: urlKey } }));
      }
    }, 100);
  };

  return (
    <section 
      ref={sectionRef}
      className="py-16 md:py-24 bg-muted/30 dark:bg-primary/5 scroll-mt-16" 
      id="relationship-journey"
    >
      <div className="container mx-auto px-4 md:px-6">
        {/* Section Heading - Clean & Elegant */}
        <motion.h2
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-2xl md:text-3xl lg:text-4xl font-bold text-center mb-3"
        >
          {/* Color rotation follows tier progression: Cyan(Starter)×2, Blue, Purple, Orange, Red, Green */}
          <BrandText className="text-[1em]" colors={["#06B6D4", "#06B6D4", "#3B82F6", "#A855F7", "#F97316", "#EF4444", "#22C55E"]} intervalMs={3500} resetTrigger={resetTrigger} />
          <span className="text-foreground"> Superpower Packages</span>
        </motion.h2>
        
        {/* Typewriter Subheading */}
        <TypewriterSubheading resetTrigger={resetTrigger} />


        {/* Horizontal Timeline Container */}
        <div className="relative">
          {/* Progress Line - Desktop only */}
          <div className="hidden lg:block absolute top-1/2 left-0 right-0 h-0.5 bg-gradient-to-r from-cyan-500 via-purple-500 to-amber-500 opacity-20 -translate-y-1/2 z-0 rounded-full" />
          
          {/* Horizontal Scroll Container */}
          <motion.div 
            className="flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory scrollbar-thin scrollbar-thumb-muted scrollbar-track-transparent lg:overflow-visible lg:justify-center"
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-50px" }}
            style={{ scrollbarWidth: 'thin' }}
          >
            {BUSINESS_TIERS.map((tier, index) => {
              const Icon = tier.tierIcon;
              const priceLabel = formatBusinessPrice(tier.price);
              const borderColor = tier.borderColor;
              const isLast = index === BUSINESS_TIERS.length - 1;
              const counts = getAccruedCounts(tier.id);
              
              return (
                <TooltipProvider key={tier.id} delayDuration={300}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <motion.button
                        variants={cardVariants}
                        whileHover={{ 
                          scale: 1.02,
                          transition: { duration: 0.2 }
                        }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => handleStepClick(tier.id)}
                        className="group relative focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-xl text-left flex-shrink-0 snap-center w-[260px] lg:w-[180px] xl:w-[200px]"
                      >
                        {/* Card with fixed height and flex structure for consistent layout */}
                        <div
                          className="bg-card border border-border rounded-xl shadow-md hover:shadow-xl transition-shadow duration-300 p-5 h-[340px] flex flex-col relative"
                          style={{ borderTopWidth: '4px', borderTopColor: borderColor }}
                        >
                          {/* Sophia Avatar with Power Badge - fixed height header */}
                          <div className="relative w-14 h-14 mx-auto mb-3 flex-shrink-0">
                            {/* Tier-colored glow */}
                            <div 
                              className="absolute -inset-1 rounded-full opacity-40 blur-sm"
                              style={{ backgroundColor: borderColor }}
                            />
                            {/* Avatar with tier ring */}
                            <div 
                              className="relative w-14 h-14 rounded-full overflow-hidden"
                              style={{ boxShadow: `0 0 0 2px ${borderColor}` }}
                            >
                              <img
                                src={sophiaAvatar}
                                alt="Sophia"
                                loading="lazy"
                                className="w-full h-full object-cover"
                              />
                            </div>
                            {/* Power Badge - Larger, positioned bottom-right with pulse animation */}
                            <motion.div
                              animate={{ 
                                scale: [1, 1.15, 1],
                                boxShadow: [
                                  `0 0 0 2px hsl(var(--card)), 0 0 8px ${borderColor}60`,
                                  `0 0 0 2px hsl(var(--card)), 0 0 16px ${borderColor}90`,
                                  `0 0 0 2px hsl(var(--card)), 0 0 8px ${borderColor}60`
                                ]
                              }}
                              transition={{ 
                                duration: 2,
                                repeat: Infinity,
                                ease: "easeInOut"
                              }}
                              className="absolute -bottom-2 -right-3 w-8 h-8 rounded-full flex items-center justify-center shadow-lg"
                              style={{ 
                                backgroundColor: borderColor,
                              }}
                            >
                              <Icon className="w-5 h-5 text-white" />
                            </motion.div>
                          </div>
                          
                          {/* Title - tier-colored name, larger font - fixed height */}
                          <h3 
                            className="text-xl font-bold mb-0.5 text-center leading-tight flex-shrink-0"
                            style={{ color: borderColor }}
                          >
                            {tier.tierName}
                          </h3>
                          
                          {/* Subtitle/Pricing - neutral foreground, bold - fixed height */}
                          <p className="text-base font-bold mb-2 text-center text-foreground flex-shrink-0">
                            {priceLabel}
                          </p>
                          
                          {/* Role/Service Count Pills - fixed height */}
                          <div className="flex items-center justify-center gap-2 mb-3 flex-shrink-0">
                            {/* Roles count - Solid pill */}
                            <div 
                              className="inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-full"
                              style={{ backgroundColor: borderColor }}
                            >
                            <span className="text-sm font-bold text-white">
                                {counts.totalRoles}
                              </span>
                              <span className="text-xs text-white/90">
                                Role{counts.totalRoles !== 1 ? 's' : ''}
                              </span>
                            </div>
                            {/* Services count - Outline pill */}
                            <div 
                              className="inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-full bg-background"
                              style={{ border: `2px solid ${borderColor}` }}
                            >
                            <span className="text-sm font-bold" style={{ color: borderColor }}>
                                {counts.totalServices}
                              </span>
                              <span className="text-xs" style={{ color: borderColor }}>
                                Services
                              </span>
                            </div>
                          </div>
                          
                          {/* Description - flex-1 to fill remaining space, fixed min-height */}
                          <div className="flex-1 flex items-start justify-center min-h-[3.5rem]">
                            <p className="text-sm text-muted-foreground leading-snug text-center">
                              {tier.tagline}
                            </p>
                          </div>

                          {/* CTA Button - pinned to bottom with flex-shrink-0 */}
                          <button
                            className="w-full py-2 px-4 rounded-lg text-sm font-semibold text-white transition-all duration-200 hover:opacity-90 hover:shadow-lg flex-shrink-0 mt-auto"
                            style={{ backgroundColor: borderColor }}
                          >
                            View Details
                          </button>
                        </div>
                        
                        {/* Connecting Arrow - Only between cards, desktop only */}
                        {!isLast && (
                          <div className="hidden lg:flex absolute -right-2.5 top-1/2 -translate-y-1/2 z-20">
                            <ArrowRight className="w-5 h-5 text-muted-foreground/40" />
                          </div>
                        )}
                      </motion.button>
                    </TooltipTrigger>
                    <TooltipContent side="bottom" className="max-w-[200px] text-center">
                      <p>Click to view full {tier.tierName} pricing & services</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              );
            })}
          </motion.div>
        </div>

        {/* Scroll hint - Mobile only */}
        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.3 }}
          className="text-center text-sm text-muted-foreground mt-4 lg:hidden"
        >
          ← Swipe to explore the journey →
        </motion.p>

        {/* No lock-in note */}
        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.5 }}
          className="text-center text-sm text-muted-foreground mt-6"
        >
          No lock-in contracts. Upgrade, downgrade, or cancel anytime.
        </motion.p>

        {/* Trust Badges - Blue contextual icons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.6, duration: 0.5 }}
          className="flex flex-wrap justify-center gap-x-6 gap-y-3 text-sm text-muted-foreground mt-6"
        >
          <div className="flex items-center gap-2">
            <Gift className="w-4 h-4 text-primary shrink-0" />
            <span>No Setup Fees</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-primary shrink-0" />
            <span>14-Day Free Trial</span>
          </div>
          <div className="flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-primary shrink-0" />
            <span>No Credit Card Required</span>
          </div>
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-primary shrink-0" />
            <span>Cancel Anytime</span>
          </div>
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-primary shrink-0" />
            <span>Your Data Stays Yours</span>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
