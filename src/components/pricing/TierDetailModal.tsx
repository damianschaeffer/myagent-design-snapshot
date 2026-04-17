import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Sparkles, Quote, CreditCard, ArrowRight, Check, DollarSign, AlertCircle } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { type Tier, PRICING_DISPLAY_TIERS, formatPrice } from "@/config/pricing";
import { BENEFIT_GROUPS, getFeaturesForTier, type TierKey } from "@/config/pricingBenefits";
import { cn } from "@/lib/utils";

interface TierDetailModalProps {
  tier: Tier | null;
  isOpen: boolean;
  onClose: () => void;
  onSelectTier: (tier: Tier) => void;
}

// Map tier IDs to TierKeys
const tierIdToKey: Record<string, TierKey> = {
  starter: 'coffeeDate',
  essential: 'goingSteady',
  growth: 'movingIn',
  pro: 'engagement',
  marriage: 'marriage',
  enterprise: 'powerCouple',
};

// Storytelling quotes for each tier
const tierQuotes: Record<string, { quote: string; context: string }[]> = {
  starter: [
    { quote: "I noticed you always say 'no problem.' Want me to use that phrase too?", context: "Learning your voice" },
    { quote: "That was your 50th call this week. Want me to track your busiest hours?", context: "Pattern recognition" },
  ],
  essential: [
    { quote: "Three customers asked about pricing. Want me to draft an FAQ?", context: "Proactive suggestions" },
    { quote: "You have a gap at 2pm tomorrow. Should I open that for bookings?", context: "Smart scheduling" },
  ],
  growth: [
    { quote: "Inventory is low. I drafted a reorder request—want me to send it?", context: "Anticipating needs" },
    { quote: "Your review score jumped 0.3 stars this month. Keep it up!", context: "Celebrating wins" },
  ],
  pro: [
    { quote: "You're 20% ahead of last quarter. Want to celebrate with the team?", context: "Business insights" },
    { quote: "I noticed 3 leads went cold last week. Want me to re-engage them?", context: "Revenue recovery" },
  ],
  marriage: [
    { quote: "Based on your data, expanding to Tuesday evenings could add $2k/month.", context: "Strategic advice" },
    { quote: "Your competitor just raised prices. Want me to analyze the impact?", context: "Market intelligence" },
  ],
  enterprise: [
    { quote: "I've identified 3 expansion opportunities based on our data. Want to explore?", context: "Growth strategy" },
    { quote: "Your second location is outperforming projections. Shall we clone the playbook?", context: "Multi-location coordination" },
  ],
};

// Tier taglines
const tierTaglines: Record<string, string> = {
  starter: "Low-risk intro. See if we click.",
  essential: "Growing trust at your pace.",
  growth: "Sharing more of the load when you're ready.",
  pro: "A deeper commitment only if it keeps paying off.",
  marriage: "Pro-level partnership you can always adjust.",
  enterprise: "Fully integrated partnership, still on your terms.",
};

