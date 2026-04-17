import { useState, useCallback, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AnimatePresence, motion } from 'framer-motion';
import { AgentIdentityCard, type DashboardSection, SECTION_COLORS } from '@/components/client-dashboard/AgentIdentityCard';
import { useGuidedMode, type GuidedPhase } from '@/hooks/useGuidedMode';

import { AgentHubCard } from '@/components/client-dashboard/AgentHubCard';
import { AgentSettingsCard } from '@/components/client-dashboard/AgentSettingsCard';
import { V6MemoryCard } from '@/components/dashboard-v6/MemoryCard';
import { TasksCard } from '@/components/dashboard-v6/TasksCard';
import { PhoneHubCard } from '@/components/client-dashboard/PhoneHubCard';
import { QuickChatCard } from '@/components/client-dashboard/QuickChatCard';
import { IntelligenceCard } from '@/components/client-dashboard/IntelligenceCard';
import { GrandIntelligenceCard } from '@/components/second-brain/GrandIntelligenceCard';
import { FilesCard } from '@/components/client-dashboard/FilesCard';
import { CalendarCard } from '@/components/client-dashboard/CalendarCard';
import { ContactsCard } from '@/components/client-dashboard/ContactsCard';
import { EmailCard } from '@/components/client-dashboard/EmailCard';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import ColorSpectrumSlider from '@/components/admin/ColorSpectrumSlider';
import { AvatarLibrary } from '@/components/admin/AvatarLibrary';
import { AvatarGenerator } from '@/components/admin/AvatarGenerator';
import VoiceLibrary from '@/components/admin/VoiceLibrary';
import { useClientDashboard, type DashboardSummary } from '@/hooks/useClientDashboard';
import { TestCallCTA } from '@/components/onboarding/TestCallCTA';
import { VerifyForwardingCTA } from '@/components/onboarding/VerifyForwardingCTA';
import { usePhoneConfig } from '@/hooks/usePhoneConfig';
import { useUtilityCardData } from '@/hooks/useUtilityCardData';

export type OnboardingPhase = 'sign-in' | 'setup' | 'celebration' | 'phone' | 'test-call' | 'verify-line' | 'dashboard';

interface DemoActiveDashboardProps {
  agentName: string;
  avatarUrl: string;
  primaryColor: string;
  onColorChange?: (color: string) => void;
  onAvatarChange?: (url: string) => void;
  onNameChange?: (name: string) => void;
  onRoleChange?: (role: string) => void;
  onTraitsChange?: (traits: string[]) => void;
  onVoiceChange?: (voice: string) => void;
  saveStatus?: 'idle' | 'saving' | 'saved' | 'error';
  onConfetti?: (color?: string) => void;
  onboardingPhase?: OnboardingPhase;
  initialExpandedSection?: DashboardSection;
  externalExpandSection?: DashboardSection | null;
  guidedMode?: boolean;
  devGuidedPhase?: import('@/hooks/useGuidedMode').GuidedPhase;
  devExploreUpTo?: string;
  onProfileReveal?: () => void;
  onGuidedPhaseChange?: (phase: string, exploreStep?: string) => void;
  assignedPhoneNumber?: string;
  /** Externally trigger a guided step completion (e.g., 'profile' from HeaderUserProfile) */
  externalCompleteStep?: string | null;
}

const now = new Date().toISOString();
const daysAgo = (d: number) => new Date(Date.now() - d * 86400000).toISOString();

function getDemoSummary(agentName: string): DashboardSummary {
  return {
    agent_id: 'demo',
    user_id: 'demo',
    agent_name: agentName,
    agent_role: '',
    agent_emoji: '✨',
    relationship_started: daysAgo(14),
    last_interaction: daysAgo(0),
    relationship_days: 14,
    total_conversations: 23,
    total_tasks_completed: 18,
    promises_made: 12,
    promises_kept: 11,
    trust_score_percent: 92,
    tasks_active: 4,
    tasks_planned: 2,
    tasks_completed_total: 18,
    conversations_this_week: 7,
    tasks_completed_this_week: 5,
    total_memories: 34,
    goals_tracked: 4,
    preferences_learned: 8,
    commitments_overdue: 0,
    commitments_active: 3,
  };
}

const sectionAnimation = {
  initial: { opacity: 0, height: 0 },
  animate: { opacity: 1, height: 'auto' as const },
  exit: { opacity: 0, height: 0 },
  transition: { duration: 0.3, ease: [0.4, 0, 0.2, 1] as const },
};

