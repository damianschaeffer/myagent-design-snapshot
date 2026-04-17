import { useState, useEffect, useMemo } from "react";
import { CallData, OperatorMessage } from "@/pages/CallHandling";
import { supabase } from "@/integrations/supabase/client";
import {
  Send, PhoneOff, Phone, Clock, CheckCircle2, Smile, Meh, Frown,
  Mic, MicOff, Headphones, Eye, EyeOff, MessageSquareText, Volume2
} from "lucide-react";
import type { useOperatorWebRTC } from "@/hooks/useOperatorWebRTC";
import { toast } from "@/hooks/use-toast";
import { ScrollArea } from "@/components/ui/scroll-area";

type ListenState = 'muted' | 'connecting' | 'listening';

interface OperatorControlsPanelProps {
  call: CallData;
  operatorMessages: OperatorMessage[];
  listenState: ListenState;
  onToggleListen: (sessionId: string) => void;
  operatorWebRTC?: ReturnType<typeof useOperatorWebRTC>;
}

const RING_DURATION_SECONDS = 20;

function analyzeSentiment(transcript: any[]): { label: string; score: number; icon: typeof Smile; color: string } {
  if (!transcript || transcript.length === 0) return { label: 'Neutral', score: 50, icon: Meh, color: '#94A3B8' };
  const callerMessages = transcript.filter((t: any) => t.role === 'caller').map((t: any) => t.text.toLowerCase()).join(' ');
  const positiveWords = ['great', 'thank', 'perfect', 'love', 'wonderful', 'amazing', 'happy', 'interested', 'excited', 'appreciate', 'helpful', 'awesome', 'fantastic'];
  const negativeWords = ['frustrated', 'angry', 'annoyed', 'terrible', 'horrible', 'hate', 'worst', 'disappointed', 'unacceptable', 'ridiculous', 'complaint', 'problem', 'issue'];
  const posCount = positiveWords.filter(w => callerMessages.includes(w)).length;
  const negCount = negativeWords.filter(w => callerMessages.includes(w)).length;
  const score = Math.min(100, Math.max(0, 50 + (posCount * 12) - (negCount * 15)));
  if (score >= 65) return { label: 'Positive', score, icon: Smile, color: '#22C55E' };
  if (score <= 35) return { label: 'Frustrated', score, icon: Frown, color: '#EF4444' };
  return { label: 'Neutral', score, icon: Meh, color: '#F59E0B' };
}

