import { useState } from 'react';
import { Brain, Target, Heart, Lightbulb, Star, ChevronUp } from 'lucide-react';
import { UnifiedCard } from '@/components/ui/UnifiedCard';
import { formatDistanceToNow } from 'date-fns';
import {
  CARDS_UNIFIED_ICONS,
  CARDS_UNIFIED_TYPOGRAPHY,
  CARDS_UNIFIED_BACKGROUNDS,
  CARDS_UNIFIED_SHADOWS,
  CARDS_UNIFIED_LAYOUT,
} from '@/config/cardsUnified';
import type { ClientMemory } from '@/hooks/useClientDashboard';

interface MemoryCardProps {
  memories: ClientMemory[];
  totalMemories: number;
  goalsTracked: number;
  preferencesLearned: number;
  agentColor?: string;
  titleOverride?: string;
  subtitleOverride?: string;
  defaultFilter?: string | null;
  onClose?: () => void;
}

const typeConfig: Record<string, { icon: typeof Brain; label: string }> = {
  goal: { icon: Target, label: 'Goal' },
  preference: { icon: Heart, label: 'Preference' },
  identity: { icon: Star, label: 'About You' },
  lesson: { icon: Lightbulb, label: 'Lesson' },
  accomplishment: { icon: Star, label: 'Win' },
  insight: { icon: Lightbulb, label: 'Insight' },
};

export function MemoryCard({ memories, totalMemories, goalsTracked, preferencesLearned, agentColor = 'hsl(var(--primary))', titleOverride, subtitleOverride, defaultFilter = null, onClose }: MemoryCardProps) {
  const [filter, setFilter] = useState<string | null>(defaultFilter);

  const goals = memories.filter(m => m.memory_type === 'goal');
  const preferences = memories.filter(m => m.memory_type === 'preference');
  const filtered = filter ? memories.filter(m => m.memory_type === filter) : memories;

  return (
    <UnifiedCard animated animationDelay={0.2} hoverable={false} topBorderColor={agentColor} className="flex flex-col overflow-hidden p-0">
      {/* Cards Unified Header */}
      <div className={`${CARDS_UNIFIED_LAYOUT.headerHeight} px-3 ${CARDS_UNIFIED_BACKGROUNDS.headerFooter} ${CARDS_UNIFIED_SHADOWS.header} flex items-center justify-between`}>
        <div className="flex items-center gap-2">
          <div 
            className={CARDS_UNIFIED_ICONS.header.containerClass}
            style={{ backgroundColor: agentColor }}
          >
            <Brain className={CARDS_UNIFIED_ICONS.header.iconClass} strokeWidth={CARDS_UNIFIED_ICONS.header.iconStrokeWidth} />
          </div>
          <div>
            <h3 className={`${CARDS_UNIFIED_TYPOGRAPHY.title} text-foreground whitespace-nowrap`}>{titleOverride || 'Memories'}</h3>
            <p className={`${CARDS_UNIFIED_TYPOGRAPHY.subtitle} text-muted-foreground whitespace-nowrap`}>
              {subtitleOverride || `${totalMemories} memories · ${goalsTracked} goals · ${preferencesLearned} preferences`}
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
      <div className="flex-1 p-2 space-y-1.5 overflow-y-auto max-h-[280px]">
        {filtered.length === 0 ? (
          <div className="text-center py-6 text-muted-foreground text-sm">
            No memories yet. As you interact, your agent learns about you.
          </div>
        ) : (
          filtered.slice(0, 10).map((memory) => {
            const config = typeConfig[memory.memory_type] || typeConfig.insight;
            const TypeIcon = config.icon;

            return (
              <div key={memory.id} className={`flex items-start gap-2.5 p-2 rounded-lg ${CARDS_UNIFIED_BACKGROUNDS.fieldItem} border border-border/30`}>
                <TypeIcon 
                  className={CARDS_UNIFIED_ICONS.field.iconClass + ' mt-0.5 flex-shrink-0'} 
                  strokeWidth={CARDS_UNIFIED_ICONS.field.iconStrokeWidth}
                  style={{ color: agentColor }} 
                />
                <div className="flex-1 min-w-0">
                  <p className={`${CARDS_UNIFIED_TYPOGRAPHY.value} text-foreground`}>{memory.title}</p>
                  <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground mt-0.5 line-clamp-2`}>{memory.content}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>
                      Learned {formatDistanceToNow(new Date(memory.created_at), { addSuffix: true })}
                    </span>
                    {memory.tags && memory.tags.length > 0 && (
                      <div className="flex gap-1">
                        {memory.tags.slice(0, 2).map(tag => (
                          <span key={tag} className="text-[9px] px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground">
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Cards Unified Footer */}
      <div className={`mt-auto px-3 py-2 ${CARDS_UNIFIED_BACKGROUNDS.headerFooter} ${CARDS_UNIFIED_SHADOWS.footer} flex items-center justify-between`}>
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: agentColor }} />
          <span className={`${CARDS_UNIFIED_TYPOGRAPHY.footerStatus} text-foreground`}>
            {totalMemories} memories
          </span>
        </div>
      </div>
    </UnifiedCard>
  );
}
