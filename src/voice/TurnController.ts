/**
 * Turn Controller - Finite State Machine for Voice Turn-Taking
 * 
 * This is the central brain for managing conversational turns between user and agent.
 * It receives events from VAD, Gemini, and user actions, and emits events for subscribers.
 * 
 * Key Invariants:
 * 1. VAD determines user speaking state (not transcripts)
 * 2. Explicit end-of-utterance with timer-backing
 * 3. Robust barge-in with immediate audio stop
 * 4. Type-safe exhaustive case handling
 * 5. Observers (transcript, context, insights) never influence turn-taking
 */

import {
  TurnState,
  TurnControllerInputEvent,
  TurnControllerOutputEvent,
  TurnControllerConfig,
  TurnControllerState,
  TurnControllerSubscriber,
  StateTransitionRecord,
  DEFAULT_TURN_CONTROLLER_CONFIG,
} from './types';

const MAX_STATE_HISTORY = 10;

export class TurnController {
  private config: TurnControllerConfig;
  private state: TurnControllerState;
  private subscribers: Set<TurnControllerSubscriber> = new Set();
  private agentResponseTimeoutId: number | null = null;
  private bargeInGraceTimeoutId: number | null = null;
  private isInBargeInGrace: boolean = false;
  private stuckSpeakingTimeoutId: number | null = null;
  
  // GREETING PROTECTION: Suppress barge-in during first 3 seconds of call
  // This prevents false VAD triggers from echo/calibration issues
  private greetingProtectionActive: boolean = false;
  private greetingProtectionTimeoutId: number | null = null;
  private static readonly GREETING_PROTECTION_MS = 3000;

  constructor(config: Partial<TurnControllerConfig> = {}) {
    this.config = { ...DEFAULT_TURN_CONTROLLER_CONFIG, ...config };
    this.state = this.createInitialState();
    
    // PERF: Only log initialization in debug mode
    if (this.config.logLevel === 'debug') {
      console.log('[TurnController] 🎛️ Initialized with config:', {
        vadSilenceThresholdMs: this.config.vadSilenceThresholdMs,
        bargeInEnabled: this.config.bargeInEnabled,
        bargeInGraceMs: this.config.bargeInGraceMs,
        agentResponseTimeoutMs: this.config.agentResponseTimeoutMs,
        logLevel: this.config.logLevel,
      });
    }
  }

  private createInitialState(): TurnControllerState {
    return {
      currentState: 'idle',
      isUserSpeaking: false,
      isAgentSpeaking: false,
      pendingUserText: '',
      pendingAgentText: '',
      lastStateChangeAt: Date.now(),
      lastUserSpeechAt: 0,
      lastAgentAudioAt: 0,
      bargeInCount: 0,
      stateHistory: [],
      lastUserTranscript: '',
      lastAgentTranscript: '',
      audioBlockedReason: null,
      audioBlockedSince: null,
    };
  }

  // ============================================================================
  // Public API
  // ============================================================================

  /**
   * Subscribe to output events
   */
  subscribe(callback: TurnControllerSubscriber): () => void {
    this.subscribers.add(callback);
    return () => this.subscribers.delete(callback);
  }

