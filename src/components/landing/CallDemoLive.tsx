import { useState, useEffect } from "react";
import {
  Phone, PhoneOff, CheckCircle, User, Mail, Building2, MessageSquare,
  Clock, Play, Pause, FileText, Sparkles, Target, Lightbulb, Brain,
  TrendingUp, AlertCircle, Headphones, BarChart3, Zap, Tag
} from "lucide-react";

/**
 * Call Handling Demo — MyLife landing page
 *
 * Shows what the customer GETS from MyAgent:
 *   Phase 1: Phone rings → Sophia picks up (2s)
 *   Phase 2: Live conversation flows in (8s)
 *   Phase 3: Post-call report with full intelligence (6s)
 *   Loop.
 *
 * Matches real PostCallReport + LiveConversationPanel design.
 */

const AGENT_COLOR = "#3B82F6";

const TRANSCRIPT = [
  { role: "agent" as const, text: "Thank you for calling! This is Sophia." },
  { role: "caller" as const, text: "Hi, I'd like to book a consultation." },
  { role: "agent" as const, text: "I'd love to help! Tell me about your business." },
  { role: "caller" as const, text: "We're a salon — we miss 10-15 calls a day." },
  { role: "agent" as const, text: "Let me get your email to send some info." },
  { role: "caller" as const, text: "Sure, it's jessica@stylegrace.com" },
];

const CAPTURED = [
  { icon: User, label: "Name", value: "Jessica Miller" },
  { icon: Phone, label: "Phone", value: "+1 (555) 234-8901" },
  { icon: Mail, label: "Email", value: "jessica@stylegrace.com" },
  { icon: MessageSquare, label: "Reason", value: "Book consultation" },
  { icon: Building2, label: "Business", value: "Style & Grace Salon" },
];

// Timing
const RING_DUR = 2;
const MSG_INTERVAL = 1.3;
const CONVO_END = RING_DUR + TRANSCRIPT.length * MSG_INTERVAL + 0.5;
const REPORT_DUR = 7;
const TOTAL = CONVO_END + REPORT_DUR;

type Phase = "ringing" | "conversation" | "report";

