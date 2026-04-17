import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface KnowledgeInsight {
  id: string;
  agent_id: string;
  insight_text: string;
  source_type: 'document' | 'url' | 'conversation' | 'manual' | 'voice_note';
  source_id: string | null;
  created_at: string;
}

export function useKnowledgeInsights(agentId: string | undefined, limit: number = 10) {
  const queryClient = useQueryClient();

  const { data: insights, isLoading, error } = useQuery({
    queryKey: ['knowledge_insights', agentId, limit],
    queryFn: async () => {
      if (!agentId) return [];
      
      const { data, error } = await supabase
        .from('knowledge_insights')
        .select('*')
        .eq('agent_id', agentId)
        .order('created_at', { ascending: false })
        .limit(limit);
      
      if (error) throw error;
      return (data || []) as KnowledgeInsight[];
    },
    enabled: !!agentId,
  });

  const addInsightMutation = useMutation({
    mutationFn: async (insight: Omit<KnowledgeInsight, 'id' | 'created_at'>) => {
      const { data, error } = await supabase
        .from('knowledge_insights')
        .insert(insight)
        .select()
        .single();
      
      if (error) throw error;
      return data as KnowledgeInsight;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['knowledge_insights', agentId] });
    },
  });

  return {
    insights: insights || [],
    isLoading,
    error,
    addInsight: addInsightMutation.mutate,
    isAddingInsight: addInsightMutation.isPending,
  };
}

// Helper to format insight text based on source type
export function formatInsightText(sourceType: string, title: string, additionalInfo?: string): string {
  switch (sourceType) {
    case 'document':
      return `Indexed "${title}"${additionalInfo ? ` (${additionalInfo})` : ''}`;
    case 'url':
      return `Learned from ${title}`;
    case 'conversation':
      return additionalInfo || `Extracted insight from customer call`;
    case 'manual':
      return title;
    case 'voice_note':
      return `Transcribed and learned: "${title}"`;
    default:
      return title;
  }
}
