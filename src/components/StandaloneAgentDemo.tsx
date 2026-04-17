import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { FullAgentShowcaseCard } from "@/components/FullAgentShowcaseCard";

interface StandaloneAgentDemoProps {
  /** Specific agent ID to show. If omitted, shows the top featured agent (Sophia). */
  agentId?: string;
  /** Fixed height for the container. Defaults to 600px. */
  height?: number | string;
}

/**
 * Self-contained 3-panel agent demo (Context | Chat | Insights).
 * Fetches agent data from Supabase and renders the full animated showcase.
 * Usable standalone on any page — no carousel or surrounding layout needed.
 */
export const StandaloneAgentDemo = ({ agentId, height = 600 }: StandaloneAgentDemoProps) => {
  const { data: agent, isLoading } = useQuery({
    queryKey: ["standalone-demo-agent", agentId],
    queryFn: async () => {
      let query = supabase
        .from("agents")
        .select("id, name, role, description, avatar_url, primary_color, secondary_color, glow_color, personality_traits");

      if (agentId) {
        query = query.eq("id", agentId).single();
      } else {
        // Default: top featured agent
        query = query
          .eq("is_featured", true)
          .order("feature_priority", { ascending: true, nullsFirst: false })
          .limit(1)
          .single();
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  if (isLoading || !agent) {
    return (
      <div
        className="w-full rounded-2xl bg-card/50 animate-pulse"
        style={{ height: typeof height === "number" ? `${height}px` : height }}
      />
    );
  }

  return (
    <div
      className="w-full"
      style={{ height: typeof height === "number" ? `${height}px` : height }}
    >
      <FullAgentShowcaseCard agent={agent} />
    </div>
  );
};

export default StandaloneAgentDemo;
