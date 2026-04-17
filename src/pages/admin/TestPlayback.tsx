// src/pages/admin/TestPlayback.tsx
import { useEffect, useRef, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Message } from '@/hooks/useVoiceChat';
import { usePlaybackEngine, TranscriptEntry, TurnAnalysis, Recommendation } from '@/hooks/usePlaybackEngine';
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from '@/components/ui/resizable';
import { CARDS_UNIFIED_LAYOUT } from '@/config/cardsUnified';
import ChatPanel from '@/components/chat/ChatPanel';
import DynamicContextPanel from '@/components/chat/DynamicContextPanel';
import { DiagnosticsPanel } from '@/components/test-playback/DiagnosticsPanel';
import { PlaybackControls } from '@/components/test-playback/PlaybackControls';
import { Loader2, ArrowLeft, ChevronLeft, ChevronRight, Volume2, VolumeX } from 'lucide-react';

function transcriptToMessages(entries: TranscriptEntry[]): Message[] {
  return entries.map(entry => ({
    role: entry.speaker === 'agent' ? 'assistant' as const : 'user' as const,
    content: entry.text,
    timestamp: new Date(entry.timestamp_ms),
    type: 'text' as const,
  }));
}

/**
 * Fallback: parse the JSONB transcript column from call_test_runs
 * when test_call_transcripts table has no rows for this run.
 */
function parseJsonbTranscript(transcript: any): TranscriptEntry[] {
  if (!transcript) return [];
  let entries: any[] = [];
  if (typeof transcript === 'string') {
    try { entries = JSON.parse(transcript); } catch { return []; }
  } else if (Array.isArray(transcript)) {
    entries = transcript;
  } else {
    return [];
  }
  return entries.map((t: any, i: number) => ({
    id: `jsonb-${i}`,
    speaker: (t.role === 'caller' ? 'caller' : 'agent') as 'caller' | 'agent',
    text: t.text || '',
    timestamp_ms: (i + 1) * 1000,
  }));
}

