import { useState, useEffect, useMemo, useCallback } from "react";
import { Phone, Clock, Eye, Headphones, EyeOff, Volume2 } from "lucide-react";
import { CallData, OperatorMessage } from "@/pages/CallHandling";
import { CallContextPanel } from "@/components/call-handling/CallContextPanel";
import { LiveConversationPanel } from "@/components/call-handling/LiveConversationPanel";
import { OperatorControlsPanel } from "@/components/call-handling/OperatorControlsPanel";
import { PostCallReport } from "@/components/call-handling/PostCallReport";
import { UnifiedCard, UnifiedCardTitle, UnifiedCardSubtitle } from "@/components/ui/UnifiedCard";
import { CARDS_UNIFIED_ICONS, CARDS_UNIFIED_TYPOGRAPHY, buildHeaderClasses } from "@/config/cardsUnified";
import type { OperatorWebRTCState } from "@/hooks/useOperatorWebRTC";

/**
 * /call-handling-demo-embed — Cinematic auto-play demo of the full call lifecycle.
 *
 * Renders the REAL production components (CallContextPanel, LiveConversationPanel,
 * OperatorControlsPanel, PostCallReport) with Sophia's blue branding.
 *
 * Auto-advances: Incoming (4s) → In-Progress with operator features (14s) → Post-Call (8s) → Loop
 *
 * No Supabase subscriptions, no WebRTC. Pure mock state driven by timers.
 * Designed for video capture (Kling 3.0 / Higgsfield) and iframe embedding.
 */

// ─── Sophia Agent ────────────────────────────────────────────
const SOPHIA = {
  name: "Sophia",
  avatar_url: "/avatars/agent-sophia.png",
  primary_color: "#2563EB",
  operator_notify_phone: null,
};

// ─── Transcript (builds up during in-progress) ──────────────
const FULL_TRANSCRIPT = [
  { role: "agent", text: "Thank you for calling! This is Sophia. How can I help you today?", timestamp: "" },
  { role: "caller", text: "Hi Sophia, my name is Jessica. I'm looking to book a consultation.", timestamp: "" },
  { role: "agent", text: "Hi Jessica! I'd be happy to help! Can you tell me a bit about your business?", timestamp: "" },
  { role: "caller", text: "We have 4 stylists and miss about 10-15 calls a day during busy hours.", timestamp: "" },
  { role: "agent", text: "That's significant — let me get your email so I can send some information.", timestamp: "" },
  { role: "caller", text: "Sure, it's jessica@stylegrace.com", timestamp: "" },
  { role: "agent", text: "Perfect! I've scheduled your consultation for Thursday at 2 PM. You'll get a confirmation shortly!", timestamp: "" },
];

// ─── Phase timing (seconds) ─────────────────────────────────
const INCOMING_DUR = 4;
const IN_PROGRESS_DUR = 14; // 7 messages × 2s each
const POST_CALL_DUR = 8;
const TOTAL_CYCLE = INCOMING_DUR + IN_PROGRESS_DUR + POST_CALL_DUR;

// ─── Message timing during in-progress ──────────────────────
const MSG_INTERVAL = 2; // seconds between messages

// ─── Operator listening starts at second 4 of in-progress ───
const LISTEN_START = 4; // seconds into in-progress phase
const NUDGE_START = 8;  // seconds into in-progress when nudge appears

type DemoPhase = "incoming" | "in-progress" | "post-call";

