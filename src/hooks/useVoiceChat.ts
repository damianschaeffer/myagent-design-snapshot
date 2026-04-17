import { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { toast } from 'sonner';
import { GoogleGenAI, Modality, Type } from '@google/genai';
import { AudioStreamer } from '../lib/AudioStreamer';
import { supabase } from '@/integrations/supabase/client';
import { ContextField } from '@/types/agent';
import { useTranscriptContextExtractor } from './useTranscriptContextExtractor';
import { isIOSBrowser } from '@/lib/pwa';
import { TurnController } from '../voice/TurnController';
import { VADProcessor } from '../voice/VADProcessor';
import { TurnControllerState, TurnState } from '../voice/types';
import { isMultiPhaseAgent } from '@/types/contextPhases';
import { useContextCompletion, REQUIRED_CONTEXT_FIELDS } from './useContextCompletion';
import { activateVoiceStartupMode, deactivateVoiceStartupMode } from '@/lib/voiceStartupMode';
export interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  type?: 'voice' | 'text' | 'file';
  fileInfo?: {
    name: string;
    type: string;
    size: number;
    url?: string;
  };
  audioUrl?: string;
}

// Highlightable elements for guided tour
export type HighlightableElement = 
  | 'paperclip' | 'swipe_left' | 'swipe_right' 
  | 'context_panel' | 'insights_panel' | 'chat_panel' 
  | 'voice_button' | 'message_input' | 'none';

// First Message settings (VAPI-style)
export interface FirstMessageSettings {
  first_message_mode: 'assistant_speaks_first' | 'user_speaks_first';
  first_message: string | null;
  greeting_delay_ms?: number;
  barge_in_enabled?: boolean;
  barge_in_grace_ms?: number;
}

interface UseVoiceChatProps {
  agentId: string;
  systemPrompt: string;
  contextData: Record<string, string>;
  knowledgeDocs: any[];
  voiceName?: string | null;
  apiKey: string;
  contextKeys?: string[];
  contextFieldLabels?: Record<string, string>; // Map of key -> human-readable label
  currentPhase?: 'demo' | 'client';
  onContextUpdate?: (key: string, value: string) => void;
  getCapturedSummary?: () => Record<string, string | null>;
  onTransitionToClient?: () => void;
  /** Callback when agent triggers a phase transition (e.g., assessment -> activation) */
  onPhaseTransition?: (from: string, to: string, data?: { business_name?: string; email?: string }) => void;
  /** Callback when activation phase is completed - triggers celebration */
  onActivationComplete?: (data: { business_name?: string; email?: string }) => void;
  onPushInsight?: (type: string, title: string, content: any, priority?: string) => void;
  onShowPanel?: (panel: 'context' | 'chat' | 'insights') => void;
  onHighlightElement?: (element: HighlightableElement) => void;
  onSendIntakeLink?: (reason: string, intakeToken: string) => void;
  // First Message settings
  firstMessageSettings?: FirstMessageSettings;
  agentName?: string;
  // VAPI-style Latency Controls - PROTECTED DEFAULT: 700ms
  vadSilenceThresholdMs?: number;
  autoLatencyMode?: boolean;
  // Data-driven behavior profile (from agent_behavior_profiles table)
  behaviorToolUsageTemplate?: string | null;
  // Agent type - Solutions Agents are demo agents
  isFeaturedAgent?: boolean;
  isTemplateDriven?: boolean;
  templateRequiredFields?: string[];
  // Client profile data for persistent memory injection
  clientProfile?: {
    contact_name?: string | null;
    business_name?: string | null;
    industry?: string | null;
    website_url?: string | null;
    contact_email?: string | null;
    contact_phone?: string | null;
    primary_goal?: string | null;
    pain_points?: string[] | null;
    services_offered?: string[] | null;
    preferred_tone?: string | null;
    brand_voice?: string | null;
    preferred_greeting?: string | null;
    current_tier?: string | null;
    package_tier?: string | null;
    products_purchased?: string[] | null;
  } | null;
}

