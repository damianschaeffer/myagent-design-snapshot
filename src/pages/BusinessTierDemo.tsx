import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  BUSINESS_TIERS, 
  BusinessTier, 
  BusinessRole,
  formatBusinessPrice 
} from "@/config/businessTiers";
import { 
  UnifiedCard, 
  UnifiedCardHeader, 
  UnifiedCardTitle, 
  UnifiedCardSubtitle,
  UnifiedCardContent 
} from "@/components/ui/UnifiedCard";
import { CARDS_UNIFIED_TYPOGRAPHY, CARDS_UNIFIED_ICONS } from "@/config/cardsUnified";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { OrgChartVisualization } from "@/components/OrgChartVisualization";
import { CapabilityUpgradesView } from "@/components/CapabilityUpgradeCards";
import { AgentBusinessCard } from "@/components/AgentBusinessCard";
import { ConfettiCelebration } from "@/components/ConfettiCelebration";
import { 
  Users, 
  Plus, 
  Building2, 
  ChevronRight, 
  ChevronLeft,
  Sparkles,
  Check,
  GitBranch,
  Zap,
  CreditCard
} from "lucide-react";

// Role badge component
const RoleBadge: React.FC<{ role: BusinessRole; isNew?: boolean }> = ({ role, isNew = false }) => {
  const IconComponent = role.icon;
  
  return (
    <motion.div
      initial={isNew ? { scale: 0, opacity: 0 } : {}}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className="flex items-center gap-2 px-3 py-2 rounded-lg bg-card/50 border border-border/50"
      style={{ borderLeftColor: role.color, borderLeftWidth: 3 }}
    >
      <div 
        className="w-8 h-8 rounded-full flex items-center justify-center"
        style={{ backgroundColor: `${role.color}20` }}
      >
        <IconComponent className="w-4 h-4" style={{ color: role.color }} />
      </div>
      <div className="flex-1 min-w-0">
        <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} font-medium text-foreground truncate`}>
          {role.title}
        </p>
        <p className="text-[10px] text-muted-foreground truncate">
          {role.description}
        </p>
      </div>
      {isNew && (
        <Badge variant="outline" className="text-[10px] px-1.5 py-0.5 bg-primary/10 text-primary border-primary/30">
          NEW
        </Badge>
      )}
    </motion.div>
  );
};

// Narrow tier card component (matching Relationship Journey style)
const NarrowTierCard: React.FC<{ 
  tier: BusinessTier; 
  onSelect: () => void;
}> = ({ tier, onSelect }) => {
  return (
    <div 
      className="flex flex-col bg-card rounded-xl shadow-md hover:shadow-lg transition-all duration-300 overflow-hidden h-full"
      style={{ borderTopColor: tier.borderColor, borderTopWidth: 4, borderTopStyle: 'solid' }}
    >
      {/* Icon */}
      <div className="pt-5 flex justify-center">
        <div 
          className="w-12 h-12 rounded-xl flex items-center justify-center"
          style={{ backgroundColor: tier.borderColor }}
        >
          <Building2 className="w-6 h-6 text-white" />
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
        <p className="text-xs text-muted-foreground line-clamp-2 min-h-[2.5rem]">
          {tier.tagline}
        </p>
        
        {/* Team count */}
        <div className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
          <Users className="w-3.5 h-3.5" />
          <span>{tier.totalTeam.length} team member{tier.totalTeam.length !== 1 ? 's' : ''}</span>
        </div>
      </div>
      
      {/* Start Here Button */}
      <div className="p-4 pt-0">
        <button
          onClick={onSelect}
          className="w-full py-2.5 rounded-lg text-sm font-medium text-white transition-all duration-200 hover:opacity-90 hover:shadow-md"
          style={{ backgroundColor: tier.borderColor }}
        >
          Start Here
        </button>
      </div>
    </div>
  );
};

// Team view component (shows cumulative team)
const TeamView: React.FC<{ tier: BusinessTier }> = ({ tier }) => {
  // Get previous tier's team for comparison
  const previousTierIndex = BUSINESS_TIERS.findIndex(t => t.id === tier.id) - 1;
  const previousTeam = previousTierIndex >= 0 ? BUSINESS_TIERS[previousTierIndex].totalTeam : [];
  const previousTeamIds = new Set(previousTeam.map(r => r.id));
  
  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div 
            className="w-10 h-10 rounded-lg flex items-center justify-center"
            style={{ backgroundColor: tier.borderColor }}
          >
            <Users className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className={`${CARDS_UNIFIED_TYPOGRAPHY.title} font-semibold`}>
              Your {tier.tierName} Team
            </h3>
            <p className={`${CARDS_UNIFIED_TYPOGRAPHY.subtitle} text-muted-foreground`}>
              {tier.totalTeam.length} dedicated team members
            </p>
          </div>
        </div>
        <Badge 
          className="text-white"
          style={{ backgroundColor: tier.borderColor }}
        >
          Tier {tier.tierNumber}
        </Badge>
      </div>
      
      {/* Team grid */}
      <div className="grid gap-2">
        {tier.totalTeam.map((role, index) => {
          const isNew = !previousTeamIds.has(role.id);
          return (
            <motion.div
              key={role.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <RoleBadge role={role} isNew={isNew} />
            </motion.div>
          );
        })}
      </div>
      
      {/* What's new section */}
      {tier.newHires.length > 0 && previousTierIndex >= 0 && (
        <div className="mt-4 p-3 rounded-lg bg-primary/5 border border-primary/20">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="w-4 h-4 text-primary" />
            <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} font-medium text-primary`}>
              New at {tier.tierName}
            </span>
          </div>
          <p className="text-[10px] text-muted-foreground">
            {tier.newHires.map(r => r.title).join(', ')}
          </p>
        </div>
      )}
    </div>
  );
};

