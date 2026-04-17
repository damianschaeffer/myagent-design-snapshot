import { useEffect, useRef, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, Send, Paperclip, Image, FileText, X as CloseIcon, Minimize2, PhoneOff } from 'lucide-react';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Message } from '@/hooks/useVoiceChat';
// VoiceMemoPlayer removed — WAV replay feature disabled
import SmartCallButton from '@/components/ui/SmartCallButton';
import CallStatusIndicator, { CallStatus } from '@/components/chat/CallStatusIndicator';
import type { TurnState } from '@/voice/types';
import { UnifiedCard, UnifiedCardTitle, UnifiedCardSubtitle, UnifiedCardContent, UnifiedCardFooter } from '@/components/ui/UnifiedCard';
import FeaturedAgentRole from '@/components/FeaturedAgentRole';
import {
  CARDS_UNIFIED_LAYOUT,
  CARDS_UNIFIED_TYPOGRAPHY,
  CARDS_UNIFIED_BACKGROUNDS,
  CARDS_UNIFIED_SHADOWS,
  CARDS_UNIFIED_BUBBLES,
  CARDS_UNIFIED_ICONS,
  buildHeaderClasses,
  getAgentBubbleStyle,
  getUserBubbleStyle,
  isBlueColor,
  getContrastTextColor,
  getThemeAwareColor,
} from '@/config/cardsUnified';

// Highlightable elements for guided tour
export type HighlightableElement = 
  | 'paperclip' | 'swipe_left' | 'swipe_right' 
  | 'context_panel' | 'insights_panel' | 'chat_panel' 
  | 'voice_button' | 'message_input' | 'none';

interface ChatPanelProps {
  agent: {
    id?: string;
    name: string;
    role: string;
    avatar_url?: string;
    description?: string;
    system_prompt?: string;
    primary_color?: string;
    secondary_color?: string;
    glow_color?: string;
    personality_traits?: string[] | null;
  };
  isConnected?: boolean;
  transcript?: Message[];
  onConnect?: () => void;
  onDisconnect?: () => void;
  onMinimize?: () => void;
  onSendMessage?: (text: string) => void;
  onSendFile?: (file: File, caption?: string) => void;
  hideScrollContent?: boolean;
  /** Preview mode for carousel cards - disables interactions, shows static content */
  previewMode?: boolean;
  /** Mobile keyboard detection - called when input is focused */
  onInputFocus?: () => void;
  /** Mobile keyboard detection - called when input is blurred */
  onInputBlur?: () => void;
  /** Mobile compact mode - reduces header to match footer height when call active */
  mobileCompact?: boolean;
  /** Current mode: voice or text-only */
  isTextOnlyMode?: boolean;
  /** Toggle between voice and text-only mode */
  onToggleTextMode?: () => void;
  /** Whether mobile keyboard is currently open - removes bottom rounding */
  isKeyboardOpen?: boolean;
  /** Callback when user starts/stops typing */
  onTypingChange?: (isTyping: boolean) => void;
  /** Currently highlighted element for guided tour */
  highlightedElement?: HighlightableElement;
  /** Disable typewriter effect in preview mode */
  disableTypewriter?: boolean;
  /** Current turn state for status indicator (from TurnController) */
  currentTurnState?: TurnState;
  /** Whether the voice connection is currently reconnecting (shows as "Thinking...") */
  isReconnecting?: boolean;
  /** Whether connection attempt timed out (mobile network issues) */
  connectionTimedOut?: boolean;
  // Playback mode props
  playbackMode?: boolean;
  playbackMessages?: Message[];
  highlightTurn?: number;
  captureBadges?: Record<number, string[]>; // message index → field_keys captured
}