export const useVoiceChat = ({
  agentId,
  systemPrompt,
  contextData,
  knowledgeDocs,
  voiceName,
  apiKey,
  contextKeys = [],
  contextFieldLabels = {},
  currentPhase = 'demo',
  onContextUpdate,
  getCapturedSummary,
  onTransitionToClient,
  onPhaseTransition,
  onActivationComplete,
  onPushInsight,
  onShowPanel,
  onHighlightElement,
  onSendIntakeLink,
  firstMessageSettings,
  agentName,
  // VAPI-style Latency Controls - PROTECTED DEFAULT: 700ms
  vadSilenceThresholdMs = 700,
  autoLatencyMode = false,
  // Data-driven behavior profile
  behaviorToolUsageTemplate,
  // Agent type - controls CRM sync behavior
  isFeaturedAgent = false,
  isTemplateDriven = false,
  templateRequiredFields,
  // Client profile for persistent memory
  clientProfile = null,
}: UseVoiceChatProps) => {
  const [isConnected, setIsConnected] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(80);
  const [transcript, setTranscript] = useState<Message[]>([]);
  const [contextFields, setContextFields] = useState<ContextField[]>([]);
  const [isTextOnlyMode, setIsTextOnlyMode] = useState(false); // Expose text-only mode as state
  const [lastDisconnect, setLastDisconnect] = useState<{
    code?: number;
    reason?: string;
    wasClean?: boolean;
    when: Date;
    model?: string;
    textOnly?: boolean;
    canRetry?: boolean;
  } | null>(null);
  const [lastConnectionError, setLastConnectionError] = useState<string | null>(null);
  
  // ========== CONNECTION TIMEOUT STATE ==========
  // Tracks if connection attempt is taking too long (mobile network issues)
  const [connectionTimedOut, setConnectionTimedOut] = useState(false);
  const connectionTimeoutRef = useRef<number | null>(null);
  const CONNECTION_TIMEOUT_MS = 8000; // 8 seconds before showing timeout UI
  
  // ========== THINKING STATE WATCHDOG ==========
  // Detects when agent stalls in "thinking" state for too long (response timeout)
  const thinkingWatchdogRef = useRef<number | null>(null);
  const THINKING_TIMEOUT_MS = 12000; // 12 seconds max thinking before recovery
  const lastThinkingStartRef = useRef<number>(0);
  
  // ========== AUTO-RECONNECT STATE ==========
  // CRITICAL: "No Ghost Reconnect" policy - disabled by default after user disconnect
  // Prevents the agent from unexpectedly reconnecting minutes after the call appeared to end
  const [isReconnecting, setIsReconnecting] = useState(false);
  const reconnectAttemptRef = useRef<number>(0);
  const reconnectTimerRef = useRef<number | null>(null);
  const keepAliveIntervalRef = useRef<number | null>(null);
  const maxReconnectAttempts = 3;
  const reconnectDelays = [1000, 2000, 4000]; // Exponential backoff: 1s, 2s, 4s
  const KEEP_ALIVE_INTERVAL_MS = 15000; // Send keep-alive every 15 seconds
  const SEAMLESS_RECONNECT_THRESHOLD_MS = 3000; // If reconnect < 3s, don't show disconnect to user
  const reconnectStartTimeRef = useRef<number | null>(null);
  
  // ========== CONTEXT RESTORATION ON RECONNECT ==========
  // Stores conversation summary to restore context after 1011 disconnect
  const conversationSummaryRef = useRef<{
    lastCapturedContext: Record<string, string>;
    lastAgentQuestion: string;
    transcriptLength: number;
  } | null>(null);
  // Flag to bypass normal greeting and send context restoration message instead
  const isReconnectingMidConversationRef = useRef<boolean>(false);
  
  // ========== NO GHOST RECONNECT POLICY ==========
  // Once user disconnects or connection abnormally closes, block ALL reconnect attempts
  // User must explicitly click "Start Call" to reconnect
  const userInitiatedDisconnectRef = useRef<boolean>(false);
  const reconnectBlockedRef = useRef<boolean>(false);
  const connectionFinalizedRef = useRef<boolean>(false);

  // Connection state machine (fixes "assistant speaks first" race conditions)
  type ConnectionState = 'disconnected' | 'connecting' | 'setup_sent' | 'ready' | 'error';
  const [connectionState, setConnectionState] = useState<ConnectionState>('disconnected');
  const connectionStateRef = useRef<ConnectionState>('disconnected');

  // Auto-reconnect enabled for server errors (1011, 1006), disabled for user-initiated disconnects

  const sessionRef = useRef<any>(null);
  // Becomes true only once Gemini signals setupComplete (safer than onopen on iOS Safari)
  const sessionReadyRef = useRef<boolean>(false);
  const setupCompleteRef = useRef<boolean>(false);

  // Greeting success: only true AFTER we see first agent audio (prevents "silent send" dead air)
  const greetingSentRef = useRef<boolean>(false);
  const kickoffInFlightRef = useRef<boolean>(false);
  const kickoffAttemptsRef = useRef<number>(0);
  const firstAgentAudioReceivedRef = useRef<boolean>(false);
  const kickoffRetryTimerRef = useRef<number | null>(null);
  // BUG FIX #1: Track when ANY agent output (transcript or audio) is received to cancel greeting retry
  const firstAgentOutputReceivedRef = useRef<boolean>(false);

  // Gate mic streaming until it's safe (prevents "dead air" where Gemini waits for a user audio turn)
  const micGateRef = useRef<boolean>(false);
  const greetingFallbackTimerRef = useRef<number | null>(null);
  const lastMicBlockedLogAtRef = useRef<number>(0);

  const isAgentSpeakingRef = useRef<boolean>(false);
  const latencyLoggedThisTurnRef = useRef<boolean>(false); // Throttle latency logging to once per agent turn
  
  // CRITICAL TURN-TAKING: Track when USER is actively speaking (VAD detected speech)
  const isUserSpeakingRef = useRef<boolean>(false);
  const userSpeakingStartedAtRef = useRef<number>(0);
  // Track when user started speaking to detect barge-in
  const userBargedInRef = useRef<boolean>(false);

  // CRITICAL: Track if WebSocket is actually ready to send
  const isConnectingRef = useRef<boolean>(false); // CRITICAL: Prevent duplicate connection attempts
  const audioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null); // Separate context for Gemini output audio
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const audioStreamerRef = useRef<AudioStreamer | null>(null);
  const recognitionRef = useRef<any>(null);
  const conversationIdRef = useRef<string | null>(null);
  const pendingAssistantMessageRef = useRef<string>('');
  const pendingUserMessageRef = useRef<string>(''); // Accumulate user speech fragments
  // Voice memo: accumulate PCM chunks during agent turn for replayable audio
  const pendingAudioChunksRef = useRef<Uint8Array[]>([]);
  const agentFinishedSpeakingAtRef = useRef<number>(0); // Track when agent finished to skip warmup noise
  const lastAgentMessageRef = useRef<string>(''); // Track last agent message for phase transition detection
  const pendingTextMessageRef = useRef<string>(''); // Store text message to send after auto-connect
  const isTextOnlyModeRef = useRef<boolean>(false); // Track if connected in text-only mode (no mic)
  const lastConnectInfoRef = useRef<{ model: string; textOnly: boolean } | null>(null);
  const iosKeepAliveRef = useRef<number | null>(null); // iOS-specific AudioContext keep-alive

  // STABILITY FIX: Gate mic audio while Gemini has a pending tool call
  // Sending realtimeInput during a pending toolCall causes 1008/1011 disconnect
  const pendingToolCallRef = useRef<boolean>(false);

  // Session resumption token for seamless reconnects (Google native feature)
  const sessionResumptionTokenRef = useRef<string | null>(null);

  // CRITICAL: Watchdog to unblock mic if agent stops sending audio but never sends turnComplete
  const lastAgentAudioAtRef = useRef<number>(0); // Track when we last received agent audio
  const speakingWatchdogRef = useRef<number | null>(null); // Timer to detect stalled speaking state

  // Track user utterance timing for latency diagnostics (kept for logging, not for watchdog)
  const lastUserUtteranceAtRef = useRef<number>(0);

  // Voice streaming diagnostics (to debug iOS disconnects)
  const micChunksSentRef = useRef<number>(0);
  const micSendErrorsRef = useRef<number>(0);
  const micLastSendErrorRef = useRef<string | null>(null);
  const micLastSentAtRef = useRef<number | null>(null);

  // ========== DUAL-PATH CONTEXT EXTRACTION TRACKING ==========
  // ========== DUAL-PATH CONTEXT EXTRACTION TRACKING ==========
  // Track fields captured via Gemini tool calls (primary path) to prevent fallback overwriting
  // Structure: Map<field_key, { value: string, timestamp: number }>
  const toolCapturedFieldsRef = useRef<Map<string, { value: string; timestamp: number }>>(new Map());
  // FIX 2: PERMANENT PROTECTION - Once a field is tool-captured, fallback NEVER overwrites it
  // The old debounce window allowed garbage to overwrite valid data after 3 seconds
  // Now: Tool captures are permanent for the session (until resetExtractor is called)
  const TOOL_CAPTURE_PERMANENT_PROTECTION = true; // New policy: no expiry

  // ========== NEW: Turn Controller (feature-flagged) ==========
  // Enable via URL param ?turnController=true or localStorage useTurnController=true
  const useTurnControllerEnabled = useRef<boolean>(false);
  const turnControllerRef = useRef<TurnController | null>(null);
  const vadProcessorRef = useRef<VADProcessor | null>(null);
  const [turnControllerState, setTurnControllerState] = useState<TurnControllerState | null>(null);

  // CRITICAL: Use refs for callbacks to always have latest value (avoids stale closure)
  const onContextUpdateRef = useRef(onContextUpdate);
  const getCapturedSummaryRef = useRef(getCapturedSummary);
  const onTransitionToClientRef = useRef(onTransitionToClient);
  const onPhaseTransitionRef = useRef(onPhaseTransition);
  const onActivationCompleteRef = useRef(onActivationComplete);
  const onPushInsightRef = useRef(onPushInsight);
  const onShowPanelRef = useRef(onShowPanel);
  const onHighlightElementRef = useRef(onHighlightElement);
  const onSendIntakeLinkRef = useRef(onSendIntakeLink);
  useEffect(() => {
    onContextUpdateRef.current = onContextUpdate;
    getCapturedSummaryRef.current = getCapturedSummary;
    onTransitionToClientRef.current = onTransitionToClient;
    onPhaseTransitionRef.current = onPhaseTransition;
    onActivationCompleteRef.current = onActivationComplete;
    onPushInsightRef.current = onPushInsight;
    onShowPanelRef.current = onShowPanel;
    onHighlightElementRef.current = onHighlightElement;
    onSendIntakeLinkRef.current = onSendIntakeLink;
    // PERF FIX: Removed console.log that fired on every callback ref update
    // This was logging hundreds of times per second during calls, overwhelming the system
  }, [onContextUpdate, getCapturedSummary, onTransitionToClient, onPhaseTransition, onActivationComplete, onPushInsight, onShowPanel, onHighlightElement, onSendIntakeLink]);

  // Log diagnostic event to Supabase for debugging
  // IMPORTANT: Defined before useEffect that uses it
  // v3.7 FIX: Silently ignore 401 errors after RLS security fix (expected for client-side inserts)
  const logDiagnosticEvent = useCallback(async (eventType: string, eventData: Record<string, unknown> = {}) => {
    if (!conversationIdRef.current) return;
    
    try {
      await supabase.from('call_diagnostics').insert([{
        session_id: conversationIdRef.current,
        agent_id: agentId,
        event_type: eventType,
        event_data: eventData as import('@/integrations/supabase/types').Json,
        client_timestamp: new Date().toISOString()
      }]);
    } catch {
      // v3.7: Silently ignore - client-side inserts blocked by RLS security fix (expected)
      // Edge functions use service_role key and still work
    }
  }, [agentId]);

  // RUNAWAY AGENT DETECTION: Track consecutive agent TURNS without user input (counted on turnComplete, not audio chunks)
  const consecutiveAgentTurnsRef = useRef<number>(0);
  const didAgentOutputThisTurnRef = useRef<boolean>(false);
  const RUNAWAY_THRESHOLD = 5; // Kill agent after 5 consecutive turns with no user input

  // ========== Initialize TurnController (ENABLED BY DEFAULT) ==========
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    
    // CRITICAL: TurnController is now ENABLED by default
    // Only disable if explicitly set to 'false'
    const explicitlyDisabled = urlParams.get('turnController') === 'false' || 
      localStorage.getItem('useTurnController') === 'false';
    
    useTurnControllerEnabled.current = !explicitlyDisabled;
    
    // Log startup diagnostics
    const diagnosticsEnabled = urlParams.get('diagnostics') === 'true' || 
      localStorage.getItem('turnDiagnosticsVisible') === 'true';
    
    // PERF: Stripped verbose startup diagnostics - only log if explicitly enabled
    const verboseLogs = new URLSearchParams(window.location.search).get('verboseLogs') === 'true';
    if (verboseLogs) {
      console.log('═══════════════════════════════════════════════════════════════');
      console.log('[VoiceChat] 🚀 STARTUP DIAGNOSTICS');
      console.log('[VoiceChat] TurnController:', useTurnControllerEnabled.current ? '✅ ENABLED' : '❌ DISABLED');
      console.log('[VoiceChat] Enable verbose logs: add ?verboseLogs=true to URL');
      console.log('═══════════════════════════════════════════════════════════════');
    }
    
    if (!useTurnControllerEnabled.current && verboseLogs) {
      console.warn('⚠️ WARNING: TurnController DISABLED - using legacy turn-taking');
    }
    
    if (useTurnControllerEnabled.current) {
      // Initialize TurnController with enhanced config
      // PERF: logLevel 'warn' by default - use ?diagnostics=true for debug
      turnControllerRef.current = new TurnController({
        enableDiagnostics: diagnosticsEnabled,
        logLevel: diagnosticsEnabled ? 'debug' : 'warn', // PERF: Only debug when overlay is enabled
        vadSilenceThresholdMs: vadSilenceThresholdMs,
        bargeInEnabled: true,
        bargeInGraceMs: 300,
        agentResponseTimeoutMs: 5000,
      });
      
      // Initialize VAD with 16kHz to match input AudioContext
      vadProcessorRef.current = new VADProcessor({
        sampleRate: 16000,
        energyThreshold: 0.008,
        silenceThresholdMs: vadSilenceThresholdMs,
        speechMinDurationMs: 100,
        smoothingWindowMs: 80,
      });
      
      // PERF: Only log latency config if verbose logging enabled
      if (verboseLogs) {
        console.log(`[VoiceChat] VAD Silence Threshold: ${vadSilenceThresholdMs}ms`);
      }
      
      // PERF: Removed per-property VAD logging - not needed in production
      
      // Wire VAD events to TurnController
      vadProcessorRef.current.setCallback((event, data) => {
        if (!turnControllerRef.current) return;
        
        // PERF: Only log VAD events when diagnostics overlay is enabled
        if (diagnosticsEnabled) {
          console.log(`[VoiceChat] 🎤 VAD Event: ${event}`, data);
        }
        
        if (event === 'speech_start') {
          turnControllerRef.current.processEvent({
            type: 'vad:speech_start',
            timestamp: data.timestamp,
            confidence: 1,
          });
        } else if (event === 'speech_end') {
          turnControllerRef.current.processEvent({
            type: 'vad:speech_end',
            timestamp: data.timestamp,
            silenceDurationMs: data.silenceDurationMs || 0,
          });
        }
      });
      
      // Subscribe to TurnController output events
      turnControllerRef.current.subscribe((event) => {
        if (turnControllerRef.current) {
          setTurnControllerState(turnControllerRef.current.getState());
        }
        
        switch (event.type) {
          case 'output:state_transition':
            // PERF: Only log state transitions when diagnostics enabled
            if (diagnosticsEnabled) {
              console.log(`[TurnController] 🔄 State: ${event.from} → ${event.to} (${event.reason})`);
            }
            // Always log to call_diagnostics table (async, low overhead)
            logDiagnosticEvent('turn_state_transition', {
              from: event.from,
              to: event.to,
              reason: event.reason,
            });
            break;
            
          case 'output:audio_command':
            if (event.command === 'stop') {
              // PERF: Only log audio commands when diagnostics enabled
              if (diagnosticsEnabled) {
                console.log('[TurnController] 🛑 STOP AUDIO command - stopping TTS');
              }
              if (audioStreamerRef.current) {
                audioStreamerRef.current.stop();
              }
              isAgentSpeakingRef.current = false;
              setIsSpeaking(false);
            }
            break;
            
          case 'output:diagnostic':
            // PERF: Only log diagnostics when explicitly enabled
            if (diagnosticsEnabled) {
              console.log(`[TurnController] 📊 [${event.category}]: ${event.message}`, event.data);
            }
            // Always log CRITICAL diagnostics to DB
            if (event.message.includes('EMERGENCY') || event.message.includes('AUTO-RESET')) {
              logDiagnosticEvent(event.message.includes('EMERGENCY') ? 'emergency_reset' : 'auto_reset', {
                category: event.category,
                message: event.message,
                ...event.data,
              });
            }
            break;
        }
      });
    }
    
    return () => {
      turnControllerRef.current?.reset();
      vadProcessorRef.current?.reset();
    };
  }, [logDiagnosticEvent]);

  const logTelemetry = (event: string, data?: unknown) => {
    const ts = new Date().toISOString();
    // Keep logs compact but searchable
    console.log(`[VoiceChat][TELEMETRY ${ts}] ${event}`, data ?? '');
  };

  const updateConnectionState = useCallback((newState: ConnectionState) => {
    connectionStateRef.current = newState;
    setConnectionState(newState);
    console.log(`[VoiceChat][CONNECTION] State: ${newState}`);
  }, []);

  const clearGreetingTimers = () => {
    if (greetingFallbackTimerRef.current) {
      clearTimeout(greetingFallbackTimerRef.current);
      greetingFallbackTimerRef.current = null;
    }
    if (kickoffRetryTimerRef.current) {
      clearTimeout(kickoffRetryTimerRef.current);
      kickoffRetryTimerRef.current = null;
    }
  };

  // CRITICAL: Clear speaking watchdog timer
  const clearSpeakingWatchdog = () => {
    if (speakingWatchdogRef.current) {
      clearTimeout(speakingWatchdogRef.current);
      speakingWatchdogRef.current = null;
    }
  };

  // NOTE: No-response watchdog REMOVED - was actively interfering with Gemini's natural timing
  // Let the model handle response pacing without client-side interruptions


  // CRITICAL: Force unblock mic and reset speaking state (prevents permanent deadlock)
  const forceUnblockMic = useCallback((reason: string) => {
    console.warn('[VoiceChat] ⚠️ FORCE UNBLOCK MIC:', reason);
    logTelemetry('force_unblock_mic', { reason });
    
    isAgentSpeakingRef.current = false;
    setIsSpeaking(false);
    setIsListening(!isTextOnlyModeRef.current);
    agentFinishedSpeakingAtRef.current = Date.now();
    pendingUserMessageRef.current = ''; // Clear any garbage accumulated during stall
    clearSpeakingWatchdog();
  }, []);

  // CRITICAL TURN-TAKING: Handle user barge-in - immediately stop agent and let user speak
  const handleUserBargeIn = useCallback(() => {
    if (!isAgentSpeakingRef.current) return; // Only handle if agent is currently speaking
    
    console.log('[VoiceChat] 🛑 BARGE-IN DETECTED: User started speaking while agent was talking');
    logTelemetry('user_barge_in', { 
      agentWasSpeaking: true, 
      msSinceAgentStarted: Date.now() - lastAgentAudioAtRef.current 
    });
    
    // Log diagnostic
    logDiagnosticEvent('barge_in', { 
      userSpeakingStartedAt: userSpeakingStartedAtRef.current,
      pendingAgentText: pendingAssistantMessageRef.current.substring(0, 50) 
    });
    
    // 1. IMMEDIATELY stop TTS playback
    if (audioStreamerRef.current) {
      console.log('[VoiceChat] 🔇 Stopping TTS audio due to barge-in');
      audioStreamerRef.current.stop();
    }

    // 2. Mark agent as not speaking (allows mic to stream again)
    isAgentSpeakingRef.current = false;
    setIsSpeaking(false);
    setIsListening(true);
    
    // 3. Clear pending agent message (partial response that was interrupted)
    pendingAssistantMessageRef.current = '';
    
    // 4. Mark that user barged in (prevents agent from immediately re-speaking)
    userBargedInRef.current = true;
    
    // 5. Clear speaking watchdog
    clearSpeakingWatchdog();
    
    console.log('[VoiceChat] ✅ Barge-in handled - agent stopped, user can speak');
  }, [logDiagnosticEvent]);

  // CRITICAL: Start watchdog that unblocks mic if agent stops sending audio
  const startSpeakingWatchdog = useCallback(() => {
    clearSpeakingWatchdog();
    speakingWatchdogRef.current = window.setTimeout(() => {
      // Only trigger if we're still marked as speaking but haven't received audio recently
      const msSinceLastAudio = Date.now() - lastAgentAudioAtRef.current;
      if (isAgentSpeakingRef.current && msSinceLastAudio > 1500) {
        forceUnblockMic(`no_audio_for_${msSinceLastAudio}ms`);
      }
    }, 2000); // Check after 2 seconds
  }, [forceUnblockMic]);

  // NOTE: No-response watchdog REMOVED - was actively interfering with Gemini's natural timing
  // Let the model handle response pacing naturally without client-side interventions

  // ========== THINKING STATE WATCHDOG ==========
  // Detects when agent stalls in "thinking" state for too long and attempts recovery
  const clearThinkingWatchdog = useCallback(() => {
    if (thinkingWatchdogRef.current) {
      clearTimeout(thinkingWatchdogRef.current);
      thinkingWatchdogRef.current = null;
    }
  }, []);

  const startThinkingWatchdog = useCallback(() => {
    clearThinkingWatchdog();
    lastThinkingStartRef.current = Date.now();
    
    thinkingWatchdogRef.current = window.setTimeout(() => {
      // Only trigger if we're still connected but haven't received agent response
      const msSinceThinkingStart = Date.now() - lastThinkingStartRef.current;
      const isStillWaiting = !isAgentSpeakingRef.current && sessionRef.current && sessionReadyRef.current;
      
      if (isStillWaiting && msSinceThinkingStart >= THINKING_TIMEOUT_MS) {
        console.warn('[VoiceChat] ⏰ THINKING TIMEOUT: Agent stalled for', msSinceThinkingStart, 'ms');
        logDiagnosticEvent('thinking_timeout', {
          msSinceThinkingStart,
          turnControllerState: turnControllerRef.current?.getState()?.currentState,
        });
        
        // Recovery attempt: Send a gentle nudge to the agent
        if (sessionRef.current) {
          try {
            console.log('[VoiceChat] 🔄 Attempting thinking recovery nudge');
            sessionRef.current.sendRealtimeInput({
              text: '[SYSTEM: The user is waiting for your response. Please continue.]',
            });
            logTelemetry('thinking_recovery_sent');
          } catch (err) {
            console.error('[VoiceChat] Failed to send thinking recovery nudge:', err);
          }
        }
      }
    }, THINKING_TIMEOUT_MS);
  }, [clearThinkingWatchdog, logDiagnosticEvent]);

  const openMicGate = (reason: string) => {
    if (!micGateRef.current) {
      micGateRef.current = true;
      console.log('[VoiceChat] 🎤 Mic gate opened:', reason);
      logTelemetry('mic_unblocked', { reason });
    }
    clearGreetingTimers();
  };

  // ========== KEEP-ALIVE PING SYSTEM ==========
  // CRITICAL: DISABLED - The keep-alive ping causes Gemini 1011 "Internal Error" disconnects
  // The silent audio chunk is treated as an invalid message by the Gemini Live API
  const ENABLE_GEMINI_KEEP_ALIVE_PING = false;
  
  // Sends periodic pings to prevent Gemini from timing out idle connections
  const startKeepAlivePing = useCallback(() => {
    // GUARD: Skip if keep-alive is disabled
    if (!ENABLE_GEMINI_KEEP_ALIVE_PING) {
      console.log('[VoiceChat] 💓 Keep-alive DISABLED - skipping');
      return;
    }
    // Clear any existing interval
    if (keepAliveIntervalRef.current) {
      clearInterval(keepAliveIntervalRef.current);
      keepAliveIntervalRef.current = null;
    }
    
    keepAliveIntervalRef.current = window.setInterval(() => {
      if (!sessionRef.current || !sessionReadyRef.current) {
        console.log('[VoiceChat] 💓 Keep-alive skipped - session not ready');
        return;
      }
      // Skip keep-alive during pending tool calls (would cause 1008 disconnect)
      if (pendingToolCallRef.current) {
        console.log('[VoiceChat] 💓 Keep-alive skipped - pending tool call');
        return;
      }

      // Send a silent ping by sending empty audio (keeps connection alive without triggering speech)
      // Alternative: could use a text message but audio ping is less intrusive
      try {
        // Create a small silent audio chunk (100ms of silence at 16kHz)
        const silentSamples = new Int16Array(1600); // 100ms at 16kHz = 1600 samples
        const uint8Array = new Uint8Array(silentSamples.buffer);
        const base64Silence = btoa(String.fromCharCode(...uint8Array.slice(0, 100))); // Just enough to ping

        sessionRef.current.sendRealtimeInput({
          audio: {
            data: base64Silence,
            mimeType: 'audio/pcm;rate=16000',
          },
        });
        console.log('[VoiceChat] 💓 Keep-alive ping sent');
      } catch (err) {
        console.warn('[VoiceChat] 💓 Keep-alive ping failed:', err);
      }
    }, KEEP_ALIVE_INTERVAL_MS);
    
    console.log('[VoiceChat] 💓 Keep-alive started (interval:', KEEP_ALIVE_INTERVAL_MS, 'ms)');
  }, []);

  const stopKeepAlivePing = useCallback(() => {
    if (keepAliveIntervalRef.current) {
      clearInterval(keepAliveIntervalRef.current);
      keepAliveIntervalRef.current = null;
      console.log('[VoiceChat] 💓 Keep-alive stopped');
    }
  }, []);

  // ========== AUTO-RECONNECT SYSTEM ==========
  // Seamlessly reconnects on Gemini server errors (code 1011, 1006)
  const clearReconnectTimer = useCallback(() => {
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
  }, []);

  const shouldAutoReconnect = useCallback((code?: number): boolean => {
    // ========== NO GHOST RECONNECT POLICY ==========
    // NEVER auto-reconnect if:
    // 1. User explicitly disconnected
    // 2. Reconnect was already blocked (abnormal close safety window expired)
    // 3. Connection was already finalized
    if (userInitiatedDisconnectRef.current) {
      console.log('[VoiceChat] 🚫 NO GHOST RECONNECT: User initiated disconnect - blocking auto-reconnect');
      return false;
    }
    if (reconnectBlockedRef.current) {
      console.log('[VoiceChat] 🚫 NO GHOST RECONNECT: Reconnect blocked - user must click Start Call');
      return false;
    }
    if (connectionFinalizedRef.current) {
      console.log('[VoiceChat] 🚫 NO GHOST RECONNECT: Connection already finalized');
      return false;
    }
    
   // v3.9 FIX: Store conversation context BEFORE allowing reconnect
   // This ensures we can restore the conversation state after reconnection
   if (code === 1011 || code === 1006 || code === 1008) {
     // Store current conversation state for restoration
     const capturedSummary = getCapturedSummary?.() || {};
     const lastAgentMsg = transcript.filter(m => m.role === 'assistant').slice(-1)[0];
     
     conversationSummaryRef.current = {
       lastCapturedContext: capturedSummary as Record<string, string>,
       lastAgentQuestion: lastAgentMsg?.content || '',
       transcriptLength: transcript.length
     };
     
     // Flag that we're reconnecting mid-conversation
     isReconnectingMidConversationRef.current = true;
     
     console.log('[VoiceChat] 💾 Conversation state saved for reconnect:', {
       fields: Object.keys(capturedSummary).length,
       lastQuestion: lastAgentMsg?.content.substring(0, 50) || 'none'
     });
   }
   
    // Auto-reconnect ONLY for very recent server errors:
    // 1011 = internal error, 1006 = abnormal closure, 1008 = policy violation (often during heavy tool calls)
    // BUG FIX #5: Added 1008 to allow reconnect during heavy tool calling periods
    if (code === 1011 || code === 1006 || code === 1008) {
      const withinAttemptLimit = reconnectAttemptRef.current < maxReconnectAttempts;
      if (withinAttemptLimit) {
        console.log('[VoiceChat] 🔄 Auto-reconnect allowed for server error:', code);
        return true;
      }
    }
    
    // Don't auto-reconnect for normal closures (1000) or other codes
    return false;
}, [getCapturedSummary, transcript]);

  // This will be set after connect is defined
  const attemptReconnectRef = useRef<(() => Promise<void>) | null>(null);

  const addMessage = useCallback((
    role: 'user' | 'assistant',
    content: string,
    type: 'voice' | 'text' | 'file' = 'voice',
    fileInfo?: Message['fileInfo'],
    audioUrl?: string
  ) => {
    if (!content.trim() && !fileInfo) return;
    setTranscript((prev) => [
      ...prev,
      {
        role,
        content: content.trim(),
        timestamp: new Date(),
        type,
        fileInfo,
        audioUrl,
      },
    ]);
  }, []);

  const updateContextField = useCallback((key: string, value: string) => {
    console.log('[VoiceChat] 🎯 updateContextField called:', { key, value });
    console.log('[VoiceChat] 🎯 onContextUpdateRef.current exists:', !!onContextUpdateRef.current);
    
    // Update local context fields
    setContextFields((prev) => {
      console.log('[VoiceChat] 🎯 Updating local contextFields, prev:', prev);
      return prev.map((field) => 
        field.key === key ? { ...field, value } : field
      );
    });
    
    // CRITICAL: Use ref to always get latest callback (avoids stale closure issues)
    if (onContextUpdateRef.current) {
      console.log('[VoiceChat] 🎯 Calling onContextUpdateRef.current callback');
      onContextUpdateRef.current(key, value);
    } else {
      console.log('[VoiceChat] ⚠️ No onContextUpdate callback in ref!');
    }
  }, []); // No dependencies needed - uses ref for callback

  // Track current phase for context extraction - sync with prop
  const currentPhaseRef = useRef<'demo' | 'client'>(currentPhase);
  useEffect(() => {
    currentPhaseRef.current = currentPhase;
    console.log('[VoiceChat] 🔄 Phase updated to:', currentPhase);
  }, [currentPhase]);
  
  // ========== DUAL-PATH CONTEXT EXTRACTION SYSTEM ==========
  // Primary path: Gemini tool calls (update_context) - handled in message handler
  // Fallback path: Transcript pattern extraction (useTranscriptContextExtractor)
  // 
  // The fallback path runs in PARALLEL but respects tool captures:
  // - If tool captured a field within debounce window, skip that field in fallback
  // - If tool didn't capture, fallback extraction fills the gap
  
  // Wrapper to handle deduplication with tool-captured fields
  // FIX 2: PERMANENT PROTECTION - Fallback NEVER overwrites tool-captured fields
  const dualPathUpdateContextField = useCallback((key: string, value: string) => {
    const now = Date.now();
    const toolCapture = toolCapturedFieldsRef.current.get(key);
    
    // CRITICAL FIX: If tool EVER captured this field, NEVER allow fallback to overwrite
    // The old 3-second debounce allowed garbage like "In The Real Estate" to overwrite valid names
    if (toolCapture) {
      console.log(`[VoiceChat] 🛡️ FALLBACK BLOCKED: Field "${key}" was captured by tool - fallback cannot overwrite`);
      console.log(`[VoiceChat]    Protected value: "${toolCapture.value}" | Rejected fallback: "${value}"`);
      
      // Log the protection for telemetry
      logDiagnosticEvent('context_update_fallback_blocked', {
        source: 'transcript_extractor',
        field_key: key,
        rejected_fallback_value: value.substring(0, 50),
        protected_tool_value: toolCapture.value.substring(0, 50),
        tool_capture_age_ms: now - toolCapture.timestamp,
        policy: 'permanent_protection',
      });
      return; // BLOCK - tool capture is permanent protection
    }
    
    // Fallback path: Apply the update (only for fields tool never captured)
    console.log(`[VoiceChat] ✅ CONTEXT UPDATE (FALLBACK PATH - EXTRACTOR): ${key} = "${value}"`);
    
    // Log successful fallback extraction
    logDiagnosticEvent('context_update_fallback_success', {
      source: 'transcript_extractor',
      field_key: key,
      field_value: value.substring(0, 100),
      reason: 'no_tool_capture',
    });
    
    // Apply the actual update
    updateContextField(key, value);
  }, [updateContextField, logDiagnosticEvent]);
  
  // Initialize the transcript extractor with our dual-path wrapper
  const { extractAndUpdate: extractContextFromTranscript, reset: resetExtractor } = useTranscriptContextExtractor(
    dualPathUpdateContextField, // Use the wrapper with deduplication logic
    currentPhase, // Pass actual phase prop so extractor can use correct field mappings
    () => {
      // Trigger phase transition via ref (avoids stale closure)
      if (onTransitionToClientRef.current) {
        console.log('[VoiceChat] 🔄 Phase transition callback triggered!');
        onTransitionToClientRef.current();
      }
    }
  );

  // Trigger call analysis for auto-learning knowledge system
  const triggerCallAnalysis = useCallback(async (
    sessionId: string,
    transcriptMessages: Message[],
    capturedContext: Record<string, string>
  ) => {
    try {
      console.log('[VoiceChat] 🧠 Triggering call analysis for auto-learning');
      
      // Format transcript for analysis
      const formattedTranscript = transcriptMessages.map(msg => ({
        role: msg.role,
        content: msg.content,
        timestamp: msg.timestamp.toISOString()
      }));
      
      // Only analyze if there's meaningful conversation (at least 2 messages)
      if (formattedTranscript.length < 2) {
        console.log('[VoiceChat] Skipping analysis - conversation too short');
        return;
      }
      
      const { error } = await supabase.functions.invoke('analyze-call', {
        body: {
          conversation_id: sessionId,
          agent_id: agentId,
          transcript: formattedTranscript,
          context_data: capturedContext
        }
      });
      
      if (error) {
        console.error('[VoiceChat] ❌ Call analysis failed:', error);
      } else {
        console.log('[VoiceChat] ✅ Call analysis triggered successfully');
      }
    } catch (err) {
      console.error('[VoiceChat] ❌ Error triggering call analysis:', err);
    }
  }, [agentId]);

  const disconnect = useCallback(() => {
    console.log('[VoiceChat] 🛑 Disconnect requested by user');
    logTelemetry('disconnect_requested');

    // Re-enable UI motion immediately on disconnect
    deactivateVoiceStartupMode();

    // ========== NO GHOST RECONNECT: Mark user-initiated disconnect ==========
    userInitiatedDisconnectRef.current = true;
    reconnectBlockedRef.current = true;
    connectionFinalizedRef.current = true;
    console.log('[VoiceChat] 🚫 NO GHOST RECONNECT: User disconnect - all reconnects blocked');

    // Reset connection + greeting state
    updateConnectionState('disconnected');
    setupCompleteRef.current = false;
    sessionReadyRef.current = false;
    kickoffInFlightRef.current = false;
    greetingSentRef.current = false;
    firstAgentAudioReceivedRef.current = false;
    micGateRef.current = false;
    pendingToolCallRef.current = false;
    sessionResumptionTokenRef.current = null; // Clear resumption on user-initiated disconnect
    clearGreetingTimers();
    clearSpeakingWatchdog();
    clearThinkingWatchdog();
    setConnectionTimedOut(false);
    
    // Clear connection timeout watchdog
    if (connectionTimeoutRef.current) {
      clearTimeout(connectionTimeoutRef.current);
      connectionTimeoutRef.current = null;
    }

    // Capture current transcript and context before cleanup
    const currentSessionId = conversationIdRef.current;
    const currentTranscript = [...transcript];
    const capturedContext = getCapturedSummaryRef.current?.() || {};

    if (sessionRef.current) {
      console.log('[VoiceChat] Closing Gemini session');
      sessionRef.current = null;
    }
    sessionReadyRef.current = false; // CRITICAL: Mark session as not ready
    micGateRef.current = false;

    if (greetingFallbackTimerRef.current) {
      clearTimeout(greetingFallbackTimerRef.current);
      greetingFallbackTimerRef.current = null;
    }

    // Clear iOS keep-alive interval
    if (iosKeepAliveRef.current) {
      console.log('[VoiceChat] Clearing iOS keep-alive interval');
      clearInterval(iosKeepAliveRef.current);
      iosKeepAliveRef.current = null;
    }

    // ========== CLEAR ALL AUTO-RECONNECT TIMERS ==========
    // User explicitly disconnected - cancel any pending reconnect
    stopKeepAlivePing();
    clearReconnectTimer();
    reconnectAttemptRef.current = 0;
    setIsReconnecting(false);

    if (processorRef.current) {
      console.log('[VoiceChat] Disconnecting audio processor');
      processorRef.current.disconnect();
      processorRef.current = null;
    }

    if (mediaStreamRef.current) {
      console.log('[VoiceChat] Stopping media stream');
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }

    if (audioStreamerRef.current) {
      console.log('[VoiceChat] Stopping AudioStreamer');
      audioStreamerRef.current.stop();
      audioStreamerRef.current = null;
    }

    if (audioContextRef.current) {
      console.log('[VoiceChat] Closing INPUT AudioContext');
      audioContextRef.current.close();
      audioContextRef.current = null;
    }

    if (outputAudioContextRef.current) {
      console.log('[VoiceChat] Closing OUTPUT AudioContext');
      outputAudioContextRef.current.close();
      outputAudioContextRef.current = null;
    }

    // Web Speech API disabled - recognitionRef no longer used

    setIsConnected(false);
    setIsListening(false);
    setIsSpeaking(false);
    resetExtractor(); // Reset extracted context for next conversation
    toolCapturedFieldsRef.current.clear(); // Clear tool-captured fields tracking
    
    // ========== FINALIZE CONVERSATION IMMEDIATELY ==========
    // CRITICAL: Always finalize ended_at on disconnect to prevent ghost sessions
    if (currentSessionId) {
      console.log('[VoiceChat] 📝 Finalizing conversation log:', currentSessionId);
      supabase
        .from('conversation_logs')
        .update({ ended_at: new Date().toISOString() })
        .eq('session_id', currentSessionId)
        .then(({ error }) => {
          if (error) {
            console.error('[VoiceChat] Failed to update conversation end time', error);
          } else {
            console.log('[VoiceChat] ✅ Conversation finalized with ended_at');
          }
        });
      
      // Trigger call analysis for auto-learning (async, don't await)
      triggerCallAnalysis(currentSessionId, currentTranscript, capturedContext as Record<string, string>);
      
      conversationIdRef.current = null;
    }
    
    toast.info('Disconnected from agent');
  }, [resetExtractor, transcript, triggerCallAnalysis]);

  const base64ToArrayBuffer = (base64: string): ArrayBuffer => {
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes.buffer;
  };

  // Safari/iOS-safe base64 encoding (fast + avoids huge temporary arrays)
  const uint8ToBase64 = (bytes: Uint8Array): string => {
    // Based on MDN's base64 encoding pattern, optimized for typed arrays.
    const base64abc =
      'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

    let result = '';
    let i = 0;
    const l = bytes.length;

    for (; i + 2 < l; i += 3) {
      const n = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
      result +=
        base64abc[(n >> 18) & 63] +
        base64abc[(n >> 12) & 63] +
        base64abc[(n >> 6) & 63] +
        base64abc[n & 63];
    }

    if (i < l) {
      const n = (bytes[i] << 16) | ((i + 1 < l ? bytes[i + 1] : 0) << 8);
      result += base64abc[(n >> 18) & 63] + base64abc[(n >> 12) & 63];
      result += i + 1 < l ? base64abc[(n >> 6) & 63] : '=';
      result += '=';
    }

    return result;
  };

  const connect = useCallback(async (options?: { textOnly?: boolean }) => {
    const textOnly = options?.textOnly ?? false;
    console.log('[VoiceChat] Starting connect()', { agentId, textOnly });
    logTelemetry('connect_start', { textOnly });
    updateConnectionState('connecting');

    // PERF: Throttle UI motion during the first few seconds of voice startup
    // This reduces main-thread style churn that can cause choppy greetings / disconnects.
    activateVoiceStartupMode(5000);

    // ========== NO GHOST RECONNECT: Reset flags on EXPLICIT user connection ==========
    // User explicitly clicked "Start Call" - allow this new connection
    userInitiatedDisconnectRef.current = false;
    reconnectBlockedRef.current = false;
    connectionFinalizedRef.current = false;
    console.log('[VoiceChat] ✅ NO GHOST RECONNECT: Flags reset for new user-initiated connection');

    // CRITICAL: Prevent duplicate connection attempts
    // FIX: Check ref state, not React state - React state may be stale during auto-reconnect
    if (isConnectingRef.current) {
      console.log('[VoiceChat] Already connecting, ignoring duplicate request');
      return;
    }
    // FIX: Use connectionStateRef instead of isConnected to avoid stale closure during reconnect
    if (connectionStateRef.current === 'ready' || connectionStateRef.current === 'setup_sent') {
      console.log('[VoiceChat] Already connected (ref check), ignoring');
      return;
    }

    if (!agentId) {
      console.error('[VoiceChat] Missing agentId, cannot connect');
      toast.error('Missing agent configuration');
      return;
    }

    if (!apiKey) {
      console.error('[VoiceChat] ❌ Missing API key');
      toast.error('Missing Gemini API key');
      return;
    }
    
    // Log API key info for debugging (don't log full key!)
    console.log('[VoiceChat] 🔑 API key check:', { 
      hasKey: !!apiKey, 
      length: apiKey?.length, 
      prefix: apiKey?.substring(0, 8) + '...',
      suffix: '...' + apiKey?.substring(apiKey.length - 4)
    });

    isConnectingRef.current = true;
    isTextOnlyModeRef.current = textOnly;
    setIsTextOnlyMode(textOnly); // Sync state with ref
    setLastDisconnect(null);
    setLastConnectionError(null);
    setConnectionTimedOut(false); // Reset timeout state
    
    // ========== CONNECTION TIMEOUT WATCHDOG ==========
    // Start a timer that will fire if connection takes too long (mobile network issues)
    if (connectionTimeoutRef.current) {
      clearTimeout(connectionTimeoutRef.current);
    }
    connectionTimeoutRef.current = window.setTimeout(() => {
      // Only trigger if we're still in connecting state
      if (isConnectingRef.current && !sessionReadyRef.current) {
        console.warn('[VoiceChat] ⏰ CONNECTION TIMEOUT: Handshake taking too long');
        logDiagnosticEvent('connection_timeout', {
          textOnly,
          timeoutMs: CONNECTION_TIMEOUT_MS,
          sessionReady: sessionReadyRef.current,
          setupComplete: setupCompleteRef.current,
        });
        setConnectionTimedOut(true);
        // Don't force disconnect - let user see the timeout UI and retry
      }
    }, CONNECTION_TIMEOUT_MS);

    // Reset session readiness flags for a clean start (important for iOS Safari)
    sessionReadyRef.current = false;
    setupCompleteRef.current = false;
    
    // CRITICAL FIX: Check if this is a reconnect with existing conversation
    // If transcript already has messages, SKIP greeting on reconnect to prevent duplicates
    const isReconnectWithConversation = transcript.length > 0;
    
    if (isReconnectWithConversation) {
      // Reconnect: Pretend greeting already happened to skip re-sending
      console.log('[VoiceChat] 🔄 Reconnect detected - skipping greeting (transcript has', transcript.length, 'messages)');
      greetingSentRef.current = true;
      kickoffInFlightRef.current = false;
      kickoffAttemptsRef.current = 0;
      firstAgentAudioReceivedRef.current = true; // Prevent any greeting retry logic
      firstAgentOutputReceivedRef.current = true; // BUG FIX #1: Also set output flag
      micGateRef.current = true; // Allow mic immediately on reconnect
    } else {
      // Fresh call: Reset all greeting flags for clean start
      greetingSentRef.current = false;
      kickoffInFlightRef.current = false;
      kickoffAttemptsRef.current = 0;
      firstAgentAudioReceivedRef.current = false;
      firstAgentOutputReceivedRef.current = false; // BUG FIX #1: Reset output flag
      micGateRef.current = false;
    }
    clearGreetingTimers();

    isAgentSpeakingRef.current = false;

    if (greetingFallbackTimerRef.current) {
      clearTimeout(greetingFallbackTimerRef.current);
      greetingFallbackTimerRef.current = null;
    }

    console.log('[VoiceChat] isConnectingRef set to true, textOnly:', textOnly);

    try {
      // CRITICAL: Clean up any existing AudioContexts before creating new ones
      if (audioContextRef.current) {
        console.log('[VoiceChat] Closing existing INPUT AudioContext before reconnect');
        try { await audioContextRef.current.close(); } catch (e) {}
        audioContextRef.current = null;
      }
      if (outputAudioContextRef.current) {
        console.log('[VoiceChat] Closing existing OUTPUT AudioContext before reconnect');
        try { await outputAudioContextRef.current.close(); } catch (e) {}
        outputAudioContextRef.current = null;
      }

      // Only request microphone and set up audio if NOT text-only mode
      if (!textOnly) {
        console.log('[VoiceChat] Requesting microphone access');
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        console.log('[VoiceChat] Microphone access granted');
        mediaStreamRef.current = stream;

        // CRITICAL: Use 16kHz for INPUT (mic → Gemini) to match mimeType
        console.log('[VoiceChat] Creating INPUT AudioContext at 16kHz');
        audioContextRef.current = new AudioContext({ sampleRate: 16000 });
        
        if (audioContextRef.current.state === 'suspended') {
          await audioContextRef.current.resume();
        }

        // CRITICAL: Use 24kHz for OUTPUT (Gemini → speakers) - Gemini outputs 24kHz PCM
        console.log('[VoiceChat] Creating OUTPUT AudioContext at 24kHz for Gemini audio');
        const outputContext = new AudioContext({ sampleRate: 24000 });
        outputAudioContextRef.current = outputContext; // Store in ref for cleanup
        if (outputContext.state === 'suspended') {
          await outputContext.resume();
        }

        audioStreamerRef.current = new AudioStreamer(outputContext);
        audioStreamerRef.current.gainNode.gain.value = volume / 100;
        
        // CRITICAL: Wire up onComplete callback to detect when audio playback finishes
        // This is a backup to unblock mic if turnComplete never arrives
        audioStreamerRef.current.onComplete = () => {
          console.log('[VoiceChat] 🔊 AudioStreamer.onComplete fired');
          // Only trigger if we're still marked as speaking
          if (isAgentSpeakingRef.current) {
            console.log('[VoiceChat] 🔊 Audio playback finished, starting watchdog for turnComplete');
            // Give Gemini 1.5s to send turnComplete, then force-unblock
            startSpeakingWatchdog();
          }
        };
        
        // iOS-specific: Set up AudioContext keep-alive to prevent suspension
        if (isIOSBrowser()) {
          console.log('[VoiceChat] 🍎 iOS detected - setting up AudioContext keep-alive');
          iosKeepAliveRef.current = window.setInterval(async () => {
            // Resume INPUT AudioContext if suspended
            if (audioContextRef.current?.state === 'suspended') {
              console.log('[VoiceChat] 🍎 iOS: Resuming suspended INPUT AudioContext');
              try {
                await audioContextRef.current.resume();
              } catch (e) {
                console.error('[VoiceChat] 🍎 iOS: Failed to resume INPUT AudioContext', e);
              }
            }
            // Resume OUTPUT AudioContext if suspended
            if (outputAudioContextRef.current?.state === 'suspended') {
              console.log('[VoiceChat] 🍎 iOS: Resuming suspended OUTPUT AudioContext');
              try {
                await outputAudioContextRef.current.resume();
              } catch (e) {
                console.error('[VoiceChat] 🍎 iOS: Failed to resume OUTPUT AudioContext', e);
              }
            }
          }, 500); // Check every 500ms - aggressive for iOS
        }
      } else {
        console.log('[VoiceChat] Text-only mode - skipping microphone and audio setup');
      }

      console.log('[VoiceChat] Initializing Gemini AI');
      const ai = new GoogleGenAI({ apiKey });
      
      // DISABLED: Web Speech API - redundant with Gemini's inputTranscription and consumes CPU
      // Gemini's built-in transcription is more reliable and doesn't duplicate VAD processing
      // This was a major source of latency - running parallel speech recognition
      console.log('[VoiceChat] 🚫 Web Speech API DISABLED - using Gemini inputTranscription only (faster)');
      
      // Build enhanced system prompt
      // DATA-DRIVEN ARCHITECTURE: Behavior comes from agent_behavior_profiles table
      // The behaviorToolUsageTemplate is fetched from the database and passed in
      let enhancedPrompt = systemPrompt;
      
      // ========== v5.2 GOAL-DRIVEN CONTEXT COLLECTION ==========
      // Multi-phase agents need INITIAL goal-driven instructions (like Solutions Agents)
      // The goal is baked into the system prompt at setup - not injected mid-call.
      const isMultiPhase = isMultiPhaseAgent(agentName || '');
      
      if (isMultiPhase && contextKeys.length > 0 && !isTemplateDriven) {
        console.log('[VoiceChat] 🎯 Adding v6.0 EXPERIENCE-FIRST instructions for multi-phase agent');
        const goalDrivenInstructions = `
## v6.0 EXPERIENCE-FIRST DEMO FLOW

Show the caller what MyAgent feels like by BEING their AI receptionist. Ask ONE question at a time and save each answer immediately with update_context().

### PHASE 1: EXPERIENCE (~60 seconds)
1. full_name - "Hi! I'm ${agentName || '[AGENT_NAME]'} with MyAgent. Who do I have the pleasure of speaking with?"
   → Save full_name immediately.
2. business_type - "Nice to meet you, [name]! What kind of business do you run?"
   → Save business_type immediately.
3. THE ROLE-PLAY (this is the magic moment):
   "Awesome — let me show you what this would sound like. Imagine someone just called your [business_type]..."
   Then role-play a realistic 20-30 second incoming call for their specific industry. Fully commit — sound like a REAL receptionist taking a REAL call. Be vivid and specific.

### PHASE 2: REALIZE (~30 seconds)
4. Break character: "That's what your callers would experience — 24/7, never missing a beat. Pretty cool, right?"
5. missed_calls_estimate - "Roughly how many calls do you think you miss in a typical week?"
   → Save missed_calls_estimate. If they deflect, that's fine — move to Phase 3.
6. Quick value: "Even if it's just [X] calls a week — at a few hundred bucks each, that adds up fast. MyAgent catches every single one."

### PHASE 3: CLOSE (~60 seconds)
7. "Want to try this with your actual business? I can get you set up in about 2 minutes — just need your email and I'll send you the login."
8. email - Save immediately when provided.
9. phone - "And is this the best number to forward calls from?" (optional)
10. Call complete_onboarding() after collecting email.

**IF HESITANT:** "No pressure at all — want me to just email you the details so you can check it out when you're ready?"

🔚 WARM CLOSE: "Thank you so much for checking out MyAgent, [name]! I'll get that sent over right away. Have an awesome day!"

## CRITICAL RULES
- Do NOT ask multiple questions back-to-back
- Do NOT skip the role-play — it IS the pitch
- Do NOT ask about "customer lifetime value" or "average deal size"
- Save context IMMEDIATELY when info is shared
`;
        enhancedPrompt += '\n\n' + goalDrivenInstructions;
      }
      
      // Append behavior profile tool usage instructions if available (from database)
      // This replaces all hard-coded behavior strings - behavior is now data-driven
      if (behaviorToolUsageTemplate && contextKeys.length > 0 && !isTemplateDriven) {
        console.log('[VoiceChat] 📋 Using data-driven behavior profile from database');
        enhancedPrompt += '\n\n' + behaviorToolUsageTemplate;
      } else if (contextKeys.length > 0 && !isMultiPhase) {
        // Minimal fallback for non-multi-phase agents without behavior profile
        console.log('[VoiceChat] ⚠️ No behavior profile - using minimal fallback');
        const fallbackReminder = `
When the user shares information, use update_context() to save it.
Available fields: ${contextKeys.join(', ')}
`;
        enhancedPrompt += fallbackReminder;
      }
      
      // ── Inject client profile (persistent memory) into system prompt ──
      if (clientProfile) {
        const profileFields: string[] = [];
        if (clientProfile.contact_name) profileFields.push(`Name: ${clientProfile.contact_name}`);
        if (clientProfile.business_name) profileFields.push(`Business: ${clientProfile.business_name}`);
        if (clientProfile.industry) profileFields.push(`Industry: ${clientProfile.industry}`);
        if (clientProfile.website_url) profileFields.push(`Website: ${clientProfile.website_url}`);
        if (clientProfile.contact_email) profileFields.push(`Email: ${clientProfile.contact_email}`);
        if (clientProfile.contact_phone) profileFields.push(`Phone: ${clientProfile.contact_phone}`);
        if (clientProfile.primary_goal) profileFields.push(`Primary Goal: ${clientProfile.primary_goal}`);
        if (clientProfile.pain_points?.length) profileFields.push(`Pain Points: ${clientProfile.pain_points.join(', ')}`);
        if (clientProfile.services_offered?.length) profileFields.push(`Services Offered: ${clientProfile.services_offered.join(', ')}`);
        if (clientProfile.preferred_tone) profileFields.push(`Preferred Tone: ${clientProfile.preferred_tone}`);
        if (clientProfile.brand_voice) profileFields.push(`Brand Voice: ${clientProfile.brand_voice}`);
        if (clientProfile.preferred_greeting) profileFields.push(`Preferred Greeting: ${clientProfile.preferred_greeting}`);
        if (clientProfile.current_tier) profileFields.push(`Current Tier: ${clientProfile.current_tier}`);
        if (clientProfile.package_tier) profileFields.push(`Package: ${clientProfile.package_tier}`);
        if (clientProfile.products_purchased?.length) profileFields.push(`Products: ${clientProfile.products_purchased.join(', ')}`);

        if (profileFields.length > 0) {
          enhancedPrompt += `\n\n=== CLIENT PROFILE (PERSISTENT MEMORY) ===\nThis is your client. You already know them — use this to personalize responses. NEVER ask for information you already have.\n${profileFields.join('\n')}`;
          console.log(`[VoiceChat] 📋 Injected client profile with ${profileFields.length} fields`);
        }
      }

      // Log the configuration for debugging
      const hasTools = contextKeys.length > 0;
      console.log('[VoiceChat] ============================================');
      console.log('[VoiceChat] 🔑 INIT - Context keys for agent:', contextKeys);
      console.log('[VoiceChat] 🔑 INIT - Tools enabled:', hasTools);
      console.log('[VoiceChat] 🔑 INIT - Number of context keys:', contextKeys.length);
      
      // Build tools config for logging
      const toolsConfig = contextKeys.length > 0 ? [{
        functionDeclarations: [{
          name: 'update_context',
          description: 'MANDATORY: Call this function IMMEDIATELY after the user provides ANY information.',
          parameters: {
            type: 'OBJECT',
            properties: {
              key: { type: 'STRING', enum: contextKeys },
              value: { type: 'STRING' }
            },
            required: ['key', 'value']
          }
        }]
      }] : undefined;
      
      console.log('[VoiceChat] 🔑 INIT - Tools config:', JSON.stringify(toolsConfig, null, 2));
      console.log('[VoiceChat] ============================================');
      
      // Use native-audio model for voice, standard model for text-only (native-audio doesn't support text-only well)
      // IMPORTANT: Use the latest December 2025 preview model - older preview models (09-2025) are deprecated and disconnect immediately
      const modelToUse = textOnly ? 'gemini-2.0-flash-exp' : 'gemini-3.1-flash-live-preview';
      lastConnectInfoRef.current = { model: modelToUse, textOnly };
      console.log('[VoiceChat] 🚀 Connecting to Gemini Live API with model:', modelToUse, 'textOnly:', textOnly);
      const session = await ai.live.connect({
        model: modelToUse,
        config: {
          responseModalities: textOnly ? [Modality.TEXT] : [Modality.AUDIO],
          outputAudioTranscription: textOnly ? undefined : {},
          inputAudioTranscription: textOnly ? undefined : {}, // Only enable for voice mode
          // CRITICAL: Disable deep thinking for lowest latency in voice mode
          // Gemini 3.1 uses thinkingLevel instead of thinkingBudget
          // 'minimal' = fastest response, optimized for real-time conversation
          thinkingConfig: textOnly ? undefined : {
            thinkingLevel: 'minimal',
          },
          // STABILITY: Sliding window compression removes the ~15min session cap
          contextWindowCompression: textOnly ? undefined : { slidingWindow: {} },
          // STABILITY: Session resumption preserves context across reconnects (up to 2hr)
          sessionResumption: textOnly ? undefined : (
            sessionResumptionTokenRef.current
              ? { handle: sessionResumptionTokenRef.current }
              : {}
          ),
          // Only configure realtime audio input for voice mode
          realtimeInputConfig: textOnly ? undefined : {
            automaticActivityDetection: {
              // TURN-TAKING: Wait 800ms of silence before considering user done speaking
              // Higher value = more patient waiting for user to finish (prevents interruptions)
              // This is critical for natural turn-taking
              silenceDurationMs: 800,
              // HIGH sensitivity = quicker to detect end of speech (better for short responses like "yes")
              endOfSpeechSensitivity: 'END_SENSITIVITY_HIGH' as any,
            },
          },
          systemInstruction: {
            parts: [{ text: enhancedPrompt }]
          },
          // Only configure speech for voice mode
          speechConfig: textOnly ? undefined : {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: voiceName || 'Aoede',
              },
            },
          },
          tools: [{
            functionDeclarations: [
              ...(contextKeys.length > 0 ? [{
                name: 'update_context',
                description: 'MANDATORY: Call this function IMMEDIATELY when the user says their name, phone number, email, business name, or any other information. Do NOT wait - call instantly when you hear ANY data. The user is watching a live display that updates when you call this.',
                parameters: {
                  type: Type.OBJECT,
                  properties: {
                    key: {
                      type: Type.STRING,
                      enum: contextKeys,
                      description: 'The field to update. Use full_name for names, business_type for industry/service type, missed_calls_estimate for weekly missed calls, email for email address, phone for phone number.'
                    },
                    value: {
                      type: Type.STRING,
                      description: 'The exact value the user said'
                    }
                  },
                  required: ['key', 'value']
                }
              }] : []),
              {
                name: 'push_insight',
                description: `PROACTIVE VALUE DELIVERY: Push visual content to the user's screen as you learn about them. Use this to DEMONSTRATE capabilities by GIVING value, not asking for things.

WHEN TO PUSH:
- They mention their industry → Push a relevant CASE STUDY you generated
- They share a pain point → Push ROI CALCULATOR with their specific numbers  
- They want to see how you work → Push a SAMPLE DOCUMENT you created FOR them
- They discuss goals → Push BUSINESS INSIGHT with growth opportunities
- They're ready to proceed → Push CALENDAR or PRICING options

The magic: They talk, you listen, insights appear on their screen like magic!`,
                parameters: {
                  type: Type.OBJECT,
                  properties: {
                    insight_type: {
                      type: Type.STRING,
                      enum: ['business_insight', 'case_study', 'roi_calculator', 'media', 'document', 'pricing', 'calendar'],
                      description: 'business_insight=quick tips with icons, case_study=success stories (generate based on their industry!), roi_calculator=time/money savings, document=samples you CREATED for them, pricing=plan options, calendar=scheduling'
                    },
                    title: {
                      type: Type.STRING,
                      description: 'Engaging title for the card - make it specific to THEIR business'
                    },
                    content: {
                      type: Type.STRING,
                      description: 'JSON string with type-specific content. For case_study: {company, industry, challenge, solution, results[], testimonial}. For roi_calculator: {industry, current_hours_lost, potential_savings_hours, hourly_value, monthly_impact}. For document: {type, preview, features[]}. For business_insight: {icon, title, description, metrics[]}. For pricing: {plans[{name, price, features[]}]}. For calendar: {available_slots[], timezone, duration}.'
                    },
                    priority: {
                      type: Type.STRING,
                      enum: ['low', 'medium', 'high'],
                      description: 'high=prominent animation, medium=standard, low=subtle'
                    }
                  },
                  required: ['insight_type', 'title', 'content']
                }
              },
              {
                name: 'show_panel',
                description: `Focuses attention on a specific panel. Call BEFORE describing that panel.
On mobile: smoothly swipes to show the panel (one panel visible at a time).
On desktop/tablet: all panels are visible side-by-side; this highlights/focuses the target panel.
- "context" = left panel (information recording area where user details appear)
- "chat" = center panel (main conversation with transcript)
- "insights" = right panel (visual content, charts, recommendations)
Use during the welcome tour to guide users through the interface.`,
                parameters: {
                  type: Type.OBJECT,
                  properties: {
                    panel: {
                      type: Type.STRING,
                      enum: ['context', 'chat', 'insights'],
                      description: 'Panel to focus/show'
                    }
                  },
                  required: ['panel']
                }
              },
              {
                name: 'highlight_element',
                description: `Makes a UI element pulse/glow to draw attention. Works on all platforms.
On mobile: shows directional arrows for swipe hints.
On desktop/tablet: adds a glowing border effect to the element.
Available elements:
- "paperclip" = attachment button (chat input area)
- "swipe_left" = navigation hint toward context panel
- "swipe_right" = navigation hint toward insights panel  
- "context_panel" = entire context/info capture panel
- "insights_panel" = entire insights panel
- "chat_panel" = main chat area
- "voice_button" = the call/microphone button
- "none" = clear all highlights
Call highlight BEFORE mentioning the element, clear with "none" after explaining.`,
                parameters: {
                  type: Type.OBJECT,
                  properties: {
                    element: {
                      type: Type.STRING,
                      enum: ['paperclip', 'swipe_left', 'swipe_right', 'context_panel', 'insights_panel', 'chat_panel', 'voice_button', 'message_input', 'none'],
                      description: 'Element to highlight, or "none" to clear'
                    }
                  },
                  required: ['element']
                }
              },
              {
                name: 'send_intake_link',
                description: `OFFER DOCUMENT UPLOAD LINK: Call this when:
1. The user says "I don't know" or seems unsure about an answer (pricing, services, hours, etc.)
2. The info lives in documents (services list, pricing sheet, policies, FAQ, menus)
3. The question requires technical details they may not have handy
4. They mention having materials like brochures, menus, or service lists

IMPORTANT: When you call this, tell the user:
- "I can send you a link where you or anyone on your team can upload documents, screenshots, or notes"
- "Multiple people can use the same link to contribute"  
- "I'll automatically extract the information I need from whatever you upload"

This is MUCH BETTER than asking a long technical questionnaire. Use this instead of asking 5+ questions in a row.`,
                parameters: {
                  type: Type.OBJECT,
                  properties: {
                    reason: {
                      type: Type.STRING,
                      description: 'Why offering the link (e.g., "User unsure about pricing details", "Services list in document")'
                    }
                  },
                  required: ['reason']
                }
              },
              // ============================================================
              // ONBOARDING COMPLETION TOOL - Triggers welcome packet + auto-hangup
              // ============================================================
              {
                name: 'complete_onboarding',
                description: `COMPLETE ONBOARDING: Call this after collecting email (required) and optionally phone. Required: full_name, business_type, email. Optional: missed_calls_estimate, phone.

This tool:
1. Sends the trial setup link to the user's email
2. Triggers professional goodbye message
3. Automatically ends the call

TIMING: Call this immediately after collecting email, or after phone if they provide it.`,
                parameters: {
                  type: Type.OBJECT,
                  properties: {
                    completion_reason: {
                      type: Type.STRING,
                      description: 'Brief reason for completion (e.g., "All fields captured", "User declined optional fields")'
                    }
                  },
                  required: ['completion_reason']
                }
              }
            ]
          }],
        },
        callbacks: {
          onopen: async () => {
            console.log('[VoiceChat] ✅ onopen callback fired');
            console.log('[VoiceChat] Gemini socket open - waiting for setupComplete before sending messages');
            // CRITICAL: Mark ready ONLY after setupComplete (early sends can be flaky on iOS Safari)
            sessionReadyRef.current = false;
            setIsConnected(true);
            setIsListening(!isTextOnlyModeRef.current); // Only listening in voice mode
            setLastDisconnect(null);
            setLastConnectionError(null);
            updateConnectionState('setup_sent');
            logTelemetry('ws_opened', { textOnly: isTextOnlyModeRef.current });
            toast.success(isTextOnlyModeRef.current ? 'Connected (text mode)' : 'Connected to agent');

            // Initialize context fields with proper labels from database
            if (contextKeys.length > 0) {
              setContextFields(
                contextKeys.map((key) => ({
                  key,
                  label: contextFieldLabels[key] || key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()), // Use label from DB or format key
                  value: null,
                }))
              );
            }

            // Create conversation log in Supabase (don't await - non-blocking)
            const sessionId = crypto.randomUUID();
            conversationIdRef.current = sessionId;
            
            // Fire and forget - don't block connection on DB write
            supabase
              .from('conversation_logs')
              .insert({
                agent_id: agentId,
                session_id: sessionId,
                messages: [],
                started_at: new Date().toISOString(),
              })
              .then(({ error }) => {
                if (error) {
                  console.error('[VoiceChat] Failed to create conversation log', error);
                }
              });

            try {
              if (audioStreamerRef.current) {
                console.log('[VoiceChat] Resuming audio streamer...');
                await audioStreamerRef.current.resume();
                audioStreamerRef.current.gainNode.gain.value = volume / 100;
                console.log('[VoiceChat] Audio streamer resumed successfully');
                
                // CRITICAL: Warm up the AudioContext BEFORE greeting
                // This prevents the choppy first audio issue
                await audioStreamerRef.current.warmUp();
              }
            } catch (audioError) {
              console.error('[VoiceChat] ❌ Failed to resume audio streamer:', audioError);
            }

            // Web Speech API disabled - no longer needed (using Gemini inputTranscription only)

            // NOTE: We send the initial greeting (or any pending text message) only AFTER
            // we receive Gemini's setupComplete message in onmessage.
            // This avoids iOS Safari dead-air + duplicate greeting issues caused by sending too early.
          },
          onmessage: async (msg: any) => {
            // CRITICAL: Wait for setupComplete before sending any realtimeInput (esp. iOS Safari).
            if (msg?.setupComplete) {
              console.log('[VoiceChat] ✅ setupComplete received - session ready');
              logTelemetry('setup_complete_received');

              setupCompleteRef.current = true;
              sessionReadyRef.current = true;
              updateConnectionState('ready');
              
              // ========== CLEAR CONNECTION TIMEOUT ==========
              // Connection succeeded - clear the timeout watchdog
              if (connectionTimeoutRef.current) {
                clearTimeout(connectionTimeoutRef.current);
                connectionTimeoutRef.current = null;
              }
              setConnectionTimedOut(false);
              
              // ========== START KEEP-ALIVE PINGS ==========
              startKeepAlivePing();
              
              // ========== NEW: Notify TurnController of setup complete ==========
              if (useTurnControllerEnabled.current && turnControllerRef.current) {
                turnControllerRef.current.processEvent({
                  type: 'gemini:setup_complete',
                  timestamp: Date.now(),
                });
              }

              // NOTE: Greeting is triggered by a dedicated effect once we are in "ready".
              // This avoids race conditions and prevents marking the greeting as sent before it actually works.
              return;
            }
            
            // ========== PHASE TRANSITION EVENT ==========
            // Sent by edge function when agent calls start_activation tool
            if (msg?.type === 'phase.transition') {
              console.log('[VoiceChat] 🚀 PHASE TRANSITION received:', msg);
              const { from, to, business_name, email } = msg;
              
              // Call the phase transition callback
              if (onPhaseTransitionRef.current) {
                console.log('[VoiceChat] 🚀 Calling onPhaseTransition callback:', from, '->', to);
                onPhaseTransitionRef.current(from, to, { business_name, email });
              }
              return;
            }
            
            // ========== ACTIVATION COMPLETED EVENT ==========
            // Sent by edge function when agent calls complete_activation tool
            if (msg?.type === 'activation.completed') {
              console.log('[VoiceChat] 🎉 ACTIVATION COMPLETED received:', msg);
              const { business_name, email } = msg;
              
              // Call the activation complete callback - triggers celebration
              if (onActivationCompleteRef.current) {
                console.log('[VoiceChat] 🎉 Calling onActivationComplete callback');
                onActivationCompleteRef.current({ business_name, email });
              }
              return;
            }
            
            // ========== ONBOARDING COMPLETED - Redirect to signup ==========
            if (msg?.type === 'onboarding.completed' && msg.signup_token) {
              console.log('[VoiceChat] 🎯 Onboarding completed with signup_token:', msg.signup_token);
              // Store token for post-disconnect redirect
              const token = msg.signup_token as string;
              // Delay redirect to allow goodbye speech to finish
              setTimeout(() => {
                window.location.href = `/start/${token}`;
              }, 7000);
            }
            
            // ========== v5.2 CALL TERMINATE EVENT ==========
            // Sent by edge function after complete_onboarding to force clean call termination
            if (msg?.type === 'call.terminate') {
              console.log('[VoiceChat] 📴 v5.2 CALL TERMINATE received:', msg);
              const { reason, message: terminateMessage } = msg;
              
              // Log the auto-hangup event
              logDiagnosticEvent('call_auto_terminate', {
                reason,
                terminateMessage,
              });
              
              // Gracefully disconnect - this triggers the normal cleanup flow
              disconnect();
              
              // Show toast notification about the successful completion
              if (terminateMessage) {
                console.log('[VoiceChat] 📴 Auto-hangup complete:', terminateMessage);
              }
              return;
            }
            
            // ========== GEMINI INTERRUPTED SIGNAL ==========
            // Per Google docs: When Gemini detects user barge-in via server-side VAD,
            // it sends serverContent.interrupted: true. This is our cue to stop playback.
            if (msg.serverContent?.interrupted === true) {
              console.log('[VoiceChat] 🛑 GEMINI INTERRUPTED signal received - clearing playback');
              logTelemetry('gemini_interrupted_signal');
              logDiagnosticEvent('gemini_interrupted', {
                wasAgentSpeaking: isAgentSpeakingRef.current,
                pendingAgentText: pendingAssistantMessageRef.current.substring(0, 50),
              });
              
              // Stop audio playback immediately
              if (audioStreamerRef.current) {
                audioStreamerRef.current.stop();
              }
              isAgentSpeakingRef.current = false;
              setIsSpeaking(false);
              setIsListening(true);
              
              // Clear pending agent message (it was interrupted)
              pendingAssistantMessageRef.current = '';
              
              // If TurnController is active, notify it
              if (useTurnControllerEnabled.current && turnControllerRef.current) {
                // Force transition to listening if we were agent_speaking
                const currentState = turnControllerRef.current.getState();
                if (currentState.currentState === 'agent_speaking') {
                  turnControllerRef.current.processEvent({
                    type: 'gemini:turn_complete',
                    timestamp: Date.now(),
                  });
                }
              }
              return;
            }

            // Capture session resumption tokens for seamless reconnects
            if (msg?.sessionResumptionUpdate?.newHandle) {
              sessionResumptionTokenRef.current = msg.sessionResumptionUpdate.newHandle;
            }

            // Full message logging for debugging
            const msgKeys = Object.keys(msg);

            // PERF: Only log function calls and tool cancellations (high value)
            // Removed per-message and per-audio-chunk logging that was overwhelming the system
            const hasFunctionCall = msg.toolCall || msg.serverContent?.modelTurn?.parts?.some((p: any) => p.functionCall);
            const hasToolCallCancellation = msg.toolCallCancellation;
            
            // Only log function-related messages (rare, important)
            if (hasFunctionCall || hasToolCallCancellation) {
              console.log('[VoiceChat] 🔧 FUNCTION MESSAGE:', JSON.stringify(msg, null, 2));
            }
            // PERF: Removed "Full message" and "Message keys (audio message)" logs
            // These were firing ~50x/second during TTS playback, overwhelming the main thread
            
            // Check for tool call cancellation (indicates Gemini tried but couldn't execute)
            if (hasToolCallCancellation) {
              console.warn('[VoiceChat] ⚠️ TOOL CALL CANCELLED:', msg.toolCallCancellation);
            }
            
            // Check for tool calls in multiple possible locations
            let toolCalls: any[] = [];
            
            // Location 1: msg.toolCall.functionCalls (standard)
            if (msg.toolCall?.functionCalls) {
              console.log('[VoiceChat] 🔧🔧🔧 TOOL CALL DETECTED (toolCall.functionCalls):', JSON.stringify(msg.toolCall, null, 2));
              toolCalls = msg.toolCall.functionCalls;
            }
            
            // Location 2: Check serverContent.modelTurn.parts for functionCall parts
            if (msg.serverContent?.modelTurn?.parts) {
              for (const part of msg.serverContent.modelTurn.parts) {
                if (part.functionCall) {
                  console.log('[VoiceChat] 🔧🔧🔧 TOOL CALL DETECTED (in parts):', JSON.stringify(part.functionCall, null, 2));
                  toolCalls.push({
                    id: part.functionCall.id || crypto.randomUUID(),
                    name: part.functionCall.name,
                    args: part.functionCall.args
                  });
                }
              }
            }
            
            // Process any tool calls found
            if (toolCalls.length > 0) {
              // STABILITY FIX: Gate mic audio while processing tool calls
              // Sending realtimeInput during pending toolCall causes 1008/1011 disconnect
              pendingToolCallRef.current = true;
              for (const fc of toolCalls) {
                console.log('[VoiceChat] 📝 Processing function call:', fc.name, 'Args:', fc.args);
                if (fc.name === 'update_context') {
                  const { key, value } = fc.args || {};
                  const toolCallTimestamp = Date.now();
                  
                  // ========== PHASE 1: TELEMETRY FOR ALL TOOL CALLS ==========
                  // Log EVERY tool call attempt for auditability
                  console.log('[VoiceChat] 🔧 UPDATE_CONTEXT TOOL CALL RECEIVED:', { key, value, timestamp: toolCallTimestamp });
                  
                  if (key && value) {
                    console.log('[VoiceChat] ✅ CONTEXT UPDATE (PRIMARY PATH - TOOL):', key, '=', value);
                    
                    // Special logging for sentiment updates
                    if (key === 'engagement_sentiment') {
                      console.log('[VoiceChat] 📊 SENTIMENT UPDATE via tool call:', {
                        source: 'gemini_tool_call',
                        value: value,
                        timestamp: toolCallTimestamp,
                        note: 'This sentiment was determined by Gemini from user speech'
                      });
                    }
                    
                    // Track this field as captured via tool (for dedup with fallback extractor)
                    toolCapturedFieldsRef.current.set(key, { value, timestamp: toolCallTimestamp });
                    
                    // Execute the context update
                    updateContextField(key, value);
                    
                    // ========== TELEMETRY: Log successful tool execution ==========
                    logDiagnosticEvent('context_update_tool_success', {
                      source: 'gemini_tool',
                      field_key: key,
                      field_value: value.substring(0, 100), // Truncate for privacy
                      timestamp: toolCallTimestamp,
                    });
                    
                    // Get current captured values so Gemini can "see" what's in the context panel
                    const capturedSummary = getCapturedSummaryRef.current?.() || {};
                    console.log('[VoiceChat] 📋 Current captured values:', capturedSummary);
                    
                    // Send response with current captured values - Gemini can now "see" and correct them
                    sessionRef.current?.sendToolResponse({
                      functionResponses: [{
                        id: fc.id,
                        name: fc.name,
                        response: { 
                          result: 'success', 
                          message: `Updated ${key} to "${value}"`,
                          current_captured_values: capturedSummary,
                          instruction: 'These are the values currently displayed to the user. If they say a value is wrong, call update_context again with the correct value.'
                        }
                      }]
                    });
                    console.log('[VoiceChat] ✅ Tool response sent with captured values');
                  } else {
                    // ========== TELEMETRY: Log failed tool call (missing args) ==========
                    console.warn('[VoiceChat] ⚠️ UPDATE_CONTEXT missing key or value:', { key, value });
                    logDiagnosticEvent('context_update_tool_failed', {
                      source: 'gemini_tool',
                      reason: 'missing_arguments',
                      provided_key: key || null,
                      provided_value: value ? value.substring(0, 50) : null,
                      timestamp: toolCallTimestamp,
                    });
                  }
                } else if (fc.name === 'push_insight') {
                  const { insight_type, title, content, priority } = fc.args || {};
                  if (insight_type && title && content) {
                    console.log('[VoiceChat] 💡 PUSH INSIGHT:', insight_type, title);
                    
                    // v3.8 FIX: Block 'document' type insights - we don't have real downloadable files
                    // This prevents the agent from pushing fake documents that users can't actually open
                    if (insight_type === 'document') {
                      console.warn('[VoiceChat] ⚠️ Blocked document insight - no real files available');
                      sessionRef.current?.sendToolResponse({
                        functionResponses: [{
                          id: fc.id,
                          name: fc.name,
                          response: { 
                            result: 'blocked', 
                            message: 'Document sharing not available yet. Use business_insight or case_study instead to share information.'
                          }
                        }]
                      });
                      return; // Exit early, don't push the insight
                    }
                    
                    // Parse content JSON string
                    let parsedContent;
                    try {
                      parsedContent = typeof content === 'string' ? JSON.parse(content) : content;
                    } catch (e) {
                      console.error('[VoiceChat] Failed to parse insight content:', e);
                      parsedContent = { description: content };
                    }
                    
                    // CRITICAL: Normalize ROI calculator content to match UI schema
                    // Gemini sends: { current_hours_lost, potential_savings_hours, ... }
                    // UI expects: { inputs: [...], outputs: [...] }
                    if (insight_type === 'roi_calculator' && parsedContent && !parsedContent.inputs) {
                      console.log('[VoiceChat] 🔄 Normalizing ROI content schema');
                      const normalized = {
                        inputs: [] as { label: string; value: number; unit?: string }[],
                        outputs: [] as { label: string; value: number; unit?: string; highlight?: boolean }[]
                      };
                      
                      // Map common ROI fields to inputs/outputs
                      const inputFields = ['current_hours_lost', 'hourly_rate', 'calls_per_month', 'current_cost', 'hours_per_week'];
                      const outputFields = ['potential_savings_hours', 'potential_savings_dollars', 'annual_savings', 'roi_percentage', 'payback_months'];
                      
                      for (const [key, val] of Object.entries(parsedContent)) {
                        if (typeof val === 'number' || (typeof val === 'string' && !isNaN(Number(val)))) {
                          const numVal = typeof val === 'number' ? val : Number(val);
                          const label = key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
                          const isMonetary = key.includes('dollar') || key.includes('cost') || key.includes('savings') || key.includes('rate');
                          
                          if (inputFields.some(f => key.toLowerCase().includes(f.replace(/_/g, '')))) {
                            normalized.inputs.push({ label, value: numVal, unit: isMonetary ? '$' : undefined });
                          } else if (outputFields.some(f => key.toLowerCase().includes(f.replace(/_/g, '')))) {
                            normalized.outputs.push({ 
                              label, 
                              value: numVal, 
                              unit: isMonetary ? '$' : (key.includes('percent') ? '%' : undefined),
                              highlight: key.includes('savings') || key.includes('roi')
                            });
                          }
                        }
                      }
                      
                      // Only use normalized if we found data
                      if (normalized.inputs.length > 0 || normalized.outputs.length > 0) {
                        parsedContent = normalized;
                      }
                    }
                    
                    // CRITICAL: Normalize case study content to match UI schema
                    if (insight_type === 'case_study' && parsedContent && !parsedContent.results) {
                      console.log('[VoiceChat] 🔄 Normalizing case study content schema');
                      // Ensure results array exists
                      if (!parsedContent.results && (parsedContent.result || parsedContent.outcome || parsedContent.metrics)) {
                        parsedContent.results = [];
                        if (parsedContent.result) parsedContent.results.push({ metric: 'Result', value: parsedContent.result });
                        if (parsedContent.outcome) parsedContent.results.push({ metric: 'Outcome', value: parsedContent.outcome });
                        if (parsedContent.metrics && Array.isArray(parsedContent.metrics)) {
                          parsedContent.results.push(...parsedContent.metrics);
                        }
                      }
                    }
                    
                    // CRITICAL: Defer UI update to prevent blocking audio processing
                    // This is the main fix for dead-air during push_insight calls
                    setTimeout(() => {
                      if (onPushInsightRef.current) {
                        onPushInsightRef.current(insight_type, title, parsedContent, priority || 'medium');
                      }
                    }, 0);
                    
                    // Send tool response immediately (don't wait for UI)
                    sessionRef.current?.sendToolResponse({
                      functionResponses: [{
                        id: fc.id,
                        name: fc.name,
                        response: { 
                          result: 'success', 
                          message: `Insight "${title}" pushed to user's insights panel (right side)`
                        }
                      }]
                    });
                    console.log('[VoiceChat] ✅ Insight pushed successfully (deferred UI update)');
                  }
                } else if (fc.name === 'show_panel') {
                  const { panel } = fc.args || {};
                  if (panel && ['context', 'chat', 'insights'].includes(panel)) {
                    console.log('[VoiceChat] 📱 SHOW PANEL:', panel);
                    
                    // CRITICAL: Defer UI update to prevent blocking audio processing
                    setTimeout(() => {
                      const attemptShowPanel = (attemptsLeft: number) => {
                        if (onShowPanelRef.current) {
                          console.log('[VoiceChat] 📱 Calling onShowPanel callback for:', panel);
                          onShowPanelRef.current(panel as 'context' | 'chat' | 'insights');
                        } else if (attemptsLeft > 0) {
                          setTimeout(() => attemptShowPanel(attemptsLeft - 1), 150);
                        }
                      };
                      attemptShowPanel(10);
                    }, 0);
                    
                    // Send tool response immediately
                    sessionRef.current?.sendToolResponse({
                      functionResponses: [{
                        id: fc.id,
                        name: fc.name,
                        response: { 
                          result: 'success', 
                          message: `Swiped to ${panel} panel.`
                        }
                      }]
                    });
                    console.log('[VoiceChat] ✅ Panel shown:', panel);
                  }
                } else if (fc.name === 'highlight_element') {
                  const { element } = fc.args || {};
                  const validElements = ['paperclip', 'swipe_left', 'swipe_right', 'context_panel', 'insights_panel', 'chat_panel', 'voice_button', 'message_input', 'none'];
                  if (element && validElements.includes(element)) {
                    console.log('[VoiceChat] 🔦 HIGHLIGHT ELEMENT:', element);
                    
                    // CRITICAL: Defer UI update to prevent blocking audio processing
                    setTimeout(() => {
                      const attemptHighlight = (attemptsLeft: number) => {
                        if (onHighlightElementRef.current) {
                          onHighlightElementRef.current(element as HighlightableElement);
                        } else if (attemptsLeft > 0) {
                          setTimeout(() => attemptHighlight(attemptsLeft - 1), 100);
                        }
                      };
                      attemptHighlight(10);
                    }, 0);
                    
                    // Send tool response immediately
                    sessionRef.current?.sendToolResponse({
                      functionResponses: [{
                        id: fc.id,
                        name: fc.name,
                        response: { 
                          result: 'success', 
                          message: element === 'none' ? 'Cleared highlights' : `Highlighting: ${element}`
                        }
                      }]
                    });
                    console.log('[VoiceChat] ✅ Highlight applied:', element);
                  }
                } else if (fc.name === 'send_intake_link') {
                  const { reason } = fc.args || {};
                  console.log('[VoiceChat] 🔗 Send intake link requested:', reason);
                  
                  // Fetch or create intake token for this agent
                  (async () => {
                    try {
                      let { data: profile } = await supabase
                        .from('client_profiles')
                        .select('intake_token')
                        .eq('agent_id', agentId)
                        .maybeSingle();
                      
                      if (!profile) {
                        const newToken = crypto.randomUUID().substring(0, 8);
                        const { data: newProfile } = await supabase
                          .from('client_profiles')
                          .insert({ agent_id: agentId, intake_token: newToken })
                          .select('intake_token')
                          .single();
                        profile = newProfile;
                      }
                      
                      if (profile?.intake_token && onSendIntakeLinkRef.current) {
                        onSendIntakeLinkRef.current(reason, profile.intake_token);
                      }
                      
                      // Show toast with copyable link
                      const intakeUrl = `${window.location.origin}/intake/${profile?.intake_token}`;
                      toast.success('Intake link ready! Share with your team.', {
                        description: intakeUrl,
                        duration: 10000,
                      });
                    } catch (err) {
                      console.error('[VoiceChat] Failed to get intake link:', err);
                    }
                  })();
                  
                  sessionRef.current?.sendToolResponse({
                    functionResponses: [{
                      id: fc.id,
                      name: fc.name,
                      response: { 
                        result: 'success', 
                        message: `Intake link will be displayed to the user. They can share it with team members to upload documents, screenshots, or notes. Reason: ${reason}`
                      }
                    }]
                  });
                // ============================================================
                // COMPLETE_ONBOARDING - Featured Agent session close
                // Agent says goodbye FIRST, then calls this tool to trigger
                // email delivery and programmatic session termination
                // ============================================================
                } else if (fc.name === 'complete_onboarding') {
                  console.log('[VoiceChat] 🎉 COMPLETE_ONBOARDING tool called - initiating session close');
                  
                  // Get final captured context for the goodbye
                  const capturedContext = getCapturedSummaryRef.current?.() || {};
                  const sessionId = conversationIdRef.current;
                  
                  // Send tool response immediately so agent can continue speaking
                  sessionRef.current?.sendToolResponse({
                    functionResponses: [{
                      id: fc.id,
                      name: fc.name,
                      response: { 
                        result: 'success', 
                        message: 'Session will terminate in 6 seconds. Your goodbye message is being delivered now.'
                      }
                    }]
                  });
                  
                  // Log the onboarding completion
                  logDiagnosticEvent('onboarding_complete', {
                    sessionId,
                    fieldsCaptured: Object.keys(capturedContext).length,
                    hasEmail: !!capturedContext.email,
                    hasPhone: !!capturedContext.phone,
                  });
                  
                  // Schedule programmatic disconnect after 6 seconds
                  // This gives the agent time to finish speaking the goodbye
                  setTimeout(() => {
                    console.log('[VoiceChat] ⏰ Auto-disconnect triggered by complete_onboarding');
                    toast.success('Session complete! Check your email for your Welcome Packet.', {
                      duration: 5000,
                    });
                    // Use the existing disconnect function
                    disconnect();
                  }, 6000);
                }
              }
              // STABILITY FIX: Clear tool call gate after all responses sent
              pendingToolCallRef.current = false;
            }

            // CRITICAL TURN-TAKING: Detect user speech and handle barge-in
            // We'll flush the complete utterance when agent starts speaking or turn completes
            if (msg.serverContent?.inputTranscription?.text) {
              const userFragment = msg.serverContent.inputTranscription.text;
              
              // CRITICAL: Skip fragments within 50ms of agent finishing speaking (warmup noise)
              // Reduced to 50ms to preserve quick confirmations like "yes" or "okay"
              // Google AI Studio has ZERO warmup skip - their VAD handles this natively
              const msSinceAgentFinished = Date.now() - agentFinishedSpeakingAtRef.current;
              if (msSinceAgentFinished < 50 && agentFinishedSpeakingAtRef.current > 0) {
                console.log('[VoiceChat] 🗑️ Skipping warmup fragment (', msSinceAgentFinished, 'ms since agent finished):', userFragment);
                return; // Skip this fragment entirely - it's transition noise
              }
              
              // Filter out garbage transcriptions from mic noise/initialization
              const isGarbageTranscription = (text: string): boolean => {
                const trimmed = text.trim().toLowerCase();
                if (trimmed.includes('<noise>') || trimmed.includes('[noise]')) return true;
                // Only filter pure symbols/punctuation (no letters or digits)
                if (/^[^a-zA-Z0-9]*$/.test(trimmed)) return true;
                if (/^[\$\#\@\%\^\&\*\!\?\.\,\;\:]+$/.test(trimmed)) return true;
                return false;
              };
              
              if (!isGarbageTranscription(userFragment)) {
                // CRITICAL BARGE-IN DETECTION: If agent is speaking and we get valid user speech, handle barge-in
                if (isAgentSpeakingRef.current && !isUserSpeakingRef.current) {
                  console.log('[VoiceChat] 🛑 USER BARGE-IN: Received user speech while agent speaking');
                  isUserSpeakingRef.current = true;
                  userSpeakingStartedAtRef.current = Date.now();
                  handleUserBargeIn();
                }
                
                // Mark user as speaking (first fragment after silence)
                if (!isUserSpeakingRef.current) {
                  isUserSpeakingRef.current = true;
                  userSpeakingStartedAtRef.current = Date.now();
                  console.log('[VoiceChat] 🎤 User started speaking');
                }
                
                pendingUserMessageRef.current += userFragment;
                console.log('[VoiceChat] 🎤 User fragment:', userFragment, '| Accumulated:', pendingUserMessageRef.current);
                
                // ========== NEW: Forward transcript to TurnController ==========
                if (useTurnControllerEnabled.current && turnControllerRef.current) {
                  turnControllerRef.current.processEvent({
                    type: 'gemini:transcript_partial',
                    text: userFragment,
                    timestamp: Date.now(),
                  });
                }
              } else {
                console.log('[VoiceChat] 🗑️ Filtered garbage transcription:', userFragment);
              }
            }

            // Handle audio parts
            const audioParts = msg.serverContent?.modelTurn?.parts?.filter((p: any) => p.inlineData?.data);
            if (audioParts?.length > 0 && audioContextRef.current && audioStreamerRef.current) {
              // First agent audio is the real "greeting succeeded" signal
              if (!firstAgentAudioReceivedRef.current) {
                firstAgentAudioReceivedRef.current = true;
                logTelemetry('first_agent_audio_received');

                // Once we have agent output, we can safely re-enable UI motion
                deactivateVoiceStartupMode();

                // Mark greeting as successful only now (prevents silent failures from blocking retries)
                if (kickoffInFlightRef.current && !greetingSentRef.current) {
                  greetingSentRef.current = true;
                  kickoffInFlightRef.current = false;
                  logTelemetry('greeting_success');
                }

                // Now it's safe to allow mic streaming (still suppressed while agent is speaking)
                openMicGate('first_agent_audio_received');
              }

              // CRITICAL: Flush accumulated user message BEFORE agent speaks
              const userMessage = pendingUserMessageRef.current.trim();

              // Final validation: filter garbage transcriptions
              const isValidUtterance = (text: string): boolean => {
                const lower = text.toLowerCase().trim();
                // Skip noise markers
                if (lower.includes('<noise>') || lower.includes('[noise]')) return false;
                // Must have meaningful content - at least 3 alphanumeric chars
                const alphanumericCount = (text.match(/[a-zA-Z0-9]/g) || []).length;
                if (alphanumericCount < 3) return false;
                // Filter common garbage patterns (short fragments with mostly single chars)
                const words = lower
                  .replace(/[^a-z0-9\s]/g, '')
                  .split(/\s+/)
                  .filter((w) => w.length > 0);
                if (words.length > 0) {
                  const shortWords = words.filter((w) => w.length <= 2).length;
                  // If more than 70% are tiny words and total is short, it's garbage
                  if (shortWords / words.length > 0.7 && text.length < 15) return false;
                }
                return true;
              };

              // CRITICAL TURN-TAKING: Check if we should block agent audio
              // FIXED: Only use transcript-driven blocking when TurnController is DISABLED
              // When TurnController is enabled, barge-in is handled via VAD → stop command
              const hasRealPendingUserSpeech = pendingUserMessageRef.current.trim().length > 3;
              
              if (!useTurnControllerEnabled.current) {
                // LEGACY MODE: Transcript-driven blocking (only when TurnController is OFF)
                if (firstAgentAudioReceivedRef.current && isUserSpeakingRef.current && hasRealPendingUserSpeech) {
                  console.log('[VoiceChat] 🛑 BLOCKING agent audio (legacy mode) - user is currently speaking:', pendingUserMessageRef.current.trim());
                  return; // Do NOT play agent audio while user is speaking
                }
              } else {
                // NEW MODE: TurnController handles barge-in via VAD
                // Don't block here - if user barges in, TurnController will emit stop command
                // Update TurnController's audio blocked status for diagnostics
                if (turnControllerRef.current) {
                  turnControllerRef.current.setAudioBlocked(null);
                }
              }

              if (userMessage) {
                if (isValidUtterance(userMessage)) {
                  console.log('[VoiceChat] 🎤 FLUSHING USER MESSAGE (agent starting):', userMessage);
                  addMessage('user', userMessage);
                  
                  // RUNAWAY DETECTION: Reset counter when user speaks
                  consecutiveAgentTurnsRef.current = 0;
                  didAgentOutputThisTurnRef.current = false;
                  console.log('[VoiceChat] 🔄 Reset agent turn counter (user spoke)');
                  
                  // FALLBACK: Extract context from user speech in case Gemini didn't call update_context
                  // Pass last agent message for phase transition detection
                  extractContextFromTranscript(userMessage, lastAgentMessageRef.current);
                  
                  // Track user utterance time for latency diagnostics
                  lastUserUtteranceAtRef.current = Date.now();
                  // Reset latency logging flag so next agent turn logs once
                  latencyLoggedThisTurnRef.current = false;
                } else {
                  console.log('[VoiceChat] 🗑️ Skipping garbage utterance:', userMessage);
                }
                pendingUserMessageRef.current = '';
                
                // CRITICAL: User message flushed = user finished speaking, reset state
                isUserSpeakingRef.current = false;
                console.log('[VoiceChat] ✅ User speaking state reset to FALSE (message flushed)');
              }
              
              // Reset barge-in flag when agent legitimately starts speaking
              userBargedInRef.current = false;
              
              // Log precise timing for latency debugging - THROTTLED to once per agent turn
              // (Prevents hundreds of diagnostic rows per response causing performance issues)
              const msSinceUserSpoke = lastUserUtteranceAtRef.current > 0 
                ? Date.now() - lastUserUtteranceAtRef.current 
                : 0;
              if (msSinceUserSpoke > 0 && msSinceUserSpoke < 10000 && !latencyLoggedThisTurnRef.current) {
                latencyLoggedThisTurnRef.current = true;
                console.log(`[VoiceChat] ⏱️ LATENCY: Agent responded ${msSinceUserSpoke}ms after user finished speaking`);
                logDiagnosticEvent('agent_response_latency', {
                  msSinceUserSpoke,
                });
              }
              
              setIsSpeaking(true);
              setIsListening(false);
              isAgentSpeakingRef.current = true;
              
              // CRITICAL: Track when we received audio for watchdog
              lastAgentAudioAtRef.current = Date.now();
              // Clear any existing watchdogs since we're actively receiving audio
              clearSpeakingWatchdog();
              clearThinkingWatchdog(); // Agent responded - no longer thinking
              
              // ========== NEW: Notify TurnController of audio chunk ==========
              if (useTurnControllerEnabled.current && turnControllerRef.current) {
                turnControllerRef.current.processEvent({
                  type: 'gemini:audio_chunk',
                  data: new Uint8Array(0), // We don't need the actual data for FSM state
                  timestamp: Date.now(),
                });
              }
              
              // Web Speech API disabled - no longer need to sync speaking state

              try {
                for (const part of audioParts) {
                  const arrayBuffer = base64ToArrayBuffer(part.inlineData.data);
                  const uint8Array = new Uint8Array(arrayBuffer);
                  audioStreamerRef.current.addPCM16(uint8Array);
                }
              } catch (error) {
                console.error('[VoiceChat] Failed to process audio chunk', error);
              }
            }

            // Handle text parts (for text-only mode responses)
            const textParts = msg.serverContent?.modelTurn?.parts?.filter((p: any) => p.text);
            if (textParts?.length > 0) {
              // In text-only mode, accumulate text responses
              if (isTextOnlyModeRef.current) {
                for (const part of textParts) {
                  if (part.text) {
                    console.log('[VoiceChat] 💬 Text response part (text-only mode):', part.text);
                    pendingAssistantMessageRef.current += part.text;
                    setIsSpeaking(true); // Show typing indicator
                  }
                }
              } else {
                // In voice mode, text parts might contain additional context - log but don't accumulate
                console.log('[VoiceChat] 📝 Text parts received in voice mode (using audio transcription instead):', 
                  textParts.map((p: any) => p.text).join(''));
              }
            }

            // Accumulate agent's output transcription (Gemini sends in fragments) - for voice mode
            if (msg.serverContent?.outputTranscription?.text) {
              let agentText = msg.serverContent.outputTranscription.text;
              
              // CRITICAL: Filter out control character markers like <ctrl46>, <ctrl50>, etc.
              // These are Gemini artifacts that shouldn't appear in the transcript
              agentText = agentText.replace(/<ctrl\d+>/gi, '');
              
              // Skip if nothing left after filtering
              if (!agentText.trim()) {
                console.log('[VoiceChat] 🗑️ Skipped empty transcript after control char filtering');
                return;
              }
              
              console.log('[VoiceChat] Agent transcript fragment:', agentText);
              pendingAssistantMessageRef.current += agentText;
              
              // Mark that agent has output something this turn (for runaway detection on turnComplete)
              didAgentOutputThisTurnRef.current = true;
              
              // BUG FIX #1: Mark that agent is producing output - CANCEL any greeting retry timer
              // This prevents double greeting when transcript arrives before audio
              if (!firstAgentOutputReceivedRef.current) {
                firstAgentOutputReceivedRef.current = true;
                console.log('[VoiceChat] 🎙️ First agent transcript received - canceling any greeting retry');

                // Once we have ANY agent output, we can safely re-enable UI motion
                deactivateVoiceStartupMode();
                
                // Clear the greeting retry timer since agent is responding
                if (kickoffRetryTimerRef.current) {
                  clearTimeout(kickoffRetryTimerRef.current);
                  kickoffRetryTimerRef.current = null;
                  logTelemetry('greeting_retry_cancelled_transcript');
                }
                
                // Also mark greeting as sent to prevent any further retry attempts
                greetingSentRef.current = true;
              }
            }

            // When turn is complete, finalize the accumulated messages and reset
            if (msg.serverContent?.turnComplete) {
              // Flush any remaining user message
              if (pendingUserMessageRef.current.trim()) {
                const userMessage = pendingUserMessageRef.current.trim();
                
                // Final validation: filter garbage transcriptions
                const isValidUtterance = (text: string): boolean => {
                  const lower = text.toLowerCase().trim();
                  if (lower.includes('<noise>') || lower.includes('[noise]')) return false;
                  const alphanumericCount = (text.match(/[a-zA-Z0-9]/g) || []).length;
                  if (alphanumericCount < 3) return false;
                  // Filter short fragments with mostly 1-2 char "words" (garbage transcription)
                  const words = lower.replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(w => w.length > 0);
                  if (words.length > 0) {
                    const shortWords = words.filter(w => w.length <= 2).length;
                    if (shortWords / words.length > 0.7 && text.length < 15) return false;
                  }
                  return true;
                };
                
                if (isValidUtterance(userMessage)) {
                  console.log('[VoiceChat] 🎤 FLUSHING USER MESSAGE (turn complete):', userMessage);
                  addMessage('user', userMessage);
                  
                  // RUNAWAY DETECTION: Reset counter when user speaks
                  consecutiveAgentTurnsRef.current = 0;
                  didAgentOutputThisTurnRef.current = false;
                  console.log('[VoiceChat] 🔄 Reset agent turn counter (user spoke at turn complete)');
                  
                  // FALLBACK: Extract context from user speech in case Gemini didn't call update_context
                  // Pass last agent message for phase transition detection
                  extractContextFromTranscript(userMessage, lastAgentMessageRef.current);
                  
                  // Track user utterance time for latency diagnostics
                  lastUserUtteranceAtRef.current = Date.now();
                  
                  // Log diagnostic event
                  logDiagnosticEvent('user_utterance_flushed', { 
                    message: userMessage.substring(0, 100),
                    trigger: 'turn_complete'
                  });
                  
                  // Log diagnostic event
                  logDiagnosticEvent('user_utterance_flushed', { 
                    message: userMessage.substring(0, 100),
                    trigger: 'turn_complete'
                  });
                } else {
                  console.log('[VoiceChat] 🗑️ Skipping garbage utterance (turn complete):', userMessage);
                }
                pendingUserMessageRef.current = '';
              }

              // Flush agent message and store for phase transition detection
              if (pendingAssistantMessageRef.current.trim()) {
                let agentMessage = pendingAssistantMessageRef.current.trim();
                
                // CRITICAL: Final cleanup of any remaining control characters
                agentMessage = agentMessage.replace(/<ctrl\d+>/gi, '').trim();
                
                // Skip if empty after cleanup
                if (agentMessage) {
                  // SIMPLE DEDUPE: Check for exact duplicate agent messages only
                  const isDuplicate = (() => {
                    if (transcript.length === 0) return false;
                    
                    // Check last 3 assistant messages for exact duplicates
                    const recentAssistantMessages = transcript
                      .filter(m => m.role === 'assistant')
                      .slice(-3);
                    
                    for (const prevMsg of recentAssistantMessages) {
                      if (prevMsg.content === agentMessage) {
                        console.log('[VoiceChat] 🗑️ Exact duplicate detected');
                        return true;
                      }
                    }
                    return false;
                  })();
                  
                  if (!isDuplicate) {
                    lastAgentMessageRef.current = agentMessage;
                    addMessage('assistant', agentMessage);
                  } else {
                    console.log('[VoiceChat] 🗑️ Skipping duplicate agent message:', agentMessage.substring(0, 50));
                  }
                }
                pendingAssistantMessageRef.current = '';
                
                // ========== RUNAWAY AGENT DETECTION (on complete turns, not chunks) ==========
                // Only count if agent actually output something this turn
                if (didAgentOutputThisTurnRef.current) {
                  consecutiveAgentTurnsRef.current++;
                  console.log(`[VoiceChat] 📊 Agent turn ${consecutiveAgentTurnsRef.current}/${RUNAWAY_THRESHOLD} completed without user response`);
                  didAgentOutputThisTurnRef.current = false; // Reset for next turn
                  
                  // Check if agent has gone runaway (too many complete turns without user input)
                  if (consecutiveAgentTurnsRef.current >= RUNAWAY_THRESHOLD) {
                    console.error('[VoiceChat] 🚨 AGENT RUNAWAY DETECTED:', consecutiveAgentTurnsRef.current, 'consecutive TURNS without user input!');
                    logDiagnosticEvent('agent_runaway_detected', {
                      consecutiveTurns: consecutiveAgentTurnsRef.current,
                      lastAgentMessage: lastAgentMessageRef.current?.substring(0, 200),
                    });
                    
                    // EMERGENCY KILL: Stop agent audio
                    if (audioStreamerRef.current) {
                      console.log('[VoiceChat] 🛑 EMERGENCY STOP: Killing agent audio due to runaway');
                      audioStreamerRef.current.stop();
                    }
                    
                    // Reset counter
                    consecutiveAgentTurnsRef.current = 0;
                    
                    // Show warning toast
                    toast.warning('Agent monologue detected - resetting conversation state');
                  }
                }
              }
              setIsSpeaking(false);
              setIsListening(!isTextOnlyModeRef.current); // Only listen in voice mode
              isAgentSpeakingRef.current = false;
              
              // CRITICAL TURN-TAKING: Reset user speaking state on turn complete
              // This indicates the user finished speaking and Gemini processed the utterance
              isUserSpeakingRef.current = false;
              userBargedInRef.current = false;
              console.log('[VoiceChat] 🔄 Turn complete - user speaking state reset');
              
              // CRITICAL: Track when agent finished speaking for warmup skip
              agentFinishedSpeakingAtRef.current = Date.now();
              // Clear any accumulated garbage from the transition
              pendingUserMessageRef.current = '';
              
              // CRITICAL: Clear watchdog since turnComplete arrived properly
              clearSpeakingWatchdog();
              
              // ========== START THINKING WATCHDOG ==========
              // Agent finished speaking - start watchdog in case response stalls
              startThinkingWatchdog();
              
              // ========== NEW: Notify TurnController of turn complete ==========
              if (useTurnControllerEnabled.current && turnControllerRef.current) {
                turnControllerRef.current.processEvent({
                  type: 'gemini:turn_complete',
                  timestamp: Date.now(),
                });
              }
              
              // Web Speech API disabled - no longer need to sync speaking state
            }
          },
        onerror: (error: any) => {
            console.error('[VoiceChat] ❌ Gemini error:', error);
            console.error('[VoiceChat] ❌ Error details:', JSON.stringify(error, Object.getOwnPropertyNames(error), 2));

            const msg =
              typeof error?.message === 'string'
                ? error.message
                : typeof error === 'string'
                  ? error
                  : 'Unknown Gemini error';

            setLastConnectionError(msg);

            // CRITICAL: Clean up everything on error to prevent resource leaks
            sessionRef.current = null;
            sessionReadyRef.current = false;
            setupCompleteRef.current = false;
            micGateRef.current = false;
            greetingSentRef.current = false;
            kickoffInFlightRef.current = false;
            clearGreetingTimers();
            clearSpeakingWatchdog();

            // CRITICAL: Stop audio immediately on error
            if (audioStreamerRef.current) {
              console.log('[VoiceChat] ❌ Stopping audio streamer on error');
              audioStreamerRef.current.stop();
            }

            setIsConnected(false);
            setIsListening(false);
            setIsSpeaking(false);
            isAgentSpeakingRef.current = false;
            toast.error(`Connection error: ${msg}`);
          },
          onclose: (event: any) => {
            console.log('[VoiceChat] ⚠️ Gemini session closed');
            console.log('[VoiceChat] ⚠️ Close event:', event);
            console.log('[VoiceChat] ⚠️ Close event type:', typeof event);

            const code = typeof event?.code === 'number' ? event.code : undefined;
            const reason = typeof event?.reason === 'string' ? event.reason : undefined;
            const wasClean = typeof event?.wasClean === 'boolean' ? event.wasClean : undefined;
            const lastConnectInfo = lastConnectInfoRef.current || undefined;

            if (event) {
              console.log('[VoiceChat] ⚠️ Close code:', code);
              console.log('[VoiceChat] ⚠️ Close reason:', reason);
              console.log('[VoiceChat] ⚠️ Close wasClean:', wasClean);
            }

            // Stop keep-alive pings
            stopKeepAlivePing();
            
            // ========== CLEAR ALL RECONNECT TIMERS ==========
            clearReconnectTimer();

            // CRITICAL: Clear session ref so speech recognition stops restarting
            sessionRef.current = null;
            sessionReadyRef.current = false;
            setupCompleteRef.current = false;
            micGateRef.current = false;
            greetingSentRef.current = false;
            pendingToolCallRef.current = false;
            kickoffInFlightRef.current = false;
            clearGreetingTimers();
            clearSpeakingWatchdog();
            
            // Log disconnect diagnostic
            logDiagnosticEvent('disconnect', { 
              code, 
              reason, 
              wasClean,
              model: lastConnectInfo?.model,
              reconnectAttempt: reconnectAttemptRef.current,
              userInitiatedDisconnect: userInitiatedDisconnectRef.current,
              reconnectBlocked: reconnectBlockedRef.current,
            });

            // CRITICAL: Immediately stop all audio on disconnect
            // This prevents agent from continuing to talk after connection ends
            if (audioStreamerRef.current) {
              console.log('[VoiceChat] ⚠️ Stopping audio streamer on close');
              audioStreamerRef.current.stop();
            }

            // ========== FINALIZE DB RECORD (separate from reconnect blocking) ==========
            // Update ended_at for DB hygiene, but DON'T set connectionFinalizedRef yet
            // We need to check shouldAutoReconnect() FIRST before blocking future reconnects
            const sessionId = conversationIdRef.current;
            const dbAlreadyFinalized = connectionFinalizedRef.current;
            if (sessionId && !dbAlreadyFinalized) {
              // Note: We update DB but DON'T set connectionFinalizedRef here
              // That flag is set ONLY after we decide not to auto-reconnect
              console.log('[VoiceChat] 📝 Updating conversation ended_at:', sessionId);
              supabase
                .from('conversation_logs')
                .update({ ended_at: new Date().toISOString() })
                .eq('session_id', sessionId)
                .then(({ error }) => {
                  if (error) {
                    console.error('[VoiceChat] Failed to update conversation ended_at:', error);
                  } else {
                    console.log('[VoiceChat] ✅ Conversation ended_at updated');
                  }
                });
            }

            // ========== AUTO-RECONNECT LOGIC ==========
            // For server errors (1011, 1006), attempt seamless reconnection
            // BUT only if not blocked by user disconnect or previous failures
            if (shouldAutoReconnect(code)) {
              const attempt = reconnectAttemptRef.current;
              const delay = reconnectDelays[Math.min(attempt, reconnectDelays.length - 1)];
              
              console.log(`[VoiceChat] 🔄 AUTO-RECONNECT: Attempt ${attempt + 1}/${maxReconnectAttempts} in ${delay}ms`);
              logTelemetry('auto_reconnect_scheduled', { attempt: attempt + 1, delay, code });
              
              // ========== CAPTURE CONTEXT FOR RESTORATION ==========
              // BUG FIX #2: Use getCapturedSummary to get ALL context including multi-phase fields
              // Store conversation summary BEFORE reconnecting so we can restore context
              if (transcript.length > 0) {
                // BUG FIX #2: Use the getCapturedSummary function which handles multi-phase agents properly
                const capturedContext: Record<string, string> = {};
                
                // First try getCapturedSummary if available (handles multi-phase correctly)
                const summaryFromHook = getCapturedSummaryRef.current?.();
                if (summaryFromHook) {
                  Object.entries(summaryFromHook).forEach(([key, value]) => {
                    if (value) {
                      capturedContext[key] = value;
                    }
                  });
                }
                
                // Fallback: also include contextFields (belt and suspenders)
                contextFields.forEach(field => {
                  if (field.value && !capturedContext[field.key] && !capturedContext[field.label]) {
                    capturedContext[field.key] = field.value;
                  }
                });
                
                // Get the last agent message as "what they were asking"
                const lastAgentMsg = transcript.filter(m => m.role === 'assistant').pop();
                
                conversationSummaryRef.current = {
                  lastCapturedContext: capturedContext,
                  lastAgentQuestion: lastAgentMsg?.content.substring(0, 200) || '',
                  transcriptLength: transcript.length,
                };
                
                // Mark that we're reconnecting mid-conversation (has context to restore)
                isReconnectingMidConversationRef.current = true;
                
                console.log('[VoiceChat] 📋 CONTEXT SAVED for reconnect restoration:', {
                  fieldsCount: Object.keys(capturedContext).length,
                  fields: Object.keys(capturedContext),
                  transcriptLength: transcript.length,
                  lastQuestion: lastAgentMsg?.content.substring(0, 50),
                });
                logTelemetry('context_saved_for_reconnect', {
                  fieldsCount: Object.keys(capturedContext).length,
                  transcriptLength: transcript.length,
                });
              }
              
              // Mark reconnecting state - this shows "Thinking..." instead of disconnect message
              setIsReconnecting(true);
              reconnectStartTimeRef.current = Date.now();
              
              // Keep the "speaking" indicator on briefly to mask the reconnect
              // Don't immediately set isConnected to false - we're reconnecting!
              setIsSpeaking(true); // Show "Thinking..." via the speaking state
              
              // ========== SAFETY NET: Timeout to prevent infinite "reconnecting" state ==========
              const RECONNECT_SAFETY_TIMEOUT_MS = 15000; // 15 seconds max for reconnect
              const safetyTimeoutId = window.setTimeout(() => {
                if (isReconnecting) {
                  console.warn('[VoiceChat] ⚠️ SAFETY NET: Reconnect timeout - forcing disconnect state');
                  logTelemetry('reconnect_safety_timeout', { attempt: reconnectAttemptRef.current });
                  
                  // Force disconnect state
                  reconnectBlockedRef.current = true;
                  setIsReconnecting(false);
                  setIsConnected(false);
                  setIsListening(false);
                  setIsSpeaking(false);
                  isAgentSpeakingRef.current = false;
                  
                  setLastDisconnect({
                    code,
                    reason: 'Reconnection timed out',
                    wasClean: false,
                    when: new Date(),
                    model: lastConnectInfo?.model,
                    textOnly: lastConnectInfo?.textOnly,
                    canRetry: true,
                  });
                  
                  toast.error('Connection lost - tap to reconnect', { duration: 5000 });
                }
              }, RECONNECT_SAFETY_TIMEOUT_MS);
              
              // Schedule reconnection attempt
              clearReconnectTimer();
              reconnectTimerRef.current = window.setTimeout(async () => {
                reconnectAttemptRef.current = attempt + 1;
                
                // ========== NO GHOST RECONNECT: Final check before reconnecting ==========
                if (userInitiatedDisconnectRef.current || reconnectBlockedRef.current) {
                  console.log('[VoiceChat] 🚫 NO GHOST RECONNECT: Reconnect blocked during timer callback');
                  clearTimeout(safetyTimeoutId);
                  setIsReconnecting(false);
                  setIsConnected(false);
                  setIsListening(false);
                  setIsSpeaking(false);
                  return;
                }
                
                console.log(`[VoiceChat] 🔄 AUTO-RECONNECT: Executing attempt ${attempt + 1}`);
                logTelemetry('auto_reconnect_executing', { attempt: attempt + 1 });
                
                // Use the stored connect function
                if (attemptReconnectRef.current) {
                  try {
                    await attemptReconnectRef.current();
                    
                    // Success! Clear safety timeout
                    clearTimeout(safetyTimeoutId);
                    
                    // Check if reconnect was fast enough to be "seamless"
                    const reconnectDuration = Date.now() - (reconnectStartTimeRef.current || 0);
                    console.log(`[VoiceChat] 🔄 AUTO-RECONNECT: Success! Duration: ${reconnectDuration}ms`);
                    logTelemetry('auto_reconnect_success', { attempt: attempt + 1, duration: reconnectDuration });
                    
                    // Reset reconnect state
                    reconnectAttemptRef.current = 0;
                    setIsReconnecting(false);
                    
                    if (reconnectDuration < SEAMLESS_RECONNECT_THRESHOLD_MS) {
                      console.log('[VoiceChat] 🔄 Seamless reconnect - user likely didn\'t notice!');
                      toast.success('Connection restored', { duration: 2000 });
                    } else {
                      toast.success('Reconnected successfully', { duration: 3000 });
                    }
                  } catch (err) {
                    console.error('[VoiceChat] 🔄 AUTO-RECONNECT: Failed:', err);
                    logTelemetry('auto_reconnect_failed', { attempt: attempt + 1, error: String(err) });
                    
                    // If we have more attempts, let the next onclose trigger another try
                    // Otherwise, show disconnect and let user manually reconnect
                    if (reconnectAttemptRef.current >= maxReconnectAttempts) {
                      // ========== NO GHOST RECONNECT: Block all future reconnects ==========
                      reconnectBlockedRef.current = true;
                      console.log('[VoiceChat] 🚫 NO GHOST RECONNECT: Max attempts reached - blocking future reconnects');
                      
                      clearTimeout(safetyTimeoutId);
                      setIsReconnecting(false);
                      setIsConnected(false);
                      setIsListening(false);
                      setIsSpeaking(false);
                      isAgentSpeakingRef.current = false;
                      
                      setLastDisconnect({
                        code,
                        reason: 'Reconnection failed after multiple attempts',
                        wasClean,
                        when: new Date(),
                        model: lastConnectInfo?.model,
                        textOnly: lastConnectInfo?.textOnly,
                        canRetry: true,
                      });
                      
                      toast.error('Connection lost - tap to reconnect', { duration: 5000 });
                    }
                  }
                } else {
                  // attemptReconnectRef is null - this shouldn't happen but handle it
                  console.error('[VoiceChat] ⚠️ attemptReconnectRef is null - cannot reconnect');
                  clearTimeout(safetyTimeoutId);
                  reconnectBlockedRef.current = true;
                  setIsReconnecting(false);
                  setIsConnected(false);
                  setIsListening(false);
                  setIsSpeaking(false);
                  
                  setLastDisconnect({
                    code,
                    reason: 'Reconnection not available',
                    wasClean: false,
                    when: new Date(),
                    model: lastConnectInfo?.model,
                    textOnly: lastConnectInfo?.textOnly,
                    canRetry: true,
                  });
                  
                  toast.error('Connection lost - tap to reconnect', { duration: 5000 });
                }
              }, delay);
              
              return; // Don't show disconnect UI while reconnecting
            }

            // ========== NO GHOST RECONNECT: Now that we're NOT auto-reconnecting, finalize ==========
            // Set connectionFinalizedRef HERE (after shouldAutoReconnect returned false)
            connectionFinalizedRef.current = true;
            console.log('[VoiceChat] 📝 Connection finalized - no auto-reconnect');
            
            // Block future reconnects for abnormal closes
            if (code === 1006 || code === 1011) {
              reconnectBlockedRef.current = true;
              console.log('[VoiceChat] 🚫 NO GHOST RECONNECT: Abnormal close without auto-reconnect - blocking');
            }

            // Normal disconnect (not auto-reconnecting)
            setIsReconnecting(false);
            setIsConnected(false);
            setIsListening(false);
            setIsSpeaking(false);
            isAgentSpeakingRef.current = false;
            reconnectAttemptRef.current = 0; // Reset for next time

            setLastDisconnect({
              code,
              reason,
              wasClean,
              when: new Date(),
              model: lastConnectInfo?.model,
              textOnly: lastConnectInfo?.textOnly,
              canRetry: code === 1011 || code === 1006,
            });

            const details = [
              lastConnectInfo?.model ? `model=${lastConnectInfo.model}` : null,
              typeof code === 'number' ? `code=${code}` : null,
              reason ? `reason=${reason}` : null,
            ]
              .filter(Boolean)
              .join(' · ');

            // Show user-friendly message
            if (code === 1011 || code === 1006) {
              toast.error('Connection lost - tap to reconnect', { duration: 5000 });
            } else if (code !== 1000) { // Don't show toast for clean closures
              toast.error(details ? `Disconnected (${details})` : 'Disconnected');
            }
          }
        }
      });

      sessionRef.current = session;
      console.log('[VoiceChat] Gemini session established');
      
      // Log connect diagnostic
      logDiagnosticEvent('connect', { 
        model: modelToUse, 
        textOnly,
        voiceName: voiceName || 'Aoede'
      });

      // Set up audio streaming from microphone (only for voice mode)
      if (!textOnly && audioContextRef.current && mediaStreamRef.current) {
        const source = audioContextRef.current.createMediaStreamSource(mediaStreamRef.current);
        const processor = audioContextRef.current.createScriptProcessor(4096, 1, 1);
        processorRef.current = processor;

        processor.onaudioprocess = (e) => {
          const inputData = e.inputBuffer.getChannelData(0);
          
          // ========== ALWAYS feed raw audio to VAD processor ==========
          // VAD runs continuously to detect speech for barge-in detection
          if (useTurnControllerEnabled.current && vadProcessorRef.current) {
            vadProcessorRef.current.processAudio(new Float32Array(inputData));
          }
          
          // CRITICAL: Only send audio when WebSocket is actually ready
          if (!sessionRef.current || !sessionReadyRef.current || isMuted) return;

          // Block mic audio until greeting has started
          if (!micGateRef.current) {
            const now = Date.now();
            if (now - lastMicBlockedLogAtRef.current > 1500) {
              lastMicBlockedLogAtRef.current = now;
              console.log('[VoiceChat] 🎤 Mic blocked - waiting for greeting');
            }
            return;
          }

          // CRITICAL FIX: Allow mic streaming during agent speech if VAD detects user speaking
          // This enables proper barge-in transcription
          const vadState = vadProcessorRef.current?.getState();
          const userIsSpeakingPerVAD = vadState?.isSpeaking ?? false;
          
          if (isAgentSpeakingRef.current) {
            // Agent is speaking - only allow mic if user is actively barging in (VAD detected speech)
            if (useTurnControllerEnabled.current && userIsSpeakingPerVAD) {
              // User is barging in - allow mic streaming for transcription
              console.log('[VoiceChat] 🎤 User barge-in detected by VAD - allowing mic during agent speech');
            } else {
              // Normal case: suppress mic while agent speaks to prevent echo
              return;
            }
          }

          try {
            const int16Array = new Int16Array(inputData.length);

            for (let i = 0; i < inputData.length; i++) {
              const s = Math.max(-1, Math.min(1, inputData[i]));
              int16Array[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
            }

            const uint8Array = new Uint8Array(int16Array.buffer);
            const base64Audio = uint8ToBase64(uint8Array);

            // STABILITY FIX: Don't send audio while Gemini has a pending tool call
            // Sending realtimeInput during toolCall processing causes 1008/1011 disconnect
            if (pendingToolCallRef.current) {
              return;
            }

            sessionRef.current.sendRealtimeInput({
              audio: {
                data: base64Audio,
                mimeType: 'audio/pcm;rate=16000',
              },
            });
          } catch (err) {
            console.error('[VoiceChat] ❌ Failed to encode/send mic audio chunk:', err);
          }
        };

        source.connect(processor);
        processor.connect(audioContextRef.current.destination);
      } else {
        console.log('[VoiceChat] Text-only mode - skipping audio streaming setup');
      }

    } catch (error) {
      console.error('[VoiceChat] Failed to connect', error);
      // Clean up on error
      sessionRef.current = null;
      sessionReadyRef.current = false;
      toast.error('Failed to connect to Gemini');
    } finally {
      // CRITICAL: Always reset connecting flag, even on error
      isConnectingRef.current = false;
      console.log('[VoiceChat] isConnectingRef reset to false');
    }
  }, [agentId, systemPrompt, apiKey, volume, isMuted, addMessage, updateContextField, contextKeys, isConnected]);

  // ============================================================================================
  // ROBUST GREETING TRIGGER (Gemini Live "Assistant Speaks First" best practice)
  // CRITICAL: Uses `connectionState` (React state) NOT `connectionStateRef.current` (ref)
  // so that the effect properly re-runs when we transition to 'ready'.
  // ============================================================================================
  useEffect(() => {
    // CRITICAL: Check React STATE (not ref) so the effect fires on state change
    if (connectionState !== 'ready') {
      // PERF: Removed noisy telemetry log that fired on every state change
      return;
    }

    // Ensure sessionRef is actually set (belt + suspenders)
    if (!sessionRef.current) {
      console.warn('[VoiceChat][GREETING] connectionState=ready but sessionRef is null - skipping');
      return;
    }

    // Already succeeded or already in-flight
    if (greetingSentRef.current) {
      logTelemetry('greeting_already_sent');
      return;
    }
    if (kickoffInFlightRef.current) {
      logTelemetry('greeting_already_in_flight');
      return;
    }

    const mode = firstMessageSettings?.first_message_mode ?? 'assistant_speaks_first';

    // User speaks first: enable mic immediately and skip greeting
    if (mode === 'user_speaks_first') {
      greetingSentRef.current = true;
      openMicGate('user_speaks_first');
      logTelemetry('greeting_skipped_user_speaks_first');
      return;
    }

    // === "assistant_speaks_first" flow ===
    // Use configured delay, default to 0 (no artificial delay unless user wants one)
    const delayMs = firstMessageSettings?.greeting_delay_ms ?? 0;
    const pendingMessage = pendingTextMessageRef.current?.trim();

    // ========== CONTEXT RESTORATION ON RECONNECT ==========
    // If we're reconnecting mid-conversation, send context restoration message instead of greeting
    let kickoffText: string;
    
    if (isReconnectingMidConversationRef.current && conversationSummaryRef.current && !sessionResumptionTokenRef.current) {
      const { lastCapturedContext, lastAgentQuestion } = conversationSummaryRef.current;
      const contextSummary = Object.entries(lastCapturedContext)
        .map(([k, v]) => `${k}: ${v}`)
        .join(', ');
      
      kickoffText = `[SYSTEM: Connection restored after brief disconnect. Continue the conversation seamlessly. 
Context already captured: ${contextSummary || 'none yet'}. 
You were just saying: "${lastAgentQuestion.substring(0, 150)}..."
DO NOT re-introduce yourself or start over. Pick up naturally from where you left off. If you were asking a question, briefly acknowledge the interruption and continue.]`;
      
      console.log('[VoiceChat][GREETING] 🔄 RECONNECT MODE - Sending context restoration message');
      logTelemetry('context_restoration_sent', { 
        contextFieldsCount: Object.keys(lastCapturedContext).length,
        lastQuestionLength: lastAgentQuestion.length 
      });
      
      // Clear the reconnect flag after use
      isReconnectingMidConversationRef.current = false;
      conversationSummaryRef.current = null;
    } else {
      // Normal greeting flow
      kickoffText =
        pendingMessage ||
        (firstMessageSettings?.first_message
          ? `Say exactly this greeting: "${firstMessageSettings.first_message}"`
          : `The user has just connected. Start speaking now with a warm greeting${agentName ? ` as ${agentName}` : ''}. Do not wait for them to speak first.`);
    }

    logTelemetry('greeting_scheduled', { delayMs, mode, hasCustomMessage: !!firstMessageSettings?.first_message, hasPendingText: !!pendingMessage, isReconnect: isReconnectingMidConversationRef.current });

    // Mark as in-flight BEFORE scheduling
    kickoffInFlightRef.current = true;

    const sendKickoff = (attempt: number) => {
      // Guard: still valid?
      if (!sessionRef.current || connectionState !== 'ready') {
        console.warn('[VoiceChat][GREETING] Aborted: session/state invalid at attempt', attempt);
        kickoffInFlightRef.current = false;
        return;
      }
      
      // CRITICAL FIX: Hard-prevent any retry if we've already received agent audio
      // This prevents duplicate greetings that can cause 1011 disconnects
      if (firstAgentAudioReceivedRef.current) {
        console.log('[VoiceChat][GREETING] ✓ Skipping attempt - agent audio already received');
        logTelemetry('greeting_skip_audio_received', { attempt });
        kickoffInFlightRef.current = false;
        greetingSentRef.current = true;
        clearGreetingTimers();
        return;
      }

      kickoffAttemptsRef.current = attempt;
      logTelemetry('greeting_attempt', { attempt, kickoffText: kickoffText.substring(0, 60) });

      try {
        sessionRef.current.sendRealtimeInput({
          text: kickoffText,
        });
        console.log(`[VoiceChat][GREETING] ✓ Attempt ${attempt} sent successfully`);
        logTelemetry('greeting_sent', { attempt });
      } catch (e) {
        logTelemetry('greeting_send_error', { attempt, error: String(e) });
        console.error(`[VoiceChat][GREETING] ✗ Attempt ${attempt} threw:`, e);

        if (attempt < 3) {
          const retryDelay = attempt * 500;
          console.log(`[VoiceChat][GREETING] Retry in ${retryDelay}ms...`);
          window.setTimeout(() => sendKickoff(attempt + 1), retryDelay);
        } else {
          console.error('[VoiceChat][GREETING] ✗ Max retries (3) exceeded - unblocking mic');
          kickoffInFlightRef.current = false;
          greetingSentRef.current = true; // prevent further attempts this session
          openMicGate('greeting_failed_max_retries');
        }
        return;
      }

      // Clear pending text after successful send
      if (pendingMessage) {
        pendingTextMessageRef.current = '';
      }

      // --- RETRY TIMER: if no agent output after 2.5s, retry (silent failure case) ---
      // BUG FIX #1: Increased from 1.2s to 2.5s to account for model latency
      if (kickoffRetryTimerRef.current) clearTimeout(kickoffRetryTimerRef.current);
      kickoffRetryTimerRef.current = window.setTimeout(() => {
        if (connectionState !== 'ready') return;
        
        // BUG FIX #1: Check both audio AND transcript output flags
        if (firstAgentAudioReceivedRef.current || firstAgentOutputReceivedRef.current) {
          logTelemetry('greeting_output_confirmed');
          return; // All good, agent is responding
        }
        
        // FIX: Also cancel retry if we received agent TRANSCRIPTION (model is responding)
        // Previously we only checked for audio, but transcription arrives before audio
        if (greetingSentRef.current && connectionState === 'ready') {
          // Check if there's already agent output in transcript
          const agentAlreadyResponding = transcript.some(m => m.role === 'assistant' && m.content.length > 5);
          if (agentAlreadyResponding) {
            logTelemetry('greeting_transcript_confirmed');
            return; // Agent is already responding - don't retry
          }
          
          // BUG FIX #1: Also check pendingAssistantMessageRef for in-flight fragments
          if (pendingAssistantMessageRef.current.length > 5) {
            logTelemetry('greeting_pending_output_detected');
            return; // Agent is producing output - don't retry
          }
        }
        
        // CRITICAL FIX: After first retry, WAIT for output instead of spamming retries
        if (kickoffAttemptsRef.current >= 2) {
          logTelemetry('greeting_waiting_for_output', { attempts: kickoffAttemptsRef.current });
          return; // Don't retry - let fallback timer handle it
        }
        
        if (kickoffAttemptsRef.current >= 3) {
          openMicGate('greeting_retries_exhausted');
          return;
        }

        console.warn(`[VoiceChat][GREETING] No agent output after 3s - retrying (attempt ${kickoffAttemptsRef.current + 1})`);
        sendKickoff(kickoffAttemptsRef.current + 1);
      }, 3000); // BUG FIX: Increased from 1200ms to 3000ms to prevent duplicate greetings

      // --- FALLBACK TIMER: unblock mic after 3s regardless (safety net) ---
      if (greetingFallbackTimerRef.current) clearTimeout(greetingFallbackTimerRef.current);
      greetingFallbackTimerRef.current = window.setTimeout(() => {
        if (connectionState !== 'ready') return;
        if (firstAgentAudioReceivedRef.current) return; // Audio arrived, all good
        console.warn('[VoiceChat][GREETING] ⚠️ FALLBACK TRIGGERED after 3s - unblocking mic');
        logTelemetry('greeting_fallback_triggered');
        openMicGate('fallback_timeout');
      }, 3000);
    };

    // Schedule the first attempt after delay
    const initialTimer = window.setTimeout(() => {
      sendKickoff(1);
    }, delayMs);

    return () => {
      window.clearTimeout(initialTimer);
      clearGreetingTimers();
    };
    // CRITICAL: Include `connectionState` as dependency so effect fires when it changes to 'ready'
  }, [connectionState, isConnected, firstMessageSettings?.first_message_mode, firstMessageSettings?.first_message, firstMessageSettings?.greeting_delay_ms, agentName]);

  const toggleMute = useCallback(() => {
    const next = !isMuted;
    console.log('[VoiceChat] Toggling mute', { previous: isMuted, next });
    setIsMuted(next);
  }, [isMuted]);

  useEffect(() => {
    if (audioStreamerRef.current) {
      audioStreamerRef.current.gainNode.gain.value = volume / 100;
    }
  }, [volume]);

  // Update conversation log when transcript changes
  useEffect(() => {
    if (conversationIdRef.current && transcript.length > 0) {
      const updateConversation = async () => {
        try {
          const { error } = await supabase
            .from('conversation_logs')
            .update({
              messages: transcript.map(msg => ({
                role: msg.role,
                text: msg.content,
                timestamp: msg.timestamp.toISOString(),
              })),
            })
            .eq('session_id', conversationIdRef.current);
          
          if (error) {
            console.error('[VoiceChat] Failed to update conversation log', error);
          }
        } catch (error) {
          console.error('[VoiceChat] Error updating conversation log', error);
        }
      };
      
      updateConversation();
    }
  }, [transcript]);
  
  // ========== BEFOREUNLOAD: Finalize conversation on page close/refresh ==========
  // CRITICAL: Prevents ghost sessions by ensuring ended_at is always set
  useEffect(() => {
    const handleBeforeUnload = () => {
      const sessionId = conversationIdRef.current;
      if (sessionId && !connectionFinalizedRef.current) {
        console.log('[VoiceChat] 🚪 Page unload - finalizing conversation:', sessionId);
        connectionFinalizedRef.current = true;
        
        // Use sendBeacon for reliable delivery during page unload
        // This is the most reliable way to send data when the page is closing
        const payload = JSON.stringify({
          session_id: sessionId,
          ended_at: new Date().toISOString()
        });
        
        // Try sendBeacon first (most reliable for unload)
        if (navigator.sendBeacon) {
          const beaconUrl = `${import.meta.env.VITE_SUPABASE_URL || ''}/rest/v1/conversation_logs?session_id=eq.${sessionId}`;
          const headers = {
            'Content-Type': 'application/json',
            'apikey': import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '',
            'Prefer': 'return=minimal'
          };
          
          // Create a Blob with the correct headers for PATCH
          const blob = new Blob([JSON.stringify({ ended_at: new Date().toISOString() })], {
            type: 'application/json'
          });
          
          // Note: sendBeacon only supports POST, so we can't use PATCH directly
          // Fall back to synchronous XHR for this critical operation
        }
        
        // Synchronous XHR as fallback (blocks page close until sent)
        try {
          const xhr = new XMLHttpRequest();
          xhr.open('PATCH', `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/conversation_logs?session_id=eq.${sessionId}`, false); // false = synchronous
          xhr.setRequestHeader('Content-Type', 'application/json');
          xhr.setRequestHeader('apikey', import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '');
          xhr.setRequestHeader('Prefer', 'return=minimal');
          xhr.send(JSON.stringify({ ended_at: new Date().toISOString() }));
        } catch (e) {
          console.error('[VoiceChat] Failed to finalize on unload:', e);
        }
        
        // Also block any reconnect attempts
        userInitiatedDisconnectRef.current = true;
        reconnectBlockedRef.current = true;
        clearReconnectTimer();
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      console.log('[VoiceChat] Cleaning up on unmount');
      // Revoke voice memo blob URLs to prevent memory leaks
      transcript.forEach(msg => {
        if (msg.audioUrl) URL.revokeObjectURL(msg.audioUrl);
      });
    };
  }, []);

  // Send a text message to the agent (hybrid input - works alongside voice)
  // Auto-connects if not already connected
  const sendTextMessage = useCallback((text: string) => {
    if (!text.trim()) return;
    
    // If not connected, store message and auto-connect
    if (!sessionRef.current || !sessionReadyRef.current) {
      console.log('[VoiceChat] 📝 Queueing text message for auto-connect:', text);
      pendingTextMessageRef.current = text;
      
      // Add user message to transcript immediately for visual feedback
      addMessage('user', text, 'text');
      
      // Auto-connect with full voice capabilities (enables audio responses + microphone for subsequent messages)
      if (!isConnectingRef.current && !isConnected) {
        toast.info('Connecting to agent...');
        connect(); // Full voice mode - user can speak subsequent messages
      }
      return;
    }

    console.log('[VoiceChat] 📝 Sending text message:', text);
    
    // Add user message to transcript immediately
    addMessage('user', text, 'text');
    
    // Run context extraction on text input (same as voice)
    extractContextFromTranscript(text, lastAgentMessageRef.current);
    
    // Send to Gemini session
    sessionRef.current.sendRealtimeInput({
      text,
    });
  }, [addMessage, extractContextFromTranscript, isConnected, connect]);

  // Send a file/attachment to the agent
  const sendFileMessage = useCallback(async (file: File, caption?: string) => {
    if (!sessionRef.current) {
      toast.error('Not connected to agent');
      return;
    }

    console.log('[VoiceChat] 📎 Sending file:', file.name, file.type, file.size);
    
    // Create file info for display
    const fileInfo: Message['fileInfo'] = {
      name: file.name,
      type: file.type,
      size: file.size,
    };

    // Add file message to transcript
    const displayContent = caption || `Sent file: ${file.name}`;
    addMessage('user', displayContent, 'file', fileInfo);

    // For images, we can send to Gemini multimodally
    if (file.type.startsWith('image/')) {
      try {
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            const result = reader.result as string;
            // Extract base64 data after the data URL prefix
            const base64Data = result.split(',')[1];
            resolve(base64Data);
          };
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });

        // Send image to Gemini via realtime input
        sessionRef.current.sendRealtimeInput({
          video: { mimeType: file.type, data: base64 },
        });
        if (caption || true) {
          sessionRef.current.sendRealtimeInput({
            text: caption || `User sent an image: ${file.name}. Please acknowledge you received it and describe what you see if relevant.`,
          });
        }
      } catch (error) {
        console.error('[VoiceChat] Failed to send image:', error);
        toast.error('Failed to send image');
      }
    } else {
      // For non-image files, send a text description
      sessionRef.current.sendRealtimeInput({
        text: `[User attached a file: ${file.name} (${file.type}, ${(file.size / 1024).toFixed(1)} KB)${caption ? `. Caption: ${caption}` : ''}]`,
      });
    }

    // Run context extraction on caption if provided
    if (caption) {
      extractContextFromTranscript(caption, lastAgentMessageRef.current);
    }
  }, [addMessage, extractContextFromTranscript]);

  // Toggle between voice and text-only mode (requires reconnect to take effect)
  const toggleTextOnlyMode = useCallback(() => {
    const newMode = !isTextOnlyModeRef.current;
    console.log('[VoiceChat] 🔄 Toggling text-only mode:', { from: isTextOnlyModeRef.current, to: newMode });
    
    // If connected, disconnect first then reconnect with new mode
    if (sessionRef.current) {
      disconnect();
      // Small delay to ensure disconnect completes before reconnect
      setTimeout(() => {
        connect({ textOnly: newMode });
      }, 100);
    } else {
      // Not connected - just update the mode for next connection
      isTextOnlyModeRef.current = newMode;
      setIsTextOnlyMode(newMode);
    }
  }, [disconnect, connect]);

  // EMERGENCY RESET: Clear all turn state, audio buffers, and reset to idle
  const emergencyReset = useCallback(() => {
    console.log('🚨🚨🚨 EMERGENCY RESET TRIGGERED 🚨🚨🚨');
    
    // Log to diagnostics
    logDiagnosticEvent('emergency_reset', {
      previousState: {
        isUserSpeaking: isUserSpeakingRef.current,
        isAgentSpeaking: isAgentSpeakingRef.current,
        pendingUserMessage: pendingUserMessageRef.current?.substring(0, 50),
        pendingAgentMessage: pendingAssistantMessageRef.current?.substring(0, 50),
      }
    });
    
    // 1. Stop all audio playback
    if (audioStreamerRef.current) {
      console.log('[EmergencyReset] Stopping audio streamer');
      audioStreamerRef.current.stop();
    }
    
    // 2. Reset all turn state refs
    console.log('[EmergencyReset] Resetting turn state refs');
    isUserSpeakingRef.current = false;
    isAgentSpeakingRef.current = false;
    userBargedInRef.current = false;
    pendingUserMessageRef.current = '';
    pendingAssistantMessageRef.current = '';
    
    // 3. Reset React state
    setIsSpeaking(false);
    setIsListening(!isTextOnlyModeRef.current);
    
    // 4. Reset TurnController if active
    if (turnControllerRef.current) {
      console.log('[EmergencyReset] Resetting TurnController');
      turnControllerRef.current.emergencyReset('User triggered emergency reset');
      setTurnControllerState(turnControllerRef.current.getState());
    }
    
    // 5. Reset VAD if active
    if (vadProcessorRef.current) {
      console.log('[EmergencyReset] Resetting VAD');
      vadProcessorRef.current.reset();
    }
    
    // 6. Clear all timers
    clearSpeakingWatchdog();
    clearGreetingTimers();
    
    console.log('[EmergencyReset] ✅ Reset complete - system in clean state');
    toast.info('Emergency reset complete');
  }, [logDiagnosticEvent]);

  // ========== SET UP RECONNECT FUNCTION REFERENCE ==========
  // This must be set after connect is defined so auto-reconnect can use it
  useEffect(() => {
    attemptReconnectRef.current = async () => {
      const textOnly = lastConnectInfoRef.current?.textOnly ?? false;
      await connect({ textOnly });
    };
  }, [connect]);

  // ========== BUG 3 FIX: Insight Acknowledgment Mechanism ==========
  // Send a brief system message to Gemini when a high-priority insight is displayed
  // This allows the agent to naturally acknowledge visual content without reading it verbatim
  const notifyInsightDisplayed = useCallback((insightTitle: string, insightType: string, priority: string) => {
    if (!sessionRef.current || !sessionReadyRef.current) {
      console.log('[VoiceChat] Cannot notify insight - session not ready');
      return;
    }
    
    // Only acknowledge HIGH priority insights to avoid overwhelming the agent
    if (priority !== 'high') {
      console.log('[VoiceChat] 💡 Insight displayed (not notifying agent - low/medium priority):', insightTitle);
      return;
    }
    
    console.log('[VoiceChat] 💡 Notifying agent of high-priority insight:', insightTitle);
    
    // Send a subtle system hint - the agent should acknowledge naturally, not read verbatim
    const systemHint = `[System: A visual insight card titled "${insightTitle}" (${insightType}) has just appeared on the user's screen. You may briefly acknowledge it naturally in your next response if relevant, e.g., "I can see from your situation..." or "Based on what you've described..." - do NOT read the card content verbatim.]`;
    
    try {
      sessionRef.current.sendRealtimeInput({
        text: systemHint,
      });
      console.log('[VoiceChat] ✅ Insight acknowledgment hint sent');
    } catch (err) {
      console.error('[VoiceChat] Failed to send insight acknowledgment:', err);
    }
  }, []);

  // ========== GOAL-DRIVEN: Send context status update to Gemini ==========
  // Inject a hint about missing fields periodically to keep agent on track
  const lastContextHintRef = useRef<number>(0);
  const CONTEXT_HINT_DEBOUNCE_MS = 15000; // Send hints every 15 seconds (more frequent to enforce)
  
  // Track if agent tried to mention onboarding keywords prematurely
  const lastOnboardingCorrectionRef = useRef<number>(0);
  
  const sendContextStatusHint = useCallback((capturedContext: Record<string, string | null>) => {
    // Only for multi-phase agents
    const isMultiPhase = isMultiPhaseAgent(agentName || '');
    if (!isMultiPhase) return;
    
    if (!sessionRef.current || !sessionReadyRef.current) {
      return;
    }
    
    // Debounce to avoid spamming
    const now = Date.now();
    if (now - lastContextHintRef.current < CONTEXT_HINT_DEBOUNCE_MS) {
      return;
    }
    
    // Calculate missing fields
    const missingFields: string[] = [];
    const capturedFields: string[] = [];
    // v6.0: Experience-first field labels
    const fieldLabels: Record<string, string> = {
      full_name: 'name',
      business_type: 'business type',
      missed_calls_estimate: 'missed calls estimate',
      email: 'email address',
      phone: 'phone number',
    };
    
    for (const key of REQUIRED_CONTEXT_FIELDS) {
      const value = capturedContext[key];
      if (!value || value.trim() === '' || value === '--') {
        missingFields.push(fieldLabels[key] || key);
      } else {
        capturedFields.push(fieldLabels[key] || key);
      }
    }
    
    // All fields collected - send green light
    if (missingFields.length === 0) {
      console.log('[VoiceChat] 🎯 ✅ All required context fields collected!');
      lastContextHintRef.current = now;
      
      try {
        sessionRef.current.sendRealtimeInput({
          text: '[SYSTEM: ✅ ALL REQUIRED FIELDS COLLECTED. You may now call complete_onboarding() to trigger the trial setup.]',
        });
      } catch (err) {
        console.error('[VoiceChat] Failed to send completion hint:', err);
      }
      return;
    }
    
    const completionPercent = Math.round(((REQUIRED_CONTEXT_FIELDS.length - missingFields.length) / REQUIRED_CONTEXT_FIELDS.length) * 100);
    
    lastContextHintRef.current = now;
    
    const statusHint = `[SYSTEM ALERT: ⚠️ CONTEXT INCOMPLETE - ${completionPercent}% (${capturedFields.length}/${REQUIRED_CONTEXT_FIELDS.length} fields)

MISSING: ${missingFields.join(', ')}

📋 NEXT ACTION: Continue the conversation naturally. Ask for the next missing field.]`;
    
    console.log('[VoiceChat] 🎯 Sending STRONG context status hint:', statusHint);
    
    try {
      sessionRef.current.sendRealtimeInput({
        text: statusHint,
      });
    } catch (err) {
      console.error('[VoiceChat] Failed to send context status hint:', err);
    }
  }, [agentName]);
  
  // ========== ONBOARDING KEYWORD DETECTION ==========
  // Send correction if agent mentions onboarding before context is complete
  const sendOnboardingCorrectionHint = useCallback((
    agentText: string, 
    capturedContext: Record<string, string | null>
  ) => {
    // Only for multi-phase agents
    const isMultiPhase = isMultiPhaseAgent(agentName || '');
    if (!isMultiPhase) return false;
    
    if (!sessionRef.current || !sessionReadyRef.current) return false;
    
    // Keywords that indicate agent is trying to move to onboarding
    const onboardingKeywords = [
      'new hire package',
      'personal call concierge',
      'activate',
      'activation',
      'trial',
      'get you started',
      'getting started',
      'sign you up',
      'enroll',
      'onboarding',
    ];
    
    const lowerText = agentText.toLowerCase();
    const foundKeyword = onboardingKeywords.find(kw => lowerText.includes(kw));
    
    if (!foundKeyword) return false;
    
    // Check if we have all required fields
    const missingFields: string[] = [];
    const fieldLabels: Record<string, string> = {
      full_name: 'name',
      business_type: 'business type',
      missed_calls_estimate: 'missed calls estimate',
      email: 'email',
      phone: 'phone number',
    };
    
    for (const key of REQUIRED_CONTEXT_FIELDS) {
      const value = capturedContext[key];
      if (!value || value.trim() === '' || value === '--') {
        missingFields.push(fieldLabels[key] || key);
      }
    }
    
    // If all fields are captured, no need to correct
    if (missingFields.length === 0) return false;
    
    // Debounce corrections
    const now = Date.now();
    if (now - lastOnboardingCorrectionRef.current < 10000) return false;
    lastOnboardingCorrectionRef.current = now;
    
    console.log('[VoiceChat] 🚫 PREMATURE ONBOARDING DETECTED! Keyword:', foundKeyword, 'Missing:', missingFields);
    
    const correctionHint = `[SYSTEM CORRECTION: ⛔ STOP! You mentioned "${foundKeyword}" but you're missing: ${missingFields.join(', ')}. 

You need at least name, business type, and email before completing onboarding. 

RIGHT NOW: Ask for the ${missingFields[0]}. Say something like "Actually, before I can get that set up for you, I need to get your ${missingFields[0]}. What is it?"]`;
    
    try {
      sessionRef.current.sendRealtimeInput({
        text: correctionHint,
      });
      console.log('[VoiceChat] 🚫 Sent onboarding correction hint');
      return true;
    } catch (err) {
      console.error('[VoiceChat] Failed to send correction hint:', err);
      return false;
    }
  }, [agentName]);

  return {
    isConnected,
    isSpeaking,
    isListening,
    isMuted,
    volume,
    transcript,
    contextFields,
    isTextOnlyMode,
    lastDisconnect,
    lastConnectionError,
    // NEW: Seamless reconnect state
    isReconnecting,
    // NEW: Connection timeout state for mobile resilience
    connectionTimedOut,
    connect,
    disconnect,
    toggleMute,
    toggleTextOnlyMode,
    setVolume,
    updateContextField,
    sendTextMessage,
    sendFileMessage,
    // NEW: Turn Controller state for diagnostics overlay
    turnControllerState,
    turnControllerEnabled: useTurnControllerEnabled.current,
    vadProcessor: vadProcessorRef.current,
    // NEW: Emergency reset function
    emergencyReset,
    // NEW: Latency configuration for diagnostics
    vadSilenceThresholdMs,
    autoLatencyMode,
    // BUG 3 FIX: Notify agent when visual insights are displayed
    notifyInsightDisplayed,
    // GOAL-DRIVEN: Send context status updates
    sendContextStatusHint,
    // BUG 4 FIX: Detect premature onboarding and send correction
    sendOnboardingCorrectionHint,
  };
};
