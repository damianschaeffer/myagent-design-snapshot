import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import ChatPanel from "@/components/chat/ChatPanel";

/**
 * /widget-player — Full-screen chat widget demo player.
 *
 * Renders the REAL ChatPanel in previewMode with kinetic demo data
 * (typewriter greeting, agent avatar, styled bubbles, call button).
 * No nav, no footer, no chrome. Just the chat widget filling the viewport.
 *
 * Use cases:
 *   - Embed in prospect websites via iframe
 *   - Drop into landing pages for live product demos
 *   - Prospect offer engine: show their site WITH our widget
 *
 * Query params:
 *   ?agent=<agentId>  — Specific agent (default: top featured / Sophia)
 *   ?bg=transparent   — Transparent background for overlay embedding
 *   ?border=false     — Hide border/shadow for seamless embedding
 */

const DEFAULT_SOPHIA_ID = "b516aaab-99d8-457e-b2f4-ceef92222211";

const WidgetPlayer = () => {
  const [params] = useSearchParams();
  const agentId = params.get("agent") || DEFAULT_SOPHIA_ID;
  const bgTransparent = params.get("bg") === "transparent";
  const hideBorder = params.get("border") === "false";

  const { data: agent, isLoading } = useQuery({
    queryKey: ["widget-player-agent", agentId],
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

  if (isLoading || !agent) {
    return (
      <div
        className="w-full h-screen flex items-center justify-center"
        style={{ backgroundColor: bgTransparent ? "transparent" : "hsl(var(--background))" }}
      >
        <div className="w-12 h-12 rounded-full animate-pulse" style={{ backgroundColor: "#2563EB33" }} />
      </div>
    );
  }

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

  const agentColor = agent.primary_color || "#2563EB";

  return (
    <div
      className="w-full h-screen overflow-hidden"
      style={{ backgroundColor: bgTransparent ? "transparent" : "hsl(var(--background))" }}
    >
      <div
        className={`w-full h-full ${hideBorder ? "" : "rounded-2xl overflow-hidden"}`}
        style={hideBorder ? undefined : {
          border: `2px solid ${agentColor}30`,
          boxShadow: `0 0 40px ${agentColor}15, 0 20px 60px rgba(0,0,0,0.4)`,
        }}
      >
        <ChatPanel
          agent={chatAgent}
          previewMode={true}
          isConnected={false}
          transcript={[]}
          onConnect={() => {}}
          onDisconnect={() => {}}
          onMinimize={() => {}}
        />
      </div>
    </div>
  );
};

export default WidgetPlayer;
