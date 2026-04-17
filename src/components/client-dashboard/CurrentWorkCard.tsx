import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Target, ChevronDown, ChevronRight, Clock, CheckCircle2, Circle, Pause, ChevronUp } from 'lucide-react';
import { UnifiedCard } from '@/components/ui/UnifiedCard';
import { Badge } from '@/components/ui/badge';
import { formatDistanceToNow } from 'date-fns';
import {
  CARDS_UNIFIED_ICONS,
  CARDS_UNIFIED_TYPOGRAPHY,
  CARDS_UNIFIED_BACKGROUNDS,
  CARDS_UNIFIED_SHADOWS,
  CARDS_UNIFIED_LAYOUT,
  buildFieldItemClasses,
} from '@/config/cardsUnified';
import type { ClientTask } from '@/hooks/useClientDashboard';

interface CurrentWorkCardProps {
  tasks: ClientTask[];
  tasksActive: number;
  tasksPlanned: number;
  tasksCompleted: number;
  agentColor?: string;
  onClose?: () => void;
}

const statusConfig: Record<string, { icon: typeof Circle; label: string; color: string }> = {
  in_progress: { icon: Clock, label: 'In Progress', color: 'hsl(var(--primary))' },
  planned: { icon: Circle, label: 'Planned', color: 'hsl(var(--muted-foreground))' },
  completed: { icon: CheckCircle2, label: 'Done', color: 'hsl(var(--chart-2))' },
  on_hold: { icon: Pause, label: 'On Hold', color: 'hsl(var(--chart-4))' },
};

export function CurrentWorkCard({ tasks, tasksActive, tasksPlanned, tasksCompleted, agentColor = 'hsl(var(--primary))', onClose }: CurrentWorkCardProps) {
  const [expandedTask, setExpandedTask] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);

  const activeTasks = tasks.filter(t => t.status === 'in_progress');
  const plannedTasks = tasks.filter(t => t.status === 'planned');

  const displayTasks = showAll ? tasks : [...activeTasks, ...plannedTasks.slice(0, 3)];

  return (
    <UnifiedCard animated animationDelay={0.1} hoverable={false} topBorderColor={agentColor} className="flex flex-col overflow-hidden p-0">
      {/* Cards Unified Header */}
      <div className={`${CARDS_UNIFIED_LAYOUT.headerHeight} px-3 ${CARDS_UNIFIED_BACKGROUNDS.headerFooter} ${CARDS_UNIFIED_SHADOWS.header} flex items-center justify-between`}>
        <div className="flex items-center gap-2">
          <div 
            className={CARDS_UNIFIED_ICONS.header.containerClass}
            style={{ backgroundColor: agentColor }}
          >
            <Target className={CARDS_UNIFIED_ICONS.header.iconClass} strokeWidth={CARDS_UNIFIED_ICONS.header.iconStrokeWidth} />
          </div>
          <div>
            <h3 className={`${CARDS_UNIFIED_TYPOGRAPHY.title} text-foreground whitespace-nowrap`}>Tasks</h3>
            <p className={`${CARDS_UNIFIED_TYPOGRAPHY.subtitle} text-muted-foreground whitespace-nowrap`}>
              {tasksActive} active · {tasksPlanned} planned · {tasksCompleted} done
            </p>
          </div>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="p-1 hover:bg-muted/50 rounded-md transition-colors ml-auto"
            aria-label="Minimize"
          >
            <ChevronUp className="w-4 h-4 text-muted-foreground" />
          </button>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 p-2 space-y-1.5 overflow-y-auto">
        {displayTasks.length === 0 ? (
          <div className="text-center py-6 text-muted-foreground text-sm">
            No tasks yet. Your agent will create tasks as you work together.
          </div>
        ) : (
          displayTasks.map((task) => {
            const config = statusConfig[task.status] || statusConfig.planned;
            const StatusIcon = config.icon;
            const isExpanded = expandedTask === task.id;

            return (
              <motion.div
                key={task.id}
                layout
                className={`rounded-lg border border-border/50 ${CARDS_UNIFIED_BACKGROUNDS.fieldItem} overflow-hidden cursor-pointer ${CARDS_UNIFIED_BACKGROUNDS.fieldItemHover} transition-colors`}
                onClick={() => setExpandedTask(isExpanded ? null : task.id)}
              >
                <div className="flex items-center gap-2.5 p-2">
                  <StatusIcon 
                    className={CARDS_UNIFIED_ICONS.field.iconClass + ' flex-shrink-0'} 
                    strokeWidth={CARDS_UNIFIED_ICONS.field.iconStrokeWidth}
                    style={{ color: config.color }} 
                  />
                  <div className="flex-1 min-w-0">
                    <p className={`${CARDS_UNIFIED_TYPOGRAPHY.value} text-foreground truncate`}>{task.title}</p>
                    {task.category && (
                      <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>{task.category}</span>
                    )}
                  </div>
                  {task.priority && task.priority >= 4 && (
                    <Badge variant="warning" className="text-[10px] h-5">High</Badge>
                  )}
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
                        {task.description && (
                          <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>{task.description}</p>
                        )}
                        {task.outcome && (
                          <div>
                            <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} font-medium text-foreground`}>Outcome: </span>
                            <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>{task.outcome}</span>
                          </div>
                        )}
                        <div className={`flex items-center gap-2 ${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>
                          <span>Created {formatDistanceToNow(new Date(task.created_at), { addSuffix: true })}</span>
                          {task.completed_at && (
                            <span>· Done {formatDistanceToNow(new Date(task.completed_at), { addSuffix: true })}</span>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })
        )}
      </div>

      {/* Cards Unified Footer */}
      <div className={`mt-auto px-3 py-2 ${CARDS_UNIFIED_BACKGROUNDS.headerFooter} ${CARDS_UNIFIED_SHADOWS.footer} flex items-center justify-between`}>
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: agentColor }} />
          <span className={`${CARDS_UNIFIED_TYPOGRAPHY.footerStatus} text-foreground`}>
            {tasksActive} active
          </span>
        </div>
        {tasks.length > 5 && (
          <button
            onClick={() => setShowAll(!showAll)}
            className={`${CARDS_UNIFIED_TYPOGRAPHY.footerStatus} text-primary hover:text-primary/80 transition-colors`}
          >
            {showAll ? 'Show less' : `All ${tasks.length}`}
          </button>
        )}
      </div>
    </UnifiedCard>
  );
}
