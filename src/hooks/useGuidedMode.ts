import { useState, useCallback, useMemo, useEffect } from 'react';

/**
 * Guided Mode State Machine
 * 
 * Phases:
 *   welcome    → User just landed, only identity card visible, welcome nudge pill shows
 *   configure  → Settings opened, user is customizing agent (name, avatar, voice, colors)
 *   explore    → Config done, sections progressively reveal with nudge pills
 *   unlocked   → Everything visible, no more nudges — same as normal dashboard
 */

export type GuidedPhase = 'welcome' | 'configure' | 'explore' | 'unlocked';

export interface GuidedStep {
  id: string;
  label: string;
  nudgeText: string;
  /** The dashboard section or action this step targets */
  target: 'settings' | 'soul' | 'memory' | 'tasks' | 'intelligence' | 'phone' | 'chat' | 'profile' | 'dashboard' | 'dashboard-reorder';
  completed: boolean;
}

const EXPLORE_STEPS: Omit<GuidedStep, 'completed'>[] = [
  { id: 'chat', label: 'Say hi to your agent', nudgeText: '👋 Try saying hello — tap the voice or text button', target: 'chat' },
  { id: 'soul', label: 'Meet your agent\'s soul', nudgeText: '❤️ Tap MySoul above to see what makes your agent unique', target: 'soul' },
  { id: 'intelligence', label: 'Knowledge growth', nudgeText: '🧠 Tap MyIntelligence above to watch your agent learn', target: 'intelligence' },
  { id: 'memory', label: 'Your conversations', nudgeText: '💬 Open Conversations to see your chat history', target: 'memory' },
  { id: 'tasks', label: 'Check your tasks', nudgeText: '📋 Open Tasks to see what your agent is working on', target: 'tasks' },
  { id: 'phone', label: 'Connect your phone', nudgeText: '📞 Set up call forwarding to go live', target: 'phone' },
  { id: 'dashboard', label: 'Your dashboard controls', nudgeText: '🎛️ Tap the dashboard button to see your card controls', target: 'dashboard' },
  { id: 'dashboard-reorder', label: 'Prioritize your cards', nudgeText: '⬆️ Try moving a card up or hiding one — make the dashboard yours', target: 'dashboard-reorder' },
  { id: 'profile', label: 'Discover your profile', nudgeText: '👤 Tap your avatar to see what we already know about you', target: 'profile' },
];

const STORAGE_KEY = 'guided-tour-state';

interface PersistedState {
  phase: GuidedPhase;
  completedSteps: string[];
}

function loadPersistedState(): PersistedState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.phase === 'string' && Array.isArray(parsed.completedSteps)) {
      return parsed as PersistedState;
    }
  } catch { /* ignore */ }
  return null;
}

function persistState(phase: GuidedPhase, completedSteps: Set<string>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      phase,
      completedSteps: Array.from(completedSteps),
    }));
  } catch { /* ignore */ }
}

export interface GuidedModeState {
  phase: GuidedPhase;
  isGuided: boolean;
  /** Current active nudge for the welcome/explore phases */
  currentNudge: GuidedStep | null;
  /** All explore steps with completion status */
  exploreSteps: GuidedStep[];
  /** Which sections should be visible in the current phase */
  visibleSections: Set<string>;
  /** Advance from welcome → configure */
  startConfigure: () => void;
  /** Advance from configure → explore */
  finishConfigure: () => void;
  /** Mark an explore step as completed */
  completeStep: (stepId: string) => void;
  /** Jump straight to unlocked (skip button) */
  skipToUnlocked: () => void;
  /** Restart the tour from the beginning */
  restartTour: () => void;
  /** Progress percentage (0-100) */
  progress: number;
}

