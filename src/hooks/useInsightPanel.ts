import { useState, useCallback } from 'react';
import { InsightItem, InsightType } from '@/types/insightPanel';

interface UseInsightPanelProps {
  maxItems?: number;
}

export const useInsightPanel = ({ maxItems = 10 }: UseInsightPanelProps = {}) => {
  const [insights, setInsights] = useState<InsightItem[]>([]);
  const [isOpen, setIsOpen] = useState(true); // Start open by default for equal panel visibility

  const pushInsight = useCallback((
    type: InsightType,
    title: string,
    content: InsightItem['content'],
    priority: InsightItem['priority'] = 'medium'
  ) => {
    // CRITICAL: Validate content to prevent crashes from malformed Gemini responses
    try {
      // Ensure content is an object
      if (typeof content !== 'object' || content === null) {
        console.error('[InsightPanel] Invalid content type:', typeof content);
        return null;
      }
      
      // Validate required fields based on type to prevent render errors
      const validateContent = (t: InsightType, c: any): boolean => {
        switch (t) {
          case 'case_study':
            // Ensure results is an array
            if (c.results && !Array.isArray(c.results)) {
              c.results = [];
            }
            return true;
          case 'roi_calculator':
            // Ensure inputs and outputs are arrays
            if (c.inputs && !Array.isArray(c.inputs)) c.inputs = [];
            if (c.outputs && !Array.isArray(c.outputs)) c.outputs = [];
            return true;
          case 'pricing':
            // Ensure options is an array
            if (c.options && !Array.isArray(c.options)) c.options = [];
            return true;
          case 'calendar':
            // Ensure availability is an array
            if (c.availability && !Array.isArray(c.availability)) c.availability = [];
            return true;
          case 'business_insight':
            // Ensure highlights is an array if present
            if (c.highlights && !Array.isArray(c.highlights)) c.highlights = [];
            return true;
          // NEW: 10 Interactive Metrics-Driven Insights
          case 'speed_to_lead':
          case 'lead_reactivation':
          case 'lead_capacity':
          case 'followup_fatigue':
          case 'lead_aging':
          case 'review_impact':
            // These use simple numeric fields, no array validation needed
            return true;
          case 'followup_gap':
            // Ensure touchpoints is an array
            if (c.touchpoints && !Array.isArray(c.touchpoints)) c.touchpoints = [];
            return true;
          case 'response_heatmap':
            // Ensure hourlyData is an array
            if (c.hourlyData && !Array.isArray(c.hourlyData)) c.hourlyData = [];
            return true;
          case 'lead_source_roi':
            // Ensure sources is an array
            if (c.sources && !Array.isArray(c.sources)) c.sources = [];
            return true;
          case 'cold_lead_revival':
            // Ensure questions is an array
            if (c.questions && !Array.isArray(c.questions)) c.questions = [];
            return true;
          default:
            return true;
        }
      };
      
      if (!validateContent(type, content)) {
        console.error('[InsightPanel] Content validation failed for type:', type);
        return null;
      }

      const newInsight: InsightItem = {
        id: crypto.randomUUID(),
        type,
        title,
        content,
        timestamp: new Date(),
        priority,
      };

      setInsights(prev => {
        const updated = [newInsight, ...prev];
        // Limit to max items
        return updated.slice(0, maxItems);
      });

      // Auto-open panel when new insight arrives
      setIsOpen(true);

      console.log('[InsightPanel] New insight pushed:', { type, title, priority });
      return newInsight.id;
    } catch (error) {
      console.error('[InsightPanel] Error pushing insight:', error);
      return null;
    }
  }, [maxItems]);

  const removeInsight = useCallback((id: string) => {
    setInsights(prev => prev.filter(item => item.id !== id));
  }, []);

  const clearInsights = useCallback(() => {
    setInsights([]);
  }, []);

  const togglePanel = useCallback(() => {
    setIsOpen(prev => !prev);
  }, []);

  const openPanel = useCallback(() => {
    setIsOpen(true);
  }, []);

  const closePanel = useCallback(() => {
    setIsOpen(false);
  }, []);

  return {
    insights,
    isOpen,
    pushInsight,
    removeInsight,
    clearInsights,
    togglePanel,
    openPanel,
    closePanel,
  };
};
