import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import type { Json } from '@/integrations/supabase/types';

export interface SoulDocument {
  id: string;
  agent_id: string;
  user_id: string;
  soul_essence: string | null;
  relationship_stage: string | null;
  personality_snapshot: Json;
  communication_style: Json;
  core_promises: Json;
  learning_patterns: Json;
  proactive_actions_completed: number | null;
  last_generated_at: string | null;
}

export interface ProactiveAction {
  id: string;
  agent_id: string;
  action_type: string;
  content: Json;
  status: string | null;
  trigger_event: string | null;
  scheduled_for: string | null;
  executed_at: string | null;
  error_message: string | null;
  created_at: string | null;
}

export function useSoulSystem() {
  const { user } = useAuth();

  const { data: soulDocument, isLoading: isLoadingSoul } = useQuery({
    queryKey: ['soul-document', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('client_soul_documents')
        .select('*')
        .eq('user_id', user!.id)
        .maybeSingle();
      if (error) throw error;
      return data as SoulDocument | null;
    },
    enabled: !!user?.id,
    refetchInterval: 60000,
  });

  const agentId = soulDocument?.agent_id;

  const { data: proactiveActions = [], isLoading: isLoadingActions } = useQuery({
    queryKey: ['proactive-actions', agentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('proactive_actions')
        .select('*')
        .eq('agent_id', agentId!)
        .order('created_at', { ascending: false })
        .limit(20);
      if (error) throw error;
      return (data ?? []) as ProactiveAction[];
    },
    enabled: !!agentId,
    refetchInterval: 30000,
  });

  return {
    soulDocument,
    proactiveActions,
    isLoading: isLoadingSoul || isLoadingActions,
    hasSoul: !!soulDocument,
  };
}