export function useGuidedMode(enabled: boolean = true, externalPhase?: GuidedPhase, externalExploreUpTo?: string): GuidedModeState {
  // Load persisted state on mount
  const persisted = useMemo(() => enabled ? loadPersistedState() : null, [enabled]);
  
  const [phase, setPhase] = useState<GuidedPhase>(
    enabled ? (persisted?.phase ?? 'welcome') : 'unlocked'
  );
  const [completedSteps, setCompletedSteps] = useState<Set<string>>(
    enabled && persisted?.completedSteps ? new Set(persisted.completedSteps) : new Set()
  );

  // Persist state changes
  useEffect(() => {
    if (enabled && externalPhase === undefined) {
      persistState(phase, completedSteps);
    }
  }, [phase, completedSteps, enabled, externalPhase]);

  // Sync with external phase override (dev toolbar)
  useEffect(() => {
    if (externalPhase !== undefined) {
      setPhase(externalPhase);
      if (externalPhase === 'welcome' || externalPhase === 'configure') {
        setCompletedSteps(new Set());
      } else if (externalPhase === 'unlocked') {
        setCompletedSteps(new Set(EXPLORE_STEPS.map(s => s.id)));
      } else if (externalPhase === 'explore' && externalExploreUpTo) {
        const completed = new Set<string>();
        for (const step of EXPLORE_STEPS) {
          if (step.id === externalExploreUpTo) break;
          completed.add(step.id);
        }
        setCompletedSteps(completed);
      }
    }
  }, [externalPhase, externalExploreUpTo]);

  const exploreSteps: GuidedStep[] = useMemo(
    () => EXPLORE_STEPS.map(s => ({ ...s, completed: completedSteps.has(s.id) })),
    [completedSteps]
  );

  const currentNudge = useMemo(() => {
    if (phase === 'welcome') {
      return {
        id: 'welcome',
        label: 'Get started',
        nudgeText: 'Step 1: Customize your agent by clicking the Settings button above ⚙️',
        target: 'settings' as const,
        completed: false,
      };
    }
    if (phase === 'explore') {
      return exploreSteps.find(s => !s.completed) || null;
    }
    return null;
  }, [phase, exploreSteps]);

  const visibleSections = useMemo(() => {
    if (phase === 'unlocked') {
      return new Set(['soul', 'memory', 'tasks', 'intelligence', 'phone', 'chat', 'settings', 'profile', 'dashboard', 'dashboard-reorder']);
    }
    if (phase === 'welcome') {
      return new Set(['settings']);
    }
    if (phase === 'configure') {
      return new Set(['settings']);
    }
    const visible = new Set<string>(['settings']);
    for (const step of exploreSteps) {
      visible.add(step.target);
      if (!step.completed) break;
    }
    return visible;
  }, [phase, exploreSteps]);

  const startConfigure = useCallback(() => setPhase('configure'), []);
  
  const finishConfigure = useCallback(() => setPhase('explore'), []);

  const completeStep = useCallback((stepId: string) => {
    setCompletedSteps(prev => {
      const next = new Set(prev);
      next.add(stepId);
      if (next.size >= EXPLORE_STEPS.length) {
        setTimeout(() => setPhase('unlocked'), 600);
      }
      return next;
    });
  }, []);

  const skipToUnlocked = useCallback(() => {
    setCompletedSteps(new Set(EXPLORE_STEPS.map(s => s.id)));
    setPhase('unlocked');
  }, []);

  const restartTour = useCallback(() => {
    setCompletedSteps(new Set());
    setPhase('welcome');
  }, []);

  const progress = useMemo(() => {
    if (phase === 'unlocked') return 100;
    if (phase === 'welcome') return 0;
    if (phase === 'configure') return 10;
    return Math.round(10 + (completedSteps.size / EXPLORE_STEPS.length) * 90);
  }, [phase, completedSteps]);

  return {
    phase,
    isGuided: phase !== 'unlocked',
    currentNudge,
    exploreSteps,
    visibleSections,
    startConfigure,
    finishConfigure,
    completeStep,
    skipToUnlocked,
    restartTour,
    progress,
  };
}
