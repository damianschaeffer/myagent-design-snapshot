import { useState, useEffect, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

interface BusinessPageChatWidgetProps {
  agentId: string;
  businessName: string;
  /** Primary brand color from business_pages (propagated to the iframe) */
  brandColor?: string;
}

/**
 * Floating chat widget on /site/{slug}.
 *
 * Structure: a single iframe rendering the existing MyAgent chat UI in embed
 * mode. Theme + brand color are passed as URL params so ChatInterface can
 * adapt its dark/light mode and accent color to match the business page.
 *
 * NOTE: intentionally does NOT build a custom greeting card/voice CTA outside
 * the iframe — that work belongs inside ChatInterface so it uses the MyAgent
 * design system (shadcn/ui, Tailwind, Poppins, next-themes). See
 * `feedback_ui_quality_standard.md`.
 */
export default function BusinessPageChatWidget({
  agentId,
  businessName,
  brandColor,
}: BusinessPageChatWidgetProps) {
  const [open, setOpen] = useState(false);

  const { data: agent } = useQuery({
    queryKey: ["bp-chat-agent", agentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("agents")
        .select("name, avatar_url, primary_color")
        .eq("id", agentId)
        .single();
      if (error) throw error;
      return data;
    },
  });

  const handleMessage = useCallback((e: MessageEvent) => {
    if (e.data?.type === "myagent-minimize-chat") setOpen(false);
  }, []);

  useEffect(() => {
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [handleMessage]);

  const accentColor = brandColor || agent?.primary_color || "#2563EB";

  // Detect the BusinessPage's current theme so the iframe matches
  const parentTheme =
    typeof document !== "undefined" && document.querySelector(".bp-root.bp-light")
      ? "light"
      : "dark";

  const chatUrl = new URL(`https://get-myagent.com/chat/${agentId}`);
  chatUrl.searchParams.set("embed", "true");
  chatUrl.searchParams.set("theme", parentTheme);
  chatUrl.searchParams.set("brand_color", accentColor);

  return (
    <>
      {/* Launcher button */}
      <button
        className="bp-chat-btn"
        onClick={() => setOpen(true)}
        aria-label={`Chat with ${agent?.name || businessName}`}
        style={{
          display: open ? "none" : "flex",
          background: agent?.avatar_url
            ? `url(${agent.avatar_url}) center/cover no-repeat`
            : `linear-gradient(135deg, ${accentColor}, ${accentColor}cc)`,
          boxShadow: `0 4px 20px ${accentColor}55`,
          ["--bp-widget-accent" as any]: accentColor,
        }}
      >
        {!agent?.avatar_url && (
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
        )}
      </button>

      {/* Floating panel — bottom-right, NOT full-height drawer */}
      <div
        className={`bp-chat-panel ${open ? "open" : ""}`}
        style={{ ["--bp-widget-accent" as any]: accentColor }}
        role="dialog"
        aria-hidden={!open}
      >
        <button
          className="bp-chat-minimize"
          onClick={() => setOpen(false)}
          aria-label="Minimize chat"
          type="button"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
        {open && (
          <iframe
            className="bp-chat-iframe"
            src={chatUrl.toString()}
            title={`Chat with ${agent?.name || businessName}`}
            allow="microphone; camera; autoplay; clipboard-write"
          />
        )}
      </div>
    </>
  );
}
