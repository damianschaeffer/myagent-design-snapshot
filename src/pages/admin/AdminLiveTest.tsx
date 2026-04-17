/**
 * AdminLiveTest — Admin tests an agent live inside the Composer
 *
 * The admin IS the caller. Uses useVoiceChat to connect to the agent's
 * Gemini session, same as the public chat page. But here:
 * - A call_test_runs record is created at connect (status: in_progress)
 * - Transcript entries are written to test_call_transcripts in real-time
 * - On disconnect, analyze-call runs server-side and fills diagnostics
 * - Everything appears in the Composer Tests tab
 *
 * Route: /admin/call-composer/:slug/live-test
 */
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useEffect, useRef, useState, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCallTemplate } from '@/hooks/useCallTemplate';
import { useTemplateDriver } from '@/hooks/useTemplateDriver';
import { useVoiceChat, Message } from '@/hooks/useVoiceChat';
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
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import {
  ArrowLeft, Loader2, Phone, PhoneOff, Mic, MicOff,
  Clock, CheckCircle, Activity, User,
} from 'lucide-react';

// ─── Helpers ───────────────────────────────────────────────────────────────

function formatDuration(s: number) {
  const min = Math.floor(s / 60);
  const sec = s % 60;
  return `${min}:${String(sec).padStart(2, '0')}`;
}

// ─── Main Component ────────────────────────────────────────────────────────

