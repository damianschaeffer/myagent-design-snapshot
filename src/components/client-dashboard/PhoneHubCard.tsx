import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Phone, ChevronUp, PhoneCall, PhoneOff, PhoneMissed, Clock, ChevronRight, Settings as SettingsIcon, List, Mail, MessageSquare, FileText, Play, Mic, Check, AlertCircle, Loader2, BarChart3, Lightbulb, Brain, TrendingUp, Sparkles, Target, Zap, User } from 'lucide-react';
import {
  getAgentBubbleStyle,
  getUserBubbleStyle,
} from '@/config/cardsUnified';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { motion, AnimatePresence } from 'framer-motion';
import { UnifiedCard } from '@/components/ui/UnifiedCard';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import PhoneConfigurationTab, { getDefaultPhoneConfig, type PhoneRoutingConfig } from '@/components/admin/PhoneConfigurationTab';
import {
  CARDS_UNIFIED_TYPOGRAPHY,
  CARDS_UNIFIED_BACKGROUNDS,
  CARDS_UNIFIED_SHADOWS,
  CARDS_UNIFIED_ICONS,
  buildHeaderClasses,
} from '@/config/cardsUnified';

// No demo data — calls are fetched from the DB only

// ─── Types ────────────────────────────────────────────────────────────────────
type CallStatus = 'completed' | 'no-answer' | 'failed' | 'ringing' | 'in-progress';

interface CallRecord {
  id: string;
  caller_name: string;
  caller_phone: string;
  caller_email: string | null;
  status: CallStatus | string;
  disposition: string | null;
  duration_seconds: number;
  started_at: string;
  ended_at: string | null;
  ai_summary: string | null;
  caller_reason: string | null;
  captured_data: Record<string, unknown> | null;
  transcript: { role: string; text: string }[] | null;
  recording_url: string | null;
  direction: string;
}

interface PhoneHubCardProps {
  onClose?: () => void;
  agentColor?: string;
  agentName?: string;
  agentAvatarUrl?: string;
  defaultTab?: 'calls' | 'settings';
  /** User's dedicated assigned phone number */
  assignedPhoneNumber?: string;
  /** DB-backed phone config — when provided, overrides local default */
  phoneConfig?: import('@/components/admin/PhoneConfigurationTab').PhoneRoutingConfig;
  /** Callback when config changes (for DB persistence) */
  onPhoneConfigChange?: (config: import('@/components/admin/PhoneConfigurationTab').PhoneRoutingConfig) => void;
  /** Error message when config can't be saved */
  saveError?: string | null;
  /** Agent ID to fetch real calls from the calls table */
  agentId?: string | null;
  /** User ID for verification tracking */
  userId?: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function formatDuration(seconds: number): string {
  if (seconds === 0) return '—';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function StatusIcon({ status }: { status: string }) {
  if (status === 'completed') return <PhoneCall className="w-3.5 h-3.5 text-green-500" strokeWidth={2} />;
  if (status === 'no-answer' || status === 'missed') return <PhoneMissed className="w-3.5 h-3.5 text-amber-500" strokeWidth={2} />;
  return <PhoneOff className="w-3.5 h-3.5 text-red-500" strokeWidth={2} />;
}

function statusColor(status: string): string {
  if (status === 'completed') return '#16A34A';
  if (status === 'no-answer') return '#D97706';
  return '#DC2626';
}

// ─── Call Detail ──────────────────────────────────────────────────────────────
function CallDetail({ call, agentColor, agentName, agentAvatarUrl, onBack }: { call: CallRecord; agentColor: string; agentName: string; agentAvatarUrl?: string; onBack: () => void }) {
  const [showTranscript, setShowTranscript] = useState(false);
  const [playingAudio, setPlayingAudio] = useState(false);
  const [analysis, setAnalysis] = useState<any>(null);

  useEffect(() => {
    if (!call.session_id) return;
    supabase.from('call_analysis')
      .select('outcome, sentiment, topics_discussed, key_questions, pain_points, buying_signals, customer_type, items_learned')
      .eq('conversation_id', call.session_id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data }) => setAnalysis(data));
  }, [call.session_id]);

