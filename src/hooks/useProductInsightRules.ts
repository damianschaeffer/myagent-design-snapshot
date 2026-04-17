import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { 
  ProductInsightRule, 
  UseProductInsightRulesReturn,
  TriggeredInsight 
} from '@/types/productContext';
import { InsightType } from '@/types/insightPanel';

interface UseProductInsightRulesProps {
  productId: string | null;
  capturedContext: Record<string, string | null>;
  onInsightTriggered?: (insight: TriggeredInsight) => void;
}

/**
 * Hook to load insight rules and auto-trigger insights when context values match.
 * This enables UI-driven insight triggering based on captured context fields.
 */
export const useProductInsightRules = ({ 
  productId,
  capturedContext,
  onInsightTriggered 
}: UseProductInsightRulesProps): UseProductInsightRulesReturn => {
  
  // Track which rules have already fired to prevent duplicates
  const firedRulesRef = useRef<Set<string>>(new Set());

  // Fetch rules from database
  const { data: rules = [], isLoading } = useQuery({
    queryKey: ['product-insight-rules', productId],
    queryFn: async () => {
      if (!productId) return [];
      
      const { data, error } = await supabase
        .from('product_insight_rules')
        .select('*')
        .eq('product_id', productId)
        .eq('is_active', true)
        .order('priority', { ascending: false });
      
      if (error) throw error;
      return data as ProductInsightRule[];
    },
    enabled: !!productId,
  });

  // Reset fired rules when product changes
  useEffect(() => {
    firedRulesRef.current.clear();
  }, [productId]);

  // Check if a rule is the DEFAULT fallback rule
  const isDefaultRule = useCallback((rule: ProductInsightRule): boolean => {
    return rule.match_value?.toUpperCase() === 'DEFAULT';
  }, []);

  // Evaluate if a single rule matches the current context
  const evaluateRule = useCallback((
    rule: ProductInsightRule, 
    context: Record<string, string | null>
  ): boolean => {
    // Handle 'all_complete' match type
    if (rule.match_type === 'all_complete') {
      // Check if all non-null context values exist (all fields captured)
      const contextKeys = Object.keys(context);
      const filledCount = contextKeys.filter(k => context[k] !== null && context[k] !== '').length;
      const isComplete = contextKeys.length > 0 && filledCount === contextKeys.length;
      console.log('[InsightRules] all_complete check:', { filledCount, total: contextKeys.length, isComplete });
      return isComplete;
    }

    // Get the field value for this rule
    const fieldValue = context[rule.field_key];
    if (!fieldValue) return false;

    const normalizedValue = fieldValue.toLowerCase();
    const matchValue = rule.match_value?.toLowerCase() || '';

    // Skip DEFAULT rules in normal evaluation - they're handled separately
    if (matchValue === 'default') {
      return false;
    }

    switch (rule.match_type) {
      case 'contains':
        // Support pipe-separated keywords (e.g., "salon|spa|clinic")
        const keywords = matchValue.split('|').map(k => k.trim()).filter(k => k.length > 0);
        return keywords.some(keyword => normalizedValue.includes(keyword));
      case 'equals':
        return normalizedValue === matchValue;
      default:
        return false;
    }
  }, []);

  // Evaluate all rules and return triggered insights
  // Rules are sorted by priority (highest first), DEFAULT fallback only triggers if no other rule matched
  const evaluateRules = useCallback((
    context: Record<string, string | null>
  ): TriggeredInsight[] => {
    const triggered: TriggeredInsight[] = [];
    const matchedFieldKeys = new Set<string>(); // Track which fields have been matched
    let defaultRuleForField: Map<string, ProductInsightRule> = new Map();

    // Sort rules by priority (highest first)
    const sortedRules = [...rules].sort((a, b) => b.priority - a.priority);

    for (const rule of sortedRules) {
      // Skip if already fired
      if (firedRulesRef.current.has(rule.id)) {
        continue;
      }

      // If this is a DEFAULT rule, save it for later
      if (isDefaultRule(rule)) {
        if (!defaultRuleForField.has(rule.field_key)) {
          defaultRuleForField.set(rule.field_key, rule);
        }
        continue;
      }

      // Check if this rule matches
      if (evaluateRule(rule, context)) {
        console.log('[InsightRules] Rule matched:', rule.rule_name);
        matchedFieldKeys.add(rule.field_key);
        
        triggered.push({
          ruleId: rule.id,
          ruleName: rule.rule_name,
          insightType: rule.insight_type as InsightType,
          insightConfig: rule.insight_config,
          priority: rule.priority,
        });
      }
    }

    // Check DEFAULT fallback rules for fields that had a value but no match
    for (const [fieldKey, defaultRule] of defaultRuleForField.entries()) {
      const fieldValue = context[fieldKey];
      // Only trigger DEFAULT if:
      // 1. The field has a value
      // 2. No other rule matched for this field
      // 3. This DEFAULT rule hasn't fired yet
      if (fieldValue && !matchedFieldKeys.has(fieldKey) && !firedRulesRef.current.has(defaultRule.id)) {
        console.log('[InsightRules] DEFAULT fallback triggered for field:', fieldKey);
        
        triggered.push({
          ruleId: defaultRule.id,
          ruleName: defaultRule.rule_name,
          insightType: defaultRule.insight_type as InsightType,
          insightConfig: defaultRule.insight_config,
          priority: defaultRule.priority,
        });
      }
    }

    return triggered;
  }, [rules, evaluateRule, isDefaultRule]);

  // Auto-evaluate rules when context changes
  useEffect(() => {
    if (!rules.length || !onInsightTriggered) return;

    const triggered = evaluateRules(capturedContext);
    
    for (const insight of triggered) {
      // Mark as fired
      firedRulesRef.current.add(insight.ruleId);
      
      // Trigger callback
      console.log('[InsightRules] Triggering insight:', insight.ruleName, insight.insightType);
      onInsightTriggered(insight);
    }
  }, [capturedContext, rules, evaluateRules, onInsightTriggered]);

  // Manual method to reset fired rules (for testing/demos)
  const resetFiredRules = useCallback(() => {
    firedRulesRef.current.clear();
  }, []);

  return {
    rules,
    isLoading,
    evaluateRules,
  };
};
