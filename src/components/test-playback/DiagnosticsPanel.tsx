// src/components/test-playback/DiagnosticsPanel.tsx
import { useState } from 'react';
import { TurnAnalysis, Recommendation } from '@/hooks/usePlaybackEngine';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Activity } from 'lucide-react';
import {
  CARDS_UNIFIED_LAYOUT,
  CARDS_UNIFIED_TYPOGRAPHY,
  CARDS_UNIFIED_SHADOWS,
  CARDS_UNIFIED_BACKGROUNDS,
  CARDS_UNIFIED_ICONS,
  buildHeaderClasses,
  buildFooterClasses,
} from '@/config/cardsUnified';

interface DiagnosticsPanelProps {
  qualityScore: number | null;
  completionScore: number | null;
  efficiencyScore: number | null;
  naturalnessScore: number | null;
  turnAnalysis: TurnAnalysis[];
  recommendations: Recommendation[];
  templateId: string;
  currentTurn: number;
  onTurnClick: (turn: number) => void;
  agentColor?: string;
}

// Score color helper
function getScoreColor(score: number | null): string {
  if (score === null) return '';
  if (score >= 75) return 'text-green-500';
  if (score >= 50) return 'text-amber-500';
  return 'text-red-500';
}

// Latency border color
function getLatencyColor(assessment: TurnAnalysis['latency_assessment']): string {
  if (assessment === 'good') return '#22c55e'; // green-500
  if (assessment === 'acceptable') return '#f59e0b'; // amber-500
  return '#ef4444'; // red-500
}

function getLatencyTextClass(assessment: TurnAnalysis['latency_assessment']): string {
  if (assessment === 'good') return 'text-green-500';
  if (assessment === 'acceptable') return 'text-amber-500';
  return 'text-red-500';
}

