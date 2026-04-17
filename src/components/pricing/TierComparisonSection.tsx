import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronRight, ChevronDown, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RELATIONSHIP_TIERS, formatPriceWithPeriod } from "@/config/pricing";
import { BENEFIT_GROUPS, TierKey, getNewFeaturesAtTier, TIER_ORDER } from "@/config/pricingBenefits";
import { BUSINESS_TIERS, BusinessRole, BusinessTier } from "@/config/businessTiers";
import { RoleDetailModal } from "@/components/RoleDetailModal";
import { getServiceIcon } from "@/config/serviceIcons";
import sophiaAvatar from "@/assets/sophia-thumbnail.png";

// Tier colors from canonical spec
const TIER_COLORS: Record<TierKey, string> = {
  coffeeDate: "#06B6D4",
  goingSteady: "#3B82F6",
  movingIn: "#A855F7",
  engagement: "#F97316",
  marriage: "#EF4444",
  powerCouple: "#22C55E",
};

// Map TierKey to Business Tier ID
const TIER_KEY_TO_BUSINESS_ID: Record<TierKey, string> = {
  coffeeDate: "starter",
  goingSteady: "foundation",
  movingIn: "essential",
  engagement: "growth",
  marriage: "pro",
  powerCouple: "enterprise",
};

// Get new services for a specific tier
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

interface TierCardProps {
  tierKey: TierKey;
  businessTier: BusinessTier;
  color: string;
  onSelectTier: (tierKey: TierKey) => void;
  onRoleClick: (role: BusinessRole) => void;
  accruedTierKeys: TierKey[];
}

