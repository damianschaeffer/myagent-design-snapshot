import { useState, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTheme } from "next-themes";
import { supabase } from "@/integrations/supabase/client";
import { User, Building2, PhoneMissed, Mail, Phone } from "lucide-react";
import ChatPanel from "@/components/chat/ChatPanel";
import DynamicContextPanel from "@/components/chat/DynamicContextPanel";
import { InsightPanelPreview } from "@/components/FullAgentShowcaseCard";
import type { Message } from "@/hooks/useVoiceChat";
import type { ContextFieldValue } from "@/types/contextPhases";

/**
 * /demo-embed — Scripted 3-panel demo with LIVE conversation + context capture.
 *
 * A single timeline drives all 3 panels simultaneously:
 *   - Chat: messages appear one by one (typewriter on agent, instant on caller)
 *   - Context: fields capture in sync with what the caller reveals
 *   - Insights: auto-cycling as before
 *
 * No nav, no footer. Designed for iframe embedding and video capture.
 *
 * Query params:
 *   ?agent=<agentId>  — Specific agent (default: Sophia)
 *   ?bg=transparent   — Transparent background
 *   ?speed=<ms>       — Message interval in ms (default: 2500)
 */

const DEFAULT_SOPHIA_ID = "b516aaab-99d8-457e-b2f4-ceef92222211";

// ─── Scripted conversation ───────────────────────────────────
// Each turn has the message + which context fields get captured AFTER this message appears
interface ScriptedTurn {
  role: "assistant" | "user";
  content: string;
  /** Field keys to capture after this message appears */
  captures?: string[];
}

const SCRIPT: ScriptedTurn[] = [
  {
    role: "assistant",
    content: "Thank you for calling! This is Sophia with MyAgent. How can I help you today?",
  },
  {
    role: "user",
    content: "Hi Sophia! My name is Jessica Miller. I'm looking to book a consultation.",
    captures: ["customer_name"],
  },
  {
    role: "assistant",
    content: "Hi Jessica! I'd love to help you with that. Can you tell me a bit about your business?",
  },
  {
    role: "user",
    content: "Sure! I run Style & Grace Salon. We have 4 stylists and we're missing about 10-15 calls a day during busy hours.",
    captures: ["business_name_industry", "primary_business_challenge"],
  },
  {
    role: "assistant",
    content: "That's significant — those missed calls are missed revenue. What's the best way to reach you so I can send over some information?",
  },
  {
    role: "user",
    content: "My email is jessica@stylegrace.com and my number is 555-234-8901. Mornings work best for me.",
    captures: ["customer_email", "customer_phone", "best_time_to_connect"],
  },
  {
    role: "assistant",
    content: "Perfect! I've got all your info. I'm scheduling a consultation for you and sending a confirmation to your email right now. Is there anything else I can help with?",
  },
  {
    role: "user",
    content: "No, that's great! I'm really impressed — I didn't expect this to be so easy.",
    captures: ["engagement_sentiment", "current_goals_priorities"],
  },
  {
    role: "assistant",
    content: "That's what we're here for, Jessica! You'll have a confirmation in your inbox shortly. Looking forward to helping Style & Grace never miss another call!",
  },
];

// Map field keys to their captured values (revealed during conversation)
const FIELD_VALUES: Record<string, string> = {
  customer_name: "Jessica Miller",
  customer_phone: "555-234-8901",
  customer_email: "jessica@stylegrace.com",
  business_name_industry: "Style & Grace Salon",
  primary_business_challenge: "Missing 10-15 calls/day",
  how_heard_about_you: "Google Search",
  best_time_to_connect: "Mornings",
  current_goals_priorities: "Stop missing calls",
  engagement_sentiment: "Positive — impressed",
};

// Context field definitions (all start empty, populate as conversation progresses)
const FIELD_DEFS: { key: string; label: string; icon: any }[] = [
  { key: "customer_name", label: "Your Name", icon: User },
  { key: "business_name_industry", label: "Business Type", icon: Building2 },
  { key: "primary_business_challenge", label: "Missed Calls", icon: PhoneMissed },
  { key: "customer_email", label: "Email", icon: Mail },
  { key: "customer_phone", label: "Phone", icon: Phone },
];

// ─── Timing ──────────────────────────────────────────────────
const DEFAULT_MSG_INTERVAL = 2500; // ms between messages
const PAUSE_BEFORE_LOOP = 5000; // ms pause after last message before restarting

