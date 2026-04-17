import { useState, useCallback, useEffect, useRef } from 'react';
import { DemoActiveDashboard } from '@/components/client-panel/DemoActiveDashboard';
import { HeaderUserProfile } from '@/components/client-panel/HeaderUserProfile';
import type { DashboardSection } from '@/components/client-dashboard/AgentIdentityCard';
import { useAssignedPhoneNumber } from '@/hooks/useAssignedPhoneNumber';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { generateAndQueueVCard } from '@/utils/vcardGenerator';

const GUIDED_STORAGE_KEY = 'guided-tour-state';
const ENRICHMENT_KEY = 'firecrawl-enrichment-done';

// Blank defaults for fresh users (no pre-selected avatar or name)
const BLANK_AGENT_CONFIG = {
  primaryColor: '#2563EB',
  avatarUrl: '',
  agentName: '',
  agentRole: '',
  personalityTraits: [] as string[],
  voiceName: '',
};

function isFirstVisitOrTourInProgress(): boolean {
  try {
    const raw = localStorage.getItem(GUIDED_STORAGE_KEY);
    if (!raw) return true;
    const parsed = JSON.parse(raw);
    return parsed?.phase !== 'unlocked';
  } catch {
    return true;
  }
}

export default function ClientPanel() {
  const { user } = useAuth();
  const [agentConfig, setAgentConfig] = useState(BLANK_AGENT_CONFIG);
  const [configLoaded, setConfigLoaded] = useState(false);
  const [clientAgentId, setClientAgentId] = useState<string | null>(null);
  const clientAgentIdRef = useRef<string | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  const { data: assignedPhoneNumber } = useAssignedPhoneNumber();

  const [sectionToExpand, setSectionToExpand] = useState<DashboardSection | null>(null);
  const [profileRevealOpen, setProfileRevealOpen] = useState(false);
  const [activeGuidedPhase, setActiveGuidedPhase] = useState<string>('');
  const [externalCompleteStep, setExternalCompleteStep] = useState<string | null>(null);
  const [guidedModeEnabled, setGuidedModeEnabled] = useState(isFirstVisitOrTourInProgress);
  const [guidedModeLoading, setGuidedModeLoading] = useState(true);
  const [enrichmentComplete, setEnrichmentComplete] = useState(false);

  // ── Load agent config from DB on mount (with retry for record creation by useClientDashboard) ──
  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;

    const loadConfig = async (attempt = 0): Promise<void> => {
      try {
        const { data: clientAgent, error: loadErr } = await supabase
          .from('client_agents')
          .select('id, agent_name, agent_role, client_preferences')
          .eq('user_id', user.id)
          .maybeSingle();

        if (cancelled) return;
        console.log('[ClientPanel] Load attempt', attempt, ':', { clientAgent, loadErr });

        if (clientAgent) {
          setClientAgentId(clientAgent.id);
          clientAgentIdRef.current = clientAgent.id;
          const prefs = (clientAgent.client_preferences || {}) as Record<string, any>;
          
          setAgentConfig({
            primaryColor: prefs.primaryColor || BLANK_AGENT_CONFIG.primaryColor,
            avatarUrl: prefs.avatarUrl || '',
            agentName: clientAgent.agent_name || '',
            agentRole: clientAgent.agent_role || '',
            personalityTraits: prefs.personalityTraits || [],
            voiceName: prefs.voiceName || '',
          });
          setConfigLoaded(true);
        } else if (attempt < 5) {
          // useClientDashboard hook creates the record; wait and retry
          console.log('[ClientPanel] No record yet, retrying in 1s...');
          await new Promise(r => setTimeout(r, 1000));
          if (!cancelled) return loadConfig(attempt + 1);
        } else {
          console.error('[ClientPanel] No client_agents record after 5 retries');
          setConfigLoaded(true);
        }
      } catch (err) {
        console.error('[ClientPanel] Error loading agent config:', err);
        if (!cancelled) setConfigLoaded(true);
      }
    };

    loadConfig();
    return () => { cancelled = true; };
  }, [user?.id]);

  // ── Save agent config to DB (called explicitly) ──
  const persistConfig = useCallback(async (config: typeof BLANK_AGENT_CONFIG) => {
    const id = clientAgentIdRef.current;
    if (!user?.id || !id) {
      console.warn('[ClientPanel] Cannot save: missing user or agentId', { userId: user?.id, agentId: id });
      setSaveStatus('error');
      toast.error('Unable to save — please refresh the page');
      return;
    }

    setSaveStatus('saving');
    try {
      // 1. Save to client_agents (UI preferences)
      const { error } = await supabase
        .from('client_agents')
        .update({
          agent_name: config.agentName || 'My Agent',
          agent_role: config.agentRole || null,
          client_preferences: {
            primaryColor: config.primaryColor,
            avatarUrl: config.avatarUrl,
            personalityTraits: config.personalityTraits,
            voiceName: config.voiceName,
          },
        })
        .eq('id', id);

      if (error) throw error;

      // 2. CRITICAL: Sync name and voice to the AGENTS table (used by call pipeline)
      const { data: profile } = await supabase
        .from('client_profiles')
        .select('agent_id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (profile?.agent_id) {
        const agentUpdate: Record<string, unknown> = {
          name: config.agentName || 'My Agent',
        };
        // Sync voice_name if set
        if (config.voiceName) {
          agentUpdate.voice_name = config.voiceName;
        }
        const { error: agentErr } = await supabase
          .from('agents')
          .update(agentUpdate)
          .eq('id', profile.agent_id);

        if (agentErr) {
          console.error('[ClientPanel] Agent sync error:', agentErr);
        } else {
          console.log('[ClientPanel] Agent name/voice synced to agents table');

          // Generate and queue vCard when agent has a name and avatar
          if (config.agentName) {
            // Get client profile info for vCard delivery
            const { data: cpData } = await supabase
              .from('client_profiles')
              .select('id, contact_phone')
              .eq('user_id', user.id)
              .maybeSingle();

            if (cpData?.id && cpData?.contact_phone) {
              generateAndQueueVCard(
                cpData.id,
                config.agentName,
                config.avatarUrl,
                cpData.contact_phone,
                config.agentRole,
                user.email,
                assignedPhoneNumber || undefined,
              ).then(result => {
                if (result.success) {
                  console.log('[ClientPanel] vCard queued for delivery');
                } else {
                  console.warn('[ClientPanel] vCard generation failed:', result.error);
                }
              });
            }
          }
        }
      }

      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 2500);
    } catch (err) {
      console.error('[ClientPanel] Error saving agent config:', err);
      setSaveStatus('error');
      toast.error('Failed to save changes');
      setTimeout(() => setSaveStatus('idle'), 3000);
    }
  }, [user?.id]);

  const handleConfigChange = useCallback((updates: Partial<typeof BLANK_AGENT_CONFIG>) => {
    setAgentConfig(prev => {
      const next = { ...prev, ...updates };
      
      // Debounce DB save
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => persistConfig(next), 800);
      
      return next;
    });
  }, [persistConfig]);

  // Check server-side onboarding_phase to determine if tour was already completed
  useEffect(() => {
    if (!user) { setGuidedModeLoading(false); return; }

    const checkServerPhase = async () => {
      try {
        const { data: profile } = await supabase
          .from('client_profiles')
          .select('onboarding_phase')
          .eq('user_id', user.id)
          .maybeSingle();

        if (profile?.onboarding_phase === 'unlocked') {
          console.log('[ClientPanel] Tour already completed (server), skipping guided mode');
          setGuidedModeEnabled(false);
          try {
            localStorage.setItem(GUIDED_STORAGE_KEY, JSON.stringify({ phase: 'unlocked', completedSteps: [] }));
          } catch {}
        }
      } catch (err) {
        console.error('[ClientPanel] Error checking onboarding phase:', err);
      } finally {
        setGuidedModeLoading(false);
      }
    };

    checkServerPhase();
  }, [user?.id]);

  // Auto-trigger profile enrichment from name + email after sign-in
  useEffect(() => {
    if (!user) return;
    const alreadyDone = localStorage.getItem(ENRICHMENT_KEY);
    if (alreadyDone) return;

    const tryEnrich = async () => {
      try {
        const { data: profile } = await supabase
          .from('client_profiles')
          .select('id, enrichment_status, avatar_url')
          .eq('user_id', user.id)
          .maybeSingle();

        const googleAvatar = user.user_metadata?.avatar_url || user.user_metadata?.picture;
        if (profile?.id && !profile.avatar_url && googleAvatar) {
          await supabase
            .from('client_profiles')
            .update({ avatar_url: googleAvatar })
            .eq('id', profile.id);
          console.log('[ClientPanel] Saved Google avatar to profile');
        }

        if (profile?.enrichment_status === 'completed') {
          localStorage.setItem(ENRICHMENT_KEY, 'true');
          return;
        }

        const name = user.user_metadata?.full_name || user.user_metadata?.name || '';
        const email = user.email || '';

        if (!name && !email) {
          localStorage.setItem(ENRICHMENT_KEY, 'true');
          return;
        }

        console.log('[ClientPanel] Triggering profile enrichment for', name, email);
        const { data, error } = await supabase.functions.invoke('enrich-profile', {
          body: { user_id: user.id, name, email },
        });

        if (!error && data?.success) {
          console.log('[ClientPanel] Enrichment complete:', data.social_profiles_found, 'social profiles,', data.extracted_fields, 'fields extracted');
          setEnrichmentComplete(true);
        } else {
          console.error('[ClientPanel] Enrichment error:', error || data?.error);
        }

        localStorage.setItem(ENRICHMENT_KEY, 'true');
      } catch (err) {
        console.error('[ClientPanel] Enrichment error:', err);
      }
    };

    tryEnrich();
  }, [user?.id]);

  const handleExpandSection = useCallback((section: DashboardSection) => {
    setSectionToExpand(section);
    setTimeout(() => setSectionToExpand(null), 100);
  }, []);

  const handleRestartTour = useCallback(() => {
    try { localStorage.removeItem(GUIDED_STORAGE_KEY); } catch {}
    setGuidedModeEnabled(true);
    if (user?.id) {
      supabase
        .from('client_profiles')
        .update({ onboarding_phase: 'welcome' })
        .eq('user_id', user.id)
        .then(() => console.log('[ClientPanel] Server tour state reset'));
    }
  }, [user?.id]);

  // Don't render until we've checked server-side tour status AND loaded config
  if (guidedModeLoading || !configLoaded) {
    return (
      <div className="min-h-screen bg-muted/30 flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground text-sm">Loading dashboard…</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30 max-w-[850px] mx-auto">
      <HeaderUserProfile
        onExpandSection={handleExpandSection}
        hideRotatingPills={guidedModeEnabled}
        externalOpenProfile={profileRevealOpen}
        guidedPhase={guidedModeEnabled ? activeGuidedPhase || 'welcome' : undefined}
        onRestartTour={handleRestartTour}
        enrichmentComplete={enrichmentComplete}
        onProfileOpen={() => {
          if (guidedModeEnabled && activeGuidedPhase === 'profile') {
            setExternalCompleteStep('profile');
            setTimeout(() => setExternalCompleteStep(null), 100);
          }
        }}
      />

      <main className="px-0 pt-px">
        <DemoActiveDashboard
          agentName={agentConfig.agentName}
          avatarUrl={agentConfig.avatarUrl}
          primaryColor={agentConfig.primaryColor}
          onColorChange={(color) => handleConfigChange({ primaryColor: color })}
          onAvatarChange={(url) => handleConfigChange({ avatarUrl: url })}
          onNameChange={(name) => handleConfigChange({ agentName: name })}
          onRoleChange={(role) => handleConfigChange({ agentRole: role })}
          onTraitsChange={(traits) => handleConfigChange({ personalityTraits: traits })}
          onVoiceChange={(voice) => handleConfigChange({ voiceName: voice })}
          saveStatus={saveStatus}
          onboardingPhase="dashboard"
          externalExpandSection={sectionToExpand}
          guidedMode={guidedModeEnabled}
          onProfileReveal={() => {
            setProfileRevealOpen(true);
            setTimeout(() => setProfileRevealOpen(false), 100);
          }}
          onGuidedPhaseChange={(phase, step) => {
            setActiveGuidedPhase(step === 'profile' ? 'profile' : phase === 'unlocked' ? 'unlocked' : phase);
            if (phase === 'unlocked') {
              setTimeout(() => setGuidedModeEnabled(false), 1500);
              if (user?.id) {
                supabase
                  .from('client_profiles')
                  .update({ onboarding_phase: 'unlocked' })
                  .eq('user_id', user.id)
                  .then(({ error }) => {
                    if (error) console.error('[ClientPanel] Failed to persist tour completion:', error);
                    else console.log('[ClientPanel] Tour completion persisted to server');
                  });
              }
            }
          }}
          assignedPhoneNumber={assignedPhoneNumber || undefined}
          externalCompleteStep={externalCompleteStep}
        />
      </main>
    </div>
  );
}