// Comparison view
const ComparisonView: React.FC = () => {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border">
            <th className="text-left py-3 px-2 font-medium text-muted-foreground">Role</th>
            {BUSINESS_TIERS.map(tier => (
              <th 
                key={tier.id} 
                className="text-center py-3 px-2 font-medium"
                style={{ color: tier.borderColor }}
              >
                {tier.tierName}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {/* Get all unique roles */}
          {BUSINESS_TIERS[BUSINESS_TIERS.length - 1].totalTeam.map(role => (
            <tr key={role.id} className="border-b border-border/50">
              <td className="py-2 px-2">
                <div className="flex items-center gap-2">
                  <role.icon className="w-4 h-4" style={{ color: role.color }} />
                  <span className="text-foreground">{role.title}</span>
                </div>
              </td>
              {BUSINESS_TIERS.map(tier => {
                const hasRole = tier.totalTeam.some(r => r.id === role.id);
                return (
                  <td key={tier.id} className="text-center py-2 px-2">
                    {hasRole ? (
                      <Check className="w-4 h-4 mx-auto text-green-500" />
                    ) : (
                      <span className="text-muted-foreground/30">—</span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
          {/* Pricing row */}
          <tr className="bg-muted/30">
            <td className="py-3 px-2 font-medium text-muted-foreground">Monthly</td>
            {BUSINESS_TIERS.map(tier => (
              <td 
                key={tier.id} 
                className="text-center py-3 px-2 font-bold"
                style={{ color: tier.borderColor }}
              >
                {formatBusinessPrice(tier.price)}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
};

// Main demo page
const BusinessTierDemo: React.FC = () => {
  const [selectedTierId, setSelectedTierId] = useState<string>("essential");
  const [viewMode, setViewMode] = useState<"cards" | "upgrades" | "bizcard" | "team" | "orgchart" | "compare">("bizcard");
  const [showConfetti, setShowConfetti] = useState(false);
  const previousTierIdRef = useRef<string>(selectedTierId);
  
  const selectedTier = BUSINESS_TIERS.find(t => t.id === selectedTierId) || BUSINESS_TIERS[2];
  const selectedIndex = BUSINESS_TIERS.findIndex(t => t.id === selectedTierId);
  
  // Get previous tier for business card comparison
  const previousTier = selectedIndex > 0 ? BUSINESS_TIERS[selectedIndex - 1] : undefined;
  
  // Trigger confetti when tier changes (only on upgrade)
  useEffect(() => {
    const prevIndex = BUSINESS_TIERS.findIndex(t => t.id === previousTierIdRef.current);
    if (selectedIndex > prevIndex && previousTierIdRef.current !== selectedTierId) {
      setShowConfetti(true);
    }
    previousTierIdRef.current = selectedTierId;
  }, [selectedTierId, selectedIndex]);
  
  const goToPrevious = () => {
    if (selectedIndex > 0) {
      setSelectedTierId(BUSINESS_TIERS[selectedIndex - 1].id);
    }
  };
  
  const goToNext = () => {
    if (selectedIndex < BUSINESS_TIERS.length - 1) {
      setSelectedTierId(BUSINESS_TIERS[selectedIndex + 1].id);
    }
  };
  
  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl md:text-4xl font-bold text-foreground">
            Upgrade MyAgent
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            One MyAgent, infinite services. Each tier unlocks new MyAgent superpowers to help you grow.
          </p>
        </div>
        
        {/* View mode tabs */}
        <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as typeof viewMode)} className="w-full">
          <TabsList className="grid w-full max-w-3xl mx-auto grid-cols-6">
            <TabsTrigger value="bizcard" className="flex items-center gap-1">
              <CreditCard className="w-3 h-3" />
              Card
            </TabsTrigger>
            <TabsTrigger value="upgrades" className="flex items-center gap-1">
              <Zap className="w-3 h-3" />
              Upgrades
            </TabsTrigger>
            <TabsTrigger value="cards">Tiers</TabsTrigger>
            <TabsTrigger value="team">Team View</TabsTrigger>
            <TabsTrigger value="orgchart" className="flex items-center gap-1">
              <GitBranch className="w-3 h-3" />
              Org Chart
            </TabsTrigger>
            <TabsTrigger value="compare">Compare</TabsTrigger>
          </TabsList>
          
          <TabsContent value="bizcard" className="mt-6">
            {/* Navigation */}
            <div className="flex items-center justify-between mb-6 max-w-md mx-auto">
              <Button
                variant="outline"
                size="sm"
                onClick={goToPrevious}
                disabled={selectedIndex === 0}
              >
                <ChevronLeft className="w-4 h-4 mr-1" />
                Previous
              </Button>
              
              <div className="flex gap-1.5 flex-wrap justify-center">
                {BUSINESS_TIERS.map((tier, idx) => (
                  <button
                    key={tier.id}
                    onClick={() => setSelectedTierId(tier.id)}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold transition-all ${
                      idx === selectedIndex 
                        ? 'text-white scale-105' 
                        : 'opacity-50 hover:opacity-80 text-white'
                    }`}
                    style={{ backgroundColor: tier.borderColor }}
                  >
                    {tier.tierName}
                  </button>
                ))}
              </div>
              
              <Button
                variant="outline"
                size="sm"
                onClick={goToNext}
                disabled={selectedIndex === BUSINESS_TIERS.length - 1}
              >
                Next
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
            
            {/* Business Card with Confetti */}
            <div className="relative">
              <ConfettiCelebration 
                trigger={showConfetti} 
                color={selectedTier.borderColor}
                onComplete={() => setShowConfetti(false)}
              />
              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedTierId}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.3 }}
                >
                  <AgentBusinessCard 
                    tier={selectedTier} 
                    previousTier={previousTier}
                  />
                </motion.div>
              </AnimatePresence>
            </div>
          </TabsContent>
          
          <TabsContent value="upgrades" className="mt-6">
            <CapabilityUpgradesView 
              selectedTier={selectedTier}
              onSelectTier={setSelectedTierId}
            />
          </TabsContent>
          
          <TabsContent value="cards" className="mt-6">
            {/* Narrow tier cards - 6 in one row on desktop */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {BUSINESS_TIERS.map((tier) => (
                <NarrowTierCard
                  key={tier.id}
                  tier={tier}
                  onSelect={() => setSelectedTierId(tier.id)}
                />
              ))}
            </div>
            
            {/* Trust message */}
            <p className="text-center text-xs text-muted-foreground mt-6">
              No lock-in contracts. Upgrade, downgrade, or cancel anytime.
            </p>
          </TabsContent>
          
          <TabsContent value="team" className="mt-6">
            {/* Navigation */}
            <div className="flex items-center justify-between mb-4">
              <Button
                variant="outline"
                size="sm"
                onClick={goToPrevious}
                disabled={selectedIndex === 0}
              >
                <ChevronLeft className="w-4 h-4 mr-1" />
                Previous
              </Button>
              
              <div className="flex gap-2">
                {BUSINESS_TIERS.map((tier, idx) => (
                  <button
                    key={tier.id}
                    onClick={() => setSelectedTierId(tier.id)}
                    className={`w-3 h-3 rounded-full transition-all ${
                      idx === selectedIndex 
                        ? 'scale-125' 
                        : 'opacity-40 hover:opacity-70'
                    }`}
                    style={{ backgroundColor: tier.borderColor }}
                  />
                ))}
              </div>
              
              <Button
                variant="outline"
                size="sm"
                onClick={goToNext}
                disabled={selectedIndex === BUSINESS_TIERS.length - 1}
              >
                Next
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
            
            {/* Team view card */}
            <AnimatePresence mode="wait">
              <motion.div
                key={selectedTierId}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.2 }}
              >
                <UnifiedCard className="p-4 md:p-6">
                  <TeamView tier={selectedTier} />
                </UnifiedCard>
              </motion.div>
            </AnimatePresence>
          </TabsContent>
          
          <TabsContent value="orgchart" className="mt-6">
            {/* Navigation for org chart */}
            <div className="flex items-center justify-between mb-4">
              <Button
                variant="outline"
                size="sm"
                onClick={goToPrevious}
                disabled={selectedIndex === 0}
              >
                <ChevronLeft className="w-4 h-4 mr-1" />
                Previous
              </Button>
              
              <div className="flex gap-2">
                {BUSINESS_TIERS.map((tier, idx) => (
                  <button
                    key={tier.id}
                    onClick={() => setSelectedTierId(tier.id)}
                    className={`w-3 h-3 rounded-full transition-all ${
                      idx === selectedIndex 
                        ? 'scale-125' 
                        : 'opacity-40 hover:opacity-70'
                    }`}
                    style={{ backgroundColor: tier.borderColor }}
                  />
                ))}
              </div>
              
              <Button
                variant="outline"
                size="sm"
                onClick={goToNext}
                disabled={selectedIndex === BUSINESS_TIERS.length - 1}
              >
                Next
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
            
            {/* Org chart card */}
            <AnimatePresence mode="wait">
              <motion.div
                key={`orgchart-${selectedTierId}`}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.3 }}
              >
                <UnifiedCard className="p-4 md:p-6 overflow-x-auto">
                  <OrgChartVisualization tier={selectedTier} />
                </UnifiedCard>
              </motion.div>
            </AnimatePresence>
          </TabsContent>
          
          <TabsContent value="compare" className="mt-6">
            <UnifiedCard className="p-4 md:p-6">
              <ComparisonView />
            </UnifiedCard>
          </TabsContent>
        </Tabs>
        
      </div>
    </div>
  );
};

export default BusinessTierDemo;
