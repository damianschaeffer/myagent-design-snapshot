import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { CallContextPanel } from "@/components/call-handling/CallContextPanel";
import { LiveConversationPanel } from "@/components/call-handling/LiveConversationPanel";
import { OperatorControlsPanel } from "@/components/call-handling/OperatorControlsPanel";
import { PostCallReport } from "@/components/call-handling/PostCallReport";
import { Phone, PhoneIncoming, PhoneCall, PhoneOff, ChevronDown, MessageSquare, FileText, Sliders, Clock } from "lucide-react";
import { useOperatorWebRTC, type OperatorWebRTCState } from "@/hooks/useOperatorWebRTC";
import { toast } from "@/hooks/use-toast";

export interface CallData {
  id: string;
  agent_id: string;
  provider_call_sid: string | null;
  session_id: string | null;
  caller_phone: string | null;
  caller_name: string | null;
  caller_reason: string | null;
  caller_email: string | null;
  status: string;
  direction: string;
  forwarded_to: string | null;
  recording_url: string | null;
  recording_duration_seconds: number | null;
  transcript: any[];
  ai_summary: string | null;
  captured_data: Record<string, any>;
  conference_id: string | null;
  disposition: string | null;
  started_at: string;
  answered_at: string | null;
  ended_at: string | null;
  duration_seconds: number | null;
  agent?: { name: string; avatar_url: string | null; primary_color: string | null; operator_notify_phone: string | null };
}

export interface OperatorMessage {
  id: string;
  call_id: string;
  message: string;
  sent_by: string;
  acknowledged: boolean;
  created_at: string;
}

// ─── Demo Mode ──────────────────────────────────────────────
type DemoState = 'incoming' | 'in-progress' | 'post-call';

const DEMO_STATES: { key: DemoState; label: string; icon: typeof Phone }[] = [
  { key: 'incoming', label: 'Incoming', icon: PhoneIncoming },
  { key: 'in-progress', label: 'In Progress', icon: PhoneCall },
  { key: 'post-call', label: 'Post-Call', icon: PhoneOff },
];

function buildMockCalls(agent: { name: string; avatar_url: string | null; primary_color: string | null }): Record<DemoState, CallData> {
  const base = { agent_id: 'demo-agent', direction: 'inbound' as const, forwarded_to: null, recording_url: null, recording_duration_seconds: null, disposition: null, agent };

  return {
    'incoming': {
      ...base, id: 'demo-incoming', provider_call_sid: 'CA_demo', session_id: null,
      caller_phone: '+1 (555) 234-8901', caller_name: null, caller_reason: null, caller_email: null,
      status: 'ringing', transcript: [], ai_summary: null, captured_data: {},
      started_at: new Date().toISOString(), answered_at: null, ended_at: null, duration_seconds: null,
    },
    'in-progress': {
      ...base, id: 'demo-active', provider_call_sid: 'CA_demo_active', session_id: 'sess_demo',
      caller_phone: '+1 (555) 234-8901', caller_name: 'Jessica Miller',
      caller_reason: 'Interested in booking a consultation', caller_email: 'jessica.m@gmail.com',
      status: 'in-progress', ai_summary: null,
      transcript: [
        { role: 'agent', text: `Thank you for calling! This is ${agent.name}. How can I help you today?`, timestamp: new Date(Date.now() - 180000).toISOString() },
        { role: 'caller', text: `Hi ${agent.name}, my name is Jessica. I'm looking to book a consultation.`, timestamp: new Date(Date.now() - 160000).toISOString() },
        { role: 'agent', text: "I'd be happy to help! Can you tell me a bit about your business?", timestamp: new Date(Date.now() - 140000).toISOString() },
        { role: 'caller', text: "We have 4 stylists and miss about 10-15 calls a day during busy hours.", timestamp: new Date(Date.now() - 120000).toISOString() },
        { role: 'agent', text: "That's significant — let me get your email so I can send some information.", timestamp: new Date(Date.now() - 100000).toISOString() },
      ],
      captured_data: { business_name: 'Style & Grace Salon', team_size: '4 stylists', missed_calls_daily: '10-15' },
      started_at: new Date(Date.now() - 200000).toISOString(),
      answered_at: new Date(Date.now() - 190000).toISOString(),
      ended_at: null, duration_seconds: null,
    },
    'post-call': {
      ...base, id: 'demo-done', provider_call_sid: 'CA_demo_done', session_id: 'sess_demo_done',
      caller_phone: '+1 (555) 234-8901', caller_name: 'Jessica Miller',
      caller_reason: 'Booking consultation', caller_email: 'jessica.m@gmail.com',
      status: 'completed',
      transcript: [
        { role: 'agent', text: `Thank you for calling! This is ${agent.name}. How can I help you today?`, timestamp: new Date(Date.now() - 300000).toISOString() },
        { role: 'caller', text: "I'm looking to book a consultation for my hair salon.", timestamp: new Date(Date.now() - 280000).toISOString() },
        { role: 'agent', text: "I'd love to help! How many stylists do you have?", timestamp: new Date(Date.now() - 260000).toISOString() },
        { role: 'caller', text: "4 stylists, and we miss 10-15 calls a day.", timestamp: new Date(Date.now() - 240000).toISOString() },
        { role: 'agent', text: "I've scheduled your consultation for Thursday at 2 PM. You'll get a confirmation shortly!", timestamp: new Date(Date.now() - 140000).toISOString() },
        { role: 'caller', text: "Thank you so much!", timestamp: new Date(Date.now() - 120000).toISOString() },
      ],
      ai_summary: "Jessica Miller from Style & Grace Salon called about missed calls (10-15/day). Consultation scheduled for Thursday 2 PM. High-intent lead.",
      captured_data: { business_name: 'Style & Grace Salon', team_size: '4 stylists', missed_calls_daily: '10-15', appointment: 'Thursday 2:00 PM', lead_quality: 'High Intent' },
      started_at: new Date(Date.now() - 310000).toISOString(),
      answered_at: new Date(Date.now() - 300000).toISOString(),
      ended_at: new Date(Date.now() - 63000).toISOString(),
      duration_seconds: 247, recording_url: 'https://example.com/recording.mp3', recording_duration_seconds: 247,
      disposition: 'Qualified Lead',
    },
  };
}

