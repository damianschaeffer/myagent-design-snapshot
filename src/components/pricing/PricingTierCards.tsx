import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight, Grid3X3, Eye, Scale, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PRICING_DISPLAY_TIERS, formatPrice, type Tier } from "@/config/pricing";
import { cn } from "@/lib/utils";
import { TierDetailModal } from "./TierDetailModal";
import { TierComparisonTool } from "./TierComparisonTool";

interface PricingTierCardsProps {
  onSelectTier: (tier: Tier) => void;
  highlightTierId?: string;
}

// Relationship tier taglines
const tierTaglines: Record<string, string> = {
  starter: "Let's Get Acquainted",
  essential: "Building Something Real",
  growth: "Taking It Serious",
  pro: "Committed to Growth",
  marriage: "In It Together",
  enterprise: "Unstoppable Partners",
};

// Key highlights for each tier
const tierHighlights: Record<string, string[]> = {
  starter: [
    "24/7 Call Answering",
    "Instant Text Response",
    "Local Business Number",
    "Personalized Phone Setup",
  ],
  essential: [
    "Everything in Coffee Date",
    "Website Chat Widget",
    "Smart Scheduling",
    "Instant Website Launch",
  ],
  growth: [
    "Everything in Going Steady",
    "Auto-Review Requests",
    "Social Media Scheduler",
    "Visual Sales Pipeline",
  ],
  pro: [
    "Everything in Moving In",
    "Text-to-Pay Invoicing",
    "Lead Distribution",
    "Recurring Payments",
  ],
  marriage: [
    "Everything in Engagement",
    "Digital Signatures",
    "Branded Client Portal",
    "Competitor Monitoring",
  ],
  enterprise: [
    "Everything in Marriage",
    "Multi-Location Clone",
    "White-Label Platform",
    "Priority Support",
  ],
};

// Default to "Coffee Date" (starter) tier - index 0 - Everyone starts here!
const DEFAULT_TIER_INDEX = 0;

// Map URL keys to tier indices
const urlKeyToIndex: Record<string, number> = {
  'coffee-date': 0,
  'going-steady': 1,
  'moving-in': 2,
  'engagement': 3,
  'marriage': 4,
  'power-couple': 5,
};

