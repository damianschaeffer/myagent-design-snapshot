import { useEffect, useState } from "react";
import { CallData } from "@/pages/CallHandling";
import {
  Play, FileText, BarChart3, Clock, Phone, User,
  Mail, MessageSquare, Calendar, Tag, ChevronRight, CheckCircle,
  Lightbulb, Brain, TrendingUp, AlertCircle, Sparkles, Target, Zap,
  Headphones
} from "lucide-react";
import { UnifiedCard, UnifiedCardTitle, UnifiedCardSubtitle, UnifiedCardContent } from "@/components/ui/UnifiedCard";
import { CallRecordingPlayer } from "./CallRecordingPlayer";
import {
  CARDS_UNIFIED_TYPOGRAPHY,
  CARDS_UNIFIED_ICONS,
  buildHeaderClasses,
  buildFieldItemClasses,
} from "@/config/cardsUnified";
import { supabase } from "@/integrations/supabase/client";

interface PostCallReportProps {
  call: CallData;
}

interface CallAnalysis {
  id: string;
  outcome: string | null;
  sentiment: string | null;
  topics_discussed: string[] | null;
  key_questions: string[] | null;
  objections: string[] | null;
  successful_patterns: string[] | null;
  customer_type: string | null;
  pain_points: string[] | null;
  buying_signals: string[] | null;
  items_learned: Array<{
    trigger: string;
    what_happened: string;
    learning: string;
    confidence: number;
    category: string;
  }> | null;
}

const AGENT_COLOR = '#3B82F6';

const sentimentConfig: Record<string, { color: string; bg: string; label: string }> = {
  positive: { color: '#10B981', bg: '#10B98115', label: 'Positive' },
  neutral: { color: '#94A3B8', bg: '#94A3B815', label: 'Neutral' },
  negative: { color: '#EF4444', bg: '#EF444415', label: 'Negative' },
};

const outcomeConfig: Record<string, { color: string; label: string }> = {
  booked: { color: '#10B981', label: 'Booked' },
  callback: { color: '#F59E0B', label: 'Callback Requested' },
  not_interested: { color: '#EF4444', label: 'Not Interested' },
  info_only: { color: '#6366F1', label: 'Info Only' },
  transferred: { color: '#8B5CF6', label: 'Transferred' },
  voicemail: { color: '#94A3B8', label: 'Voicemail' },
};

const triggerConfig: Record<string, { color: string; label: string; icon: any }> = {
  nudge: { color: '#F59E0B', label: 'From nudge', icon: MessageSquare },
  takeover: { color: '#EF4444', label: 'From takeover', icon: AlertCircle },
  pattern: { color: '#6366F1', label: 'Pattern detected', icon: TrendingUp },
};

