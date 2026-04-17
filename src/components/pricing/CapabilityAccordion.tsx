import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, Sparkles, Check } from "lucide-react";
import { BENEFIT_GROUPS, TierKey, getNewFeaturesAtTier, TIER_ORDER } from "@/config/pricingBenefits";
import { RELATIONSHIP_TIERS } from "@/config/pricing";
import { BUSINESS_TIERS, BusinessRole } from "@/config/businessTiers";

// Tier colors from canonical spec
const TIER_COLORS: Record<TierKey, string> = {
  coffeeDate: "#06B6D4",
  goingSteady: "#3B82F6",
  movingIn: "#A855F7",
  engagement: "#F97316",
  marriage: "#EF4444",
  powerCouple: "#22C55E",
};

interface CapabilityAccordionProps {
  selectedTier: TierKey;
}

export const CapabilityAccordion: React.FC<CapabilityAccordionProps> = ({
  selectedTier,
}) => {
  const [expandedTiers, setExpandedTiers] = useState<Set<TierKey>>(new Set([selectedTier]));
  
  const toggleTier = (tierKey: TierKey) => {
    const newExpanded = new Set(expandedTiers);
    if (newExpanded.has(tierKey)) {
      newExpanded.delete(tierKey);
    } else {
      newExpanded.add(tierKey);
    }
    setExpandedTiers(newExpanded);
  };

  // Get NEW services for a specific tier (grouped by benefit group)
  const getNewServicesForTier = (tierKey: TierKey) => {
    const services: { groupName: string; features: { name: string; isDoneForYou?: boolean }[] }[] = [];
    
    BENEFIT_GROUPS.forEach((group) => {
      const newFeatures = getNewFeaturesAtTier(tierKey, group);
      if (newFeatures.length > 0) {
        services.push({
          groupName: group.name,
          features: newFeatures,
        });
      }
    });
    
    return services;
  };

  // Get new business roles for a tier
  const getNewRolesForTier = (tierKey: TierKey): BusinessRole[] => {
    const tier = RELATIONSHIP_TIERS[tierKey];
    const businessTier = BUSINESS_TIERS.find(t => t.id === tier.id);
    return businessTier?.newHires || [];
  };

  // Get tiers up to and including the selected tier
  const selectedTierIndex = TIER_ORDER.indexOf(selectedTier);
  const tiersToShow = TIER_ORDER.slice(0, selectedTierIndex + 1);

  return (
    <div className="space-y-3">
      {tiersToShow.map((tierKey, index) => {
        const tier = RELATIONSHIP_TIERS[tierKey];
        const businessTier = BUSINESS_TIERS.find(t => t.id === tier.id);
        const TierIcon = businessTier?.tierIcon;
        const color = TIER_COLORS[tierKey];
        const isExpanded = expandedTiers.has(tierKey);
        const isCurrentTier = tierKey === selectedTier;
        const newServices = getNewServicesForTier(tierKey);
        const newRoles = getNewRolesForTier(tierKey);
        const totalNewFeatures = newServices.reduce((sum, g) => sum + g.features.length, 0);

        return (
          <motion.div
            key={tierKey}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className="bg-card border border-border rounded-xl overflow-hidden"
            style={{ borderTop: `3px solid ${color}` }}
          >
            {/* Accordion Header */}
            <button
              onClick={() => toggleTier(tierKey)}
              className="w-full flex items-center justify-between p-4 hover:bg-muted/30 transition-colors"
            >
              <div className="flex items-center gap-3">
                {/* Tier Icon */}
                {TierIcon && (
                  <div 
                    className="w-10 h-10 rounded-lg flex items-center justify-center"
                    style={{ backgroundColor: `${color}20` }}
                  >
                    <TierIcon className="w-5 h-5" style={{ color }} />
                  </div>
                )}
                
                <div className="text-left">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-foreground">{tier.label}</span>
                    {isCurrentTier && (
                      <span 
                        className="text-[10px] font-bold px-2 py-0.5 rounded-full text-white flex items-center gap-1"
                        style={{ backgroundColor: color }}
                      >
                        <Sparkles className="w-3 h-3" />
                        CURRENT
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {totalNewFeatures} new services • {newRoles.length} new role{newRoles.length !== 1 ? 's' : ''}
                  </span>
                </div>
              </div>
              
              <motion.div
                animate={{ rotate: isExpanded ? 180 : 0 }}
                transition={{ duration: 0.2 }}
              >
                <ChevronDown className="w-5 h-5 text-muted-foreground" />
              </motion.div>
            </button>

            {/* Accordion Content */}
            <AnimatePresence>
              {isExpanded && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="px-4 pb-4 pt-0 border-t border-border/50">
                    {/* New Roles Section */}
                    {newRoles.length > 0 && (
                      <div className="mt-3">
                        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                          New Agent Roles
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {newRoles.map((role) => (
                            <div
                              key={role.id}
                              className="inline-flex items-center gap-2 py-1.5 px-3 rounded-full bg-background"
                              style={{ border: `2px solid ${color}` }}
                            >
                              <div 
                                className="w-5 h-5 rounded-full flex items-center justify-center"
                                style={{ backgroundColor: color }}
                              >
                                <role.icon className="w-2.5 h-2.5 text-white" />
                              </div>
                              <span className="text-xs font-medium text-foreground">
                                {role.title}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* New Services Section */}
                    {newServices.length > 0 && (
                      <div className="mt-4">
                        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                          Services Unlocked
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1">
                          {newServices.flatMap((group) =>
                            group.features.map((feature, idx) => (
                              <div 
                                key={`${group.groupName}-${idx}`}
                                className="flex items-center gap-2 py-1"
                              >
                                <Check className="w-4 h-4 flex-shrink-0" style={{ color }} />
                                <span className="text-sm text-foreground/80">
                                  {feature.isDoneForYou && "🪄 "}
                                  {feature.name}
                                </span>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        );
      })}
    </div>
  );
};

export default CapabilityAccordion;
