import { 
  Phone, 
  Calendar, 
  Building2, 
  Share2, 
  Target, 
  Receipt, 
  CreditCard, 
  TrendingUp, 
  Settings, 
  Crown,
  Briefcase,
  Rocket,
  Landmark,
  type LucideIcon 
} from "lucide-react";
import { ReactNode, createElement } from "react";
import StarterTagline from "@/components/StarterTagline";

// Business role definition
export interface BusinessRole {
  id: string;
  title: string;
  description: string;
  responsibilities: string[]; // Detailed job responsibilities
  icon: LucideIcon;
  color: string; // Hex color for the role badge
}

// All available business roles in the "Additional Hire" model
export const BUSINESS_ROLES: Record<string, BusinessRole> = {
  personalCallConcierge: {
    id: "call-concierge",
    title: "Personal Call Concierge",
    description: "Your dedicated call handler who manages every conversation with care",
    responsibilities: [
      "Answer every call with personalized attention",
      "Handle customer inquiries and resolve issues",
      "Schedule appointments and manage bookings",
      "Qualify leads and capture opportunities",
      "Provide 24/7 professional representation"
    ],
    icon: Phone,
    color: "#06B6D4", // Cyan
  },
  executiveAssistant: {
    id: "exec-assistant",
    title: "Executive Assistant",
    description: "Manages scheduling, communications, and administrative tasks",
    responsibilities: [
      "Manage complex calendars and scheduling",
      "Draft and send professional communications",
      "Coordinate meetings and prepare agendas",
      "Handle travel arrangements and logistics",
      "Prioritize and filter incoming requests"
    ],
    icon: Calendar,
    color: "#FB923C", // Orange
  },
  officeManager: {
    id: "office-manager",
    title: "Office Manager",
    description: "Oversees daily operations, facilities, and team coordination",
    responsibilities: [
      "Coordinate daily office operations",
      "Manage vendor relationships and supplies",
      "Implement and maintain office procedures",
      "Handle facility and equipment issues",
      "Support team productivity and morale"
    ],
    icon: Building2,
    color: "#10B981", // Emerald
  },
  socialMediaManager: {
    id: "social-media",
    title: "Social Media Manager",
    description: "Creates content, manages brand presence, engages community",
    responsibilities: [
      "Create and schedule social media content",
      "Monitor and respond to comments/messages",
      "Track engagement metrics and analytics",
      "Manage brand voice across platforms",
      "Identify trending topics and opportunities"
    ],
    icon: Share2,
    color: "#10B981", // Emerald
  },
  leadGenSpecialist: {
    id: "lead-gen",
    title: "Lead Generation Specialist",
    description: "Identifies prospects, nurtures leads, fills the pipeline",
    responsibilities: [
      "Research and identify potential customers",
      "Qualify inbound leads and inquiries",
      "Nurture prospects through the funnel",
      "Schedule discovery calls and demos",
      "Maintain CRM with accurate lead data"
    ],
    icon: Target,
    color: "#8B5CF6", // Violet
  },
  arSpecialist: {
    id: "ar-specialist",
    title: "A/R Specialist",
    description: "Manages accounts receivable, invoicing, and collections",
    responsibilities: [
      "Generate and send invoices promptly",
      "Track outstanding payments and aging",
      "Follow up on overdue accounts",
      "Process incoming payments accurately",
      "Reconcile accounts and resolve disputes"
    ],
    icon: Receipt,
    color: "#8B5CF6", // Violet
  },
  apSpecialist: {
    id: "ap-specialist",
    title: "A/P Specialist",
    description: "Handles accounts payable, vendor payments, and expenses",
    responsibilities: [
      "Process and verify vendor invoices",
      "Schedule and execute timely payments",
      "Track expenses and maintain records",
      "Manage vendor relationships",
      "Ensure compliance with payment terms"
    ],
    icon: CreditCard,
    color: "#8B5CF6", // Violet
  },
  salesDirector: {
    id: "sales-director",
    title: "Sales Director",
    description: "Leads sales strategy, closes deals, drives revenue growth",
    responsibilities: [
      "Develop and execute sales strategies",
      "Close high-value deals and negotiations",
      "Build and maintain key relationships",
      "Forecast revenue and set targets",
      "Coach and support sales activities"
    ],
    icon: TrendingUp,
    color: "#EF4444", // Red
  },
  directorOfOperations: {
    id: "ops-director",
    title: "Director of Operations",
    description: "Streamlines processes, optimizes efficiency, scales systems",
    responsibilities: [
      "Design and optimize business processes",
      "Implement automation and efficiency tools",
      "Monitor KPIs and performance metrics",
      "Scale operations for growth",
      "Ensure quality and consistency"
    ],
    icon: Settings,
    color: "#EF4444", // Red
  },
  vicePresident: {
    id: "vp",
    title: "Vice President",
    description: "Strategic leadership, executive decisions, company vision",
    responsibilities: [
      "Set strategic direction and priorities",
      "Make high-level executive decisions",
      "Align teams with company vision",
      "Drive innovation and growth initiatives",
      "Represent company to stakeholders"
    ],
    icon: Crown,
    color: "#F59E0B", // Amber
  },
};

// Business tier definition (parallel to relationship tiers)
export interface BusinessTier {
  id: string;
  tierNumber: number;
  tierName: string; // Starter, Foundation, etc.
  relationshipName: string; // Coffee Date, Going Steady, etc. (for reference)
  price: number | null;
  setup: number | null;
  tagline: string | ReactNode; // Can be a string or JSX with inline logo
  tierIcon: LucideIcon; // Icon representing the tier's core capability
  newHires: BusinessRole[]; // NEW roles added at this tier
  totalTeam: BusinessRole[]; // CUMULATIVE team at this tier
  gradient: string;
  borderColor: string;
}