export default function TestPlayback() {
  const { slug, testRunId } = useParams<{ slug: string; testRunId: string }>();
  const navigate = useNavigate();
  const audioRef = useRef<HTMLAudioElement>(null);
  const [audioMuted, setAudioMuted] = useState(false);

  // Query 1: Test run
  const { data: testRun, isLoading: loadingRun } = useQuery({
    queryKey: ['test-run', testRunId],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('call_test_runs')
        .select('*')
        .eq('id', testRunId)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!testRunId,
  });

  // Query 2: Transcript entries
  const { data: transcriptEntries = [] } = useQuery({
    queryKey: ['test-transcript', testRunId],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('test_call_transcripts')
        .select('*')
        .eq('test_run_id', testRunId)
        .order('timestamp_ms', { ascending: true });
      if (error) throw error;
      return (data || []) as TranscriptEntry[];
    },
    enabled: !!testRunId,
  });

  // Query 3: Template (for fields + avatar)
  const { data: template } = useQuery({
    queryKey: ['template-for-playback', testRun?.template_id],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('call_templates')
        .select('*, fields:call_template_fields(*)')
        .eq('id', testRun.template_id)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!testRun?.template_id,
  });

  // Query 4: Scenario
  const { data: scenario } = useQuery({
    queryKey: ['scenario-for-playback', testRun?.scenario_id],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('call_test_scenarios')
        .select('*')
        .eq('id', testRun.scenario_id)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!testRun?.scenario_id,
  });

  // Query 5: Recording URL (for PSTN calls with a linked call record)
  const { data: recordingUrl } = useQuery({
    queryKey: ['recording-url', testRun?.call_id],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('calls')
        .select('recording_url')
        .eq('id', testRun.call_id)
        .single();
      if (error) throw error;
      if (!data?.recording_url) return null;
      // Build proxy URL to stream through our edge function (Twilio requires auth)
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      return `${supabaseUrl}/functions/v1/recording-proxy?url=${encodeURIComponent(data.recording_url)}`;
    },
    enabled: !!testRun?.call_id,
  });

  // Query 6: Sibling runs for prev/next navigation
  const { data: siblingRuns = [] } = useQuery({
    queryKey: ['sibling-runs', testRun?.template_id],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('call_test_runs')
        .select('id, created_at, status, test_tier, quality_score')
        .eq('template_id', testRun.template_id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!testRun?.template_id,
  });

  // Use test_call_transcripts if available, otherwise fall back to JSONB transcript column
  const effectiveTranscript = transcriptEntries.length > 0
    ? transcriptEntries
    : parseJsonbTranscript(testRun?.transcript);

  // Playback engine
  const playback = usePlaybackEngine({
    transcriptEntries: effectiveTranscript,
    perTurnAnalysis: testRun?.per_turn_analysis as TurnAnalysis[] | null,
    recommendations: testRun?.recommendations as Recommendation[] | null,
  });

  // Convert transcript to Message format
  const messages = transcriptToMessages(
    playback.mode === 'replaying' ? playback.visibleMessages : effectiveTranscript
  );

  // Build capture badges map (message index → field keys)
  const captureBadges: Record<number, string[]> = {};
  (testRun?.per_turn_analysis as TurnAnalysis[] || []).forEach(ta => {
    if (ta.captures_at_turn.length > 0) {
      const msgIdx = effectiveTranscript.findIndex((_, i) => i + 1 === ta.turn);
      if (msgIdx >= 0) captureBadges[msgIdx] = ta.captures_at_turn;
    }
  });

  // Build pre-populated values + capture timing for context panel
  const prePopulatedValues: Record<string, string> = {};
  const captureTiming: Record<string, number> = {};
  Object.entries(playback.capturedFieldsAtTurn).forEach(([key, info]) => {
    prePopulatedValues[key] = info.value;
    captureTiming[key] = info.turn;
  });

  // Keyboard navigation — MUST be before early returns (hooks rules)
  useEffect(() => {
    if (loadingRun || !testRun) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') playback.stepForward();
      if (e.key === 'ArrowLeft') playback.stepBack();
      if (e.key === ' ') { e.preventDefault(); playback.isPlaying ? playback.pause() : playback.play(); }
      if (e.key === 'Escape') playback.exitReplay();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [playback, loadingRun, testRun]);

  // Prev/next run navigation
  const currentIndex = siblingRuns.findIndex((r: any) => r.id === testRunId);
  const prevRun = currentIndex < siblingRuns.length - 1 ? siblingRuns[currentIndex + 1] : null;
  const nextRun = currentIndex > 0 ? siblingRuns[currentIndex - 1] : null;
  const runNumber = siblingRuns.length - currentIndex;

  // Loading state — uses h-full to fit inside CRMLayout
  if (loadingRun) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  // Not found
  if (!testRun) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <p className="text-lg text-muted-foreground">Test run not found</p>
        <Link to={`/admin/call-composer/${slug}`} className="text-primary hover:underline">
          Back to Call Composer
        </Link>
      </div>
    );
  }

  // No transcript data at all
  if (effectiveTranscript.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 px-8 text-center">
        <p className="text-lg text-muted-foreground">No transcript available for this run</p>
        <p className="text-sm text-muted-foreground/60">
          This test run may not have captured any conversation data.
          {testRun.test_tier === 'pstn' && recordingUrl && ' You can still listen to the recording below.'}
        </p>
        {recordingUrl && (
          <audio controls src={recordingUrl} className="mt-2 w-80" />
        )}
        <Link to={`/admin/call-composer/${slug}`} className="text-primary hover:underline text-sm mt-2">
          Back to {testRun.template_snapshot?.name || slug}
        </Link>
      </div>
    );
  }

  // Determine tier label
  const tierLabel = testRun.test_tier === 'text' ? 'Text Sim'
    : testRun.test_tier === 'voice_web' ? 'Voice'
    : 'PSTN';

  // Build agent prop for ChatPanel
  const agentProp = {
    name: testRun.template_snapshot?.name || template?.name || 'Agent',
    role: 'MyAgent Specialist',
    avatar_url: template?.avatar_url,
    primary_color: template?.primary_color || '#3b82f6',
  };

  return (
    <div className="h-full flex flex-col bg-background">
      {/* Header: breadcrumb + prev/next nav + audio toggle */}
      <div className="px-3 py-1.5 flex items-center gap-2 text-sm border-b border-border shrink-0">
        <Link
          to={`/admin/call-composer/${slug}`}
          className="text-muted-foreground hover:text-foreground flex items-center gap-1 text-xs"
        >
          <ArrowLeft className="h-3 w-3" />
          {testRun.template_snapshot?.name || slug}
        </Link>

        <span className="text-muted-foreground/40 text-xs">/</span>
        <span className="text-xs text-muted-foreground">
          {scenario?.name || 'Test'} · {tierLabel}
        </span>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Audio toggle for PSTN recordings */}
        {recordingUrl && (
          <button
            onClick={() => {
              setAudioMuted(m => !m);
              if (audioRef.current) audioRef.current.muted = !audioRef.current.muted;
            }}
            className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground px-1.5 py-0.5 rounded hover:bg-muted/50 transition-colors"
            title={audioMuted ? 'Unmute recording' : 'Mute recording'}
          >
            {audioMuted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
            Recording
          </button>
        )}

        {/* Prev/Next run navigation */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => prevRun && navigate(`/admin/call-composer/${slug}/playback/${prevRun.id}`)}
            disabled={!prevRun}
            className="w-5 h-5 flex items-center justify-center rounded text-muted-foreground hover:text-foreground hover:bg-muted/50 disabled:opacity-20 disabled:cursor-not-allowed transition-colors"
            title="Previous run"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span className="text-[10px] text-muted-foreground tabular-nums">
            {runNumber > 0 ? `${runNumber} of ${siblingRuns.length}` : '—'}
          </span>
          <button
            onClick={() => nextRun && navigate(`/admin/call-composer/${slug}/playback/${nextRun.id}`)}
            disabled={!nextRun}
            className="w-5 h-5 flex items-center justify-center rounded text-muted-foreground hover:text-foreground hover:bg-muted/50 disabled:opacity-20 disabled:cursor-not-allowed transition-colors"
            title="Next run"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* In-progress banner */}
      {testRun.status !== 'complete' && testRun.status !== 'failed' && (
        <div className="px-4 py-1.5 bg-amber-500/10 border-b border-amber-500/20 text-amber-400 text-xs text-center shrink-0">
          This test is still running — data will update in real-time.
        </div>
      )}

      {/* Playback Controls bar */}
      <PlaybackControls
        mode={playback.mode}
        currentTurn={playback.currentTurn}
        totalTurns={playback.totalTurns}
        isPlaying={playback.isPlaying}
        playbackSpeed={playback.playbackSpeed}
        tierLabel={tierLabel}
        runNumber={runNumber > 0 ? runNumber : 1}
        templateVersion={testRun.template_snapshot?.version || 1}
        durationSeconds={testRun.total_duration_seconds}
        agentColor={template?.primary_color || '#3b82f6'}
        onPlay={playback.play}
        onPause={playback.pause}
        onStepForward={playback.stepForward}
        onStepBack={playback.stepBack}
        onJumpToTurn={playback.jumpToTurn}
        onSetSpeed={playback.setSpeed}
        onStartReplay={playback.startReplay}
        onExitReplay={playback.exitReplay}
      />

      {/* Three-Panel Layout — flex-1 + min-h-0 to fill remaining space without overflow */}
      <ResizablePanelGroup direction="horizontal" className="flex-1 min-h-0">
        {/* Left: Context Panel */}
        <ResizablePanel
          defaultSize={CARDS_UNIFIED_LAYOUT.panelWidths.context}
          minSize={CARDS_UNIFIED_LAYOUT.panelWidths.contextMin}
          maxSize={CARDS_UNIFIED_LAYOUT.panelWidths.contextMax}
        >
          <DynamicContextPanel
            currentPhase="demo"
            demoFields={[]}
            clientFields={[]}
            agentName={agentProp.name}
            agentColor={agentProp.primary_color}
            readonlyMode={true}
            prePopulatedValues={prePopulatedValues}
            captureTiming={captureTiming}
            visibleUpToTurn={playback.mode === 'replaying' ? playback.currentTurn : undefined}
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
            agent={agentProp}
            transcript={messages}
            playbackMode={true}
            playbackMessages={messages}
            highlightTurn={playback.currentTurn > 0 ? playback.currentTurn - 1 : undefined}
            captureBadges={captureBadges}
            disableTypewriter={true}
          />
        </ResizablePanel>

        <ResizableHandle />

        {/* Right: Diagnostics Panel */}
        <ResizablePanel
          defaultSize={CARDS_UNIFIED_LAYOUT.panelWidths.insights}
          minSize={CARDS_UNIFIED_LAYOUT.panelWidths.insightsMin}
          maxSize={CARDS_UNIFIED_LAYOUT.panelWidths.insightsMax}
        >
          <DiagnosticsPanel
            qualityScore={testRun.quality_score}
            completionScore={Math.round((testRun.completion_rate || 0) * 40)}
            efficiencyScore={null}
            naturalnessScore={testRun.naturalness_score}
            turnAnalysis={playback.diagnosticsAtTurn}
            recommendations={testRun.recommendations as Recommendation[] || []}
            templateId={testRun.template_id}
            currentTurn={playback.currentTurn}
            onTurnClick={playback.jumpToTurn}
            agentColor={template?.primary_color || '#3b82f6'}
          />
        </ResizablePanel>
      </ResizablePanelGroup>

      {/* Hidden audio element for PSTN recordings */}
      {recordingUrl && (
        <audio
          ref={audioRef}
          src={recordingUrl}
          preload="auto"
          autoPlay={false}
          muted={audioMuted}
        />
      )}
    </div>
  );
}
