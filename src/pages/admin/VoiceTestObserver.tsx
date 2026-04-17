/**
 * VoiceTestObserver — Live observer for bot-to-bot voice tests
 *
 * Uses production DynamicContextPanel, ChatPanel, and DiagnosticsPanel
 * with a live-status card for real-time call metrics. Driven by the
 * useBotToBot hook (two Gemini Live sessions bridged in-browser).
 *
 * Route: /admin/call-composer/:slug/voice-test/:scenarioId
 */
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import { useCallTemplate } from '@/hooks/useCallTemplate';
import { useBotToBot, type BotToBotPhase } from '@/hooks/useBotToBot';
import { Message } from '@/hooks/useVoiceChat';
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from '@/components/ui/resizable';
import {
  CARDS_UNIFIED_LAYOUT,
  CARDS_UNIFIED_TYPOGRAPHY,
  CARDS_UNIFIED_ICONS,
  buildHeaderClasses,
} from '@/config/cardsUnified';
import { ScrollArea } from '@/components/ui/scroll-area';
import ChatPanel from '@/components/chat/ChatPanel';
import DynamicContextPanel from '@/components/chat/DynamicContextPanel';
import InsightPanel from '@/components/chat/InsightPanel';
import { useInsightPanel } from '@/hooks/useInsightPanel';
import { DiagnosticsPanel } from '@/components/test-playback/DiagnosticsPanel';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { UnifiedCard } from '@/components/ui/UnifiedCard';
import {
  Activity, ArrowLeft, CheckCircle, Loader2, Phone, PhoneOff,
  BarChart3, Clock, Sparkles, Mic, Square,
} from 'lucide-react';

// ─── Types ──────────────────────────────────────────────────────────────────

interface TranscriptEntry {
  id: string;
  speaker: 'agent' | 'caller';
  text: string;
  timestamp_ms: number;
}

// ─── Status mapping ─────────────────────────────────────────────────────────

const PHASE_STATUS: Record<BotToBotPhase, { label: string; color: string; icon: any }> = {
  idle: { label: 'Ready', color: 'text-muted-foreground', icon: Phone },
  preparing: { label: 'Preparing...', color: 'text-yellow-400', icon: Loader2 },
  connecting: { label: 'Connecting...', color: 'text-yellow-400', icon: Phone },
  running: { label: 'Call in Progress', color: 'text-green-400', icon: Mic },
  grading: { label: 'Grading...', color: 'text-primary', icon: Sparkles },
  complete: { label: 'Complete', color: 'text-emerald-400', icon: CheckCircle },
  error: { label: 'Error', color: 'text-destructive', icon: PhoneOff },
};

// ─── Helpers ────────────────────────────────────────────────────────────────

function transcriptToMessages(entries: TranscriptEntry[]): Message[] {
  return entries.map(entry => ({
    role: entry.speaker === 'agent' ? 'assistant' as const : 'user' as const,
    content: entry.text,
    timestamp: new Date(entry.timestamp_ms),
    type: 'text' as const,
  }));
}

function formatDuration(s: number) {
  const min = Math.floor(s / 60);
  const sec = s % 60;
  return `${min}:${String(sec).padStart(2, '0')}`;
}

// ─── Right Panel: Live Diagnostics (matches DiagnosticsPanel header exactly) ─

function LiveDiagnosticsPanel({
  phase,
  durationSeconds,
  audioChunks,
  agentConnected,
  callerConnected,
}: {
  phase: BotToBotPhase;
  durationSeconds: number;
  audioChunks: number;
  agentConnected: boolean;
  callerConnected: boolean;
}) {
  const isActive = phase === 'running' || phase === 'connecting' || phase === 'preparing';

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Fixed header — identical to DiagnosticsPanel */}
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

      {/* Scrollable content — live metrics */}
      <ScrollArea className="flex-1 overflow-hidden">
        <div className="p-3 space-y-3">
          {/* Duration */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">Duration</span>
            </div>
            <span className="text-sm font-bold text-foreground">{formatDuration(durationSeconds)}</span>
          </div>

          {/* Audio Chunks */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Mic className="h-4 w-4 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">Audio Chunks</span>
            </div>
            <span className="text-sm font-bold text-foreground">{audioChunks}</span>
          </div>

          {/* Connection status */}
          <div className="flex items-center justify-between pt-2 border-t border-border">
            <div className="flex items-center gap-1.5">
              <div className={`w-2 h-2 rounded-full ${agentConnected ? 'bg-green-500' : 'bg-muted-foreground/30'}`} />
              <span className="text-[11px] text-muted-foreground">Agent</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className={`w-2 h-2 rounded-full ${callerConnected ? 'bg-green-500' : 'bg-muted-foreground/30'}`} />
              <span className="text-[11px] text-muted-foreground">Caller</span>
            </div>
          </div>

          {/* Voice Web badge */}
          {isActive && (
            <div className="flex items-center gap-1.5 pt-1">
              <Sparkles className="h-3 w-3 text-purple-400" />
              <span className="text-[10px] text-purple-400">Voice Web — Live</span>
            </div>
          )}

          {/* Placeholder for diagnostics */}
          <div className="flex flex-col items-center justify-center py-8 gap-3 px-4 border-t border-border mt-2">
            <p className="text-sm text-muted-foreground text-center">
              Turn-by-turn analysis not yet available.
            </p>
            <p className="text-xs text-muted-foreground/60 text-center">
              Diagnostics will populate after grading.
            </p>
          </div>
        </div>
      </ScrollArea>
    </div>
  );
}

