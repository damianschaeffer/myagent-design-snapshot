/**
 * Turn Diagnostics Overlay
 * 
 * Real-time display of FSM state, VAD status, audio blocking reasons,
 * state transition history, and emergency reset functionality.
 * Visible in production for testing (controlled by URL param or localStorage).
 */

import React, { useState, useEffect } from 'react';
import { TurnState, TurnControllerState, VADState, StateTransitionRecord } from '@/voice/types';
import { Button } from '@/components/ui/button';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface TurnDiagnosticsOverlayProps {
  turnState: TurnControllerState;
  vadState: VADState;
  isVisible?: boolean;
  isConnected?: boolean;
  onEmergencyReset?: () => void;
  // VAPI-style latency controls
  vadSilenceThresholdMs?: number;
  autoLatencyMode?: boolean;
}

const stateColors: Record<TurnState, string> = {
  idle: 'bg-gray-500',
  listening: 'bg-green-500',
  user_speaking: 'bg-blue-500',
  thinking: 'bg-yellow-500',
  agent_speaking: 'bg-purple-500',
  barge_in: 'bg-red-500',
  error: 'bg-red-700',
};

const stateLabels: Record<TurnState, string> = {
  idle: 'IDLE',
  listening: 'LISTENING',
  user_speaking: 'USER SPEAKING',
  thinking: 'THINKING...',
  agent_speaking: 'AGENT SPEAKING',
  barge_in: 'BARGE-IN',
  error: 'ERROR',
};