  /**
   * Process an input event through the FSM
   */
  processEvent(event: TurnControllerInputEvent): void {
    this.log('debug', `Processing event: ${event.type}`, { state: this.state.currentState });
    
    // Dispatch based on event type with exhaustive handling
    switch (event.type) {
      case 'vad:speech_start':
        this.handleVADSpeechStart(event);
        break;
      case 'vad:speech_end':
        this.handleVADSpeechEnd(event);
        break;
      case 'gemini:transcript_partial':
        this.handleGeminiTranscriptPartial(event);
        break;
      case 'gemini:transcript_final':
        this.handleGeminiTranscriptFinal(event);
        break;
      case 'gemini:audio_chunk':
        this.handleGeminiAudioChunk(event);
        break;
      case 'gemini:text':
        this.handleGeminiText(event);
        break;
      case 'gemini:turn_complete':
        this.handleGeminiTurnComplete(event);
        break;
      case 'gemini:tool_call':
        this.handleGeminiToolCall(event);
        break;
      case 'gemini:setup_complete':
        this.handleGeminiSetupComplete(event);
        break;
      case 'session:connected':
        this.handleSessionConnected(event);
        break;
      case 'session:disconnected':
        this.handleSessionDisconnected(event);
        break;
      case 'session:error':
        this.handleSessionError(event);
        break;
      case 'user:connect':
        this.handleUserConnect(event);
        break;
      case 'user:disconnect':
        this.handleUserDisconnect(event);
        break;
      case 'user:send_text':
        this.handleUserSendText(event);
        break;
      default:
        // TypeScript will error here if we miss a case
        const _exhaustive: never = event;
        this.log('error', `Unhandled event type: ${(_exhaustive as any).type}`);
    }
  }

  /**
   * Get current state for diagnostics
   */
  getState(): TurnControllerState {
    return { ...this.state };
  }

  /**
   * Reset controller to initial state
   */
  reset(): void {
    this.log('info', 'Resetting controller');
    this.clearAllTimers();
    this.endGreetingProtection(); // Clear greeting protection on reset
    const oldState = this.state.currentState;
    this.state = this.createInitialState();
    if (oldState !== 'idle') {
      this.emitStateTransition(oldState, 'idle', 'reset');
    }
  }

  /**
   * Emergency reset - clears everything and logs diagnostic
   */
  emergencyReset(reason: string): void {
    console.warn('[TurnController] ⚠️ EMERGENCY RESET:', reason);
    this.clearAllTimers();
    const snapshot = {
      previousState: this.state.currentState,
      isUserSpeaking: this.state.isUserSpeaking,
      isAgentSpeaking: this.state.isAgentSpeaking,
      pendingUserText: this.state.pendingUserText,
      pendingAgentText: this.state.pendingAgentText,
      audioBlockedReason: this.state.audioBlockedReason,
    };
    
    this.emitDiagnostic('turn_taking', `EMERGENCY RESET: ${reason}`, snapshot);
    this.state = this.createInitialState();
    this.emitStateTransition(snapshot.previousState as TurnState, 'idle', `emergency_reset_${reason}`);
  }

