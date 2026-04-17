import { useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Play, Sparkles } from "lucide-react";

/**
 * StickyFooterCTA — Always-visible bottom bar with Demo + Start Free Trial.
 * Dispatches custom events so any page can listen and react.
 * Hidden on the client-panel (authenticated) routes.
 */
const StickyFooterCTA = () => {
  const location = useLocation();
  const navigate = useNavigate();

  // Hide on authenticated, call-handling, and internal routes
  const hiddenRoutes = ["/client-panel", "/auth", "/admin", "/call-handling", "/chat", "/guided", "/dashboard", "/onboarding", "/configurator", "/welcome", "/start", "/intake", "/voice-test", "/mylife", "/demo-embed", "/widget-player", "/demo", "/site", "/report"];
  if (hiddenRoutes.some((r) => location.pathname.startsWith(r))) return null;

  const handleDemo = () => {
    const scrollToAgents = () => {
      document.getElementById("agents")?.scrollIntoView({ behavior: "smooth" });
      sessionStorage.setItem("agentContext", JSON.stringify({ track: "life", tier: "coffee-date" }));
      setTimeout(() => window.dispatchEvent(new CustomEvent("highlight-agents", { detail: { track: "life", tier: "coffee-date" } })), 400);
    };

    if (location.pathname === "/") {
      scrollToAgents();
    } else {
      navigate("/");
      setTimeout(scrollToAgents, 100);
    }
  };

  const handleTrial = () => {
    window.dispatchEvent(new CustomEvent("open-trial-signup"));
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 pointer-events-none pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto max-w-screen-xl px-4 pb-3 sm:pb-4 flex justify-center gap-3 pointer-events-auto">
        <Button
          variant="outline"
          className="h-11 px-5 text-sm font-semibold rounded-full shadow-lg backdrop-blur-md bg-background/80 border-border/50 hover:bg-background/90 transition-all"
          onClick={handleDemo}
        >
          <Play className="w-4 h-4 mr-1.5 fill-current" />
          Demo
        </Button>
        <Button
          className="h-11 px-5 text-sm font-semibold rounded-full shadow-lg btn-gradient hover:opacity-90 transition-all"
          onClick={handleTrial}
        >
          <Sparkles className="w-4 h-4 mr-1.5" />
          Start Free Trial
        </Button>
      </div>
    </div>
  );
};

export default StickyFooterCTA;
