import { Coffee, Handshake, Home, Heart, Church, Crown, type LucideIcon } from "lucide-react";

export interface RelationshipTier {
  id: string;
  label: string;
  planName: string;
  price: number | null;
  setup: number | null;
  caption: string;
  icon: LucideIcon;
  urlKey: string;
  gradient: string;
  iconColor: string;
}

export const RELATIONSHIP_TIERS = {
  coffeeDate: {
    id: "starter",
    label: "Starter",
    planName: "Starter",
    price: 99,
    setup: null,
    caption: "Your first hire handles the front line",
    icon: Coffee,
    urlKey: "starter",
    gradient: "from-sky-200 to-sky-300 dark:from-sky-700/50 dark:to-sky-600/50",
    iconColor: "text-sky-500",
  },
  goingSteady: {
    id: "foundation",
    label: "Foundation",
    planName: "Foundation",
    price: 199,
    setup: null,
    caption: "Add executive support to your team",
    icon: Handshake,
    urlKey: "foundation",
    gradient: "from-sky-300 to-blue-400 dark:from-blue-600/50 dark:to-blue-500/50",
    iconColor: "text-blue-500",
  },
  movingIn: {
    id: "essential",
    label: "Essential",
    planName: "Essential",
    price: 299,
    setup: null,
    caption: "Operations and marketing join the crew",
    icon: Home,
    urlKey: "essential",
    gradient: "from-blue-400 to-blue-500 dark:from-blue-500/50 dark:to-indigo-500/50",
    iconColor: "text-indigo-500",
  },
  engagement: {
    id: "growth",
    label: "Growth",
    planName: "Growth",
    price: 499,
    setup: null,
    caption: "Revenue and finance specialists onboard",
    icon: Heart,
    urlKey: "growth",
    gradient: "from-blue-500 to-indigo-500 dark:from-indigo-500/50 dark:to-violet-500/50",
    iconColor: "text-violet-500",
  },
  marriage: {
    id: "pro",
    label: "Pro",
    planName: "Pro",
    price: 999,
    setup: null,
    caption: "Leadership team takes the reins",
    icon: Church,
    urlKey: "pro",
    gradient: "from-indigo-500 to-amber-400 dark:from-violet-500/50 dark:to-amber-500/50",
    iconColor: "text-violet-600",
  },
  powerCouple: {
    id: "enterprise",
    label: "Enterprise",
    planName: "Enterprise",
    price: null,
    setup: null,
    caption: "Executive leadership completes your C-suite",
    icon: Crown,
    urlKey: "enterprise",
    gradient: "from-amber-400 to-yellow-500 dark:from-amber-500/50 dark:to-yellow-400/50",
    iconColor: "text-amber-500",
  },
} as const;

// Helper types
export type TierKey = keyof typeof RELATIONSHIP_TIERS;
export type Tier = typeof RELATIONSHIP_TIERS[TierKey];

// Track definitions (centralized)
export const TRACKS = {
  business: { label: "Run My Business", id: "business" },
  passion: { label: "Run My Passion Project", id: "passion" },
  life: { label: "Run My Life", id: "life" },
} as const;

export type TrackKey = keyof typeof TRACKS;

// Helper to get tier by plan ID
export const getTierByPlanId = (planId: string): Tier | undefined => {
  return Object.values(RELATIONSHIP_TIERS).find(tier => tier.id === planId);
};

// Helper to get tier by URL key
export const getTierByUrlKey = (urlKey: string): Tier | undefined => {
  return Object.values(RELATIONSHIP_TIERS).find(tier => tier.urlKey === urlKey);
};

// Format price for display
export const formatPrice = (price: number | null): string => {
  if (price === null) return "Custom";
  return `$${price}`;
};

// Get price with period
export const formatPriceWithPeriod = (tier: Tier): string => {
  if (tier.price === null) return "Custom";
  return `$${tier.price}/mo`;
};

// Journey steps for navigation (ordered array)
export const JOURNEY_STEPS = [
  RELATIONSHIP_TIERS.coffeeDate,
  RELATIONSHIP_TIERS.goingSteady,
  RELATIONSHIP_TIERS.movingIn,
  RELATIONSHIP_TIERS.engagement,
  RELATIONSHIP_TIERS.marriage,
  RELATIONSHIP_TIERS.powerCouple,
] as const;

// Pricing tiers for display (all 6 tiers)
export const PRICING_DISPLAY_TIERS = [
  RELATIONSHIP_TIERS.coffeeDate,
  RELATIONSHIP_TIERS.goingSteady,
  RELATIONSHIP_TIERS.movingIn,
  RELATIONSHIP_TIERS.engagement,
  RELATIONSHIP_TIERS.marriage,
  RELATIONSHIP_TIERS.powerCouple,
] as const;
