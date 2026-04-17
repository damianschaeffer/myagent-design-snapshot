// Types for the Insight Panel system

export type InsightType = 
  | 'business_insight'
  | 'case_study'
  | 'roi_calculator'
  | 'media'
  | 'document'
  | 'pricing'
  | 'calendar'
  // NEW: 10 Interactive Metrics-Driven Insights
  | 'speed_to_lead'
  | 'lead_reactivation'
  | 'followup_gap'
  | 'lead_capacity'
  | 'response_heatmap'
  | 'lead_source_roi'
  | 'followup_fatigue'
  | 'lead_aging'
  | 'review_impact'
  | 'cold_lead_revival';

export interface BusinessInsightContent {
  title: string;
  description: string;
  icon?: string;
  highlights?: string[];
}

export interface CaseStudyContent {
  company: string;
  industry?: string;
  challenge: string;
  solution: string;
  results: {
    metric: string;
    value: string;
    improvement?: string;
  }[];
  imageUrl?: string;
  testimonial?: string;
}

export interface ROICalculatorContent {
  title: string;
  inputs: {
    label: string;
    value: number;
    unit?: string;
    min?: number;
    max?: number;
    step?: number;
    key?: string; // unique identifier for the input
  }[];
  outputs: {
    label: string;
    value: number;
    unit?: string;
    highlight?: boolean;
    formula?: string; // e.g., "inputs.calls_per_day * inputs.avg_duration * inputs.hourly_rate / 60"
  }[];
  chartData?: {
    labels: string[];
    values: number[];
  };
}

export interface MediaContent {
  type: 'video' | 'image' | 'audio';
  url: string;
  title: string;
  description?: string;
  thumbnail?: string;
  duration?: string;
}

export interface DocumentContent {
  name: string;
  type: 'pdf' | 'doc' | 'spreadsheet' | 'presentation';
  url?: string;
  summary: string;
  pageCount?: number;
  fileSize?: string;
}

export interface PricingContent {
  title?: string;
  options: {
    name: string;
    price: string;
    period?: string;
    description?: string;
    highlighted?: boolean;
    features: string[];
  }[];
}

export interface CalendarContent {
  title?: string;
  timezone?: string;
  calendarId?: string; // For Google Calendar integration
  availability: {
    day: string;
    date: string;
    slots: {
      time: string;
      available: boolean;
      slotId?: string; // Unique ID for selection
    }[];
  }[];
}

// ========================================
// NEW: 10 Interactive Metrics-Driven Insights
// ========================================

// 1. Speed-to-Lead Calculator
export interface SpeedToLeadContent {
  responseTimeMinutes: number; // 5 min - 1440 min (24 hrs)
  baseConversionRate: number; // e.g., 0.35 (35%)
  monthlyLeads: number;
  averageDealValue: number;
}

// 2. Lost Lead Reactivation ROI
export interface LeadReactivationContent {
  leadAgeDays: number; // How old the cold leads are
  totalColdLeads: number;
  reactivationCost: number; // Cost per campaign/contact
  expectedReactivationRate: number; // e.g., 0.08 (8%)
  averageDealValue: number;
}

// 3. Lead Follow-Up Sequence Gap Finder
export interface FollowupGapContent {
  touchpoints: {
    day: number;
    completed: boolean;
    type: string; // 'email' | 'call' | 'text' | 'social'
  }[];
  avgDealValue: number;
  monthlyLeads: number;
}

// 4. Daily Lead Capacity vs Reality
export interface LeadCapacityContent {
  incomingLeadsPerDay: number;
  teamCapacity: number; // How many leads team can handle
  avgTimePerLead: number; // minutes
  hourlyRate: number;
}

// 5. Response Time Heatmap
export interface ResponseHeatmapContent {
  hourlyData: {
    hour: number; // 0-23
    conversionRate: number;
    leadCount: number;
  }[];
  bestHour?: number;
  worstHour?: number;
}

// 6. Lead Source ROI Ranker
export interface LeadSourceROIContent {
  sources: {
    name: string;
    costPerAcquisition: number;
    lifetimeValue: number;
    leadCount: number;
    conversionRate: number;
  }[];
}

// 7. Follow-Up Fatigue Detector
export interface FollowupFatigueContent {
  contactsPerWeek: number; // 1-10
  currentEngagementRate: number;
  optimalFrequency?: number; // Sweet spot
  engagementByFrequency?: { frequency: number; engagement: number }[];
}

// 8. Lead Aging Cost Calculator
export interface LeadAgingContent {
  leadValue: number; // Starting value
  depreciationRatePerDay: number; // e.g., 0.02 (2% per day)
  currentAgeDays: number;
  maxAgeDays?: number;
}

// 9. 5-Star Review Impact Projector
export interface ReviewImpactContent {
  currentRating: number; // 1-5 stars
  currentReviewCount: number;
  monthlyLeads: number;
  avgDealValue: number;
}

// 10. Cold Lead Revival Scorecard
export interface ColdLeadRevivalContent {
  questions: {
    question: string;
    answer?: 'yes' | 'no' | 'maybe';
    weight: number; // Impact on score
  }[];
  potentialValue: number;
}

// Callback types for interactive insights
export interface InsightInteraction {
  type: 'roi_input_change' | 'calendar_slot_selected' | 'button_click' | 'slider_change' | 'rating_change' | 'answer_change' | 'source_reorder';
  insightId: string;
  data: Record<string, any>;
}

export interface InsightItem {
  id: string;
  type: InsightType;
  title: string;
  content: 
    | BusinessInsightContent
    | CaseStudyContent
    | ROICalculatorContent
    | MediaContent
    | DocumentContent
    | PricingContent
    | CalendarContent
    | SpeedToLeadContent
    | LeadReactivationContent
    | FollowupGapContent
    | LeadCapacityContent
    | ResponseHeatmapContent
    | LeadSourceROIContent
    | FollowupFatigueContent
    | LeadAgingContent
    | ReviewImpactContent
    | ColdLeadRevivalContent;
  timestamp: Date;
  priority?: 'low' | 'medium' | 'high';
}
