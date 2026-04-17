/**
 * Voice Turn-Taking Controller - Type Definitions
 * 
 * FSM-based architecture for robust turn-taking with VAD-driven user speech detection.
 * This replaces the transcript-based proxy approach in the legacy useVoiceChat hook.
 * 
 * Design Principles:
 * 1. VAD determines user speaking state (not transcripts)
 * 2. Explicit end-of-utterance with timer-backing
 * 3. Robust barge-in with immediate audio stop
 * 4. State machine with exhaustive case handling
 */

// ============================================================================
// FSM States
// ============================================================================

export type TurnState = 
  | 'idle'           // Not connected, waiting for session start
  | 'listening'      // Connected, waiting for user or agent to speak
  | 'user_speaking'  // VAD detected user speech
  | 'thinking'       // User finished, waiting for agent response
  | 'agent_speaking' // Agent is outputting audio
  | 'barge_in'       // User interrupted agent, stopping playback
  | 'error';         // Unrecoverable error state

// ============================================================================
// Input Events (from VAD, Gemini, User Actions)
// ============================================================================

export interface VADSpeechStartEvent {
  type: 'vad:speech_start';
  timestamp: number;
  confidence?: number;
}

export interface VADSpeechEndEvent {
  type: 'vad:speech_end';
  timestamp: number;
  silenceDurationMs: number;
}

export interface GeminiTranscriptPartialEvent {
  type: 'gemini:transcript_partial';
  text: string;
  timestamp: number;
}

export interface GeminiTranscriptFinalEvent {
  type: 'gemini:transcript_final';
  text: string;
  timestamp: number;
}

export interface GeminiAudioChunkEvent {
  type: 'gemini:audio_chunk';
  data: Uint8Array;
  timestamp: number;
}

export interface GeminiTextEvent {
  type: 'gemini:text';
  text: string;
  isPartial: boolean;
  timestamp: number;
}

export interface GeminiTurnCompleteEvent {
  type: 'gemini:turn_complete';
  timestamp: number;
}

export interface GeminiToolCallEvent {
  type: 'gemini:tool_call';
  name: string;
  args: Record<string, unknown>;
  timestamp: number;
}

export interface GeminiSetupCompleteEvent {
  type: 'gemini:setup_complete';
  timestamp: number;
}

export interface SessionConnectedEvent {
  type: 'session:connected';
  timestamp: number;
}

export interface SessionDisconnectedEvent {
  type: 'session:disconnected';
  code?: number;
  reason?: string;
  timestamp: number;
}

export interface SessionErrorEvent {
  type: 'session:error';
  error: Error;
  timestamp: number;
}

export interface UserActionConnectEvent {
  type: 'user:connect';
  timestamp: number;
}

export interface UserActionDisconnectEvent {
  type: 'user:disconnect';
  timestamp: number;
}

export interface UserActionSendTextEvent {
  type: 'user:send_text';
  text: string;
  timestamp: number;
}

// Union of all input events
export type TurnControllerInputEvent =
  | VADSpeechStartEvent
  | VADSpeechEndEvent
  | GeminiTranscriptPartialEvent
  | GeminiTranscriptFinalEvent
  | GeminiAudioChunkEvent
  | GeminiTextEvent
  | GeminiTurnCompleteEvent
  | GeminiToolCallEvent
  | GeminiSetupCompleteEvent
  | SessionConnectedEvent
  | SessionDisconnectedEvent
  | SessionErrorEvent
  | UserActionConnectEvent
  | UserActionDisconnectEvent
  | UserActionSendTextEvent;

// ============================================================================
// Output Events (for subscribers: Transcript UI, Context Extractor, Insights)
// ============================================================================

export interface UserUtteranceFinalizedEvent {
  type: 'output:user_utterance_finalized';
  text: string;
  timestamp: number;
  durationMs: number;
}

export interface AgentUtteranceFinalizedEvent {
  type: 'output:agent_utterance_finalized';
  text: string;
  timestamp: number;
  wasInterrupted: boolean;
}

export interface AgentUtterancePartialEvent {
  type: 'output:agent_utterance_partial';
  text: string;
  timestamp: number;
}

export interface StateTransitionEvent {
  type: 'output:state_transition';
  from: TurnState;
  to: TurnState;
  reason: string;
  timestamp: number;
}

