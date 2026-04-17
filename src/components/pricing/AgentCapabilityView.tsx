import React from "react";
import { motion } from "framer-motion";
import { TierKey, TIER_ORDER } from "@/config/pricingBenefits";
import { RELATIONSHIP_TIERS } from "@/config/pricing";
import { BUSINESS_TIERS, BusinessTier } from "@/config/businessTiers";
import { AgentBusinessCard } from "@/components/AgentBusinessCard";

interface AgentCapabilityViewProps {
  selectedTier: TierKey;
}

export const AgentCapabilityView: React.FC<AgentCapabilityViewProps> = ({
  selectedTier,
}) => {
  // Map the relationship tier key to a business tier
  const tier = RELATIONSHIP_TIERS[selectedTier];
  const businessTier = BUSINESS_TIERS.find(t => t.id === tier.id);
  
  // Get previous tier for "NEW" badge logic
  const tierIndex = TIER_ORDER.indexOf(selectedTier);
  const previousTierKey = tierIndex > 0 ? TIER_ORDER[tierIndex - 1] : undefined;
  const previousTier = previousTierKey 
    ? BUSINESS_TIERS.find(t => t.id === RELATIONSHIP_TIERS[previousTierKey].id)
    : undefined;

  if (!businessTier) {
    return (
      <div className="text-center text-muted-foreground py-8">
        Unable to load tier information
      </div>
    );
  }

  return (
    <motion.div
      key={selectedTier}
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.3 }}
      className="flex justify-center"
    >
      <AgentBusinessCard 
        tier={businessTier} 
        previousTier={previousTier}
      />
    </motion.div>
  );
};

export default AgentCapabilityView;
