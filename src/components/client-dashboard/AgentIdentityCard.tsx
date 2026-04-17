import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import type { UtilityCardCounts } from '@/hooks/useUtilityCardData';
import { Clock, CheckSquare, Brain, ChevronDown, ChevronRight, Phone, ChevronUp, MessageSquare, FileText, CalendarDays, Mail, Heart, Settings, Zap, Sparkles, TrendingUp, Mic, Users, LayoutGrid, Minimize2, ArrowUp, ArrowDown, GripVertical, X, Eye, EyeOff } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { UnifiedCard } from '@/components/ui/UnifiedCard';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';

import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';
import { useTheme } from 'next-themes';
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from '@/components/ui/tooltip';
import {
  CARDS_UNIFIED_ICONS,
  CARDS_UNIFIED_TYPOGRAPHY,
  CARDS_UNIFIED_BACKGROUNDS,
  CARDS_UNIFIED_SHADOWS,
  CARDS_UNIFIED_LAYOUT,
  getAvatarBorderStyle,
} from '@/config/cardsUnified';
import type { DashboardSummary } from '@/hooks/useClientDashboard';

export type DashboardSection = 'userProfile' | 'agentProfile' | 'memory' | 'tasks' | 'intelligence' | 'secondBrain' | 'soul' | 'files' | 'calendar' | 'email' | 'contacts';

/** Per-section accent colors */
export const SECTION_COLORS: Record<DashboardSection, string> = {
  userProfile: '#2563EB',
  agentProfile: '#9333EA',
  memory: '#16A34A',
  tasks: '#EA580C',
  intelligence: '#F59E0B',
  secondBrain: '#8B5CF6',
  soul: '#DC2626',
  files: '#0891B2',
  calendar: '#9333EA',
  email: '#2563EB',
  contacts: '#0891B2',
};

/* Unified pill class — 9px semibold everywhere */
const PILL_CLASS = 'inline-flex items-center flex-shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-semibold leading-none whitespace-nowrap';
const PILL_CLASS_GAP = 'inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] font-semibold leading-none whitespace-nowrap';

/* Unified section label class — 11px bold */
const SECTION_LABEL = 'text-[11px] font-bold text-foreground leading-tight';

/** Short nudge labels per guided target */
const GUIDED_BADGE_TEXT: Record<string, string> = {
  settings: 'Tap to customize',
  chat: 'Say hello',
  intelligence: 'Tap to explore',
  secondBrain: 'Tap to explore',
  soul: 'Tap to discover',
  memory: 'Tap to open',
  tasks: 'Tap to view',
  phone: 'Tap to set up',
  dashboard: 'Show & hide cards',
  'dashboard-reorder': 'Try reordering ↕',
  profile: 'Tap your avatar',
};