export const OperatorControlsPanel = ({ call, operatorMessages, listenState, onToggleListen, operatorWebRTC }: OperatorControlsPanelProps) => {
  const [secretMessage, setSecretMessage] = useState("");
  const [isSending, setSending] = useState(false);
  const [callEnded, setCallEnded] = useState(false);

  const agentName = call.agent?.name || 'Agent';
  const isDemo = call.id.startsWith('demo-');

  // Three clean states — each maps to exactly one UI:
  // ringing         → Incoming panel (countdown + Take Call)
  // agent-active    → Operator panel (Listen Live, Secret Mode, Take Over, End Call)
  // operator-active → Minimal call UI (You're Live, mute, speaker, hangup)
  const isRinging = call.status === 'ringing';
  const isAgentActive = call.status === 'agent-active';
  const isOperatorActive = call.status === 'operator-active';
  // Legacy compat: treat old 'in-progress' as agent-active
  const isActive = isAgentActive || call.status === 'in-progress';
  const canListen = (isActive || isOperatorActive) && (!!call.session_id || isDemo);

  const sentiment = useMemo(() => analyzeSentiment(call.transcript), [call.transcript]);
  const SentimentIcon = sentiment.icon;

  const isConnecting = ['connecting', 'calling', 'joining', 'taking-over'].includes(operatorWebRTC?.state || '');
  const isLive = operatorWebRTC?.state === 'live';
  const isMonitoring = operatorWebRTC?.state === 'monitoring';

  const sendSecretMessage = async (msg?: string) => {
    const text = (msg || secretMessage).trim();
    if (!text || !isActive) return;
    setSending(true);

    // 1. Broadcast nudge via Realtime for instant delivery to the agent
    let broadcastOk = false;
    if (call.session_id) {
      try {
        const ch = supabase.channel(`call-nudge:${call.session_id}`, {
          config: { broadcast: { self: false } },
        });
        await new Promise<void>((resolve, reject) => {
          ch.subscribe((status) => {
            if (status === 'SUBSCRIBED') resolve();
            else if (status === 'CHANNEL_ERROR') reject(new Error('Channel error'));
          });
          setTimeout(() => reject(new Error('Subscribe timeout')), 3000);
        });
        await ch.send({ type: 'broadcast', event: 'nudge', payload: { message: text } });
        await new Promise(r => setTimeout(r, 200)); // Let broadcast propagate
        supabase.removeChannel(ch);
        broadcastOk = true;
      } catch (e) {
        console.error('[Nudge] Broadcast failed, falling back to DB only:', e);
      }
    }

    // 2. Also persist to DB for post-call analysis (fire-and-forget)
    supabase
      .from('call_operator_messages')
      .insert({ call_id: call.id, message: text })
      .then(({ error: dbErr }) => {
        if (dbErr) console.error('[Nudge] DB insert failed:', dbErr);
      });

    if (broadcastOk) {
      setSecretMessage("");
      toast({ title: "Sent", description: "Agent will adjust behavior accordingly" });
    } else {
      toast({ title: "Warning", description: "Nudge may be delayed — broadcast failed", variant: "destructive" });
    }
    setSending(false);
  };

  const sendCallControl = async (payload: Record<string, string>): Promise<boolean> => {
    if (!call.session_id) return false;
    try {
      const channel = supabase.channel(`call-audio:${call.session_id}`, {
        config: { broadcast: { self: false } },
      });
      await new Promise<void>((resolve, reject) => {
        channel.subscribe((status) => {
          if (status === 'SUBSCRIBED') resolve();
          else if (status === 'CHANNEL_ERROR') reject(new Error('Channel error'));
        });
        setTimeout(() => reject(new Error('Subscribe timeout')), 3000);
      });
      await channel.send({ type: 'broadcast', event: 'control', payload });
      await new Promise(r => setTimeout(r, 200));
      supabase.removeChannel(channel);
      return true;
    } catch { return false; }
  };

  const endCall = async () => {
    // 1. Disconnect operator's WebRTC bridge call
    if (operatorWebRTC) {
      operatorWebRTC.disconnect();
    }

    // 2. ALWAYS send hangup broadcast — this is the reliable path for iOS
    // The media stream's post-takeover listener will hang up all conference
    // participants server-side (works regardless of browser)
    await sendCallControl({ action: 'hangup' });

    // 3. Also try end-conference as belt-and-suspenders (works on desktop)
    if (call.conference_id) {
      supabase.functions.invoke('end-conference', {
        body: { call_id: call.id, conference_id: call.conference_id },
      }).catch(() => {}); // fire-and-forget, broadcast is primary
    }

    // 4. Update DB status
    await supabase.from('calls').update({ status: 'completed', ended_at: new Date().toISOString() }).eq('id', call.id);
    setCallEnded(true);
    toast({ title: "Call Ended", description: "The call has been disconnected." });
  };

  return (
    <div className="h-full w-full flex flex-col overflow-hidden bg-card">
      <ScrollArea className="flex-1">
        <div className="px-3 py-4 space-y-4 max-w-full overflow-x-hidden">

          {/* ═══════════════════════════════════════════════════
              RINGING STATE — Clean, focused decision UI
              ═══════════════════════════════════════════════════ */}
          {isRinging && (
            <div className="flex flex-col items-center text-center space-y-5 py-2">
              {/* Caller Identity — large and prominent */}
              <div className="space-y-1">
                <h2 className="text-2xl font-bold text-foreground">
                  {call.caller_name || 'Unknown Caller'}
                </h2>
                {call.caller_phone && (
                  <p className="text-lg text-muted-foreground tabular-nums tracking-wide">
                    {call.caller_phone}
                  </p>
                )}
              </div>

              {/* You're Live — replaces countdown when operator takes over */}
              {isLive ? (
                <div className="w-full space-y-4">
                  <div
                    className="w-full flex items-center justify-between gap-3 py-4 px-5 rounded-xl bg-emerald-500 text-white"
                    style={{ boxShadow: '0 0 20px rgba(16, 185, 129, 0.5), 0 0 40px rgba(16, 185, 129, 0.2)' }}
                  >
                    <span className="flex items-center gap-2 font-bold text-lg">
                      <div className="relative">
                        <Phone className="w-6 h-6" />
                        <div className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-white animate-pulse" />
                      </div>
                      You're Live
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => operatorWebRTC?.toggleSpeaker()}
                        className={`p-2 rounded-full transition-colors ${
                          operatorWebRTC?.isSpeaker
                            ? 'bg-white text-emerald-600'
                            : 'bg-white/20 hover:bg-white/30 text-white'
                        }`}
                        title={operatorWebRTC?.isSpeaker ? 'Switch to earpiece' : 'Switch to speaker'}
                      >
                        <Volume2 className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => operatorWebRTC?.toggleMute()}
                        className="p-2 rounded-full bg-white/20 hover:bg-white/30 transition-colors"
                      >
                        {operatorWebRTC?.isMuted ? (
                          <MicOff className="w-5 h-5 text-red-300" />
                        ) : (
                          <Mic className="w-5 h-5 text-white" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  {/* Countdown Ring — centered, prominent */}
                  <CountdownRing
                    durationSeconds={RING_DURATION_SECONDS}
                    agentName={agentName}
                    startedAt={call.started_at}
                  />

                  {/* Take Call — green, immediate takeover */}
                  <button
                    onClick={() => {
                      if (!operatorWebRTC || !call.id) return;
                      operatorWebRTC.directTakeover(call.id);
                    }}
                    disabled={isConnecting}
                    className="w-full flex flex-col items-center justify-center gap-1 py-4 rounded-xl border-2 transition-all font-bold text-lg shadow-lg hover:shadow-xl active:scale-[0.98] disabled:opacity-60 bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-500"
                  >
                    <span className="flex items-center gap-2">
                      <Phone className={`w-5 h-5 ${isConnecting ? 'animate-pulse' : ''}`} />
                      {isConnecting ? 'Connecting...' : 'Take Call'}
                    </span>
                    <span className="text-sm font-normal opacity-80">
                      Go live with caller immediately
                    </span>
                  </button>
                </>
              )}

              {/* End Call */}
              <button
                onClick={endCall}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-bold transition-colors active:scale-[0.98]"
              >
                <PhoneOff className="w-4 h-4" />
                End Call
              </button>
            </div>
          )}

          {/* ═══════════════════════════════════════════════════
              IN-PROGRESS STATE — Clean operator tools
              ═══════════════════════════════════════════════════ */}
          {isActive && (
            <div className="space-y-3">
              {/* ── Secret Mode — Blue-accented card (primary feature) ── */}
              <div className="rounded-xl border border-blue-500/40 dark:bg-[#0d1117] bg-white overflow-hidden" style={{ boxShadow: '0 4px 30px rgba(59, 130, 246, 0.12), 0 0 15px rgba(59, 130, 246, 0.15), 0 0 40px rgba(59, 130, 246, 0.08), 0 8px 20px rgba(0, 0, 0, 0.15)' }}>
                <div className="h-[3px] bg-blue-500" />
                <div className="flex items-center justify-between px-4 pt-3 pb-1">
                  <span className="flex items-center gap-2 text-base font-bold text-foreground">
                    <Eye className="w-4.5 h-4.5 text-blue-400" />
                    Secret Mode
                  </span>
                  <span className="text-lg">🤫</span>
                </div>

                <div className="p-3 pt-2 space-y-4">
                  {/* Listen Live */}
                  {canListen && (
                    isMonitoring ? (
                      // Layout: label on top, action row below. Stacking
                      // prevents button clipping when the operator panel is
                      // compressed (e.g. demo iframe at 30% container width).
                      // Previous horizontal-only layout overflowed the right
                      // edge in listening mode.
                      <div
                        className="w-full flex flex-col gap-2 py-2.5 px-3 rounded-xl bg-blue-500 text-white transition-all min-w-0"
                        style={{ boxShadow: '0 0 20px rgba(59, 130, 246, 0.5), 0 0 40px rgba(59, 130, 246, 0.2)' }}
                      >
                        <span className="flex items-center gap-2 font-bold text-sm">
                          <div className="relative">
                            <Headphones className="w-4 h-4" />
                            <div className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-white animate-pulse" />
                          </div>
                          Listening Live
                        </span>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button
                            onClick={() => operatorWebRTC?.toggleSpeaker()}
                            className={`p-1.5 rounded-full transition-colors ${
                              operatorWebRTC?.isSpeaker
                                ? 'bg-white text-blue-600'
                                : 'bg-white/20 hover:bg-white/30 text-white'
                            }`}
                            title={operatorWebRTC?.isSpeaker ? 'Switch to earpiece' : 'Switch to speaker'}
                          >
                            <Volume2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => operatorWebRTC?.takeOver(call.id)}
                            className="flex-1 min-w-0 px-2 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-xs font-bold transition-colors whitespace-nowrap"
                          >
                            Take Over
                          </button>
                          <button
                            onClick={() => operatorWebRTC?.disconnect()}
                            className="p-1.5 rounded-lg bg-white/20 hover:bg-white/30 transition-colors"
                          >
                            <EyeOff className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ) : !isLive && (
                      <button
                        onClick={() => {
                          if (operatorWebRTC && call.id) {
                            operatorWebRTC.startListening(call.id);
                          }
                        }}
                        disabled={isConnecting}
                        className="w-full flex flex-col items-center justify-center gap-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white transition-all font-bold text-base active:scale-[0.98] disabled:opacity-60"
                      >
                        <span className="flex items-center gap-2">
                          <Headphones className={`w-5 h-5 ${isConnecting ? 'animate-pulse' : ''}`} />
                          {isConnecting ? 'Connecting...' : 'Listen Live'}
                        </span>
                        <span className="text-xs font-normal opacity-80">
                          Eavesdrop without the caller knowing
                        </span>
                      </button>
                    )
                  )}

                  {/* Nudge the Agent */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <MessageSquareText className="w-4 h-4 text-blue-400" />
                      <span className="text-sm font-semibold text-foreground">Nudge the Agent</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Send instructions only the agent can hear
                    </p>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={secretMessage}
                        onChange={e => setSecretMessage(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && sendSecretMessage()}
                        placeholder="e.g. Ask for their email"
                        className="flex-1 bg-background border border-border rounded-lg px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                      />
                      <button
                        onClick={() => sendSecretMessage()}
                        disabled={!secretMessage.trim() || isSending}
                        className="px-3 py-2.5 rounded-lg bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-40 transition-colors"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* ── Take Call — standalone button ──────────── */}
              {isLive ? (
                <div
                  className="w-full flex items-center justify-between gap-3 py-2.5 px-4 rounded-xl bg-emerald-500 text-white transition-all"
                  style={{ boxShadow: '0 0 20px rgba(16, 185, 129, 0.5), 0 0 40px rgba(16, 185, 129, 0.2)' }}
                >
                  <span className="flex items-center gap-2 font-bold text-sm">
                    <div className="relative">
                      <Phone className="w-5 h-5" />
                      <div className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-white animate-pulse" />
                    </div>
                    You're Live
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => operatorWebRTC?.toggleSpeaker()}
                      className={`p-2 rounded-full transition-colors ${
                        operatorWebRTC?.isSpeaker
                          ? 'bg-white text-emerald-600'
                          : 'bg-white/20 hover:bg-white/30 text-white'
                      }`}
                      title={operatorWebRTC?.isSpeaker ? 'Switch to earpiece' : 'Switch to speaker'}
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => operatorWebRTC?.toggleMute()}
                      className="p-2 rounded-full bg-white/20 hover:bg-white/30 transition-colors"
                    >
                      {operatorWebRTC?.isMuted ? (
                        <MicOff className="w-4 h-4 text-red-300" />
                      ) : (
                        <Mic className="w-4 h-4 text-white" />
                      )}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => {
                    if (operatorWebRTC && call.id) {
                      operatorWebRTC.directTakeover(call.id);
                    }
                  }}
                  disabled={isConnecting}
                  className="w-full flex flex-col items-center justify-center gap-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-base transition-all active:scale-[0.98] disabled:opacity-60"
                >
                  <span className="flex items-center gap-2">
                  <Phone className={`w-5 h-5 ${isConnecting ? 'animate-pulse' : ''}`} />
                  {isConnecting ? 'Connecting...' : 'Take Call'}
                  </span>
                  <span className="text-xs font-normal opacity-80">
                    Go live with caller immediately
                  </span>
                </button>
              )}

              {/* End Call */}
              <button
                onClick={endCall}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-bold transition-colors active:scale-[0.98]"
              >
                <PhoneOff className="w-4 h-4" />
                End Call
              </button>

              {/* ── Operator Message History ──────────────────── */}
              {operatorMessages.length > 0 && (
                <div className="pt-1">
                  <p className="text-xs font-medium text-muted-foreground mb-2">Recent Instructions</p>
                  <div className="space-y-1.5">
                    {operatorMessages.map(msg => (
                      <div key={msg.id} className="flex items-start gap-2 py-1.5 border-b border-border/30 last:border-0">
                        <div className="mt-0.5">
                          {msg.acknowledged ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-green-500" />
                          ) : (
                            <Clock className="w-3.5 h-3.5 text-yellow-400" />
                          )}
                        </div>
                        <div>
                          <p className="text-sm text-foreground">{msg.message}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(msg.created_at).toLocaleTimeString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ═══════════════════════════════════════════════════
              OPERATOR ACTIVE — Minimal call UI, agent is permanently gone
              ═══════════════════════════════════════════════════ */}
          {(isOperatorActive || callEnded) && (
            <div className="flex flex-col items-center text-center space-y-5 py-2">
              {/* Call Disconnected state */}
              {callEnded && (
                <div className="w-full py-4 px-5 rounded-xl bg-muted text-muted-foreground text-center">
                  <PhoneOff className="w-8 h-8 mx-auto mb-2 opacity-60" />
                  <p className="font-bold text-lg">Call Disconnected</p>
                  <p className="text-sm opacity-80 mt-1">Both sides have been hung up</p>
                </div>
              )}
              {/* Caller Identity */}
              <div className="space-y-1">
                <h2 className="text-2xl font-bold text-foreground">
                  {call.caller_name || 'Unknown Caller'}
                </h2>
                {call.caller_phone && (
                  <p className="text-lg text-muted-foreground tabular-nums tracking-wide">
                    {call.caller_phone}
                  </p>
                )}
              </div>

              {/* You're Live indicator — hidden after call ended */}
              {!callEnded && (
                <div
                  className="w-full flex items-center justify-between gap-3 py-4 px-5 rounded-xl bg-emerald-500 text-white"
                  style={{ boxShadow: '0 0 20px rgba(16, 185, 129, 0.5), 0 0 40px rgba(16, 185, 129, 0.2)' }}
                >
                  <span className="flex items-center gap-2 font-bold text-lg">
                    <div className="relative">
                      <Phone className="w-6 h-6" />
                      <div className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-white animate-pulse" />
                    </div>
                    You're Live
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => operatorWebRTC?.toggleSpeaker()}
                      className={`p-2 rounded-full transition-colors ${
                        operatorWebRTC?.isSpeaker
                          ? 'bg-white text-emerald-600'
                          : 'bg-white/20 hover:bg-white/30 text-white'
                      }`}
                      title={operatorWebRTC?.isSpeaker ? 'Switch to earpiece' : 'Switch to speaker'}
                    >
                      <Volume2 className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => operatorWebRTC?.toggleMute()}
                      className="p-2 rounded-full bg-white/20 hover:bg-white/30 transition-colors"
                    >
                      {operatorWebRTC?.isMuted ? (
                        <MicOff className="w-5 h-5 text-red-300" />
                      ) : (
                        <Mic className="w-5 h-5 text-white" />
                      )}
                    </button>
                  </div>
                </div>
              )}

              {/* End Call — hidden after call ended */}
              {!callEnded && (
                <button
                  onClick={endCall}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-bold transition-colors active:scale-[0.98]"
                >
                  <PhoneOff className="w-4 h-4" />
                  End Call
                </button>
              )}
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
};


// ─── Countdown Ring ─────────────────────────────────────────
const CountdownRing = ({
  durationSeconds, agentName, startedAt,
}: {
  durationSeconds: number; agentName: string; startedAt: string;
}) => {
  const [remaining, setRemaining] = useState(durationSeconds);

  useEffect(() => {
    const start = new Date(startedAt).getTime();
    const interval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - start) / 1000);
      setRemaining(Math.max(0, durationSeconds - elapsed));
    }, 100);
    return () => clearInterval(interval);
  }, [startedAt, durationSeconds]);

  const progress = remaining / durationSeconds;
  const circumference = 2 * Math.PI * 44;
  const strokeDashoffset = circumference * (1 - progress);

  return (
    <div className="flex flex-col items-center gap-2">
      <svg width="120" height="120" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="44" fill="none" stroke="hsl(var(--muted))" strokeWidth="5" />
        <circle
          cx="50" cy="50" r="44" fill="none" stroke="#10B981" strokeWidth="5"
          strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={strokeDashoffset}
          transform="rotate(-90 50 50)" className="transition-all duration-200 ease-linear"
        />
        <text x="50" y="48" textAnchor="middle" dominantBaseline="central"
          className="fill-foreground font-bold" style={{ fontSize: '32px' }}>
          {remaining}
        </text>
        <text x="50" y="68" textAnchor="middle"
          className="fill-muted-foreground" style={{ fontSize: '8px' }}>
          seconds
        </text>
      </svg>
      <p className="text-sm text-muted-foreground">
        {agentName} answers if no action
      </p>
    </div>
  );
};

// ─── Call Timer ──────────────────────────────────────────────
const CallTimer = ({ startTime }: { startTime: string }) => {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const start = new Date(startTime).getTime();
    const interval = setInterval(() => {
      setElapsed(Math.floor((Date.now() - start) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [startTime]);
  const mins = Math.floor(elapsed / 60);
  const secs = elapsed % 60;
  return <>{mins}:{secs.toString().padStart(2, '0')}</>;
};