export const TurnDiagnosticsOverlay: React.FC<TurnDiagnosticsOverlayProps> = ({
  turnState,
  vadState,
  isVisible = true,
  isConnected = false,
  onEmergencyReset,
  vadSilenceThresholdMs = 700,
  autoLatencyMode = false,
}) => {
  const [showDetails, setShowDetails] = useState(false);

  // Check for visibility override - DEVELOPER ONLY, hidden from production by default
  const [shouldShow, setShouldShow] = useState(false);
  
  useEffect(() => {
    // ONLY show if explicitly enabled via URL param or localStorage
    // This is a developer debugging tool, not user-facing
    const urlParams = new URLSearchParams(window.location.search);
    const showDiagnostics = urlParams.get('diagnostics') === 'true';
    const storedPref = localStorage.getItem('turnDiagnosticsVisible');
    
    // CHANGED: isVisible prop no longer enables by default - must be explicit
    setShouldShow(showDiagnostics || storedPref === 'true');
  }, [isVisible]);

  // CRITICAL: Hide overlay when not connected or not explicitly enabled
  if (!shouldShow || !isConnected) return null;

  const formatTime = (timestamp: number) => {
    if (!timestamp) return '-';
    const seconds = Math.floor((Date.now() - timestamp) / 1000);
    if (seconds < 60) return `${seconds}s ago`;
    return `${Math.floor(seconds / 60)}m ago`;
  };

  const formatTimestamp = (timestamp: number) => {
    if (!timestamp) return '-';
    const date = new Date(timestamp);
    const hours = date.getHours().toString().padStart(2, '0');
    const mins = date.getMinutes().toString().padStart(2, '0');
    const secs = date.getSeconds().toString().padStart(2, '0');
    const ms = Math.floor(date.getMilliseconds() / 100);
    return `${hours}:${mins}:${secs}.${ms}`;
  };

  // Get last 5 state transitions
  const recentTransitions = (turnState.stateHistory || []).slice(-5);
  
  // Calculate audio blocked duration
  const audioBlockedDuration = turnState.audioBlockedSince 
    ? Math.floor((Date.now() - turnState.audioBlockedSince) / 1000) 
    : 0;

  return (
    <div 
      className="fixed bottom-4 left-4 z-[9999] font-mono text-xs select-none"
      onClick={() => setShowDetails(!showDetails)}
    >
      {/* Compact View */}
      <div className={`
        px-3 py-2 rounded-lg shadow-lg cursor-pointer
        ${stateColors[turnState.currentState]} text-white
        transition-all duration-200 hover:scale-105
      `}>
        <div className="flex items-center gap-2">
          {/* State indicator */}
          <div className="flex items-center gap-1.5">
            <div className={`w-2 h-2 rounded-full ${
              turnState.currentState === 'agent_speaking' ? 'animate-pulse bg-white' :
              turnState.currentState === 'user_speaking' ? 'animate-pulse bg-white' :
              'bg-white/70'
            }`} />
            <span className="font-bold">{stateLabels[turnState.currentState]}</span>
          </div>

          {/* VAD indicator */}
          <div className={`
            px-1.5 py-0.5 rounded text-[10px] font-semibold
            ${vadState.isSpeaking ? 'bg-blue-400' : 'bg-white/20'}
          `}>
            VAD: {vadState.isSpeaking ? 'ON' : 'OFF'}
          </div>

          {/* Energy bar */}
          <div className="w-12 h-2 bg-black/20 rounded overflow-hidden">
            <div 
              className="h-full bg-white transition-all duration-75"
              style={{ width: `${Math.min(100, vadState.smoothedEnergy * 500)}%` }}
            />
          </div>

          {/* Audio blocked indicator */}
          {turnState.audioBlockedReason && (
            <div className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-red-600 animate-pulse">
              🔇 BLOCKED
            </div>
          )}
        </div>
      </div>

      {/* Expanded Details */}
      {showDetails && (
        <div 
          className="mt-2 p-3 bg-gray-900 text-gray-100 rounded-lg shadow-lg min-w-[320px] max-h-[80vh] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="text-[10px] uppercase tracking-wider text-gray-400 mb-2 flex items-center justify-between">
            <span>Turn Controller Diagnostics</span>
            {onEmergencyReset && (
              <Button
                size="sm"
                variant="destructive"
                className="h-6 px-2 text-[10px] gap-1"
                onClick={(e) => {
                  e.stopPropagation();
                  onEmergencyReset();
                }}
              >
                <AlertTriangle className="w-3 h-3" />
                EMERGENCY RESET
              </Button>
            )}
          </div>
          
          <div className="space-y-1.5">
            <Row label="State" value={turnState.currentState} />
            <Row label="User Speaking" value={turnState.isUserSpeaking ? '✅ Yes' : '❌ No'} />
            <Row label="Agent Speaking" value={turnState.isAgentSpeaking ? '✅ Yes' : '❌ No'} />
            <Row label="Last State Change" value={formatTime(turnState.lastStateChangeAt)} />
            <Row label="Last User Speech" value={formatTime(turnState.lastUserSpeechAt)} />
            <Row label="Last Agent Audio" value={formatTime(turnState.lastAgentAudioAt)} />
            <Row label="Barge-ins" value={String(turnState.bargeInCount)} />
            
            {/* Audio Blocking Status */}
            <div className="border-t border-gray-700 my-2 pt-2">
              <div className="text-[10px] uppercase tracking-wider text-gray-400 mb-1">
                Audio Blocking Status
              </div>
              {turnState.audioBlockedReason ? (
                <>
                  <Row label="Status" value="🔇 BLOCKED" highlight />
                  <Row label="Reason" value={turnState.audioBlockedReason} />
                  <Row label="Duration" value={`${audioBlockedDuration}s`} highlight={audioBlockedDuration > 3} />
                </>
              ) : (
                <Row label="Status" value="✅ Not blocked" />
              )}
            </div>
            
            {/* VAD Details */}
            <div className="border-t border-gray-700 my-2 pt-2">
              <div className="text-[10px] uppercase tracking-wider text-gray-400 mb-1">
                VAD Status
              </div>
              <Row label="VAD Energy" value={vadState.smoothedEnergy.toFixed(4)} />
              <Row label="VAD Speaking" value={vadState.isSpeaking ? '✅ Yes' : '❌ No'} />
            </div>
            
            {/* Latency Configuration */}
            <div className="border-t border-gray-700 my-2 pt-2">
              <div className="text-[10px] uppercase tracking-wider text-gray-400 mb-1">
                ⏱️ Latency Config (VAPI-style)
              </div>
              <Row 
                label="VAD Threshold" 
                value={`${vadSilenceThresholdMs}ms`} 
                highlight={vadSilenceThresholdMs !== 700} 
              />
              <Row 
                label="Auto Mode" 
                value={autoLatencyMode ? '✅ ON' : '❌ OFF'} 
              />
              {vadSilenceThresholdMs !== 700 && (
                <div className="text-[9px] text-yellow-400 mt-1">
                  ⚠️ Custom latency (default: 700ms)
                </div>
              )}
            </div>
            
            {/* Last Transcriptions */}
            <div className="border-t border-gray-700 my-2 pt-2">
              <div className="text-[10px] uppercase tracking-wider text-gray-400 mb-1">
                Last Transcriptions
              </div>
              <div className="text-[10px] text-gray-400">User:</div>
              <div className="text-[11px] text-blue-300 truncate max-w-[280px] mb-1">
                {turnState.lastUserTranscript || '(none)'}
              </div>
              <div className="text-[10px] text-gray-400">Agent:</div>
              <div className="text-[11px] text-purple-300 truncate max-w-[280px]">
                {turnState.lastAgentTranscript || '(none)'}
              </div>
            </div>
            
            {/* State Transition History */}
            {recentTransitions.length > 0 && (
              <div className="border-t border-gray-700 my-2 pt-2">
                <div className="text-[10px] uppercase tracking-wider text-gray-400 mb-1 flex items-center gap-1">
                  <RefreshCw className="w-3 h-3" />
                  Last 5 State Transitions
                </div>
                <div className="space-y-0.5 max-h-[120px] overflow-y-auto">
                  {recentTransitions.map((t: StateTransitionRecord, i: number) => (
                    <div key={i} className="text-[10px] flex items-center gap-1">
                      <span className="text-gray-500 w-[60px]">{formatTimestamp(t.timestamp)}</span>
                      <span className={`px-1 rounded ${stateColors[t.from]} text-white`}>{t.from}</span>
                      <span className="text-gray-500">→</span>
                      <span className={`px-1 rounded ${stateColors[t.to]} text-white`}>{t.to}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {/* Pending Messages */}
            {turnState.pendingUserText && (
              <>
                <div className="border-t border-gray-700 my-2" />
                <div className="text-[10px] text-gray-400">Pending User:</div>
                <div className="text-[11px] text-blue-300 truncate max-w-[280px]">
                  {turnState.pendingUserText}
                </div>
              </>
            )}

            {turnState.pendingAgentText && (
              <>
                <div className="text-[10px] text-gray-400">Pending Agent:</div>
                <div className="text-[11px] text-purple-300 truncate max-w-[280px]">
                  {turnState.pendingAgentText}
                </div>
              </>
            )}

            {turnState.errorMessage && (
              <div className="text-red-400 text-[11px] mt-2">
                Error: {turnState.errorMessage}
              </div>
            )}
          </div>

          <div className="mt-3 text-[9px] text-gray-500 border-t border-gray-700 pt-2">
            Click overlay to collapse • Add ?diagnostics=true to URL to show
          </div>
        </div>
      )}
    </div>
  );
};

const Row: React.FC<{ label: string; value: string; highlight?: boolean }> = ({ label, value, highlight }) => (
  <div className="flex justify-between">
    <span className="text-gray-400">{label}:</span>
    <span className={`font-semibold ${highlight ? 'text-red-400' : 'text-white'}`}>{value}</span>
  </div>
);

// Hook to manage visibility
export const useTurnDiagnosticsVisibility = () => {
  const [isVisible, setIsVisible] = useState(() => {
    if (typeof window === 'undefined') return false;
    const urlParams = new URLSearchParams(window.location.search);
    const stored = localStorage.getItem('turnDiagnosticsVisible');
    return urlParams.get('diagnostics') === 'true' || stored === 'true';
  });

  const toggle = () => {
    const newValue = !isVisible;
    setIsVisible(newValue);
    localStorage.setItem('turnDiagnosticsVisible', String(newValue));
  };

  const show = () => {
    setIsVisible(true);
    localStorage.setItem('turnDiagnosticsVisible', 'true');
  };

  const hide = () => {
    setIsVisible(false);
    localStorage.setItem('turnDiagnosticsVisible', 'false');
  };

  return { isVisible, toggle, show, hide };
};

export default TurnDiagnosticsOverlay;
