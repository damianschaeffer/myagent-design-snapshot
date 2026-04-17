import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface AgentBehaviorProfile {
  id: string;
  name: string;
  description: string | null;
  tool_usage_template: string;
  tone_mode: string;
  field_priority_order: string[] | null;
  created_at: string;
  updated_at: string;
}

export const useAgentBehaviorProfile = (profileId: string | null | undefined) => {
  return useQuery({
    queryKey: ['agent-behavior-profile', profileId],
    queryFn: async (): Promise<AgentBehaviorProfile | null> => {
      if (!profileId) return null;
      
      // Use raw query since the types may not be regenerated yet
      const { data, error } = await supabase
        .from('agent_behavior_profiles' as any)
        .select('*')
        .eq('id', profileId)
        .single();
      
      if (error) {
        console.error('[useAgentBehaviorProfile] Error fetching profile:', error);
        return null;
      }
      
      return data as unknown as AgentBehaviorProfile;
    },
    enabled: !!profileId,
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });
};

// Hook to fetch all available behavior profiles for admin UI
export const useAllBehaviorProfiles = () => {
  return useQuery({
    queryKey: ['agent-behavior-profiles-all'],
    queryFn: async (): Promise<AgentBehaviorProfile[]> => {
      const { data, error } = await supabase
        .from('agent_behavior_profiles' as any)
        .select('*')
        .order('name');
      
      if (error) {
        console.error('[useAllBehaviorProfiles] Error fetching profiles:', error);
        return [];
      }
      
      return (data || []) as unknown as AgentBehaviorProfile[];
    },
    staleTime: 5 * 60 * 1000,
  });
};