export function DemoActiveDashboard({ agentName, avatarUrl, primaryColor, onColorChange, onAvatarChange, onNameChange, onRoleChange, onTraitsChange, onVoiceChange, saveStatus = 'idle', onConfetti, onboardingPhase, initialExpandedSection, externalExpandSection, guidedMode = false, devGuidedPhase, devExploreUpTo, onProfileReveal, onGuidedPhaseChange, assignedPhoneNumber, externalCompleteStep }: DemoActiveDashboardProps) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { summary: liveSummary, isLoading: isDashboardLoading, conversations: liveConversations, tasks: liveTasks } = useClientDashboard();
  const { config: phoneConfig, updateConfig: updatePhoneConfig, loading: phoneConfigLoading, saveError: phoneConfigError, agentId: phoneAgentId } = usePhoneConfig();
  const { counts: utilityCardCounts } = useUtilityCardData();

  // Fetch real call count for the Call Hub pill
  const { data: callCount = 0 } = useQuery({
    queryKey: ['call-count', phoneAgentId],
    queryFn: async () => {
      const { count, error } = await (await import('@/integrations/supabase/client')).supabase
        .from('calls')
        .select('id', { count: 'exact', head: true })
        .eq('agent_id', phoneAgentId!);
      if (error) return 0;
      return count || 0;
    },
    enabled: !!phoneAgentId,
    refetchInterval: 30000,
  });
  
  // Use live data if available, otherwise fall back to demo data only when in strict guided mode
  const isUsingLiveData = !!liveSummary;
  const summary = isUsingLiveData ? liveSummary : getDemoSummary(agentName);
  const guided = useGuidedMode(guidedMode, devGuidedPhase, devExploreUpTo);

  // Report guided phase changes to parent
  useEffect(() => {
    if (guidedMode && onGuidedPhaseChange) {
      const currentNudge = guided.currentNudge;
      onGuidedPhaseChange(guided.phase, currentNudge?.id);
    }
  }, [guided.phase, guided.currentNudge?.id, guidedMode, onGuidedPhaseChange]);

  // External step completion (e.g., profile step triggered from HeaderUserProfile)
  useEffect(() => {
    if (externalCompleteStep && guided.isGuided && guided.phase === 'explore') {
      guided.completeStep(externalCompleteStep);
    }
  }, [externalCompleteStep]);
  const [expandedSections, setExpandedSections] = useState<Set<DashboardSection>>(() =>
    initialExpandedSection ? new Set([initialExpandedSection]) : new Set()
  );
  const [showPhoneHub, setShowPhoneHub] = useState(onboardingPhase === 'phone');
  const [showSettings, setShowSettings] = useState(false);
  const [chatMode, setChatMode] = useState<'voice' | 'text' | null>(null);

  // Guided setup state
  const [setupStep, setSetupStep] = useState<number | null>(onboardingPhase === 'setup' || !onboardingPhase ? 0 : null);
  const isInSetup = setupStep !== null;
  
  // Celebration state
  const [showCelebration, setShowCelebration] = useState(onboardingPhase === 'celebration');
  const [celebrationPhase, setCelebrationPhase] = useState<'pulse' | 'speak' | 'complete'>('pulse');

  useEffect(() => {
    if (!onboardingPhase) return;
    setShowPhoneHub(onboardingPhase === 'phone');
    setSetupStep(onboardingPhase === 'setup' ? 0 : null);
    setShowCelebration(onboardingPhase === 'celebration');
    setCelebrationPhase('pulse');
    setExpandedSections(new Set());
    if (onboardingPhase === 'celebration') {
      onConfetti?.(primaryColor);
      setTimeout(() => setCelebrationPhase('speak'), 2000);
      setTimeout(() => setCelebrationPhase('complete'), 5000);
    }
  }, [onboardingPhase]);

  // Local configurator state — synced from props
  const [localColor, setLocalColor] = useState(primaryColor);
  const [localAvatar, setLocalAvatar] = useState(avatarUrl);
  const [localTraits, setLocalTraits] = useState<string[]>([]); 
  const [localVoice, setLocalVoice] = useState<string | null>('');
  const [localName, setLocalName] = useState(agentName);
  const [localRole, setLocalRole] = useState('');

  // Sync local state when props change (e.g. after DB load)
  useEffect(() => { setLocalColor(primaryColor); }, [primaryColor]);
  useEffect(() => { setLocalAvatar(avatarUrl); }, [avatarUrl]);
  useEffect(() => { setLocalName(agentName); }, [agentName]);
  // Sync role from DB — client_agents.agent_role via liveSummary
  useEffect(() => {
    if (liveSummary?.agent_role && !localRole) {
      setLocalRole(liveSummary.agent_role);
    }
  }, [liveSummary?.agent_role]);

  const activeColor = localColor || primaryColor;
  const activeAvatar = localAvatar || avatarUrl;

  const toggleSection = useCallback((section: DashboardSection) => {
    if (guided.isGuided && guided.phase === 'explore') {
      guided.completeStep(section);
    }
    setExpandedSections(prev => {
      if (guided.isGuided) {
        if (prev.has(section)) return new Set();
        setShowPhoneHub(false);
        setShowSettings(false);
        setChatMode(null);
        return new Set([section]);
      }
      const next = new Set(prev);
      if (next.has(section)) next.delete(section);
      else next.add(section);
      return next;
    });
    if (guided.isGuided && !['phone'].includes(section)) {
      setShowPhoneHub(false);
    }
  }, [guided]);

  // Handle external section expansion from header pills
  useEffect(() => {
    if (externalExpandSection) {
      if (guided.isGuided) {
        setExpandedSections(new Set([externalExpandSection]));
        setShowPhoneHub(false);
        setShowSettings(false);
        setChatMode(null);
      } else {
        setExpandedSections(prev => {
          const next = new Set(prev);
          next.add(externalExpandSection);
          return next;
        });
      }
    }
  }, [externalExpandSection, guided.isGuided]);

  const handleSave = () => {
    onColorChange?.(localColor);
    onAvatarChange?.(localAvatar);
  };

  const handleStepComplete = (completedStep: number) => {
    if (completedStep === 2) onConfetti?.(activeColor);
    if (completedStep < 4) {
      setSetupStep(completedStep + 1);
    } else {
      setSetupStep(null);
      setShowCelebration(true);
      setCelebrationPhase('pulse');
      onConfetti?.(activeColor);
      handleSave();
      setTimeout(() => setCelebrationPhase('speak'), 2000);
      setTimeout(() => {
        setCelebrationPhase('complete');
        setShowPhoneHub(true);
      }, 5000);
    }
  };

  // Configurator change handlers that persist via parent
  const handleLocalName = (name: string) => { setLocalName(name); onNameChange?.(name); };
  const handleLocalRole = (role: string) => { setLocalRole(role); onRoleChange?.(role); };
  const handleLocalColor = (color: string) => { setLocalColor(color); onColorChange?.(color); };
  const handleLocalAvatar = (url: string) => { setLocalAvatar(url); onAvatarChange?.(url); };
  const handleLocalTraits = (traits: string[]) => { setLocalTraits(traits); onTraitsChange?.(traits); };
  const handleLocalVoice = (voice: string) => { setLocalVoice(voice); onVoiceChange?.(voice); };

  const renderConfigurator = (subTab: string) => {
    switch (subTab) {
      case 'basics':
        return (
          <div className="py-2 space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="active-agent-name" className="text-sm">Agent Name</Label>
              <Input id="active-agent-name" value={localName} onChange={(e) => handleLocalName(e.target.value)} placeholder="e.g. Sophia, Alex, Luna..." className="text-base" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="active-agent-role" className="text-sm">Role / Position</Label>
              <Input id="active-agent-role" value={localRole} onChange={(e) => handleLocalRole(e.target.value)} placeholder="e.g. AI Business Assistant, Front Desk Agent..." className="text-base" />
              <p className="text-[10px] text-muted-foreground">This appears under your agent's name throughout the dashboard.</p>
            </div>
          </div>
        );
      case 'colors':
        return <div className="py-2"><ColorSpectrumSlider value={localColor} onChange={(color) => handleLocalColor(color)} /></div>;
      case 'avatar':
        return (
          <div className="py-2 space-y-4">
            <AvatarLibrary selectedAvatar={localAvatar} onSelectAvatar={(url) => handleLocalAvatar(url)} onDirectUpload={(file) => { const url = URL.createObjectURL(file); handleLocalAvatar(url); }} />
            <AvatarGenerator onAvatarGenerated={(url) => handleLocalAvatar(url)} />
          </div>
        );
      case 'voice':
        return <div className="py-2 max-h-[400px] overflow-y-auto"><VoiceLibrary selectedVoiceId={localVoice} onSelectVoice={handleLocalVoice} /></div>;
      default:
        return null;
    }
  };

  // Guided mode: handle settings click to advance phases
  const handleSettingsClick = useCallback(() => {
    if (guided.isGuided && guided.phase === 'welcome') {
      guided.startConfigure();
    }
    setShowSettings(v => !v);
  }, [guided]);

  // Guided mode: when settings closes during configure phase, advance to explore
  const handleSettingsClose = useCallback(() => {
    if (guided.isGuided && guided.phase === 'configure') {
      guided.finishConfigure();
    }
    setShowSettings(false);
  }, [guided]);

  // Guided mode: handle phone hub click
  const handlePhoneHubClick = useCallback(() => {
    if (guided.isGuided && guided.phase === 'explore') {
      guided.completeStep('phone');
    }
    // In guided mode, collapse all other sections when opening phone hub
    if (guided.isGuided) {
      setExpandedSections(new Set());
      setShowSettings(false);
      setChatMode(null);
    }
    setShowPhoneHub(v => !v);
  }, [guided]);

  // Determine section visibility based on guided mode
  const isSectionVisible = useCallback((section: string) => {
    if (!guided.isGuided) return true;
    return guided.visibleSections.has(section);
  }, [guided]);

  // Compute which sections should be dimmed in the identity card during explore
  const dimmedSections = useMemo(() => {
    if (!guided.isGuided || guided.phase !== 'explore') return new Set<string>();
    const dimmed = new Set<string>();
    if (!guided.visibleSections.has('intelligence')) dimmed.add('intelligence');
    if (!guided.visibleSections.has('soul')) dimmed.add('soul');
    return dimmed;
  }, [guided]);

  // Compute which grid cards to show during guided explore (null = show all)
  const guidedGridCards = useMemo(() => {
    if (!guided.isGuided || guided.phase === 'unlocked') return null;
    if (guided.phase === 'welcome' || guided.phase === 'configure') return new Set<string>(); // hide grid
    // Dashboard step: show ALL cards so user can see the full reorder experience
    if (guided.visibleSections.has('dashboard') || guided.visibleSections.has('dashboard-reorder')) return null;
    // Explore: map visible section targets to grid card keys
    const cards = new Set<string>();
    if (guided.visibleSections.has('intelligence')) cards.add('intelligence');
    if (guided.visibleSections.has('soul')) cards.add('soul');
    if (guided.visibleSections.has('memory')) cards.add('memory');
    if (guided.visibleSections.has('tasks')) cards.add('tasks');
    if (guided.visibleSections.has('phone')) cards.add('callAnswering');
    return cards;
  }, [guided]);

  // Dim voice/text buttons until 'chat' step is reachable
  const dimVoiceText = guided.isGuided && !guided.visibleSections.has('chat');

  // Compute the active guided target — only this element is fully interactive
  const activeGuidedTarget = useMemo(() => {
    if (!guided.isGuided || guided.phase !== 'explore') return null;
    return guided.currentNudge?.target || null;
  }, [guided]);

  return (
    <div className="space-y-0">


      {/* Panel pulse effect during celebration */}
      {showCelebration && (
        <style>{`
          @keyframes panelPulse {
            0%, 100% { box-shadow: 0 0 0 0 rgba(${parseInt(activeColor.slice(1,3), 16)}, ${parseInt(activeColor.slice(3,5), 16)}, ${parseInt(activeColor.slice(5,7), 16)}, 0.4); }
            50% { box-shadow: 0 0 0 20px rgba(${parseInt(activeColor.slice(1,3), 16)}, ${parseInt(activeColor.slice(3,5), 16)}, ${parseInt(activeColor.slice(5,7), 16)}, 0); }
          }
          .panel-pulse { animation: panelPulse 2s ease-out; }
        `}</style>
      )}
      
      <div className={showCelebration && celebrationPhase !== 'complete' ? 'panel-pulse' : ''}>
        <AgentIdentityCard
          summary={summary}
          avatarUrl={activeAvatar}
          agentColor={activeColor}
          expandedSections={expandedSections}
          onToggleSection={toggleSection}
          onDashboardClick={() => { if (guided.isGuided && guided.phase === 'explore') guided.completeStep('dashboard'); }}
          onReorderAction={() => { if (guided.isGuided && guided.phase === 'explore') guided.completeStep('dashboard-reorder'); }}
          onPhoneHubClick={handlePhoneHubClick}
          onSettingsClick={handleSettingsClick}
          onCallClick={() => {
            if (guided.isGuided && guided.phase === 'explore') {
              guided.completeStep('chat');
              // During guided tour: navigate to onboarding intro call
              if (phoneAgentId) {
                navigate(`/chat/${phoneAgentId}?onboarding=true`);
                return;
              }
            }
            if (phoneAgentId) {
              navigate(`/chat/${phoneAgentId}?autoConnect=true`);
              return;
            }
            setChatMode(prev => prev === 'voice' ? null : 'voice');
          }}
          onTextClick={() => {
            if (guided.isGuided && guided.phase === 'explore') {
              guided.completeStep('chat');
              // During guided tour: navigate to onboarding intro chat
              if (phoneAgentId) {
                navigate(`/chat/${phoneAgentId}?onboarding=true`);
                return;
              }
            }
            setChatMode(prev => prev === 'text' ? null : 'text');
          }}
          disableNonSettings={isInSetup}
          personalityTraits={localTraits}
          welcomeMode={guided.isGuided && (guided.phase === 'welcome' || guided.phase === 'configure')}
          dimmedSections={dimmedSections}
          guidedGridCards={guidedGridCards}
          dimVoiceText={dimVoiceText}
          activeGuidedTarget={activeGuidedTarget}
          utilityCardCounts={utilityCardCounts}
          callCount={callCount}
        />

        {/* Guided skip button — small and unobtrusive */}
        {guided.isGuided && guided.currentNudge && (
          <div className="flex justify-end px-2 mt-1">
            <button
              onClick={guided.skipToUnlocked}
              className="text-[10px] text-muted-foreground hover:text-foreground transition-colors px-2 py-0.5"
            >
              Skip tour
            </button>
          </div>
        )}

        {/* Expanded cards — visibility gated in guided mode */}
        <AnimatePresence mode="sync">
          {expandedSections.has('soul') && isSectionVisible('soul') && (
            <motion.div key="soul" {...sectionAnimation}>
              <div className="mt-2">
                <AgentHubCard
                  agentColor={SECTION_COLORS.soul}
                  agentName={localName}
                  personalityTraits={localTraits}
                  onClose={() => toggleSection('soul')}
                />
              </div>
            </motion.div>
          )}
          {expandedSections.has('memory') && isSectionVisible('memory') && (
            <motion.div key="memory" {...sectionAnimation}>
              <div className="mt-2">
                <V6MemoryCard
                  agentColor={SECTION_COLORS.memory}
                  onClose={() => toggleSection('memory')}
                  conversations={liveConversations.map(c => ({
                    id: c.id,
                    channel: c.topics_discussed?.[0] === 'phone' ? 'Phone' : 'Chat',
                    date: c.conversation_date || c.started_at,
                    summary: c.summary || 'No summary available',
                    messageCount: c.message_count || 0,
                    keyDecisions: c.key_decisions || undefined,
                    tasksGenerated: c.action_items?.map((a, i) => ({ id: `a${i}`, title: a, status: 'queue' })),
                  }))}
                  totalConversations={liveConversations.length}
                />
              </div>
            </motion.div>
          )}
          {expandedSections.has('tasks') && isSectionVisible('tasks') && (
            <motion.div key="tasks" {...sectionAnimation}>
              <div className="mt-2">
                <TasksCard
                  agentColor={SECTION_COLORS.tasks}
                  onClose={() => toggleSection('tasks')}
                  tasks={liveTasks.map(t => ({
                    id: t.id,
                    title: t.title,
                    description: t.description || undefined,
                    status: (t.status === 'completed' ? 'done' : t.status === 'active' ? 'in_progress' : t.status === 'planned' ? 'queue' : t.status) as 'queue' | 'in_progress' | 'waiting_on' | 'done',
                    taskType: 'standard' as const,
                    owner: 'agent' as const,
                    source: 'conversation' as const,
                    priority: t.priority || 3,
                    category: t.category || undefined,
                    outcome: t.outcome || undefined,
                    completedAt: t.completed_at || undefined,
                  }))}
                />
              </div>
            </motion.div>
          )}
          {expandedSections.has('secondBrain') && (
            <motion.div key="secondBrain" {...sectionAnimation}>
              <div className="mt-2">
                <GrandIntelligenceCard
                  agentColor={SECTION_COLORS.secondBrain}
                  agentId={phoneAgentId ?? undefined}
                  onClose={() => toggleSection('secondBrain')}
                />
              </div>
            </motion.div>
          )}
          {expandedSections.has('intelligence') && isSectionVisible('intelligence') && (
            <motion.div key="intelligence" {...sectionAnimation}>
              <div className="mt-2">
                <IntelligenceCard
                  agentColor={SECTION_COLORS.intelligence}
                  agentName={localName}
                  onClose={() => toggleSection('intelligence')}
                />
              </div>
            </motion.div>
          )}
          {expandedSections.has('files') && (
            <motion.div key="files" {...sectionAnimation}>
              <div className="mt-2">
                <FilesCard
                  agentColor={SECTION_COLORS.files}
                  onClose={() => toggleSection('files')}
                />
              </div>
            </motion.div>
          )}
          {expandedSections.has('calendar') && (
            <motion.div key="calendar" {...sectionAnimation}>
              <div className="mt-2">
                <CalendarCard
                  agentColor={SECTION_COLORS.calendar}
                  onClose={() => toggleSection('calendar')}
                />
              </div>
            </motion.div>
          )}
          {expandedSections.has('contacts') && (
            <motion.div key="contacts" {...sectionAnimation}>
              <div className="mt-2">
                <ContactsCard
                  agentColor={SECTION_COLORS.contacts}
                  onClose={() => toggleSection('contacts')}
                />
              </div>
            </motion.div>
          )}
          {expandedSections.has('email') && (
            <motion.div key="email" {...sectionAnimation}>
              <div className="mt-2">
                <EmailCard
                  agentColor={SECTION_COLORS.email}
                  onClose={() => toggleSection('email')}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Settings panel */}
        <AnimatePresence>
          {showSettings && !isInSetup && (
            <motion.div key="settings" {...sectionAnimation}>
              <div className="mt-2">
                <AgentSettingsCard
                  agentColor={activeColor}
                  renderConfigurator={renderConfigurator}
                  onClose={handleSettingsClose}
                  guidedMode={guided.isGuided && (guided.phase === 'welcome' || guided.phase === 'configure')}
                  saveStatus={saveStatus}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Quick Chat panel (Voice / Text) */}
        <AnimatePresence>
          {chatMode && !isInSetup && (
            <QuickChatCard
              key={chatMode}
              mode={chatMode}
              agentName={localName}
              agentColor={activeColor}
              avatarUrl={activeAvatar}
              onClose={() => setChatMode(null)}
            />
          )}
        </AnimatePresence>

        {/* Phone Hub panel */}
        <AnimatePresence>
      {showPhoneHub && !isInSetup && (
            <PhoneHubCard
              agentColor={activeColor}
              agentName={localName}
              agentAvatarUrl={activeAvatar}
              defaultTab={guided.isGuided && guided.phase === 'explore' ? 'settings' : 'calls'}
              onClose={() => setShowPhoneHub(false)}
              assignedPhoneNumber={assignedPhoneNumber}
              phoneConfig={phoneConfigLoading ? undefined : phoneConfig}
              onPhoneConfigChange={updatePhoneConfig}
              saveError={phoneConfigError}
              agentId={phoneAgentId}
              userId={user?.id}
            />
          )}
        </AnimatePresence>
      </div>

      {/* Test Call CTA */}
      {onboardingPhase === 'test-call' && !isInSetup && !showCelebration && (
        <TestCallCTA agentName={localName} agentColor={activeColor} onCallClick={() => console.log('Test call initiated')} onCallComplete={() => console.log('Test call complete')} />
      )}

      {/* Verify Forwarding CTA */}
      {onboardingPhase === 'verify-line' && !isInSetup && !showCelebration && (
        <VerifyForwardingCTA agentName={localName} agentColor={activeColor} onComplete={() => console.log('Forwarding verified')} onSkip={() => console.log('Skipped forwarding verification')} />
      )}

      {/* Celebration card */}
      <AnimatePresence>
        {showCelebration && celebrationPhase === 'speak' && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.5 }} className="rounded-lg border border-border overflow-hidden" style={{ backgroundColor: `${activeColor}15` }}>
            <div className="p-4 flex gap-4 items-start">
              <Avatar className="w-14 h-14 flex-shrink-0">
                <AvatarImage src={activeAvatar} alt={localName} />
                <AvatarFallback>{localName[0]}</AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="font-semibold text-sm" style={{ color: activeColor }}>{localName} is ready!</div>
                <p className="text-sm text-muted-foreground mt-1">I'm all set to start answering calls for you. Let's connect your phone number so I can get to work.</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
