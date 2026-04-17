// Types for the product-based context system

import { LucideIcon } from 'lucide-react';
import { InsightType } from './insightPanel';

// Database row types
export interface ProductContextField {
  id: string;
  product_id: string;
  field_key: string;
  field_label: string;
  field_description: string | null;
  field_order: number;
  insight_trigger: string | null;
  ghl_field_mapping: string | null;
  required: boolean;
  created_at: string;
}

export interface ProductInsightRule {
  id: string;
  product_id: string;
  rule_name: string;
  field_key: string;
  match_type: 'contains' | 'equals' | 'all_complete';
  match_value: string | null;
  insight_type: InsightType;
  insight_config: Record<string, any>;
  priority: number;
  is_active: boolean;
  created_at: string;
}

// Runtime context field with current value and optional icon
export interface ProductContextFieldValue {
  key: string;
  label: string;
  description: string | null;
  value: string | null;
  required: boolean;
  order: number;
  icon?: LucideIcon;
}

// Hook return type for useProductContext
export interface UseProductContextReturn {
  fields: ProductContextFieldValue[];
  isLoading: boolean;
  error: Error | null;
  updateField: (key: string, value: string) => void;
  getFieldValue: (key: string) => string | null;
  getCapturedCount: () => number;
  getTotalCount: () => number;
  isComplete: () => boolean;
  getCapturedSummary: () => Record<string, string>;
  resetFields: () => void;
  allContextKeys: string[];
}

// Hook return type for useProductInsightRules
export interface UseProductInsightRulesReturn {
  rules: ProductInsightRule[];
  isLoading: boolean;
  evaluateRules: (capturedContext: Record<string, string | null>) => TriggeredInsight[];
}

// Triggered insight ready to be pushed
export interface TriggeredInsight {
  ruleId: string;
  ruleName: string;
  insightType: InsightType;
  insightConfig: Record<string, any>;
  priority: number;
}

// Field icon mapping by key pattern
export const FIELD_ICON_MAP: Record<string, string> = {
  'name': 'User',
  'full_name': 'User',
  'business_name': 'Building2',
  'business_type': 'Briefcase',
  'industry': 'Briefcase',
  'email': 'Mail',
  'phone': 'Phone',
  'challenge': 'AlertCircle',
  'current_challenge': 'AlertCircle',
  'solution': 'Lightbulb',
  'current_solution': 'Lightbulb',
  'outcome': 'Target',
  'desired_outcome': 'Target',
  'call_volume': 'PhoneCall',
  'calls': 'PhoneCall',
  'timeline': 'Calendar',
  'decision_timeline': 'Calendar',
  'budget': 'DollarSign',
  'location': 'MapPin',
  'website': 'Globe',
  'team_size': 'Users',
  'employees': 'Users',
};
