import { useState, useEffect, useCallback } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

/**
 * /demo/:slug — Prospect demo with docked chat panel.
 *
 * Site HTML rendered via srcdoc (left side).
 * Chat panel rendered as a sibling iframe (right side, not nested in srcdoc).
 * The site's widget button sends a postMessage to open/close the panel.
 */
const SUPABASE_URL = "https://mpbiwfisywymkdjlwivg.supabase.co";

const ProspectDemo = () => {
  const { slug } = useParams<{ slug: string }>();
  const [html, setHtml] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [agentId, setAgentId] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;

    const fetchSite = async () => {
      const { data } = supabase.storage
        .from("client-sites")
        .getPublicUrl(`${slug}/index.html`);

      if (!data?.publicUrl) {
        setError("Site not found");
        return;
      }

      try {
        const resp = await fetch(`${data.publicUrl}?t=${Date.now()}`);
        if (!resp.ok) {
          setError(`Site not found (${resp.status})`);
          return;
        }
        const text = await resp.text();
        setHtml(text);
      } catch (err) {
        setError("Failed to load site");
      }
    };

    fetchSite();
  }, [slug]);

  // Listen for postMessage from the srcdoc widget
  const handleMessage = useCallback((e: MessageEvent) => {
    if (e.data?.type === "myagent-open-chat") {
      setAgentId(e.data.agentId);
      setChatOpen(true);
    } else if (e.data?.type === "myagent-close-chat") {
      setChatOpen(false);
    }
  }, []);

  useEffect(() => {
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [handleMessage]);

  if (error) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", background: "#0a0e1a", color: "#94a3b8", fontFamily: "Inter, sans-serif" }}>
        <p>{error}</p>
      </div>
    );
  }

  if (!html) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", background: "#0a0e1a", color: "#94a3b8", fontFamily: "Inter, sans-serif" }}>
        <p>Loading...</p>
      </div>
    );
  }

  const chatUrl = agentId
    ? `https://get-myagent.com/chat/${agentId}?embed=true`
    : null;

  return (
    <div style={{ display: "flex", width: "100vw", height: "100vh", overflow: "hidden" }}>
      {/* Site iframe (srcdoc) */}
      <iframe
        srcDoc={html}
        style={{
          flex: 1,
          height: "100%",
          border: "none",
          display: "block",
          transition: "flex 0.4s ease",
        }}
        title={`Demo — ${slug}`}
        allow="autoplay"
      />

      {/* Chat panel — sibling iframe, not nested */}
      {chatOpen && chatUrl && (
        <div style={{
          width: "75vw",
          maxWidth: "1200px",
          height: "100%",
          position: "relative",
          borderLeft: "1px solid rgba(255,255,255,0.1)",
          background: "#0a0a0a",
          animation: "slideIn 0.4s ease",
        }}>
          <button
            onClick={() => setChatOpen(false)}
            style={{
              position: "absolute",
              top: 12,
              left: -44,
              width: 36,
              height: 36,
              borderRadius: "50%",
              background: "rgba(10,10,10,0.9)",
              border: "1px solid rgba(255,255,255,0.2)",
              color: "white",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 4px 16px rgba(0,0,0,0.4)",
              zIndex: 10,
            }}
            aria-label="Minimize"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>
          </button>
          <iframe
            src={chatUrl}
            style={{ width: "100%", height: "100%", border: "none", display: "block" }}
            title="Chat with Sophia"
            allow="microphone; camera; autoplay; clipboard-write"
          />
        </div>
      )}

      <style>{`
        @keyframes slideIn {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
      `}</style>
    </div>
  );
};

export default ProspectDemo;
