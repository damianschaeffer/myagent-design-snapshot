import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export interface VCardDeliveryStatus {
  status: 'sent' | 'pending' | 'failed' | null;
  sentAt: string | null;
}

export function useVCardDeliveryStatus(): VCardDeliveryStatus {
  const { user } = useAuth();
  const [status, setStatus] = useState<VCardDeliveryStatus>({ status: null, sentAt: null });

  useEffect(() => {
    if (!user?.id) return;

    const fetchStatus = async () => {
      // First get the client profile id
      const { data: profile } = await supabase
        .from('client_profiles')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!profile?.id) return;

      const { data: log } = await supabase
        .from('vcard_delivery_log')
        .select('status, sent_at')
        .eq('client_profile_id', profile.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (log) {
        setStatus({
          status: log.status as 'sent' | 'pending' | 'failed',
          sentAt: log.sent_at,
        });
      }
    };

    fetchStatus();
  }, [user?.id]);

  return status;
}