export const TierDetailModal = ({ tier, isOpen, onClose, onSelectTier }: TierDetailModalProps) => {
  const [activeTab, setActiveTab] = useState("services");
  
  if (!tier) return null;
  
  const tierKey = tierIdToKey[tier.id];
  const Icon = tier.icon;
  const quotes = tierQuotes[tier.id] || [];
  const tagline = tierTaglines[tier.id] || "";
  
  // Get next tier for comparison
  const currentIndex = PRICING_DISPLAY_TIERS.findIndex(t => t.id === tier.id);
  const nextTier = currentIndex < PRICING_DISPLAY_TIERS.length - 1 ? PRICING_DISPLAY_TIERS[currentIndex + 1] : null;
  
  // Get benefits for this tier
  const benefitsWithFeatures = BENEFIT_GROUPS.filter(group => {
    const features = getFeaturesForTier(tierKey, group);
    return features.length > 0;
  }).map(group => ({
    ...group,
    features: getFeaturesForTier(tierKey, group),
  }));

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col p-0">
        {/* Header */}
        <div className={`bg-gradient-to-br ${tier.gradient} p-6`}>
          <DialogHeader>
            <div className="flex items-center gap-4">
              <div className="p-3 bg-background/20 rounded-xl backdrop-blur-sm">
                <Icon className={`w-8 h-8 ${tier.iconColor}`} />
              </div>
              <div className="flex-1">
                <DialogTitle className="text-2xl font-bold text-foreground flex items-center gap-2">
                  {tier.label}
                  <span className="text-sm font-medium text-foreground/70">({tier.planName})</span>
                </DialogTitle>
                <DialogDescription className="text-foreground/80 italic">
                  "{tagline}"
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
        </div>
        
        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden">
          <TabsList className="w-full rounded-none border-b bg-background px-6">
            <TabsTrigger value="services" className="flex-1 gap-2">
              <Sparkles className="w-4 h-4" />
              What You Get
            </TabsTrigger>
            <TabsTrigger value="examples" className="flex-1 gap-2">
              <Quote className="w-4 h-4" />
              Real Examples
            </TabsTrigger>
            <TabsTrigger value="pricing" className="flex-1 gap-2">
              <CreditCard className="w-4 h-4" />
              Pricing Details
            </TabsTrigger>
          </TabsList>
          
          <div className="flex-1 overflow-y-auto p-6">
            <TabsContent value="services" className="mt-0 space-y-4">
              {benefitsWithFeatures.map((group, index) => (
                <motion.div
                  key={group.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="bg-muted/30 rounded-lg p-4"
                >
                  <h4 className="font-semibold text-foreground mb-2">{group.name}</h4>
                  <p className="text-sm text-muted-foreground mb-3">{group.description}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {group.features.map((feature, i) => (
                      <div key={i} className="flex items-center gap-2 text-sm">
                        <Check className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                        <span className="text-foreground">
                          {feature.name}
                          {feature.hasUsageFees && <span className="text-amber-500">*</span>}
                          {feature.isDoneForYou && (
                            <span className="ml-1 text-xs bg-primary/20 text-primary px-1.5 py-0.5 rounded">DFY</span>
                          )}
                        </span>
                      </div>
                    ))}
                  </div>
                </motion.div>
              ))}
            </TabsContent>
            
            <TabsContent value="examples" className="mt-0 space-y-4">
              <p className="text-muted-foreground mb-4">
                Here's how MyAgent might talk to you at the <span className="text-primary font-medium">{tier.label}</span> stage:
              </p>
              {quotes.map((item, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="bg-gradient-to-r from-primary/10 to-transparent rounded-lg p-5 border-l-4 border-primary"
                >
                  <p className="text-foreground italic text-lg mb-2">"{item.quote}"</p>
                  <p className="text-sm text-muted-foreground">— {item.context}</p>
                </motion.div>
              ))}
              {quotes.length === 0 && (
                <p className="text-muted-foreground text-center py-8">
                  Examples coming soon for this tier.
                </p>
              )}
            </TabsContent>
            
            <TabsContent value="pricing" className="mt-0 space-y-6">
              {/* Main Pricing */}
              <div className="bg-muted/30 rounded-lg p-6 text-center">
                <div className="flex items-baseline justify-center gap-1 mb-2">
                  <span className="text-5xl font-bold text-foreground">{formatPrice(tier.price)}</span>
                  {tier.price !== null && <span className="text-xl text-muted-foreground">/mo</span>}
                </div>
                {tier.setup !== null && (
                  <p className="text-muted-foreground">
                    <DollarSign className="w-4 h-4 inline-block mr-1" />
                    ${tier.setup} one-time setup fee
                  </p>
                )}
                {tier.setup === null && (
                  <p className="text-muted-foreground">White-glove onboarding included</p>
                )}
              </div>
              
              {/* What's Included */}
              <div className="space-y-3">
                <h4 className="font-semibold text-foreground">What's included:</h4>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-500" />
                    <span>All features from previous tiers</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-500" />
                    <span>Unlimited conversations</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-500" />
                    <span>No per-minute charges</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-500" />
                    <span>Cancel or downgrade anytime</span>
                  </li>
                </ul>
              </div>
              
              {/* Usage Fees Note */}
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="font-medium text-amber-600 dark:text-amber-400 mb-1">
                    About usage fees
                  </p>
                  <p className="text-muted-foreground">
                    Features marked with * (like Facebook/Google Ads) have additional platform costs 
                    passed through at cost. No markup from MyAgent.
                  </p>
                </div>
              </div>
            </TabsContent>
          </div>
        </Tabs>
        
        {/* Footer CTAs */}
        <div className="p-6 bg-muted/50 border-t flex flex-col sm:flex-row gap-3">
          <Button
            className="flex-1 btn-gradient gap-2 hover:opacity-90 hover:shadow-lg transition-all"
            onClick={() => {
              onSelectTier(tier);
              onClose();
            }}
          >
            {tier.id === 'starter' ? 'Start at This Tier' : 'Grow to This Tier'}
            <ArrowRight className="w-4 h-4" />
          </Button>
          {nextTier && (
            <Button
              variant="outline"
              className="flex-1 gap-2"
              onClick={() => {
                onClose();
                // This would trigger opening the modal with next tier
                setTimeout(() => onSelectTier(nextTier), 100);
              }}
            >
              Compare with {nextTier.label}
              <ArrowRight className="w-4 h-4" />
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default TierDetailModal;
