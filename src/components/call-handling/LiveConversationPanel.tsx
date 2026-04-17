import { useEffect, useRef } from "react";
import { CallData } from "@/pages/CallHandling";
import { Minimize2 } from "lucide-react";
import SmartCallButton from "@/components/ui/SmartCallButton";
import CallStatusIndicator from "@/components/chat/CallStatusIndicator";
import { UnifiedCard, UnifiedCardTitle, UnifiedCardSubtitle, UnifiedCardContent, UnifiedCardFooter } from "@/components/ui/UnifiedCard";
import {
  CARDS_UNIFIED_LAYOUT,
  CARDS_UNIFIED_TYPOGRAPHY,
  CARDS_UNIFIED_ICONS,
  buildHeaderClasses,
  buildFooterClasses,
  getAgentBubbleStyle,
  getUserBubbleStyle,
} from "@/config/cardsUnified";

interface LiveConversationPanelProps {
  call: CallData;
}

interface TranscriptEntry {
  role: 'agent' | 'caller';
  text: string;
  timestamp?: string;
}

const AGENT_COLOR = '#3B82F6';

export const LiveConversationPanel = ({ call }: LiveConversationPanelProps) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const transcript = (call.transcript || []) as TranscriptEntry[];
  const agentColor = call.agent?.primary_color || AGENT_COLOR;
  const agentName = call.agent?.name || 'Agent';

  const getCallStatus = () => {
    if (call.status === 'ringing') return 'listening' as const;
    if (call.status === 'in-progress') {
      const last = transcript[transcript.length - 1];
      if (last?.role === 'agent') return 'agent_speaking' as const;
      return 'user_speaking' as const;
    }
    return 'idle' as const;
  };

  const isActive = ['in-progress', 'on-hold'].includes(call.status);
  const isRinging = call.status === 'ringing';

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [transcript.length]);

  const greetingText = `Hi! I'm ${agentName}. I'm ready to assist callers with any questions they may have.`;

  return (
    <UnifiedCard topBorderColor={agentColor} hoverable={false} className="h-full w-full flex flex-col overflow-hidden p-0 rounded-none border-0 md:border md:border-t-0">
      {/* Header */}
      <div className={buildHeaderClasses()}>
        <div className="flex items-center gap-2 w-full">
          <div className="relative flex-shrink-0">
            {isActive ? (
              <CallStatusIndicator
                status={getCallStatus()}
                agentColor={agentColor}
                agentName={agentName}
                size="sm"
              />
            ) : (
              <div className="relative" style={{ transform: CARDS_UNIFIED_LAYOUT.smartCallButtonOffset }}>
                <SmartCallButton
                  agentColor={agentColor}
                  size="sm"
                  showCallToAction={false}
                  isConnected={false}
                />
              </div>
            )}
          </div>

          <div className="relative flex-shrink-0">
            {call.agent?.avatar_url ? (
              <img
                src={call.agent.avatar_url}
                alt={agentName}
                className="w-[46px] h-[46px] rounded-full object-cover"
                style={{ boxShadow: `0 0 0 ${CARDS_UNIFIED_LAYOUT.avatarBorderWidth} ${agentColor}` }}
              />
            ) : (
              <div
                className="w-[46px] h-[46px] rounded-full flex items-center justify-center"
                style={{
                  backgroundColor: agentColor,
                  boxShadow: `0 0 0 ${CARDS_UNIFIED_LAYOUT.avatarBorderWidth} ${agentColor}`,
                }}
              >
                <span className="text-lg font-bold text-white">{agentName[0]}</span>
              </div>
            )}
            <div
              className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-background ${
                isActive ? 'bg-green-500' : isRinging ? 'bg-yellow-400 animate-pulse' : 'bg-muted-foreground'
              }`}
            />
          </div>

          <div className="flex-1 min-w-0">
            <UnifiedCardTitle className={`${CARDS_UNIFIED_TYPOGRAPHY.title} mb-0 whitespace-nowrap`}>
              {agentName}
            </UnifiedCardTitle>
            <UnifiedCardSubtitle className={`mb-0 ${CARDS_UNIFIED_TYPOGRAPHY.subtitle} whitespace-nowrap`}>
              AI Voice Agent
            </UnifiedCardSubtitle>
          </div>

          {isActive ? (
            <button
              type="button"
              className={CARDS_UNIFIED_ICONS.minimizeButton.containerClass}
              style={{
                backgroundColor: '#EF4444',
                ...CARDS_UNIFIED_ICONS.minimizeButton.shadowStyle('#EF4444'),
              }}
              title="End call"
            >
              <Minimize2 className={CARDS_UNIFIED_ICONS.minimizeButton.iconClass} />
            </button>
          ) : (
            <button
              type="button"
              className={CARDS_UNIFIED_ICONS.minimizeButton.containerClass}
              style={{
                backgroundColor: agentColor,
                ...CARDS_UNIFIED_ICONS.minimizeButton.shadowStyle(agentColor),
              }}
              title="Minimize"
            >
              <Minimize2 className={CARDS_UNIFIED_ICONS.minimizeButton.iconClass} />
            </button>
          )}
        </div>
      </div>

      {/* Transcript */}
      <UnifiedCardContent ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-3">
        {transcript.length === 0 ? (
          <>
            <div className="flex gap-2">
              {call.agent?.avatar_url ? (
                <img src={call.agent.avatar_url} alt="" className="w-8 h-8 rounded-full object-cover flex-shrink-0" />
              ) : (
                <div className="w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center" style={{ backgroundColor: agentColor }}>
                  <span className="text-xs font-bold text-white">{agentName[0]}</span>
                </div>
              )}
              <div
                className={`rounded-xl px-3 py-2 shadow-sm rounded-tl-sm border ${CARDS_UNIFIED_TYPOGRAPHY.message}`}
                style={getAgentBubbleStyle(agentColor)}
              >
                {call.status === 'ringing'
                  ? 'Incoming call — waiting to connect...'
                  : greetingText}
              </div>
            </div>
            <p className="text-xs text-muted-foreground ml-10">Just now</p>
          </>
        ) : (
          transcript.map((entry, i) => (
            <div
              key={i}
              className={`flex gap-2 ${entry.role === 'caller' ? 'flex-row-reverse' : 'flex-row'}`}
            >
              {entry.role === 'agent' ? (
                call.agent?.avatar_url ? (
                  <img src={call.agent.avatar_url} alt="" className="w-6 h-6 rounded-full object-cover flex-shrink-0" />
                ) : (
                  <div className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: agentColor }}>
                    <span className="text-white text-xs font-semibold">{agentName[0]}</span>
                  </div>
                )
              ) : (
                <div className="w-6 h-6 rounded-full bg-muted-foreground/60 flex items-center justify-center flex-shrink-0">
                  <span className="text-white text-xs font-semibold">{(call.caller_name || 'C')[0]}</span>
                </div>
              )}

              <div className="flex-1 max-w-[85%]">
                <div
                  className={`rounded-xl px-3 py-2 shadow-sm ${CARDS_UNIFIED_TYPOGRAPHY.message} ${
                    entry.role === 'agent' ? 'rounded-tl-sm border' : 'rounded-tr-sm bg-muted border border-border/60'
                  }`}
                  style={entry.role === 'agent'
                    ? getAgentBubbleStyle(agentColor)
                    : getUserBubbleStyle(agentColor)
                  }
                >
                  <p>{entry.text}</p>
                </div>
                {entry.timestamp && (
                  <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground mt-1 ${entry.role === 'caller' ? 'text-right' : ''}`}>
                    {new Date(entry.timestamp).toLocaleTimeString()}
                  </p>
                )}
              </div>
            </div>
          ))
        )}
      </UnifiedCardContent>

      {/* Footer */}
      <UnifiedCardFooter className={`mt-0 ${buildFooterClasses()}`}>
        <div className={`flex justify-between ${CARDS_UNIFIED_TYPOGRAPHY.footerStatus}`}>
          <span className="text-muted-foreground">
            {transcript.length} turn{transcript.length !== 1 ? 's' : ''}
          </span>
          <span className="font-semibold capitalize" style={{ color: agentColor }}>
            {isActive ? (getCallStatus() === 'agent_speaking' ? 'Speaking' : 'Listening') : call.status.replace('-', ' ')}
          </span>
        </div>
      </UnifiedCardFooter>
    </UnifiedCard>
  );
};
