import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export interface CardSettings {
  [key: string]: boolean | string | number;
}

const DEFAULT_SETTINGS: Record<string, CardSettings> = {
  files: {
    allowAgentRead: true,
    allowAgentSummarize: false,
    autoExtractInfo: false,
  },
  calendar: {
    allowAgentView: true,
    allowAgentSuggestScheduling: false,
    allowAgentSendReminders: false,
  },
  contacts: {
    allowAgentView: true,
    allowAgentSuggestFollowups: false,
    allowAgentDraftMessages: false,
  },
  email: {
    allowAgentReadInbox: true,
    allowAgentDraftReplies: false,
    allowAgentSendEmails: false,
    allowAgentOrganizeEmails: false,
    inboxCleanupSuggestions: true,
  },
};

export function useCardSettings(cardKey: string) {
  const { user } = useAuth();
  const [settings, setSettings] = useState<CardSettings>(DEFAULT_SETTINGS[cardKey] || {});
  const [loading, setLoading] = useState(true);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!user?.id) { setLoading(false); return; }

    const load = async () => {
      const { data } = await supabase
        .from('client_card_settings')
        .select('settings')
        .eq('user_id', user.id)
        .eq('card_key', cardKey)
        .maybeSingle();

      if (data?.settings) {
        setSettings({ ...(DEFAULT_SETTINGS[cardKey] || {}), ...(data.settings as CardSettings) });
      }
      setLoading(false);
    };
    load();
  }, [user?.id, cardKey]);

  const updateSetting = useCallback((key: string, value: boolean | string | number) => {
    setSettings(prev => {
      const next = { ...prev, [key]: value };
      // Debounced save
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(async () => {
        if (!user?.id) return;
        await supabase
          .from('client_card_settings')
          .upsert({
            user_id: user.id,
            card_key: cardKey,
            settings: next as any,
          }, { onConflict: 'user_id,card_key' });
      }, 600);
      return next;
    });
  }, [user?.id, cardKey]);

  return { settings, updateSetting, loading };
}
