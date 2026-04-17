import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export interface DashboardSummary {
  agent_id: string;
  user_id: string;
  agent_name: string;
  agent_role: string;
  agent_emoji: string;
  relationship_started: string;
  last_interaction: string;
  relationship_days: number;
  total_conversations: number;
  total_tasks_completed: number;
  promises_made: number;
  promises_kept: number;
  trust_score_percent: number;
  tasks_active: number;
  tasks_planned: number;
  tasks_completed_total: number;
  conversations_this_week: number;
  tasks_completed_this_week: number;
  total_memories: number;
  goals_tracked: number;
  preferences_learned: number;
  commitments_overdue: number;
  commitments_active: number;
}

export interface ClientTask {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  status: string;
  priority: number | null;
  outcome: string | null;
  deliverables: string[] | null;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
}

export interface ClientMemory {
  id: string;
  memory_type: string;
  title: string;
  content: string;
  importance: number | null;
  tags: string[] | null;
  created_at: string;
  last_referenced: string | null;
}

export interface ClientConversation {
  id: string;
  conversation_date: string;
  topics_discussed: string[] | null;
  key_decisions: string[] | null;
  action_items: string[] | null;
  summary: string | null;
  message_count: number | null;
  started_at: string;
}

export interface ClientCommitment {
  id: string;
  commitment_text: string;
  made_at: string;
  due_by: string | null;
  status: string;
  delivered_at: string | null;
  proof_text: string | null;
  proof_links: string[] | null;
}

export function useClientDashboard() {
  const { user } = useAuth();

  // Auto-create client_agents record if none exists
  const { data: ensured } = useQuery({
    queryKey: ['ensure-client-agent', user?.id],
    queryFn: async () => {
      // Check if user already has a client_agents record
      const { data: existing } = await supabase
        .from('client_agents')
        .select('id')
        .eq('user_id', user!.id)
        .maybeSingle();
      
      if (existing) return true;

      // Check if there is an agent linked to their profile
      const { data: profile } = await supabase
        .from('client_profiles')
        .select('agent_id')
        .eq('user_id', user!.id)
        .maybeSingle();

      const targetAgentId = profile?.agent_id;

      if (!targetAgentId) {
        // NEVER fall back to a random agent — that crosses user boundaries.
        // The user must complete onboarding to get their own agent.
        console.warn('[useClientDashboard] No agent linked to profile — user needs to complete onboarding');
        return true;
      }

      // Create one
      const meta = user!.user_metadata || {};
      
      const { error: insertErr } = await supabase.from('client_agents').insert({
        user_id: user!.id,
        agent_name: '',
        agent_role: '',
        agent_emoji: '✨',
        client_preferences: {},
        relationship_started: new Date().toISOString(),
        last_interaction: new Date().toISOString(),
        total_conversations: 0,
        total_tasks_completed: 0,
        promises_made: 0,
        promises_kept: 0,
      });

      if (insertErr) {
        console.error('[useClientDashboard] Failed to create client_agents record:', insertErr);
      }

      return true;
    },
    enabled: !!user?.id,
    staleTime: Infinity,
  });

  const { data: summary, isLoading: isLoadingSummary } = useQuery({
    queryKey: ['client-dashboard-summary', user?.id],
    queryFn: async () => {
      // Get dashboard summary which connects everything
      const { data: summaryData, error: summaryErr } = await supabase
        .from('dashboard_summary')
        .select('*')
        .eq('user_id', user!.id)
        .maybeSingle();
        
      if (summaryErr) {
        console.error('Error fetching dashboard summary:', summaryErr);
        return null;
      }
      
      if (summaryData) {
        return summaryData as DashboardSummary;
      }
      
      // Fallback if the view returns null (sometimes happens with empty data or bad joins)
      // We manually construct a baseline summary
      const { data: clientAgent } = await supabase
        .from('client_agents')
        .select('*')
        .eq('user_id', user!.id)
        .maybeSingle();
        
      if (clientAgent) {
        return {
          agent_id: clientAgent.id,
          user_id: clientAgent.user_id,
          agent_name: clientAgent.agent_name || '',
          agent_role: clientAgent.agent_role || '',
          agent_emoji: clientAgent.agent_emoji || '✨',
          relationship_started: clientAgent.relationship_started || new Date().toISOString(),
          last_interaction: clientAgent.last_interaction || new Date().toISOString(),
          relationship_days: 0,
          total_conversations: clientAgent.total_conversations || 0,
          total_tasks_completed: clientAgent.total_tasks_completed || 0,
          promises_made: clientAgent.promises_made || 0,
          promises_kept: clientAgent.promises_kept || 0,
          trust_score_percent: 100,
          tasks_active: 0,
          tasks_planned: 0,
          tasks_completed_total: 0,
          conversations_this_week: 0,
          tasks_completed_this_week: 0,
          total_memories: 0,
          goals_tracked: 0,
          preferences_learned: 0,
          commitments_overdue: 0,
          commitments_active: 0,
        } as DashboardSummary;
      }
      
      return null;
    },
    enabled: !!user?.id && !!ensured,
    refetchInterval: 30000,
  });

  const agentId = summary?.agent_id;

  const { data: tasks = [], isLoading: isLoadingTasks } = useQuery({
    queryKey: ['client-tasks', agentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('client_tasks')
        .select('*')
        .eq('agent_id', agentId!)
        .order('priority', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(20);
      if (error) throw error;
      return data as ClientTask[];
    },
    enabled: !!agentId,
    refetchInterval: 30000,
  });

  const { data: memories = [], isLoading: isLoadingMemories } = useQuery({
    queryKey: ['client-memories', agentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('client_memory')
        .select('*')
        .eq('agent_id', agentId!)
        .order('created_at', { ascending: false })
        .limit(20);
      if (error) throw error;
      return data as ClientMemory[];
    },
    enabled: !!agentId,
    refetchInterval: 30000,
  });

  const { data: conversations = [], isLoading: isLoadingConversations } = useQuery({
    queryKey: ['client-conversations', agentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('client_conversations')
        .select('*')
        .eq('agent_id', agentId!)
        .order('conversation_date', { ascending: false })
        .limit(10);
      if (error) throw error;
      return data as ClientConversation[];
    },
    enabled: !!agentId,
    refetchInterval: 30000,
  });

  const { data: commitments = [], isLoading: isLoadingCommitments } = useQuery({
    queryKey: ['client-commitments', agentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('client_commitments')
        .select('*')
        .eq('agent_id', agentId!)
        .order('made_at', { ascending: false })
        .limit(20);
      if (error) throw error;
      return data as ClientCommitment[];
    },
    enabled: !!agentId,
    refetchInterval: 30000,
  });

  return {
    summary,
    tasks,
    memories,
    conversations,
    commitments,
    isLoading: isLoadingSummary,
    isLoadingTasks,
    isLoadingMemories,
    isLoadingConversations,
    isLoadingCommitments,
    hasAgent: !!summary,
  };
}
