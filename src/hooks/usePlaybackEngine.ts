// src/hooks/usePlaybackEngine.ts
import { useState, useCallback, useRef, useEffect } from 'react';

export interface TurnAnalysis {
  turn: number;
  speaker: 'agent' | 'caller';
  latency_assessment: 'good' | 'acceptable' | 'slow';
  latency_seconds: number;
  analysis: string;
  tags: string[];
  captures_at_turn: string[];
}

export interface Recommendation {
  change_type: string;
  title: string;
  description: string;
  field_key?: string;
  suggested_value?: any;
}

export interface TranscriptEntry {
  id: string;
  speaker: 'caller' | 'agent';
  text: string;
  timestamp_ms: number;
}

export type PlaybackMode = 'instant' | 'replaying';
export type PlaybackSpeed = 1 | 2 | 4;

interface UsePlaybackEngineProps {
  transcriptEntries: TranscriptEntry[];
  perTurnAnalysis: TurnAnalysis[] | null;
  recommendations: Recommendation[] | null;
}

interface PlaybackState {
  mode: PlaybackMode;
  currentTurn: number; // 0 = all visible, 1-N = specific turn highlighted
  totalTurns: number;
  playbackSpeed: PlaybackSpeed;
  isPlaying: boolean;
}

export function usePlaybackEngine({ transcriptEntries, perTurnAnalysis, recommendations }: UsePlaybackEngineProps) {
  const [state, setState] = useState<PlaybackState>({
    mode: 'instant',
    currentTurn: 0,
    totalTurns: transcriptEntries.length,
    playbackSpeed: 1,
    isPlaying: false,
  });

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const MAX_DELAY_MS = 5000;

  // Update totalTurns when entries change
  useEffect(() => {
    setState(prev => ({ ...prev, totalTurns: transcriptEntries.length }));
  }, [transcriptEntries.length]);

  // Derived: visible messages based on mode and currentTurn
  const visibleMessages = state.mode === 'replaying'
    ? transcriptEntries.slice(0, state.currentTurn)
    : transcriptEntries; // instant mode shows all

  // Derived: diagnostics up to current turn
  const diagnosticsAtTurn = state.currentTurn === 0
    ? (perTurnAnalysis || [])
    : (perTurnAnalysis || []).filter(d => d.turn <= state.currentTurn);

  // Derived: field captures up to current turn
  const capturedFieldsAtTurn: Record<string, { value: string; turn: number }> = {};
  (perTurnAnalysis || []).forEach(ta => {
    if (state.currentTurn === 0 || ta.turn <= state.currentTurn) {
      ta.captures_at_turn.forEach(fieldKey => {
        if (!capturedFieldsAtTurn[fieldKey]) {
          capturedFieldsAtTurn[fieldKey] = { value: fieldKey, turn: ta.turn };
        }
      });
    }
  });

  // Replay timer logic
  useEffect(() => {
    if (state.mode !== 'replaying' || !state.isPlaying) return;
    if (state.currentTurn >= state.totalTurns) {
      // Replay finished — switch back to instant
      setState(prev => ({ ...prev, mode: 'instant', currentTurn: 0, isPlaying: false }));
      return;
    }

    const currentIdx = state.currentTurn;
    const nextIdx = currentIdx + 1;
    let delay = 500; // default for first message

    if (currentIdx > 0 && nextIdx < transcriptEntries.length) {
      const rawDelay = transcriptEntries[nextIdx].timestamp_ms - transcriptEntries[currentIdx].timestamp_ms;
      delay = Math.min(Math.max(rawDelay, 200), MAX_DELAY_MS) / state.playbackSpeed;
    }

    timerRef.current = setTimeout(() => {
      setState(prev => ({ ...prev, currentTurn: prev.currentTurn + 1 }));
    }, delay);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [state.mode, state.isPlaying, state.currentTurn, state.playbackSpeed, state.totalTurns, transcriptEntries]);

  // Actions
  const play = useCallback(() => setState(prev => ({ ...prev, isPlaying: true })), []);
  const pause = useCallback(() => setState(prev => ({ ...prev, isPlaying: false })), []);

  const stepForward = useCallback(() => {
    setState(prev => ({
      ...prev,
      currentTurn: Math.min(prev.currentTurn + 1, prev.totalTurns),
    }));
  }, []);

  const stepBack = useCallback(() => {
    setState(prev => ({
      ...prev,
      currentTurn: Math.max(prev.currentTurn - 1, 0),
    }));
  }, []);

  const jumpToTurn = useCallback((turn: number) => {
    setState(prev => ({
      ...prev,
      currentTurn: prev.currentTurn === turn ? 0 : turn, // toggle deselect
    }));
  }, []);

  const setSpeed = useCallback((speed: PlaybackSpeed) => {
    setState(prev => ({ ...prev, playbackSpeed: speed }));
  }, []);

  const startReplay = useCallback(() => {
    setState(prev => ({ ...prev, mode: 'replaying', currentTurn: 0, isPlaying: true }));
  }, []);

  const exitReplay = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setState(prev => ({ ...prev, mode: 'instant', currentTurn: 0, isPlaying: false }));
  }, []);

  return {
    ...state,
    visibleMessages,
    diagnosticsAtTurn,
    capturedFieldsAtTurn,
    play,
    pause,
    stepForward,
    stepBack,
    jumpToTurn,
    setSpeed,
    startReplay,
    exitReplay,
  };
}
