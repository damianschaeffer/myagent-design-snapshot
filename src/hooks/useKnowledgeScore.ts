import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface KnowledgeScore {
  id: string;
  agent_id: string;
  total_score: number;
  documents_count: number;
  urls_count: number;
  conversations_count: number;
  manual_entries_count: number;
  voice_notes_count: number;
  current_level: number;
  level_name: string;
  updated_at: string;
}

export interface LevelInfo {
  level: number;
  name: string;
  minScore: number;
  maxScore: number;
  color: string;
  glowColor: string;
}

export const LEVEL_THRESHOLDS: LevelInfo[] = [
  { level: 1, name: 'Getting Started', minScore: 0, maxScore: 99, color: 'hsl(200, 98%, 39%)', glowColor: 'hsl(200, 98%, 50%)' },
  { level: 2, name: 'Learning', minScore: 100, maxScore: 299, color: 'hsl(200, 98%, 45%)', glowColor: 'hsl(200, 98%, 55%)' },
  { level: 3, name: 'Business Expert', minScore: 300, maxScore: 599, color: 'hsl(262, 83%, 58%)', glowColor: 'hsl(262, 83%, 68%)' },
  { level: 4, name: 'Industry Specialist', minScore: 600, maxScore: 999, color: 'hsl(262, 83%, 50%)', glowColor: 'hsl(262, 83%, 60%)' },
  { level: 5, name: 'AI Genius', minScore: 1000, maxScore: Infinity, color: 'hsl(38, 92%, 50%)', glowColor: 'hsl(38, 92%, 60%)' },
];

export function getLevelInfo(score: number): LevelInfo {
  return LEVEL_THRESHOLDS.find(l => score >= l.minScore && score <= l.maxScore) || LEVEL_THRESHOLDS[0];
}

export function getProgressToNextLevel(score: number): number {
  const current = getLevelInfo(score);
  if (current.level === 5) return 100; // Max level
  const nextLevel = LEVEL_THRESHOLDS.find(l => l.level === current.level + 1);
  if (!nextLevel) return 100;
  const progress = ((score - current.minScore) / (nextLevel.minScore - current.minScore)) * 100;
  return Math.min(100, Math.max(0, progress));
}

export function useKnowledgeScore(agentId: string | undefined) {
  const queryClient = useQueryClient();

  const { data: score, isLoading, error } = useQuery({
    queryKey: ['knowledge_score', agentId],
    queryFn: async () => {
      if (!agentId) return null;
      
      const { data, error } = await supabase
        .from('knowledge_scores')
        .select('*')
        .eq('agent_id', agentId)
        .maybeSingle();
      
      if (error) throw error;
      
      // Return default score if none exists
      if (!data) {
        return {
          id: '',
          agent_id: agentId,
          total_score: 0,
          documents_count: 0,
          urls_count: 0,
          conversations_count: 0,
          manual_entries_count: 0,
          voice_notes_count: 0,
          current_level: 1,
          level_name: 'Getting Started',
          updated_at: new Date().toISOString(),
        } as KnowledgeScore;
      }
      
      return data as KnowledgeScore;
    },
    enabled: !!agentId,
  });

  const incrementScoreMutation = useMutation({
    mutationFn: async ({ sourceType, increment = 1 }: { sourceType: string; increment?: number }) => {
      if (!agentId) throw new Error('No agent ID');
      
      const { error } = await supabase.rpc('update_knowledge_score', {
        p_agent_id: agentId,
        p_source_type: sourceType,
        p_increment: increment,
      });
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['knowledge_score', agentId] });
    },
  });

  return {
    score,
    isLoading,
    error,
    levelInfo: score ? getLevelInfo(score.total_score) : LEVEL_THRESHOLDS[0],
    progressToNextLevel: score ? getProgressToNextLevel(score.total_score) : 0,
    incrementScore: incrementScoreMutation.mutate,
    isIncrementing: incrementScoreMutation.isPending,
  };
}