// ─── Main Observer ──────────────────────────────────────────────────────────

export default function VoiceTestObserver() {
  const { slug, scenarioId } = useParams<{ slug: string; scenarioId: string }>();
  const navigate = useNavigate();
  const { template, loading: templateLoading } = useCallTemplate(slug);
  const [transcriptEntries, setTranscriptEntries] = useState<TranscriptEntry[]>([]);
  const [capturedFields, setCapturedFields] = useState<Record<string, string>>({});
  const startTimeRef = useRef(0);
  const hasStartedRef = useRef(false);

  // Insight panel — same hook as ChatInterface uses
  const {
    insights,
    isOpen: isInsightPanelOpen,
    pushInsight,
    removeInsight,
    togglePanel: toggleInsightPanel,
  } = useInsightPanel();

  const { state, startCall, stopCall } = useBotToBot({
    onTranscriptTurn: () => {
      // Transcript is built from cumulative state.agentTranscript / state.callerTranscript
    },
    onPhaseChange: (phase) => {
      if (phase === 'running') {
        startTimeRef.current = Date.now();
      }
    },
    onFieldCaptured: (key, value) => {
      console.log('[VoiceTestObserver] Field captured:', key, '=', value);
      setCapturedFields(prev => ({ ...prev, [key]: value }));
    },
    onPushInsight: (type, title, content, priority) => {
      console.log('[VoiceTestObserver] Insight pushed:', type, title);
      pushInsight(type as any, title, content, priority as any);
    },
  });

  // Build transcript entries from hook state (cumulative strings → sentence array)
  useEffect(() => {
    const entries: TranscriptEntry[] = [];
    let id = 0;

    const agentText = state.agentTranscript.trim();
    const callerText = state.callerTranscript.trim();

    if (agentText) {
      const agentSentences = agentText.match(/[^.!?]+[.!?]+/g) || [agentText];
      agentSentences.forEach((s, i) => {
        entries.push({
          id: `agent-${id++}`,
          speaker: 'agent',
          text: s.trim(),
          timestamp_ms: (i + 1) * 3000,
        });
      });
    }

    if (callerText) {
      const callerSentences = callerText.match(/[^.!?]+[.!?]+/g) || [callerText];
      callerSentences.forEach((s, i) => {
        entries.push({
          id: `caller-${id++}`,
          speaker: 'caller',
          text: s.trim(),
          timestamp_ms: (i + 1) * 3000 + 1500,
        });
      });
    }

    entries.sort((a, b) => a.timestamp_ms - b.timestamp_ms);
    setTranscriptEntries(entries);
  }, [state.agentTranscript, state.callerTranscript]);

  // Auto-start call when template + scenario are loaded
  useEffect(() => {
    if (hasStartedRef.current || !template?.id || !scenarioId || templateLoading) return;
    hasStartedRef.current = true;
    startCall(template.id, scenarioId);
  }, [template?.id, scenarioId, templateLoading, startCall]);

  if (templateLoading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const fields = template?.fields || [];
  const agentColor = template?.primary_color || '#3b82f6';
  const phaseConfig = PHASE_STATUS[state.phase];
  const PhaseIcon = phaseConfig.icon;

  // Convert transcript entries to Message[] for ChatPanel
  const messages = transcriptToMessages(transcriptEntries);

  // Build demoFields for DynamicContextPanel
  const demoFields = fields.map((f: any) => ({
    key: f.field_key,
    label: f.field_label,
    required: f.is_required,
    value: capturedFields[f.field_key] || '',
  }));

  // Track current turn count for context panel
  const currentTurnCount = transcriptEntries.length;

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col bg-background">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border shrink-0">
        <div className="flex items-center gap-3">
          <Link to={`/admin/call-composer/${slug}`}>
            <Button variant="ghost" size="sm" className="gap-1.5">
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
          </Link>
          <div>
            <h2 className="text-sm font-semibold">{template?.name || 'Voice Test'}</h2>
            <p className="text-xs text-muted-foreground">Bot-to-Bot Voice Test</p>
          </div>
          <Badge variant="outline" className={`gap-1.5 ${phaseConfig.color} border-current/20`}>
            <PhaseIcon className={`h-3 w-3 ${
              ['preparing', 'connecting'].includes(state.phase) ? 'animate-pulse' : ''
            }`} />
            {phaseConfig.label}
          </Badge>
          <Badge variant="outline" className="bg-purple-500/10 text-purple-400 border-purple-500/20 text-[10px]">
            Voice Web
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          {state.phase === 'running' && (
            <Button variant="destructive" size="sm" className="gap-1.5" onClick={stopCall}>
              <Square className="h-3 w-3" /> End Call
            </Button>
          )}
          {state.phase === 'complete' && state.testRunId && (
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={() => navigate(`/admin/call-composer/${slug}/playback/${state.testRunId}`)}
            >
              <BarChart3 className="h-3 w-3" /> View Playback
            </Button>
          )}
        </div>
      </div>

      {/* Three-panel layout using production components */}
      <ResizablePanelGroup direction="horizontal" className="flex-1 min-h-0">
        {/* Left: Context Panel */}
        <ResizablePanel
          defaultSize={CARDS_UNIFIED_LAYOUT.panelWidths.context}
          minSize={CARDS_UNIFIED_LAYOUT.panelWidths.contextMin}
          maxSize={CARDS_UNIFIED_LAYOUT.panelWidths.contextMax}
        >
          <DynamicContextPanel
            currentPhase="demo"
            demoFields={demoFields}
            clientFields={[]}
            agentName={template?.name || 'Agent'}
            agentColor={agentColor}
            readonlyMode={true}
            prePopulatedValues={capturedFields}
            captureTiming={{}}
            visibleUpToTurn={currentTurnCount}
          />
        </ResizablePanel>

        <ResizableHandle />

        {/* Center: Chat Panel */}
        <ResizablePanel
          defaultSize={CARDS_UNIFIED_LAYOUT.panelWidths.chat}
          minSize={CARDS_UNIFIED_LAYOUT.panelWidths.chatMin}
          maxSize={CARDS_UNIFIED_LAYOUT.panelWidths.chatMax}
        >
          <ChatPanel
            agent={{
              name: template?.name || 'Agent',
              role: 'MyAgent Specialist',
              avatar_url: template?.avatar_url,
              primary_color: agentColor,
            }}
            transcript={messages}
            playbackMode={false}
            disableTypewriter={true}
          />
        </ResizablePanel>

        <ResizableHandle />

        {/* Right: Live Status + Diagnostics */}
        <ResizablePanel
          defaultSize={CARDS_UNIFIED_LAYOUT.panelWidths.insights}
          minSize={CARDS_UNIFIED_LAYOUT.panelWidths.insightsMin}
          maxSize={CARDS_UNIFIED_LAYOUT.panelWidths.insightsMax}
        >
          {state.phase === 'complete' ? (
            <UnifiedCard topBorderColor={agentColor} hoverable={false} className="h-full flex flex-col overflow-hidden p-0">
              <DiagnosticsPanel
                qualityScore={null}
                completionScore={null}
                efficiencyScore={null}
                naturalnessScore={null}
                turnAnalysis={[]}
                recommendations={[]}
                templateId={template?.id || ''}
                currentTurn={currentTurnCount}
                onTurnClick={() => {}}
                agentColor={agentColor}
              />
            </UnifiedCard>
          ) : (
            <InsightPanel
              insights={insights}
              isOpen={isInsightPanelOpen}
              onClose={toggleInsightPanel}
              onRemoveInsight={removeInsight}
              agentColor={agentColor}
            />
          )}
        </ResizablePanel>
      </ResizablePanelGroup>

      {/* Error banner */}
      {state.error && (
        <div className="px-4 py-2 bg-destructive/10 border-t border-destructive/30 text-destructive text-sm shrink-0">
          {state.error}
        </div>
      )}
    </div>
  );
}
