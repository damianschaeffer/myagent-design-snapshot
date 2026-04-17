import { useState, useEffect } from "react";
import { MessageSquare } from "lucide-react";

/**
 * Auto-playing website chat widget demo for the MyLife landing page.
 * Shows a fake website with a chat widget that opens and plays a conversation.
 * Loops every 20 seconds.
 */

const AGENT_COLOR = "#3B82F6";

const CONVERSATION = [
  { role: "agent", text: "Hi! How can I help you today?", delay: 2000 },
  { role: "visitor", text: "Do you have any openings this Thursday?", delay: 4000 },
  { role: "agent", text: "Let me check for you! We have slots at 10am, 1pm, and 3:30pm on Thursday.", delay: 6500 },
  { role: "visitor", text: "1pm works perfectly!", delay: 9000 },
  { role: "agent", text: "Great! I've booked you for Thursday at 1pm. Can I get your name and email to confirm?", delay: 11000 },
  { role: "visitor", text: "Sarah Chen, sarah@email.com", delay: 13500 },
  { role: "agent", text: "All set! You'll receive a confirmation email shortly. See you Thursday! 🎉", delay: 15500 },
];

export default function WidgetDemoLive() {
  const [widgetOpen, setWidgetOpen] = useState(false);
  const [visibleMessages, setVisibleMessages] = useState(0);
  const [isTyping, setIsTyping] = useState(false);

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];

    // Open widget at 1s
    timers.push(setTimeout(() => setWidgetOpen(true), 1000));

    // Show messages with typing indicator
    CONVERSATION.forEach((msg, i) => {
      // Show typing 500ms before message
      timers.push(setTimeout(() => setIsTyping(true), msg.delay - 500));
      // Show message
      timers.push(setTimeout(() => {
        setIsTyping(false);
        setVisibleMessages(i + 1);
      }, msg.delay));
    });

    // Loop at 20s
    timers.push(setTimeout(() => {
      setWidgetOpen(false);
      setVisibleMessages(0);
      setIsTyping(false);
    }, 20000));

    return () => timers.forEach(clearTimeout);
  }, []);

  // Re-trigger on loop
  useEffect(() => {
    if (widgetOpen || visibleMessages > 0) return;

    const timers: ReturnType<typeof setTimeout>[] = [];

    timers.push(setTimeout(() => setWidgetOpen(true), 1000));

    CONVERSATION.forEach((msg, i) => {
      timers.push(setTimeout(() => setIsTyping(true), msg.delay - 500));
      timers.push(setTimeout(() => {
        setIsTyping(false);
        setVisibleMessages(i + 1);
      }, msg.delay));
    });

    timers.push(setTimeout(() => {
      setWidgetOpen(false);
      setVisibleMessages(0);
      setIsTyping(false);
    }, 20000));

    return () => timers.forEach(clearTimeout);
  }, [widgetOpen, visibleMessages]);

  return (
    <div className="absolute inset-0 bg-[#0c0c12] overflow-hidden">
      {/* Fake website content */}
      <div className="p-4 md:p-8">
        {/* Nav bar */}
        <div className="flex items-center justify-between mb-8 md:mb-12">
          <div className="h-3 w-20 bg-white/[0.06] rounded" />
          <div className="flex gap-3">
            <div className="h-2.5 w-12 bg-white/[0.04] rounded" />
            <div className="h-2.5 w-12 bg-white/[0.04] rounded" />
            <div className="h-2.5 w-12 bg-white/[0.04] rounded" />
          </div>
        </div>
        {/* Hero area */}
        <div className="max-w-[70%]">
          <div className="h-5 md:h-7 w-full bg-white/[0.04] rounded mb-2" />
          <div className="h-5 md:h-7 w-3/4 bg-white/[0.04] rounded mb-4" />
          <div className="h-3 w-2/3 bg-white/[0.02] rounded mb-1.5" />
          <div className="h-3 w-1/2 bg-white/[0.02] rounded mb-6" />
          <div className="h-8 w-28 bg-primary/10 rounded-lg border border-primary/20" />
        </div>
        {/* Content blocks */}
        <div className="grid grid-cols-3 gap-3 mt-8 md:mt-12">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="rounded-lg bg-white/[0.02] border border-white/[0.03] p-3">
              <div className="h-12 bg-white/[0.02] rounded mb-2" />
              <div className="h-2 w-3/4 bg-white/[0.03] rounded mb-1" />
              <div className="h-2 w-1/2 bg-white/[0.02] rounded" />
            </div>
          ))}
        </div>
      </div>

      {/* Chat widget button (when closed) */}
      {!widgetOpen && (
        <div className="absolute bottom-3 right-3">
          <div className="w-10 h-10 rounded-full bg-primary shadow-lg shadow-primary/30 flex items-center justify-center animate-[fadeIn_0.3s_ease-out]">
            <MessageSquare className="w-4 h-4 text-white" />
          </div>
        </div>
      )}

      {/* Chat widget (when open) */}
      {widgetOpen && (
        <div className="absolute bottom-3 right-3 w-[55%] max-w-[220px] animate-[slideUp_0.3s_ease-out]">
          <div className="rounded-xl bg-[#111118] border border-white/[0.08] shadow-2xl shadow-black/60 overflow-hidden">
            {/* Widget header */}
            <div className="px-3 py-2 border-b border-white/[0.06]" style={{ backgroundColor: AGENT_COLOR + "15" }}>
              <div className="flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                <span className="text-[9px] font-medium text-white/80">Sophia — Online</span>
              </div>
            </div>
            {/* Messages */}
            <div className="px-2 py-2 flex flex-col gap-1.5 min-h-[100px] max-h-[180px] overflow-hidden">
              {CONVERSATION.slice(0, visibleMessages).map((msg, i) => (
                <div
                  key={i}
                  className={`flex ${msg.role === "agent" ? "justify-start" : "justify-end"} animate-[fadeIn_0.2s_ease-out]`}
                >
                  <div
                    className={`max-w-[85%] rounded-lg px-2 py-1 text-[8px] leading-[1.4] ${
                      msg.role === "agent"
                        ? "bg-white/[0.05] text-white/70 rounded-tl-sm"
                        : "text-white/80 rounded-tr-sm"
                    }`}
                    style={msg.role === "visitor" ? { backgroundColor: AGENT_COLOR + "25" } : undefined}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}
              {isTyping && (
                <div className="flex gap-0.5 px-2 py-1">
                  <div className="w-1 h-1 rounded-full bg-white/30 animate-bounce" style={{ animationDelay: "0s" }} />
                  <div className="w-1 h-1 rounded-full bg-white/30 animate-bounce" style={{ animationDelay: "0.15s" }} />
                  <div className="w-1 h-1 rounded-full bg-white/30 animate-bounce" style={{ animationDelay: "0.3s" }} />
                </div>
              )}
            </div>
            {/* Input */}
            <div className="px-2 pb-2">
              <div className="h-6 rounded-md bg-white/[0.04] border border-white/[0.06] flex items-center px-2">
                <span className="text-[8px] text-white/20">Type a message...</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
