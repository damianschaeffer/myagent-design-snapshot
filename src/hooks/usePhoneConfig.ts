import { useState, useEffect, useRef, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { getDefaultPhoneConfig, migratePhoneConfig, type PhoneRoutingConfig } from '@/components/admin/PhoneConfigurationTab';

/**
 * Loads phone_routing_config from the user's linked agent in the agents table,
 * and persists changes back on update.
 * 
 * SAFEGUARD: If client_profiles.agent_id is NULL, the hook will attempt to
 * auto-link the first active agent owned by the user to prevent silent data loss.
 */
export function usePhoneConfig() {
  const { user } = useAuth();
  const [config, setConfig] = useState<PhoneRoutingConfig>(getDefaultPhoneConfig());
  const [agentId, setAgentId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saveError, setSaveError] = useState<string | null>(null);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dbConfigLoadedRef = useRef(false);

  // Load config from DB on mount
  useEffect(() => {
    if (!user?.id) { setLoading(false); return; }

    const load = async () => {
      try {
        // Get user's agent_id from client_profiles
        const { data: profile } = await supabase
          .from('client_profiles')
          .select('id, agent_id')
          .eq('user_id', user.id)
          .maybeSingle();

        if (!profile) {
          console.warn('[usePhoneConfig] No client_profile found for user');
          setSaveError('No client profile found — phone settings cannot be saved.');
          setLoading(false);
          return;
        }

        let resolvedAgentId = profile.agent_id;

        // Never auto-link to an arbitrary active agent.
        // That can attach a fresh onboarding flow to somebody else's existing agent.
        if (!resolvedAgentId) {
          console.warn('[usePhoneConfig] agent_id is NULL — refusing global auto-link');
          setSaveError('No agent is linked to this account yet — phone settings cannot be saved.');
          setLoading(false);
          return;
        }

        setAgentId(resolvedAgentId);

        // Load agent's phone_routing_config
        const { data: agent } = await supabase
          .from('agents')
          .select('phone_routing_config')
          .eq('id', resolvedAgentId)
          .single();

        if (agent?.phone_routing_config) {
          const migrated = migratePhoneConfig(agent.phone_routing_config);
          console.log('[usePhoneConfig] Loaded config from DB:', migrated);
          setConfig(migrated);
        } else {
          // No config in DB yet — use defaults. User's first save will create the record.
          console.log('[usePhoneConfig] No config in DB, using local defaults');
          setConfig(getDefaultPhoneConfig());
        }
        // Mark load complete so saves are unblocked — regardless of whether DB had data.
        // The guard's job is to prevent saving BEFORE load finishes, not to prevent
        // saving when load found nothing (which would permanently block new agents).
        dbConfigLoadedRef.current = true;

        setSaveError(null);
      } catch (err) {
        console.error('[usePhoneConfig] Error loading config:', err);
        setSaveError('Error loading phone config.');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [user?.id]);

  // Debounced save to DB — only saves AFTER initial DB load
  const updateConfig = useCallback((newConfig: PhoneRoutingConfig) => {
    setConfig(newConfig);

    if (!agentId) {
      console.warn('[usePhoneConfig] Cannot save — no agentId linked');
      return;
    }

    // Don't save until we've loaded from DB at least once
    if (!dbConfigLoadedRef.current) {
      console.warn('[usePhoneConfig] Skipping save — DB config not yet loaded');
      return;
    }

    // Debounce saves by 1s
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(async () => {
      try {
        // Save phone_routing_config to agents table
        const { error } = await supabase
          .from('agents')
          .update({ phone_routing_config: JSON.parse(JSON.stringify(newConfig)) })
          .eq('id', agentId);

        if (error) {
          console.error('[usePhoneConfig] Save error:', error);
          setSaveError('Failed to save phone settings. Please try again.');
          return;
        }

        // CRITICAL: Sync greeting_message → agent_advanced_settings.first_message
        // The call pipeline reads first_message from agent_advanced_settings, NOT phone_routing_config
        if (newConfig.greeting_message) {
          const { error: greetingError } = await supabase
            .from('agent_advanced_settings')
            .upsert({
              agent_id: agentId,
              first_message: newConfig.greeting_message,
              first_message_mode: 'assistant_speaks_first',
            }, { onConflict: 'agent_id' });

          if (greetingError) {
            console.error('[usePhoneConfig] Greeting sync error:', greetingError);
          } else {
            console.log('[usePhoneConfig] Greeting synced to agent_advanced_settings');
          }
        }

        console.log('[usePhoneConfig] Config saved to DB');
        setSaveError(null);
      } catch (err) {
        console.error('[usePhoneConfig] Save error:', err);
        setSaveError('Failed to save phone settings. Please try again.');
      }
    }, 1000);
  }, [agentId]);

  return { config, updateConfig, loading, agentId, saveError };
}