export function DiagnosticsPanel({
  qualityScore,
  completionScore,
  efficiencyScore,
  naturalnessScore,
  turnAnalysis,
  recommendations,
  templateId,
  currentTurn,
  onTurnClick,
  agentColor,
}: DiagnosticsPanelProps) {
  const [appliedRecs, setAppliedRecs] = useState<Set<number>>(new Set());

  const isEmpty = qualityScore === null && turnAnalysis.length === 0;

  const handleApplyChange = async (rec: Recommendation, index: number) => {
    try {
      const { error } = await (supabase as any).functions.invoke('voice-optimizer', {
        body: {
          action: 'apply_suggestion',
          template_id: templateId,
          change_type: rec.change_type,
          suggested_value: rec.suggested_value,
          field_key: rec.field_key,
        },
      });
      if (error) throw error;
      setAppliedRecs(prev => new Set(prev).add(index));
      toast.success('Change applied — new version created for testing');
    } catch (e: any) {
      toast.error(e.message || 'Failed to apply change');
    }
  };

  const totalItems = turnAnalysis.length + recommendations.length;

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className={buildHeaderClasses()}>
        <div
          className={`${CARDS_UNIFIED_ICONS.header.containerClass} shrink-0 mr-2.5`}
          style={{ backgroundColor: '#7c3aed' }}
        >
          <Activity className={CARDS_UNIFIED_ICONS.header.iconClass} strokeWidth={CARDS_UNIFIED_ICONS.header.iconStrokeWidth} />
        </div>
        <div className="flex flex-col min-w-0">
          <span className={CARDS_UNIFIED_TYPOGRAPHY.title}>Test Diagnostics</span>
          <span className={`${CARDS_UNIFIED_TYPOGRAPHY.subtitle} text-muted-foreground`}>Real-Time Analysis</span>
        </div>
      </div>

      {/* Scrollable Content */}
      <ScrollArea className="flex-1 overflow-hidden">
        <div className="p-2 space-y-2">
          {isEmpty ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3 px-4">
              <p className="text-sm text-muted-foreground text-center">
                Turn-by-turn analysis not yet available.
              </p>
              <p className="text-xs text-muted-foreground/60 text-center">
                Run grading to generate diagnostics.
              </p>
            </div>
          ) : (
            <>
              {/* Quality Score Card */}
              {qualityScore !== null && (
                <div className={`${CARDS_UNIFIED_BACKGROUNDS.fieldItem} rounded-lg p-2.5`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[13px] font-semibold">Quality Score</span>
                    <span className={`text-base font-bold ${getScoreColor(qualityScore)}`}>
                      {qualityScore}
                    </span>
                  </div>
                  <div className="flex gap-1">
                    {/* Completion — out of 40 */}
                    <div className="flex-1 bg-background rounded p-1 text-center">
                      <div className="text-[10px] text-muted-foreground">Completion</div>
                      <div className={`text-sm font-semibold ${getScoreColor(completionScore !== null ? (completionScore / 40) * 100 : null)}`}>
                        {completionScore ?? '—'}
                        <span className="text-[9px] text-muted-foreground font-normal">/40</span>
                      </div>
                    </div>
                    {/* Efficiency — out of 30 */}
                    <div className="flex-1 bg-background rounded p-1 text-center">
                      <div className="text-[10px] text-muted-foreground">Efficiency</div>
                      <div className={`text-sm font-semibold ${getScoreColor(efficiencyScore !== null ? (efficiencyScore / 30) * 100 : null)}`}>
                        {efficiencyScore ?? '—'}
                        <span className="text-[9px] text-muted-foreground font-normal">/30</span>
                      </div>
                    </div>
                    {/* Naturalness — out of 30 */}
                    <div className="flex-1 bg-background rounded p-1 text-center">
                      <div className="text-[10px] text-muted-foreground">Naturalness</div>
                      <div className={`text-sm font-semibold ${getScoreColor(naturalnessScore !== null ? (naturalnessScore / 30) * 100 : null)}`}>
                        {naturalnessScore ?? '—'}
                        <span className="text-[9px] text-muted-foreground font-normal">/30</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Turn-by-Turn Analysis */}
              {turnAnalysis.length > 0 && (
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground px-2 mt-2 mb-1">
                    Turn-by-Turn Analysis
                  </div>
                  <div className="space-y-1.5">
                    {turnAnalysis.map((ta) => {
                      const borderColor = getLatencyColor(ta.latency_assessment);
                      const latencyTextClass = getLatencyTextClass(ta.latency_assessment);
                      const isHighlighted = currentTurn === ta.turn;

                      return (
                        <div
                          key={ta.turn}
                          className={`${CARDS_UNIFIED_BACKGROUNDS.fieldItem} rounded-lg p-2 cursor-pointer transition-all ${
                            isHighlighted ? 'ring-1 ring-primary/40' : ''
                          }`}
                          style={{ borderLeft: `3px solid ${borderColor}` }}
                          onClick={() => onTurnClick(ta.turn)}
                        >
                          {/* Turn header */}
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[11px] font-semibold">
                              Turn {ta.turn} — {ta.speaker === 'agent' ? 'Agent' : 'Caller'}
                            </span>
                            <span className={`text-[10px] font-medium ${latencyTextClass}`}>
                              ⚡ {ta.latency_seconds.toFixed(1)}s
                            </span>
                          </div>

                          {/* Analysis body */}
                          <p className="text-[11px] text-muted-foreground leading-[1.4] mb-1.5">
                            {ta.analysis}
                          </p>

                          {/* Tags */}
                          {ta.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {ta.tags.map((tag, i) => {
                                // Determine tag type by assessment association
                                // Tags listed on good turns are good, slow turns are bad, acceptable are warn
                                const tagClass =
                                  ta.latency_assessment === 'good'
                                    ? 'bg-green-500/10 text-green-400'
                                    : ta.latency_assessment === 'acceptable'
                                    ? 'bg-amber-500/10 text-amber-400'
                                    : 'bg-red-500/10 text-red-400';

                                return (
                                  <span
                                    key={i}
                                    className={`text-[9px] px-1.5 py-0.5 rounded font-medium ${tagClass}`}
                                  >
                                    {tag}
                                  </span>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Recommendations */}
              {recommendations.length > 0 && (
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground px-2 mt-2 mb-1">
                    Recommendations
                  </div>
                  <div className="space-y-1.5">
                    {recommendations.map((rec, index) => {
                      const isApplied = appliedRecs.has(index);

                      return (
                        <div
                          key={index}
                          className="rounded-lg p-2.5"
                          style={{
                            background:
                              'linear-gradient(135deg, hsla(245,50%,20%,0.5), hsla(220,50%,20%,0.5))',
                            border: '1px solid hsla(245,50%,40%,0.3)',
                          }}
                        >
                          {/* Title */}
                          <div className="text-[11px] font-semibold text-indigo-300 mb-1">
                            💡 {rec.title}
                          </div>

                          {/* Description — field names bolded if wrapped in ** */}
                          <p
                            className="text-[11px] text-muted-foreground leading-[1.4] mb-1.5"
                            dangerouslySetInnerHTML={{
                              __html: rec.description.replace(
                                /\*\*(.+?)\*\*/g,
                                '<strong class="text-foreground">$1</strong>'
                              ),
                            }}
                          />

                          {/* Action buttons */}
                          <div className="flex gap-1 mt-1.5">
                            {isApplied ? (
                              <span className="text-[10px] text-green-400 font-medium px-2.5 py-1">
                                ✓ Applied
                              </span>
                            ) : (
                              <Button
                                size="sm"
                                className="text-[10px] px-2.5 py-1 h-auto bg-primary text-primary-foreground rounded"
                                onClick={() => handleApplyChange(rec, index)}
                              >
                                Apply Change
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-[10px] px-2.5 py-1 h-auto bg-muted/40 text-muted-foreground border border-border rounded"
                              onClick={() => {
                                /* dismiss — no-op for now, parent can handle */
                              }}
                            >
                              Dismiss
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </ScrollArea>

      {/* Footer */}
      <div className={buildFooterClasses()}>
        <span className={`${CARDS_UNIFIED_TYPOGRAPHY.footerStatus} text-muted-foreground`}>
          {totalItems} item{totalItems !== 1 ? 's' : ''} shown
        </span>
      </div>
    </div>
  );
}

export default DiagnosticsPanel;
