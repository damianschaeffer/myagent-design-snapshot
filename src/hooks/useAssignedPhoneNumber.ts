import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

/**
 * Fetches the user's dedicated assigned phone number from the pool.
 * Uses assigned_user_id on phone_number_pool for direct lookup.
 */
export const useAssignedPhoneNumber = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['assigned-phone-number', user?.id],
    queryFn: async (): Promise<string | null> => {
      if (!user?.id) return null;

      console.log('[useAssignedPhoneNumber] Looking up for user:', user.id);

      // Direct lookup via assigned_user_id — prefer telnyx over twilio
      const { data, error } = await supabase
        .from('phone_number_pool')
        .select('phone_number, provider')
        .eq('assigned_user_id', user.id)
        .eq('status', 'assigned')
        .order('provider', { ascending: false });  // telnyx sorts after twilio

      if (error) {
        console.error('[useAssignedPhoneNumber] Error:', error);
        return null;
      }

      if (data && data.length > 0) {
        // Prefer telnyx number if available
        const telnyxNum = data.find(r => r.provider === 'telnyx');
        const chosen = telnyxNum || data[0];
        console.log('[useAssignedPhoneNumber] Found:', chosen.phone_number, '(', chosen.provider, ')');
        return chosen.phone_number;
      }

      console.log('[useAssignedPhoneNumber] No number found');
      return null;
    },
    enabled: !!user?.id,
    staleTime: 30000,
  });
};
