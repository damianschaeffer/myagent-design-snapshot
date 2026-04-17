import { useParams, Link } from 'react-router-dom';
import { useCallTemplate } from '@/hooks/useCallTemplate';
import { useTestCallRealtime, type TranscriptEntry } from '@/hooks/useTestCallRealtime';
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from '@/components/ui/resizable';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  ArrowLeft, CheckCircle, Circle, Loader2, Phone, PhoneOff,
  MessageSquare, BarChart3, Clock, Sparkles, TrendingUp,
} from 'lucide-react';
import { useEffect, useRef } from 'react';

// ─── Status indicator ─────────────────────────────────────────────────────
const STATUS_CONFIG: Record<string, { label: string; color: string; icon: any }> = {
  loading: { label: 'Loading...', color: 'text-slate-400', icon: Loader2 },
  ringing: { label: 'Ringing...', color: 'text-yellow-400', icon: Phone },
  in_progress: { label: 'Call in Progress', color: 'text-green-400', icon: MessageSquare },
  grading: { label: 'Grading...', color: 'text-blue-400', icon: Sparkles },
  complete: { label: 'Complete', color: 'text-emerald-400', icon: CheckCircle },
  failed: { label: 'Call Failed', color: 'text-red-400', icon: PhoneOff },
};

function CallStatus({ status }: { status: string }) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.loading;
  const Icon = config.icon;
  return (
    <Badge variant="outline" className={`gap-1.5 ${config.color} border-current/20`}>
      <Icon className={`h-3 w-3 ${status === 'loading' || status === 'ringing' ? 'animate-pulse' : ''}`} />
      {config.label}
    </Badge>
  );
}

