// Pricing benefit groups with features that accumulate across tiers
// Each tier inherits ALL features from previous tiers

export type TierKey = 'coffeeDate' | 'goingSteady' | 'movingIn' | 'engagement' | 'marriage' | 'powerCouple';

export interface BenefitFeature {
  name: string;
  hasUsageFees?: boolean; // For "*" notation
  isDoneForYou?: boolean; // For "Individual Service Charge" badge
}

export interface BenefitGroup {
  id: string;
  name: string;
  description: string;
  startsAtTier: TierKey;
  featuresByTier: Partial<Record<TierKey, BenefitFeature[]>>;
}

// All 16 benefit groups with their features
export const BENEFIT_GROUPS: BenefitGroup[] = [
  {
    id: 'never-miss-revenue',
    name: 'Never Miss Revenue',
    description: 'Capture every opportunity with 24/7 availability',
    startsAtTier: 'coffeeDate',
    featuresByTier: {
      coffeeDate: [
        { name: '24/7 Call Answering' },
        { name: 'Instant Text Response' },
      ],
    },
  },
  {
    id: 'instant-professional-presence',
    name: 'Instant Professional Presence',
    description: 'Look established from day one',
    startsAtTier: 'coffeeDate',
    featuresByTier: {
      coffeeDate: [
        { name: 'Personalized Phone Setup' },
        { name: 'Local Business Number' },
      ],
      goingSteady: [
        { name: 'AI-Powered Business Page' },
        { name: 'Website Chat Widget' },
        { name: 'AI-Powered Follow-Ups' },
        { name: 'Client Intelligence Briefs' },
        { name: 'Conversation Memory' },
      ],
    },
  },
  {
    id: 'organized-life-business',
    name: 'Organized Life & Business',
    description: 'Never double-book or forget again',
    startsAtTier: 'movingIn',
    featuresByTier: {
      movingIn: [
        { name: 'Smart Scheduling' },
        { name: 'No-Show Prevention' },
      ],
    },
  },
  {
    id: 'digital-front-door',
    name: 'Digital Front Door',
    description: 'Your professional online presence',
    startsAtTier: 'movingIn',
    featuresByTier: {
      movingIn: [
        { name: 'Instant Website Launch' },
      ],
    },
  },
  {
    id: 'trust-credibility',
    name: 'Trust & Credibility',
    description: 'Build your reputation automatically',
    startsAtTier: 'movingIn',
    featuresByTier: {
      movingIn: [
        { name: 'Auto-Review Requests' },
        { name: 'Online Directory Sync' },
        { name: 'Auto-Review Responses' },
      ],
    },
  },
  {
    id: 'revenue-reactivation',
    name: 'Revenue Reactivation',
    description: 'Win back lost customers and leads',
    startsAtTier: 'movingIn',
    featuresByTier: {
      movingIn: [
        { name: 'Past Customer Outreach' },
        { name: 'Instant Lead Connection' },
      ],
      engagement: [
        { name: 'Lead Conversation Assistant' },
      ],
    },
  },
  {
    id: 'automated-engagement',
    name: 'Automated Engagement',
    description: 'Stay top of mind without lifting a finger',
    startsAtTier: 'movingIn',
    featuresByTier: {
      movingIn: [
        { name: 'Automatic Follow-Up' },
      ],
    },
  },
  {
    id: 'content-visibility',
    name: 'Content & Visibility',
    description: 'Attract more customers online',
    startsAtTier: 'movingIn',
    featuresByTier: {
      movingIn: [
        { name: 'Social Post Scheduler' },
        { name: 'Content Writing Assistant' },
        { name: 'Custom Lead Forms' },
        { name: 'Interactive Quizzes' },
      ],
    },
  },
  {
    id: 'process-excellence',
    name: 'Process Excellence',
    description: 'Run your business like a well-oiled machine',
    startsAtTier: 'movingIn',
    featuresByTier: {
      movingIn: [
        { name: 'Visual Sales Pipeline' },
        { name: 'Custom Lead Forms' },
      ],
      engagement: [
        { name: 'Fair Lead Distribution' },
      ],
    },
  },
  {
    id: 'financial-control',
    name: 'Financial Control',
    description: 'Get paid faster and more reliably',
    startsAtTier: 'engagement',
    featuresByTier: {
      engagement: [
        { name: 'Text-to-Pay Invoicing' },
        { name: 'Automatic Invoicing' },
        { name: 'Recurring Payments' },
        { name: 'Deposit Collection' },
        { name: 'Quote Generator' },
        { name: 'Abandoned Cart Recovery' },
        { name: 'Discount Code Manager' },
        { name: 'Mobile Card Reader' },
        { name: 'Automatic Receipts' },
      ],
    },
  },
  {
    id: 'revenue-acceleration',
    name: 'Revenue Acceleration',
    description: 'Actively grow your revenue',
    startsAtTier: 'engagement',
    featuresByTier: {
      engagement: [
        { name: 'Google Messages Connection' },
        { name: 'Lead Conversation Assistant' },
      ],
      marriage: [
        { name: 'Direct Voicemail Drop' },
        { name: 'Do-It-Yourself Facebook Ads', hasUsageFees: true },
        { name: 'Do-It-Yourself Google Ads', hasUsageFees: true },
      ],
    },
  },
  {
    id: 'business-orchestration',
    name: 'Business Orchestration',
    description: 'Coordinate your entire operation',
    startsAtTier: 'marriage',
    featuresByTier: {
      marriage: [
        { name: 'Digital Signatures' },
        { name: 'Secure Document Upload' },
        { name: 'New Client Welcome Sequence' },
        { name: 'Team Task Assignment' },
        { name: 'Team Notifications' },
        { name: 'VIP Priority Line' },
        { name: 'Branded Client Portal' },
        { name: 'Custom Mobile App' },
      ],
      powerCouple: [
        { name: 'Multi-Location System Clone' },
        { name: 'White-Label Platform Builder' },
        { name: 'Applicant Tracking System' },
        { name: 'Employee Training Portal' },
      ],
    },
  },
  {
    id: 'competitive-intelligence',
    name: 'Competitive Intelligence',
    description: 'Stay ahead of the competition',
    startsAtTier: 'marriage',
    featuresByTier: {
      marriage: [
        { name: 'Customer Mood Detection' },
        { name: 'Competitor Monitoring' },
        { name: 'Team Performance Leaderboard' },
        { name: 'At-Risk Client Alerts' },
        { name: 'Advanced Performance Analytics' },
      ],
    },
  },
  {
    id: 'enterprise-infrastructure',
    name: 'Enterprise Infrastructure',
    description: 'Enterprise-grade systems and compliance',
    startsAtTier: 'marriage',
    featuresByTier: {
      marriage: [
        { name: 'Call Recording & Quality' },
        { name: 'Automation Connection Hub' },
        { name: 'Professional Website Hosting' },
        { name: 'Dedicated Email Server' },
        { name: 'Business Text Compliance' },
        { name: 'Automated Postcard Mailings' },
        { name: 'Smart Decision Engine' },
        { name: 'Healthcare Data Protection' },
        { name: 'Accessibility Compliance' },
        { name: 'Secure Video Hosting' },
      ],
      powerCouple: [
        { name: 'Local Lead Finder' },
      ],
    },
  },
  {
    id: 'growth-partnerships',
    name: 'Growth & Partnerships',
    description: 'Expand through partner networks',
    startsAtTier: 'marriage',
    featuresByTier: {
      marriage: [
        { name: 'Referral Partner Program' },
      ],
    },
  },
  {
    id: 'strategic-partnership',
    name: 'Strategic Partnership',
    description: 'Full white-glove service and support',
    startsAtTier: 'powerCouple',
    featuresByTier: {
      powerCouple: [
        { name: 'Security Audit Service', isDoneForYou: true },
        { name: 'Merchandise Store Setup', isDoneForYou: true },
        { name: 'Waitlist Manager' },
        { name: 'Birthday Campaign Automation' },
        { name: 'Multi-Language Support' },
        { name: 'Legal Policy Generator' },
        { name: 'Technical Setup Service', isDoneForYou: true },
        { name: 'Priority Support Access' },
        { name: 'Strategy Consultation', isDoneForYou: true },
        { name: 'Graphic Design Service', isDoneForYou: true },
        { name: 'Video Production Service', isDoneForYou: true },
        { name: 'Email Delivery Optimization' },
      ],
    },
  },
];

