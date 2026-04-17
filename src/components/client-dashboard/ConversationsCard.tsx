import { useState, useEffect } from 'react';
import { MessageSquare, ChevronDown, ChevronRight, ChevronUp } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { UnifiedCard } from '@/components/ui/UnifiedCard';
import { format, isToday, isYesterday } from 'date-fns';
import {
  CARDS_UNIFIED_ICONS,
  CARDS_UNIFIED_TYPOGRAPHY,
  CARDS_UNIFIED_BACKGROUNDS,
  CARDS_UNIFIED_SHADOWS,
  CARDS_UNIFIED_LAYOUT,
} from '@/config/cardsUnified';
import type { ClientConversation } from '@/hooks/useClientDashboard';

interface ConversationsCardProps {
  conversations: ClientConversation[];
  conversationsThisWeek: number;
  agentColor?: string;
  onClose?: () => void;
}

function formatDateLabel(dateStr: string): string {
  const date = new Date(dateStr);
  if (isToday(date)) return 'Today';
  if (isYesterday(date)) return 'Yesterday';
  return format(date, 'MMM d');
}

export function ConversationsCard({ conversations, conversationsThisWeek, agentColor = 'hsl(var(--primary))', onClose }: ConversationsCardProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [footerPillIndex, setFooterPillIndex] = useState(0);
  const footerPills = [`${conversationsThisWeek} convos this wk`, `${conversations.length} convos total`];

  useEffect(() => {
    const interval = setInterval(() => setFooterPillIndex(i => (i + 1) % 2), 4000);
    return () => clearInterval(interval);
  }, []);

  return (
    <UnifiedCard animated animationDelay={0.3} hoverable={false} topBorderColor={agentColor} className="flex flex-col overflow-hidden p-0">
      {/* Cards Unified Header */}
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
              {conversationsThisWeek} this week
            </p>
          </div>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="p-1 hover:bg-muted/50 rounded-md transition-colors"
            aria-label="Minimize"
          >
            <ChevronUp className="w-4 h-4 text-muted-foreground" />
          </button>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 p-2 space-y-1.5 overflow-y-auto max-h-[300px]">
        {conversations.length === 0 ? (
          <div className="text-center py-6 text-muted-foreground text-sm">
            No conversations yet. Start chatting with your agent!
          </div>
        ) : (
          conversations.slice(0, 8).map((conv) => {
            const isExpanded = expandedId === conv.id;

            return (
              <div
                key={conv.id}
                className={`rounded-lg border border-border/50 ${CARDS_UNIFIED_BACKGROUNDS.fieldItem} overflow-hidden cursor-pointer ${CARDS_UNIFIED_BACKGROUNDS.fieldItemHover} transition-colors`}
                onClick={() => setExpandedId(isExpanded ? null : conv.id)}
              >
                <div className="flex items-center gap-2.5 p-2">
                  <MessageSquare 
                    className={CARDS_UNIFIED_ICONS.field.iconClass + ' flex-shrink-0'} 
                    strokeWidth={CARDS_UNIFIED_ICONS.field.iconStrokeWidth}
                    style={{ color: agentColor }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`${CARDS_UNIFIED_TYPOGRAPHY.value} text-primary`}>
                        {formatDateLabel(conv.conversation_date)}
                      </span>
                      {conv.summary && (
                        <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-foreground truncate`}>{conv.summary}</span>
                      )}
                    </div>
                    {conv.topics_discussed && conv.topics_discussed.length > 0 && (
                      <div className="flex gap-1 mt-1 flex-wrap">
                        {conv.topics_discussed.slice(0, 3).map((topic, i) => (
                          <span key={i} className="text-[9px] px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground">
                            {topic}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  {isExpanded ? <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" /> : <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />}
                </div>

                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="px-3 pb-3 border-t border-border/30"
                    >
                      <div className="pt-2 space-y-2">
                        {conv.key_decisions && conv.key_decisions.length > 0 && (
                          <div>
                            <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} font-medium text-foreground`}>Key Decisions:</span>
                            <ul className="mt-0.5">
                              {conv.key_decisions.map((d, i) => (
                                <li key={i} className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>• {d}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {conv.action_items && conv.action_items.length > 0 && (
                          <div>
                            <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} font-medium text-foreground`}>Action Items:</span>
                            <ul className="mt-0.5">
                              {conv.action_items.map((a, i) => (
                                <li key={i} className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>• {a}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>
                          {conv.message_count} messages
                        </span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })
        )}
      </div>

      {/* Cards Unified Footer — rotating pills */}
      <div className={`mt-auto px-3 py-2 ${CARDS_UNIFIED_BACKGROUNDS.headerFooter} ${CARDS_UNIFIED_SHADOWS.footer} flex items-center`}>
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: agentColor }} />
          <AnimatePresence mode="wait">
            <motion.span
              key={footerPillIndex}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.3 }}
              className={`${CARDS_UNIFIED_TYPOGRAPHY.footerStatus} text-foreground`}
            >
              {footerPills[footerPillIndex]}
            </motion.span>
          </AnimatePresence>
        </div>
      </div>
    </UnifiedCard>
  );
}