export const PricingTierCards = ({ onSelectTier, highlightTierId }: PricingTierCardsProps) => {
  const [selectedTierIndex, setSelectedTierIndex] = useState(DEFAULT_TIER_INDEX);
  const [showAllTiers, setShowAllTiers] = useState(false);
  const [slideDirection, setSlideDirection] = useState<"left" | "right">("right");
  const [modalTier, setModalTier] = useState<Tier | null>(null);
  const [showComparisonTool, setShowComparisonTool] = useState(false);
  const [touchStart, setTouchStart] = useState<number | null>(null);

  // Handle URL highlight parameter
  useEffect(() => {
    if (highlightTierId) {
      const index = urlKeyToIndex[highlightTierId];
      if (index !== undefined) {
        setSelectedTierIndex(index);
      }
    }
  }, [highlightTierId]);

  const selectedTier = PRICING_DISPLAY_TIERS[selectedTierIndex];

  const handleTierNavigation = useCallback((index: number) => {
    setSlideDirection(index > selectedTierIndex ? "right" : "left");
    setSelectedTierIndex(index);
  }, [selectedTierIndex]);

  const handlePrev = useCallback(() => {
    if (selectedTierIndex > 0) {
      handleTierNavigation(selectedTierIndex - 1);
    }
  }, [selectedTierIndex, handleTierNavigation]);

  const handleNext = useCallback(() => {
    if (selectedTierIndex < PRICING_DISPLAY_TIERS.length - 1) {
      handleTierNavigation(selectedTierIndex + 1);
    }
  }, [selectedTierIndex, handleTierNavigation]);

  // Touch handlers for mobile swipe
  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStart(e.touches[0].clientX);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStart === null) return;
    const touchEnd = e.changedTouches[0].clientX;
    const diff = touchStart - touchEnd;
    
    if (Math.abs(diff) > 50) {
      if (diff > 0) {
        handleNext();
      } else {
        handlePrev();
      }
    }
    setTouchStart(null);
  };

  const slideVariants = {
    enter: (direction: "left" | "right") => ({
      x: direction === "right" ? 400 : -400,
      opacity: 0,
      scale: 0.9,
      rotateY: direction === "right" ? 15 : -15,
    }),
    center: {
      x: 0,
      opacity: 1,
      scale: 1,
      rotateY: 0,
    },
    exit: (direction: "left" | "right") => ({
      x: direction === "right" ? -400 : 400,
      opacity: 0,
      scale: 0.9,
      rotateY: direction === "right" ? -15 : 15,
    }),
  };

  const renderTierCard = (tier: typeof selectedTier, index: number, isHero: boolean = false) => {
    const Icon = tier.icon;
    const isPopular = tier.id === "growth";
    const tagline = tierTaglines[tier.id];
    const highlights = tierHighlights[tier.id];

    return (
      <motion.div
        key={tier.id}
        id={`plan-${tier.id}`}
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: isHero ? 0 : index * 0.08, duration: 0.5 }}
        className={cn("relative group", isHero && "max-w-md mx-auto")}
        whileHover={isHero ? { y: -8 } : { y: -4 }}
      >
        {isPopular && (
          <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10">
            <span className="bg-primary text-primary-foreground text-xs font-semibold px-3 py-1 rounded-full shadow-lg whitespace-nowrap">
              Most Popular
            </span>
          </div>
        )}

        <Card
          className={cn(
            "h-full flex flex-col overflow-hidden transition-all duration-300",
            isPopular
              ? "ring-2 ring-primary shadow-lg shadow-primary/20"
              : "hover:shadow-lg hover:shadow-primary/10 border-border/50",
            isHero && "hover:shadow-xl hover:shadow-primary/30",
            "group-hover:border-primary/50"
          )}
        >
          {/* Gradient Header */}
          <div className={`bg-gradient-to-br ${tier.gradient} p-4 md:p-6`}>
            <div className="flex items-center gap-3">
              <div className="p-2.5 md:p-3 bg-background/20 rounded-xl backdrop-blur-sm transition-transform duration-300 group-hover:scale-110">
                <Icon className={`w-6 h-6 md:w-8 md:h-8 ${tier.iconColor}`} />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-foreground text-lg md:text-xl leading-tight">
                  {tier.label}
                </h3>
                <p className="text-xs md:text-sm text-muted-foreground italic truncate">
                  "{tagline}"
                </p>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="p-4 md:p-6 flex flex-col flex-1">
            {/* Price */}
            <div className="mb-4">
              <div className="flex items-baseline gap-1">
                <span className="text-3xl md:text-4xl font-bold text-foreground">
                  {formatPrice(tier.price)}
                </span>
                {tier.price !== null && (
                  <span className="text-muted-foreground text-sm md:text-base">/mo</span>
                )}
              </div>
              {tier.setup !== null && (
                <p className="text-xs md:text-sm text-muted-foreground mt-0.5">
                  ${tier.setup} one-time setup
                </p>
              )}
              {tier.setup === null && (
                <p className="text-xs md:text-sm text-muted-foreground mt-0.5">
                  White-glove onboarding
                </p>
              )}
            </div>

            {/* Plan Name Badge */}
            <div className="mb-4">
              <span className="inline-block text-xs md:text-sm font-medium px-2.5 py-1 rounded-full bg-primary/10 text-primary">
                {tier.planName} Plan
              </span>
            </div>

            {/* Highlights */}
            <ul className="space-y-2 md:space-y-3 mb-6 flex-1">
              {highlights.map((highlight, i) => (
                <motion.li 
                  key={i} 
                  className="flex items-start gap-2 text-sm md:text-base"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1 + i * 0.05 }}
                >
                  <span className="text-emerald-500 font-bold mt-0.5">✓</span>
                  <span className="text-muted-foreground">{highlight}</span>
                </motion.li>
              ))}
            </ul>

            {/* View Details Link */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                setModalTier(tier);
              }}
              className="text-sm text-primary hover:text-primary/80 flex items-center gap-1 mb-4 transition-colors"
            >
              <Eye className="w-4 h-4" />
              View detailed services →
            </button>

            {/* CTA Button */}
            <Button
              className={cn(
                "w-full group/btn",
                isPopular ? "btn-gradient" : ""
              )}
              size={isHero ? "lg" : "default"}
              variant={isPopular ? "default" : "outline"}
              onClick={() => {
                if (tier.id === "enterprise") {
                  window.location.href = "mailto:sales@myagent.ai";
                } else {
                  onSelectTier(tier);
                }
              }}
            >
              {tier.id === "enterprise" ? (
                "Talk to Our Team"
              ) : index === 0 ? (
                <>
                  Start Your Free Trial
                  <ArrowRight className="w-4 h-4 ml-2 group-hover/btn:translate-x-1 transition-transform" />
                </>
              ) : (
                <>
                  Grow to This Tier
                  <ArrowRight className="w-4 h-4 ml-2 group-hover/btn:translate-x-1 transition-transform" />
                </>
              )}
            </Button>
          </div>
        </Card>
      </motion.div>
    );
  };

  // Render "Compare All Tiers" grid view
  if (showAllTiers) {
    return (
      <>
        <div className="space-y-6">
          {/* Toggle back button */}
          <div className="flex justify-center">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowAllTiers(false)}
              className="gap-2"
            >
              <ChevronLeft className="w-4 h-4" />
              Show One Tier
            </Button>
          </div>

          {/* All tiers grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 lg:gap-3">
            {PRICING_DISPLAY_TIERS.map((tier, index) => renderTierCard(tier, index))}
          </div>
        </div>
        
        <TierDetailModal
          tier={modalTier}
          isOpen={!!modalTier}
          onClose={() => setModalTier(null)}
          onSelectTier={onSelectTier}
        />
      </>
    );
  }

  // Render single tier focus view (default)
  return (
    <>
      <div className="space-y-8">
        {/* Single Navigation Bar with Animated Connection Lines */}
        <div className="flex justify-center">
          <div className="relative flex items-center gap-1 md:gap-2 p-2 bg-muted/30 rounded-2xl backdrop-blur-sm border border-border/50 overflow-x-auto scrollbar-hide max-w-full">
            {/* Connection Line Background */}
            <div className="absolute top-1/2 left-4 right-4 h-0.5 bg-gradient-to-r from-primary/20 via-primary/40 to-primary/20 -translate-y-1/2 rounded-full" />
            
            {/* Animated Progress Line */}
            <motion.div 
              className="absolute top-1/2 left-4 h-0.5 bg-gradient-to-r from-primary via-primary to-primary/60 -translate-y-1/2 rounded-full"
              initial={{ width: 0 }}
              animate={{ 
                width: `${(selectedTierIndex / (PRICING_DISPLAY_TIERS.length - 1)) * (100 - 8)}%` 
              }}
              transition={{ duration: 0.5, ease: "easeInOut" }}
            />

            {PRICING_DISPLAY_TIERS.map((tier, index) => {
              const Icon = tier.icon;
              const isSelected = index === selectedTierIndex;
              const isPast = index < selectedTierIndex;
              
              return (
                <motion.button
                  key={tier.id}
                  onClick={() => handleTierNavigation(index)}
                  className={cn(
                    "relative z-10 flex items-center gap-1.5 px-3 py-2 md:px-4 md:py-2.5 rounded-xl text-xs md:text-sm font-medium transition-all duration-300 whitespace-nowrap",
                    isSelected 
                      ? "bg-primary text-primary-foreground shadow-lg shadow-primary/30" 
                      : isPast
                        ? "bg-primary/20 text-primary hover:bg-primary/30"
                        : "bg-background/80 text-muted-foreground hover:bg-background hover:text-foreground"
                  )}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Icon className={cn(
                    "w-4 h-4",
                    isSelected ? "text-primary-foreground" : isPast ? "text-primary" : "text-muted-foreground"
                  )} />
                  <span className="hidden sm:inline">{tier.label}</span>
                  <span className="sm:hidden">{tier.label.split(' ')[0]}</span>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Journey Progress Text */}
        <motion.div 
          className="text-center text-sm text-muted-foreground"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          <span className="text-primary font-medium">Your Journey:</span>{' '}
          {PRICING_DISPLAY_TIERS.slice(0, selectedTierIndex + 1).map((tier, idx) => (
            <span key={tier.id}>
              <span className={idx === selectedTierIndex ? 'text-foreground font-medium' : ''}>
                {tier.label}
              </span>
              {idx < selectedTierIndex && <span className="mx-1.5 text-primary">→</span>}
            </span>
          ))}
        </motion.div>

        {/* Single Tier Hero Card - Centered with slide animation */}
        <div 
          className="flex justify-center items-center min-h-[520px]"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <div className="w-full max-w-md relative">
            {/* Navigation arrows */}
            <div className="absolute -left-12 md:-left-16 top-1/2 -translate-y-1/2 z-10">
              <Button
                variant="ghost"
                size="icon"
                onClick={handlePrev}
                disabled={selectedTierIndex === 0}
                className="h-10 w-10 rounded-full bg-background/80 backdrop-blur-sm shadow-md disabled:opacity-30"
              >
                <ChevronLeft className="w-5 h-5" />
              </Button>
            </div>
            <div className="absolute -right-12 md:-right-16 top-1/2 -translate-y-1/2 z-10">
              <Button
                variant="ghost"
                size="icon"
                onClick={handleNext}
                disabled={selectedTierIndex === PRICING_DISPLAY_TIERS.length - 1}
                className="h-10 w-10 rounded-full bg-background/80 backdrop-blur-sm shadow-md disabled:opacity-30"
              >
                <ChevronRight className="w-5 h-5" />
              </Button>
            </div>

            {/* Animated tier card - Only ONE card visible at a time */}
            <AnimatePresence mode="wait" custom={slideDirection}>
              <motion.div
                key={selectedTier.id}
                custom={slideDirection}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ 
                  duration: 0.4, 
                  ease: [0.25, 0.1, 0.25, 1],
                  opacity: { duration: 0.25 },
                  scale: { duration: 0.3 },
                }}
              >
                {renderTierCard(selectedTier, selectedTierIndex, true)}
              </motion.div>
            </AnimatePresence>

            {/* Mobile swipe hint */}
            <p className="text-xs text-muted-foreground text-center mt-4 md:hidden">
              ← Swipe to compare tiers →
            </p>
          </div>
        </div>

        {/* Compare Tiers buttons */}
        <div className="flex justify-center gap-3 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowAllTiers(true)}
            className="gap-2"
          >
            <Grid3X3 className="w-4 h-4" />
            View All Tiers
          </Button>
          <Button
            variant="default"
            size="sm"
            onClick={() => setShowComparisonTool(true)}
            className="gap-2 btn-gradient"
          >
            <Scale className="w-4 h-4" />
            Compare Tiers
          </Button>
        </div>
      </div>

      <TierDetailModal
        tier={modalTier}
        isOpen={!!modalTier}
        onClose={() => setModalTier(null)}
        onSelectTier={onSelectTier}
      />

      <TierComparisonTool
        isOpen={showComparisonTool}
        onClose={() => setShowComparisonTool(false)}
        onSelectTier={onSelectTier}
        initialTiers={[selectedTier.id, PRICING_DISPLAY_TIERS[Math.min(selectedTierIndex + 1, PRICING_DISPLAY_TIERS.length - 1)].id]}
      />
    </>
  );
};

export default PricingTierCards;