export default function CallDemoLive() {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const iv = setInterval(() => setTick(t => {
      const next = +(t + 0.1).toFixed(1);
      return next >= TOTAL ? 0 : next;
    }), 100);
    return () => clearInterval(iv);
  }, []);

  const phase: Phase =
    tick < RING_DUR ? "ringing" :
    tick < CONVO_END ? "conversation" : "report";

  const convoTick = phase === "conversation" ? tick - RING_DUR : 0;
  const visibleMsgs = phase === "ringing" ? 0 :
    phase === "report" ? TRANSCRIPT.length :
    Math.min(TRANSCRIPT.length, Math.floor(convoTick / MSG_INTERVAL) + 1);

  const elapsed = phase === "conversation" ? Math.floor(convoTick) :
    phase === "report" ? Math.floor(CONVO_END - RING_DUR) : 0;

  const reportTick = phase === "report" ? tick - CONVO_END : 0;

  const fmt = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;

  return (
    <div className="absolute inset-0 bg-[#0d1117] flex flex-col text-white overflow-hidden">

      {/* ─── Header ─── */}
      <div className="flex items-center gap-2.5 px-3.5 pt-11 pb-2 border-b border-white/[0.06]">
        <div className="relative flex-shrink-0">
          <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white"
            style={{ backgroundColor: AGENT_COLOR }}>S</div>
          <div className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[#0d1117] ${
            phase === "ringing" ? "bg-yellow-400 animate-pulse" :
            phase === "conversation" ? "bg-green-500" : "bg-gray-500"
          }`} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-xs font-semibold">Sophia</div>
          <div className="text-[9px] text-white/40">AI Voice Agent</div>
        </div>
        <span className="text-[10px] text-white/40 font-medium">
          {phase === "ringing" ? "Ringing..." : phase === "conversation" ? fmt(elapsed) : "Completed"}
        </span>
      </div>

      {/* ─── Content ─── */}
      <div className="flex-1 overflow-hidden flex flex-col">

        {/* ════ RINGING ════ */}
        {phase === "ringing" && (
          <div className="flex-1 flex flex-col items-center justify-center gap-3">
            <div className="relative">
              <div className="w-14 h-14 rounded-full bg-green-500/20 flex items-center justify-center">
                <Phone className="w-6 h-6 text-green-400" />
              </div>
              <div className="absolute inset-0 rounded-full border-2 border-green-400/30 animate-ping" />
            </div>
            <p className="text-sm font-medium">Incoming Call</p>
            <p className="text-[10px] text-white/50">Jessica Miller — +1 (555) 234-8901</p>
            <p className="text-[9px] text-white/30 mt-1">Sophia is answering...</p>
          </div>
        )}

        {/* ════ CONVERSATION ════ */}
        {phase === "conversation" && (
          <div className="flex-1 flex flex-col overflow-hidden animate-[fadeIn_0.3s_ease-out]">
            <div className="flex-1 px-3 py-2.5 space-y-2 overflow-hidden">
              {TRANSCRIPT.slice(0, visibleMsgs).map((msg, i) => (
                <div key={i} className={`flex gap-1.5 animate-[fadeIn_0.3s_ease-out] ${msg.role === "caller" ? "flex-row-reverse" : ""}`}>
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[8px] font-bold flex-shrink-0 ${
                    msg.role === "agent" ? "text-white" : "bg-white/20 text-white/70"
                  }`} style={msg.role === "agent" ? { backgroundColor: AGENT_COLOR } : undefined}>
                    {msg.role === "agent" ? "S" : "J"}
                  </div>
                  <div className={`max-w-[80%] rounded-lg px-2.5 py-1.5 text-[10px] leading-[1.4] ${
                    msg.role === "agent" ? "rounded-tl-sm" : "rounded-tr-sm bg-white/[0.06]"
                  }`} style={msg.role === "agent" ? { backgroundColor: AGENT_COLOR + "25", borderLeft: `2px solid ${AGENT_COLOR}` } : undefined}>
                    {msg.text}
                  </div>
                </div>
              ))}
              {visibleMsgs < TRANSCRIPT.length && (
                <div className="flex gap-1.5">
                  <div className="w-5 h-5 rounded-full flex items-center justify-center text-[8px] font-bold text-white flex-shrink-0"
                    style={{ backgroundColor: AGENT_COLOR }}>S</div>
                  <div className="flex gap-1 px-2.5 py-2 rounded-lg" style={{ backgroundColor: AGENT_COLOR + "25" }}>
                    <div className="w-1 h-1 rounded-full bg-white/30 animate-bounce" />
                    <div className="w-1 h-1 rounded-full bg-white/30 animate-bounce" style={{ animationDelay: "0.15s" }} />
                    <div className="w-1 h-1 rounded-full bg-white/30 animate-bounce" style={{ animationDelay: "0.3s" }} />
                  </div>
                </div>
              )}
            </div>
            {/* Live capture bar */}
            <div className="px-3 py-2 border-t border-white/[0.06] flex items-center justify-between">
              <span className="text-[9px] text-white/30">{visibleMsgs} turns</span>
              <span className="text-[9px] font-semibold" style={{ color: AGENT_COLOR }}>
                {visibleMsgs > 0 && TRANSCRIPT[visibleMsgs - 1]?.role === "agent" ? "Speaking" : "Listening"}
              </span>
            </div>
          </div>
        )}

        {/* ════ POST-CALL REPORT ════ */}
        {phase === "report" && (
          <div className="flex-1 overflow-hidden animate-[fadeIn_0.4s_ease-out]">
            <div className="px-3 py-3 space-y-2.5 overflow-y-auto h-full"
              style={{ transform: `translateY(${Math.max(0, 60 - reportTick * 20)}px)`, transition: 'transform 0.3s ease-out' }}>

              {/* Report header */}
              <div className="text-center pb-1">
                <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-1.5">
                  <CheckCircle className="w-5 h-5 text-green-400" />
                </div>
                <p className="text-xs font-bold">Post-Call Report</p>
                <p className="text-[9px] text-white/40">Jessica Miller • {fmt(Math.floor(CONVO_END - RING_DUR))}</p>
              </div>

              {/* Sentiment + Outcome pills */}
              <div className="flex gap-1.5 justify-center flex-wrap">
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[9px] font-medium bg-emerald-500/15 text-emerald-400">
                  <Sparkles className="w-2.5 h-2.5" />
                  Positive
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[9px] font-medium bg-emerald-500/15 text-emerald-400">
                  <Target className="w-2.5 h-2.5" />
                  Booked
                </span>
              </div>

              {/* Audio player bar */}
              {reportTick > 0.5 && (
                <div className="rounded-lg border border-white/[0.08] bg-white/[0.03] p-2 animate-[fadeIn_0.3s_ease-out]">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full flex items-center justify-center" style={{ backgroundColor: AGENT_COLOR }}>
                      <Headphones className="w-3.5 h-3.5 text-white" />
                    </div>
                    <div className="flex-1">
                      <div className="text-[9px] font-medium text-white/80">Call Recording</div>
                      <div className="flex items-center gap-2 mt-1">
                        <Play className="w-3 h-3 text-white/50" />
                        <div className="flex-1 h-1 rounded-full bg-white/10 overflow-hidden">
                          <div className="h-full rounded-full bg-blue-500" style={{ width: `${Math.min(100, reportTick * 15)}%`, transition: 'width 0.1s' }} />
                        </div>
                        <span className="text-[8px] text-white/30 tabular-nums">{fmt(Math.floor(CONVO_END - RING_DUR))}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Captured data */}
              {reportTick > 1 && (
                <div className="rounded-lg border border-white/[0.08] bg-white/[0.03] p-2 space-y-1 animate-[fadeIn_0.3s_ease-out]">
                  <div className="flex items-center gap-1.5 mb-1">
                    <div className="w-5 h-5 rounded flex items-center justify-center" style={{ backgroundColor: AGENT_COLOR }}>
                      <User className="w-3 h-3 text-white" />
                    </div>
                    <span className="text-[9px] font-semibold text-white/80">Captured Data</span>
                  </div>
                  {CAPTURED.map(({ icon: Icon, label, value }) => (
                    <div key={label} className="flex items-center gap-2 px-1 py-0.5">
                      <Icon className="w-3 h-3 text-white/30 flex-shrink-0" />
                      <span className="text-[8px] text-white/40 w-12">{label}</span>
                      <span className="text-[9px] text-white/80 flex-1 truncate">{value}</span>
                      <CheckCircle className="w-2.5 h-2.5 text-green-400 flex-shrink-0" />
                    </div>
                  ))}
                </div>
              )}

              {/* AI Summary */}
              {reportTick > 2 && (
                <div className="rounded-lg border border-white/[0.08] bg-white/[0.03] p-2 animate-[fadeIn_0.3s_ease-out]">
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <div className="w-5 h-5 rounded flex items-center justify-center" style={{ backgroundColor: "#6366F1" }}>
                      <Brain className="w-3 h-3 text-white" />
                    </div>
                    <span className="text-[9px] font-semibold text-white/80">AI Summary</span>
                  </div>
                  <p className="text-[9px] text-white/60 leading-[1.5]">
                    Jessica owns a 4-stylist salon missing 10-15 calls/day. Interested in consultation to solve missed call problem. High buying intent — provided email unprompted. Recommended for Foundation tier.
                  </p>
                </div>
              )}

              {/* Items Learned */}
              {reportTick > 3 && (
                <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-2 animate-[fadeIn_0.3s_ease-out]">
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <div className="w-5 h-5 rounded flex items-center justify-center bg-emerald-500">
                      <Lightbulb className="w-3 h-3 text-white" />
                    </div>
                    <span className="text-[9px] font-semibold text-white/80">Items Learned</span>
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-start gap-1.5">
                      <Zap className="w-3 h-3 text-emerald-400 mt-0.5 flex-shrink-0" />
                      <p className="text-[9px] text-white/60 leading-[1.4]">Caller volunteers email when value is clear — skip form requirement</p>
                    </div>
                    <div className="flex items-start gap-1.5">
                      <TrendingUp className="w-3 h-3 text-emerald-400 mt-0.5 flex-shrink-0" />
                      <p className="text-[9px] text-white/60 leading-[1.4]">Multi-stylist salons = high missed-call pain point — prioritize this vertical</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
