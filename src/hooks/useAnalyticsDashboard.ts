import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { subDays, startOfDay, endOfDay } from 'date-fns';

export type DateRange = '7d' | '30d' | '90d' | 'all' | 'custom';
export type CategoryFilter = 'all' | 'faq' | 'product' | 'process' | 'objection' | 'preference';
export type StatusFilter = 'all' | 'approved' | 'pending' | 'rejected';

export interface AnalyticsFilters {
  dateRange: DateRange;
  customStartDate?: Date;
  customEndDate?: Date;
  agentId?: string;
  category: CategoryFilter;
  status: StatusFilter;
}

export interface KnowledgeMetrics {
  totalEntries: number;
  approvedEntries: number;
  pendingEntries: number;
  rejectedEntries: number;
  approvalRate: number;
  avgConfidence: number;
  categoryBreakdown: {
    category: string;
    count: number;
    approved: number;
    rejected: number;
    pending: number;
    approvalRate: number;
    avgConfidence: number;
  }[];
  confidenceDistribution: {
    high: { approved: number; rejected: number; pending: number };
    medium: { approved: number; rejected: number; pending: number };
    low: { approved: number; rejected: number; pending: number };
  };
  recentSuggestions: any[];
  learningVelocity: number;
  knowledgeScore: number;
}

export interface CallMetrics {
  totalCalls: number;
  avgDuration: number;
  outcomes: {
    outcome: string;
    count: number;
    percentage: number;
  }[];
  sentiment: {
    positive: number;
    neutral: number;
    negative: number;
    avgScore: number;
  };
  topQuestions: { question: string; count: number }[];
  topPainPoints: string[];
  topBuyingSignals: string[];
  topObjections: { objection: string; count: number }[];
  topicsDiscussed: { topic: string; count: number }[];
}

export interface LearningTrend {
  date: string;
  faq: number;
  product: number;
  process: number;
  objection: number;
  preference: number;
  total: number;
}

function getDateRangeFilter(dateRange: DateRange, customStart?: Date, customEnd?: Date) {
  const now = new Date();
  let startDate: Date;
  let endDate = endOfDay(now);

  switch (dateRange) {
    case '7d':
      startDate = startOfDay(subDays(now, 7));
      break;
    case '30d':
      startDate = startOfDay(subDays(now, 30));
      break;
    case '90d':
      startDate = startOfDay(subDays(now, 90));
      break;
    case 'custom':
      startDate = customStart ? startOfDay(customStart) : startOfDay(subDays(now, 30));
      endDate = customEnd ? endOfDay(customEnd) : endOfDay(now);
      break;
    case 'all':
    default:
      startDate = new Date('2020-01-01');
      break;
  }

  return { startDate, endDate };
}

