import { User, Phone, Mail, Building2, Target, Megaphone, Clock, Flag, Heart, PhoneForwarded, CalendarCheck, MessageSquare, FileText, Shield, Check, DollarSign, PhoneMissed, TrendingUp, Sparkles, Mic } from 'lucide-react';
import { LucideIcon } from 'lucide-react';

export interface ContextFieldConfig {
  key: string;
  label: string;
  required?: boolean;
  icon?: LucideIcon;
  /** Natural question wording for the agent to use */
  questionPrompt?: string;
}

export interface ContextPhaseConfig {
  id: 'demo' | 'client' | 'unified' | 'assessment' | 'activation' | 'intro' | 'value' | 'close';
  title: string;
  subtitle: string;
  fields: ContextFieldConfig[];
  icon: 'phone' | 'user' | 'sparkles' | 'check' | 'trending-up' | 'dollar-sign';
}

export interface ContextFieldValue {
  key: string;
  label: string;
  value: string | null;
  icon?: LucideIcon;
}

// ============================================================
// v6.0 EXPERIENCE-FIRST DEMO FLOW (Demo Caller v2)
// ============================================================
// Phase 1: EXPERIENCE - Role-play their receptionist (aha moment)
// Phase 2: REALIZE - One pain-point question + personalized ROI
// Phase 3: CLOSE - Trial signup (email + optional phone)
// ============================================================

/**
 * PHASE 1: EXPERIENCE - Get name + business type, then demo
 * Show, don't sell. The role-play IS the pitch.
 */
export const INTRO_PHASE_CONFIG: ContextPhaseConfig = {
  id: 'intro',
  title: 'Experience Your AI Receptionist',
  subtitle: 'Watch the magic happen',
  icon: 'user',
  fields: [
    {
      key: 'full_name',
      label: 'Your Name',
      required: true,
      icon: User,
      questionPrompt: 'Who do I have the pleasure of speaking with?'
    },
    {
      key: 'business_type',
      label: 'Business Type',
      required: true,
      icon: Building2,
      questionPrompt: 'What kind of business do you run?'
    },
  ],
};

/**
 * PHASE 2: REALIZE - One question about missed calls
 * Keep it conversational, not a spreadsheet
 */
export const VALUE_PHASE_CONFIG: ContextPhaseConfig = {
  id: 'value',
  title: 'Your Opportunity',
  subtitle: 'Understanding the value',
  icon: 'trending-up',
  fields: [
    {
      key: 'missed_calls_estimate',
      label: 'Missed Calls',
      required: false,
      icon: PhoneMissed,
      questionPrompt: 'Roughly how many calls do you think you miss in a typical week?'
    },
  ],
};

/**
 * PHASE 3: CLOSE - Just email + optional phone
 * Low friction, low pressure
 */
export const CLOSE_PHASE_CONFIG: ContextPhaseConfig = {
  id: 'close',
  title: 'Get Started',
  subtitle: 'Try it with your business',
  icon: 'check',
  fields: [
    {
      key: 'email',
      label: 'Email',
      required: true,
      icon: Mail,
      questionPrompt: 'What email should I send your login to?'
    },
    {
      key: 'phone',
      label: 'Phone',
      required: false,
      icon: Phone,
      questionPrompt: 'And is this the best number to forward calls from?'
    },
  ],
};

// ============================================================
// v6.0 SINGLE SOURCE OF TRUTH: 5 CONTEXT FIELDS
// (Order matters; used for UI + tool enum)
// ============================================================
export const V5_STRATEGIC_FIELDS: ContextFieldConfig[] = [
  ...INTRO_PHASE_CONFIG.fields,
  ...VALUE_PHASE_CONFIG.fields,
  ...CLOSE_PHASE_CONFIG.fields,
];

export const V5_STRATEGIC_CONTEXT_KEYS: string[] = V5_STRATEGIC_FIELDS.map((f) => f.key);

// ============================================================
// ROI CALCULATION HELPER (v6.0 — simplified, uses weekly missed calls)
// ============================================================
export const calculateROI = (context: Record<string, string | null>): {
  missedCallsPerWeek: number;
  monthlyRecoveredRevenue: number;
} | null => {
  const missedCalls = parseFloat(context.missed_calls_estimate || '0');
  if (missedCalls <= 0) return null;

  // Conservative estimate: $200 avg value per recovered call
  const avgCallValue = 200;
  const monthlyRecoveredRevenue = Math.round(missedCalls * 4 * avgCallValue * 0.5);

  return {
    missedCallsPerWeek: missedCalls,
    monthlyRecoveredRevenue,
  };
};

export const generateROIPitch = (context: Record<string, string | null>): string | null => {
  const roi = calculateROI(context);
  if (!roi) return null;

  return `So if you're missing about ${roi.missedCallsPerWeek} calls a week, and each one could be worth a few hundred bucks — that adds up fast. MyAgent catches every single one.`;
};

// ============================================================
// LEGACY CONFIGS (Keep for backwards compatibility)
// ============================================================