  const itemsLearned = (analysis?.items_learned || []).filter((l: any) => l?.learning);
  const mins = Math.floor(call.duration_seconds / 60);
  const secs = call.duration_seconds % 60;

  const proxyUrl = call.recording_url
    ? `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/recording-proxy?url=${encodeURIComponent(call.recording_url)}`
    : null;

  // Parse transcript robustly (same logic as CRMCalls)
  const transcriptEntries = Array.isArray(call.transcript)
    ? call.transcript.map((turn: any) => {
        const role = String(turn.role || '').toLowerCase();
        const isAgent = ['agent', 'model', 'assistant', 'ai', 'bot'].includes(role);
        const text = String(turn.text || turn.content || JSON.stringify(turn)).replace(/\*\*/g, '').trim();
        return { isAgent, text, timestamp: turn.timestamp };
      })
    : [];

  // Extract captured data fields for display
  const capturedEntries = Object.entries(call.captured_data || {});
  const hasDetails = call.ai_summary || call.caller_reason || call.caller_email || capturedEntries.length > 0 || transcriptEntries.length > 0 || proxyUrl;

  return (
    <motion.div
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 24 }}
      transition={{ duration: 0.22 }}
      className="flex flex-col h-full"
    >
      {/* Detail header */}
      <div className={`${buildHeaderClasses()} gap-2 px-3`}>
        <button onClick={onBack} className="h-7 w-7 rounded-md flex items-center justify-center hover:bg-muted/60 transition-colors" aria-label="Back">
          <ChevronRight className="w-4 h-4 rotate-180 text-muted-foreground" />
        </button>
        <div className="flex-1 min-w-0">
          <p className={`${CARDS_UNIFIED_TYPOGRAPHY.title} text-foreground truncate`}>{call.caller_name}</p>
          <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>{call.caller_phone}</p>
        </div>
        <div className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium"
          style={{ backgroundColor: `${statusColor(call.status)}20`, color: statusColor(call.status) }}>
          <StatusIcon status={call.status} />
          <span className="capitalize">{call.disposition || call.status}</span>
        </div>
      </div>

      {/* Detail body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {/* Stats row */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: 'Duration', value: call.duration_seconds > 0 ? `${mins}:${secs.toString().padStart(2,'0')}` : '—' },
            { label: 'Time', value: timeAgo(call.started_at) },
            { label: 'Direction', value: call.direction === 'inbound' ? '📞 Inbound' : '📤 Outbound' },
          ].map(({ label, value }) => (
            <div key={label} className="bg-muted/40 rounded-lg p-2 text-center">
              <p className={`${CARDS_UNIFIED_TYPOGRAPHY.title} text-foreground`}>{value}</p>
              <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>{label}</p>
            </div>
          ))}
        </div>

        {/* Contact info */}
        {(call.caller_email || call.caller_phone) && (
          <div className="rounded-lg border border-border/50 p-2.5 space-y-1.5">
            <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground uppercase tracking-wide`}>Contact Info</p>
            {call.caller_phone && (
              <div className="flex items-center gap-2">
                <Phone className="w-3 h-3 text-muted-foreground" />
                <span className={`${CARDS_UNIFIED_TYPOGRAPHY.value} text-foreground`}>{call.caller_phone}</span>
              </div>
            )}
            {call.caller_email && (
              <div className="flex items-center gap-2">
                <Mail className="w-3 h-3 text-muted-foreground" />
                <span className={`${CARDS_UNIFIED_TYPOGRAPHY.value} text-foreground`}>{call.caller_email}</span>
              </div>
            )}
          </div>
        )}

        {/* AI Summary */}
        {call.ai_summary && (
          <div className="rounded-lg border border-border/50 p-3" style={{ borderLeftWidth: 3, borderLeftColor: agentColor }}>
            <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground uppercase tracking-wide mb-1`}>AI Summary</p>
            <p className={`${CARDS_UNIFIED_TYPOGRAPHY.message} text-foreground leading-relaxed`}>{call.ai_summary}</p>
          </div>
        )}

        {/* Caller Reason */}
        {call.caller_reason && (
          <div className="rounded-lg border border-border/50 p-3" style={{ borderLeftWidth: 3, borderLeftColor: `${agentColor}80` }}>
            <div className="flex items-center gap-1.5 mb-1">
              <MessageSquare className="w-3 h-3" style={{ color: agentColor }} />
              <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground uppercase tracking-wide`}>Caller Reason</p>
            </div>
            <p className={`${CARDS_UNIFIED_TYPOGRAPHY.value} text-foreground`}>{call.caller_reason}</p>
          </div>
        )}

        {/* Captured Data */}
        {capturedEntries.length > 0 && (
          <div className="rounded-lg border border-border/50 p-3">
            <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground uppercase tracking-wide mb-1.5`}>Captured Data</p>
            <div className="space-y-1.5">
              {capturedEntries.map(([key, val]) => (
                <div key={key} className="flex items-start gap-2 py-0.5">
                  <Check className="w-3 h-3 mt-0.5 text-green-500 flex-shrink-0" />
                  <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground capitalize min-w-[80px]`}>{key.replace(/_/g, ' ')}</span>
                  <span className={`${CARDS_UNIFIED_TYPOGRAPHY.value} text-foreground`}>
                    {Array.isArray(val) ? (val as string[]).join(', ') : String(val)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Items Learned */}
        {itemsLearned.length > 0 && (
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 space-y-2">
            <div className="flex items-center gap-1.5 mb-1">
              <Lightbulb className="w-3.5 h-3.5 text-emerald-400" />
              <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-emerald-400 uppercase tracking-wide`}>Items Learned</p>
            </div>
            {itemsLearned.map((item: any, i: number) => (
              <div key={i} className="flex items-start gap-2">
                <Zap className="w-3 h-3 text-emerald-400 mt-0.5 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className={`${CARDS_UNIFIED_TYPOGRAPHY.value} text-foreground`}>{item.learning}</p>
                  <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground mt-0.5`}>
                    {item.trigger === 'nudge' ? '💬 From nudge' : item.trigger === 'takeover' ? '🔴 From takeover' : '📊 Pattern'} — {item.what_happened}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Call Insights */}
        {analysis && (
          <div className="rounded-lg border border-border/50 p-3 space-y-2.5">
            <div className="flex items-center gap-1.5 mb-1">
              <Brain className="w-3.5 h-3.5" style={{ color: '#6366F1' }} />
              <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground uppercase tracking-wide`}>Call Insights</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {analysis.sentiment && (
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium`}
                  style={{ backgroundColor: analysis.sentiment === 'positive' ? '#10B98115' : analysis.sentiment === 'negative' ? '#EF444415' : '#94A3B815', color: analysis.sentiment === 'positive' ? '#10B981' : analysis.sentiment === 'negative' ? '#EF4444' : '#94A3B8' }}>
                  <Sparkles className="w-2.5 h-2.5" /> {analysis.sentiment}
                </span>
              )}
              {analysis.outcome && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-muted text-foreground">
                  <Target className="w-2.5 h-2.5" /> {analysis.outcome.replace(/_/g, ' ')}
                </span>
              )}
            </div>
            {analysis.topics_discussed?.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {analysis.topics_discussed.map((t: string, i: number) => (
                  <span key={i} className="px-1.5 py-0.5 rounded text-[10px] bg-muted text-foreground">{t}</span>
                ))}
              </div>
            )}
            {analysis.pain_points?.length > 0 && (
              <div className="space-y-0.5">
                {analysis.pain_points.map((p: string, i: number) => (
                  <div key={i} className="flex items-start gap-1.5">
                    <AlertCircle className="w-2.5 h-2.5 text-amber-400 mt-0.5 shrink-0" />
                    <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-foreground`}>{p}</span>
                  </div>
                ))}
              </div>
            )}
            {analysis.buying_signals?.length > 0 && (
              <div className="space-y-0.5">
                {analysis.buying_signals.map((s: string, i: number) => (
                  <div key={i} className="flex items-start gap-1.5">
                    <TrendingUp className="w-2.5 h-2.5 text-emerald-400 mt-0.5 shrink-0" />
                    <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-foreground`}>{s}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Recording — full audio player */}
        {proxyUrl && (
          <div className="rounded-lg border border-border/50 p-3">
            <div className="flex items-center gap-1.5 mb-2">
              <Mic className="w-3.5 h-3.5" style={{ color: agentColor }} />
              <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground uppercase tracking-wide`}>Call Recording</p>
            </div>
            <audio
              controls
              className="w-full h-8"
              src={proxyUrl}
              onPlay={() => setPlayingAudio(true)}
              onPause={() => setPlayingAudio(false)}
              onEnded={() => setPlayingAudio(false)}
            >
              Your browser does not support the audio element.
            </audio>
          </div>
        )}

        {/* Transcript */}
        {transcriptEntries.length > 0 && (
          <div className="rounded-lg border border-border/50 overflow-hidden">
            <button
              onClick={() => setShowTranscript(!showTranscript)}
              className="w-full flex items-center gap-2 px-3 py-2 hover:bg-muted/30 transition-colors"
            >
              <FileText className="w-3.5 h-3.5" style={{ color: agentColor }} />
              <span className={`${CARDS_UNIFIED_TYPOGRAPHY.value} text-foreground flex-1 text-left`}>
                Transcript
              </span>
              <ChevronRight className={`w-3.5 h-3.5 text-muted-foreground transition-transform ${showTranscript ? 'rotate-90' : ''}`} />
            </button>
            {showTranscript && (
              <div className="border-t border-border/30 p-3 space-y-2 max-h-[280px] overflow-y-auto">
                {transcriptEntries.map((entry, i) => (
                  <div key={i} className={`flex gap-2 ${entry.isAgent ? 'flex-row' : 'flex-row-reverse'}`}>
                    {/* Avatar */}
                    {entry.isAgent ? (
                      agentAvatarUrl ? (
                        <img src={agentAvatarUrl} alt={agentName} className="w-6 h-6 rounded-full object-cover flex-shrink-0" />
                      ) : (
                        <div className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: agentColor }}>
                          <span className="text-white text-[9px] font-semibold">{agentName[0]}</span>
                        </div>
                      )
                    ) : (
                      <div className="w-6 h-6 rounded-full bg-muted-foreground/60 flex items-center justify-center flex-shrink-0">
                        <span className="text-white text-[9px] font-semibold">{(call.caller_name || 'C')[0]}</span>
                      </div>
                    )}
                    {/* Bubble */}
                    <div className={`max-w-[80%] rounded-xl px-3 py-2 shadow-sm text-[11px] ${
                      entry.isAgent ? 'rounded-tl-sm border' : 'rounded-tr-sm bg-muted border border-border/60'
                    }`}
                      style={entry.isAgent ? getAgentBubbleStyle(agentColor) : getUserBubbleStyle(agentColor)}
                    >
                      <p className="font-medium text-[9px] text-muted-foreground mb-0.5">
                        {entry.isAgent ? agentName : (call.caller_name || 'Caller')}
                      </p>
                      <p>{entry.text || '—'}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Disposition badge */}
        {call.disposition && call.disposition !== call.status && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-muted/30">
            <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>Disposition:</span>
            <Badge variant="outline" className="text-[10px]" style={{ borderColor: agentColor, color: agentColor }}>
              {call.disposition}
            </Badge>
          </div>
        )}

        {/* Timestamps */}
        <div className="rounded-lg bg-muted/20 p-2.5 space-y-1">
          <div className="flex items-center justify-between">
            <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>Started</span>
            <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-foreground`}>
              {new Date(call.started_at).toLocaleDateString()} {new Date(call.started_at).toLocaleTimeString()}
            </span>
          </div>
          {call.ended_at && (
            <div className="flex items-center justify-between">
              <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>Ended</span>
              <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-foreground`}>
                {new Date(call.ended_at).toLocaleTimeString()}
              </span>
            </div>
          )}
        </div>

        {!hasDetails && (
          <p className={`${CARDS_UNIFIED_TYPOGRAPHY.subtitle} text-muted-foreground text-center py-4`}>No additional details available for this call.</p>
        )}
      </div>
    </motion.div>
  );
}

// ─── Insights Tab ─────────────────────────────────────────────────────────────
function InsightsTab({ agentId, agentColor }: { agentId?: string; agentColor: string }) {
  const [data, setData] = useState<any[]>([]);
  const [learnings, setLearnings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!agentId) { setLoading(false); return; }
    Promise.all([
      supabase.from('call_analysis')
        .select('outcome, sentiment, topics_discussed, pain_points, buying_signals, items_learned, created_at')
        .eq('agent_id', agentId)
        .order('created_at', { ascending: false })
        .limit(50),
      supabase.from('knowledge_suggestions')
        .select('title, content, category, confidence_score, ai_reasoning, created_at')
        .eq('agent_id', agentId)
        .eq('category', 'operator_correction')
        .order('created_at', { ascending: false })
        .limit(10),
    ]).then(([analysisRes, learningsRes]) => {
      setData(analysisRes.data || []);
      setLearnings(learningsRes.data || []);
      setLoading(false);
    });
  }, [agentId]);

  if (loading) return <div className="p-6 text-center"><Loader2 className="w-5 h-5 animate-spin mx-auto text-muted-foreground" /></div>;
  if (data.length === 0) return (
    <div className="p-4">
      <div className="flex flex-col items-center justify-center py-8 text-center">
        <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-3" style={{ backgroundColor: `${agentColor}15` }}>
          <BarChart3 className="w-6 h-6" style={{ color: agentColor }} />
        </div>
        <p className="text-sm font-semibold text-foreground mb-1">No call insights yet</p>
        <p className="text-xs text-muted-foreground max-w-[240px]">
          Insights will appear here after your agent handles calls.
        </p>
      </div>
    </div>
  );

  // Aggregate stats
  const sentimentCounts = { positive: 0, neutral: 0, negative: 0 };
  const outcomeCounts: Record<string, number> = {};
  const allTopics: Record<string, number> = {};
  const allPainPoints: Record<string, number> = {};
  const allItemsLearned: any[] = [];

  data.forEach((d: any) => {
    if (d.sentiment) sentimentCounts[d.sentiment as keyof typeof sentimentCounts]++;
    if (d.outcome) outcomeCounts[d.outcome] = (outcomeCounts[d.outcome] || 0) + 1;
    (d.topics_discussed || []).forEach((t: string) => { allTopics[t] = (allTopics[t] || 0) + 1; });
    (d.pain_points || []).forEach((p: string) => { allPainPoints[p] = (allPainPoints[p] || 0) + 1; });
    (d.items_learned || []).forEach((l: any) => { if (l?.learning) allItemsLearned.push(l); });
  });

  const topTopics = Object.entries(allTopics).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const topPainPoints = Object.entries(allPainPoints).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const total = data.length;

  return (
    <div className="p-3 space-y-3 overflow-y-auto max-h-[400px]">
      {/* Recent Items Learned */}
      {allItemsLearned.length > 0 && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 space-y-2">
          <div className="flex items-center gap-1.5">
            <Lightbulb className="w-3.5 h-3.5 text-emerald-400" />
            <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-emerald-400 uppercase tracking-wide`}>
              Recent Learnings ({allItemsLearned.length})
            </p>
          </div>
          {allItemsLearned.slice(0, 5).map((item: any, i: number) => (
            <div key={i} className="flex items-start gap-2">
              <Zap className="w-3 h-3 text-emerald-400 mt-0.5 shrink-0" />
              <p className={`${CARDS_UNIFIED_TYPOGRAPHY.value} text-foreground`}>{item.learning}</p>
            </div>
          ))}
        </div>
      )}

      {/* Sentiment Breakdown */}
      <div className="rounded-lg border border-border/50 p-3">
        <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground uppercase tracking-wide mb-2`}>
          Sentiment ({total} calls)
        </p>
        <div className="flex gap-2">
          {(['positive', 'neutral', 'negative'] as const).map(s => {
            const count = sentimentCounts[s];
            const pct = total > 0 ? Math.round((count / total) * 100) : 0;
            const color = s === 'positive' ? '#10B981' : s === 'negative' ? '#EF4444' : '#94A3B8';
            return (
              <div key={s} className="flex-1 text-center">
                <div className="h-2 rounded-full bg-muted mb-1 overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: color }} />
                </div>
                <p className="text-[10px] font-medium" style={{ color }}>{pct}% {s}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Outcomes */}
      {Object.keys(outcomeCounts).length > 0 && (
        <div className="rounded-lg border border-border/50 p-3">
          <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground uppercase tracking-wide mb-2`}>Outcomes</p>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(outcomeCounts).sort((a, b) => b[1] - a[1]).map(([outcome, count]) => (
              <span key={outcome} className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-muted text-foreground">
                {outcome.replace(/_/g, ' ')} ({count})
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Top Topics */}
      {topTopics.length > 0 && (
        <div className="rounded-lg border border-border/50 p-3">
          <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground uppercase tracking-wide mb-2`}>Top Topics</p>
          <div className="flex flex-wrap gap-1">
            {topTopics.map(([topic, count]) => (
              <span key={topic} className="px-1.5 py-0.5 rounded text-[10px] bg-muted text-foreground">{topic} ({count})</span>
            ))}
          </div>
        </div>
      )}

      {/* Common Pain Points */}
      {topPainPoints.length > 0 && (
        <div className="rounded-lg border border-border/50 p-3">
          <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground uppercase tracking-wide mb-2`}>Common Pain Points</p>
          <div className="space-y-1">
            {topPainPoints.map(([point, count]) => (
              <div key={point} className="flex items-start gap-1.5">
                <AlertCircle className="w-2.5 h-2.5 text-amber-400 mt-0.5 shrink-0" />
                <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-foreground`}>{point} ({count})</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export function PhoneHubCard({ onClose, agentColor = 'hsl(var(--foreground))', agentName = 'Agent', agentAvatarUrl, defaultTab = 'calls', assignedPhoneNumber, phoneConfig: externalConfig, onPhoneConfigChange, saveError, agentId, userId }: PhoneHubCardProps) {
  const [activeTab, setActiveTab] = useState<'calls' | 'insights' | 'settings'>(defaultTab as any);
  const [selectedCall, setSelectedCall] = useState<CallRecord | null>(null);
  const [localConfig, setLocalConfig] = useState<PhoneRoutingConfig>(getDefaultPhoneConfig());
  const [showSaved, setShowSaved] = useState(false);
  const [showSettings, setShowSettings] = useState(defaultTab === 'settings');
  const isFirstRender = useRef(true);

  // ─── Fetch real calls from DB ──────────────────────────────────────
  const [liveCalls, setLiveCalls] = useState<CallRecord[] | null>(null);
  const [callsLoading, setCallsLoading] = useState(false);

  useEffect(() => {
    if (!agentId) { setLiveCalls(null); return; }
    setCallsLoading(true);
    const fetchCalls = async () => {
      const { data, error } = await supabase
        .from('calls')
        .select('*')
        .eq('agent_id', agentId)
        .order('started_at', { ascending: false })
        .limit(20);

      if (!error && data && data.length > 0) {
        setLiveCalls(data.map((c: any) => ({
          id: c.id,
          caller_name: c.caller_name || 'Unknown',
          caller_phone: c.caller_phone || '',
          caller_email: c.caller_email || null,
          status: c.status,
          disposition: c.disposition || null,
          duration_seconds: c.duration_seconds || 0,
          started_at: c.started_at,
          ended_at: c.ended_at || null,
          ai_summary: c.ai_summary || null,
          caller_reason: c.caller_reason || null,
          captured_data: c.captured_data as Record<string, unknown> || null,
          transcript: Array.isArray(c.transcript) ? c.transcript : null,
          recording_url: c.recording_url || null,
          direction: c.direction || 'inbound',
        })));
      } else {
        setLiveCalls(null);
      }
      setCallsLoading(false);
    };
    fetchCalls();

    // Realtime subscription for new/updated calls
    const channel = supabase
      .channel('phone-hub-calls')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'calls', filter: `agent_id=eq.${agentId}` }, () => {
        fetchCalls();
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [agentId]);

  const displayCalls = liveCalls ?? [];

  // Use external (DB-backed) config if provided, otherwise local
  const phoneConfig = externalConfig ?? localConfig;
  const setPhoneConfig = onPhoneConfigChange ?? setLocalConfig;

  // Auto-save indicator on config changes
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    setShowSaved(true);
    toast.success('Settings saved', { duration: 1500 });
    const t = setTimeout(() => setShowSaved(false), 2000);
    return () => clearTimeout(t);
  }, [phoneConfig]);

  const PRIMARY_BLUE = '#2563EB';

  return (
    <>
      <motion.div
        initial={{ opacity: 0, height: 0 }}
        animate={{ opacity: 1, height: 'auto' }}
        exit={{ opacity: 0, height: 0 }}
        transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
        className="overflow-hidden"
      >
        <UnifiedCard animated animationDelay={0} hoverable={false} topBorderColor={PRIMARY_BLUE} className="overflow-hidden p-0">
          {/* Card Header */}
          <div className={`px-3 py-2 ${CARDS_UNIFIED_BACKGROUNDS.headerFooter} ${CARDS_UNIFIED_SHADOWS.header} flex items-center justify-between gap-2`}>
            <div className="flex items-center gap-2">
              <div className={CARDS_UNIFIED_ICONS.header.containerClass} style={{ backgroundColor: PRIMARY_BLUE }}>
                <Phone className={CARDS_UNIFIED_ICONS.header.iconClass} strokeWidth={CARDS_UNIFIED_ICONS.header.iconStrokeWidth} />
              </div>
              <div>
                <h3 className={`${CARDS_UNIFIED_TYPOGRAPHY.title} text-foreground`}>Call Answering</h3>
                <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>
                  {callsLoading ? 'Loading calls…' : `${displayCalls.length} recent calls`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setShowSettings(true)}
                className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors hover:opacity-80"
                style={{ backgroundColor: PRIMARY_BLUE }}
              >
                <SettingsIcon className="w-4 h-4 text-white" />
              </button>
              {onClose && (
                <button onClick={onClose} className="p-0.5 hover:bg-muted/50 rounded-md transition-colors" aria-label="Close">
                  <ChevronUp className="w-4 h-4 text-muted-foreground" />
                </button>
              )}
            </div>
          </div>

          {/* Tab Navigation — Calls + Insights */}
          <div className="w-full border-b border-border/30 flex h-9">
            <button
              onClick={() => setActiveTab('calls')}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 text-[11px] font-medium transition-colors ${
                activeTab === 'calls' ? 'text-foreground border-b-2 border-current' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <List className="w-3.5 h-3.5" strokeWidth={2} />
              Calls
            </button>
            <button
              onClick={() => setActiveTab('insights')}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 text-[11px] font-medium transition-colors ${
                activeTab === 'insights' ? 'text-foreground border-b-2 border-current' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" strokeWidth={2} />
              Insights
            </button>
          </div>

          {/* Calls Content */}
          {activeTab === 'calls' && (
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key="calls" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} className="overflow-hidden">
                <AnimatePresence mode="wait" initial={false}>
                  {selectedCall ? (
                    <CallDetail key="detail" call={selectedCall} agentColor={agentColor} agentName={agentName} agentAvatarUrl={agentAvatarUrl} onBack={() => setSelectedCall(null)} />
                  ) : callsLoading ? (
                    <div className="flex items-center justify-center py-8 gap-2 text-muted-foreground">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span className="text-xs">Loading calls…</span>
                    </div>
                  ) : displayCalls.length === 0 ? (
                    <div className="text-center py-8 px-4">
                      <Phone className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
                      <p className="text-xs text-muted-foreground">No calls yet. Make a test call to see it appear here!</p>
                    </div>
                  ) : (
                    <motion.div key="list" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} className="divide-y divide-border/30">
                      {displayCalls.map((call, i) => (
                        <motion.button
                          key={call.id}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.04 }}
                          onClick={() => setSelectedCall(call as unknown as CallRecord)}
                          className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-muted/30 transition-colors text-left"
                        >
                          <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${statusColor(call.status)}15` }}>
                            <StatusIcon status={call.status} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className={`${CARDS_UNIFIED_TYPOGRAPHY.value} text-foreground truncate`}>
                              {call.caller_name}{call.caller_name !== 'Unknown' && call.caller_phone ? '' : ` · ${call.caller_phone}`}
                            </p>
                            <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground truncate`}>
                              {call.caller_reason || call.ai_summary || call.disposition || call.caller_phone || '—'}
                            </p>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>{timeAgo(call.started_at)}</p>
                            <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground flex items-center justify-end gap-0.5`}>
                              <Clock className="w-2.5 h-2.5" />{formatDuration(call.duration_seconds)}
                            </p>
                          </div>
                          <ChevronRight className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
                        </motion.button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            </AnimatePresence>
          )}

          {/* Insights Content */}
          {activeTab === 'insights' && (
            <InsightsTab agentId={agentId} agentColor={agentColor} />
          )}

          {/* Footer */}
          <div className={`px-3 py-1.5 ${CARDS_UNIFIED_BACKGROUNDS.headerFooter} ${CARDS_UNIFIED_SHADOWS.footer}`}>
            <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>
              {activeTab === 'calls' ? 'Tap any call to view full details, transcript & AI summary' : 'Insights are generated from call analysis data'}
            </p>
          </div>
        </UnifiedCard>
      </motion.div>

      {/* Settings Dialog */}
      <Dialog open={showSettings} onOpenChange={setShowSettings}>
        <DialogContent className="max-w-sm max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-sm flex items-center gap-2">
              <SettingsIcon className="w-4 h-4" /> Call Answering Settings
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            {saveError && (
              <div className="px-3 py-2 rounded-lg bg-destructive/10 border border-destructive/30 text-destructive text-xs font-medium flex items-center gap-2">
                <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                {saveError}
              </div>
            )}
            <PhoneConfigurationTab config={phoneConfig} onChange={setPhoneConfig} assignedPhoneNumber={assignedPhoneNumber} userId={userId} agentId={agentId} />
            {showSaved && (
              <span className="flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400 animate-in fade-in justify-center py-1">
                <Check className="w-3 h-3" /> Settings saved
              </span>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
