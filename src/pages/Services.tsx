import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Check, Play, Shield, Clock, CreditCard, 
  GitCompare, ChevronUp
} from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { RELATIONSHIP_TIERS, formatPriceWithPeriod } from "@/config/pricing";
import { TierKey, TIER_ORDER } from "@/config/pricingBenefits";
import { BUSINESS_TIERS } from "@/config/businessTiers";
import { UnifiedCapabilityCard } from "@/components/pricing/UnifiedCapabilityCard";
import { TierComparisonSection } from "@/components/pricing/TierComparisonSection";
import { ConfettiCelebration } from "@/components/ConfettiCelebration";
import BrandText from "@/components/BrandText";


// Typewriter phrases for the subheading
const TYPEWRITER_PHRASES = [
  "One agent. Infinite services.",
  "Start small. Scale when you're ready.",
  "Each package unlocks new superpowers.",
];

// Tier colors - canonical specification
const TIER_COLORS: Record<TierKey, string> = {
  coffeeDate: "#06B6D4",
  goingSteady: "#3B82F6",
  movingIn: "#A855F7",
  engagement: "#F97316",
  marriage: "#EF4444",
  powerCouple: "#22C55E",
};

// Tier-progression color rotation for logo
const TIER_LOGO_COLORS = ["#06B6D4", "#06B6D4", "#3B82F6", "#A855F7", "#F97316", "#EF4444", "#22C55E"];

// Typewriter subheading component
const TypewriterSubheading = () => {
  const [currentPhraseIndex, setCurrentPhraseIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentPhraseIndex((prev) => (prev + 1) % TYPEWRITER_PHRASES.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="h-7 md:h-8 flex items-center justify-center mb-4">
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

const Capabilities = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [selectedTier, setSelectedTier] = useState<TierKey>("coffeeDate");
  const [previousTier, setPreviousTier] = useState<TierKey | null>(null);
  const [showComparison, setShowComparison] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);

  // Read URL params on mount to set initial view and highlight
  useEffect(() => {
    const viewParam = searchParams.get('view');
    const highlightParam = searchParams.get('highlight');
    
    // Set comparison view if URL specifies it
    if (viewParam === 'comparison') {
      setShowComparison(true);
    }
    
    // Set highlighted tier if specified
    if (highlightParam) {
      const tierMapping: Record<string, TierKey> = {
        starter: 'coffeeDate',
        foundation: 'goingSteady',
        essential: 'movingIn',
        growth: 'engagement',
        pro: 'marriage',
        enterprise: 'powerCouple',
      };
      const tierKey = tierMapping[highlightParam];
      if (tierKey) {
        setSelectedTier(tierKey);
      }
    }
    
    window.scrollTo(0, 0);
  }, [searchParams]);

  const handleTierSelect = (tierKey: TierKey) => {
    const currentIndex = TIER_ORDER.indexOf(selectedTier);
    const newIndex = TIER_ORDER.indexOf(tierKey);
    
    if (newIndex > currentIndex) {
      setPreviousTier(selectedTier);
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 2500);
    } else {
      setPreviousTier(null);
    }
    
    setSelectedTier(tierKey);
    setShowComparison(false);
    
    // Scroll to top of pricing section when a package is selected
    setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 50);
  };

  const handleStartTrial = (tierKey: TierKey) => {
    const tier = RELATIONSHIP_TIERS[tierKey];
    sessionStorage.setItem('agentContext', JSON.stringify({ 
      track: 'business', 
      tier: tier.urlKey 
    }));
    navigate('/#agents');
    setTimeout(() => {
      document.getElementById('agents')?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const tier = RELATIONSHIP_TIERS[selectedTier];
  const businessTier = BUSINESS_TIERS.find(t => t.id === tier.id);
  const tierColor = TIER_COLORS[selectedTier];

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      {businessTier && (
        <ConfettiCelebration 
          trigger={showConfetti}
          color={tierColor}
          onComplete={() => setShowConfetti(false)}
        />
      )}
      
      <main className="pt-6 pb-8">
        {/* Hero Section */}
        <section className="max-w-4xl mx-auto px-6 text-center py-1 md:py-2">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-2xl md:text-3xl lg:text-4xl font-bold text-center mb-3"
          >
            {showComparison ? (
              <>
                <BrandText 
                  className="text-[1em]" 
                  colors={TIER_LOGO_COLORS}
                  intervalMs={3500}
                />
                <span className="text-foreground"> Superpower Packages</span>
              </>
            ) : (
              <>
                <BrandText className="text-[1em]" myColor={tierColor} />
                <span className="text-foreground"> Superpower Packages</span>
              </>
            )}
          </motion.h2>
          
          <TypewriterSubheading />
        </section>

        {/* View Toggle & Tier Selector */}
        <section className="max-w-7xl mx-auto px-6 mb-2">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-center mt-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowComparison(!showComparison)}
                className="gap-2"
              >
                {showComparison ? (
                  <>
                    <ChevronUp className="w-4 h-4" />
                    View Single Package
                  </>
                ) : (
                  <>
                    <GitCompare className="w-4 h-4" />
                    Compare All Packages
                  </>
                )}
              </Button>
            </div>

            <AnimatePresence>
              {!showComparison && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="flex flex-wrap justify-center gap-2"
                >
                  {TIER_ORDER.map((tierKey) => {
                    const t = RELATIONSHIP_TIERS[tierKey];
                    const bt = BUSINESS_TIERS.find(b => b.id === t.id);
                    const isActive = selectedTier === tierKey;
                    const color = TIER_COLORS[tierKey];
                    const TierIcon = bt?.tierIcon;
                    
                    return (
                      <button
                        key={tierKey}
                        onClick={() => handleTierSelect(tierKey)}
                        className={`
                          flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-all duration-200
                          ${isActive 
                            ? 'text-white shadow-lg' 
                            : 'bg-transparent border border-border text-foreground hover:border-foreground/50'
                          }
                        `}
                        style={isActive ? { backgroundColor: color } : undefined}
                      >
                        {TierIcon && <TierIcon className="w-4 h-4" />}
                        {t.label}
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>

        {/* Content Area */}
        <AnimatePresence mode="wait">
          {showComparison ? (
            <motion.section
              key="comparison"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className="max-w-7xl mx-auto px-6"
            >
              <TierComparisonSection onSelectTier={handleTierSelect} />
            </motion.section>
          ) : (
            <motion.section
              key="single"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className="max-w-2xl mx-auto px-6"
            >
              <UnifiedCapabilityCard 
                selectedTier={selectedTier}
                previousTierKey={previousTier || undefined}
              />
              
              <div className="mt-4 text-center">
                <Button 
                  size="lg"
                  className="gap-2 text-white shadow-md hover:shadow-lg transition-all"
                  style={{ backgroundColor: tierColor }}
                  onClick={() => handleStartTrial(selectedTier)}
                >
                  <Play className="w-4 h-4" />
                  Start {tier.label} Trial
                </Button>
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        {/* Subtle Confidence Marker */}
        <section className="max-w-4xl mx-auto px-6 mt-4">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4 }}
            className="flex items-center justify-center gap-2 py-3 px-4 bg-muted/30 dark:bg-muted/10 rounded-lg border border-border/30"
          >
            <Check className="w-4 h-4 text-primary flex-shrink-0" />
            <span className="text-sm text-muted-foreground">
              Remember: Setup & onboarding included. No hidden fees.
            </span>
          </motion.div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default Capabilities;