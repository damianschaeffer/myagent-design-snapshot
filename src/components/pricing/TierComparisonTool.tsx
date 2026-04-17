import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, X, ArrowRight, Scale, Plus, Minus } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { PRICING_DISPLAY_TIERS, formatPrice, type Tier } from "@/config/pricing";
import { BENEFIT_GROUPS, getFeaturesForTier, TIER_ORDER, type TierKey } from "@/config/pricingBenefits";
import { cn } from "@/lib/utils";

interface TierComparisonToolProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTier: (tier: Tier) => void;
  initialTiers?: string[];
}

// Map tier.id to TierKey
const tierIdToKey: Record<string, TierKey> = {
  starter: 'coffeeDate',
  essential: 'goingSteady',
  growth: 'movingIn',
  pro: 'engagement',
  marriage: 'marriage',
  enterprise: 'powerCouple',
};

export const TierComparisonTool = ({ 
  isOpen, 
  onClose, 
  onSelectTier,
  initialTiers = []
}: TierComparisonToolProps) => {
  const [selectedTierIds, setSelectedTierIds] = useState<string[]>(
    initialTiers.length > 0 ? initialTiers : ['growth', 'pro']
  );

  const toggleTier = (tierId: string) => {
    setSelectedTierIds(prev => {
      if (prev.includes(tierId)) {
        // Don't allow less than 2 tiers
        if (prev.length <= 2) return prev;
        return prev.filter(id => id !== tierId);
      } else {
        // Don't allow more than 3 tiers
        if (prev.length >= 3) return prev;
        return [...prev, tierId];
      }
    });
  };

  const selectedTiers = useMemo(() => {
    return PRICING_DISPLAY_TIERS.filter(t => selectedTierIds.includes(t.id));
  }, [selectedTierIds]);

  // Get all benefit groups with features for selected tiers
  const comparisonData = useMemo(() => {
    return BENEFIT_GROUPS.map(group => {
      const tierFeatures: Record<string, string[]> = {};
      
      selectedTiers.forEach(tier => {
        const tierKey = tierIdToKey[tier.id];
        const features = getFeaturesForTier(tierKey, group);
        tierFeatures[tier.id] = features.map(f => f.name);
      });

      // Check if at least one tier has features for this group
      const hasAnyFeatures = Object.values(tierFeatures).some(features => features.length > 0);

      return {
        group,
        tierFeatures,
        hasAnyFeatures,
      };
    }).filter(item => item.hasAnyFeatures);
  }, [selectedTiers]);

  // Calculate totals for each tier
  const tierTotals = useMemo(() => {
    const totals: Record<string, number> = {};
    selectedTiers.forEach(tier => {
      const tierKey = tierIdToKey[tier.id];
      let count = 0;
      BENEFIT_GROUPS.forEach(group => {
        count += getFeaturesForTier(tierKey, group).length;
      });
      totals[tier.id] = count;
    });
    return totals;
  }, [selectedTiers]);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-5xl max-h-[90vh] p-0 overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-border/50">
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Scale className="w-5 h-5 text-primary" />
            Compare Tiers Side-by-Side
          </DialogTitle>
          <p className="text-sm text-muted-foreground mt-1">
            Select 2-3 tiers to compare their features, pricing, and benefits
          </p>
        </DialogHeader>

        {/* Tier Selection */}
        <div className="px-6 py-4 bg-muted/30 border-b border-border/50">
          <div className="flex flex-wrap gap-2 justify-center">
            {PRICING_DISPLAY_TIERS.map((tier) => {
              const Icon = tier.icon;
              const isSelected = selectedTierIds.includes(tier.id);
              const canToggle = isSelected ? selectedTierIds.length > 2 : selectedTierIds.length < 3;

              return (
                <motion.button
                  key={tier.id}
                  onClick={() => toggleTier(tier.id)}
                  disabled={!canToggle && !isSelected}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all border-2",
                    isSelected
                      ? "bg-primary text-primary-foreground border-primary shadow-md"
                      : canToggle
                        ? "bg-background text-muted-foreground border-border hover:border-primary/50 hover:text-foreground"
                        : "bg-muted/50 text-muted-foreground/50 border-transparent cursor-not-allowed"
                  )}
                  whileHover={canToggle || isSelected ? { scale: 1.02 } : {}}
                  whileTap={canToggle || isSelected ? { scale: 0.98 } : {}}
                >
                  <Icon className="w-4 h-4" />
                  {tier.label}
                  {isSelected ? (
                    <Minus className="w-3 h-3 ml-1" />
                  ) : canToggle ? (
                    <Plus className="w-3 h-3 ml-1" />
                  ) : null}
                </motion.button>
              );
            })}
          </div>
          <p className="text-xs text-center text-muted-foreground mt-2">
            {selectedTierIds.length === 2 ? "Add one more tier to compare" : "Maximum 3 tiers selected"}
          </p>
        </div>

        <ScrollArea className="flex-1 max-h-[55vh]">
          <div className="p-6">
            {/* Tier Headers with Pricing */}
            <div className="grid gap-4 mb-6" style={{ gridTemplateColumns: `200px repeat(${selectedTiers.length}, 1fr)` }}>
              <div /> {/* Empty cell for row headers */}
              {selectedTiers.map((tier, index) => {
                const Icon = tier.icon;
                return (
                  <motion.div
                    key={tier.id}
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <Card className={cn(
                      "p-4 text-center border-2",
                      tier.id === 'growth' ? "border-primary shadow-lg shadow-primary/20" : "border-border/50"
                    )}>
                      <div className={`bg-gradient-to-br ${tier.gradient} rounded-lg p-3 mb-3`}>
                        <Icon className={`w-8 h-8 mx-auto ${tier.iconColor}`} />
                      </div>
                      <h3 className="font-bold text-foreground">{tier.label}</h3>
                      <p className="text-xs text-muted-foreground mb-2">{tier.planName}</p>
                      <div className="flex items-baseline justify-center gap-1">
                        <span className="text-2xl font-bold text-foreground">
                          {formatPrice(tier.price)}
                        </span>
                        {tier.price !== null && (
                          <span className="text-muted-foreground text-sm">/mo</span>
                        )}
                      </div>
                      {tier.setup !== null && (
                        <p className="text-xs text-muted-foreground mt-1">
                          +${tier.setup} setup
                        </p>
                      )}
                      <Badge variant="secondary" className="mt-2 text-xs">
                        {tierTotals[tier.id]} services
                      </Badge>
                    </Card>
                  </motion.div>
                );
              })}
            </div>

            {/* Feature Comparison Grid */}
            <div className="space-y-6">
              {comparisonData.map((item, groupIndex) => (
                <motion.div
                  key={item.group.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 + groupIndex * 0.03 }}
                  className="rounded-lg border border-border/50 overflow-hidden"
                >
                  {/* Group Header */}
                  <div className="bg-muted/50 px-4 py-3 border-b border-border/30">
                    <h4 className="font-semibold text-foreground text-sm">{item.group.name}</h4>
                    <p className="text-xs text-muted-foreground">{item.group.description}</p>
                  </div>

                  {/* Features Grid */}
                  <div className="divide-y divide-border/30">
                    {/* Collect all unique features across selected tiers */}
                    {(() => {
                      const allFeatures = new Set<string>();
                      Object.values(item.tierFeatures).forEach(features => {
                        features.forEach(f => allFeatures.add(f));
                      });
                      
                      return Array.from(allFeatures).map((feature, fIndex) => (
                        <div 
                          key={feature}
                          className="grid gap-4 px-4 py-2 hover:bg-muted/30 transition-colors"
                          style={{ gridTemplateColumns: `200px repeat(${selectedTiers.length}, 1fr)` }}
                        >
                          <span className="text-sm text-muted-foreground truncate" title={feature}>
                            {feature}
                          </span>
                          {selectedTiers.map((tier) => {
                            const hasFeature = item.tierFeatures[tier.id]?.includes(feature);
                            return (
                              <div key={tier.id} className="flex justify-center">
                                <AnimatePresence mode="wait">
                                  {hasFeature ? (
                                    <motion.div
                                      initial={{ scale: 0 }}
                                      animate={{ scale: 1 }}
                                      transition={{ 
                                        type: "spring",
                                        stiffness: 400,
                                        damping: 20,
                                        delay: fIndex * 0.02
                                      }}
                                      className="w-6 h-6 rounded-full bg-emerald-500/20 flex items-center justify-center"
                                    >
                                      <Check className="w-4 h-4 text-emerald-500" />
                                    </motion.div>
                                  ) : (
                                    <div className="w-6 h-6 rounded-full bg-muted/50 flex items-center justify-center">
                                      <X className="w-3 h-3 text-muted-foreground/50" />
                                    </div>
                                  )}
                                </AnimatePresence>
                              </div>
                            );
                          })}
                        </div>
                      ));
                    })()}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </ScrollArea>

        {/* Footer CTAs */}
        <div className="px-6 py-4 border-t border-border/50 bg-muted/30">
          <div className="flex flex-wrap gap-3 justify-center">
            {selectedTiers.map((tier) => (
              <Button
                key={tier.id}
                variant={tier.id === 'growth' ? 'default' : 'outline'}
                className={cn(
                  "gap-2",
                  tier.id === 'growth' && "btn-gradient"
                )}
                onClick={() => {
                  if (tier.id === 'enterprise') {
                    window.location.href = 'mailto:sales@myagent.ai';
                  } else {
                    onSelectTier(tier);
                    onClose();
                  }
                }}
              >
                {tier.id === 'enterprise' ? (
                  `Contact Sales`
                ) : (
                  <>
                    Choose {tier.label}
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </Button>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default TierComparisonTool;