export default function AdminLiveTest() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { template, loading: templateLoading } = useCallTemplate(slug || null);

  // Test run tracking
  const [testRunId, setTestRunId] = useState<string | null>(null);
  const [durationSeconds, setDurationSeconds] = useState(0);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const startTimeRef = useRef<number>(0);
  const durationIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const transcriptCountRef = useRef(0);

  // Find the first agent linked to this template
  const { data: linkedAgent } = useQuery({
    queryKey: ['template-agent', slug],
    enabled: !!slug,
    queryFn: async () => {
      const { data } = await supabase
        .from('agents')
        .select('id, name, voice_name, system_prompt, is_featured')
        .eq('template_slug', slug)
        .eq('is_featured', true)
        .limit(1)
        .maybeSingle();
      // Fallback: any agent with this template
      if (!data) {
        const { data: fallback } = await supabase
          .from('agents')
          .select('id, name, voice_name, system_prompt, is_featured')
          .eq('template_slug', slug)
          .limit(1)
          .maybeSingle();
        return fallback;
      }
      return data;
    },
  });

  // Template Driver — assembles the full system prompt with cues, fields, phase logic
  const templateDriver = useTemplateDriver({
    templateSlug: slug || null,
    agentName: linkedAgent?.name || '',
    ownerName: undefined,
  });

  // Fetch agent_advanced_settings for first message config
  const { data: advancedSettings } = useQuery({
    queryKey: ['agent-advanced-settings', linkedAgent?.id],
    enabled: !!linkedAgent?.id,
    queryFn: async () => {
      const { data } = await supabase
        .from('agent_advanced_settings')
        .select('*')
        .eq('agent_id', linkedAgent!.id)
        .maybeSingle();
      return data;
    },
  });

  // Fetch Gemini API key
  const { data: geminiKey } = useQuery({
    queryKey: ['gemini-key-live-test'],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke('get-gemini-key');
      if (error) throw error;
      return data?.apiKey as string;
    },
  });

  // Fetch knowledge docs for the agent
  const { data: knowledgeDocs = [] } = useQuery({
    queryKey: ['knowledge-docs', linkedAgent?.id],
    enabled: !!linkedAgent?.id,
    queryFn: async () => {
      const { data } = await supabase
        .from('knowledge_docs')
        .select('*')
        .eq('agent_id', linkedAgent!.id)
        .eq('is_active', true);
      return data || [];
    },
  });

  // Context tracking
  const [capturedFields, setCapturedFields] = useState<Record<string, string>>({});

  const handleContextUpdate = useCallback((key: string, value: string) => {
    setCapturedFields(prev => ({ ...prev, [key]: value }));
  }, []);

  const getCapturedSummary = useCallback(() => {
    const result: Record<string, string | null> = {};
    (template?.fields || []).forEach(f => {
      result[f.field_key] = capturedFields[f.field_key] || null;
    });
    return result;
  }, [capturedFields, template?.fields]);

  // Build system prompt the same way ChatInterface does
  const buildSystemPrompt = () => {
    if (templateDriver.isTemplateActive) {
      return templateDriver.systemPrompt;
    }
    return template?.system_prompt || linkedAgent?.system_prompt || '';
  };

  // Voice chat hook — connected to the agent (matching ChatInterface's full config)
  const {
    isConnected,
    isSpeaking,
    isListening,
    isMuted,
    transcript,
    connect,
    disconnect,
    connectionState,
  } = useVoiceChat({
    agentId: linkedAgent?.id || '',
    systemPrompt: buildSystemPrompt(),
    contextData: {},
    knowledgeDocs,
    voiceName: linkedAgent?.voice_name || undefined,
    apiKey: geminiKey || '',
    contextKeys: (template?.fields || []).map(f => f.field_key),
    contextFieldLabels: Object.fromEntries(
      (template?.fields || []).map(f => [f.field_key, f.field_label])
    ),
    currentPhase: 'demo',
    onContextUpdate: handleContextUpdate,
    getCapturedSummary,
    isFeaturedAgent: linkedAgent?.is_featured || false,
    isTemplateDriven: templateDriver.isTemplateActive,
    templateRequiredFields: templateDriver.isTemplateActive ? templateDriver.requiredFields : undefined,
    agentName: linkedAgent?.name,
    // First message settings from agent_advanced_settings
    firstMessageSettings: advancedSettings ? {
      first_message_mode: (advancedSettings.first_message_mode as 'assistant_speaks_first' | 'user_speaks_first') || 'assistant_speaks_first',
      first_message: advancedSettings.first_message || null,
      greeting_delay_ms: advancedSettings.greeting_delay_ms ?? 0,
      barge_in_enabled: advancedSettings.barge_in_enabled ?? true,
      barge_in_grace_ms: advancedSettings.barge_in_grace_ms ?? 1000,
    } : undefined,
    // VAPI-style latency controls
    vadSilenceThresholdMs: (advancedSettings as any)?.vad_silence_threshold_ms ?? 700,
    autoLatencyMode: (advancedSettings as any)?.auto_latency_mode ?? false,
  });

  // Create test run on connect
  useEffect(() => {
    if (isConnected && !testRunId && template?.id) {
      const id = crypto.randomUUID();
      setTestRunId(id);
      startTimeRef.current = Date.now();

      // Start duration timer
      durationIntervalRef.current = setInterval(() => {
        setDurationSeconds(Math.floor((Date.now() - startTimeRef.current) / 1000));
      }, 1000);

      // Count required fields
      const requiredFields = (template.fields || []).filter(f => f.is_during_call && f.is_required);

      // Insert test run with status in_progress
      supabase.from('call_test_runs').insert({
        id,
        template_id: template.id,
        scenario_id: null,
        test_caller_model: 'admin_live',
        test_tier: 'admin_live',
        experiment_type: 'manual',
        status: 'in_progress',
        fields_captured: 0,
        fields_total: requiredFields.length,
        completion_rate: 0,
        template_snapshot: {
          id: template.id,
          name: template.name,
          slug: template.slug,
          version: template.version,
        },
        conversation_id: null,
      }).then(({ error }) => {
        if (error) {
          console.error('[AdminLiveTest] Failed to create test run:', error);
          toast.error('Failed to create test run');
        } else {
          console.log('[AdminLiveTest] Test run created:', id);
        }
      });
    }
  }, [isConnected, testRunId, template]);

  // Write transcript entries in real-time
  useEffect(() => {
    if (!testRunId || transcript.length <= transcriptCountRef.current) return;

    const newEntries = transcript.slice(transcriptCountRef.current);
    transcriptCountRef.current = transcript.length;

    const entries = newEntries.map((msg, i) => ({
      test_run_id: testRunId,
      speaker: msg.role === 'assistant' ? 'agent' : 'caller',
      text: msg.content,
      timestamp_ms: Date.now() - startTimeRef.current,
    }));

    supabase.from('test_call_transcripts').insert(entries).then(({ error }) => {
      if (error) {
        console.error('[AdminLiveTest] Failed to insert transcript entries:', error);
      }
    });
  }, [transcript.length, testRunId]);

  // Handle disconnect — finalize test run + trigger analysis
  useEffect(() => {
    if (connectionState === 'disconnected' && testRunId && startTimeRef.current > 0 && !isComplete) {
      // Clear timer
      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current);
        durationIntervalRef.current = null;
      }

      const finalDuration = Math.floor((Date.now() - startTimeRef.current) / 1000);
      if (finalDuration < 3) return; // Ignore instant disconnects

      setIsAnalyzing(true);

      const requiredFields = (template?.fields || []).filter(f => f.is_during_call && f.is_required);
      const fieldsCaptured = requiredFields.filter(f => capturedFields[f.field_key]).length;
      const completionRate = requiredFields.length > 0 ? fieldsCaptured / requiredFields.length : 0;

      // Format transcript
      const formattedTranscript = transcript.map((msg, i) => ({
        role: msg.role === 'assistant' ? 'agent' : 'caller',
        text: msg.content,
        turn: i + 1,
      }));

      // Update test run with final data
      supabase.from('call_test_runs').update({
        status: 'grading',
        fields_captured: fieldsCaptured,
        fields_total: requiredFields.length,
        completion_rate: completionRate,
        total_duration_seconds: finalDuration,
        transcript: formattedTranscript,
      }).eq('id', testRunId).then(({ error }) => {
        if (error) console.error('[AdminLiveTest] Failed to update test run:', error);
      });

      // Trigger analyze-call SERVER-SIDE (service_role key, not anon)
      const analyzeTranscript = transcript.map(msg => ({
        role: msg.role,
        content: msg.content,
        timestamp: msg.timestamp.toISOString(),
      }));

      if (analyzeTranscript.length >= 2) {
        supabase.functions.invoke('analyze-call', {
          body: {
            conversation_id: testRunId,
            agent_id: linkedAgent?.id,
            transcript: analyzeTranscript,
            context_data: capturedFields,
            duration_seconds: finalDuration,
          },
        }).then(({ data: analysisResult, error }) => {
          if (error) {
            console.error('[AdminLiveTest] Analysis failed:', error);
            // Still mark complete even if analysis fails
            supabase.from('call_test_runs').update({
              status: 'complete',
            }).eq('id', testRunId);
          } else {
            console.log('[AdminLiveTest] Analysis complete:', analysisResult);
            const analysis = analysisResult?.analysis;

            // Update test run with analysis diagnostics
            supabase.from('call_test_runs').update({
              status: 'complete',
              diagnostics_summary: {
                source: 'admin_live_test',
                call_analysis_id: analysisResult?.call_analysis_id,
                outcome: analysis?.call_summary?.outcome,
                sentiment: analysis?.call_summary?.sentiment,
                topics: analysis?.call_summary?.topics_discussed,
                objections: analysis?.call_summary?.objections,
                successful_patterns: analysis?.call_summary?.successful_patterns,
                items_learned: analysis?.items_learned,
              },
            }).eq('id', testRunId);
          }
          setIsAnalyzing(false);
          setIsComplete(true);
        });
      } else {
        // Too short for analysis
        supabase.from('call_test_runs').update({ status: 'complete' }).eq('id', testRunId);
        setIsAnalyzing(false);
        setIsComplete(true);
      }
    }
  }, [connectionState, testRunId, isComplete]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current);
      }
    };
  }, []);

  if (templateLoading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const fields = template?.fields || [];
  const agentColor = '#10b981'; // Emerald for admin live

  // Build demoFields for DynamicContextPanel
  const demoFields = fields.map((f: any) => ({
    key: f.field_key,
    label: f.field_label,
    required: f.is_required,
    value: capturedFields[f.field_key] || '',
  }));

  const canConnect = !!linkedAgent?.id && !!geminiKey && !isConnected && !isComplete;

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
            <h2 className="text-sm font-semibold">{template?.name || 'Live Test'}</h2>
            <p className="text-xs text-muted-foreground">
              Admin Live Test — You are the caller
            </p>
          </div>
          <Badge variant="outline" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 gap-1.5">
            <User className="h-3 w-3" />
            Admin Live
          </Badge>
          {isConnected && (
            <Badge variant="outline" className="text-green-400 border-green-500/20 gap-1">
              <Mic className="h-3 w-3" />
              Connected
            </Badge>
          )}
          {isAnalyzing && (
            <Badge variant="outline" className="text-yellow-400 border-yellow-500/20 gap-1">
              <Loader2 className="h-3 w-3 animate-spin" />
              Analyzing...
            </Badge>
          )}
          {isComplete && (
            <Badge variant="outline" className="text-emerald-400 border-emerald-500/20 gap-1">
              <CheckCircle className="h-3 w-3" />
              Complete
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2">
          {durationSeconds > 0 && (
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {formatDuration(durationSeconds)}
            </span>
          )}
          {canConnect && (
            <Button
              size="sm"
              className="gap-1.5 bg-emerald-600 hover:bg-emerald-700"
              onClick={() => connect()}
            >
              <Phone className="h-3 w-3" /> Start Call
            </Button>
          )}
          {isConnected && (
            <Button variant="destructive" size="sm" className="gap-1.5" onClick={() => disconnect()}>
              <PhoneOff className="h-3 w-3" /> End Call
            </Button>
          )}
          {isComplete && testRunId && (
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={() => navigate(`/admin/call-composer/${slug}/playback/${testRunId}`)}
            >
              View Playback
            </Button>
          )}
        </div>
      </div>

      {/* Three-panel layout */}
      <ResizablePanelGroup direction="horizontal" className="flex-1 min-h-0">
        {/* Left: Context Panel — shows fields being captured */}
        <ResizablePanel
          defaultSize={CARDS_UNIFIED_LAYOUT.panelWidths.context}
          minSize={CARDS_UNIFIED_LAYOUT.panelWidths.contextMin}
          maxSize={CARDS_UNIFIED_LAYOUT.panelWidths.contextMax}
        >
          <DynamicContextPanel
            currentPhase="demo"
            demoFields={demoFields}
            clientFields={[]}
            agentName={linkedAgent?.name || template?.name || 'Agent'}
            agentColor={agentColor}
            readonlyMode={true}
            prePopulatedValues={capturedFields}
            captureTiming={{}}
            visibleUpToTurn={transcript.length}
          />
        </ResizablePanel>

        <ResizableHandle />

        {/* Center: Chat Panel — live transcript */}
        <ResizablePanel
          defaultSize={CARDS_UNIFIED_LAYOUT.panelWidths.chat}
          minSize={CARDS_UNIFIED_LAYOUT.panelWidths.chatMin}
          maxSize={CARDS_UNIFIED_LAYOUT.panelWidths.chatMax}
        >
          {!isConnected && !isComplete && transcript.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-4 text-center px-8">
              <div className="w-16 h-16 rounded-full bg-emerald-500/10 flex items-center justify-center">
                <Mic className="h-8 w-8 text-emerald-400" />
              </div>
              <h3 className="text-lg font-semibold">Ready for Live Test</h3>
              <p className="text-sm text-muted-foreground max-w-md">
                Click "Start Call" to connect your microphone and test the agent as a real caller.
                Your conversation will be recorded as a test run with full analytics.
              </p>
              {!linkedAgent && (
                <p className="text-sm text-yellow-400">
                  No agent found with template slug "{slug}". Make sure an agent has this template assigned.
                </p>
              )}
              {!geminiKey && (
                <p className="text-sm text-yellow-400">Loading API key...</p>
              )}
            </div>
          ) : (
            <ChatPanel
              agent={{
                name: linkedAgent?.name || template?.name || 'Agent',
                role: 'MyAgent Specialist',
                primary_color: agentColor,
              }}
              transcript={transcript}
              playbackMode={false}
              disableTypewriter={false}
            />
          )}
        </ResizablePanel>

        <ResizableHandle />

        {/* Right: Live Stats */}
        <ResizablePanel
          defaultSize={CARDS_UNIFIED_LAYOUT.panelWidths.insights}
          minSize={CARDS_UNIFIED_LAYOUT.panelWidths.insightsMin}
          maxSize={CARDS_UNIFIED_LAYOUT.panelWidths.insightsMax}
        >
          <div className="flex flex-col h-full overflow-hidden">
            <div className={buildHeaderClasses()}>
              <div
                className={`${CARDS_UNIFIED_ICONS.header.containerClass} shrink-0 mr-2.5`}
                style={{ backgroundColor: '#10b981' }}
              >
                <Activity className={CARDS_UNIFIED_ICONS.header.iconClass} strokeWidth={CARDS_UNIFIED_ICONS.header.iconStrokeWidth} />
              </div>
              <div className="flex flex-col min-w-0">
                <span className={CARDS_UNIFIED_TYPOGRAPHY.title}>Live Test Stats</span>
                <span className={`${CARDS_UNIFIED_TYPOGRAPHY.subtitle} text-muted-foreground`}>Real-Time Metrics</span>
              </div>
            </div>

            <ScrollArea className="flex-1 overflow-hidden">
              <div className="p-3 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">Duration</span>
                  <span className="text-sm font-bold">{formatDuration(durationSeconds)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">Turns</span>
                  <span className="text-sm font-bold">{transcript.length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">Fields Captured</span>
                  <span className="text-sm font-bold">
                    {Object.keys(capturedFields).length} / {fields.filter(f => f.is_required).length}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">Status</span>
                  <span className="text-sm font-bold">
                    {isAnalyzing ? '🔬 Analyzing...' : isComplete ? '✅ Complete' : isConnected ? '🔴 Live' : '⏸ Ready'}
                  </span>
                </div>

                {/* Connection state */}
                <div className="border-t border-border pt-3 mt-3">
                  <div className="flex items-center gap-1.5 mb-2">
                    <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/30'}`} />
                    <span className="text-[11px] text-muted-foreground">
                      {isConnected ? 'Connected to agent' : 'Not connected'}
                    </span>
                  </div>
                  {isSpeaking && (
                    <div className="flex items-center gap-1.5">
                      <Mic className="h-3 w-3 text-green-400" />
                      <span className="text-[11px] text-green-400">Agent speaking</span>
                    </div>
                  )}
                  {isListening && (
                    <div className="flex items-center gap-1.5">
                      <Mic className="h-3 w-3 text-blue-400" />
                      <span className="text-[11px] text-blue-400">Listening...</span>
                    </div>
                  )}
                </div>

                {/* Captured field details */}
                {Object.keys(capturedFields).length > 0 && (
                  <div className="border-t border-border pt-3 mt-3">
                    <span className="text-xs text-muted-foreground block mb-2">Captured Data</span>
                    {Object.entries(capturedFields).map(([key, value]) => (
                      <div key={key} className="flex items-center justify-between py-1">
                        <span className="text-[11px] text-muted-foreground">{key}</span>
                        <span className="text-[11px] text-emerald-400 font-medium">{value}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </ScrollArea>
          </div>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
}