// v4.2 SINGLE SOURCE OF TRUTH: 5 Required Onboarding Fields (LEGACY)
export const ONBOARDING_PHASE_CONFIG: ContextPhaseConfig = {
  id: 'assessment',
  title: 'New Hire Setup',
  subtitle: 'Quick setup for your Personal Call Concierge',
  icon: 'sparkles',
  fields: [
    { key: 'full_name', label: 'Your Name', required: true, icon: User },
    { key: 'business_name', label: 'Business Name', required: true, icon: Building2 },
    { key: 'business_type', label: 'Business Type', required: true, icon: Target },
    { key: 'email', label: 'Email', required: true, icon: Mail },
    { key: 'phone', label: 'Phone', required: true, icon: Phone },
  ],
};

// Backwards compatibility alias
export const ASSESSMENT_PHASE_CONFIG = ONBOARDING_PHASE_CONFIG;

// Activation phase (kept for legacy support)
export const ACTIVATION_PHASE_CONFIG: ContextPhaseConfig = {
  id: 'activation',
  title: 'Trial Activated',
  subtitle: 'Your personal call concierge is ready',
  icon: 'check',
  fields: [
    { key: 'business_hours', label: 'Business Hours', required: false, icon: Clock },
    { key: 'greeting_preference', label: 'Greeting Style', required: false, icon: MessageSquare },
    { key: 'trial_consent', label: 'Trial Started', required: false, icon: Check },
  ],
};

// UNIFIED CONTEXT CONFIG - Single panel for featured agents (legacy)
export const UNIFIED_CONTEXT_CONFIG: ContextPhaseConfig = {
  id: 'unified',
  title: 'Information Recording',
  subtitle: 'Watch agent capture goal information',
  icon: 'sparkles',
  fields: [
    // v5.0: mirror the strategic 3-phase flow (exact 11 fields)
    ...V5_STRATEGIC_FIELDS,
  ],
};

// Legacy demo/client configs for non-featured agents
export const DEMO_PHASE_CONFIG: ContextPhaseConfig = {
  id: 'demo',
  title: 'Demo Call',
  subtitle: 'Capturing demo information',
  icon: 'phone',
  fields: [
    { key: 'customer_name_demo', label: 'Full Name', required: true },
    { key: 'customer_phone_demo', label: 'Phone', required: true },
    { key: 'customer_email_demo', label: 'Email', required: true },
  ],
};

export const CLIENT_PHASE_CONFIG: ContextPhaseConfig = {
  id: 'client',
  title: 'New Client Information',
  subtitle: 'Capturing your business details',
  icon: 'user',
  fields: [
    { key: 'client_name_real', label: 'Full Name', required: true },
    { key: 'client_email_real', label: 'Email', required: true },
    { key: 'client_business_type', label: 'Business Type', required: false },
    { key: 'client_notes', label: 'Special Notes', required: false },
  ],
};

// ============================================================
// HELPER FUNCTIONS
// ============================================================

/**
 * Get all context keys for Gemini function tool declaration
 * v5.0: Includes new 3-phase fields
 */
export const getAllContextKeys = (isFeatured: boolean = true, includeActivation: boolean = true): string[] => {
  if (isFeatured) {
    // v5.0: EXACT 11 strategic fields (no extras)
    return V5_STRATEGIC_CONTEXT_KEYS;
  }
  // Legacy: non-featured agents use two-phase system
  return [
    ...DEMO_PHASE_CONFIG.fields.map(f => f.key),
    ...CLIENT_PHASE_CONFIG.fields.map(f => f.key),
    'transition_to_client',
  ];
};

/**
 * Get all multi-phase context keys (Assessment + Activation)
 */
export const getMultiPhaseContextKeys = (): string[] => {
  // v5.0: mirror the strategic 3-phase flow (exact 11 fields)
  return V5_STRATEGIC_CONTEXT_KEYS;
};

// Featured agents that use the unified single-panel system
export const FEATURED_AGENT_NAMES = ['Ava', 'Sophia', 'Kim', 'Michael', 'Marcus', 'Leo'];

export const isFeaturedAgent = (agentName: string): boolean => {
  return FEATURED_AGENT_NAMES.some(name => 
    agentName.toLowerCase().includes(name.toLowerCase())
  );
};

// Multi-phase capable agents (use Assessment -> Activation flow)
export const MULTI_PHASE_AGENT_NAMES = ['Sophia', 'Michael', 'Ava', 'Kim', 'Leo', 'Marcus'];

export const isMultiPhaseAgent = (agentName: string): boolean => {
  return MULTI_PHASE_AGENT_NAMES.some(name => 
    agentName.toLowerCase().includes(name.toLowerCase())
  );
};

/**
 * Determine current phase based on captured context
 */
export const getCurrentPhase = (context: Record<string, string | null>): 'intro' | 'value' | 'close' => {
  const hasName = !!context.full_name;
  const hasBusinessType = !!context.business_type;
  const hasMissedCalls = !!context.missed_calls_estimate;

  if (!hasName || !hasBusinessType) return 'intro';
  if (!hasMissedCalls) return 'value';
  return 'close';
};
