import { useState, useEffect } from "react";
import WidgetDemoLive from "./WidgetDemoLive";

/**
 * Live website widget demo for the MyLife landing page.
 *
 * Embeds the REAL chat widget (/chat/sophiaId) inside a simulated website.
 * Falls back to the animated WidgetDemoLive if the iframe fails to load.
 *
 * The iframe is wrapped in a fake website layout so it looks like
 * a real business site with the MyAgent widget in the corner.
 */

const SOPHIA_ID = "b516aaab-99d8-457e-b2f4-ceef92222211";
const CHAT_URL = `https://get-myagent.com/chat/${SOPHIA_ID}?embed=true`;

export default function LiveWidgetDemo() {
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [iframeFailed, setIframeFailed] = useState(false);

  // Timeout fallback — if iframe doesn't load in 5s, show animated demo
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (!iframeLoaded) setIframeFailed(true);
    }, 5000);
    return () => clearTimeout(timeout);
  }, [iframeLoaded]);

  // If iframe failed, fall back to animated demo
  if (iframeFailed) {
    return <WidgetDemoLive />;
  }

  return (
    <div className="absolute inset-0 bg-[#0a0a0f] overflow-hidden">
      {/* Fake website content behind the widget */}
      <div className="absolute inset-0 p-6 md:p-10">
        {/* Fake logo */}
        <div className="h-4 w-28 bg-white/[0.06] rounded mb-8" />
        {/* Fake hero headline */}
        <div className="h-7 w-3/4 bg-white/[0.04] rounded mb-3" />
        <div className="h-7 w-1/2 bg-white/[0.04] rounded mb-6" />
        {/* Fake paragraph lines */}
        <div className="space-y-2 mb-8">
          <div className="h-3 w-5/6 bg-white/[0.025] rounded" />
          <div className="h-3 w-4/6 bg-white/[0.025] rounded" />
          <div className="h-3 w-3/6 bg-white/[0.025] rounded" />
        </div>
        {/* Fake CTA button */}
        <div className="h-10 w-36 rounded-lg bg-blue-600/20 border border-blue-500/20" />
        {/* Fake cards row */}
        <div className="flex gap-3 mt-10">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex-1 h-24 rounded-lg bg-white/[0.02] border border-white/[0.04]" />
          ))}
        </div>
      </div>

      {/* Real chat widget iframe — bottom-right corner like a real widget on a customer site */}
      <div className="absolute bottom-3 right-3 w-[280px] h-[380px] rounded-2xl overflow-hidden shadow-2xl shadow-black/60 border border-white/[0.1] z-10">
        <iframe
          src={CHAT_URL}
          className={`w-full h-full border-0 transition-opacity duration-500 ${iframeLoaded ? 'opacity-100' : 'opacity-0'}`}
          title="MyAgent Chat Widget"
          allow="microphone"
          onLoad={() => setIframeLoaded(true)}
          onError={() => setIframeFailed(true)}
        />
      </div>

      {/* Loading state while iframe loads */}
      {!iframeLoaded && !iframeFailed && (
        <div className="absolute bottom-6 right-6 w-14 h-14 rounded-full bg-blue-600/80 flex items-center justify-center animate-pulse shadow-lg shadow-blue-500/30">
          <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
        </div>
      )}
    </div>
  );
}