const TierCard: React.FC<TierCardProps> = ({
  tierKey,
  businessTier,
  color,
  onSelectTier,
  onRoleClick,
  accruedTierKeys,
}) => {
  // Start with ALL tiers expanded by default (current + all accrued)
  const [expandedTiers, setExpandedTiers] = useState<Set<TierKey>>(
    new Set([tierKey, ...accruedTierKeys])
  );
  
  const TierIcon = businessTier.tierIcon;
  const newRoles = businessTier.newHires;
  const newServices = getNewServicesForTier(tierKey);
  const totalNewFeatures = newServices.reduce((sum, g) => sum + g.features.length, 0);
  const tier = RELATIONSHIP_TIERS[tierKey];

  // Calculate total accrued roles and services
  const totalAccruedRoles = accruedTierKeys.reduce((sum, key) => {
    const bt = BUSINESS_TIERS.find(t => t.id === TIER_KEY_TO_BUSINESS_ID[key]);
    return sum + (bt?.newHires.length || 0);
  }, 0) + newRoles.length;

  const totalAccruedServices = accruedTierKeys.reduce((sum, key) => {
    const svcs = getNewServicesForTier(key);
    return sum + svcs.reduce((s, g) => s + g.features.length, 0);
  }, 0) + totalNewFeatures;

  const toggleTier = (key: TierKey) => {
    setExpandedTiers((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  return (
    <div 
      className="bg-card border border-border rounded-xl overflow-hidden flex flex-col max-h-[65vh]"
      style={{ borderTop: `4px solid ${color}` }}
    >
      {/* Sticky Header Container - includes avatar, price, and summary */}
      <div 
        className="flex-shrink-0"
        style={{
          background: `hsl(var(--card))`,
        }}
      >
        {/* Card Header - Compact vertical layout aligned with avatar */}
        <div className="relative px-2 py-1.5">
          <div className="flex items-center gap-3">
            {/* Avatar with Pulsing Power Badge - 48px avatar, 28px badge */}
            <div className="relative flex-shrink-0">
              <div 
                className="absolute -inset-1 rounded-full opacity-40 blur-sm"
                style={{ backgroundColor: color }}
              />
              <div 
                className="relative w-12 h-12 rounded-full overflow-hidden"
                style={{ boxShadow: `0 0 0 2px ${color}` }}
              >
                <img
                  src={sophiaAvatar}
                  alt="Sophia"
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>
              {/* Power Badge - Larger, pulsing tier icon */}
              <motion.div
                className="absolute -bottom-1.5 -right-2 w-7 h-7 rounded-full flex items-center justify-center shadow-lg"
                style={{ 
                  backgroundColor: color,
                  boxShadow: `0 0 0 2px hsl(var(--card)), 0 0 10px ${color}80`
                }}
                animate={{ 
                  scale: [1, 1.15, 1],
                  boxShadow: [
                    `0 0 0 2px hsl(var(--card)), 0 0 10px ${color}80`,
                    `0 0 0 2px hsl(var(--card)), 0 0 18px ${color}`,
                    `0 0 0 2px hsl(var(--card)), 0 0 10px ${color}80`
                  ]
                }}
                transition={{ 
                  duration: 2,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
              >
                <TierIcon className="w-4 h-4 text-white" />
              </motion.div>
            </div>
            
            {/* Tier Info - Tight vertical stack aligned with avatar height */}
            <div className="flex-1 min-w-0 flex flex-col justify-center">
              {/* Package Name - Tier colored, one size larger */}
              <span 
                className="font-bold text-xl leading-tight"
                style={{ color }}
              >
                {businessTier.tierName}
              </span>
              {/* Price - Neutral foreground, bold */}
              <span className="text-base font-bold text-foreground leading-tight">
                {formatPriceWithPeriod(tier)}
              </span>
              {/* Pills row - Tier colored, tight spacing */}
              <div className="flex items-center gap-1 mt-0.5">
                {/* Roles count - Solid pill */}
                <div 
                  className="inline-flex items-center justify-center gap-0.5 px-1.5 py-0.5 rounded-full"
                  style={{ backgroundColor: color }}
                >
                  <span className="text-xs font-bold text-white">
                    {totalAccruedRoles}
                  </span>
                  <span className="text-[10px] text-white/90">
                    Roles
                  </span>
                </div>
                {/* Services count - Outline pill */}
                <div 
                  className="inline-flex items-center justify-center gap-0.5 px-1.5 py-0.5 rounded-full bg-background"
                  style={{ border: `1.5px solid ${color}` }}
                >
                  <span className="text-xs font-bold" style={{ color }}>
                    {totalAccruedServices}
                  </span>
                  <span className="text-[10px]" style={{ color }}>
                    Services
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 3D Shadow Separator */}
        <div 
          className="h-2 relative"
          style={{
            background: `linear-gradient(180deg, 
              ${color}20 0%, 
              ${color}10 30%, 
              transparent 100%
            )`,
            boxShadow: `
              inset 0 1px 0 ${color}30,
              0 2px 8px -2px ${color}40,
              0 4px 12px -4px rgba(0,0,0,0.3)
            `,
          }}
        />
      </div>

      {/* Content Area - Scrollable with fixed header above */}
      <div className="flex-1 overflow-y-auto px-1 pb-4">
          {/* Current Tier Content */}
          <AnimatePresence>
            {expandedTiers.has(tierKey) && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                {/* New Roles - Solid pills with white text */}
                {newRoles.length > 0 && (
                  <div className="mt-2">
                    <div className="flex flex-wrap gap-1">
                      {newRoles.map((role) => (
                        <button
                          key={role.id}
                          onClick={() => onRoleClick(role)}
                          className="inline-flex items-center gap-1 py-0.5 px-1.5 rounded-full cursor-pointer hover:opacity-90 hover:shadow-md transition-all text-white"
                          style={{ backgroundColor: color }}
                        >
                          <role.icon className="w-3 h-3" />
                          <span className="text-[11px] font-medium whitespace-nowrap">
                            {role.title}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* New Services - Outline pills with icons */}
                {newServices.length > 0 && (
                  <div className="mt-2">
                    <div className="flex flex-wrap gap-1">
                      {newServices.flatMap((group) =>
                        group.features.map((feature, idx) => {
                          const ServiceIcon = getServiceIcon(feature.name);
                          return (
                            <div 
                              key={`${group.groupName}-${idx}`}
                              className="inline-flex items-center gap-1 py-0.5 px-1.5 rounded-full bg-background"
                              style={{ border: `1px solid ${color}40` }}
                            >
                              <ServiceIcon className="w-3 h-3 flex-shrink-0" style={{ color }} />
                              <span className="text-[11px] text-foreground/80 whitespace-nowrap">
                                {feature.isDoneForYou && "🪄 "}
                                {feature.name}
                              </span>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Accrued Tiers */}
          {accruedTierKeys.map((accruedKey) => {
            const accruedBusinessTier = BUSINESS_TIERS.find(t => t.id === TIER_KEY_TO_BUSINESS_ID[accruedKey]);
            if (!accruedBusinessTier) return null;

            const accruedColor = TIER_COLORS[accruedKey];
            const accruedRoles = accruedBusinessTier.newHires;
            const accruedServices = getNewServicesForTier(accruedKey);
            const accruedTotalFeatures = accruedServices.reduce((sum, g) => sum + g.features.length, 0);

            return (
              <div key={accruedKey} className="border-t border-border/50 mt-1.5 pt-1">
                {/* Accrued Tier Header - tier colored text for consistency */}
                <button
                  onClick={() => toggleTier(accruedKey)}
                  className="w-full flex items-center justify-between hover:bg-muted/30 transition-colors rounded py-0.5 px-0.5"
                >
                  <div className="flex items-center gap-1.5 min-w-0 flex-1">
                    <div 
                      className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0"
                      style={{ backgroundColor: accruedColor }}
                    >
                      <Plus className="w-2.5 h-2.5 text-white" />
                    </div>
                    <span 
                      className="font-bold text-sm truncate"
                      style={{ color: accruedColor }}
                    >
                      {accruedBusinessTier.tierName}
                    </span>
                  </div>
                  <motion.div
                    animate={{ rotate: expandedTiers.has(accruedKey) ? 180 : 0 }}
                    transition={{ duration: 0.2 }}
                    className="flex-shrink-0 ml-0.5"
                  >
                    <ChevronDown className="w-3 h-3 text-muted-foreground" />
                  </motion.div>
                </button>

                {/* Accrued Content */}
                <AnimatePresence>
                  {expandedTiers.has(accruedKey) && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div className="pt-1.5 space-y-1.5">
                        {/* Included Roles - Solid pills */}
                        {accruedRoles.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {accruedRoles.map((role) => (
                              <button
                                key={role.id}
                                onClick={() => onRoleClick(role)}
                                className="inline-flex items-center gap-1 py-0.5 px-1.5 rounded-full cursor-pointer hover:opacity-90 hover:shadow-md transition-all text-white"
                                style={{ backgroundColor: accruedColor }}
                              >
                                <role.icon className="w-3 h-3" />
                                <span className="text-[11px] font-medium whitespace-nowrap">
                                  {role.title}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}

                        {/* Included Services - Outline pills with icons */}
                        {accruedServices.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {accruedServices.flatMap((group) =>
                              group.features.map((feature, idx) => {
                                const ServiceIcon = getServiceIcon(feature.name);
                                return (
                                  <div 
                                    key={`${group.groupName}-${idx}`}
                                    className="inline-flex items-center gap-1 py-0.5 px-1.5 rounded-full bg-background"
                                    style={{ border: `1px solid ${accruedColor}40` }}
                                  >
                                    <ServiceIcon className="w-3 h-3 flex-shrink-0" style={{ color: accruedColor }} />
                                    <span className="text-[11px] text-foreground/80 whitespace-nowrap">
                                      {feature.isDoneForYou && "🪄 "}
                                      {feature.name}
                                    </span>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
      </div>

      {/* Select Button */}
      <div className="p-3 border-t border-border/50 mt-auto">
        <Button 
          size="sm"
          className="w-full text-white text-xs gap-1"
          style={{ backgroundColor: color }}
          onClick={() => onSelectTier(tierKey)}
        >
          Select {businessTier.tierName}
          <ChevronRight className="w-3 h-3" />
        </Button>
      </div>
    </div>
  );
};

interface TierComparisonSectionProps {
  onSelectTier: (tierKey: TierKey) => void;
}

export const TierComparisonSection: React.FC<TierComparisonSectionProps> = ({
  onSelectTier,
}) => {
  const [selectedRole, setSelectedRole] = useState<BusinessRole | null>(null);

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="w-full"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2">
          {TIER_ORDER.map((tierKey) => {
            const businessTier = BUSINESS_TIERS.find(t => t.id === TIER_KEY_TO_BUSINESS_ID[tierKey]);
            if (!businessTier) return null;
            
            const color = TIER_COLORS[tierKey];
            const tierIndex = TIER_ORDER.indexOf(tierKey);
            const accruedTierKeys = TIER_ORDER.slice(0, tierIndex).reverse();

            return (
              <TierCard
                key={tierKey}
                tierKey={tierKey}
                businessTier={businessTier}
                color={color}
                onSelectTier={onSelectTier}
                onRoleClick={setSelectedRole}
                accruedTierKeys={accruedTierKeys}
              />
            );
          })}
        </div>
      </motion.div>

      {/* Role Detail Modal */}
      <RoleDetailModal
        role={selectedRole}
        open={!!selectedRole}
        onOpenChange={(open) => !open && setSelectedRole(null)}
      />
    </>
  );
};

export default TierComparisonSection;