// ─── Component ───────────────────────────────────────────────
const DemoEmbed = () => {
  const [params] = useSearchParams();
  const agentId = params.get("agent") || DEFAULT_SOPHIA_ID;
  const bgTransparent = params.get("bg") === "transparent";
  const msgInterval = parseInt(params.get("speed") || String(DEFAULT_MSG_INTERVAL), 10);
  const { resolvedTheme } = useTheme();

  // Fetch agent
  const { data: agent } = useQuery({
    queryKey: ["demo-embed-agent", agentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("agents")
        .select("id, name, role, description, avatar_url, primary_color, secondary_color, glow_color, personality_traits")
        .eq("id", agentId)
        .single();
      if (error) throw error;
      return data;
    },
  });

  // ── Timeline state ──
  const [visibleTurns, setVisibleTurns] = useState(0);

  // Drive the conversation forward on a timer
  useEffect(() => {
    const totalTurns = SCRIPT.length;
    const totalCycleMs = totalTurns * msgInterval + PAUSE_BEFORE_LOOP;

    const interval = setInterval(() => {
      setVisibleTurns((prev) => {
        if (prev >= totalTurns) return 0; // reset loop
        return prev + 1;
      });
    }, msgInterval);

    return () => clearInterval(interval);
  }, [msgInterval]);

  // ── Derive transcript from visible turns ──
  const transcript: Message[] = useMemo(() => {
    return SCRIPT.slice(0, visibleTurns).map((turn, i) => ({
      role: turn.role,
      content: turn.content,
      timestamp: new Date(Date.now() - (SCRIPT.length - i) * 3000),
    }));
  }, [visibleTurns]);

  // ── Derive captured fields from visible turns ──
  const capturedKeys = useMemo(() => {
    const keys = new Set<string>();
    SCRIPT.slice(0, visibleTurns).forEach((turn) => {
      turn.captures?.forEach((k) => keys.add(k));
    });
    return keys;
  }, [visibleTurns]);

  // Build context fields with current captured state
  const contextFields: ContextFieldValue[] = useMemo(() => {
    return FIELD_DEFS.map((f) => ({
      key: f.key,
      label: f.label,
      value: capturedKeys.has(f.key) ? (FIELD_VALUES[f.key] || null) : null,
      icon: f.icon,
    }));
  }, [capturedKeys]);

  // ── Agent data ──
  if (!agent) {
    return (
      <div
        className="w-full h-screen flex items-center justify-center"
        style={{ backgroundColor: bgTransparent ? "transparent" : "hsl(var(--background))" }}
      >
        <div className="w-12 h-12 rounded-full animate-pulse bg-primary/20" />
      </div>
    );
  }

  const agentColor = agent.primary_color || "#2563EB";
  const glowColor = agent.glow_color || agentColor;
  const secondaryColor = agent.secondary_color || agentColor;

  const chatAgent = {
    id: agent.id,
    name: agent.name,
    role: agent.role,
    avatar_url: agent.avatar_url || undefined,
    description: agent.description || undefined,
    primary_color: agent.primary_color || undefined,
    secondary_color: agent.secondary_color || undefined,
    glow_color: agent.glow_color || undefined,
    personality_traits: agent.personality_traits,
  };

  return (
    <div
      className="w-full h-screen overflow-hidden"
      style={{ backgroundColor: bgTransparent ? "transparent" : "hsl(var(--background))" }}
    >
      {/* 3-panel layout matching ChatInterface desktop */}
      <div
        className="flex w-full h-full gap-0 p-1 overflow-hidden bg-background"
        style={{
          border: `2px solid ${agentColor}30`,
          boxShadow: resolvedTheme === "dark"
            ? `0 0 40px ${glowColor}15, 0 20px 60px rgba(0,0,0,0.4)`
            : `0 10px 40px rgba(0,0,0,0.08)`,
        }}
      >
        {/* Context Panel — Left */}
        <div className="w-[29%] min-w-[280px] h-full shrink-0 pointer-events-none">
          <DynamicContextPanel
            currentPhase="demo"
            demoFields={contextFields}
            clientFields={[]}
            agentName={agent.name}
            agentColor={agentColor}
            secondaryColor={secondaryColor}
            glowColor={glowColor}
            hideScroll={false}
          />
        </div>

        {/* Chat Panel — Center */}
        <div className="flex-1 min-w-[300px] h-full pointer-events-none">
          <ChatPanel
            agent={chatAgent}
            previewMode={false}
            disableTypewriter={true}
            isConnected={false}
            transcript={transcript}
            onConnect={() => {}}
            onDisconnect={() => {}}
            onMinimize={() => {}}
          />
        </div>

        {/* Insight Panel — Right */}
        <div className="w-[29%] min-w-[280px] h-full shrink-0 pointer-events-none">
          <InsightPanelPreview
            agentColor={agentColor}
            glowColor={glowColor}
            displayMode="demo"
          />
        </div>
      </div>
    </div>
  );
};

export default DemoEmbed;