export function useKnowledgeMetrics(filters: AnalyticsFilters) {
  const { startDate, endDate } = getDateRangeFilter(
    filters.dateRange,
    filters.customStartDate,
    filters.customEndDate
  );

  return useQuery({
    queryKey: ['knowledge-metrics', filters],
    queryFn: async (): Promise<KnowledgeMetrics> => {
      let query = supabase
        .from('knowledge_suggestions')
        .select('*')
        .gte('created_at', startDate.toISOString())
        .lte('created_at', endDate.toISOString());

      if (filters.agentId && filters.agentId !== 'all') {
        query = query.eq('agent_id', filters.agentId);
      }

      if (filters.category !== 'all') {
        query = query.eq('category', filters.category);
      }

      if (filters.status !== 'all') {
        query = query.eq('status', filters.status);
      }

      const { data: suggestions, error } = await query;

      if (error) throw error;

      const data = suggestions || [];

      // Calculate metrics
      const totalEntries = data.length;
      const approvedEntries = data.filter(s => s.status === 'approved').length;
      const pendingEntries = data.filter(s => s.status === 'pending').length;
      const rejectedEntries = data.filter(s => s.status === 'rejected').length;
      const approvalRate = totalEntries > 0 ? (approvedEntries / (approvedEntries + rejectedEntries)) * 100 : 0;
      
      const confidenceScores = data.map(s => s.confidence_score || 0);
      const avgConfidence = confidenceScores.length > 0 
        ? confidenceScores.reduce((a, b) => a + b, 0) / confidenceScores.length 
        : 0;

      // Category breakdown
      const categories = ['faq', 'product', 'process', 'objection', 'preference', 'general'];
      const categoryBreakdown = categories.map(cat => {
        const catData = data.filter(s => s.category === cat);
        const approved = catData.filter(s => s.status === 'approved').length;
        const rejected = catData.filter(s => s.status === 'rejected').length;
        const pending = catData.filter(s => s.status === 'pending').length;
        const catConfidences = catData.map(s => s.confidence_score || 0);
        
        return {
          category: cat,
          count: catData.length,
          approved,
          rejected,
          pending,
          approvalRate: (approved + rejected) > 0 ? (approved / (approved + rejected)) * 100 : 0,
          avgConfidence: catConfidences.length > 0 
            ? catConfidences.reduce((a, b) => a + b, 0) / catConfidences.length 
            : 0
        };
      }).filter(c => c.count > 0);

      // Confidence distribution
      const highConf = data.filter(s => (s.confidence_score || 0) >= 80);
      const medConf = data.filter(s => (s.confidence_score || 0) >= 50 && (s.confidence_score || 0) < 80);
      const lowConf = data.filter(s => (s.confidence_score || 0) < 50);

      const confidenceDistribution = {
        high: {
          approved: highConf.filter(s => s.status === 'approved').length,
          rejected: highConf.filter(s => s.status === 'rejected').length,
          pending: highConf.filter(s => s.status === 'pending').length
        },
        medium: {
          approved: medConf.filter(s => s.status === 'approved').length,
          rejected: medConf.filter(s => s.status === 'rejected').length,
          pending: medConf.filter(s => s.status === 'pending').length
        },
        low: {
          approved: lowConf.filter(s => s.status === 'approved').length,
          rejected: lowConf.filter(s => s.status === 'rejected').length,
          pending: lowConf.filter(s => s.status === 'pending').length
        }
      };

      // Recent suggestions
      const recentSuggestions = data
        .filter(s => s.status === 'approved')
        .sort((a, b) => new Date(b.created_at || '').getTime() - new Date(a.created_at || '').getTime())
        .slice(0, 10);

      // Calculate learning velocity (approved entries in last 7 days vs previous 7 days)
      const last7Days = subDays(new Date(), 7);
      const prev7Days = subDays(new Date(), 14);
      const recentApproved = data.filter(s => 
        s.status === 'approved' && new Date(s.created_at || '') >= last7Days
      ).length;
      const prevApproved = data.filter(s => 
        s.status === 'approved' && 
        new Date(s.created_at || '') >= prev7Days && 
        new Date(s.created_at || '') < last7Days
      ).length;
      const learningVelocity = prevApproved > 0 
        ? ((recentApproved - prevApproved) / prevApproved) * 100 
        : recentApproved > 0 ? 100 : 0;

      // Knowledge Intelligence Score (0-100)
      const knowledgeScore = calculateKnowledgeScore(
        approvedEntries,
        approvalRate,
        categoryBreakdown,
        learningVelocity
      );

      return {
        totalEntries,
        approvedEntries,
        pendingEntries,
        rejectedEntries,
        approvalRate,
        avgConfidence,
        categoryBreakdown,
        confidenceDistribution,
        recentSuggestions,
        learningVelocity,
        knowledgeScore
      };
    },
    refetchInterval: 60000 // Refresh every 60 seconds
  });
}

function calculateKnowledgeScore(
  approvedEntries: number,
  approvalRate: number,
  categoryBreakdown: KnowledgeMetrics['categoryBreakdown'],
  learningVelocity: number
): number {
  // Total approved knowledge: 40%
  const knowledgeWeight = Math.min(approvedEntries / 100, 1) * 40;
  
  // Approval rate (quality): 30%
  const qualityWeight = (approvalRate / 100) * 30;
  
  // Knowledge diversity (categories covered): 20%
  const categoriesWithData = categoryBreakdown.filter(c => c.approved > 0).length;
  const diversityWeight = (categoriesWithData / 5) * 20;
  
  // Recent learning velocity: 10%
  const velocityWeight = Math.min(Math.max(learningVelocity + 50, 0) / 100, 1) * 10;
  
  return Math.round(knowledgeWeight + qualityWeight + diversityWeight + velocityWeight);
}

