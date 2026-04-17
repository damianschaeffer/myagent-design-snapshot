import { motion } from 'framer-motion';
import { Brain, Sparkles, Heart, Zap, X } from 'lucide-react';
import { UnifiedCard } from '@/components/ui/UnifiedCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { SoulDocument, ProactiveAction } from '@/hooks/useSoulSystem';
import { cn } from '@/lib/utils';

interface SoulInsightsCardProps {
  soulDocument: SoulDocument | null;
  proactiveActions: ProactiveAction[];
  onClose?: () => void;
}

export function SoulInsightsCard({ soulDocument, proactiveActions, onClose }: SoulInsightsCardProps) {
  const pendingActions = proactiveActions.filter(a => a.status === 'pending' || a.status === 'scheduled');

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
    >
      <UnifiedCard animated className="p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center">
              <Brain className="w-4 h-4 text-accent-foreground" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-foreground">Soul Insights</h3>
              <p className="text-[10px] text-muted-foreground">
                {soulDocument?.relationship_stage || 'emerging'} relationship
              </p>
            </div>
          </div>
          {onClose && (
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onClose}>
              <X className="w-3.5 h-3.5" />
            </Button>
          )}
        </div>

        {/* Soul Essence */}
        {soulDocument?.soul_essence && (
          <div className="mb-4 p-3 rounded-lg bg-muted/40 border border-border/30">
            <div className="flex items-center gap-1.5 mb-1">
              <Heart className="w-3 h-3 text-primary" />
              <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Soul Essence</span>
            </div>
            <p className="text-xs text-foreground leading-relaxed">{soulDocument.soul_essence}</p>
          </div>
        )}

        {/* Proactive Actions */}
        {pendingActions.length > 0 && (
          <div className="mb-3">
            <div className="flex items-center gap-1.5 mb-2">
              <Zap className="w-3 h-3 text-primary" />
              <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                Upcoming Actions ({pendingActions.length})
              </span>
            </div>
            <div className="space-y-1.5">
              {pendingActions.slice(0, 3).map(action => (
                <div key={action.id} className="flex items-center gap-2 p-2 rounded-md bg-muted/20 border border-border/20">
                  <div className="w-1.5 h-1.5 rounded-full flex-shrink-0 bg-primary" />
                  <span className="text-xs text-foreground flex-1 truncate">
                    {typeof action.content === 'object' && action.content && 'title' in action.content
                      ? String((action.content as Record<string, unknown>).title)
                      : action.action_type}
                  </span>
                  <Badge variant="outline" className="text-[9px] h-4 px-1.5">{action.action_type}</Badge>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Stats */}
        <div className="flex items-center gap-4 pt-2 border-t border-border/30">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-3 h-3 text-primary" />
            <span className="text-[10px] text-muted-foreground">
              {soulDocument?.proactive_actions_completed || 0} actions completed
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Zap className="w-3 h-3 text-primary" />
            <span className="text-[10px] text-muted-foreground">
              {pendingActions.length} pending
            </span>
          </div>
        </div>

        {/* Empty state */}
        {!soulDocument && (
          <div className="text-center py-4">
            <Brain className="w-8 h-8 mx-auto text-muted-foreground/30 mb-2" />
            <p className="text-xs text-muted-foreground">
              Soul insights will appear as your agent learns about your business.
            </p>
          </div>
        )}
      </UnifiedCard>
    </motion.div>
  );
}
