import { useState } from 'react';
import { MessageSquare, ChevronDown, ChevronRight, Brain, Target, CheckSquare, Lightbulb, ChevronUp } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { UnifiedCard } from '@/components/ui/UnifiedCard';
import { Badge } from '@/components/ui/badge';
import { format, isToday, isYesterday, formatDistanceToNow } from 'date-fns';
import {
  CARDS_UNIFIED_ICONS,
  CARDS_UNIFIED_TYPOGRAPHY,
  CARDS_UNIFIED_BACKGROUNDS,
  CARDS_UNIFIED_SHADOWS,
  CARDS_UNIFIED_LAYOUT,
} from '@/config/cardsUnified';

interface ExtractedMemory {
  id: string;
  title: string;
  memoryType: string;
}

interface ExtractedTask {
  id: string;
  title: string;
  status: string;
}

interface ConversationEntry {
  id: string;
  channel: string;
  date: string;
  summary: string;
  messageCount: number;
  keyDecisions?: string[];
  memoriesExtracted?: ExtractedMemory[];
  tasksGenerated?: ExtractedTask[];
  insights?: string[];
}

interface V6MemoryCardProps {
  agentColor?: string;
  conversations?: ConversationEntry[];
  totalConversations?: number;
  onClose?: () => void;
}

const CHANNEL_COLORS: Record<string, string> = {
  Chat: 'hsl(var(--chart-2))',
  Phone: 'hsl(var(--chart-4))',
  Email: 'hsl(var(--chart-1))',
};

const MEMORY_TYPE_ICON: Record<string, typeof Brain> = {
  preference: Target,
  identity: Brain,
  insight: Lightbulb,
  lesson: Lightbulb,
  goal: Target,
};

const DEMO_CONVERSATIONS: ConversationEntry[] = [
  {
    id: '1',
    channel: 'Chat',
    date: new Date().toISOString(),
    summary: 'Discussed weekly performance and adjusted strategy for follow-ups',
    messageCount: 14,
    keyDecisions: ['Prioritize follow-ups over cold outreach', 'Move to text-first communication'],
    memoriesExtracted: [
      { id: 'm1', title: 'Prefers text over email for updates', memoryType: 'preference' },
      { id: 'm2', title: 'Peak call hours are 2pm-4pm', memoryType: 'insight' },
    ],
    tasksGenerated: [
      { id: 't1', title: 'Set up text-first follow-up workflow', status: 'active' },
      { id: 't2', title: 'Analyze call volume patterns by day', status: 'planned' },
    ],
  },
  {
    id: '2',
    channel: 'Phone',
    date: new Date(Date.now() - 86400000).toISOString(),
    summary: 'Updated pricing structure for premium services',
    messageCount: 8,
    keyDecisions: ['Premium tier priced at $299/mo'],
    memoriesExtracted: [
      { id: 'm3', title: 'No appointments before 10am Mondays', memoryType: 'preference' },
    ],
    tasksGenerated: [
      { id: 't3', title: 'Update pricing page with new tiers', status: 'completed' },
    ],
  },
  {
    id: '3',
    channel: 'Chat',
    date: new Date(Date.now() - 3 * 86400000).toISOString(),
    summary: 'Implemented review collection strategy and discussed brand reputation',
    messageCount: 11,
    memoriesExtracted: [
      { id: 'm4', title: 'Callers respond well to mentioning owner by name', memoryType: 'lesson' },
      { id: 'm5', title: 'Family-owned business since 2018', memoryType: 'identity' },
    ],
    tasksGenerated: [
      { id: 't4', title: 'Send review request after every completed appointment', status: 'active' },
    ],
    insights: ['Trust increases when agent uses owner first name'],
  },
  {
    id: '4',
    channel: 'Phone',
    date: new Date(Date.now() - 6 * 86400000).toISOString(),
    summary: 'Initial onboarding call — reviewed business goals and preferences',
    messageCount: 22,
    keyDecisions: ['Agent should answer as "Sarah\'s salon"', 'Always confirm appointments via text'],
    memoriesExtracted: [
      { id: 'm6', title: 'Business name: Luxe Beauty Salon', memoryType: 'identity' },
    ],
  },
];

