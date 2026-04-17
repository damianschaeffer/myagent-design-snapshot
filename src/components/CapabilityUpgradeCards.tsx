import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  BUSINESS_TIERS, 
  BusinessTier, 
  BusinessRole,
  formatBusinessPrice 
} from "@/config/businessTiers";
import { CARDS_UNIFIED_TYPOGRAPHY } from "@/config/cardsUnified";
import { Badge } from "@/components/ui/badge";
import { 
  Unlock,
  Zap,
  Sparkles,
  Crown,
  Shield
} from "lucide-react";

// Capability badge that shows as an "unlocked power"
const CapabilityBadge: React.FC<{ 
  role: BusinessRole; 
  index: number;
  isNew?: boolean;
}> = ({ role, index, isNew = false }) => {
  const IconComponent = role.icon;
  
  return (
    <motion.div
      initial={{ scale: 0, opacity: 0, rotate: -10 }}
      animate={{ scale: 1, opacity: 1, rotate: 0 }}
      transition={{ 
        type: "spring", 
        stiffness: 400, 
        damping: 15,
        delay: index * 0.08
      }}
      className={`
        relative flex items-center gap-2 px-3 py-2 rounded-full 
        bg-gradient-to-r from-card to-card/80 
        border-2 shadow-lg
        ${isNew ? 'ring-2 ring-primary/50 ring-offset-2 ring-offset-background' : ''}
      `}
      style={{ 
        borderColor: role.color,
        boxShadow: `0 4px 12px ${role.color}30`
      }}
    >
      {/* Icon */}
      <div 
        className="w-6 h-6 rounded-full flex items-center justify-center"
        style={{ backgroundColor: role.color }}
      >
        <IconComponent className="w-3.5 h-3.5 text-white" />
      </div>
      
      {/* Label */}
      <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} font-medium text-foreground whitespace-nowrap`}>
        {role.title}
      </span>
      
      {/* New indicator */}
      {isNew && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: index * 0.08 + 0.2 }}
          className="absolute -top-1 -right-1"
        >
          <Sparkles className="w-4 h-4 text-primary" />
        </motion.div>
      )}
    </motion.div>
  );
};

// Central agent avatar with orbiting services
const AgentWithServices: React.FC<{ tier: BusinessTier }> = ({ tier }) => {
  const previousTierIndex = BUSINESS_TIERS.findIndex(t => t.id === tier.id) - 1;
  const previousTeam = previousTierIndex >= 0 ? BUSINESS_TIERS[previousTierIndex].totalTeam : [];
  const previousTeamIds = new Set(previousTeam.map(r => r.id));
  
  const TierIcon = tier.tierIcon;
  
  return (
    <div className="relative flex flex-col items-center py-8">
      {/* Central Agent Avatar */}
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="relative mb-8"
      >
        {/* Glow effect */}
        <div 
          className="absolute inset-0 rounded-full blur-2xl opacity-40"
          style={{ backgroundColor: tier.borderColor }}
        />
        
        {/* Avatar container */}
        <div 
          className="relative w-28 h-28 rounded-full flex items-center justify-center border-4"
          style={{ 
            borderColor: tier.borderColor,
            background: `linear-gradient(135deg, ${tier.borderColor}20, ${tier.borderColor}05)`
          }}
        >
          <TierIcon className="w-14 h-14" style={{ color: tier.borderColor }} />
          
          {/* Crown for higher tiers */}
          {tier.tierNumber >= 5 && (
            <motion.div
              initial={{ y: -10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="absolute -top-6"
            >
              <Crown className="w-8 h-8 text-yellow-500 fill-yellow-500/30" />
            </motion.div>
          )}
        </div>
        
        {/* Tier badge */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2 }}
          className="absolute -bottom-2 left-1/2 -translate-x-1/2"
        >
          <Badge 
            className="text-white text-xs px-3 py-1"
            style={{ backgroundColor: tier.borderColor }}
          >
            {tier.tierName}
          </Badge>
        </motion.div>
      </motion.div>
      
      {/* "Your MyAgent" label */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
        className="text-center mb-6"
      >
        <h3 className="text-xl font-bold text-foreground">Your MyAgent</h3>
        <p className="text-sm text-muted-foreground">
          {tier.totalTeam.length} services unlocked
        </p>
      </motion.div>
      
      {/* Services grid */}
      <div className="flex flex-wrap justify-center gap-2 max-w-md">
        <AnimatePresence mode="popLayout">
          {tier.totalTeam.map((role, index) => {
            const isNew = !previousTeamIds.has(role.id);
            return (
              <CapabilityBadge 
                key={role.id} 
                role={role} 
                index={index}
                isNew={isNew}
              />
            );
          })}
        </AnimatePresence>
      </div>
      
      {/* What's new message */}
      {tier.newHires.length > 0 && previousTierIndex >= 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="mt-6 flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20"
        >
          <Unlock className="w-4 h-4 text-primary" />
          <span className="text-sm text-primary font-medium">
            +{tier.newHires.length} new {tier.newHires.length === 1 ? 'service' : 'services'} unlocked
          </span>
        </motion.div>
      )}
    </div>
  );
};

// Narrow capability card
export const CapabilityTierCard: React.FC<{ 
  tier: BusinessTier; 
  onSelect: () => void;
  isSelected?: boolean;
}> = ({ tier, onSelect, isSelected }) => {
  const newServices = tier.newHires;
  const TierIcon = tier.tierIcon;
  
  return (
    <motion.div 
      whileHover={{ y: -2 }}
      className={`
        flex flex-col bg-card rounded-xl shadow-md hover:shadow-lg 
        transition-all duration-300 overflow-hidden h-full cursor-pointer
        ${isSelected ? 'ring-2 ring-offset-2 ring-offset-background' : ''}
      `}
      style={{ 
        borderTopColor: tier.borderColor, 
        borderTopWidth: 4, 
        borderTopStyle: 'solid',
        ...(isSelected && { '--tw-ring-color': tier.borderColor } as any)
      }}
      onClick={onSelect}
    >
      {/* Icon with upgrade indicator */}
      <div className="pt-5 flex justify-center relative">
        <div 
          className="w-12 h-12 rounded-xl flex items-center justify-center relative"
          style={{ backgroundColor: tier.borderColor }}
        >
          <TierIcon className="w-6 h-6 text-white" />
          
          {/* Upgrade sparkle */}
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: "spring" }}
            className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-background flex items-center justify-center"
          >
            <Zap className="w-3 h-3" style={{ color: tier.borderColor }} />
          </motion.div>
        </div>
      </div>
      
      {/* Content */}
      <div className="flex-1 p-4 text-center space-y-2">
        <h3 className="text-lg font-bold text-foreground">
          {tier.tierName}
        </h3>
        <p 
          className="text-sm font-semibold"
          style={{ color: tier.borderColor }}
        >
          {formatBusinessPrice(tier.price)}
        </p>
        
        {/* New services unlocked */}
        <div className="space-y-1">
          {newServices.slice(0, 2).map((role) => (
            <div 
              key={role.id}
              className="flex items-center justify-center gap-1.5 text-xs"
            >
              <Unlock className="w-3 h-3" style={{ color: role.color }} />
              <span className="text-muted-foreground truncate">
                {role.title} Unlocked
              </span>
            </div>
          ))}
          {newServices.length > 2 && (
            <p className="text-[10px] text-muted-foreground">
              +{newServices.length - 2} more services
            </p>
          )}
        </div>
        
        {/* Total services */}
        <div className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground mt-2">
          <Shield className="w-3.5 h-3.5" style={{ color: tier.borderColor }} />
          <span>{tier.totalTeam.length} total services</span>
        </div>
      </div>
      
      {/* Start Here Button */}
      <div className="p-4 pt-0">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onSelect();
          }}
          className="w-full py-2.5 rounded-lg text-sm font-medium text-white transition-all duration-200 hover:opacity-90 hover:shadow-md"
          style={{ backgroundColor: tier.borderColor }}
        >
          Start Here
        </button>
      </div>
    </motion.div>
  );
};

// Main capability upgrades view
export const CapabilityUpgradesView: React.FC<{
  selectedTier: BusinessTier;
  onSelectTier: (tierId: string) => void;
}> = ({ selectedTier, onSelectTier }) => {
  return (
    <div className="space-y-8">
      {/* Header messaging */}
      <div className="text-center space-y-2">
        <div className="flex items-center justify-center gap-2">
          <Zap className="w-5 h-5 text-primary" />
          <span className="text-sm font-medium text-primary uppercase tracking-wide">
            Service Upgrades
          </span>
        </div>
        <p className="text-muted-foreground max-w-lg mx-auto">
          Your MyAgent grows with your business. Each tier unlocks new department-level services—all managed by your one trusted AI.
        </p>
      </div>
      
      {/* Narrow tier cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {BUSINESS_TIERS.map((tier) => (
          <CapabilityTierCard
            key={tier.id}
            tier={tier}
            onSelect={() => onSelectTier(tier.id)}
            isSelected={tier.id === selectedTier.id}
          />
        ))}
      </div>
      
      {/* Central agent visualization */}
      <AnimatePresence mode="wait">
        <motion.div
          key={selectedTier.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.3 }}
          className="bg-card rounded-xl p-6 border border-border"
        >
          <AgentWithServices tier={selectedTier} />
        </motion.div>
      </AnimatePresence>
      
      {/* Trust message */}
      <p className="text-center text-xs text-muted-foreground">
        One MyAgent. Endless services. Upgrade anytime to unlock more.
      </p>
    </div>
  );
};

export default CapabilityUpgradesView;
