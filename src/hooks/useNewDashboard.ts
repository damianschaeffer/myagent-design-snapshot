import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export interface DashboardProfile {
  id: string;
  contact_name: string | null;
  business_name: string | null;
  email: string | null;
  phone: string | null;
  avatar_url: string | null;
  package_tier: string | null;
  subscription_status: string | null;
  trial_started_at: string | null;
  onboarding_phase: string | null;
  metadata: Record<string, unknown> | null;
}

export interface SoulDocument {
  id: string;
  document: Record<string, unknown>;
  version: number;
  completion_score: number;
  relationship_phase: string;
  next_best_action: string | null;
  last_interaction_at: string | null;
  interaction_count: number;
}

export interface MemoryEntry {
  id: string;
  content: string;
  category: string;
  source: string | null;
  confidence: number;
  tags: string[];
  created_at: string;
}

export interface DashboardProduct {
  id: string;
  status: string;
  activated_at: string | null;
  setup_data: Record<string, unknown>;
  product: {
    id: string;
    name: string;
    slug: string | null;
    description: string | null;
    package_tier: string | null;
    role_category: string | null;
    is_role: boolean;
    delivery_type: string | null;
    display_order: number;
    is_live: boolean;
  } | null;
}

export interface SequenceInfo {
  enrollment_id: string;
  sequence_name: string | null;
  current_step: number;
  total_steps: number;
  status: string;
  enrolled_at: string;
  next_message_at: string | null;
}

export interface ProactiveAction {
  id: string;
  action_type: string;
  priority: number;
  content: Record<string, unknown>;
  status: string;
  scheduled_for: string;
  processed_at: string | null;
  created_at: string;
}

export interface Relationship {
  phase: string;
  trial_day: number;
  completion_score: number;
  interaction_count: number;
  next_best_action: string;
  last_interaction_at: string | null;
  memory_count: number;
}

export interface DashboardData {
  profile: DashboardProfile;
  soul_document: SoulDocument | null;
  memories: MemoryEntry[];
  products: DashboardProduct[];
  sequence: SequenceInfo | null;
  relationship: Relationship;
  recent_actions: ProactiveAction[];
}

export function useNewDashboard() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['new-dashboard', user?.id],
    queryFn: async (): Promise<DashboardData> => {
      const { data, error } = await supabase.functions.invoke('dashboard-data');
      
      // Check for "no profile" in either data or error message
      const noProfile =
        data?.error === 'No client profile found' ||
        (error && (error.message?.includes('No client profile found') ||
          (error as any)?.context?.json?.error === 'No client profile found'));
      
      if (noProfile || (!data && error)) {
        // Try auto-initialize
        const userMeta = user?.user_metadata || {};
        const { error: initErr } = await supabase.functions.invoke('initialize-client', {
          body: {
            user_id: user?.id,
            contact_name: userMeta.full_name || userMeta.name || null,
            email: user?.email || null,
            source: 'dashboard_auto_init',
          },
        });
        console.log('Auto-init result:', initErr ? initErr.message : 'success');
        
        // Retry fetching dashboard data
        const { data: retryData, error: retryError } = await supabase.functions.invoke('dashboard-data');
        if (retryError && !retryData) throw new Error(retryError.message || 'Failed after initialization');
        if (retryData?.error) throw new Error(retryData.error);
        return retryData as DashboardData;
      }
      
      if (data?.error) throw new Error(data.error);
      return data as DashboardData;
    },
    enabled: !!user?.id,
    refetchInterval: 30000,
    retry: 1,
  });
}
