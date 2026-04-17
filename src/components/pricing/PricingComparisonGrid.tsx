import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Minus, Info, ChevronDown, ChevronUp } from "lucide-react";
import { PRICING_DISPLAY_TIERS, type Tier } from "@/config/pricing";
import {
  BENEFIT_GROUPS,
  tierHasBenefitGroup,
  getFeaturesForTier,
  getNewFeaturesAtTier,
  type TierKey,
} from "@/config/pricingBenefits";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface PricingComparisonGridProps {
  onSelectTier?: (tier: Tier) => void;
}

export const PricingComparisonGrid = ({ onSelectTier }: PricingComparisonGridProps) => {
  const [showAllFeatures, setShowAllFeatures] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [isAnimating, setIsAnimating] = useState(false);

  const toggleGroup = (groupId: string) => {
    setExpandedGroups(prev => {
      const next = new Set(prev);
      if (next.has(groupId)) {
        next.delete(groupId);
      } else {
        next.add(groupId);
      }
      return next;
    });
  };

  // Map display tiers to tier keys
  const tierKeyMap: Record<string, TierKey> = {
    starter: 'coffeeDate',
    essential: 'goingSteady',
    growth: 'movingIn',
    pro: 'engagement',
    marriage: 'marriage',
    enterprise: 'powerCouple',
  };

  const displayedGroups = showAllFeatures 
    ? BENEFIT_GROUPS 
    : BENEFIT_GROUPS.slice(0, 8);

  // Trigger animation when grid becomes visible
  const handleViewChange = () => {
    setIsAnimating(true);
    setTimeout(() => setIsAnimating(false), 1500);
  };

  // Checkmark animation variants
  const checkmarkVariants = {
    hidden: { scale: 0, opacity: 0 },
    visible: (i: number) => ({
      scale: 1,
      opacity: 1,
      transition: {
        type: "spring" as const,
        stiffness: 500,
        damping: 20,
        delay: i * 0.03,
      },
    }),
  };

  return (
    <div className="w-full">
      {/* Toggle Button */}
      <div className="flex justify-center mb-8">
        <Button
          variant="outline"
          onClick={() => {
            setShowAllFeatures(!showAllFeatures);
            handleViewChange();
          }}
          className="gap-2"
        >
          {showAllFeatures ? (
            <>
              <ChevronUp className="w-4 h-4" />
              Show Key Highlights
            </>
          ) : (
            <>
              <ChevronDown className="w-4 h-4" />
              See All Features ({BENEFIT_GROUPS.length} categories)
            </>
          )}
        </Button>
      </div>

      {/* Desktop Grid */}
      <div className="hidden lg:block overflow-x-auto">
        <motion.table 
          className="w-full border-collapse"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          onViewportEnter={handleViewChange}
        >
          {/* Header Row */}
          <thead>
            <tr>
              <th className="text-left p-4 bg-muted/30 rounded-tl-lg min-w-[200px]">
                <span className="text-sm font-medium text-muted-foreground">
                  What You Get
                </span>
              </th>
              {PRICING_DISPLAY_TIERS.map((tier, index) => {
                const Icon = tier.icon;
                const isPopular = tier.id === 'growth';
                const isLast = index === PRICING_DISPLAY_TIERS.length - 1;
                
                return (
                  <th
                    key={tier.id}
                    className={cn(
                      "text-center p-3 min-w-[140px] relative",
                      isPopular && "bg-primary/10",
                      !isPopular && "bg-muted/30",
                      isLast && "rounded-tr-lg"
                    )}
                  >
                    {isPopular && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                        <span className="bg-primary text-primary-foreground text-xs font-semibold px-3 py-1 rounded-full whitespace-nowrap">
                          Most Popular
                        </span>
                      </div>
                    )}
                    <motion.div 
                      className="flex flex-col items-center gap-1.5"
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                    >
                      <div className={`p-2 rounded-full bg-gradient-to-br ${tier.gradient}`}>
                        <Icon className={`w-5 h-5 ${tier.iconColor}`} />
                      </div>
                      <span className="font-semibold text-foreground text-sm">
                        {tier.label}
                      </span>
                      <span className="text-lg font-bold text-foreground">
                        {tier.price ? `$${tier.price}` : 'Custom'}
                        {tier.price && <span className="text-xs font-normal text-muted-foreground">/mo</span>}
                      </span>
                    </motion.div>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody>
            <AnimatePresence mode="popLayout">
              {displayedGroups.map((group, groupIndex) => {
                
                return (
                  <motion.tr
                    key={group.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ delay: groupIndex * 0.05 }}
                    className={cn(
                      "border-b border-border/50 group/row hover:bg-muted/20 transition-colors",
                      groupIndex % 2 === 0 && "bg-muted/10"
                    )}
                  >
                    {/* Benefit Group Name */}
                    <td className="p-4">
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button
                              onClick={() => toggleGroup(group.id)}
                              className="flex items-center gap-2 text-left hover:text-primary transition-colors"
                            >
                              <span className="font-medium text-foreground text-sm">
                                {group.name}
                              </span>
                              <Info className="w-3.5 h-3.5 text-muted-foreground opacity-0 group-hover/row:opacity-100 transition-opacity" />
                            </button>
                          </TooltipTrigger>
                          <TooltipContent side="right" className="max-w-xs">
                            <p className="font-medium mb-1">{group.name}</p>
                            <p className="text-xs text-muted-foreground">{group.description}</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </td>

                    {/* Tier Cells */}
                    {PRICING_DISPLAY_TIERS.map((tier, tierIndex) => {
                      const tierKey = tierKeyMap[tier.id];
                      const hasAccess = tierHasBenefitGroup(tierKey, group);
                      const features = getFeaturesForTier(tierKey, group);
                      const newFeatures = getNewFeaturesAtTier(tierKey, group);
                      const hasNewFeatures = newFeatures.length > 0;
                      const isPopular = tier.id === 'growth';
                      const animationIndex = groupIndex * 6 + tierIndex;

                      return (
                        <td
                          key={tier.id}
                          className={cn(
                            "text-center p-3",
                            isPopular && "bg-primary/5"
                          )}
                        >
                          {hasAccess ? (
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <motion.div 
                                    className="flex items-center justify-center"
                                    variants={checkmarkVariants}
                                    initial="hidden"
                                    animate="visible"
                                    custom={animationIndex}
                                  >
                                    {hasNewFeatures ? (
                                      <div className="relative">
                                        <motion.div
                                          initial={{ scale: 0 }}
                                          animate={{ scale: 1 }}
                                          transition={{ 
                                            type: "spring", 
                                            stiffness: 500, 
                                            damping: 15,
                                            delay: animationIndex * 0.03 
                                          }}
                                        >
                                          <Check className="w-5 h-5 text-emerald-500" />
                                        </motion.div>
                                        {tierKey !== group.startsAtTier && (
                                          <motion.span 
                                            className="absolute -top-1 -right-1 w-2 h-2 bg-amber-400 rounded-full"
                                            initial={{ scale: 0 }}
                                            animate={{ scale: 1 }}
                                            transition={{ delay: animationIndex * 0.03 + 0.2 }}
                                          />
                                        )}
                                      </div>
                                    ) : (
                                      <motion.div
                                        initial={{ scale: 0 }}
                                        animate={{ scale: 1 }}
                                        transition={{ 
                                          type: "spring", 
                                          stiffness: 500, 
                                          damping: 15,
                                          delay: animationIndex * 0.03 
                                        }}
                                      >
                                        <Check className="w-5 h-5 text-emerald-500/70" />
                                      </motion.div>
                                    )}
                                  </motion.div>
                                </TooltipTrigger>
                                <TooltipContent 
                                  side="top" 
                                  className="max-w-xs"
                                  sideOffset={5}
                                >
                                  <motion.div
                                    initial={{ opacity: 0, scale: 0.95 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    transition={{ duration: 0.2 }}
                                  >
                                    <p className="font-medium mb-2 text-xs">
                                      {features.length} feature{features.length !== 1 && 's'} included
                                    </p>
                                    <ul className="space-y-1">
                                      {features.slice(0, 6).map((f, i) => (
                                        <li key={i} className="text-xs flex items-center gap-1.5">
                                          <Check className="w-3 h-3 text-emerald-500 shrink-0" />
                                          <span>
                                            {f.name}
                                            {f.hasUsageFees && <span className="text-amber-400">*</span>}
                                            {f.isDoneForYou && (
                                              <span className="ml-1 text-[10px] bg-violet-500/20 text-violet-400 px-1 rounded">
                                                DFY
                                              </span>
                                            )}
                                          </span>
                                        </li>
                                      ))}
                                      {features.length > 6 && (
                                        <li className="text-xs text-muted-foreground">
                                          +{features.length - 6} more...
                                        </li>
                                      )}
                                    </ul>
                                  </motion.div>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          ) : (
                            <Minus className="w-5 h-5 text-muted-foreground/30 mx-auto" />
                          )}
                        </td>
                      );
                    })}
                  </motion.tr>
                );
              })}
            </AnimatePresence>
          </tbody>
        </motion.table>
      </div>

      {/* Mobile Cards - Swipeable */}
      <MobileComparisonCards 
        groups={displayedGroups}
        tierKeyMap={tierKeyMap}
        onSelectTier={onSelectTier}
      />

      {/* Footnotes */}
      <div className="mt-6 space-y-2 text-xs text-muted-foreground px-4">
        <p>
          <span className="text-amber-400">*</span> Additional usage fees apply for advertising spend
        </p>
        <p>
          <span className="inline-block px-1.5 py-0.5 bg-violet-500/20 text-violet-400 rounded text-[10px] mr-1">
            DFY
          </span>
          Done-for-you service with individual service charge
        </p>
      </div>
    </div>
  );
};

// Mobile comparison cards component
interface MobileComparisonCardsProps {
  groups: typeof BENEFIT_GROUPS;
  tierKeyMap: Record<string, TierKey>;
  onSelectTier?: (tier: Tier) => void;
}

const MobileComparisonCards = ({ groups, tierKeyMap, onSelectTier }: MobileComparisonCardsProps) => {
  const [currentTierIndex, setCurrentTierIndex] = useState(2); // Start at Moving In (popular)
  const [touchStart, setTouchStart] = useState<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStart(e.touches[0].clientX);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStart === null) return;
    const touchEnd = e.changedTouches[0].clientX;
    const diff = touchStart - touchEnd;
    
    if (Math.abs(diff) > 50) {
      if (diff > 0 && currentTierIndex < PRICING_DISPLAY_TIERS.length - 1) {
        setCurrentTierIndex(currentTierIndex + 1);
      } else if (diff < 0 && currentTierIndex > 0) {
        setCurrentTierIndex(currentTierIndex - 1);
      }
    }
    setTouchStart(null);
  };

  return (
    <div className="lg:hidden">
      {/* Tier Navigation */}
      <div className="flex justify-center gap-1 mb-6 overflow-x-auto pb-2 px-4">
        {PRICING_DISPLAY_TIERS.map((tier, index) => {
          const Icon = tier.icon;
          const isActive = index === currentTierIndex;
          
          return (
            <motion.button
              key={tier.id}
              onClick={() => setCurrentTierIndex(index)}
              whileTap={{ scale: 0.95 }}
              className={cn(
                "flex flex-col items-center gap-1 px-3 py-2 rounded-lg transition-all min-w-fit",
                isActive 
                  ? `bg-gradient-to-br ${tier.gradient} shadow-lg` 
                  : "bg-muted/30 hover:bg-muted/50"
              )}
            >
              <Icon className={`w-4 h-4 ${isActive ? tier.iconColor : 'text-muted-foreground'}`} />
              <span className={cn(
                "text-xs font-medium whitespace-nowrap",
                isActive ? "text-foreground" : "text-muted-foreground"
              )}>
                {tier.label.split(' ')[0]}
              </span>
            </motion.button>
          );
        })}
      </div>

      {/* Current Tier Details */}
      <div 
        className="px-4"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={currentTierIndex}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
          >
            {(() => {
              const tier = PRICING_DISPLAY_TIERS[currentTierIndex];
              const tierKey = tierKeyMap[tier.id];
              const Icon = tier.icon;

              return (
                <motion.div 
                  className={cn(
                    "rounded-2xl p-6 mb-6",
                    `bg-gradient-to-br ${tier.gradient}`
                  )}
                  whileHover={{ y: -4 }}
                  transition={{ duration: 0.2 }}
                >
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-3 bg-background/20 rounded-xl backdrop-blur-sm">
                      <Icon className={`w-8 h-8 ${tier.iconColor}`} />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-foreground">{tier.label}</h3>
                      <p className="text-sm text-muted-foreground">{tier.caption}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-baseline gap-1 mb-4">
                    <span className="text-4xl font-bold text-foreground">
                      {tier.price ? `$${tier.price}` : 'Custom'}
                    </span>
                    {tier.price && (
                      <span className="text-muted-foreground">/month</span>
                    )}
                  </div>

                  <Button 
                    className="w-full btn-gradient hover:opacity-90 hover:shadow-lg transition-all"
                    onClick={() => onSelectTier?.(tier)}
                  >
                    {currentTierIndex === 0 ? 'Start Here' : 'Grow to This Tier'}
                  </Button>
                </motion.div>
              );
            })()}

            {/* Benefits for this tier */}
            <div className="space-y-4">
              {groups.map((group, index) => {
                const tierKey = tierKeyMap[PRICING_DISPLAY_TIERS[currentTierIndex].id];
                const hasAccess = tierHasBenefitGroup(tierKey, group);
                const features = getFeaturesForTier(tierKey, group);

                if (!hasAccess) return null;

                return (
                  <motion.div
                    key={group.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="bg-card border border-border/50 rounded-xl p-4"
                  >
                    <h4 className="font-semibold text-foreground mb-2 flex items-center gap-2">
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", stiffness: 500, damping: 15, delay: index * 0.05 }}
                      >
                        <Check className="w-4 h-4 text-emerald-500" />
                      </motion.div>
                      {group.name}
                    </h4>
                    <ul className="space-y-1.5 ml-6">
                      {features.slice(0, 4).map((f, i) => (
                        <li key={i} className="text-sm text-muted-foreground flex items-center gap-2">
                          <span className="w-1 h-1 rounded-full bg-muted-foreground" />
                          {f.name}
                          {f.hasUsageFees && <span className="text-amber-400 text-xs">*</span>}
                        </li>
                      ))}
                      {features.length > 4 && (
                        <li className="text-sm text-primary">
                          +{features.length - 4} more features
                        </li>
                      )}
                    </ul>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Swipe hint */}
      <p className="text-center text-xs text-muted-foreground mt-4">
        ← Swipe or tap tier buttons to compare →
      </p>
    </div>
  );
};

export default PricingComparisonGrid;