const MOCK_OPERATOR_MESSAGES: Record<DemoState, OperatorMessage[]> = {
  'incoming': [],
  'in-progress': [
    { id: 'msg-1', call_id: 'demo-active', message: 'Ask for their email address', sent_by: 'operator', acknowledged: true, created_at: new Date(Date.now() - 90000).toISOString() },
    { id: 'msg-2', call_id: 'demo-active', message: 'Mention the Thursday opening', sent_by: 'operator', acknowledged: false, created_at: new Date(Date.now() - 30000).toISOString() },
  ],
  'post-call': [
    { id: 'msg-1', call_id: 'demo-done', message: 'Ask for their email address', sent_by: 'operator', acknowledged: true, created_at: new Date(Date.now() - 200000).toISOString() },
    { id: 'msg-2', call_id: 'demo-done', message: 'Mention the Thursday opening', sent_by: 'operator', acknowledged: true, created_at: new Date(Date.now() - 150000).toISOString() },
  ],
};

// ─── Mobile Panel Tabs ──────────────────────────────────────
type MobileTab = 'conversation' | 'context' | 'operator';

// ─── Component ──────────────────────────────────────────────
const CallHandling = () => {
  const [searchParams] = useSearchParams();
  const preselectedSessionId = searchParams.get('session');
  const startInLiveMode = searchParams.get('live') === '1';
  // When loaded inside an iframe from the user dashboard, ?embedded=1 hides
  // the page chrome (header + mode toggles) so only the 3-panel call UI shows.
  // Zero changes to call logic, WebRTC, or realtime subscriptions — purely chrome.
  const isEmbedded = searchParams.get('embedded') === '1';

  // Embedded-mode session bootstrap: the parent frame passes the access
  // token via URL hash fragment (#at=...&rt=...). Never sent to the server,
  // never logged. We restore the session once on mount then strip the hash
  // from history so it doesn't persist in back/forward navigation.
  const [embeddedSessionReady, setEmbeddedSessionReady] = useState(!isEmbedded);
  useEffect(() => {
    if (!isEmbedded) return;
    let cancelled = false;
    (async () => {
      try {
        const hash = window.location.hash.slice(1);
        if (hash) {
          const params = new URLSearchParams(hash);
          const at = params.get('at');
          const rt = params.get('rt');
          if (at && rt) {
            await supabase.auth.setSession({ access_token: at, refresh_token: rt });
            // Strip hash so tokens don't persist in history
            window.history.replaceState(null, '', window.location.pathname + window.location.search);
          }
        }
      } catch (err) {
        console.error('[CallHandling embedded] session bootstrap failed:', err);
      }
      if (!cancelled) setEmbeddedSessionReady(true);
    })();
    return () => { cancelled = true; };
  }, [isEmbedded]);

  const [demoState, setDemoState] = useState<DemoState>('in-progress');
  const [isLiveMode, setIsLiveMode] = useState(startInLiveMode);
  const [mobileTab, setMobileTab] = useState<MobileTab>('operator');

  // ─── Swipe gesture for mobile tabs ───────────────────────
  const MOBILE_TAB_ORDER: MobileTab[] = ['conversation', 'context', 'operator'];
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  }, []);

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = e.changedTouches[0].clientY - touchStartY.current;
    touchStartX.current = null;
    touchStartY.current = null;

    // Only trigger if horizontal swipe > 50px and more horizontal than vertical
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy)) return;

    const currentIdx = MOBILE_TAB_ORDER.indexOf(mobileTab);
    if (dx < 0 && currentIdx < MOBILE_TAB_ORDER.length - 1) {
      setMobileTab(MOBILE_TAB_ORDER[currentIdx + 1]);
    } else if (dx > 0 && currentIdx > 0) {
      setMobileTab(MOBILE_TAB_ORDER[currentIdx - 1]);
    }
  }, [mobileTab]);

  // Real agent data from DB
  const [realAgent, setRealAgent] = useState<{ name: string; avatar_url: string | null; primary_color: string | null } | null>(null);

  // Live mode state
  const [calls, setCalls] = useState<CallData[]>([]);
  const [activeCall, setActiveCall] = useState<CallData | null>(null);
  const [operatorMessages, setOperatorMessages] = useState<OperatorMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // ── Operator WebRTC: conference-based Live Listen + Take Over ──
  const operatorWebRTC = useOperatorWebRTC();

  // Map WebRTC state to the legacy ListenState for UI compatibility
  type ListenState = 'muted' | 'connecting' | 'listening';
  const listenState: ListenState = (() => {
    switch (operatorWebRTC.state) {
      case 'monitoring':
      case 'live':
        return 'listening';
      case 'connecting':
      case 'calling':
      case 'joining':
      case 'taking-over':
        return 'connecting';
      default:
        return 'muted';
    }
  })();

  // Initialize WebRTC client on demand — NOT auto-init on page load.
  // The user must click Listen or Take Over to trigger initialization.
  // This avoids unnecessary token fetches and error noise when not logged in.

  const toggleListen = useCallback(async (sessionId: string) => {
    if (!activeCall) return;

    if (operatorWebRTC.state === 'monitoring' || operatorWebRTC.state === 'live') {
      operatorWebRTC.disconnect();
    } else if (operatorWebRTC.state === 'disconnected' || operatorWebRTC.state === 'ready' || operatorWebRTC.state === 'error') {
      // Single click: initialize + connect + join conference
      operatorWebRTC.startListening(activeCall.id);
    }
    // If connecting/joining, ignore clicks (already in progress)
  }, [activeCall, operatorWebRTC.state]);

  // Disconnect WebRTC when active call changes or ends
  useEffect(() => {
    const callActive = activeCall && ['ringing', 'in-progress', 'on-hold', 'agent-active', 'operator-active'].includes(activeCall.status);
    if (!callActive && (operatorWebRTC.state === 'monitoring' || operatorWebRTC.state === 'live')) {
      operatorWebRTC.disconnect();
    }
  }, [activeCall?.status, activeCall?.id]);

  // Fetch real agent from client_agents (user's configured agent identity)
  useEffect(() => {
    const fetchAgent = async () => {
      const { data } = await supabase
        .from('client_agents')
        .select('agent_name, client_preferences')
        .order('last_interaction', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (data) {
        const prefs = (data.client_preferences || {}) as Record<string, any>;
        setRealAgent({
          name: data.agent_name || 'Agent',
          avatar_url: prefs.avatarUrl || null,
          primary_color: prefs.primaryColor || '#4F46E5',
        });
      }
    };
    fetchAgent();
  }, []);

  // Demo mode computed values (uses real agent or fallback)
  const demoAgent = realAgent || { name: 'Agent', avatar_url: null, primary_color: '#4F46E5' };
  const mockCalls = buildMockCalls(demoAgent);
  const demoCall = mockCalls[demoState];
  const demoMessages = MOCK_OPERATOR_MESSAGES[demoState];

  // Determine which data to display
  const displayCall = isLiveMode ? activeCall : demoCall;
  const displayMessages = isLiveMode ? operatorMessages : demoMessages;

  // Live mode: fetch calls
  useEffect(() => {
    if (!isLiveMode) return;
    setIsLoading(true);
    const fetchCalls = async () => {
      const { data, error } = await supabase
        .from('calls')
        .select('*, agent:agents(name, avatar_url, primary_color, operator_notify_phone)')
        .order('created_at', { ascending: false })
        .limit(20);

      if (!error && data) {
        const mapped = data.map((c: any) => ({
          ...c,
          transcript: c.transcript || [],
          captured_data: c.captured_data || {},
        }));
        setCalls(mapped);
        const preselected = preselectedSessionId
          ? mapped.find((c: CallData) => c.session_id === preselectedSessionId)
          : null;
        const active = preselected || mapped.find((c: CallData) => ['ringing', 'in-progress', 'on-hold', 'agent-active', 'operator-active'].includes(c.status));
        if (active) setActiveCall(active);
        else if (mapped.length > 0) setActiveCall(mapped[0]);
      }
      setIsLoading(false);
    };
    fetchCalls();
  }, [isLiveMode, preselectedSessionId]);

  // Live mode: realtime subscription
  useEffect(() => {
    if (!isLiveMode) return;
    const channel = supabase
      .channel('calls-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'calls' }, async (payload) => {
        if (payload.eventType === 'INSERT') {
          const newCall = { ...payload.new, transcript: payload.new.transcript || [], captured_data: payload.new.captured_data || {} } as CallData;
          // Realtime INSERT doesn't include joined agent data — fetch it
          if (newCall.agent_id && !newCall.agent) {
            const { data: agentData } = await supabase
              .from('agents')
              .select('name, avatar_url, primary_color, operator_notify_phone')
              .eq('id', newCall.agent_id)
              .maybeSingle();
            if (agentData) newCall.agent = agentData;
          }
          setCalls(prev => [newCall, ...prev]);
          if (newCall.status === 'ringing') setActiveCall(newCall);
        } else if (payload.eventType === 'UPDATE') {
          const updated = { ...payload.new, transcript: payload.new.transcript || [], captured_data: payload.new.captured_data || {} } as CallData;
          // Merge: keep existing agent data (not in Realtime payload), overlay with updated fields
          setCalls(prev => prev.map(c => c.id === updated.id ? { ...c, ...updated } : c));
          if (activeCall?.id === updated.id) setActiveCall(prev => prev ? { ...prev, ...updated } : updated);
        }
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [isLiveMode, activeCall?.id]);

  // Live mode: operator messages
  useEffect(() => {
    if (!isLiveMode || !activeCall) return;
    const fetchMessages = async () => {
      const { data } = await supabase
        .from('call_operator_messages')
        .select('*')
        .eq('call_id', activeCall.id)
        .order('created_at', { ascending: true });
      if (data) setOperatorMessages(data);
    };
    fetchMessages();
    const channel = supabase
      .channel('operator-messages')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'call_operator_messages', filter: `call_id=eq.${activeCall.id}` }, (payload) => {
        setOperatorMessages(prev => [...prev, payload.new as OperatorMessage]);
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [isLiveMode, activeCall?.id]);

  const isCallActive = displayCall && ['ringing', 'in-progress', 'on-hold', 'forwarding', 'agent-active', 'operator-active'].includes(displayCall.status);
  const isCallEnded = displayCall && ['completed', 'failed', 'no-answer'].includes(displayCall.status);
  const agentColor = displayCall?.agent?.primary_color || demoAgent.primary_color || '#4F46E5';

  const MOBILE_TABS: { key: MobileTab; label: string; icon: typeof MessageSquare }[] = [
    { key: 'conversation', label: 'Conversation', icon: MessageSquare },
    { key: 'operator', label: 'Controls', icon: Sliders },
    { key: 'context', label: 'Context', icon: FileText },
  ];

  // Sentiment for header (mirrors OperatorControlsPanel logic)
  const headerSentiment = useMemo(() => {
    const transcript = displayCall?.transcript;
    if (!transcript || transcript.length === 0) return { label: 'Neutral', emoji: '😐', color: '#F59E0B' };
    const callerMsgs = transcript.filter((t: any) => t.role === 'caller').map((t: any) => t.text?.toLowerCase() || '').join(' ');
    const pos = ['great','thank','perfect','love','wonderful','amazing','happy','interested','excited','appreciate','helpful','awesome','fantastic'].filter(w => callerMsgs.includes(w)).length;
    const neg = ['frustrated','angry','annoyed','terrible','horrible','hate','worst','disappointed','unacceptable','ridiculous','complaint','problem','issue'].filter(w => callerMsgs.includes(w)).length;
    const score = Math.min(100, Math.max(0, 50 + (pos * 12) - (neg * 15)));
    if (score >= 65) return { label: 'Positive', emoji: '😊', color: '#22C55E' };
    if (score <= 35) return { label: 'Frustrated', emoji: '😤', color: '#EF4444' };
    return { label: 'Neutral', emoji: '😐', color: '#F59E0B' };
  }, [displayCall?.transcript]);

  // In embedded mode, block render until the session is restored from hash
  if (isEmbedded && !embeddedSessionReady) {
    return (
      <div className="h-screen flex items-center justify-center bg-background text-muted-foreground text-sm">
        Loading…
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-background overflow-hidden">
      {/* ── Header (hidden in embedded mode) ──────────────── */}
      {!isEmbedded && (
      <header className="border-b border-border bg-card shrink-0">
        {/* Top bar */}
        <div className="h-12 md:h-14 flex items-center justify-between px-3 md:px-4">
          {/* Desktop: standard left-aligned header */}
          <div className="hidden md:flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: `${agentColor}20` }}>
              <Phone className="w-4 h-4" style={{ color: agentColor }} />
            </div>
            <span className="font-semibold text-foreground text-sm truncate">Call Handling</span>
            {displayCall && (
              <div className="flex items-center gap-2 ml-2 pl-2 border-l border-border">
                <div className={`w-2 h-2 rounded-full shrink-0 ${
                  displayCall.status === 'ringing' ? 'bg-yellow-400 animate-pulse' :
                  displayCall.status === 'agent-active' || displayCall.status === 'in-progress' ? 'bg-green-400 animate-pulse' :
                  displayCall.status === 'operator-active' ? 'bg-emerald-400 animate-pulse' :
                  'bg-muted-foreground'
                }`} />
                <span className="text-xs text-muted-foreground capitalize">{displayCall.status.replace('-', ' ')}</span>
                {displayCall.agent?.name && (
                  <span className="text-xs text-muted-foreground">→ {displayCall.agent.name}</span>
                )}
              </div>
            )}
          </div>

          {/* Mobile: 3-column header — clock | title | sentiment */}
          <div className="flex md:hidden items-center justify-between w-full">
            {/* Left: Duration */}
            <div className="flex items-center gap-1.5 text-sm">
              {displayCall?.answered_at && ['in-progress', 'on-hold', 'agent-active', 'operator-active'].includes(displayCall.status) ? (
                <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md border border-border/50">
                  <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                  <span className="tabular-nums font-semibold text-foreground">
                    <CallTimerHeader startTime={displayCall.answered_at} />
                  </span>
                </div>
              ) : (
                <span className="text-muted-foreground">&nbsp;</span>
              )}
            </div>

            {/* Center: Title */}
            <div className="flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5" style={{ color: agentColor }} />
              <span className="font-semibold text-foreground text-sm">Call Handling</span>
            </div>

            {/* Right: Sentiment */}
            <div className="flex items-center justify-end gap-1.5 text-sm">
              {displayCall && ['in-progress', 'on-hold', 'agent-active', 'operator-active'].includes(displayCall.status) ? (
                <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md border border-border/50">
                  <span>{headerSentiment.emoji}</span>
                  <span className="font-semibold" style={{ color: headerSentiment.color }}>
                    {headerSentiment.label}
                  </span>
                </div>
              ) : (
                <span className="text-muted-foreground">&nbsp;</span>
              )}
            </div>
          </div>

          {/* Mode toggle — hidden on mobile, defaults to live */}
          <div className="hidden md:flex items-center gap-1.5">
            <button
              onClick={() => setIsLiveMode(false)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                !isLiveMode ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'
              }`}
            >
              Preview
            </button>
            <button
              onClick={() => setIsLiveMode(true)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                isLiveMode ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'
              }`}
            >
              Live
            </button>
          </div>
        </div>

        {/* Demo state switcher — desktop only, preview mode only */}
        {!isLiveMode && (
          <div className="hidden md:flex px-4 pb-3 items-center gap-2">
            <span className="text-[11px] text-muted-foreground font-medium mr-1">State:</span>
            {DEMO_STATES.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setDemoState(key)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                  demoState === key
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'bg-muted text-muted-foreground hover:text-foreground'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>
        )}

        {/* Mobile tab bar — only when there's an active/demo call */}
        {displayCall && !isCallEnded && (
          <div className="flex md:hidden border-t border-border bg-card/80">
            {MOBILE_TABS.map((tab, i) => {
              const Icon = tab.icon;
              const isActiveTab = mobileTab === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => setMobileTab(tab.key)}
                  className={`flex-1 flex items-center justify-center gap-2 py-3 text-sm font-semibold transition-all relative ${
                    isActiveTab
                      ? 'text-foreground'
                      : 'text-muted-foreground/60 hover:text-muted-foreground'
                  }`}
                >
                  <Icon className={`w-4 h-4 transition-transform ${isActiveTab ? 'scale-110' : ''}`} style={isActiveTab ? { color: agentColor } : undefined} />
                  <span>{tab.label}</span>
                  {/* Active indicator bar */}
                  {isActiveTab && (
                    <span
                      className="absolute bottom-0 left-[15%] right-[15%] h-[3px] rounded-full"
                      style={{ backgroundColor: agentColor }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </header>
      )}

      {/* ── Main content ──────────────────────────────────── */}
      {!displayCall ? (
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="text-center space-y-4">
            <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-muted flex items-center justify-center mx-auto">
              <Phone className="w-8 h-8 md:w-10 md:h-10 text-muted-foreground" />
            </div>
            <h2 className="text-lg md:text-xl font-semibold text-foreground">
              {isLiveMode ? 'Waiting for calls...' : 'Loading...'}
            </h2>
            <p className="text-muted-foreground text-sm max-w-md">
              {isLiveMode
                ? 'When a call comes in through Twilio, it will appear here automatically.'
                : 'Loading agent data...'}
            </p>
          </div>
        </div>
      ) : isCallEnded ? (
        <PostCallReport call={displayCall} />
      ) : (
        <>
          {/* Desktop: 3-column layout */}
          <div className="hidden md:grid flex-1 grid-cols-[320px_1fr_320px] gap-0 overflow-hidden">
            <CallContextPanel call={displayCall} />
            <LiveConversationPanel call={displayCall} />
            <OperatorControlsPanel call={displayCall} operatorMessages={displayMessages} listenState={listenState} onToggleListen={toggleListen} operatorWebRTC={operatorWebRTC} />
          </div>

          {/* Mobile: Tab-based single panel with swipe gestures */}
          <div
            className="flex md:hidden flex-1 overflow-hidden"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            {mobileTab === 'conversation' && <LiveConversationPanel call={displayCall} />}
            {mobileTab === 'context' && <CallContextPanel call={displayCall} />}
            {mobileTab === 'operator' && <OperatorControlsPanel call={displayCall} operatorMessages={displayMessages} listenState={listenState} onToggleListen={toggleListen} operatorWebRTC={operatorWebRTC} />}
          </div>
        </>
      )}
    </div>
  );
};

// Simple timer for the header bar
const CallTimerHeader = ({ startTime }: { startTime: string }) => {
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

export default CallHandling;