// ─── Left Panel: Context Fields ───────────────────────────────────────────
function ContextFieldsPanel({
  fields,
  capturedFields,
}: {
  fields: Array<{ field_key: string; field_label: string; question_prompt: string | null; is_required: boolean; icon_name: string | null }>;
  capturedFields: Record<string, unknown>;
}) {
  return (
    <div className="h-full flex flex-col">
      <div className="px-4 py-3 border-b border-slate-700/60">
        <h3 className="text-sm font-semibold text-slate-300">Context Fields</h3>
        <p className="text-xs text-muted-foreground mt-0.5">
          {Object.keys(capturedFields).length} / {fields.length} captured
        </p>
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {fields.map((field) => {
          const value = capturedFields[field.field_key];
          const captured = value !== undefined && value !== null && value !== '';
          return (
            <div
              key={field.field_key}
              className={`rounded-lg border p-3 transition-all duration-500 ${
                captured
                  ? 'border-emerald-500/40 bg-emerald-500/5'
                  : 'border-slate-700/40 bg-slate-800/30 opacity-60'
              }`}
            >
              <div className="flex items-center gap-2">
                {captured ? (
                  <CheckCircle className="h-4 w-4 text-emerald-400 shrink-0" />
                ) : (
                  <Circle className="h-4 w-4 text-slate-600 shrink-0" />
                )}
                <span className={`text-sm font-medium ${captured ? 'text-slate-200' : 'text-slate-500'}`}>
                  {field.field_label}
                </span>
                {field.is_required && !captured && (
                  <span className="text-[10px] text-yellow-500/70 ml-auto">Required</span>
                )}
              </div>
              {captured && (
                <p className="text-xs text-emerald-300/80 mt-1 pl-6 animate-in fade-in duration-500">
                  {String(value)}
                </p>
              )}
              {!captured && field.question_prompt && (
                <p className="text-[11px] text-slate-600 mt-1 pl-6 italic">
                  {field.question_prompt}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Middle Panel: Live Transcript ────────────────────────────────────────
function TranscriptPanel({
  transcript,
  status,
  startTime,
}: {
  transcript: TranscriptEntry[];
  status: string;
  startTime: string | null;
}) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcript.length]);

  const formatRelativeTime = (timestampMs: number) => {
    if (!startTime) return '';
    const startMs = new Date(startTime).getTime();
    const elapsed = Math.max(0, Math.floor((timestampMs - startMs) / 1000));
    const min = Math.floor(elapsed / 60);
    const sec = elapsed % 60;
    return `${min}:${String(sec).padStart(2, '0')}`;
  };

  return (
    <div className="h-full flex flex-col">
      <div className="px-4 py-3 border-b border-slate-700/60">
        <h3 className="text-sm font-semibold text-slate-300">Live Transcript</h3>
        <p className="text-xs text-muted-foreground mt-0.5">{transcript.length} messages</p>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {status === 'ringing' && transcript.length === 0 && (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <Phone className="h-8 w-8 text-yellow-400 mx-auto mb-2 animate-pulse" />
              <p className="text-sm text-muted-foreground">Connecting call...</p>
            </div>
          </div>
        )}
        {status === 'in_progress' && transcript.length === 0 && (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <MessageSquare className="h-8 w-8 text-slate-500 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Waiting for audio...</p>
            </div>
          </div>
        )}
        {transcript.map((entry) => (
          <div
            key={entry.id}
            className={`flex ${entry.speaker === 'agent' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[80%] rounded-xl px-3 py-2 animate-in fade-in slide-in-from-bottom-2 duration-300 ${
                entry.speaker === 'agent'
                  ? 'bg-blue-600/20 border border-blue-500/30 text-blue-100'
                  : 'bg-slate-700/40 border border-slate-600/30 text-slate-200'
              }`}
            >
              <div className="flex items-center gap-2 mb-0.5">
                <span className="text-[10px] font-medium uppercase tracking-wider opacity-60">
                  {entry.speaker === 'agent' ? 'Agent' : 'Caller'}
                </span>
                <span className="text-[10px] opacity-40">
                  {formatRelativeTime(entry.timestamp_ms)}
                </span>
              </div>
              <p className="text-sm leading-relaxed">{entry.text}</p>
            </div>
          </div>
        ))}
        {(status === 'grading' || status === 'complete') && transcript.length > 0 && (
          <div className="flex justify-center py-2">
            <Badge variant="outline" className="text-xs text-muted-foreground">
              <PhoneOff className="h-3 w-3 mr-1" /> Call ended
            </Badge>
          </div>
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}

// ─── Right Panel: Live Scoring ────────────────────────────────────────────
function ScoringPanel({
  testRun,
}: {
  testRun: {
    status: string;
    fields_captured: number;
    fields_total: number;
    completion_rate: number;
    quality_score: number | null;
    naturalness_score: number | null;
    conversion_score: number | null;
    total_duration_seconds: number | null;
    created_at: string | null;
  };
}) {
  const isScored = testRun.status === 'complete';
  const isGrading = testRun.status === 'grading';

  return (
    <div className="h-full flex flex-col">
      <div className="px-4 py-3 border-b border-slate-700/60">
        <h3 className="text-sm font-semibold text-slate-300">Live Scoring</h3>
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {/* Completion */}
        <Card className="p-3 border-slate-700/60 bg-slate-900/50">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-400">Completion</span>
            <span className="text-lg font-bold text-slate-200">
              {testRun.fields_captured}/{testRun.fields_total}
            </span>
          </div>
          <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all duration-700 ease-out"
              style={{ width: `${Math.min(100, (testRun.completion_rate || 0) * 100)}%` }}
            />
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">
            {Math.round((testRun.completion_rate || 0) * 100)}% of required fields
          </p>
        </Card>

        {/* Duration */}
        <Card className="p-3 border-slate-700/60 bg-slate-900/50">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-slate-400" />
            <span className="text-xs font-medium text-slate-400">Duration</span>
          </div>
          <p className="text-lg font-bold text-slate-200 mt-1">
            {testRun.total_duration_seconds != null
              ? `${Math.floor(testRun.total_duration_seconds / 60)}:${String(testRun.total_duration_seconds % 60).padStart(2, '0')}`
              : <LiveClock startTime={testRun.created_at} status={testRun.status} />}
          </p>
        </Card>

        {/* Quality Score */}
        <ScoreCard
          label="Quality Score"
          value={testRun.quality_score}
          max={100}
          suffix="%"
          icon={Sparkles}
          isGrading={isGrading}
          isScored={isScored}
          color="text-yellow-400"
        />

        {/* Naturalness */}
        <ScoreCard
          label="Naturalness"
          value={testRun.naturalness_score}
          max={10}
          suffix="/10"
          icon={TrendingUp}
          isGrading={isGrading}
          isScored={isScored}
          color="text-blue-400"
        />

        {/* Conversion */}
        <ScoreCard
          label="Conversion"
          value={testRun.conversion_score != null ? Math.round(testRun.conversion_score * 100) : null}
          max={100}
          suffix="%"
          icon={BarChart3}
          isGrading={isGrading}
          isScored={isScored}
          color="text-emerald-400"
        />
      </div>
    </div>
  );
}

function ScoreCard({
  label, value, max, suffix, icon: Icon, isGrading, isScored, color,
}: {
  label: string; value: number | null; max: number; suffix: string;
  icon: any; isGrading: boolean; isScored: boolean; color: string;
}) {
  return (
    <Card className="p-3 border-slate-700/60 bg-slate-900/50">
      <div className="flex items-center gap-2">
        <Icon className={`h-4 w-4 ${color}`} />
        <span className="text-xs font-medium text-slate-400">{label}</span>
      </div>
      <div className="mt-1">
        {value != null ? (
          <p className={`text-lg font-bold text-slate-200 animate-in fade-in duration-500`}>
            {value}{suffix}
          </p>
        ) : isGrading ? (
          <div className="flex items-center gap-2 mt-1">
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            <span className="text-sm text-muted-foreground">Grading...</span>
          </div>
        ) : (
          <p className="text-sm text-slate-600 mt-1">Pending</p>
        )}
      </div>
    </Card>
  );
}

function LiveClock({ startTime, status }: { startTime: string | null; status: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!startTime || !['ringing', 'in_progress'].includes(status)) return;
    const start = new Date(startTime).getTime();
    const tick = () => {
      if (!ref.current) return;
      const elapsed = Math.floor((Date.now() - start) / 1000);
      const min = Math.floor(elapsed / 60);
      const sec = elapsed % 60;
      ref.current.textContent = `${min}:${String(sec).padStart(2, '0')}`;
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [startTime, status]);

  return <span ref={ref}>0:00</span>;
}

// ─── Main Observer ────────────────────────────────────────────────────────
export default function TestCallObserver() {
  const { slug, runId } = useParams<{ slug: string; runId: string }>();
  const { template, loading: templateLoading } = useCallTemplate(slug);
  const { transcript, testRun, capturedFields } = useTestCallRealtime(runId);

  if (templateLoading || testRun.status === 'loading') {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const fields = template?.fields?.filter((f) => f.is_during_call) || [];

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700/60">
        <div className="flex items-center gap-3">
          <Link to={`/admin/call-composer/${slug}`}>
            <Button variant="ghost" size="sm" className="gap-1.5">
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
          </Link>
          <div>
            <h2 className="text-sm font-semibold">{template?.name || 'Test Call'}</h2>
            <p className="text-xs text-muted-foreground">Live Observation</p>
          </div>
        </div>
        <CallStatus status={testRun.status} />
      </div>

      {/* 3-Panel Layout */}
      <ResizablePanelGroup direction="horizontal" className="flex-1">
        <ResizablePanel defaultSize={25} minSize={15}>
          <ContextFieldsPanel fields={fields} capturedFields={capturedFields} />
        </ResizablePanel>

        <ResizableHandle withHandle />

        <ResizablePanel defaultSize={50} minSize={30}>
          <TranscriptPanel
            transcript={transcript}
            status={testRun.status}
            startTime={testRun.created_at}
          />
        </ResizablePanel>

        <ResizableHandle withHandle />

        <ResizablePanel defaultSize={25} minSize={15}>
          <ScoringPanel testRun={testRun} />
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
}