// Extract user's first initial from captured name in transcript
const extractUserInitial = (transcript: Message[]): string | null => {
  const namePatterns = [
    /(?:my name is|I'm|I am|this is|call me)\s+(\w+)/i,
    /^(?:hi|hello|hey),?\s+(?:this is|I'm|I am)\s+(\w+)/i,
  ];
  for (const message of transcript) {
    if (message.role === 'user') {
      for (const pattern of namePatterns) {
        const match = message.content.match(pattern);
        if (match && match[1]) {
          return match[1][0].toUpperCase();
        }
      }
    }
  }
  return null;
};

const ChatPanel = ({
  agent,
  isConnected = false,
  transcript = [],
  onConnect,
  onDisconnect,
  onMinimize,
  onSendMessage,
  onSendFile,
  hideScrollContent = false,
  previewMode = false,
  onInputFocus,
  onInputBlur,
  mobileCompact = false,
  isTextOnlyMode = false,
  onToggleTextMode,
  isKeyboardOpen = false,
  onTypingChange,
  highlightedElement = 'none',
  disableTypewriter = false,
  currentTurnState,
  isReconnecting = false,
  connectionTimedOut = false,
  playbackMode = false,
  playbackMessages,
  highlightTurn,
  captureBadges,
}: ChatPanelProps) => {
  const navigate = useNavigate();
  const { resolvedTheme } = useTheme();
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [inputText, setInputText] = useState('');
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const activeMessages = playbackMessages ?? transcript;
  const hasConversationStarted = activeMessages.length > 0;

  // Get theme-aware agent color using centralized utility
  const agentColor = getThemeAwareColor(
    agent.primary_color,
    agent.secondary_color,
    agent.glow_color,
    resolvedTheme
  );
  
  // Extract user's first initial from captured name in transcript
  
  // Extract user's first initial from captured name in transcript
  const userInitial = extractUserInitial(activeMessages);

  // Convert TurnState to CallStatus for the indicator
  const getCallStatus = (): CallStatus => {
    if (connectionTimedOut) return 'connection_timeout';
    if (isReconnecting) return 'reconnecting';
    if (!currentTurnState || !isConnected) return 'idle';
    switch (currentTurnState) {
      case 'agent_speaking': return 'agent_speaking';
      case 'user_speaking': return 'user_speaking';
      case 'listening': return 'listening';
      case 'thinking': return 'thinking';
      default: return 'idle';
    }
  };
  const callStatus = getCallStatus();

  // Typewriter effect for preview mode greeting
  const greetingText = useMemo(() => {
    return agent.description || `Hi! I'm ${agent.name}, your ${agent.role}. I'm here to help you with any questions you may have. Feel free to start a voice conversation by clicking the phone button above!`;
  }, [agent.description, agent.name, agent.role]);

  const [typewriterIndex, setTypewriterIndex] = useState(0);
  const [typewriterCycle, setTypewriterCycle] = useState(0);

  // Auto-advance typewriter in preview mode
  useEffect(() => {
    if (!previewMode || disableTypewriter) return;
    
    const charsPerTick = Math.ceil(greetingText.length / 50);
    const interval = setInterval(() => {
      setTypewriterIndex((prev) => {
        if (prev >= greetingText.length) {
          setTimeout(() => {
            setTypewriterIndex(0);
            setTypewriterCycle((c) => c + 1);
          }, 500);
          return prev;
        }
        return prev + charsPerTick;
      });
    }, 50);
    return () => clearInterval(interval);
  }, [previewMode, greetingText, typewriterCycle, disableTypewriter]);

  const displayedGreeting = previewMode && !disableTypewriter
    ? greetingText.slice(0, typewriterIndex) 
    : greetingText;

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [transcript]);

  // Auto-scroll to highlighted message in playback mode
  useEffect(() => {
    if (playbackMode && highlightTurn !== undefined) {
      const el = document.getElementById(`msg-${highlightTurn}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [highlightTurn, playbackMode]);

  // Notify parent when typing starts/stops
  useEffect(() => {
    const isTyping = inputText.length > 0;
    onTypingChange?.(isTyping);
  }, [inputText, onTypingChange]);

  // Clean up preview URL when file changes
  useEffect(() => {
    if (pendingFile && pendingFile.type.startsWith('image/')) {
      const url = URL.createObjectURL(pendingFile);
      setPreviewUrl(url);
      return () => URL.revokeObjectURL(url);
    } else {
      setPreviewUrl(null);
    }
  }, [pendingFile]);

  const handleSend = () => {
    if (pendingFile) {
      onSendFile?.(pendingFile, inputText.trim() || undefined);
      setPendingFile(null);
      setPreviewUrl(null);
      setInputText('');
    } else if (inputText.trim()) {
      onSendMessage?.(inputText.trim());
      setInputText('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        alert('File size must be less than 10MB');
        return;
      }
      setPendingFile(file);
    }
    e.target.value = '';
  };

  const clearPendingFile = () => {
    setPendingFile(null);
    setPreviewUrl(null);
  };

  const getFileIcon = (type: string) => {
    if (type.startsWith('image/')) return <Image className="w-4 h-4" />;
    return <FileText className="w-4 h-4" />;
  };

  // ═══════════════════════════════════════════════════════════════════════════
  // CARDS UNIFIED STYLE - Clean, modern card-based layout
  // ═══════════════════════════════════════════════════════════════════════════
  return (
    <UnifiedCard topBorderColor={agent.primary_color || agentColor} hoverable={false} className="h-full flex flex-col overflow-hidden p-0">
      {/* Header - Using centralized constants */}
      <div className={buildHeaderClasses()}>
        <div className="flex items-center gap-2 w-full">
          {/* Smart Call Button / Call Status Indicator — hidden in playback mode */}
          {!playbackMode && (
            <div className="relative flex-shrink-0">
              {isConnected && currentTurnState ? (
                // IN-CALL: Show CallStatusIndicator with turn state
                <CallStatusIndicator
                  status={callStatus}
                  agentColor={agent.primary_color || agentColor}
                  agentName={agent.name}
                  size="sm"
                />
              ) : previewMode && agent.id ? (
                // PREVIEW PRE-CALL: Clickable SmartCallButton that navigates to chat
                <div className="relative" style={{ transform: CARDS_UNIFIED_LAYOUT.smartCallButtonOffset }}>
                  <SmartCallButton
                    agentColor={agent.primary_color || agentColor}
                    size="sm"
                    showCallToAction={false}
                    pulse
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      navigate(`/chat/${agent.id}?autoConnect=true`);
                    }}
                  />
                </div>
              ) : (
                // NORMAL: Interactive SmartCallButton
                <div className="relative" style={{ transform: CARDS_UNIFIED_LAYOUT.smartCallButtonOffset }}>
                  <SmartCallButton
                    onClick={isConnected ? onDisconnect : onConnect}
                    isConnected={isConnected}
                    agentColor={agent.primary_color || agentColor}
                    size="sm"
                    showEndCall={true}
                    showCallToAction={false}
                    pulse
                  />
                </div>
              )}
            </div>
          )}
          
          {/* Avatar - using centralized size with unified border */}
          <div className="relative flex-shrink-0">
            {agent.avatar_url ? (
              <img 
                src={agent.avatar_url} 
                alt={agent.name} 
                className={`${CARDS_UNIFIED_LAYOUT.avatarSize} rounded-full object-cover`}
                style={{ boxShadow: `0 0 0 ${CARDS_UNIFIED_LAYOUT.avatarBorderWidth} ${agent.primary_color || agentColor}` }}
              />
            ) : (
              <div 
                className={`${CARDS_UNIFIED_LAYOUT.avatarSize} rounded-full flex items-center justify-center`}
                style={{ 
                  backgroundColor: agent.primary_color || agentColor,
                  boxShadow: `0 0 0 ${CARDS_UNIFIED_LAYOUT.avatarBorderWidth} ${agent.primary_color || agentColor}`
                }}
              >
                <span className="text-lg font-bold text-white">
                  {agent.name[0]}
                </span>
              </div>
            )}
            {/* Status dot */}
            <div 
              className="absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-background bg-green-500" 
            />
          </div>
          
          {/* Agent info */}
          <div className="flex-1 min-w-0">
            <UnifiedCardTitle className={`${CARDS_UNIFIED_TYPOGRAPHY.title} mb-0 whitespace-nowrap`}>{agent.name}</UnifiedCardTitle>
            <UnifiedCardSubtitle className={`mb-0 ${CARDS_UNIFIED_TYPOGRAPHY.subtitle} whitespace-nowrap`}>
              <FeaturedAgentRole agentName={agent.name} originalRole={agent.role} agentColor={agentColor} />
            </UnifiedCardSubtitle>
          </div>

          {/* Minimize / End Call button - swaps based on call state */}
          {(onMinimize || onDisconnect || previewMode) && (
            isConnected && currentTurnState ? (
              // IN-CALL: End Call button (replaces minimize)
              <button
                type="button"
                onClick={previewMode ? undefined : onDisconnect}
                aria-disabled={previewMode ? true : undefined}
                className={`${CARDS_UNIFIED_ICONS.minimizeButton.containerClass} ${previewMode ? 'cursor-default' : ''}`}
                style={{ 
                  backgroundColor: '#EF4444', // Red for end call
                  ...CARDS_UNIFIED_ICONS.minimizeButton.shadowStyle('#EF4444'),
                }}
                title="End call"
              >
                <PhoneOff className={CARDS_UNIFIED_ICONS.minimizeButton.iconClass} />
              </button>
            ) : (
              // PRE-CALL / POST-CALL: Minimize button
              <button
                type="button"
                onClick={previewMode ? undefined : onMinimize}
                aria-disabled={previewMode ? true : undefined}
                className={`${CARDS_UNIFIED_ICONS.minimizeButton.containerClass} ${previewMode ? 'cursor-default' : ''}`}
                style={{ 
                  backgroundColor: agentColor,
                  ...CARDS_UNIFIED_ICONS.minimizeButton.shadowStyle(agentColor),
                }}
                title="Minimize to bubble"
              >
                <Minimize2 className={CARDS_UNIFIED_ICONS.minimizeButton.iconClass} />
              </button>
            )
          )}
        </div>
      </div>

      {/* Content - Messages */}
      <UnifiedCardContent ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-3">
        {/* Pre-conversation: Welcome message */}
        {!hasConversationStarted && (
          <>
            {/* Greeting message - agent bubble with left border accent */}
            <div className="flex gap-2">
              {agent.avatar_url ? (
                <img src={agent.avatar_url} alt="" className="w-8 h-8 rounded-full object-cover flex-shrink-0" />
              ) : (
                <div className="w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center" style={{ backgroundColor: agent.primary_color || agentColor }}>
                  <span className="text-xs font-bold text-white">
                    {agent.name[0]}
                  </span>
                </div>
              )}
              <div 
                className={`${CARDS_UNIFIED_BUBBLES.agent.baseClass} ${CARDS_UNIFIED_TYPOGRAPHY.message}`}
                style={getAgentBubbleStyle(agent.primary_color || agentColor)}
              >
                {displayedGreeting}
                {previewMode && !disableTypewriter && typewriterIndex < greetingText.length && (
                  <span className="animate-pulse">|</span>
                )}
              </div>
            </div>
            <p className="text-xs text-muted-foreground ml-10">Just now</p>
          </>
        )}

        {/* Transcript Messages - Shows when conversation has started */}
        {hasConversationStarted && activeMessages.map((message, index) => (
          <div
            id={`msg-${index}`}
            key={index}
            className={`flex gap-2 ${message.role === 'user' ? 'flex-row-reverse' : 'flex-row'}${playbackMode && highlightTurn === index ? ' ring-1 ring-primary/30 bg-primary/5 rounded-lg transition-all' : ''}`}
          >
            {/* Avatar */}
            {message.role === 'assistant' && agent.avatar_url ? (
              <img src={agent.avatar_url} alt={agent.name} className="w-6 h-6 rounded-full object-cover flex-shrink-0" />
            ) : message.role === 'user' ? (
              <div className="w-6 h-6 rounded-full bg-muted-foreground/60 flex items-center justify-center flex-shrink-0">
                <span className="text-white text-xs font-semibold">{userInitial || 'U'}</span>
              </div>
            ) : (
              <div className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: agent.primary_color || agentColor }}>
                <span className="text-white text-xs font-semibold">{agent.name[0]}</span>
              </div>
            )}

            {/* Message Bubble */}
            <div className="flex-1 max-w-[85%]">
              <div
                className={`rounded-xl px-3 py-2 shadow-sm ${CARDS_UNIFIED_TYPOGRAPHY.message} ${message.role === 'user' ? 'rounded-tr-sm bg-muted border border-border/60' : 'rounded-tl-sm border'}`}
                style={message.role === 'assistant'
                  ? getAgentBubbleStyle(agent.primary_color || agentColor)
                  : getUserBubbleStyle(agent.primary_color || agentColor)
                }
              >
                {/* File attachment display */}
                {message.fileInfo && (
                  <div className="flex items-center gap-2 mb-2 p-2 bg-muted/50 rounded-lg">
                    {getFileIcon(message.fileInfo.type)}
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium truncate">{message.fileInfo.name}</p>
                      <p className="text-xs text-muted-foreground">{(message.fileInfo.size / 1024).toFixed(1)} KB</p>
                    </div>
                  </div>
                )}
                {/* WAV voice memo player removed */}
                <p className="text-[11px] leading-relaxed text-foreground">{message.content}</p>
              </div>
              {/* Capture badges — only shown in playback mode for assistant messages */}
              {playbackMode && message.role === 'assistant' && captureBadges?.[index] && (
                <div className="flex flex-wrap mt-1 ml-2">
                  {captureBadges[index].map(fieldKey => (
                    <span key={fieldKey} className="inline-flex items-center gap-1 text-[9px] px-1.5 py-0.5 rounded bg-green-500/10 text-green-400 font-medium mt-1 mr-1">
                      📌 Captured: {fieldKey}
                    </span>
                  ))}
                </div>
              )}
              <p className={`text-[10px] text-muted-foreground mt-1 ${message.role === 'user' ? 'text-right mr-2' : 'ml-2'}`}>
                {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          </div>
        ))}
      </UnifiedCardContent>

      {/* Footer - Using centralized constants */}
      <UnifiedCardFooter className={`mt-0 px-3 py-2 ${CARDS_UNIFIED_BACKGROUNDS.headerFooter} ${CARDS_UNIFIED_LAYOUT.footerHeight} flex items-center ${CARDS_UNIFIED_SHADOWS.footer}`}>
        {previewMode ? (
          /* Preview mode: Render REAL footer UI (disabled via pointer-events-none, NO opacity fade) */
          <div className="flex w-full gap-2 items-center pointer-events-none">
            <Button
              className={`${CARDS_UNIFIED_ICONS.footerButton.containerClass} p-0`}
              style={{ 
                backgroundColor: agent.primary_color || agentColor,
                ...CARDS_UNIFIED_ICONS.footerButton.shadowStyle(agent.primary_color || agentColor),
              }}
              title="Attach file"
            >
              <Paperclip className={CARDS_UNIFIED_ICONS.footerButton.iconClass} />
            </Button>

            <div className="flex-1 h-9 rounded-lg bg-muted/40 border border-border flex items-center px-3">
              <span className="text-[11px] text-muted-foreground">Type a message...</span>
            </div>

            <Button
              className={`${CARDS_UNIFIED_ICONS.footerButton.containerClass} p-0`}
              style={{ 
                backgroundColor: agent.primary_color || agentColor,
                ...CARDS_UNIFIED_ICONS.footerButton.shadowStyle(agent.primary_color || agentColor),
              }}
              title="Send message"
            >
              <Send className={CARDS_UNIFIED_ICONS.footerButton.iconClass} />
            </Button>
          </div>
        ) : (
          /* Active / Playback mode: Functional input (disabled in playback) */
          <div className="flex w-full gap-2 items-center">
            {/* Hidden file input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,.pdf,.doc,.docx,.txt,.csv"
              onChange={handleFileSelect}
              className="hidden"
            />

            {/* Pending file preview */}
            {pendingFile && !playbackMode && (
              <div className="absolute bottom-16 left-3 right-3 p-2 bg-muted rounded-lg flex items-center gap-2 shadow-lg border border-border">
                {previewUrl ? (
                  <img src={previewUrl} alt="Preview" className="w-12 h-12 object-cover rounded" />
                ) : (
                  <div className="w-12 h-12 bg-muted-foreground/20 rounded flex items-center justify-center">
                    {getFileIcon(pendingFile.type)}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium truncate">{pendingFile.name}</p>
                  <p className="text-[10px] text-muted-foreground">{(pendingFile.size / 1024).toFixed(1)} KB</p>
                </div>
                <button onClick={clearPendingFile} className="p-1 hover:bg-muted-foreground/20 rounded-full">
                  <CloseIcon className="w-4 h-4 text-muted-foreground" />
                </button>
              </div>
            )}

            {/* Attachment button - 3D styled primary button with white icon */}
            <Button
              onClick={playbackMode ? undefined : () => fileInputRef.current?.click()}
              className={`${CARDS_UNIFIED_ICONS.footerButton.containerClass} p-0 ${highlightedElement === 'paperclip' ? 'animate-pulse ring-2 ring-offset-2 ring-cyan-400' : ''} ${playbackMode ? 'opacity-50 pointer-events-none' : ''}`}
              style={{
                backgroundColor: agent.primary_color || agentColor,
                ...CARDS_UNIFIED_ICONS.footerButton.shadowStyle(agent.primary_color || agentColor),
              }}
              title="Attach file"
            >
              <Paperclip className={CARDS_UNIFIED_ICONS.footerButton.iconClass} />
            </Button>

            {/* Message input */}
            <Input
              type="text"
              placeholder={pendingFile ? "Add caption..." : "Type a message..."}
              className="flex-1 h-9 text-[11px]"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={handleKeyDown}
              onFocus={onInputFocus}
              onBlur={onInputBlur}
              autoComplete="off"
              disabled={playbackMode}
            />

            {/* Send button - 3D styled primary button with white icon */}
            <Button
              disabled={playbackMode || (!inputText.trim() && !pendingFile)}
              onClick={handleSend}
              className={`${CARDS_UNIFIED_ICONS.footerButton.containerClass} p-0 ${playbackMode ? 'opacity-50 pointer-events-none' : ''}`}
              style={{
                backgroundColor: agent.primary_color || agentColor,
                ...CARDS_UNIFIED_ICONS.footerButton.shadowStyle(agent.primary_color || agentColor),
              }}
            >
              <Send className={CARDS_UNIFIED_ICONS.footerButton.iconClass} />
            </Button>
          </div>
        )}
      </UnifiedCardFooter>
    </UnifiedCard>
  );
};

export default ChatPanel;