// Ordered tiers for accumulation logic
export const TIER_ORDER: TierKey[] = [
  'coffeeDate',
  'goingSteady', 
  'movingIn',
  'engagement',
  'marriage',
  'powerCouple',
];

// Get tier index for comparison
export const getTierIndex = (tier: TierKey): number => TIER_ORDER.indexOf(tier);

// Check if a tier has access to a benefit group (tier >= startsAtTier)
export const tierHasBenefitGroup = (tier: TierKey, group: BenefitGroup): boolean => {
  return getTierIndex(tier) >= getTierIndex(group.startsAtTier);
};

// Get all features available at a specific tier for a benefit group (accumulated)
export const getFeaturesForTier = (tier: TierKey, group: BenefitGroup): BenefitFeature[] => {
  if (!tierHasBenefitGroup(tier, group)) return [];
  
  const tierIndex = getTierIndex(tier);
  const features: BenefitFeature[] = [];
  
  // Accumulate features from startsAtTier up to and including current tier
  TIER_ORDER.forEach((t, index) => {
    if (index <= tierIndex && group.featuresByTier[t]) {
      features.push(...group.featuresByTier[t]!);
    }
  });
  
  return features;
};

// Check if tier has new features (not inherited) for a benefit group
export const tierHasNewFeatures = (tier: TierKey, group: BenefitGroup): boolean => {
  return !!group.featuresByTier[tier] && group.featuresByTier[tier]!.length > 0;
};

// Get only the NEW features added at this tier
export const getNewFeaturesAtTier = (tier: TierKey, group: BenefitGroup): BenefitFeature[] => {
  return group.featuresByTier[tier] || [];
};