// The cumulative "Additional Hire" model
export const BUSINESS_TIERS: BusinessTier[] = [
  {
    id: "starter",
    tierNumber: 1,
    tierName: "Starter",
    relationshipName: "Coffee Date",
    price: 99,
    setup: null,
    tagline: createElement(StarterTagline),
    tierIcon: Phone, // Front desk / reception
    newHires: [BUSINESS_ROLES.personalCallConcierge],
    totalTeam: [BUSINESS_ROLES.personalCallConcierge],
    gradient: "from-cyan-500/20 to-cyan-600/20",
    borderColor: "#06B6D4", // Cyan
  },
  {
    id: "foundation",
    tierNumber: 2,
    tierName: "Foundation",
    relationshipName: "Going Steady",
    price: 199,
    setup: null,
    tagline: "Your Executive Assistant now supports you",
    tierIcon: Briefcase, // Executive/professional support
    newHires: [BUSINESS_ROLES.executiveAssistant],
    totalTeam: [
      BUSINESS_ROLES.personalCallConcierge,
      BUSINESS_ROLES.executiveAssistant,
    ],
    gradient: "from-blue-500/20 to-blue-600/20",
    borderColor: "#3B82F6", // Blue
  },
  {
    id: "essential",
    tierNumber: 3,
    tierName: "Essential",
    relationshipName: "Moving In",
    price: 299,
    setup: null,
    tagline: "Operations and marketing join your crew",
    tierIcon: Building2, // Office operations
    newHires: [
      BUSINESS_ROLES.officeManager,
      BUSINESS_ROLES.socialMediaManager,
    ],
    totalTeam: [
      BUSINESS_ROLES.personalCallConcierge,
      BUSINESS_ROLES.executiveAssistant,
      BUSINESS_ROLES.officeManager,
      BUSINESS_ROLES.socialMediaManager,
    ],
    gradient: "from-purple-500/20 to-purple-600/20",
    borderColor: "#A855F7", // Purple
  },
  {
    id: "growth",
    tierNumber: 4,
    tierName: "Growth",
    relationshipName: "Engagement",
    price: 499,
    setup: null,
    tagline: "Revenue and finance specialists come aboard",
    tierIcon: Rocket, // Growth/scaling
    newHires: [
      BUSINESS_ROLES.leadGenSpecialist,
      BUSINESS_ROLES.arSpecialist,
      BUSINESS_ROLES.apSpecialist,
    ],
    totalTeam: [
      BUSINESS_ROLES.personalCallConcierge,
      BUSINESS_ROLES.executiveAssistant,
      BUSINESS_ROLES.officeManager,
      BUSINESS_ROLES.socialMediaManager,
      BUSINESS_ROLES.leadGenSpecialist,
      BUSINESS_ROLES.arSpecialist,
      BUSINESS_ROLES.apSpecialist,
    ],
    gradient: "from-orange-500/20 to-orange-600/20",
    borderColor: "#F97316", // Orange
  },
  {
    id: "pro",
    tierNumber: 5,
    tierName: "Pro",
    relationshipName: "Marriage",
    price: 999,
    setup: null,
    tagline: "Leadership team takes the reins for you",
    tierIcon: Landmark, // Established/professional
    newHires: [
      BUSINESS_ROLES.salesDirector,
      BUSINESS_ROLES.directorOfOperations,
    ],
    totalTeam: [
      BUSINESS_ROLES.personalCallConcierge,
      BUSINESS_ROLES.executiveAssistant,
      BUSINESS_ROLES.officeManager,
      BUSINESS_ROLES.socialMediaManager,
      BUSINESS_ROLES.leadGenSpecialist,
      BUSINESS_ROLES.arSpecialist,
      BUSINESS_ROLES.apSpecialist,
      BUSINESS_ROLES.salesDirector,
      BUSINESS_ROLES.directorOfOperations,
    ],
    gradient: "from-red-500/20 to-red-600/20",
    borderColor: "#EF4444", // Red
  },
  {
    id: "enterprise",
    tierNumber: 6,
    tierName: "Enterprise",
    relationshipName: "Power Couple",
    price: null,
    setup: null,
    tagline: "Executive leadership completes your team",
    tierIcon: Crown, // Executive/top-tier
    newHires: [BUSINESS_ROLES.vicePresident],
    totalTeam: [
      BUSINESS_ROLES.personalCallConcierge,
      BUSINESS_ROLES.executiveAssistant,
      BUSINESS_ROLES.officeManager,
      BUSINESS_ROLES.socialMediaManager,
      BUSINESS_ROLES.leadGenSpecialist,
      BUSINESS_ROLES.arSpecialist,
      BUSINESS_ROLES.apSpecialist,
      BUSINESS_ROLES.salesDirector,
      BUSINESS_ROLES.directorOfOperations,
      BUSINESS_ROLES.vicePresident,
    ],
    gradient: "from-green-500/20 to-green-600/20",
    borderColor: "#22C55E", // Green
  },
];

// Helper to get tier by ID
export const getBusinessTierById = (id: string): BusinessTier | undefined => {
  return BUSINESS_TIERS.find(tier => tier.id === id);
};

// Helper to format price
export const formatBusinessPrice = (price: number | null): string => {
  if (price === null) return "Custom";
  return `$${price}/mo`;
};

// Helper to get the tier that unlocked a specific role
export const getRoleUnlockTier = (roleId: string): BusinessTier | undefined => {
  return BUSINESS_TIERS.find(tier => 
    tier.newHires.some(role => role.id === roleId)
  );
};
