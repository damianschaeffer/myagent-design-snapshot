import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export interface UtilityCardCounts {
  // Files
  filesTotal: number;
  filesNew: number;
  // Calendar
  calendarToday: number;
  calendarThisWeek: number;
  // Email
  emailsSent: number;
  emailsDraft: number;
  // Contacts
  contactsNew: number;
  contactsActive: number;
}

const EMPTY: UtilityCardCounts = {
  filesTotal: 0, filesNew: 0,
  calendarToday: 0, calendarThisWeek: 0,
  emailsSent: 0, emailsDraft: 0,
  contactsNew: 0, contactsActive: 0,
};

export function useUtilityCardData() {
  const { user } = useAuth();

  const { data = EMPTY, isLoading } = useQuery({
    queryKey: ['utility-card-data', user?.id],
    queryFn: async (): Promise<UtilityCardCounts> => {
      // Get client profile + agent_id
      const { data: profile } = await supabase
        .from('client_profiles')
        .select('id, agent_id')
        .eq('user_id', user!.id)
        .maybeSingle();

      if (!profile) return EMPTY;

      const profileId = profile.id;
      const agentId = profile.agent_id;
      const now = new Date();
      const sevenDaysAgo = new Date(now.getTime() - 7 * 86400000).toISOString();
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
      const weekStart = new Date(now.getTime() - now.getDay() * 86400000);
      weekStart.setHours(0, 0, 0, 0);
      const weekStartISO = weekStart.toISOString();

      // Run all queries in parallel
      const [
        filesRes,
        filesNewRes,
        intakeRes,
        intakeNewRes,
        calTodayRes,
        calWeekRes,
        emailSentRes,
        emailDraftRes,
        contactsNewRes,
        contactsActiveRes,
      ] = await Promise.all([
        // Files: knowledge_docs total
        agentId
          ? supabase.from('knowledge_docs').select('id', { count: 'exact', head: true }).eq('agent_id', agentId)
          : Promise.resolve({ count: 0 }),
        // Files: knowledge_docs new (last 7 days)
        agentId
          ? supabase.from('knowledge_docs').select('id', { count: 'exact', head: true }).eq('agent_id', agentId).gte('created_at', sevenDaysAgo)
          : Promise.resolve({ count: 0 }),
        // Files: intake docs total
        supabase.from('client_intake_documents').select('id', { count: 'exact', head: true }).eq('client_profile_id', profileId),
        // Files: intake docs new (last 7 days)
        supabase.from('client_intake_documents').select('id', { count: 'exact', head: true }).eq('client_profile_id', profileId).gte('uploaded_at', sevenDaysAgo),
        // Calendar: today
        supabase.from('appointments').select('id', { count: 'exact', head: true }).eq('client_profile_id', profileId).gte('start_time', todayStart).neq('status', 'canceled'),
        // Calendar: this week
        supabase.from('appointments').select('id', { count: 'exact', head: true }).eq('client_profile_id', profileId).gte('start_time', weekStartISO).neq('status', 'canceled'),
        // Email: sent
        supabase.from('client_emails').select('id', { count: 'exact', head: true }).eq('client_profile_id', profileId).eq('status', 'sent'),
        // Email: drafts from client_email_drafts table
        supabase.from('client_email_drafts').select('id', { count: 'exact', head: true }).eq('user_id', user!.id).eq('status', 'draft'),
        // Contacts: new (last 7 days)
        supabase.from('leads').select('id', { count: 'exact', head: true }).eq('client_profile_id', profileId).gte('created_at', sevenDaysAgo),
        // Contacts: active (not converted)
        supabase.from('leads').select('id', { count: 'exact', head: true }).eq('client_profile_id', profileId).is('converted_at', null),
      ]);

      const filesTotal = ((filesRes as any).count || 0) + ((intakeRes as any).count || 0);
      const filesNew = ((filesNewRes as any).count || 0) + ((intakeNewRes as any).count || 0);

      return {
        filesTotal,
        filesNew,
        calendarToday: (calTodayRes as any).count || 0,
        calendarThisWeek: (calWeekRes as any).count || 0,
        emailsSent: (emailSentRes as any).count || 0,
        emailsDraft: (emailDraftRes as any).count || 0,
        contactsNew: (contactsNewRes as any).count || 0,
        contactsActive: (contactsActiveRes as any).count || 0,
      };
    },
    enabled: !!user?.id,
    refetchInterval: 30000,
    staleTime: 15000,
  });

  return { counts: data, isLoading };
}