  /**
   * Update configuration
   */
  updateConfig(config: Partial<TurnControllerConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Set audio blocked status for diagnostics
   */
  setAudioBlocked(reason: string | null): void {
    if (reason && !this.state.audioBlockedReason) {
      this.state.audioBlockedSince = Date.now();
    } else if (!reason) {
      this.state.audioBlockedSince = null;
    }
    this.state.audioBlockedReason = reason;
  }

  /**
   * Force clear user speaking state (safety rail)
   */
  forceEndUserSpeaking(reason: string): void {
    if (this.state.isUserSpeaking || this.state.currentState === 'user_speaking') {
      console.warn('[TurnController] ⚠️ FORCE END USER SPEAKING:', reason);
      this.state.isUserSpeaking = false;
      this.finalizeUserUtterance(Date.now());
      if (this.state.currentState === 'user_speaking') {
        this.transitionTo('listening', `force_end_${reason}`, Date.now());
      }
    }
  }

  // ============================================================================
  // Event Handlers - VAD Events
  // ============================================================================

  private handleVADSpeechStart(event: { type: 'vad:speech_start'; timestamp: number; confidence?: number }): void {
    this.state.isUserSpeaking = true;
    this.state.lastUserSpeechAt = event.timestamp;
    // BUG FIX #6: Track VAD activity timestamp for smarter stuck timeout
    this.lastVADActivityAt = event.timestamp;
    this.clearStuckSpeakingTimeout();
    this.startStuckSpeakingTimeout();

    // Check for barge-in
    if (this.state.currentState === 'agent_speaking') {
      // GREETING PROTECTION: During first 3s, ignore VAD for barge-in (echo/calibration noise)
      if (this.greetingProtectionActive) {
        this.log('debug', 'Barge-in ignored (greeting protection - first 3s of call)');
        return;
      }
      if (this.config.bargeInEnabled && !this.isInBargeInGrace) {
        this.handleBargeIn(event.timestamp);
      } else {
        this.log('debug', 'Barge-in ignored (grace period or disabled)');
      }
      return;
    }

    // Normal speech start
    if (this.state.currentState === 'listening') {
      this.transitionTo('user_speaking', 'vad_speech_start', event.timestamp);
    }
  }

  private handleVADSpeechEnd(event: { type: 'vad:speech_end'; timestamp: number; silenceDurationMs: number }): void {
    this.state.isUserSpeaking = false;
    this.clearStuckSpeakingTimeout();

    if (this.state.currentState === 'user_speaking') {
      // Finalize user utterance
      this.finalizeUserUtterance(event.timestamp);
      this.transitionTo('thinking', 'vad_speech_end', event.timestamp);
      this.startAgentResponseTimeout();
    }
  }

  // ============================================================================
  // Event Handlers - Gemini Events
  // ============================================================================

  private handleGeminiTranscriptPartial(event: { type: 'gemini:transcript_partial'; text: string; timestamp: number }): void {
    // Accumulate partial transcript (content only, not turn-taking signal)
    if (event.text) {
      this.state.pendingUserText += event.text;
      this.state.lastUserTranscript = event.text;
    }
  }

  private handleGeminiTranscriptFinal(event: { type: 'gemini:transcript_final'; text: string; timestamp: number }): void {
    // Replace pending with final text
    if (event.text) {
      this.state.pendingUserText = event.text;
      this.state.lastUserTranscript = event.text;
    }
  }

  private handleGeminiAudioChunk(event: { type: 'gemini:audio_chunk'; data: Uint8Array; timestamp: number }): void {
    this.state.lastAgentAudioAt = event.timestamp;
    this.state.isAgentSpeaking = true;
    this.clearAgentResponseTimeout();
    this.setAudioBlocked(null); // Clear any audio block when we're processing audio

    // Transition to agent_speaking on first audio chunk from valid states
    // This handles both:
    // 1. Normal flow: user_speaking -> thinking -> agent_speaking
    // 2. Greeting flow: idle/listening -> agent_speaking (assistant_speaks_first)
    if (this.state.currentState === 'thinking' || this.state.currentState === 'listening') {
      this.transitionTo('agent_speaking', 'agent_audio_started', event.timestamp);
      this.startBargeInGrace();
    }

    // Forward audio to playback manager
    this.emit({
      type: 'output:audio_command',
      command: 'play',
      data: event.data,
      timestamp: event.timestamp,
    });
  }

  private handleGeminiText(event: { type: 'gemini:text'; text: string; isPartial: boolean; timestamp: number }): void {
    if (event.isPartial) {
      this.state.pendingAgentText += event.text;
      this.state.lastAgentTranscript = this.state.pendingAgentText;
      this.emit({
        type: 'output:agent_utterance_partial',
        text: this.state.pendingAgentText,
        timestamp: event.timestamp,
      });
    } else {
      this.state.pendingAgentText = event.text;
      this.state.lastAgentTranscript = event.text;
    }
  }

  private handleGeminiTurnComplete(event: { type: 'gemini:turn_complete'; timestamp: number }): void {
    if (this.state.currentState === 'agent_speaking' || this.state.currentState === 'barge_in') {
      this.finalizeAgentUtterance(event.timestamp, this.state.currentState === 'barge_in');
      this.transitionTo('listening', 'agent_turn_complete', event.timestamp);
    }
    
    this.state.isAgentSpeaking = false;
    this.clearAgentResponseTimeout();
  }

  private handleGeminiToolCall(event: { type: 'gemini:tool_call'; name: string; args: Record<string, unknown>; timestamp: number }): void {
    // Tool calls don't change FSM state, just log diagnostics
    this.emitDiagnostic('turn_taking', `Tool call: ${event.name}`, { args: event.args });
  }

  private handleGeminiSetupComplete(event: { type: 'gemini:setup_complete'; timestamp: number }): void {
    if (this.state.currentState === 'idle') {
      this.transitionTo('listening', 'setup_complete', event.timestamp);
    }
    
    // START GREETING PROTECTION: Suppress barge-in for first 3 seconds
    // This prevents echo from TTS and VAD calibration noise from triggering false interrupts
    this.startGreetingProtection();
  }
  
  /**
   * Start greeting protection period - suppress barge-in for first 3s of call
   * This is critical to prevent VAD echo/calibration issues during greeting
   */
  private startGreetingProtection(): void {
    this.greetingProtectionActive = true;
    this.log('info', `Greeting protection started (${TurnController.GREETING_PROTECTION_MS}ms)`);
    
    this.greetingProtectionTimeoutId = window.setTimeout(() => {
      this.greetingProtectionActive = false;
      this.greetingProtectionTimeoutId = null;
      this.log('info', 'Greeting protection ended - barge-in now enabled');
    }, TurnController.GREETING_PROTECTION_MS);
  }
  
  /**
   * Manually end greeting protection (e.g., on disconnect)
   */
  public endGreetingProtection(): void {
    if (this.greetingProtectionTimeoutId) {
      window.clearTimeout(this.greetingProtectionTimeoutId);
      this.greetingProtectionTimeoutId = null;
    }
    this.greetingProtectionActive = false;
  }

  // ============================================================================
  // Event Handlers - Session Events
  // ============================================================================

  private handleSessionConnected(event: { type: 'session:connected'; timestamp: number }): void {
    // Wait for setup_complete before transitioning to listening
    this.emitDiagnostic('turn_taking', 'Session connected, waiting for setup');
  }

  private handleSessionDisconnected(event: { type: 'session:disconnected'; code?: number; reason?: string; timestamp: number }): void {
    this.clearAllTimers();
    this.endGreetingProtection(); // Clear greeting protection on disconnect
    this.transitionTo('idle', `disconnected_${event.code || 'unknown'}`, event.timestamp);
    this.state.isUserSpeaking = false;
    this.state.isAgentSpeaking = false;
  }

  private handleSessionError(event: { type: 'session:error'; error: Error; timestamp: number }): void {
    this.clearAllTimers();
    this.state.errorMessage = event.error.message;
    this.transitionTo('error', 'session_error', event.timestamp);
    
    // Stop any playing audio
    this.emit({
      type: 'output:audio_command',
      command: 'stop',
      timestamp: event.timestamp,
    });
  }

  // ============================================================================
  // Event Handlers - User Actions
  // ============================================================================

  private handleUserConnect(_event: { type: 'user:connect'; timestamp: number }): void {
    // Connection is handled by session events
  }

  private handleUserDisconnect(event: { type: 'user:disconnect'; timestamp: number }): void {
    this.clearAllTimers();
    this.transitionTo('idle', 'user_disconnect', event.timestamp);
    
    // Stop any playing audio
    this.emit({
      type: 'output:audio_command',
      command: 'stop',
      timestamp: event.timestamp,
    });
  }

  private handleUserSendText(event: { type: 'user:send_text'; text: string; timestamp: number }): void {
    if (this.state.currentState === 'listening' || this.state.currentState === 'user_speaking') {
      // Treat text input as a complete user turn
      this.state.pendingUserText = event.text;
      this.finalizeUserUtterance(event.timestamp);
      this.transitionTo('thinking', 'user_text_sent', event.timestamp);
      this.startAgentResponseTimeout();
    }
  }

  // ============================================================================
  // Barge-in Handling
  // ============================================================================

  private handleBargeIn(timestamp: number): void {
    this.log('info', 'BARGE-IN: User interrupted agent');
    this.state.bargeInCount++;
    
    // Immediately stop audio
    this.emit({
      type: 'output:audio_command',
      command: 'stop',
      timestamp,
    });

    // Finalize partial agent response as interrupted
    this.finalizeAgentUtterance(timestamp, true);
    
    // Transition to barge_in state briefly, then to user_speaking
    this.transitionTo('barge_in', 'user_barge_in', timestamp);
    
    // Immediately transition to user_speaking since VAD detected speech
    setTimeout(() => {
      if (this.state.currentState === 'barge_in') {
        this.transitionTo('user_speaking', 'barge_in_complete', Date.now());
      }
    }, 50);
  }

  private startBargeInGrace(): void {
    this.isInBargeInGrace = true;
    this.bargeInGraceTimeoutId = window.setTimeout(() => {
      this.isInBargeInGrace = false;
      this.bargeInGraceTimeoutId = null;
    }, this.config.bargeInGraceMs);
  }

  // ============================================================================
  // Stuck Speaking Safety Rail
  // ============================================================================

  // BUG FIX #7: Increased from 12s to 30s to allow for detailed user responses
  // The 12s timeout was triggering for users giving detailed answers about their challenges
  // v3.8: Users often give 16-20 second answers about business problems - don't cut them off
  private static readonly STUCK_SPEAKING_TIMEOUT_MS = 30000;
  
  // Track last VAD activity for smarter timeout decisions
  private lastVADActivityAt: number = 0;

  private startStuckSpeakingTimeout(): void {
    this.clearStuckSpeakingTimeout();
    this.stuckSpeakingTimeoutId = window.setTimeout(() => {
      // IMPROVED CHECK: Only force reset if we're still in user_speaking state AND
      // we haven't received any new speech activity recently
      if (this.state.isUserSpeaking && this.state.currentState === 'user_speaking') {
        const msSinceLastSpeech = Date.now() - this.state.lastUserSpeechAt;
        const msSinceLastVAD = Date.now() - this.lastVADActivityAt;
        
        // BUG FIX #6: If VAD activity was recent (within last 3s), this is a valid long utterance - don't reset
        // Also check lastUserSpeechAt for belt-and-suspenders
        if (msSinceLastSpeech < 3000 || msSinceLastVAD < 3000) {
          console.log('[TurnController] 🟡 Stuck timeout skipped - recent VAD/speech activity');
          // Restart the timeout to check again
          this.startStuckSpeakingTimeout();
          return;
        }
        
        console.warn(`[TurnController] ⚠️ AUTO-RESET: User speaking stuck for >${TurnController.STUCK_SPEAKING_TIMEOUT_MS}ms (last activity: ${msSinceLastSpeech}ms ago, last VAD: ${msSinceLastVAD}ms ago)`);
        this.emitDiagnostic('turn_taking', `AUTO-RESET: User speaking stuck at TRUE for >${TurnController.STUCK_SPEAKING_TIMEOUT_MS / 1000}s, forcing reset`, {
          pendingUserText: this.state.pendingUserText,
          isUserSpeaking: this.state.isUserSpeaking,
          isAgentSpeaking: this.state.isAgentSpeaking,
          currentState: this.state.currentState,
          msSinceLastSpeech,
          msSinceLastVAD,
        });
        this.forceEndUserSpeaking(`stuck_timeout_${TurnController.STUCK_SPEAKING_TIMEOUT_MS / 1000}s`);
      }
    }, TurnController.STUCK_SPEAKING_TIMEOUT_MS);
  }

  private clearStuckSpeakingTimeout(): void {
    if (this.stuckSpeakingTimeoutId) {
      window.clearTimeout(this.stuckSpeakingTimeoutId);
      this.stuckSpeakingTimeoutId = null;
    }
  }

  // ============================================================================
  // Utterance Finalization
  // ============================================================================

  private finalizeUserUtterance(timestamp: number): void {
    const text = this.state.pendingUserText.trim();
    if (text) {
      const duration = this.state.lastUserSpeechAt 
        ? timestamp - this.state.lastUserSpeechAt 
        : 0;
      
      this.emit({
        type: 'output:user_utterance_finalized',
        text,
        timestamp,
        durationMs: duration,
      });
    }
    this.state.pendingUserText = '';
  }

  private finalizeAgentUtterance(timestamp: number, wasInterrupted: boolean): void {
    const text = this.state.pendingAgentText.trim();
    if (text) {
      this.emit({
        type: 'output:agent_utterance_finalized',
        text,
        timestamp,
        wasInterrupted,
      });
    }
    this.state.pendingAgentText = '';
  }

  // ============================================================================
  // Timeouts
  // ============================================================================

  private startAgentResponseTimeout(): void {
    this.clearAgentResponseTimeout();
    this.agentResponseTimeoutId = window.setTimeout(() => {
      if (this.state.currentState === 'thinking') {
        this.log('warn', 'Agent response timeout - returning to listening');
        this.emitDiagnostic('turn_taking', 'Agent response timeout', {
          timeoutMs: this.config.agentResponseTimeoutMs,
        });
        this.transitionTo('listening', 'response_timeout', Date.now());
      }
    }, this.config.agentResponseTimeoutMs);
  }

  private clearAgentResponseTimeout(): void {
    if (this.agentResponseTimeoutId) {
      window.clearTimeout(this.agentResponseTimeoutId);
      this.agentResponseTimeoutId = null;
    }
  }

  private clearAllTimers(): void {
    this.clearAgentResponseTimeout();
    this.clearStuckSpeakingTimeout();
    if (this.bargeInGraceTimeoutId) {
      window.clearTimeout(this.bargeInGraceTimeoutId);
      this.bargeInGraceTimeoutId = null;
    }
    this.isInBargeInGrace = false;
  }

  // ============================================================================
  // State Transitions
  // ============================================================================

  private transitionTo(newState: TurnState, reason: string, timestamp: number): void {
    const oldState = this.state.currentState;
    if (oldState === newState) return;

    this.log('info', `State: ${oldState} -> ${newState} (${reason})`);
    
    // Record in state history
    const record: StateTransitionRecord = { from: oldState, to: newState, reason, timestamp };
    this.state.stateHistory = [record, ...this.state.stateHistory].slice(0, MAX_STATE_HISTORY);
    
    this.state.currentState = newState;
    this.state.lastStateChangeAt = timestamp;
    this.emitStateTransition(oldState, newState, reason);
  }

  // ============================================================================
  // Event Emission
  // ============================================================================

  private emit(event: TurnControllerOutputEvent): void {
    for (const subscriber of this.subscribers) {
      try {
        subscriber(event);
      } catch (error) {
        this.log('error', 'Subscriber error', { error });
      }
    }
  }

  private emitStateTransition(from: TurnState, to: TurnState, reason: string): void {
    this.emit({
      type: 'output:state_transition',
      from,
      to,
      reason,
      timestamp: Date.now(),
    });
  }

  private emitDiagnostic(category: 'vad' | 'turn_taking' | 'audio' | 'error', message: string, data?: Record<string, unknown>): void {
    if (this.config.enableDiagnostics) {
      this.emit({
        type: 'output:diagnostic',
        category,
        message,
        data,
        timestamp: Date.now(),
      });
    }
  }

  // ============================================================================
  // Logging
  // ============================================================================

  private log(level: 'error' | 'warn' | 'info' | 'debug', message: string, data?: Record<string, unknown>): void {
    const levels = { none: 0, error: 1, warn: 2, info: 3, debug: 4 };
    if (levels[level] <= levels[this.config.logLevel]) {
      const prefix = '[TurnController]';
      const logFn = level === 'error' ? console.error : level === 'warn' ? console.warn : console.log;
      logFn(`${prefix} ${message}`, data || '');
    }
  }
}
