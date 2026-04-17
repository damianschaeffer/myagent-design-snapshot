/**
 * useTurnController Hook
 * 
 * React hook that wraps the TurnController FSM with proper lifecycle management.
 * Integrates VAD, audio playback, and exposes state for UI components.
 * 
 * Feature-flagged: Use VITE_USE_NEW_TURN_CONTROLLER=true to enable
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { TurnController } from '../voice/TurnController';
import { VADProcessor } from '../voice/VADProcessor';
import { AudioPlaybackManager } from '../voice/AudioPlaybackManager';
import {
  TurnControllerState,
  VADState,
  TurnControllerOutputEvent,
  TurnControllerConfig,
  DEFAULT_TURN_CONTROLLER_CONFIG,
  DEFAULT_VAD_CONFIG,
} from '../voice/types';

export interface UseTurnControllerProps {
  enabled?: boolean;
  config?: Partial<TurnControllerConfig>;
  onUserUtterance?: (text: string, durationMs: number) => void;
  onAgentUtterance?: (text: string, wasInterrupted: boolean) => void;
  onStateChange?: (state: TurnControllerState) => void;
}

export interface UseTurnControllerReturn {
  // State
  turnState: TurnControllerState;
  vadState: VADState;
  isReady: boolean;
  
  // Actions
  initialize: () => Promise<void>;
  processGeminiEvent: (eventType: string, data: any) => void;
  processVADAudio: (samples: Float32Array) => void;
  sendText: (text: string) => void;
  disconnect: () => void;
  reset: () => void;
  
  // Audio
  playAudio: (data: Uint8Array) => Promise<void>;
  stopAudio: () => void;
  
  // Decisions (for legacy integration)
  shouldSendUserAudio: () => boolean;
  shouldPlayAgentAudio: () => boolean;
  
  // Diagnostics
  suppressEchoForTTS: () => void;
}

export const useTurnController = ({
  enabled = true,
  config = {},
  onUserUtterance,
  onAgentUtterance,
  onStateChange,
}: UseTurnControllerProps = {}): UseTurnControllerReturn => {
  const [turnState, setTurnState] = useState<TurnControllerState>(() => ({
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
  }));

  const [vadState, setVadState] = useState<VADState>(() => ({
    isSpeaking: false,
    currentEnergy: 0,
    smoothedEnergy: 0,
    speechStartedAt: null,
    silenceStartedAt: null,
  }));

  const [isReady, setIsReady] = useState(false);

  const controllerRef = useRef<TurnController | null>(null);
  const vadRef = useRef<VADProcessor | null>(null);
  const audioManagerRef = useRef<AudioPlaybackManager | null>(null);

  // Callback refs to avoid stale closures
  const onUserUtteranceRef = useRef(onUserUtterance);
  const onAgentUtteranceRef = useRef(onAgentUtterance);
  const onStateChangeRef = useRef(onStateChange);

  useEffect(() => {
    onUserUtteranceRef.current = onUserUtterance;
    onAgentUtteranceRef.current = onAgentUtterance;
    onStateChangeRef.current = onStateChange;
  }, [onUserUtterance, onAgentUtterance, onStateChange]);

  // Initialize controller and subscribe to events
  useEffect(() => {
    if (!enabled) return;

    const mergedConfig: TurnControllerConfig = {
      ...DEFAULT_TURN_CONTROLLER_CONFIG,
      ...config,
    };

    // Create controller
    const controller = new TurnController(mergedConfig);
    controllerRef.current = controller;

    // Create VAD
    const vad = new VADProcessor(DEFAULT_VAD_CONFIG);
    vadRef.current = vad;

    // Wire VAD events to controller
    vad.setCallback((event, data) => {
      if (event === 'speech_start') {
        controller.processEvent({
          type: 'vad:speech_start',
          timestamp: data.timestamp,
          confidence: 1,
        });
      } else if (event === 'speech_end') {
        controller.processEvent({
          type: 'vad:speech_end',
          timestamp: data.timestamp,
          silenceDurationMs: data.silenceDurationMs || 0,
        });
      }
      setVadState(vad.getState());
    });

    // Subscribe to controller output events
    const unsubscribe = controller.subscribe((event: TurnControllerOutputEvent) => {
      switch (event.type) {
        case 'output:state_transition':
          const newState = controller.getState();
          setTurnState(newState);
          onStateChangeRef.current?.(newState);
          break;

        case 'output:user_utterance_finalized':
          onUserUtteranceRef.current?.(event.text, event.durationMs);
          break;

        case 'output:agent_utterance_finalized':
          onAgentUtteranceRef.current?.(event.text, event.wasInterrupted);
          break;

        case 'output:audio_command':
          if (event.command === 'play' && event.data) {
            audioManagerRef.current?.play(event.data);
          } else if (event.command === 'stop') {
            audioManagerRef.current?.stop();
          }
          break;

        case 'output:diagnostic':
          console.log(`[Diagnostic][${event.category}]`, event.message, event.data);
          break;
      }
    });

    // Initialize audio manager
    const audioManager = new AudioPlaybackManager({
      sampleRate: 24000,
      onComplete: () => {
        // Audio playback complete - controller will handle via turn_complete
      },
    });
    audioManagerRef.current = audioManager;

    return () => {
      unsubscribe();
      controller.reset();
      vad.reset();
      audioManager.destroy();
      controllerRef.current = null;
      vadRef.current = null;
      audioManagerRef.current = null;
    };
  }, [enabled, config]);

  // Initialize audio (requires user gesture)
  const initialize = useCallback(async () => {
    if (audioManagerRef.current) {
      await audioManagerRef.current.initialize();
      setIsReady(true);
    }
  }, []);

  // Process Gemini events
  const processGeminiEvent = useCallback((eventType: string, data: any) => {
    if (!controllerRef.current) return;

    const timestamp = Date.now();

    switch (eventType) {
      case 'setupComplete':
        controllerRef.current.processEvent({
          type: 'gemini:setup_complete',
          timestamp,
        });
        break;

      case 'inputTranscription':
        // Partial user transcript from Gemini
        controllerRef.current.processEvent({
          type: 'gemini:transcript_partial',
          text: data.text || '',
          timestamp,
        });
        break;

      case 'audioData':
        controllerRef.current.processEvent({
          type: 'gemini:audio_chunk',
          data: data,
          timestamp,
        });
        break;

      case 'text':
        controllerRef.current.processEvent({
          type: 'gemini:text',
          text: data.text || '',
          isPartial: data.isPartial ?? true,
          timestamp,
        });
        break;

      case 'turnComplete':
        controllerRef.current.processEvent({
          type: 'gemini:turn_complete',
          timestamp,
        });
        break;

      case 'toolCall':
        controllerRef.current.processEvent({
          type: 'gemini:tool_call',
          name: data.name,
          args: data.args || {},
          timestamp,
        });
        break;

      case 'connected':
        controllerRef.current.processEvent({
          type: 'session:connected',
          timestamp,
        });
        break;

      case 'disconnected':
        controllerRef.current.processEvent({
          type: 'session:disconnected',
          code: data.code,
          reason: data.reason,
          timestamp,
        });
        break;

      case 'error':
        controllerRef.current.processEvent({
          type: 'session:error',
          error: data.error || new Error('Unknown error'),
          timestamp,
        });
        break;
    }

    // Update state after processing
    setTurnState(controllerRef.current.getState());
  }, []);

  // Process VAD audio samples
  const processVADAudio = useCallback((samples: Float32Array) => {
    vadRef.current?.processAudio(samples);
  }, []);

  // Send text message
  const sendText = useCallback((text: string) => {
    controllerRef.current?.processEvent({
      type: 'user:send_text',
      text,
      timestamp: Date.now(),
    });
  }, []);

  // Disconnect
  const disconnect = useCallback(() => {
    controllerRef.current?.processEvent({
      type: 'user:disconnect',
      timestamp: Date.now(),
    });
    vadRef.current?.forceEndSpeech();
    audioManagerRef.current?.stop();
  }, []);

  // Reset
  const reset = useCallback(() => {
    controllerRef.current?.reset();
    vadRef.current?.reset();
    audioManagerRef.current?.stop();
    setTurnState(controllerRef.current?.getState() || {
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
    });
  }, []);

  // Audio control
  const playAudio = useCallback(async (data: Uint8Array) => {
    await audioManagerRef.current?.play(data);
  }, []);

  const stopAudio = useCallback(() => {
    audioManagerRef.current?.stop();
  }, []);

  // Decision helpers for legacy integration
  const shouldSendUserAudio = useCallback(() => {
    const state = turnState.currentState;
    // Send audio when listening or user is speaking
    return state === 'listening' || state === 'user_speaking';
  }, [turnState.currentState]);

  const shouldPlayAgentAudio = useCallback(() => {
    const state = turnState.currentState;
    // Play audio when thinking (initial response) or agent is speaking
    return (state === 'thinking' || state === 'agent_speaking') && !turnState.isUserSpeaking;
  }, [turnState.currentState, turnState.isUserSpeaking]);

  // Echo suppression for VAD
  const suppressEchoForTTS = useCallback(() => {
    vadRef.current?.suppressForEcho();
  }, []);

  return {
    turnState,
    vadState,
    isReady,
    initialize,
    processGeminiEvent,
    processVADAudio,
    sendText,
    disconnect,
    reset,
    playAudio,
    stopAudio,
    shouldSendUserAudio,
    shouldPlayAgentAudio,
    suppressEchoForTTS,
  };
};

export default useTurnController;