// ─── Build mock CallData for each phase ─────────────────────
function buildCallData(
  phase: DemoPhase,
  progressTick: number, // seconds into current phase
): CallData {
  const base = {
    agent_id: "demo-sophia",
    direction: "inbound" as const,
    forwarded_to: null,
    recording_url: null,
    recording_duration_seconds: null,
    disposition: null,
    agent: SOPHIA,
    conference_id: null,
  };

  const now = Date.now();

  if (phase === "incoming") {
    return {
      ...base,
      id: "demo-incoming",
      provider_call_sid: "CA_demo",
      session_id: null,
      caller_phone: "+1 (555) 234-8901",
      caller_name: "Jessica Miller",
      caller_reason: null,
      caller_email: null,
      status: "ringing",
      transcript: [],
      ai_summary: null,
      captured_data: {},
      started_at: new Date(now - progressTick * 1000).toISOString(),
      answered_at: null,
      ended_at: null,
      duration_seconds: null,
    };
  }

  if (phase === "in-progress") {
    const visibleMsgs = Math.min(FULL_TRANSCRIPT.length, Math.floor(progressTick / MSG_INTERVAL) + 1);
    const transcript = FULL_TRANSCRIPT.slice(0, visibleMsgs).map((msg, i) => ({
      ...msg,
      timestamp: new Date(now - (FULL_TRANSCRIPT.length - i) * 20000).toISOString(),
    }));

    // Context fields capture progressively with conversation
    const captured: Record<string, any> = {};
    if (visibleMsgs >= 2) { captured.business_name = "Style & Grace Salon"; }
    if (visibleMsgs >= 4) { captured.team_size = "4 stylists"; captured.missed_calls_daily = "10-15"; }

    return {
      ...base,
      id: "demo-active",
      provider_call_sid: "CA_demo_active",
      session_id: "sess_demo",
      caller_phone: "+1 (555) 234-8901",
      caller_name: "Jessica Miller",
      caller_reason: visibleMsgs >= 2 ? "Interested in booking a consultation" : null,
      caller_email: visibleMsgs >= 6 ? "jessica@stylegrace.com" : null,
      status: "agent-active",
      transcript,
      ai_summary: null,
      captured_data: captured,
      started_at: new Date(now - (INCOMING_DUR + progressTick) * 1000).toISOString(),
      answered_at: new Date(now - progressTick * 1000).toISOString(),
      ended_at: null,
      duration_seconds: null,
    };
  }

  // post-call
  const fullTranscript = FULL_TRANSCRIPT.map((msg, i) => ({
    ...msg,
    timestamp: new Date(now - 300000 + i * 20000).toISOString(),
  }));

  return {
    ...base,
    id: "demo-done",
    provider_call_sid: "CA_demo_done",
    session_id: null, // null so PostCallReport skips Supabase fetch
    caller_phone: "+1 (555) 234-8901",
    caller_name: "Jessica Miller",
    caller_reason: "Booking consultation",
    caller_email: "jessica@stylegrace.com",
    status: "completed",
    transcript: fullTranscript,
    ai_summary: "Jessica Miller from Style & Grace Salon called about missed calls (10-15/day with 4 stylists). High-intent lead — provided email unprompted. Consultation scheduled for Thursday 2 PM. Recommended for Foundation tier.",
    captured_data: {
      business_name: "Style & Grace Salon",
      team_size: "4 stylists",
      missed_calls_daily: "10-15",
      appointment: "Thursday 2:00 PM",
      lead_quality: "High Intent",
    },
    disposition: "Qualified Lead",
    started_at: new Date(now - 310000).toISOString(),
    answered_at: new Date(now - 300000).toISOString(),
    ended_at: new Date(now - 63000).toISOString(),
    duration_seconds: 247,
    recording_url: "https://example.com/recording.mp3",
    recording_duration_seconds: 247,
  };
}

// ─── Build operator messages per phase ──────────────────────
function buildOperatorMessages(phase: DemoPhase, progressTick: number): OperatorMessage[] {
  if (phase === "incoming") return [];

  const now = Date.now();

  if (phase === "in-progress") {
    const msgs: OperatorMessage[] = [];
    // Single nudge: appears at NUDGE_START, acknowledged 2s later
    if (progressTick >= NUDGE_START) {
      msgs.push({
        id: "msg-1",
        call_id: "demo-active",
        message: "Ask for their email address",
        sent_by: "operator",
        acknowledged: progressTick >= NUDGE_START + 2,
        created_at: new Date(now - 90000).toISOString(),
      });
    }
    return msgs;
  }

  // post-call — show the nudge as sent + acknowledged
  return [
    { id: "msg-1", call_id: "demo-done", message: "Ask for their email address", sent_by: "operator", acknowledged: true, created_at: new Date(now - 200000).toISOString() },
  ];
}