function formatDateLabel(dateStr: string): string {
  const date = new Date(dateStr);
  if (isToday(date)) return 'Today';
  if (isYesterday(date)) return 'Yesterday';
  return format(date, 'MMM d');
}

export function V6MemoryCard({
  agentColor = '#0891B2',
  conversations = DEMO_CONVERSATIONS,
  totalConversations = 7,
  onClose,
}: V6MemoryCardProps) {
  const [expandedConvo, setExpandedConvo] = useState<string | null>(null);

  const totalMemories = conversations.reduce((sum, c) => sum + (c.memoriesExtracted?.length || 0), 0);
  const totalTasks = conversations.reduce((sum, c) => sum + (c.tasksGenerated?.length || 0), 0);

  return (
    <UnifiedCard animated hoverable={false} topBorderColor={agentColor} className="p-0 overflow-hidden h-full flex flex-col">
      {/* Header */}
      <div className={`${CARDS_UNIFIED_LAYOUT.headerHeight} px-3 ${CARDS_UNIFIED_BACKGROUNDS.headerFooter} ${CARDS_UNIFIED_SHADOWS.header} flex items-center justify-between`}>
        <div className="flex items-center gap-2">
          <div
            className={CARDS_UNIFIED_ICONS.header.containerClass}
            style={{ backgroundColor: agentColor }}
          >
            <MessageSquare className={CARDS_UNIFIED_ICONS.header.iconClass} strokeWidth={CARDS_UNIFIED_ICONS.header.iconStrokeWidth} />
          </div>
          <div>
            <h3 className={`${CARDS_UNIFIED_TYPOGRAPHY.title} text-foreground whitespace-nowrap`}>Conversations</h3>
            <p className={`${CARDS_UNIFIED_TYPOGRAPHY.subtitle} text-muted-foreground whitespace-nowrap`}>
              {totalConversations} conversations · {totalTasks} tasks
            </p>
          </div>
        </div>
        {onClose && (
          <button onClick={onClose} className="p-1 hover:bg-muted/50 rounded-md transition-colors" aria-label="Minimize">
            <ChevronUp className="w-4 h-4 text-muted-foreground" />
          </button>
        )}
      </div>

      {/* Conversation Timeline */}
      <div className="flex-1 p-2 overflow-y-auto space-y-1.5 max-h-[420px]">
        {/* Demo data notice */}
        {conversations === DEMO_CONVERSATIONS && conversations.length > 0 && (
          <div className="text-center py-1.5 text-[10px] text-muted-foreground/70 italic border-b border-border/20 mb-1">
            ✨ Example data shown — your real conversations will appear here as you interact with your agent
          </div>
        )}
        {conversations.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground text-sm">
            No conversations yet. Start talking to your agent to build your history.
          </div>
        ) : (
          conversations.map((conv) => {
            const isExpanded = expandedConvo === conv.id;
            const hasOutputs = (conv.memoriesExtracted?.length || 0) + (conv.tasksGenerated?.length || 0) + (conv.keyDecisions?.length || 0) > 0;

            return (
              <div
                key={conv.id}
                className={`rounded-lg ${CARDS_UNIFIED_BACKGROUNDS.fieldItem} border border-border/30 overflow-hidden transition-colors ${hasOutputs ? 'cursor-pointer' : ''} ${isExpanded ? 'border-border/60' : ''}`}
                onClick={() => hasOutputs && setExpandedConvo(isExpanded ? null : conv.id)}
              >
                {/* Conversation row */}
                <div className="flex items-center gap-2.5 p-2.5">
                  <MessageSquare className="w-4 h-4 flex-shrink-0" style={{ color: agentColor }} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`${CARDS_UNIFIED_TYPOGRAPHY.value} text-foreground font-medium`}>{formatDateLabel(conv.date)}</span>
                      <Badge
                        variant="secondary"
                        className="text-[9px] px-1.5 py-0 h-4"
                        style={{ color: CHANNEL_COLORS[conv.channel], borderColor: `${CHANNEL_COLORS[conv.channel]}40` }}
                      >
                        {conv.channel}
                      </Badge>
                    </div>
                    <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground mt-0.5 truncate`}>{conv.summary}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {/* Output counts */}
                    {hasOutputs && (
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        {(conv.memoriesExtracted?.length || 0) > 0 && (
                          <span className="flex items-center gap-0.5 text-[10px]">
                            <Brain className="w-3 h-3" /> {conv.memoriesExtracted!.length}
                          </span>
                        )}
                        {(conv.tasksGenerated?.length || 0) > 0 && (
                          <span className="flex items-center gap-0.5 text-[10px]">
                            <CheckSquare className="w-3 h-3" /> {conv.tasksGenerated!.length}
                          </span>
                        )}
                      </div>
                    )}
                    {hasOutputs && (
                      isExpanded
                        ? <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
                        : <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
                    )}
                  </div>
                </div>

                {/* Expanded detail */}
                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="border-t border-border/30"
                    >
                      <div className="p-3 space-y-3">
                        {/* Message count */}
                        <div className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>
                          {conv.messageCount} messages · {formatDistanceToNow(new Date(conv.date), { addSuffix: true })}
                        </div>

                        {/* Key Decisions */}
                        {conv.keyDecisions && conv.keyDecisions.length > 0 && (
                          <div>
                            <div className="flex items-center gap-1.5 mb-1">
                              <Lightbulb className="w-3 h-3" style={{ color: agentColor }} />
                              <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} font-semibold text-foreground`}>Key Decisions</span>
                            </div>
                            <ul className="space-y-0.5 pl-4">
                              {conv.keyDecisions.map((d, i) => (
                                <li key={i} className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground list-disc`}>{d}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {/* Memories Extracted */}
                        {conv.memoriesExtracted && conv.memoriesExtracted.length > 0 && (
                          <div>
                            <div className="flex items-center gap-1.5 mb-1">
                              <Brain className="w-3 h-3" style={{ color: agentColor }} />
                              <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} font-semibold text-foreground`}>Learned About You</span>
                            </div>
                            <div className="space-y-1">
                              {conv.memoriesExtracted.map((mem) => {
                                const Icon = MEMORY_TYPE_ICON[mem.memoryType] || Brain;
                                return (
                                  <div key={mem.id} className="flex items-center gap-2 pl-1">
                                    <Icon className="w-3 h-3 flex-shrink-0" style={{ color: agentColor }} />
                                    <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-foreground`}>{mem.title}</span>
                                    <Badge variant="outline" className="text-[8px] px-1 py-0 h-3.5 capitalize text-muted-foreground">{mem.memoryType}</Badge>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* Tasks Generated */}
                        {conv.tasksGenerated && conv.tasksGenerated.length > 0 && (
                          <div>
                            <div className="flex items-center gap-1.5 mb-1">
                              <CheckSquare className="w-3 h-3" style={{ color: agentColor }} />
                              <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} font-semibold text-foreground`}>Tasks Generated</span>
                            </div>
                            <div className="space-y-1">
                              {conv.tasksGenerated.map((task) => (
                                <div key={task.id} className="flex items-center gap-2 pl-1">
                                  <CheckSquare className="w-3 h-3 flex-shrink-0" style={{ color: task.status === 'completed' ? '#10b981' : agentColor }} />
                                  <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-foreground ${task.status === 'completed' ? 'line-through text-muted-foreground' : ''}`}>{task.title}</span>
                                  <Badge variant="outline" className="text-[8px] px-1 py-0 h-3.5 capitalize text-muted-foreground">{task.status}</Badge>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Insights */}
                        {conv.insights && conv.insights.length > 0 && (
                          <div>
                            <div className="flex items-center gap-1.5 mb-1">
                              <Lightbulb className="w-3 h-3" style={{ color: agentColor }} />
                              <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} font-semibold text-foreground`}>Insights</span>
                            </div>
                            <ul className="space-y-0.5 pl-4">
                              {conv.insights.map((ins, i) => (
                                <li key={i} className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground list-disc`}>{ins}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })
        )}
      </div>

      {/* Footer */}
      <div className={`mt-auto px-3 py-2 ${CARDS_UNIFIED_BACKGROUNDS.headerFooter} ${CARDS_UNIFIED_SHADOWS.footer} flex items-center justify-between`}>
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: agentColor }} />
          <span className={`${CARDS_UNIFIED_TYPOGRAPHY.footerStatus} text-foreground`}>
            {totalConversations} conversations
          </span>
        </div>
      </div>
    </UnifiedCard>
  );
}
