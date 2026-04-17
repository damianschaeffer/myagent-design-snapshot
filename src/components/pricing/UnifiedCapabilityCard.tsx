import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, Plus } from "lucide-react";
import { BENEFIT_GROUPS, TierKey, getNewFeaturesAtTier } from "@/config/pricingBenefits";
import { BUSINESS_TIERS, BusinessRole, BusinessTier } from "@/config/businessTiers";
import { RELATIONSHIP_TIERS, formatPriceWithPeriod } from "@/config/pricing";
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

// Ordered tier keys for determining accrued tiers
const TIER_ORDER: TierKey[] = [
  "coffeeDate",
  "goingSteady",
  "movingIn",
  "engagement",
  "marriage",
  "powerCouple",
];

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

interface TierSectionProps {
  tierKey: TierKey;
  businessTier: BusinessTier;
  color: string;
  isCurrent?: boolean;
  isExpanded: boolean;
  onToggle: () => void;
  onRoleClick: (role: BusinessRole) => void;
  previousTierKey?: TierKey;
}

const TierSection: React.FC<TierSectionProps> = ({
  tierKey,
  businessTier,
  color,
  isCurrent = false,
  isExpanded,
  onToggle,
  onRoleClick,
  previousTierKey,
}) => {
  const TierIcon = businessTier.tierIcon;
  const newRoles = businessTier.newHires;
  const newServices = getNewServicesForTier(tierKey);
  const totalNewFeatures = newServices.reduce((sum, g) => sum + g.features.length, 0);
  const tier = RELATIONSHIP_TIERS[tierKey];

  // Calculate totals for summary display
  const getTotalAccrued = (tierKey: TierKey) => {
    const tierIndex = TIER_ORDER.indexOf(tierKey);
    let totalRoles = 0;
    let totalServices = 0;
    
    for (let i = 0; i <= tierIndex; i++) {
      const key = TIER_ORDER[i];
      const bt = BUSINESS_TIERS.find(t => t.id === TIER_KEY_TO_BUSINESS_ID[key]);
      if (bt) {
        totalRoles += bt.newHires.length;
      }
      const svcs = getNewServicesForTier(key);
      totalServices += svcs.reduce((sum, g) => sum + g.features.length, 0);
    }
    
    return { totalRoles, totalServices };
  };

  const { totalRoles: accruedRoles, totalServices: accruedServices } = getTotalAccrued(tierKey);

  if (isCurrent) {
    return (
      <div className="flex flex-col">
        {/* Sticky Header Container */}
        <div 
          className="flex-shrink-0 sticky top-0 z-20"
          style={{
            background: `hsl(var(--card))`,
          }}
        >
          {/* Card Header with Avatar - clean white, no gradient */}
          <div className="relative px-4 pt-2.5 pb-2">
            {/* Desktop/Tablet: Single row layout */}
            <div className="hidden sm:flex items-center gap-5">
              {/* Avatar with pulsing tier badge */}
              <div className="relative flex-shrink-0">
                <div 
                  className="absolute -inset-0.5 rounded-full opacity-40 blur-sm"
                  style={{ backgroundColor: color }}
                />
                <div 
                  className="relative w-14 h-14 rounded-full overflow-hidden"
                  style={{ boxShadow: `0 0 0 2px ${color}` }}
                >
                  <img
                    src={sophiaAvatar}
                    alt="Sophia"
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </div>
                <motion.div
                  className="absolute -bottom-2 -right-3 w-8 h-8 rounded-full flex items-center justify-center shadow-lg"
                  style={{ 
                    backgroundColor: color,
                    boxShadow: `0 0 12px ${color}80`
                  }}
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                >
                  <TierIcon className="w-4 h-4 text-white" />
                </motion.div>
              </div>
              
              {/* Tier Info - Left Side: Tier-colored name (larger), bold price */}
              <div className="flex-1 min-w-0">
                <span 
                  className="font-bold text-2xl block"
                  style={{ color }}
                >
                  {businessTier.tierName}
                </span>
                <span className="text-lg font-bold text-foreground block">
                  {formatPriceWithPeriod(tier)}
                </span>
              </div>

              {/* Summary Stats - Right Side (Roles solid, Services outline) - match role pill padding */}
              <div className="flex items-center gap-2 text-right">
                <div 
                  className="flex items-center gap-2 py-1 px-3 rounded-full"
                  style={{ backgroundColor: color }}
                >
                  <span className="text-sm font-medium text-white/90">
                    Total Roles
                  </span>
                  <span className="text-sm font-bold text-white">
                    {accruedRoles}
                  </span>
                </div>
                <div 
                  className="flex items-center gap-2 py-1 px-3 rounded-full bg-background"
                  style={{ border: `2px solid ${color}` }}
                >
                  <span className="text-sm font-medium" style={{ color }}>
                    Total Services
                  </span>
                  <span className="text-sm font-bold" style={{ color }}>
                    {accruedServices}
                  </span>
                </div>
              </div>
            </div>

            {/* Mobile: Stacked layout */}
            <div className="flex sm:hidden flex-col gap-1.5">
              {/* Top row: Avatar, name/price */}
              <div className="flex items-center gap-4">
                <div className="relative flex-shrink-0">
                  <div 
                    className="absolute -inset-0.5 rounded-full opacity-40 blur-sm"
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
                  <motion.div
                    className="absolute -bottom-1.5 -right-2 w-6 h-6 rounded-full flex items-center justify-center shadow-lg"
                    style={{ 
                      backgroundColor: color,
                      boxShadow: `0 0 10px ${color}80`
                    }}
                    animate={{ scale: [1, 1.1, 1] }}
                    transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                  >
                    <TierIcon className="w-3 h-3 text-white" />
                  </motion.div>
                </div>
                
                <div className="flex-1 min-w-0">
                  <span 
                    className="font-bold text-xl block"
                    style={{ color }}
                  >
                    {businessTier.tierName}
                  </span>
                  <span className="text-base font-bold text-foreground block">
                    {formatPriceWithPeriod(tier)}
                  </span>
                </div>
              </div>

              {/* Bottom row: Stats inline (Roles solid, Services outline) - match role pill padding */}
              <div className="flex items-center justify-center gap-2">
                <div 
                  className="flex items-center gap-1.5 py-1 px-3 rounded-full"
                  style={{ backgroundColor: color }}
                >
                  <span className="text-sm font-medium text-white/90">Roles</span>
                  <span className="text-sm font-bold text-white">{accruedRoles}</span>
                </div>
                <div 
                  className="flex items-center gap-1.5 py-1 px-3 rounded-full bg-background"
                  style={{ border: `2px solid ${color}` }}
                >
                  <span className="text-sm font-medium" style={{ color }}>Services</span>
                  <span className="text-sm font-bold" style={{ color }}>{accruedServices}</span>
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

        {/* Content Area */}
        <div className="px-4 pb-4">
          <AnimatePresence>
            {isExpanded && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                {/* New Roles - Solid pills with white text - 2 columns on tablet+ */}
                {newRoles.length > 0 && (
                  <div className="mt-3">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {newRoles.map((role) => (
                        <button
                          key={role.id}
                          onClick={() => onRoleClick(role)}
                          className="inline-flex items-center gap-2 py-1 px-3 rounded-full cursor-pointer hover:opacity-90 hover:shadow-md transition-all text-white justify-start"
                          style={{ backgroundColor: color }}
                        >
                          <role.icon className="w-3.5 h-3.5" />
                          <span className="text-sm font-medium truncate">
                            {role.title}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Services - Outline pills with icons - 2 columns on tablet+ */}
                {newServices.length > 0 && (
                  <div className="mt-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {newServices.flatMap((group) =>
                        group.features.map((feature, idx) => {
                          const ServiceIcon = getServiceIcon(feature.name);
                          return (
                            <div 
                              key={`${group.groupName}-${idx}`}
                              className="inline-flex items-center gap-2 py-1 px-2 rounded-full bg-background"
                              style={{ border: `1.5px solid ${color}50` }}
                            >
                              <ServiceIcon className="w-3.5 h-3.5 flex-shrink-0" style={{ color }} />
                              <span className="text-sm text-foreground/80 truncate">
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
        </div>
      </div>
    );
  }

  // Accrued tier layout - collapsible with "+" prefix
  const sectionRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    if (isExpanded && sectionRef.current) {
      setTimeout(() => {
        sectionRef.current?.scrollIntoView({ 
          behavior: 'smooth', 
          block: 'nearest'
        });
      }, 100);
    }
  }, [isExpanded]);

  return (
    <div ref={sectionRef} className="border-t border-border/50">
      {/* Accrued Tier Header - styled pills matching comparison view */}
      <button
        onClick={onToggle}
        className="w-full px-4 py-2.5 flex items-center justify-between hover:bg-muted/30 transition-colors"
      >
        <div className="flex items-center gap-2.5">
          <div 
            className="w-6 h-6 rounded-full flex items-center justify-center"
            style={{ backgroundColor: color }}
          >
            <Plus className="w-3 h-3 text-white" />
          </div>
          <span 
            className="font-semibold text-base"
            style={{ color }}
          >
            {businessTier.tierName}
          </span>
          {/* Number-only pills matching comparison view */}
          <div className="flex items-center gap-1.5">
            <div 
              className="flex items-center gap-1 px-2 py-0.5 rounded-full"
              style={{ backgroundColor: color }}
            >
              <span className="text-sm font-bold text-white">{newRoles.length}</span>
              <span className="text-xs text-white/80">Role{newRoles.length !== 1 ? 's' : ''}</span>
            </div>
            <div 
              className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-background"
              style={{ border: `1.5px solid ${color}` }}
            >
              <span className="text-sm font-bold" style={{ color }}>{totalNewFeatures}</span>
              <span className="text-xs" style={{ color: `${color}cc` }}>Services</span>
            </div>
          </div>
        </div>
        <motion.div
          animate={{ rotate: isExpanded ? 180 : 0 }}
          transition={{ duration: 0.2 }}
        >
          <ChevronDown className="w-5 h-5 text-muted-foreground" />
        </motion.div>
      </button>

      {/* Expandable Content */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-6 pb-5">
              {/* Roles - Solid pills */}
              {newRoles.length > 0 && (
                <div className="mt-2">
                  <div className="flex flex-wrap gap-2">
                    {newRoles.map((role) => (
                      <motion.button
                        key={role.id}
                        onClick={() => onRoleClick(role)}
                        className="inline-flex items-center gap-2 py-1 px-3 rounded-full cursor-pointer hover:opacity-90 hover:shadow-md transition-all text-white"
                        style={{ backgroundColor: color }}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                      >
                        <role.icon className="w-3.5 h-3.5" />
                        <span className="text-sm font-medium">
                          {role.title}
                        </span>
                      </motion.button>
                    ))}
                  </div>
                </div>
              )}

              {/* Services - Outline pills with icons */}
              {newServices.length > 0 && (
                <div className="mt-4">
                  <div className="flex flex-wrap gap-2">
                    {newServices.flatMap((group) =>
                      group.features.map((feature, idx) => {
                        const ServiceIcon = getServiceIcon(feature.name);
                        return (
                          <div 
                            key={`${group.groupName}-${idx}`}
                            className="inline-flex items-center gap-2 py-1 px-2 rounded-full bg-background"
                            style={{ border: `1.5px solid ${color}50` }}
                          >
                            <ServiceIcon className="w-3.5 h-3.5 flex-shrink-0" style={{ color }} />
                            <span className="text-sm text-foreground/80">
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
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

interface UnifiedCapabilityCardProps {
  selectedTier: TierKey;
  previousTierKey?: TierKey;
}

export const UnifiedCapabilityCard: React.FC<UnifiedCapabilityCardProps> = ({
  selectedTier,
  previousTierKey,
}) => {
  const [selectedRole, setSelectedRole] = useState<BusinessRole | null>(null);

  const businessTier = BUSINESS_TIERS.find(t => t.id === TIER_KEY_TO_BUSINESS_ID[selectedTier]);
  
  // Get accrued tiers (all tiers below the selected tier)
  const selectedTierIndex = TIER_ORDER.indexOf(selectedTier);
  const accruedTierKeys = TIER_ORDER.slice(0, selectedTierIndex).reverse(); // Show most recent first
  
  // All tier keys including current
  const allTierKeys = [selectedTier, ...accruedTierKeys];
  
  // Start with all tiers expanded
  const [expandedTiers, setExpandedTiers] = useState<Set<TierKey>>(new Set(allTierKeys));

  // Reset expanded state when tier changes - always start fully expanded
  useEffect(() => {
    setExpandedTiers(new Set(allTierKeys));
  }, [selectedTier]);

  if (!businessTier) return null;

  const color = TIER_COLORS[selectedTier];

  const toggleTier = (tierKey: TierKey) => {
    setExpandedTiers((prev) => {
      const next = new Set(prev);
      if (next.has(tierKey)) {
        next.delete(tierKey);
      } else {
        next.add(tierKey);
      }
      return next;
    });
  };

  const handleRoleClick = (role: BusinessRole) => {
    setSelectedRole(role);
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="bg-card border border-border rounded-xl overflow-hidden max-h-[50vh] flex flex-col"
        style={{ borderTop: `4px solid ${color}` }}
      >
        {/* Scrollable container for ALL content */}
        <div className="flex-1 overflow-y-auto">
          {/* Current Tier Section */}
          <TierSection
            tierKey={selectedTier}
            businessTier={businessTier}
            color={color}
            isCurrent={true}
            isExpanded={expandedTiers.has(selectedTier)}
            onToggle={() => toggleTier(selectedTier)}
            onRoleClick={handleRoleClick}
            previousTierKey={previousTierKey}
          />

          {/* Accrued Tiers */}
          {accruedTierKeys.map((tierKey, index) => {
            const accruedBusinessTier = BUSINESS_TIERS.find(t => t.id === TIER_KEY_TO_BUSINESS_ID[tierKey]);
            if (!accruedBusinessTier) return null;

            const accruedColor = TIER_COLORS[tierKey];
            const prevTierKey = index < accruedTierKeys.length - 1 ? accruedTierKeys[index + 1] : undefined;

            return (
              <TierSection
                key={tierKey}
                tierKey={tierKey}
                businessTier={accruedBusinessTier}
                color={accruedColor}
                isCurrent={false}
                isExpanded={expandedTiers.has(tierKey)}
                onToggle={() => toggleTier(tierKey)}
                onRoleClick={handleRoleClick}
                previousTierKey={prevTierKey}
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
        isNew={false}
      />
    </>
  );
};

export default UnifiedCapabilityCard;