// ─── Component ───────────────────────────────────────────────
const CallHandlingDemoEmbed = () => {
  const [tick, setTick] = useState(0);

  // Single reliable timer — 100ms resolution
  useEffect(() => {
    const iv = setInterval(() => setTick(t => {
      const next = +(t + 0.1).toFixed(1);
      return next >= TOTAL_CYCLE ? 0 : next;
    }), 100);
    return () => clearInterval(iv);
  }, []);

  // Derive current phase + progress within phase
  const phase: DemoPhase = tick < INCOMING_DUR
    ? "incoming"
    : tick < INCOMING_DUR + IN_PROGRESS_DUR
      ? "in-progress"
      : "post-call";

  const phaseTick = phase === "incoming"
    ? tick
    : phase === "in-progress"
      ? tick - INCOMING_DUR
      : tick - INCOMING_DUR - IN_PROGRESS_DUR;

  // Build mock data for current state
  const call = useMemo(() => buildCallData(phase, phaseTick), [phase, Math.floor(phaseTick)]);
  const operatorMessages = useMemo(() => buildOperatorMessages(phase, phaseTick), [phase, Math.floor(phaseTick)]);

  // Mock WebRTC state — transitions during in-progress phase
  const mockWebRTCState: OperatorWebRTCState = useMemo(() => {
    if (phase !== "in-progress") return "disconnected";
    if (phaseTick >= LISTEN_START) return "monitoring";
    return "disconnected";
  }, [phase, phaseTick >= LISTEN_START]);

  const mockWebRTC = useMemo(() => ({
    state: mockWebRTCState,
    error: null,
    startListening: async () => {},
    takeOver: async () => {},
    directTakeover: async () => {},
    disconnect: () => {},
    isMuted: false,
    toggleMute: () => {},
    isSpeaker: true,
    toggleSpeaker: () => {},
  }), [mockWebRTCState]);

  const listenState: "muted" | "connecting" | "listening" =
    mockWebRTCState === "monitoring" ? "listening" : "muted";

  const toggleListen = useCallback(() => {}, []);

  const agentColor = SOPHIA.primary_color;
  const isCallActive = phase === "incoming" || phase === "in-progress";
  const isCallEnded = phase === "post-call";

  // Header status
  const statusText = phase === "incoming" ? "Ringing" :
    phase === "in-progress" ? "Agent Active" : "Completed";
  const statusDotClass = phase === "incoming" ? "bg-yellow-400 animate-pulse" :
    phase === "in-progress" ? "bg-green-400 animate-pulse" : "bg-muted-foreground";

  return (
    <div className="h-screen flex flex-col bg-background overflow-hidden">
      {/* ── Minimal Header ─────────────────────────────────── */}
      <header className="border-b border-border bg-card shrink-0">
        <div className="h-12 flex items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: `${agentColor}20` }}>
              <Phone className="w-4 h-4" style={{ color: agentColor }} />
            </div>
            <span className="font-semibold text-foreground text-sm">Call Handling</span>
            <div className="flex items-center gap-2 ml-2 pl-2 border-l border-border">
              <div className={`w-2 h-2 rounded-full shrink-0 ${statusDotClass}`} />
              <span className="text-xs text-muted-foreground">{statusText}</span>
              <span className="text-xs text-muted-foreground">→ Sophia</span>
            </div>
          </div>

          {/* Duration timer during active call */}
          {phase === "in-progress" && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Clock className="w-3.5 h-3.5" />
              <span className="tabular-nums font-medium">
                {Math.floor(phaseTick / 60)}:{Math.floor(phaseTick % 60).toString().padStart(2, "0")}
              </span>
            </div>
          )}
        </div>
      </header>

      {/* ── Main Content ───────────────────────────────────── */}
      {isCallEnded ? (
        <PostCallReport call={call} />
      ) : (
        <div className="flex-1 flex gap-0 overflow-hidden">
          {/* Context Panel — 30% */}
          <div className="w-[30%] h-full shrink-0">
            <CallContextPanel call={call} />
          </div>

          {/* Conversation Panel — 40% */}
          <div className="w-[40%] h-full shrink-0">
            <LiveConversationPanel call={call} />
          </div>

          {/* Operator Panel — 30%, wrapped in UnifiedCard for visual consistency */}
          <div className="w-[30%] h-full shrink-0">
            <UnifiedCard topBorderColor={agentColor} hoverable={false} className="h-full w-full flex flex-col overflow-hidden p-0 rounded-none border-0">
              {/* Header matching other panels */}
              <div className={buildHeaderClasses()}>
                <div className="flex items-center gap-2">
                  <div
                    className={CARDS_UNIFIED_ICONS.header.containerClass}
                    style={{ backgroundColor: agentColor }}
                  >
                    <Eye className={CARDS_UNIFIED_ICONS.header.iconClass} strokeWidth={CARDS_UNIFIED_ICONS.header.iconStrokeWidth} />
                  </div>
                  <div>
                    <UnifiedCardTitle className={`${CARDS_UNIFIED_TYPOGRAPHY.title} mb-0 whitespace-nowrap`}>
                      Operator Controls
                    </UnifiedCardTitle>
                    <UnifiedCardSubtitle className={`mb-0 ${CARDS_UNIFIED_TYPOGRAPHY.subtitle} whitespace-nowrap`}>
                      {phase === "incoming" ? "Incoming Call" : "Live Call Management"}
                    </UnifiedCardSubtitle>
                  </div>
                </div>
              </div>
              {/* Operator panel content */}
              <div className="flex-1 overflow-hidden">
                <OperatorControlsPanel
                  call={call}
                  operatorMessages={operatorMessages}
                  listenState={listenState}
                  onToggleListen={toggleListen}
                  operatorWebRTC={mockWebRTC as any}
                />
              </div>
            </UnifiedCard>
          </div>
        </div>
      )}

      {/* ── Footer status bar ──────────────────────────────── */}
      <footer className="border-t border-border bg-card shrink-0 h-8 flex items-center px-4 justify-between text-xs">
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">Call progress tracking active</span>
          <span className="font-semibold" style={{ color: agentColor }}>Live</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-muted-foreground">{call.transcript?.length || 0} turns</span>
          <span className="font-semibold capitalize" style={{ color: agentColor }}>
            {statusText}
          </span>
        </div>
      </footer>
    </div>
  );
};

export default CallHandlingDemoEmbed;
