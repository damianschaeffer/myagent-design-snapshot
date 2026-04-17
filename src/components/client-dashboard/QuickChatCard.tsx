import { useState, useRef, useEffect } from 'react';
import { X, Mic, MicOff, Send, Phone, PhoneOff, MessageSquare, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { UnifiedCard } from '@/components/ui/UnifiedCard';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';

interface QuickChatCardProps {
  mode: 'voice' | 'text';
  agentName: string;
  agentColor: string;
  avatarUrl?: string;
  agentRole?: string;
  onClose: () => void;
}

interface ChatMessage {
  id: string;
  role: 'agent' | 'user';
  text: string;
  timestamp: Date;
}

const DEMO_GREETINGS: Record<string, string[]> = {
  voice: [
    "Hi there! I'm connected and ready to chat. What can I help you with today?",
  ],
  text: [
    "Hey! 👋 Thanks for reaching out. How can I help you today?",
  ],
};

export function QuickChatCard({ mode, agentName, agentColor, avatarUrl, agentRole, onClose }: QuickChatCardProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      role: 'agent',
      text: DEMO_GREETINGS[mode][0],
      timestamp: new Date(),
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isListening, setIsListening] = useState(mode === 'voice');
  const [isCallActive, setIsCallActive] = useState(mode === 'voice');
  const [callDuration, setCallDuration] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Call timer
  useEffect(() => {
    if (!isCallActive) return;
    const interval = setInterval(() => setCallDuration(d => d + 1), 1000);
    return () => clearInterval(interval);
  }, [isCallActive]);

  const formatDuration = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  const sendMessage = async (text: string) => {
    if (!text.trim() || isLoading) return;
    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: text.trim(),
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, userMsg]);
    setInputValue('');
    setIsLoading(true);

    try {
      // Build conversation history for context
      const history = [...messages, userMsg].map(m => ({
        role: m.role === 'agent' ? 'assistant' : 'user',
        content: m.text,
      }));

      const { data, error } = await supabase.functions.invoke('quick-chat', {
        body: { messages: history, agentName, agentRole },
      });

      const reply = error
        ? "Sorry, I'm having a moment — try again?"
        : data?.reply || "Hmm, let me think about that...";

      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'agent',
        text: reply,
        timestamp: new Date(),
      }]);
    } catch {
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'agent',
        text: "Oops, something went wrong. Give me another try!",
        timestamp: new Date(),
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEndCall = () => {
    setIsCallActive(false);
    setIsListening(false);
    const endMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'agent',
      text: `Thanks for the call! That was ${formatDuration(callDuration)}. I'll follow up on everything we discussed. Talk soon! 👋`,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, endMsg]);
  };

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
    >
      <div className="mt-2">
        <UnifiedCard topBorderColor={agentColor} hoverable={false} className="p-0 overflow-hidden">
          {/* Header */}
          <div
            className="flex items-center justify-between px-3 py-2"
            style={{ background: `linear-gradient(135deg, ${agentColor}18 0%, ${agentColor}08 100%)` }}
          >
            <div className="flex items-center gap-2">
              <Avatar className="h-7 w-7 border-2" style={{ borderColor: agentColor }}>
                {avatarUrl && <AvatarImage src={avatarUrl} alt={agentName} />}
                <AvatarFallback className="text-[9px]">{agentName[0]}</AvatarFallback>
              </Avatar>
              <div>
                <span className="text-xs font-bold text-foreground">{agentName}</span>
                <div className="flex items-center gap-1">
                  {mode === 'voice' ? (
                    <>
                      <Phone className="w-2.5 h-2.5" style={{ color: agentColor }} />
                      <span className="text-[9px] font-medium" style={{ color: agentColor }}>
                        {isCallActive ? `Voice Call — ${formatDuration(callDuration)}` : 'Call Ended'}
                      </span>
                    </>
                  ) : (
                    <>
                      <MessageSquare className="w-2.5 h-2.5" style={{ color: agentColor }} />
                      <span className="text-[9px] font-medium" style={{ color: agentColor }}>Text Chat</span>
                    </>
                  )}
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-6 h-6 rounded-full border border-border flex items-center justify-center hover:bg-muted/60 transition-colors"
            >
              <X className="w-3.5 h-3.5 text-muted-foreground" />
            </button>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="px-3 py-2 space-y-2 max-h-[280px] overflow-y-auto">
            {messages.map((msg) => (
              <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[80%] rounded-xl px-3 py-1.5 text-xs leading-relaxed ${
                    msg.role === 'user'
                      ? 'text-white'
                      : 'bg-muted/60 text-foreground'
                  }`}
                  style={msg.role === 'user' ? { backgroundColor: agentColor } : undefined}
                >
                  {msg.text}
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-muted/60 rounded-xl px-3 py-1.5">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground" />
                </div>
              </div>
            )}
          </div>

          {/* Input area */}
          <div className="border-t border-border/40 px-3 py-2">
            {mode === 'voice' && isCallActive ? (
              <div className="flex items-center justify-center gap-3">
                <button
                  onClick={() => setIsListening(v => !v)}
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                    isListening ? 'ring-2 ring-offset-2' : 'opacity-70'
                  }`}
                  style={{
                    backgroundColor: isListening ? agentColor : undefined,
                    color: isListening ? '#fff' : undefined,
                    ['--tw-ring-color' as string]: agentColor,
                  }}
                >
                  {isListening ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5 text-muted-foreground" />}
                </button>
                {isListening && (
                  <div className="flex items-center gap-[2px] h-6">
                    {[...Array(5)].map((_, i) => (
                      <motion.div
                        key={i}
                        className="w-[3px] rounded-full"
                        style={{ backgroundColor: agentColor }}
                        animate={{ height: [6, 16 + Math.random() * 8, 6] }}
                        transition={{ duration: 0.6 + Math.random() * 0.4, repeat: Infinity, delay: i * 0.1 }}
                      />
                    ))}
                  </div>
                )}
                <button
                  onClick={handleEndCall}
                  className="w-10 h-10 rounded-full bg-destructive text-white flex items-center justify-center hover:bg-destructive/90 transition-all"
                >
                  <PhoneOff className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Input
                  value={inputValue}
                  onChange={e => setInputValue(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') sendMessage(inputValue); }}
                  placeholder={mode === 'voice' && !isCallActive ? 'Call ended — type to follow up...' : 'Type a message...'}
                  className="text-xs h-8 flex-1"
                  disabled={isLoading}
                />
                <Button
                  size="icon"
                  className="h-8 w-8 flex-shrink-0"
                  style={{ backgroundColor: agentColor }}
                  onClick={() => sendMessage(inputValue)}
                  disabled={!inputValue.trim() || isLoading}
                >
                  <Send className="w-3.5 h-3.5 text-white" />
                </Button>
              </div>
            )}
          </div>
        </UnifiedCard>
      </div>
    </motion.div>
  );
}