function GuidedInlineBadge({ color, text, icon: Icon, className = '' }: { color: string; text: string; icon?: typeof Brain; className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold text-white whitespace-nowrap z-50 pointer-events-none ${className}`}
      style={{ backgroundColor: color }}
    >
      <motion.div
        className="absolute inset-0 rounded-full"
        style={{ backgroundColor: color }}
        animate={{
          boxShadow: [
            `0 0 0 0px ${color}99`,
            `0 0 0 6px ${color}00`,
            `0 0 0 0px ${color}00`,
          ],
        }}
        transition={{ duration: 2, repeat: Infinity, ease: 'easeOut' }}
      />
      {Icon && <Icon className="w-3 h-3 relative" strokeWidth={2.5} />}
      <span className="relative">{text}</span>
    </motion.div>
  );
}


interface AgentIdentityCardProps {
  summary: DashboardSummary;
  avatarUrl?: string;
  agentColor?: string;
  onCallClick?: () => void;
  onTextClick?: () => void;
  expandedSections: Set<DashboardSection>;
  onToggleSection: (section: DashboardSection) => void;
  
  onDashboardClick?: () => void;
  onReorderAction?: () => void;
  onPhoneHubClick?: () => void;
  onSettingsClick?: () => void;
  disableNonSettings?: boolean;
  personalityTraits?: string[];
  /** Welcome mode: hide intelligence/soul, stop kinetic animations, pulse settings only */
  welcomeMode?: boolean;
  /** Sections to dim independently (used during explore phase) */
  dimmedSections?: Set<string>;
  /** When provided, only show these grid card keys (null = show all) */
  guidedGridCards?: Set<string> | null;
  /** Dim the voice/text action buttons */
  dimVoiceText?: boolean;
  /** The currently active guided step target — only this is fully interactive, rest greyed */
  activeGuidedTarget?: string | null;
  /** Live counts for the 6 utility cards */
  utilityCardCounts?: UtilityCardCounts | null;
  /** Real call count from the calls table */
  callCount?: number;
}

export function AgentIdentityCard({
  summary,
  avatarUrl,
  agentColor = 'hsl(var(--primary))',
  onCallClick,
  onTextClick,
  expandedSections,
  onToggleSection,
  
  onDashboardClick,
  onReorderAction,
  onPhoneHubClick,
  onSettingsClick,
  disableNonSettings = false,
  personalityTraits = ['Friendly', 'Professional', 'Warm'],
  welcomeMode = false,
  dimmedSections = new Set(),
  guidedGridCards = null,
  dimVoiceText = false,
  activeGuidedTarget = null,
  utilityCardCounts = null,
  callCount,
}: AgentIdentityCardProps) {

  // Hidden cards state + dropdown
  const CARD_LABELS: Record<string, string> = {
    intelligence: 'MyIntelligence', secondBrain: 'Intelligence', soul: 'MySoul',
    memory: 'Conversations', tasks: 'Tasks', callAnswering: 'Call Answering',
    files: 'Files', calendar: 'Calendar', email: 'Email',
    contacts: 'Contacts',
  };
  const DEFAULT_ORDER = ['secondBrain', 'soul', 'memory', 'tasks', 'callAnswering', 'files', 'calendar', 'email', 'contacts'];
  
  // Load persisted state from localStorage
  const [cardOrder, setCardOrder] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('dashboard-card-order');
      if (saved) {
        const parsed = JSON.parse(saved) as string[];
        // Ensure all keys exist — prepend new keys so they're visible immediately
        const missing = DEFAULT_ORDER.filter(k => !parsed.includes(k));
        return [...missing, ...parsed.filter(k => DEFAULT_ORDER.includes(k))];
      }
    } catch {}
    return DEFAULT_ORDER;
  });

  const [hiddenCards, setHiddenCards] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem('dashboard-hidden-cards');
      if (saved) return new Set(JSON.parse(saved) as string[]);
    } catch {}
    return new Set();
  });

  const [dashMenuOpen, setDashMenuOpen] = useState(false);

  // Auto-open dashboard menu only on dashboard-reorder step (step 8), not on initial dashboard step (step 7)
  useEffect(() => {
    if (activeGuidedTarget === 'dashboard-reorder') {
      setDashMenuOpen(true);
    }
  }, [activeGuidedTarget]);
  const dashMenuRef = useRef<HTMLDivElement>(null);
  const [pillRotateIndex, setPillRotateIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => setPillRotateIndex(i => (i + 1) % 2), 4000);
    return () => clearInterval(interval);
  }, []);

  // Persist to localStorage
  useEffect(() => {
    localStorage.setItem('dashboard-card-order', JSON.stringify(cardOrder));
  }, [cardOrder]);

  useEffect(() => {
    localStorage.setItem('dashboard-hidden-cards', JSON.stringify([...hiddenCards]));
  }, [hiddenCards]);

  const toggleCardVisibility = (key: string) => {
    setHiddenCards(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key); else next.add(key);
      return next;
    });
  };

  const moveCard = useCallback((key: string, direction: 'up' | 'down') => {
    setCardOrder(prev => {
      const idx = prev.indexOf(key);
      if (idx < 0) return prev;
      const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (swapIdx < 0 || swapIdx >= prev.length) return prev;
      const next = [...prev];
      [next[idx], next[swapIdx]] = [next[swapIdx], next[idx]];
      return next;
    });
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    if (!dashMenuOpen) return;
    const handler = (e: MouseEvent) => {
      if (dashMenuRef.current && !dashMenuRef.current.contains(e.target as Node)) {
        setDashMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [dashMenuOpen]);

  // Intelligence: real knowledge docs count from utility card data
  const intellBars = useMemo(() => [3, 5, 4, 7, 6, 9, 11], []);
  const intellMax = Math.max(...intellBars);
  const knowledgeDocsCount = utilityCardCounts?.filesTotal ?? 0;

  // Rotating viz index for Intelligence & Soul (cycles every 5s)
  const [vizIndex, setVizIndex] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => setVizIndex(i => (i + 1) % 3), 5000);
    return () => clearInterval(interval);
  }, []);

  // Soul heartbeat pulse points
  const soulPulsePoints = useMemo(() => {
    const baseline = 18;
    const pts: [number, number][] = [
      [0, baseline], [8, baseline], [11, baseline - 2], [14, baseline + 1],
      [17, baseline - 12], [20, baseline + 8], [23, baseline - 1], [26, baseline],
      [34, baseline], [37, baseline - 2], [40, baseline + 1],
      [43, baseline - 11], [46, baseline + 7], [49, baseline - 1], [52, baseline],
      [60, baseline],
    ];
    return pts.map(([x, y]) => `${x},${y}`).join(' ');
  }, []);
  const soulTraitsCount = personalityTraits?.length ?? 0;
  const soulTraits = personalityTraits?.length ? personalityTraits : [];

  const UTILITY_COLOR = {
    documents: '#0891B2',
    calendar:  '#9333EA',
    email:     '#2563EB',
    contacts:  '#0891B2',
  };

  const pillStyle = (color: string) => ({
    backgroundColor: color,
    color: '#fff',
    border: 'none',
  });

  const cardBgStyle = (color: string): React.CSSProperties => ({
    backgroundColor: 'hsl(var(--card))',
    borderColor: 'hsl(var(--border))',
    borderTop: `3px solid ${color}`,
  });


  /* Pill-enriched section button configs */
  type PillConfig = { label: string; value: string | number; color: string };
  interface SectionPillButtonConfig {
    key: DashboardSection;
    icon: typeof CheckSquare;
    label: string;
    labelPrefix?: string;
    pills: PillConfig[];
  }

  const sectionPillButtons: SectionPillButtonConfig[] = [
    { key: 'secondBrain', icon: Brain, label: 'Intelligence', labelPrefix: '', pills: [
      { label: `${knowledgeDocsCount} memories`, value: knowledgeDocsCount, color: SECTION_COLORS.secondBrain },
      { label: `${knowledgeDocsCount} learned`, value: knowledgeDocsCount, color: SECTION_COLORS.secondBrain },
    ]},
    { key: 'soul', icon: Heart, label: 'Soul', labelPrefix: 'My', pills: [
      { label: `${soulTraitsCount} traits`, value: soulTraitsCount, color: SECTION_COLORS.soul },
      { label: `${soulTraits.length > 0 ? soulTraits.slice(0, 2).join(', ') : 'No traits yet'}`, value: soulTraitsCount, color: SECTION_COLORS.soul },
    ]},
    { key: 'memory', icon: MessageSquare, label: 'Conversations', pills: [
      { label: `${summary.conversations_this_week} convos this wk`, value: summary.conversations_this_week, color: SECTION_COLORS.memory },
      { label: `${summary.total_conversations} convos total`, value: summary.total_conversations, color: SECTION_COLORS.memory },
    ]},
    { key: 'tasks', icon: CheckSquare, label: 'Tasks', pills: [
      { label: `${summary.tasks_planned} queue`, value: summary.tasks_planned, color: SECTION_COLORS.tasks },
      { label: `${summary.tasks_active} active`, value: summary.tasks_active, color: SECTION_COLORS.tasks },
    ]},
  ];

  const uc = utilityCardCounts;
  const utilityCards = [
    { key: 'files', icon: FileText, label: 'Files', pills: [
      { label: uc ? `${uc.filesNew} new` : '0 new', color: UTILITY_COLOR.documents },
      { label: uc ? `${uc.filesTotal} total` : '0 total', color: UTILITY_COLOR.documents },
    ]},
    { key: 'calendar', icon: CalendarDays, label: 'Calendar', pills: [
      { label: uc ? `${uc.calendarToday} today` : '0 today', color: UTILITY_COLOR.calendar },
      { label: uc ? `${uc.calendarThisWeek} this week` : '0 this week', color: UTILITY_COLOR.calendar },
    ]},
    { key: 'email', icon: Mail, label: 'Email', pills: [
      { label: uc ? `${uc.emailsSent} sent` : '0 sent', color: UTILITY_COLOR.email },
      { label: uc ? `${uc.emailsDraft} draft` : '0 draft', color: UTILITY_COLOR.email },
    ]},
    { key: 'contacts', icon: Users, label: 'Contacts', pills: [
      { label: uc ? `${uc.contactsNew} new` : '0 new', color: UTILITY_COLOR.contacts },
      { label: uc ? `${uc.contactsActive} active` : '0 active', color: UTILITY_COLOR.contacts },
    ]},
  ];

  return (
    <UnifiedCard animated animationDelay={0} hoverable={false} topBorderColor={agentColor} className="p-0 overflow-visible">

      {/* ── Slim branded top strip ── */}
      <div
        className={`relative px-1.5 py-1 transition-opacity w-full rounded-t-xl ${disableNonSettings && !welcomeMode ? 'opacity-40 pointer-events-none' : ''}`}
        style={{
          background: `linear-gradient(180deg, ${agentColor}25 0%, ${agentColor}12 100%)`,
          boxShadow: `inset 0 -1px 0 ${agentColor}18, 0 1px 3px -1px rgba(0,0,0,0.06)`,
        }}
        ref={dashMenuRef}
      >
        <div className="flex items-center justify-center gap-3">
          {/* Left: Voice + Text */}
          <div className={`flex gap-1.5 relative ${welcomeMode || dimVoiceText ? 'opacity-30 pointer-events-none' : activeGuidedTarget && activeGuidedTarget !== 'chat' ? 'opacity-30 pointer-events-none' : ''} ${activeGuidedTarget === 'chat' ? 'guided-target-pulse rounded-full' : ''}`}>
            <TooltipProvider delayDuration={300}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button onClick={(e) => { e.stopPropagation(); onCallClick?.(); }} className="w-[28px] h-[28px] rounded-full flex items-center justify-center transition-all hover:opacity-85 active:scale-95 ring-1 ring-white/80" style={{ backgroundColor: agentColor, color: '#fff' }} aria-label="Voice Call">
                    <Mic size={16} strokeWidth={2.5} />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="text-xs"><p>Voice Call</p></TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <TooltipProvider delayDuration={300}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button onClick={(e) => { e.stopPropagation(); onTextClick?.(); }} className="w-[28px] h-[28px] rounded-full flex items-center justify-center transition-all hover:opacity-85 active:scale-95 ring-1 ring-white/80" style={{ backgroundColor: agentColor, color: '#fff' }} aria-label="Text Chat">
                    <MessageSquare size={16} strokeWidth={2.5} />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="text-xs"><p>Text Chat</p></TooltipContent>
              </Tooltip>
            </TooltipProvider>
            {activeGuidedTarget === 'chat' && (
              <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 z-50">
                <GuidedInlineBadge color={agentColor} text={GUIDED_BADGE_TEXT.chat} icon={Mic} />
              </div>
            )}
          </div>

          {/* Center: Avatar + Name */}
          <div className="flex items-center gap-2">
            <div className="relative">
              {!welcomeMode && (
                <motion.div className="absolute inset-0 rounded-full" style={{ border: `2px solid ${agentColor}` }} animate={{ scale: [1, 1.18, 1], opacity: [0.7, 0, 0.7] }} transition={{ duration: 2.4, repeat: Infinity, ease: 'easeOut' }} />
              )}
              <Avatar className="h-[40px] w-[40px]" style={getAvatarBorderStyle(agentColor)}>
                {avatarUrl && <AvatarImage src={avatarUrl} alt={summary.agent_name} />}
                <AvatarFallback className="text-[10px]">{summary.agent_emoji || summary.agent_name?.[0]}</AvatarFallback>
              </Avatar>
              <span className="absolute bottom-0 right-0 w-[8px] h-[8px] rounded-full bg-green-500 border-2 border-background" />
            </div>
            <h2 className="text-[14px] font-bold text-foreground leading-tight truncate max-w-[140px]">{summary.agent_name}</h2>
          </div>

          {/* Right: Dashboard + Settings */}
          <div className="flex gap-1.5 relative">
            <div className="relative">
              <TooltipProvider delayDuration={300}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      onClick={(e) => { e.stopPropagation(); if (!welcomeMode) { setDashMenuOpen(prev => !prev); onDashboardClick?.(); } }}
                      className={`w-[28px] h-[28px] rounded-full flex items-center justify-center transition-all hover:opacity-85 active:scale-95 border-2 border-foreground/60 bg-background ${welcomeMode ? 'opacity-30 pointer-events-none' : ''} ${activeGuidedTarget && activeGuidedTarget !== 'dashboard' && activeGuidedTarget !== 'dashboard-reorder' ? 'opacity-30 pointer-events-none' : ''} ${activeGuidedTarget === 'dashboard' || activeGuidedTarget === 'dashboard-reorder' ? 'guided-target-pulse' : ''}`}
                      aria-label="Toggle dashboard cards"
                    >
                      <svg width="16" height="16" viewBox="0 0 12 12" fill="none">
                        <rect x="0.5" y="0.5" width="4.5" height="4.5" rx="1" fill={SECTION_COLORS.secondBrain} />
                        <rect x="7" y="0.5" width="4.5" height="4.5" rx="1" fill={SECTION_COLORS.soul} />
                        <rect x="0.5" y="7" width="4.5" height="4.5" rx="1" fill={SECTION_COLORS.memory} />
                        <rect x="7" y="7" width="4.5" height="4.5" rx="1" fill={SECTION_COLORS.tasks} />
                      </svg>
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="text-xs"><p>Dashboard Cards</p></TooltipContent>
                </Tooltip>
              </TooltipProvider>
              {(activeGuidedTarget === 'dashboard' || activeGuidedTarget === 'dashboard-reorder') && (
                <div className="absolute -top-6 left-1/2 -translate-x-1/2 z-50">
                  <GuidedInlineBadge color={agentColor} text={GUIDED_BADGE_TEXT[activeGuidedTarget]} icon={LayoutGrid} />
                </div>
              )}
            </div>
            {welcomeMode ? (
              <TooltipProvider delayDuration={300}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <motion.button
                      onClick={(e) => { e.stopPropagation(); onSettingsClick?.(); }}
                      className="w-[32px] h-[32px] rounded-full flex items-center justify-center transition-all hover:opacity-85 active:scale-95 bg-primary dark:bg-primary shadow-lg ring-2 ring-primary/60"
                      aria-label="Agent Settings"
                      animate={{
                        boxShadow: [
                          '0 0 0 0px hsl(var(--primary) / 0.7), 0 0 12px 2px hsl(var(--primary) / 0.4)',
                          '0 0 0 10px hsl(var(--primary) / 0), 0 0 20px 6px hsl(var(--primary) / 0.15)',
                          '0 0 0 0px hsl(var(--primary) / 0.7), 0 0 12px 2px hsl(var(--primary) / 0.4)',
                        ],
                        scale: [1, 1.12, 1],
                      }}
                      transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
                    >
                      <Settings size={18} strokeWidth={2.5} className="text-primary-foreground" />
                    </motion.button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="text-xs"><p>Agent Settings</p></TooltipContent>
                </Tooltip>
              </TooltipProvider>
            ) : (
              <TooltipProvider delayDuration={300}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      onClick={(e) => { e.stopPropagation(); onSettingsClick?.(); }}
                      className={`w-[28px] h-[28px] rounded-full flex items-center justify-center transition-all hover:opacity-85 active:scale-95 bg-muted-foreground/50 ${activeGuidedTarget ? 'opacity-30 pointer-events-none' : ''}`}
                      aria-label="Agent Settings"
                    >
                      <Settings size={16} strokeWidth={2.5} className="text-white" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="text-xs"><p>Agent Settings</p></TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
            {welcomeMode && (
              <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 z-50">
                <GuidedInlineBadge color={agentColor} text={GUIDED_BADGE_TEXT.settings} icon={Settings} />
              </div>
            )}
          </div>
        </div>

        {/* Dashboard reorder panel — compact right-aligned, doesn't cover cards */}
        {dashMenuOpen && (
          <div className="absolute top-full right-0 mt-1.5 w-44 bg-popover/95 backdrop-blur-md border border-border/60 rounded-xl shadow-2xl z-[100] py-1.5 overflow-hidden">
            <div className="px-2.5 py-1 flex items-center justify-between">
              <span className="text-[9px] font-bold text-muted-foreground/80 uppercase tracking-wider">Cards</span>
              <button onClick={(e) => { e.stopPropagation(); setDashMenuOpen(false); }} className="w-4 h-4 rounded-full flex items-center justify-center hover:bg-muted/60 transition-colors">
                <X className="w-2.5 h-2.5 text-muted-foreground" />
              </button>
            </div>
            <div className="px-1.5 space-y-[1px]">
            {cardOrder.map((key, idx) => {
              const visible = !hiddenCards.has(key);
              return (
                <div key={key} className="flex items-center gap-1 w-full px-1 py-[3px] rounded-md hover:bg-muted/40 transition-colors group">
                  <button onClick={(e) => { e.stopPropagation(); toggleCardVisibility(key); }} className="w-4 h-4 rounded flex items-center justify-center flex-shrink-0 transition-all" style={{ backgroundColor: visible ? 'hsl(var(--primary))' : 'transparent', border: visible ? 'none' : '1px solid hsl(var(--border))' }}>
                    {visible ? <Eye className="w-2.5 h-2.5 text-primary-foreground" strokeWidth={2.5} /> : <EyeOff className="w-2.5 h-2.5 text-muted-foreground/50" strokeWidth={2} />}
                  </button>
                  <span className={`text-[10px] font-medium truncate flex-1 min-w-0 ${visible ? 'text-foreground' : 'text-muted-foreground/50 line-through'}`}>{CARD_LABELS[key]}</span>
                  <div className="flex items-center gap-px flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={(e) => { e.stopPropagation(); moveCard(key, 'up'); onReorderAction?.(); }} disabled={idx === 0} className="w-4 h-4 rounded flex items-center justify-center hover:bg-muted disabled:opacity-0 transition-all">
                      <ArrowUp className="w-2.5 h-2.5 text-muted-foreground" />
                    </button>
                    <button onClick={(e) => { e.stopPropagation(); moveCard(key, 'down'); onReorderAction?.(); }} disabled={idx === cardOrder.length - 1} className="w-4 h-4 rounded flex items-center justify-center hover:bg-muted disabled:opacity-0 transition-all">
                      <ArrowDown className="w-2.5 h-2.5 text-muted-foreground" />
                    </button>
                  </div>
                </div>
              );
            })}
            </div>
            <div className="border-t border-border/30 px-2.5 py-1.5 flex gap-2 mt-1">
              <button onClick={(e) => { e.stopPropagation(); setHiddenCards(new Set()); }} className="text-[9px] font-semibold text-primary hover:underline">Show All</button>
              <button onClick={(e) => { e.stopPropagation(); setHiddenCards(new Set(DEFAULT_ORDER)); }} className="text-[9px] font-semibold text-muted-foreground hover:underline">Hide All</button>
              <button onClick={(e) => { e.stopPropagation(); setCardOrder(DEFAULT_ORDER); }} className="text-[9px] font-semibold text-muted-foreground hover:underline">Reset</button>
            </div>
          </div>
        )}
      </div>

      {/* ── 3D Ridge Separator ── */}
      {!welcomeMode && (guidedGridCards === null || guidedGridCards.size > 0) && (
      <div
        className={`mx-0.5 my-0.5 rounded-sm`}
        style={{
          height: '4px',
          background: `linear-gradient(180deg, ${agentColor}35 0%, ${agentColor}15 45%, transparent 45%, transparent 55%, rgba(0,0,0,0.12) 55%, rgba(0,0,0,0.04) 100%)`,
          boxShadow: `0 1px 2px rgba(0,0,0,0.08), inset 0 1px 0 ${agentColor}25`,
        }}
      />
      )}

      {/* ── Operational 3-column grid ── */}
      {!welcomeMode && (guidedGridCards === null || guidedGridCards.size > 0) && (
      <div className={`px-0.5 pt-0.5 pb-0.5 grid grid-cols-3 gap-1 transition-opacity w-full ${disableNonSettings ? 'opacity-40 pointer-events-none' : ''}`}>

        {cardOrder.map((key) => {
          if (hiddenCards.has(key)) return null;
          // In guided mode, only show cards in the allowed set
          if (guidedGridCards !== null && !guidedGridCards.has(key)) return null;

          // Find config from section buttons, call hub, or utility cards
          const sectionBtn = sectionPillButtons.find(s => s.key === key);
          const utilCard = utilityCards.find(u => u.key === key);

          if (sectionBtn) {
            const { icon: Icon, label, pills } = sectionBtn;
            const isExpanded = expandedSections.has(key as DashboardSection);
            const sectionColor = SECTION_COLORS[key as DashboardSection];
            return (
              <div key={key} className="relative">
              <button
                onClick={() => onToggleSection(key as DashboardSection)}
                className={`relative flex flex-col items-center gap-0.5 px-1 py-0.5 rounded-lg border border-t-[3px] transition-all text-center w-full ${
                  isExpanded ? 'shadow-sm' : 'hover:opacity-90'
                } ${activeGuidedTarget && activeGuidedTarget !== key ? 'opacity-30 pointer-events-none' : ''} ${activeGuidedTarget === key ? 'guided-target-pulse' : ''}`}
                style={isExpanded
                  ? { borderColor: `${sectionColor}66`, backgroundColor: `${sectionColor}15`, borderTopColor: sectionColor }
                  : cardBgStyle(sectionColor)
                }
              >
                <ChevronDown className="w-3 h-3 text-muted-foreground absolute top-1 right-1" />
                <div className="flex items-center justify-center gap-0.5 w-full pr-3">
                  <div className="w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0" style={{ backgroundColor: sectionColor }}>
                    <Icon className="w-3 h-3 text-white" strokeWidth={2} />
                  </div>
                  {sectionBtn.labelPrefix ? (
                    <span className={`${SECTION_LABEL} inline-flex items-baseline`}>
                      <span style={{ color: sectionColor }}>{sectionBtn.labelPrefix}</span>
                      <span>{label}</span>
                    </span>
                  ) : (
                    <span className={SECTION_LABEL}>{label}</span>
                  )}
                </div>
                <div className="flex flex-nowrap overflow-hidden justify-center gap-0.5 mt-1 h-4 relative">
                  <AnimatePresence mode="wait">
                    <motion.span
                      key={pillRotateIndex}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.25 }}
                      className={PILL_CLASS}
                      style={pillStyle(pills[pillRotateIndex]?.color || sectionColor)}
                    >
                      {pills[pillRotateIndex]?.label}
                    </motion.span>
                  </AnimatePresence>
                </div>
              </button>
              {activeGuidedTarget === key && (
                <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 z-50">
                  <GuidedInlineBadge color={sectionColor} text={GUIDED_BADGE_TEXT[key] || 'Tap to open'} icon={Icon} />
                </div>
              )}
              </div>
            );
          }

          if (key === 'callAnswering' && onPhoneHubClick) {
            return (
              <div key={key} className="relative">
              <button
                onClick={onPhoneHubClick}
                className={`relative flex flex-col items-center gap-0.5 px-1 py-0.5 rounded-lg border transition-all text-center hover:opacity-90 w-full ${activeGuidedTarget && activeGuidedTarget !== 'phone' ? 'opacity-30 pointer-events-none' : ''} ${activeGuidedTarget === 'phone' ? 'guided-target-pulse' : ''}`}
                style={cardBgStyle('#2563EB')}
              >
                <ChevronDown className="w-3 h-3 text-muted-foreground absolute top-1 right-1" />
                <div className="flex items-center justify-center gap-0.5 w-full pr-3">
                  <div className="w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0" style={{ backgroundColor: '#2563EB' }}>
                    <Phone className="w-3 h-3 text-white" strokeWidth={2} />
                  </div>
                  <span className={`${SECTION_LABEL} whitespace-nowrap text-[10px]`}>Call Answering</span>
                </div>
                <div className="flex flex-nowrap overflow-hidden justify-center gap-0.5 mt-1 h-4 relative">
                  <span className={PILL_CLASS} style={pillStyle('#2563EB')}>
                    {(callCount ?? 0) > 0 ? `${callCount} call${callCount === 1 ? '' : 's'}` : '0 calls'}
                  </span>
                </div>
              </button>
              {activeGuidedTarget === 'phone' && (
                <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 z-50">
                  <GuidedInlineBadge color={agentColor} text={GUIDED_BADGE_TEXT.phone} icon={Phone} />
                </div>
              )}
              </div>
            );
          }

          if (utilCard) {
            const { icon: Icon, label, pills: utilPills } = utilCard;
            const isExpanded = expandedSections.has(key as DashboardSection);
            const cardColor = utilPills[0].color;
            return (
              <button
                key={key}
                onClick={() => onToggleSection(key as DashboardSection)}
                className={`relative flex flex-col items-center gap-0.5 px-1 py-0.5 rounded-lg border border-t-[3px] transition-all text-center hover:opacity-90 w-full ${
                  isExpanded ? 'shadow-sm' : ''
                }`}
                style={isExpanded
                  ? { borderColor: `${cardColor}66`, backgroundColor: `${cardColor}15`, borderTopColor: cardColor }
                  : cardBgStyle(cardColor)
                }
              >
                <ChevronDown className="w-3 h-3 text-muted-foreground absolute top-1 right-1" />
                <div className="flex items-center justify-center gap-0.5 w-full pr-3">
                  <div className="w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0" style={{ backgroundColor: cardColor }}>
                    <Icon className="w-3 h-3 text-white" strokeWidth={2} />
                  </div>
                  <span className={SECTION_LABEL}>{label}</span>
                </div>
                <div className="flex flex-nowrap overflow-hidden justify-center gap-0.5 mt-1 h-4 relative">
                  <AnimatePresence mode="wait">
                    <motion.span
                      key={pillRotateIndex}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.25 }}
                      className={PILL_CLASS}
                      style={pillStyle(utilPills[pillRotateIndex]?.color || cardColor)}
                    >
                      {utilPills[pillRotateIndex]?.label}
                    </motion.span>
                  </AnimatePresence>
                </div>
              </button>
            );
          }

          return null;
        })}

      </div>
      )}

    </UnifiedCard>
  );
}
