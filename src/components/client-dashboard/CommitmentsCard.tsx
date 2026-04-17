import { CheckCircle2, Clock, AlertTriangle, XCircle, ExternalLink, Shield, ChevronUp } from 'lucide-react';
import { UnifiedCard } from '@/components/ui/UnifiedCard';
import { formatDistanceToNow, isPast } from 'date-fns';
import {
  CARDS_UNIFIED_ICONS,
  CARDS_UNIFIED_TYPOGRAPHY,
  CARDS_UNIFIED_BACKGROUNDS,
  CARDS_UNIFIED_SHADOWS,
  CARDS_UNIFIED_LAYOUT,
} from '@/config/cardsUnified';
import type { ClientCommitment } from '@/hooks/useClientDashboard';

interface CommitmentsCardProps {
  commitments: ClientCommitment[];
  commitmentsActive: number;
  commitmentsOverdue: number;
  agentColor?: string;
  titleOverride?: string;
  trustScore?: number;
  onClose?: () => void;
}

export function CommitmentsCard({ commitments, commitmentsActive, commitmentsOverdue, agentColor = 'hsl(var(--primary))', titleOverride, trustScore, onClose }: CommitmentsCardProps) {
  const active = commitments.filter(c => c.status === 'active');
  const completed = commitments.filter(c => c.status === 'completed');

  return (
    <UnifiedCard animated animationDelay={0.4} hoverable={false} topBorderColor={agentColor} className="flex flex-col overflow-hidden p-0">
      {/* Cards Unified Header */}
      <div className={`${CARDS_UNIFIED_LAYOUT.headerHeight} px-3 ${CARDS_UNIFIED_BACKGROUNDS.headerFooter} ${CARDS_UNIFIED_SHADOWS.header} flex items-center justify-between`}>
        <div className="flex items-center gap-2">
          <div 
            className={CARDS_UNIFIED_ICONS.header.containerClass}
            style={{ backgroundColor: agentColor }}
          >
            <Shield className={CARDS_UNIFIED_ICONS.header.iconClass} strokeWidth={CARDS_UNIFIED_ICONS.header.iconStrokeWidth} />
          </div>
          <div>
            <h3 className={`${CARDS_UNIFIED_TYPOGRAPHY.title} text-foreground whitespace-nowrap`}>{titleOverride || 'Trust Items'}</h3>
            <p className={`${CARDS_UNIFIED_TYPOGRAPHY.subtitle} text-muted-foreground whitespace-nowrap`}>
              {trustScore !== undefined && <span className="font-bold">{trustScore}% trust · </span>}
              {commitmentsActive} active
              {commitmentsOverdue > 0 && (
                <span className="text-destructive"> · {commitmentsOverdue} overdue</span>
              )}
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
      <div className="flex-1 p-2 space-y-3 overflow-y-auto">
        {commitments.length === 0 ? (
          <div className="text-center py-6 text-muted-foreground text-sm">
            No commitments yet. Your agent tracks every promise made.
          </div>
        ) : (
          <>
            {/* Active commitments */}
            {active.length > 0 && (
              <div>
                <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} font-medium text-muted-foreground uppercase tracking-wider`}>Active</span>
                <div className="mt-1.5 space-y-1.5">
                  {active.map((c) => {
                    const isOverdue = c.due_by && isPast(new Date(c.due_by));
                    return (
                      <div key={c.id} className={`flex items-start gap-2.5 p-2 rounded-lg ${CARDS_UNIFIED_BACKGROUNDS.fieldItem} border border-border/30`}>
                        {isOverdue ? (
                          <AlertTriangle 
                            className={CARDS_UNIFIED_ICONS.field.iconClass + ' mt-0.5 flex-shrink-0'} 
                            strokeWidth={CARDS_UNIFIED_ICONS.field.iconStrokeWidth}
                            style={{ color: 'hsl(var(--destructive))' }} 
                          />
                        ) : (
                          <Clock 
                            className={CARDS_UNIFIED_ICONS.field.iconClass + ' mt-0.5 flex-shrink-0'} 
                            strokeWidth={CARDS_UNIFIED_ICONS.field.iconStrokeWidth}
                            style={{ color: agentColor }} 
                          />
                        )}
                        <div className="flex-1">
                          <p className={`${CARDS_UNIFIED_TYPOGRAPHY.value} text-foreground`}>{c.commitment_text}</p>
                          {c.due_by && (
                            <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} ${isOverdue ? 'text-destructive' : 'text-muted-foreground'}`}>
                              Due {formatDistanceToNow(new Date(c.due_by), { addSuffix: true })}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Completed commitments */}
            {completed.length > 0 && (
              <div>
                <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} font-medium text-muted-foreground uppercase tracking-wider`}>Delivered</span>
                <div className="mt-1.5 space-y-1.5">
                  {completed.slice(0, 5).map((c) => (
                    <div key={c.id} className={`flex items-start gap-2.5 p-2 rounded-lg bg-muted/20 border border-border/20`}>
                      <CheckCircle2 
                        className={CARDS_UNIFIED_ICONS.field.iconClass + ' mt-0.5 flex-shrink-0'} 
                        strokeWidth={CARDS_UNIFIED_ICONS.field.iconStrokeWidth}
                        style={{ color: 'hsl(var(--chart-2))' }} 
                      />
                      <div className="flex-1">
                        <p className={`${CARDS_UNIFIED_TYPOGRAPHY.value} text-foreground/80 line-through decoration-1`}>{c.commitment_text}</p>
                        {c.proof_text && (
                          <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground mt-0.5`}>✓ {c.proof_text}</p>
                        )}
                        {c.proof_links && c.proof_links.length > 0 && (
                          <div className="flex gap-1 mt-1">
                            {c.proof_links.map((link, i) => (
                              <a key={i} href={link} target="_blank" rel="noopener noreferrer" className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-primary flex items-center gap-0.5 hover:underline`}>
                                <ExternalLink className="w-3 h-3" />Evidence
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Cards Unified Footer */}
      <div className={`mt-auto px-3 py-2 ${CARDS_UNIFIED_BACKGROUNDS.headerFooter} ${CARDS_UNIFIED_SHADOWS.footer} flex items-center`}>
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: agentColor }} />
          <span className={`${CARDS_UNIFIED_TYPOGRAPHY.footerStatus} text-foreground`}>
            {completed.length}/{commitments.length} delivered
          </span>
        </div>
      </div>
    </UnifiedCard>
  );
}