export function useCallAnalytics(filters: AnalyticsFilters) {
  const { startDate, endDate } = getDateRangeFilter(
    filters.dateRange,
    filters.customStartDate,
    filters.customEndDate
  );

  return useQuery({
    queryKey: ['call-analytics', filters],
    queryFn: async (): Promise<CallMetrics> => {
      let query = supabase
        .from('call_analysis')
        .select('*')
        .gte('created_at', startDate.toISOString())
        .lte('created_at', endDate.toISOString());

      if (filters.agentId && filters.agentId !== 'all') {
        query = query.eq('agent_id', filters.agentId);
      }

      const { data: calls, error } = await query;

      if (error) throw error;

      const data = calls || [];
      const totalCalls = data.length;

      // Average duration
      const durations = data.map(c => c.duration_seconds || 0).filter(d => d > 0);
      const avgDuration = durations.length > 0 
        ? durations.reduce((a, b) => a + b, 0) / durations.length 
        : 0;

      // Outcomes
      const outcomeCounts: Record<string, number> = {};
      data.forEach(call => {
        const outcome = call.outcome || 'unknown';
        outcomeCounts[outcome] = (outcomeCounts[outcome] || 0) + 1;
      });
      const outcomes = Object.entries(outcomeCounts).map(([outcome, count]) => ({
        outcome,
        count,
        percentage: totalCalls > 0 ? (count / totalCalls) * 100 : 0
      }));

      // Sentiment
      const sentimentCounts = { positive: 0, neutral: 0, negative: 0 };
      data.forEach(call => {
        const sentiment = call.sentiment || 'neutral';
        if (sentiment in sentimentCounts) {
          sentimentCounts[sentiment as keyof typeof sentimentCounts]++;
        }
      });
      const sentimentTotal = Object.values(sentimentCounts).reduce((a, b) => a + b, 0);
      const sentimentScores = { positive: 1, neutral: 0, negative: -1 };
      const avgSentimentScore = sentimentTotal > 0 
        ? (sentimentCounts.positive * 1 + sentimentCounts.negative * -1) / sentimentTotal 
        : 0;

      // Aggregate arrays
      const allQuestions = data.flatMap(c => c.key_questions || []);
      const allPainPoints = data.flatMap(c => c.pain_points || []);
      const allBuyingSignals = data.flatMap(c => c.buying_signals || []);
      const allObjections = data.flatMap(c => c.objections || []);
      const allTopics = data.flatMap(c => c.topics_discussed || []);

      // Count frequencies
      const questionCounts = countFrequencies(allQuestions).map(i => ({ question: i.text, count: i.count }));
      const objectionCounts = countFrequencies(allObjections).map(i => ({ objection: i.text, count: i.count }));
      const topicCounts = countFrequencies(allTopics).map(i => ({ topic: i.text, count: i.count }));

      return {
        totalCalls,
        avgDuration,
        outcomes,
        sentiment: {
          positive: sentimentCounts.positive,
          neutral: sentimentCounts.neutral,
          negative: sentimentCounts.negative,
          avgScore: avgSentimentScore
        },
        topQuestions: questionCounts.slice(0, 10),
        topPainPoints: [...new Set(allPainPoints)].slice(0, 10),
        topBuyingSignals: [...new Set(allBuyingSignals)].slice(0, 10),
        topObjections: objectionCounts.slice(0, 5),
        topicsDiscussed: topicCounts.slice(0, 20)
      };
    },
    refetchInterval: 60000
  });
}

function countFrequencies(items: string[]): { text: string; count: number }[] {
  const counts: Record<string, number> = {};
  items.forEach(item => {
    if (item) {
      counts[item] = (counts[item] || 0) + 1;
    }
  });
  return Object.entries(counts)
    .map(([text, count]) => ({ text, count }))
    .sort((a, b) => b.count - a.count);
}

export function useLearningTrends(filters: AnalyticsFilters) {
  const { startDate, endDate } = getDateRangeFilter(
    filters.dateRange,
    filters.customStartDate,
    filters.customEndDate
  );

  return useQuery({
    queryKey: ['learning-trends', filters],
    queryFn: async (): Promise<LearningTrend[]> => {
      let query = supabase
        .from('knowledge_suggestions')
        .select('created_at, category, status')
        .eq('status', 'approved')
        .gte('created_at', startDate.toISOString())
        .lte('created_at', endDate.toISOString())
        .order('created_at', { ascending: true });

      if (filters.agentId && filters.agentId !== 'all') {
        query = query.eq('agent_id', filters.agentId);
      }

      const { data, error } = await query;

      if (error) throw error;

      // Group by date
      const dateGroups: Record<string, Record<string, number>> = {};
      
      (data || []).forEach(item => {
        const date = new Date(item.created_at || '').toISOString().split('T')[0];
        if (!dateGroups[date]) {
          dateGroups[date] = { faq: 0, product: 0, process: 0, objection: 0, preference: 0, general: 0 };
        }
        const category = item.category || 'general';
        dateGroups[date][category] = (dateGroups[date][category] || 0) + 1;
      });

      // Convert to cumulative trends
      const dates = Object.keys(dateGroups).sort();
      const cumulative = { faq: 0, product: 0, process: 0, objection: 0, preference: 0 };
      
      return dates.map(date => {
        const dayData = dateGroups[date];
        cumulative.faq += dayData.faq || 0;
        cumulative.product += dayData.product || 0;
        cumulative.process += dayData.process || 0;
        cumulative.objection += dayData.objection || 0;
        cumulative.preference += dayData.preference || 0;
        
        return {
          date,
          faq: cumulative.faq,
          product: cumulative.product,
          process: cumulative.process,
          objection: cumulative.objection,
          preference: cumulative.preference,
          total: cumulative.faq + cumulative.product + cumulative.process + cumulative.objection + cumulative.preference
        };
      });
    },
    refetchInterval: 60000
  });
}

export function useAgentsList() {
  return useQuery({
    queryKey: ['agents-list'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('agents')
        .select('id, name, avatar_url, primary_color, is_featured')
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      return data || [];
    }
  });
}