export const PostCallReport = ({ call }: PostCallReportProps) => {
  const [analysis, setAnalysis] = useState<CallAnalysis | null>(null);
  const [loading, setLoading] = useState(true);

  const transcript = (call.transcript || []) as Array<{ role: string; text: string; timestamp?: string }>;
  const duration = call.duration_seconds || 0;
  const mins = Math.floor(duration / 60);
  const secs = duration % 60;
  const agentColor = call.agent?.primary_color || AGENT_COLOR;

  // Fetch call analysis on mount
  useEffect(() => {
    if (!call.session_id) { setLoading(false); return; }
    const fetchAnalysis = async () => {
      const { data } = await supabase
        .from('call_analysis')
        .select('id, outcome, sentiment, topics_discussed, key_questions, objections, successful_patterns, customer_type, pain_points, buying_signals, items_learned')
        .eq('conversation_id', call.session_id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      setAnalysis(data as CallAnalysis | null);
      setLoading(false);
    };
    fetchAnalysis();
    // Poll for analysis if it hasn't arrived yet (async processing)
    const timer = setTimeout(() => {
      if (!analysis) fetchAnalysis();
    }, 8000);
    return () => clearTimeout(timer);
  }, [call.session_id]);

  const itemsLearned = analysis?.items_learned?.filter(l => l.learning) || [];
  const sentiment = sentimentConfig[analysis?.sentiment || ''] || sentimentConfig.neutral;
  const outcome = outcomeConfig[analysis?.outcome || ''];

  return (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Post-Call Report</h2>
            <p className={`${CARDS_UNIFIED_TYPOGRAPHY.subtitle} text-muted-foreground`}>
              {call.caller_name || call.caller_phone || 'Unknown Caller'} •{' '}
              {new Date(call.started_at).toLocaleDateString()} at{' '}
              {new Date(call.started_at).toLocaleTimeString()}
            </p>
          </div>
          {call.disposition && (
            <span
              className={`px-2.5 py-1 rounded-md ${CARDS_UNIFIED_TYPOGRAPHY.message} font-medium`}
              style={{ backgroundColor: `${agentColor}15`, color: agentColor }}
            >
              {call.disposition}
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <MetaCard icon={Clock} label="Duration" value={`${mins}:${secs.toString().padStart(2, '0')}`} color={agentColor} />
          <MetaCard icon={Calendar} label="Date" value={new Date(call.started_at).toLocaleDateString()} color={agentColor} />
          <MetaCard icon={Phone} label="Phone" value={call.caller_phone || '—'} color={agentColor} />
          <MetaCard icon={Tag} label="Disposition" value={call.disposition || 'Not set'} color={agentColor} />
        </div>

        {/* ── Items Learned — HERO SECTION ──────────────────────── */}
        {itemsLearned.length > 0 && (
          <UnifiedCard topBorderColor="#10B981" hoverable={false} className="overflow-hidden p-0">
            <div className={buildHeaderClasses()}>
              <div className="flex items-center gap-2">
                <div className={CARDS_UNIFIED_ICONS.header.containerClass} style={{ backgroundColor: '#10B981' }}>
                  <Lightbulb className={CARDS_UNIFIED_ICONS.header.iconClass} strokeWidth={CARDS_UNIFIED_ICONS.header.iconStrokeWidth} />
                </div>
                <div>
                  <UnifiedCardTitle className={`${CARDS_UNIFIED_TYPOGRAPHY.title} mb-0`}>Items Learned</UnifiedCardTitle>
                  <UnifiedCardSubtitle className={`mb-0 ${CARDS_UNIFIED_TYPOGRAPHY.subtitle}`}>
                    {itemsLearned.length} new insight{itemsLearned.length !== 1 ? 's' : ''} from this call
                  </UnifiedCardSubtitle>
                </div>
              </div>
            </div>
            <UnifiedCardContent className="p-3 space-y-3">
              {itemsLearned.map((item, i) => {
                const trigger = triggerConfig[item.trigger] || triggerConfig.pattern;
                const TriggerIcon = trigger.icon;
                return (
                  <div key={i} className="rounded-lg bg-emerald-500/5 border border-emerald-500/20 p-3 space-y-2">
                    <div className="flex items-start gap-2">
                      <Zap className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                      <p className={`${CARDS_UNIFIED_TYPOGRAPHY.message} text-foreground font-medium leading-relaxed`}>
                        {item.learning}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 pl-6">
                      <span
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium"
                        style={{ backgroundColor: `${trigger.color}15`, color: trigger.color }}
                      >
                        <TriggerIcon className="w-3 h-3" />
                        {trigger.label}
                      </span>
                      <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>
                        {item.what_happened}
                      </span>
                    </div>
                  </div>
                );
              })}
            </UnifiedCardContent>
          </UnifiedCard>
        )}

        {/* ── Call Insights ────────────────────────────────────── */}
        {analysis && (
          <UnifiedCard topBorderColor="#6366F1" hoverable={false} className="overflow-hidden p-0">
            <div className={buildHeaderClasses()}>
              <div className="flex items-center gap-2">
                <div className={CARDS_UNIFIED_ICONS.header.containerClass} style={{ backgroundColor: '#6366F1' }}>
                  <Brain className={CARDS_UNIFIED_ICONS.header.iconClass} strokeWidth={CARDS_UNIFIED_ICONS.header.iconStrokeWidth} />
                </div>
                <div>
                  <UnifiedCardTitle className={`${CARDS_UNIFIED_TYPOGRAPHY.title} mb-0`}>Call Insights</UnifiedCardTitle>
                  <UnifiedCardSubtitle className={`mb-0 ${CARDS_UNIFIED_TYPOGRAPHY.subtitle}`}>AI-Powered Analysis</UnifiedCardSubtitle>
                </div>
              </div>
            </div>
            <UnifiedCardContent className="p-3 space-y-4">
              {/* Sentiment + Outcome row */}
              <div className="flex flex-wrap gap-2">
                <span
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium"
                  style={{ backgroundColor: sentiment.bg, color: sentiment.color }}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {sentiment.label} Sentiment
                </span>
                {outcome && (
                  <span
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium"
                    style={{ backgroundColor: `${outcome.color}15`, color: outcome.color }}
                  >
                    <Target className="w-3.5 h-3.5" />
                    {outcome.label}
                  </span>
                )}
                {analysis.customer_type && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-muted text-muted-foreground">
                    <User className="w-3.5 h-3.5" />
                    {analysis.customer_type}
                  </span>
                )}
              </div>

              {/* Topics */}
              {analysis.topics_discussed && analysis.topics_discussed.length > 0 && (
                <div>
                  <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground mb-1.5`}>Topics Discussed</p>
                  <div className="flex flex-wrap gap-1.5">
                    {analysis.topics_discussed.map((topic, i) => (
                      <span key={i} className="px-2 py-0.5 rounded-md bg-muted text-xs text-foreground">{topic}</span>
                    ))}
                  </div>
                </div>
              )}

              {/* Key Questions */}
              {analysis.key_questions && analysis.key_questions.length > 0 && (
                <div>
                  <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground mb-1.5`}>Key Questions Asked</p>
                  <ul className="space-y-1">
                    {analysis.key_questions.map((q, i) => (
                      <li key={i} className={`${CARDS_UNIFIED_TYPOGRAPHY.message} text-foreground flex gap-2`}>
                        <span className="text-indigo-400 shrink-0">?</span>
                        {q}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Pain Points + Buying Signals */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {analysis.pain_points && analysis.pain_points.length > 0 && (
                  <div>
                    <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground mb-1.5`}>Pain Points</p>
                    <ul className="space-y-1">
                      {analysis.pain_points.map((p, i) => (
                        <li key={i} className={`${CARDS_UNIFIED_TYPOGRAPHY.message} text-foreground flex gap-2`}>
                          <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                          {p}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {analysis.buying_signals && analysis.buying_signals.length > 0 && (
                  <div>
                    <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground mb-1.5`}>Buying Signals</p>
                    <ul className="space-y-1">
                      {analysis.buying_signals.map((s, i) => (
                        <li key={i} className={`${CARDS_UNIFIED_TYPOGRAPHY.message} text-foreground flex gap-2`}>
                          <TrendingUp className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                          {s}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </UnifiedCardContent>
          </UnifiedCard>
        )}

        {/* ── Call Recording Player ─────────────────────────────── */}
        {call.recording_url && (
          <UnifiedCard topBorderColor={agentColor} hoverable={false} className="overflow-hidden p-0">
            <div className={buildHeaderClasses()}>
              <div className="flex items-center gap-2">
                <div className={CARDS_UNIFIED_ICONS.header.containerClass} style={{ backgroundColor: agentColor }}>
                  <Headphones className={CARDS_UNIFIED_ICONS.header.iconClass} strokeWidth={CARDS_UNIFIED_ICONS.header.iconStrokeWidth} />
                </div>
                <div>
                  <UnifiedCardTitle className={`${CARDS_UNIFIED_TYPOGRAPHY.title} mb-0`}>Call Recording</UnifiedCardTitle>
                  <UnifiedCardSubtitle className={`mb-0 ${CARDS_UNIFIED_TYPOGRAPHY.subtitle}`}>
                    {call.recording_duration_seconds
                      ? `${Math.floor(call.recording_duration_seconds / 60)}:${String(call.recording_duration_seconds % 60).padStart(2, '0')}`
                      : 'Waveform + Transcript'}
                  </UnifiedCardSubtitle>
                </div>
              </div>
            </div>
            <UnifiedCardContent className="p-3">
              <CallRecordingPlayer
                src={`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/recording-proxy?url=${encodeURIComponent(call.recording_url)}`}
                transcript={call.transcript}
                callStartedAt={call.started_at}
                agentColor={agentColor}
              />
            </UnifiedCardContent>
          </UnifiedCard>
        )}

        {/* ── AI Summary ───────────────────────────────────────── */}
        <UnifiedCard topBorderColor={agentColor} hoverable={false} className="overflow-hidden p-0">
          <div className={buildHeaderClasses()}>
            <div className="flex items-center gap-2">
              <div className={CARDS_UNIFIED_ICONS.header.containerClass} style={{ backgroundColor: agentColor }}>
                <BarChart3 className={CARDS_UNIFIED_ICONS.header.iconClass} strokeWidth={CARDS_UNIFIED_ICONS.header.iconStrokeWidth} />
              </div>
              <div>
                <UnifiedCardTitle className={`${CARDS_UNIFIED_TYPOGRAPHY.title} mb-0`}>AI Summary</UnifiedCardTitle>
                <UnifiedCardSubtitle className={`mb-0 ${CARDS_UNIFIED_TYPOGRAPHY.subtitle}`}>Generated Analysis</UnifiedCardSubtitle>
              </div>
            </div>
          </div>
          <UnifiedCardContent className="p-3">
            <p className={`${CARDS_UNIFIED_TYPOGRAPHY.message} text-foreground leading-relaxed`}>
              {call.ai_summary || (loading ? 'Generating analysis...' : 'Summary will be generated after call analysis is complete.')}
            </p>
          </UnifiedCardContent>
        </UnifiedCard>

        {/* ── Captured Data ─────────────────────────────────────── */}
        <UnifiedCard topBorderColor={agentColor} hoverable={false} className="overflow-hidden p-0">
          <div className={buildHeaderClasses()}>
            <div className="flex items-center gap-2">
              <div className={CARDS_UNIFIED_ICONS.header.containerClass} style={{ backgroundColor: agentColor }}>
                <User className={CARDS_UNIFIED_ICONS.header.iconClass} strokeWidth={CARDS_UNIFIED_ICONS.header.iconStrokeWidth} />
              </div>
              <div>
                <UnifiedCardTitle className={`${CARDS_UNIFIED_TYPOGRAPHY.title} mb-0`}>Captured Data</UnifiedCardTitle>
                <UnifiedCardSubtitle className={`mb-0 ${CARDS_UNIFIED_TYPOGRAPHY.subtitle}`}>Information Gathered</UnifiedCardSubtitle>
              </div>
            </div>
          </div>
          <UnifiedCardContent className="p-2 space-y-1.5">
            <DataField icon={User} label="Name" value={call.caller_name} color={agentColor} />
            <DataField icon={Phone} label="Phone" value={call.caller_phone} color={agentColor} />
            <DataField icon={Mail} label="Email" value={call.caller_email} color={agentColor} />
            <DataField icon={MessageSquare} label="Reason" value={call.caller_reason} color={agentColor} />
            {Object.entries(call.captured_data || {}).map(([key, value]) => (
              <DataField key={key} icon={ChevronRight} label={key.replace(/_/g, ' ')} value={String(value)} color={agentColor} />
            ))}
          </UnifiedCardContent>
        </UnifiedCard>

        {/* ── Full Transcript ──────────────────────────────────── */}
        <UnifiedCard topBorderColor={agentColor} hoverable={false} className="overflow-hidden p-0">
          <div className={buildHeaderClasses()}>
            <div className="flex items-center gap-2 w-full">
              <div className={CARDS_UNIFIED_ICONS.header.containerClass} style={{ backgroundColor: agentColor }}>
                <FileText className={CARDS_UNIFIED_ICONS.header.iconClass} strokeWidth={CARDS_UNIFIED_ICONS.header.iconStrokeWidth} />
              </div>
              <div>
                <UnifiedCardTitle className={`${CARDS_UNIFIED_TYPOGRAPHY.title} mb-0`}>Full Transcript</UnifiedCardTitle>
                <UnifiedCardSubtitle className={`mb-0 ${CARDS_UNIFIED_TYPOGRAPHY.subtitle}`}>{transcript.length} messages</UnifiedCardSubtitle>
              </div>
            </div>
          </div>
          <UnifiedCardContent className="p-3">
            {transcript.length === 0 ? (
              <p className={`${CARDS_UNIFIED_TYPOGRAPHY.message} text-muted-foreground`}>No transcript available.</p>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {transcript.map((entry, i) => (
                  <div key={i} className="flex gap-2">
                    <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} font-medium w-16 shrink-0`} style={{ color: entry.role === 'agent' || entry.role === 'assistant' ? agentColor : undefined }}>
                      {entry.role === 'agent' || entry.role === 'assistant' ? (call.agent?.name || 'Agent') : 'Caller'}
                    </span>
                    <span className={`${CARDS_UNIFIED_TYPOGRAPHY.message} text-foreground`}>{entry.text}</span>
                    {entry.timestamp && (
                      <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground ml-auto shrink-0`}>
                        {new Date(entry.timestamp).toLocaleTimeString()}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </UnifiedCardContent>
        </UnifiedCard>
      </div>
    </div>
  );
};

const MetaCard = ({ icon: Icon, label, value, color }: { icon: any; label: string; value: string; color: string }) => (
  <UnifiedCard topBorderColor={color} hoverable={false} className="overflow-hidden p-0">
    <div className="p-3">
      <div className="flex items-center gap-1.5 mb-1">
        <Icon className={CARDS_UNIFIED_ICONS.field.iconClass} style={{ color }} strokeWidth={CARDS_UNIFIED_ICONS.field.iconStrokeWidth} />
        <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>{label}</span>
      </div>
      <p className={`${CARDS_UNIFIED_TYPOGRAPHY.title} text-foreground`}>{value}</p>
    </div>
  </UnifiedCard>
);

const DataField = ({ icon: Icon, label, value, color }: { icon: any; label: string; value?: string | null; color: string }) => (
  <div className={buildFieldItemClasses()}>
    <div className={CARDS_UNIFIED_ICONS.field.containerClass}>
      <Icon className={CARDS_UNIFIED_ICONS.field.iconClass} style={{ color }} strokeWidth={CARDS_UNIFIED_ICONS.field.iconStrokeWidth} />
    </div>
    <div className="flex-1 min-w-0">
      <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground capitalize`}>{label}</p>
      {value ? (
        <p className={`${CARDS_UNIFIED_TYPOGRAPHY.value} text-foreground truncate`}>{value}</p>
      ) : (
        <p className={`${CARDS_UNIFIED_TYPOGRAPHY.subtitle} italic text-muted-foreground/50`}>--</p>
      )}
    </div>
    {value && <CheckCircle className="w-4 h-4 text-green-500 shrink-0" />}
  </div>
);