export interface AudioPlaybackCommandEvent {
  type: 'output:audio_command';
  command: 'play' | 'stop' | 'pause';
  data?: Uint8Array;
  timestamp: number;
}

export interface DiagnosticEvent {
  type: 'output:diagnostic';
  category: 'vad' | 'turn_taking' | 'audio' | 'error';
  message: string;
  data?: Record<string, unknown>;
  timestamp: number;
}

// Union of all output events
export type TurnControllerOutputEvent =
  | UserUtteranceFinalizedEvent
  | AgentUtteranceFinalizedEvent
  | AgentUtterancePartialEvent
  | StateTransitionEvent
  | AudioPlaybackCommandEvent
  | DiagnosticEvent;

// ============================================================================
// Controller Configuration
// ============================================================================

export interface TurnControllerConfig {
  // VAD settings
  vadSilenceThresholdMs: number;      // Default: 600ms - silence duration to end user turn
  vadSpeechMinDurationMs: number;     // Default: 100ms - minimum speech duration to count
  vadEnergyThreshold: number;         // Default: 0.01 - RMS energy threshold for speech
  
  // Barge-in settings
  bargeInEnabled: boolean;            // Default: true
  bargeInGraceMs: number;             // Default: 300ms - ignore speech right after agent starts
  
  // Agent response settings
  agentResponseTimeoutMs: number;     // Default: 5000ms - max wait for agent response
  
  // Debug settings
  enableDiagnostics: boolean;         // Default: false - emit diagnostic events
  logLevel: 'none' | 'error' | 'warn' | 'info' | 'debug';
}

export const DEFAULT_TURN_CONTROLLER_CONFIG: TurnControllerConfig = {
  vadSilenceThresholdMs: 600,
  vadSpeechMinDurationMs: 100,
  vadEnergyThreshold: 0.01,
  bargeInEnabled: true,
  bargeInGraceMs: 300,
  agentResponseTimeoutMs: 5000,
  enableDiagnostics: false, // PERF: Disabled by default - enable with ?diagnostics=true
  logLevel: 'warn', // PERF: Only log warnings/errors - use 'debug' for troubleshooting
};

// ============================================================================
// Controller State (internal snapshot for diagnostics)
// ============================================================================

export interface StateTransitionRecord {
  from: TurnState;
  to: TurnState;
  reason: string;
  timestamp: number;
}

export interface TurnControllerState {
  currentState: TurnState;
  isUserSpeaking: boolean;           // From VAD
  isAgentSpeaking: boolean;          // From audio playback state
  pendingUserText: string;           // Accumulated user transcript fragments
  pendingAgentText: string;          // Accumulated agent text
  lastStateChangeAt: number;
  lastUserSpeechAt: number;
  lastAgentAudioAt: number;
  bargeInCount: number;
  errorMessage?: string;
  // Enhanced diagnostics
  stateHistory: StateTransitionRecord[];  // Last N state transitions
  lastUserTranscript: string;             // Last user transcript fragment
  lastAgentTranscript: string;            // Last agent transcript fragment
  audioBlockedReason: string | null;      // Why audio is currently blocked
  audioBlockedSince: number | null;       // When audio blocking started
}

// ============================================================================
// Subscriber Types
// ============================================================================

export type TurnControllerSubscriber = (event: TurnControllerOutputEvent) => void;

// ============================================================================
// VAD Processor Types
// ============================================================================

export interface VADConfig {
  sampleRate: number;                 // Audio sample rate (16000 for input to Gemini)
  energyThreshold: number;            // RMS threshold for speech detection
  silenceThresholdMs: number;         // Duration of silence to end speech
  speechMinDurationMs: number;        // Minimum speech duration to register
  smoothingWindowMs: number;          // Energy smoothing window
}

// CRITICAL: Match input AudioContext sample rate (16kHz for Gemini)
export const DEFAULT_VAD_CONFIG: VADConfig = {
  sampleRate: 16000,  // FIXED: Match input AudioContext (was incorrectly 24000)
  energyThreshold: 0.008,  // Lowered for better sensitivity at 16kHz
  silenceThresholdMs: 600,
  speechMinDurationMs: 100,
  smoothingWindowMs: 80,  // Increased for more stable detection
};

export interface VADState {
  isSpeaking: boolean;
  currentEnergy: number;
  smoothedEnergy: number;
  speechStartedAt: number | null;
  silenceStartedAt: number | null;
}
