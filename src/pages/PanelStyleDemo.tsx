import { useState, useEffect, useMemo } from 'react';
import { useTheme } from 'next-themes';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  User, Phone, Mail, Building2, Target, Megaphone, Clock, Flag, Heart,
  Lightbulb, Star, CheckCircle2, X, Send, Paperclip, Clipboard,
  MessageSquare, Mic, PhoneOff, Sun, Moon, Sparkles, Minimize2, Volume2, Ear,
  PhoneCall, PhoneIncoming, List, Eye, Play
} from 'lucide-react';
import SmartCallIcon from '@/components/ui/SmartCallIcon';
import SmartCallButton from '@/components/ui/SmartCallButton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  UnifiedCard, 
  UnifiedCardHeader, 
  UnifiedCardTitle, 
  UnifiedCardSubtitle,
  UnifiedCardContent,
  UnifiedCardFooter 
} from '@/components/ui/UnifiedCard';
import DesignSpecsPanel from '@/components/admin/DesignSpecsPanel';
import geminiSparkle from '@/assets/gemini-sparkle-logo.png';

// ═══════════════════════════════════════════════════════════════════════════
// REAL PRODUCTION COMPONENTS - Used for 'cards-unified' style
// ═══════════════════════════════════════════════════════════════════════════
import ChatPanel from '@/components/chat/ChatPanel';
import DynamicContextPanel from '@/components/chat/DynamicContextPanel';
import { InsightPanelPreview } from '@/components/FullAgentShowcaseCard';
import { useDynamicContext } from '@/hooks/useDynamicContext';
import { CallStatusIndicator, CallStatus } from '@/components/chat/CallStatusIndicator';

import {
  CARDS_UNIFIED_LAYOUT,
  CARDS_UNIFIED_TYPOGRAPHY,
  CARDS_UNIFIED_SHADOWS,
  CARDS_UNIFIED_BACKGROUNDS,
  CARDS_UNIFIED_ICONS,
  CARDS_UNIFIED_BUBBLES,
  buildHeaderClasses,
  buildFooterClasses,
  buildFieldItemClasses,
  getAgentBubbleStyle,
  getUserBubbleStyle,
} from '@/config/cardsUnified';

/**
 * PanelStyleDemo - Preview page for exploring UnifiedCard-consistent panel styles
 * 
 * IMPORTANT: The 'cards-unified' style now renders the REAL production components
 * (ChatPanel, DynamicContextPanel, InsightPanelPreview) to prevent north-star drift.
 * 
 * Other styles (current, unified-clean, unified-subtle, unified-minimal) remain as
 * hand-built examples for historical comparison.
 */

// Demo context fields with sample values
const DEMO_CONTEXT_FIELDS = [
  { key: 'customer_name', label: 'Full Name', value: 'John Smith', icon: User },
  { key: 'customer_phone', label: 'Phone', value: '555-123-4567', icon: Phone },
  { key: 'customer_email', label: 'Email', value: 'john@acme.com', icon: Mail },
  { key: 'business_name_industry', label: 'Business Name/Industry', value: 'Acme Corp / Tech', icon: Building2 },
  { key: 'primary_business_challenge', label: 'Primary Business Challenge', value: 'Lead response time', icon: Target },
  { key: 'how_heard_about_you', label: 'How They Heard About You', value: 'Google Search', icon: Megaphone },
  { key: 'best_time_to_connect', label: 'Best Time to Connect', value: 'Mornings 9–11am', icon: Clock },
  { key: 'current_goals_priorities', label: 'Current Goals/Priorities', value: 'Increase conversions', icon: Flag },
  { key: 'engagement_sentiment', label: 'Sentiment', value: 'Positive', icon: Heart },
];

// Demo chat messages
const DEMO_MESSAGES = [
  { role: 'agent', content: "Hello! I'm Sophia, your Executive Assistant. How can I help you today?" },
  { role: 'user', content: "Hi, I'm John from Acme Corp. We're looking to improve our lead response time." },
  { role: 'agent', content: "Great to meet you, John! Lead response time is crucial. What's your current average response time?" },
];

// Demo insight card data
const DEMO_INSIGHT = {
  title: 'Review Impact',
  subtitle: 'Star Rating ROI',
  icon: Star,
  metrics: [
    { label: 'Your Rating', value: '4.2★' },
    { label: 'Review Count', value: '89' },
    { label: 'Lead Multiplier', value: '1.43x', highlight: true },
  ],
};

// Style variants to compare
type StyleVariant = 'current' | 'unified-clean' | 'unified-subtle' | 'unified-minimal' | 'cards-unified';

const STYLE_VARIANTS: { id: StyleVariant; name: string; description: string }[] = [
  { id: 'current', name: 'Current (Branded)', description: 'Agent color headers/footers, metallic gradients' },
  { id: 'unified-clean', name: 'Unified Clean', description: 'Card bg, 4px top accent, rounded-xl' },
  { id: 'unified-subtle', name: 'Unified Subtle', description: 'Thin accent, minimal shadows' },
  { id: 'unified-minimal', name: 'Unified Minimal', description: 'Borderless, divider-based' },
  { id: 'cards-unified', name: 'Cards Unified ★', description: 'REAL production components' },
];

// Primary demo color (Sophia's blue)
const DEMO_COLOR = '#0EA5E9';
const DEMO_GLOW = '#38BDF8';
const DEMO_AVATAR = '/avatars/avatar-02.png';

// Demo values for context field animation
const DEMO_CONTEXT_VALUES = [
  { key: 'customer_name', value: 'John Smith' },
  { key: 'customer_phone', value: '555-123-4567' },
  { key: 'customer_email', value: 'john@acme.com' },
  { key: 'business_name_industry', value: 'Acme Corp / Tech' },
  { key: 'primary_business_challenge', value: 'Lead response time' },
  { key: 'how_heard_about_you', value: 'Google Search' },
  { key: 'best_time_to_connect', value: 'Mornings 9-11am' },
  { key: 'current_goals_priorities', value: 'Increase conversions' },
  { key: 'engagement_sentiment', value: 'Positive' },
];

// Call mode for state matrix preview
type CallMode = 'pre-call' | 'in-call';
type TurnState = 'listening' | 'thinking' | 'agent_speaking';

const PanelStyleDemo = () => {
  const { resolvedTheme, setTheme } = useTheme();
  const [selectedStyle, setSelectedStyle] = useState<StyleVariant>(() => {
    const styleParam = new URLSearchParams(window.location.search).get('style');
    const allowed: StyleVariant[] = ['current', 'unified-clean', 'unified-subtle', 'unified-minimal', 'cards-unified'];
    if (styleParam && allowed.includes(styleParam as StyleVariant)) return styleParam as StyleVariant;
    return 'cards-unified';
  });
  
  // NEW: State Matrix Controls (support URL params for testing)
  const [callMode, setCallMode] = useState<CallMode>(() => {
    const modeParam = new URLSearchParams(window.location.search).get('mode');
    return modeParam === 'in-call' ? 'in-call' : 'pre-call';
  });
  const [turnState, setTurnState] = useState<TurnState>(() => {
    const turnParam = new URLSearchParams(window.location.search).get('turn');
    if (turnParam === 'thinking' || turnParam === 'agent_speaking') return turnParam;
    return 'listening';
  });
  
  // Insight panel mode: 'list' (browse all), 'browse' (manual single), 'demo' (auto-play)
  type InsightMode = 'list' | 'browse' | 'demo';
  const [insightMode, setInsightMode] = useState<InsightMode>(() => {
    const insightParam = new URLSearchParams(window.location.search).get('insight');
    if (insightParam === 'demo') return 'demo';
    if (insightParam === 'browse') return 'browse';
    return 'list';
  });
  
  // Track selected insight index for opening specific cards from list
  const [selectedInsightIndex, setSelectedInsightIndex] = useState<number | undefined>(undefined);
  
  const isDark = resolvedTheme === 'dark';
  const toggleTheme = () => setTheme(isDark ? 'light' : 'dark');

  // Get contrast text color
  const getContrastText = (hex: string): string => {
    const r = parseInt(hex.slice(1, 3), 16) / 255;
    const g = parseInt(hex.slice(3, 5), 16) / 255;
    const b = parseInt(hex.slice(5, 7), 16) / 255;
    const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    return luminance > 0.5 ? '#000000' : '#ffffff';
  };

  const textOnColor = getContrastText(DEMO_COLOR);

  // ═══════════════════════════════════════════════════════════════════════════
  // CARDS UNIFIED - REAL PRODUCTION COMPONENTS
  // ═══════════════════════════════════════════════════════════════════════════
  
  // Dynamic context hook for the base fields structure
  const {
    currentPhase,
    demoFields: baseFields,
    clientFields,
  } = useDynamicContext({
    agentName: 'Sophia',
  });

  // Animated context field state - progressively capture fields every 2.5 seconds
  const [capturedFieldIndex, setCapturedFieldIndex] = useState(0);

  // Auto-cycle through context field captures every 2.5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setCapturedFieldIndex((prev) => (prev + 1) % (DEMO_CONTEXT_VALUES.length + 1));
    }, 2500);
    return () => clearInterval(interval);
  }, []);

  // Create animated demo fields with progressive capture
  const animatedDemoFields = useMemo(() => {
    return baseFields.map((field, idx) => {
      const demoValue = DEMO_CONTEXT_VALUES.find(d => d.key === field.key);
      const isCaptured = idx < capturedFieldIndex;
      return {
        ...field,
        value: isCaptured && demoValue ? demoValue.value : null,
      };
    });
  }, [baseFields, capturedFieldIndex]);

  // Demo agent for ChatPanel
  const demoAgent = {
    id: 'demo-sophia',
    name: 'Sophia',
    role: 'Executive Assistant',
    avatar_url: DEMO_AVATAR,
    description: "Hello! I'm Sophia, your Executive Assistant. How can I help you today?",
    primary_color: DEMO_COLOR,
    secondary_color: DEMO_COLOR,
    glow_color: DEMO_GLOW,
    personality_traits: ['Warm', 'Professional', 'Friendly'],
  };

  // ═══════════════════════════════════════════════════════════════════════════
  // LEGACY STYLE VARIANTS (hand-built for comparison)
  // ═══════════════════════════════════════════════════════════════════════════
  
  const CurrentContextPanel = () => (
    <div 
      className="h-full flex flex-col bg-card rounded-2xl shadow-lg overflow-hidden"
      style={{
        border: `2px solid ${DEMO_COLOR}`,
        boxShadow: isDark 
          ? `0 0 30px ${DEMO_GLOW}40, 0 0 60px ${DEMO_GLOW}20` 
          : `0 0 20px ${DEMO_COLOR}20`,
      }}
    >
      <div className="flex flex-col h-full rounded-[14px] overflow-hidden" style={{ border: '2px solid #000000' }}>
        <div 
          className="px-3 py-2 min-h-[56px] flex items-center gap-2 rounded-t-[12px]"
          style={{
            background: `linear-gradient(180deg, hsl(220 15% 20%) 0%, hsl(220 18% 16%) 40%, hsl(220 20% 14%) 100%)`,
            borderBottom: `2px solid rgba(100,100,120,0.4)`,
          }}
        >
          <div 
            className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{
              background: 'radial-gradient(ellipse 80% 50% at 50% 0%, #3a3a3a 0%, #000000 100%)',
              border: '2px solid rgba(255, 255, 255, 0.9)',
            }}
          >
            <img src={geminiSparkle} alt="Logo" className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold leading-tight" style={{ color: DEMO_COLOR }}>
              Information Recording
            </h2>
            <p className="text-[11px] text-white/80">AI-Captured Goal Information</p>
          </div>
        </div>

        <ScrollArea className="flex-1 bg-muted/30">
          <div className="p-2 space-y-1">
            {DEMO_CONTEXT_FIELDS.slice(0, 6).map(field => (
              <div 
                key={field.key}
                className="flex items-center gap-2 rounded-lg px-2 py-1"
                style={{
                  background: `${DEMO_COLOR}10`,
                  border: `1px solid ${DEMO_COLOR}25`,
                }}
              >
                <div 
                  className="w-5 h-5 rounded-md flex items-center justify-center"
                  style={{ backgroundColor: DEMO_COLOR }}
                >
                  <field.icon className="w-2.5 h-2.5" style={{ color: textOnColor }} />
                </div>
                <span 
                  className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                  style={{ backgroundColor: DEMO_COLOR, color: textOnColor }}
                >
                  {field.value}
                </span>
              </div>
            ))}
          </div>
        </ScrollArea>

        <div 
          className="px-3 py-2 min-h-[40px] rounded-b-[12px]"
          style={{
            background: `linear-gradient(180deg, hsl(220 20% 14%) 0%, hsl(220 18% 16%) 60%, hsl(220 15% 20%) 100%)`,
            borderTop: `2px solid rgba(100,100,120,0.4)`,
          }}
        >
          <div className="flex justify-between text-[11px] text-white/80">
            <span>6/8 captured</span>
            <span style={{ color: DEMO_COLOR }}>Goal Progress</span>
          </div>
          <div className="mt-1 h-1 bg-white/20 rounded-full overflow-hidden">
            <div className="h-full w-3/4 rounded-full" style={{ backgroundColor: DEMO_COLOR }} />
          </div>
        </div>
      </div>
    </div>
  );

  const CurrentChatPanel = () => (
    <div 
      className="h-full flex flex-col bg-card rounded-2xl shadow-lg overflow-hidden"
      style={{
        border: `2px solid ${DEMO_COLOR}`,
        boxShadow: isDark 
          ? `0 0 30px ${DEMO_GLOW}40, 0 0 60px ${DEMO_GLOW}20` 
          : `0 0 20px ${DEMO_COLOR}20`,
      }}
    >
      <div className="flex flex-col h-full rounded-[14px] overflow-hidden" style={{ border: '2px solid #000000' }}>
        <div 
          className="px-3 py-2 min-h-[56px] flex items-center justify-center gap-3 rounded-t-[12px] relative"
          style={{
            background: `linear-gradient(180deg, ${DEMO_COLOR}ee 0%, ${DEMO_COLOR} 50%, ${DEMO_COLOR}cc 100%)`,
            borderBottom: `2px solid rgba(255,255,255,0.2)`,
          }}
        >
          <Button size="sm" variant="ghost" className="absolute left-2 top-2 h-6 w-6 p-0 rounded-full bg-red-500 hover:bg-red-600">
            <PhoneOff className="w-3 h-3 text-white" />
          </Button>
          <Avatar className="w-10 h-10 border-2 border-white">
            <AvatarImage src={DEMO_AVATAR} />
            <AvatarFallback>S</AvatarFallback>
          </Avatar>
          <div className="text-center">
            <h2 className="text-base font-bold" style={{ color: textOnColor }}>Sophia</h2>
            <p className="text-[11px]" style={{ color: textOnColor, opacity: 0.85 }}>Executive Assistant</p>
          </div>
        </div>

        <ScrollArea className="flex-1 bg-muted/30">
          <div className="p-3 space-y-3">
            <div className="text-center mb-4">
              <p className="text-xs text-muted-foreground mb-2">✨ My Personality Traits</p>
              <div className="flex flex-wrap justify-center gap-1">
                {['Warm', 'Professional', 'Friendly'].map(trait => (
                  <Badge key={trait} variant="outline" className="text-[10px]">{trait}</Badge>
                ))}
              </div>
            </div>
            
            {DEMO_MESSAGES.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div 
                  className={`max-w-[85%] px-3 py-2 rounded-2xl text-sm ${
                    msg.role === 'user' 
                      ? 'bg-muted text-foreground' 
                      : ''
                  }`}
                  style={msg.role === 'agent' ? { 
                    backgroundColor: DEMO_COLOR, 
                    color: textOnColor 
                  } : undefined}
                >
                  {msg.content}
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>

        <div 
          className="px-3 py-2 min-h-[48px] rounded-b-[12px] flex items-center gap-2"
          style={{
            background: `linear-gradient(180deg, ${DEMO_COLOR}dd 0%, ${DEMO_COLOR} 50%, ${DEMO_COLOR}cc 100%)`,
            borderTop: `2px solid rgba(255,255,255,0.2)`,
          }}
        >
          <Button size="sm" variant="ghost" className="h-8 w-8 p-0" style={{ color: textOnColor }}>
            <Paperclip className="w-4 h-4" />
          </Button>
          <Input 
            placeholder="Type a message..." 
            className="flex-1 h-8 text-sm bg-white/20 border-white/30 placeholder:text-white/60"
            style={{ color: textOnColor }}
          />
          <Button size="sm" variant="ghost" className="h-8 w-8 p-0" style={{ color: textOnColor }}>
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );

  const CurrentInsightPanel = () => (
    <div 
      className="h-full flex flex-col bg-card rounded-2xl shadow-lg overflow-hidden"
      style={{
        border: `2px solid ${DEMO_COLOR}`,
        boxShadow: isDark 
          ? `0 0 30px ${DEMO_GLOW}40, 0 0 60px ${DEMO_GLOW}20` 
          : `0 0 20px ${DEMO_COLOR}20`,
      }}
    >
      <div className="flex flex-col h-full rounded-[14px] overflow-hidden" style={{ border: '2px solid #000000' }}>
        <div 
          className="px-3 py-2 h-[56px] flex items-center gap-2 rounded-t-[12px]"
          style={{
            background: `linear-gradient(180deg, ${DEMO_COLOR}ee 0%, ${DEMO_COLOR} 50%, ${DEMO_COLOR}cc 100%)`,
            borderBottom: `2px solid rgba(255,255,255,0.2)`,
          }}
        >
          <Lightbulb className="w-7 h-7" style={{ color: textOnColor }} />
          <div>
            <h2 className="text-base font-bold" style={{ color: textOnColor }}>Visual Insights</h2>
            <p className="text-[11px]" style={{ color: textOnColor, opacity: 0.85 }}>AI-Generated</p>
          </div>
        </div>

        <ScrollArea className="flex-1 bg-muted/30">
          <div className="p-2">
            <div 
              className="bg-card rounded-xl border border-border/50 overflow-hidden"
              style={{ boxShadow: `0 2px 8px ${DEMO_COLOR}10` }}
            >
              <div 
                className="px-2 py-1.5 flex items-center justify-between"
                style={{ background: `${DEMO_COLOR}15` }}
              >
                <div className="flex items-center gap-2">
                  <Star className="w-4 h-4" style={{ color: DEMO_COLOR }} />
                  <div>
                    <h3 className="font-semibold text-xs">{DEMO_INSIGHT.title}</h3>
                    <p className="text-[10px] text-muted-foreground">{DEMO_INSIGHT.subtitle}</p>
                  </div>
                </div>
                <X className="w-3 h-3 text-muted-foreground" />
              </div>
              <div className="p-2 space-y-1.5">
                {DEMO_INSIGHT.metrics.map((metric, idx) => (
                  <div key={idx} className="flex justify-between items-center">
                    <span className="text-xs text-muted-foreground">{metric.label}</span>
                    <span 
                      className={`text-xs font-bold ${metric.highlight ? 'text-base' : ''}`}
                      style={metric.highlight ? { color: DEMO_COLOR } : undefined}
                    >
                      {metric.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </ScrollArea>

        <div 
          className="px-3 py-2 min-h-[44px] rounded-b-[12px]"
          style={{
            background: `linear-gradient(180deg, ${DEMO_COLOR}dd 0%, ${DEMO_COLOR} 50%, ${DEMO_COLOR}cc 100%)`,
            borderTop: `2px solid rgba(255,255,255,0.2)`,
          }}
        >
          <div className="flex items-center justify-between text-xs" style={{ color: textOnColor }}>
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-amber-400" />
              <span>Demo 9/10</span>
            </div>
            <span className="opacity-80">Next →</span>
          </div>
        </div>
      </div>
    </div>
  );

  // ═══════════════════════════════════════════════════════════════════════════
  // UNIFIED CLEAN - Card bg, 4px top accent
  // ═══════════════════════════════════════════════════════════════════════════
  const UnifiedCleanContextPanel = () => (
    <div 
      className="h-full flex flex-col bg-card rounded-xl shadow-md border border-border overflow-hidden"
      style={{ borderTop: `4px solid ${DEMO_COLOR}` }}
    >
      <div className="p-3 border-b border-border">
        <div className="flex items-center gap-2">
          <div 
            className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ backgroundColor: `${DEMO_COLOR}15` }}
          >
            <MessageSquare className="w-4 h-4" style={{ color: DEMO_COLOR }} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-foreground">Information Recording</h2>
            <p className="text-[10px] text-muted-foreground">AI-Captured</p>
          </div>
        </div>
      </div>
      <ScrollArea className="flex-1">
        <div className="p-2 space-y-1">
          {DEMO_CONTEXT_FIELDS.slice(0, 6).map(field => (
            <div key={field.key} className="flex items-center gap-2 p-2 rounded-lg bg-muted/50">
              <field.icon className="w-4 h-4" style={{ color: DEMO_COLOR }} />
              <div className="flex-1">
                <p className="text-[10px] text-muted-foreground">{field.label}</p>
                <p className="text-xs font-medium text-foreground">{field.value}</p>
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>
      <div className="p-3 border-t border-border">
        <div className="text-[10px] text-muted-foreground mb-1">6/8 captured</div>
        <div className="h-1 bg-muted rounded-full overflow-hidden">
          <div className="h-full w-3/4 rounded-full" style={{ backgroundColor: DEMO_COLOR }} />
        </div>
      </div>
    </div>
  );

  const UnifiedCleanChatPanel = () => (
    <div 
      className="h-full flex flex-col bg-card rounded-xl shadow-md border border-border overflow-hidden"
      style={{ borderTop: `4px solid ${DEMO_COLOR}` }}
    >
      <div className="p-3 border-b border-border flex items-center gap-3">
        <Avatar className="w-10 h-10">
          <AvatarImage src={DEMO_AVATAR} />
          <AvatarFallback>S</AvatarFallback>
        </Avatar>
        <div>
          <h2 className="text-sm font-bold text-foreground">Sophia</h2>
          <p className="text-[10px] text-muted-foreground">Executive Assistant</p>
        </div>
      </div>
      <ScrollArea className="flex-1">
        <div className="p-3 space-y-3">
          {DEMO_MESSAGES.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div 
                className={`max-w-[80%] px-3 py-2 rounded-xl text-xs ${
                  msg.role === 'user' ? 'bg-muted' : 'border'
                }`}
                style={msg.role === 'agent' ? { 
                  borderLeft: `3px solid ${DEMO_COLOR}`,
                  backgroundColor: `${DEMO_COLOR}10`
                } : undefined}
              >
                {msg.content}
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>
      <div className="p-3 border-t border-border flex items-center gap-2">
        <Paperclip className="w-4 h-4 text-muted-foreground" />
        <Input placeholder="Type a message..." className="flex-1 h-8 text-xs" />
        <Send className="w-4 h-4" style={{ color: DEMO_COLOR }} />
      </div>
    </div>
  );

  const UnifiedCleanInsightPanel = () => (
    <div 
      className="h-full flex flex-col bg-card rounded-xl shadow-md border border-border overflow-hidden"
      style={{ borderTop: `4px solid ${DEMO_COLOR}` }}
    >
      <div className="p-3 border-b border-border">
        <div className="flex items-center gap-2">
          <Lightbulb className="w-5 h-5" style={{ color: DEMO_COLOR }} />
          <div>
            <h2 className="text-sm font-bold text-foreground">Visual Insights</h2>
            <p className="text-[10px] text-muted-foreground">AI-Generated</p>
          </div>
        </div>
      </div>
      <ScrollArea className="flex-1">
        <div className="p-2">
          <div className="p-2 rounded-lg border border-border bg-muted/30">
            <div className="flex items-center gap-2 mb-2">
              <Star className="w-4 h-4" style={{ color: DEMO_COLOR }} />
              <span className="font-semibold text-xs">{DEMO_INSIGHT.title}</span>
            </div>
            {DEMO_INSIGHT.metrics.map((metric, idx) => (
              <div key={idx} className="flex justify-between text-xs py-1">
                <span className="text-muted-foreground">{metric.label}</span>
                <span className="font-bold" style={metric.highlight ? { color: DEMO_COLOR } : undefined}>{metric.value}</span>
              </div>
            ))}
          </div>
        </div>
      </ScrollArea>
      <div className="p-3 border-t border-border text-[10px] text-muted-foreground">
        Demo 9/10 • Next →
      </div>
    </div>
  );

  // ═══════════════════════════════════════════════════════════════════════════
  // UNIFIED SUBTLE - Thin accent, minimal shadows
  // ═══════════════════════════════════════════════════════════════════════════
  const UnifiedSubtleContextPanel = () => (
    <div className="h-full flex flex-col bg-card rounded-lg border border-border/50 overflow-hidden"
      style={{ borderLeft: `2px solid ${DEMO_COLOR}` }}>
      <div className="p-3 flex items-center gap-2">
        <MessageSquare className="w-4 h-4" style={{ color: DEMO_COLOR }} />
        <h2 className="text-sm font-medium text-foreground">Information Recording</h2>
      </div>
      <ScrollArea className="flex-1 px-3">
        {DEMO_CONTEXT_FIELDS.slice(0, 5).map(field => (
          <div key={field.key} className="py-2 border-b border-border/30 last:border-0">
            <p className="text-[10px] text-muted-foreground">{field.label}</p>
            <p className="text-xs text-foreground">{field.value}</p>
          </div>
        ))}
      </ScrollArea>
      <div className="p-3 text-[10px] text-muted-foreground">5/8 fields</div>
    </div>
  );

  const UnifiedSubtleChatPanel = () => (
    <div className="h-full flex flex-col bg-card rounded-lg border border-border/50 overflow-hidden"
      style={{ borderLeft: `2px solid ${DEMO_COLOR}` }}>
      <div className="p-3 flex items-center gap-2">
        <Avatar className="w-8 h-8">
          <AvatarImage src={DEMO_AVATAR} />
          <AvatarFallback>S</AvatarFallback>
        </Avatar>
        <span className="text-sm font-medium text-foreground">Sophia</span>
      </div>
      <ScrollArea className="flex-1 px-3">
        {DEMO_MESSAGES.map((msg, idx) => (
          <div key={idx} className={`py-2 ${msg.role === 'user' ? 'text-right' : ''}`}>
            <p className="text-xs text-foreground inline-block max-w-[85%]">{msg.content}</p>
          </div>
        ))}
      </ScrollArea>
      <div className="p-3">
        <Input placeholder="Message..." className="h-8 text-xs" />
      </div>
    </div>
  );

  const UnifiedSubtleInsightPanel = () => (
    <div className="h-full flex flex-col bg-card rounded-lg border border-border/50 overflow-hidden"
      style={{ borderLeft: `2px solid ${DEMO_COLOR}` }}>
      <div className="p-3 flex items-center gap-2">
        <Lightbulb className="w-4 h-4" style={{ color: DEMO_COLOR }} />
        <h2 className="text-sm font-medium text-foreground">Insights</h2>
      </div>
      <ScrollArea className="flex-1 px-3">
        <div className="py-2">
          <p className="text-xs font-medium mb-2">{DEMO_INSIGHT.title}</p>
          {DEMO_INSIGHT.metrics.map((m, i) => (
            <div key={i} className="flex justify-between text-[11px] py-1">
              <span className="text-muted-foreground">{m.label}</span>
              <span>{m.value}</span>
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
  );

  // ═══════════════════════════════════════════════════════════════════════════
  // UNIFIED MINIMAL - Borderless, divider-based
  // ═══════════════════════════════════════════════════════════════════════════
  const UnifiedMinimalContextPanel = () => (
    <div className="h-full flex flex-col bg-background">
      <div className="p-4 border-b border-border">
        <h2 className="text-sm font-medium text-foreground">Context</h2>
      </div>
      <ScrollArea className="flex-1">
        {DEMO_CONTEXT_FIELDS.slice(0, 4).map(field => (
          <div key={field.key} className="px-4 py-3 border-b border-border/50">
            <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{field.label}</p>
            <p className="text-sm text-foreground">{field.value}</p>
          </div>
        ))}
      </ScrollArea>
    </div>
  );

  const UnifiedMinimalChatPanel = () => (
    <div className="h-full flex flex-col bg-background">
      <div className="p-4 border-b border-border flex items-center gap-3">
        <Avatar className="w-8 h-8">
          <AvatarImage src={DEMO_AVATAR} />
        </Avatar>
        <span className="text-sm font-medium">Sophia</span>
      </div>
      <ScrollArea className="flex-1 p-4">
        {DEMO_MESSAGES.slice(0, 2).map((msg, idx) => (
          <p key={idx} className={`text-sm mb-3 ${msg.role === 'user' ? 'text-right text-muted-foreground' : ''}`}>
            {msg.content}
          </p>
        ))}
      </ScrollArea>
      <div className="p-4 border-t border-border">
        <Input placeholder="Type..." className="h-10" />
      </div>
    </div>
  );

  const UnifiedMinimalInsightPanel = () => (
    <div className="h-full flex flex-col bg-background">
      <div className="p-4 border-b border-border">
        <h2 className="text-sm font-medium text-foreground">Insights</h2>
      </div>
      <ScrollArea className="flex-1 p-4">
        <p className="text-xs text-muted-foreground mb-2">{DEMO_INSIGHT.subtitle}</p>
        <p className="text-2xl font-bold" style={{ color: DEMO_COLOR }}>1.43x</p>
        <p className="text-xs text-muted-foreground">Lead Multiplier</p>
      </ScrollArea>
    </div>
  );

  // Render panels based on selected style
  const renderPanels = () => {
    switch (selectedStyle) {
      case 'current':
        return { context: <CurrentContextPanel />, chat: <CurrentChatPanel />, insight: <CurrentInsightPanel /> };
      case 'unified-clean':
        return { context: <UnifiedCleanContextPanel />, chat: <UnifiedCleanChatPanel />, insight: <UnifiedCleanInsightPanel /> };
      case 'unified-subtle':
        return { context: <UnifiedSubtleContextPanel />, chat: <UnifiedSubtleChatPanel />, insight: <UnifiedSubtleInsightPanel /> };
      case 'unified-minimal':
        return { context: <UnifiedMinimalContextPanel />, chat: <UnifiedMinimalChatPanel />, insight: <UnifiedMinimalInsightPanel /> };
      case 'cards-unified':
        // ═══════════════════════════════════════════════════════════════════
        // REAL PRODUCTION COMPONENTS - No hand-built placeholders!
        // State Matrix: Pre-Call (SmartCallButton) vs In-Call (CallStatusIndicator)
        // ═══════════════════════════════════════════════════════════════════
        return { 
          context: (
            <DynamicContextPanel
              currentPhase={currentPhase}
              demoFields={animatedDemoFields}
              clientFields={clientFields}
              agentName="Sophia"
              agentColor={DEMO_COLOR}
              secondaryColor={DEMO_COLOR}
              glowColor={DEMO_GLOW}
              hideScroll={false}
            />
          ), 
          chat: callMode === 'in-call' ? (
            // ═══════════════════════════════════════════════════════════════
            // IN-CALL MODE: Shows CallStatusIndicator with turn state
            // ═══════════════════════════════════════════════════════════════
            <ChatPanel
              agent={demoAgent}
              previewMode={true}
              isConnected={true}
              transcript={DEMO_MESSAGES.map((msg) => ({
                role: msg.role === 'agent' ? 'assistant' as const : 'user' as const,
                content: msg.content,
                timestamp: new Date(),
              }))}
              onConnect={() => {}}
              onDisconnect={() => console.log('End call clicked')}
              onMinimize={() => {}}
              disableTypewriter={true}
              currentTurnState={turnState}
            />
          ) : (
            // ═══════════════════════════════════════════════════════════════
            // PRE-CALL MODE: Shows SmartCallButton + greeting
            // ═══════════════════════════════════════════════════════════════
            <ChatPanel
              agent={demoAgent}
              previewMode={true}
              isConnected={false}
              transcript={[]}
              onConnect={() => {}}
              onDisconnect={() => {}}
              onMinimize={() => {}}
              disableTypewriter={false}
            />
          ),
          insight: (
            <InsightPanelPreview 
              agentColor={DEMO_COLOR} 
              glowColor={DEMO_GLOW}
              displayMode={insightMode}
              startIndex={selectedInsightIndex}
              onSelectInsight={(index) => {
                // Switch to browse mode and show the selected insight
                setSelectedInsightIndex(index);
                setInsightMode('browse');
              }}
              onBackToList={() => {
                // Return to list view
                setInsightMode('list');
                setSelectedInsightIndex(undefined);
              }}
              onStartDemo={() => {
                // Start auto-play demo
                setInsightMode('demo');
                setSelectedInsightIndex(0);
              }}
            />
          )
        };
    }
  };

  const panels = renderPanels();

  return (
    <div className="min-h-screen bg-background p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-1">Panel Style Preview</h1>
          <p className="text-sm text-muted-foreground">
            Compare the full 3-panel interface across different styling approaches. 
            <span className="font-medium text-primary"> ★ Cards Unified uses REAL production components.</span>
          </p>
        </div>

        {/* Style Selector + Theme Toggle */}
        <div className="flex flex-wrap items-center gap-2 mb-4">
          {STYLE_VARIANTS.map(variant => (
            <Button
              key={variant.id}
              variant={selectedStyle === variant.id ? 'default' : 'outline'}
              onClick={() => setSelectedStyle(variant.id)}
              className="flex-col items-start h-auto py-2 px-3"
              size="sm"
            >
              <span className="font-semibold text-xs">{variant.name}</span>
              <span className="text-[10px] opacity-70 font-normal">{variant.description}</span>
            </Button>
          ))}
          
          {/* Theme Toggle */}
          <Button
            variant="outline"
            size="sm"
            onClick={toggleTheme}
            className="ml-auto h-10 px-4 gap-2"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            <span className="text-xs">{isDark ? 'Light Mode' : 'Dark Mode'}</span>
          </Button>
        </div>

        {/* ═══════════════════════════════════════════════════════════════════════════
            STATE MATRIX CONTROLS - Pre-Call / In-Call + Turn State Selector
            Only visible when Cards Unified is selected
        ═══════════════════════════════════════════════════════════════════════════ */}
        {selectedStyle === 'cards-unified' && (
          <div className="flex flex-wrap items-center gap-3 mb-6 p-3 rounded-lg bg-muted/50 border border-border">
            {/* Pre-Call / In-Call Toggle */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground">Mode:</span>
              <div className="flex rounded-lg overflow-hidden border border-border">
                <Button
                  variant={callMode === 'pre-call' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setCallMode('pre-call')}
                  className="h-8 px-3 rounded-none gap-1.5"
                >
                  <PhoneIncoming className="w-3.5 h-3.5" />
                  <span className="text-xs">Pre-Call</span>
                </Button>
                <Button
                  variant={callMode === 'in-call' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setCallMode('in-call')}
                  className="h-8 px-3 rounded-none gap-1.5"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span className="text-xs">In-Call</span>
                </Button>
              </div>
            </div>

            {/* Turn State Selector - Only visible in In-Call mode */}
            {callMode === 'in-call' && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-muted-foreground">Turn State:</span>
                <div className="flex rounded-lg overflow-hidden border border-border">
                  <Button
                    variant={turnState === 'listening' ? 'default' : 'ghost'}
                    size="sm"
                    onClick={() => setTurnState('listening')}
                    className="h-8 px-3 rounded-none gap-1.5"
                    style={turnState === 'listening' ? { backgroundColor: '#22c55e' } : undefined}
                  >
                    <Ear className="w-3.5 h-3.5" />
                    <span className="text-xs">Listening</span>
                  </Button>
                  <Button
                    variant={turnState === 'thinking' ? 'default' : 'ghost'}
                    size="sm"
                    onClick={() => setTurnState('thinking')}
                    className="h-8 px-3 rounded-none gap-1.5"
                    style={turnState === 'thinking' ? { backgroundColor: '#000000', color: '#ffffff' } : undefined}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span className="text-xs">Thinking</span>
                  </Button>
                  <Button
                    variant={turnState === 'agent_speaking' ? 'default' : 'ghost'}
                    size="sm"
                    onClick={() => setTurnState('agent_speaking')}
                    className="h-8 px-3 rounded-none gap-1.5"
                    style={turnState === 'agent_speaking' ? { backgroundColor: DEMO_COLOR } : undefined}
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span className="text-xs">Speaking</span>
                  </Button>
                </div>
              </div>
            )}

            {/* Insight Panel Mode Toggle */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground">Insights:</span>
              <div className="flex rounded-lg overflow-hidden border border-border">
                <Button
                  variant={insightMode === 'list' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setInsightMode('list')}
                  className="h-8 px-3 rounded-none gap-1.5"
                >
                  <List className="w-3.5 h-3.5" />
                  <span className="text-xs">List</span>
                </Button>
                <Button
                  variant={insightMode === 'browse' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setInsightMode('browse')}
                  className="h-8 px-3 rounded-none gap-1.5"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span className="text-xs">Browse</span>
                </Button>
                <Button
                  variant={insightMode === 'demo' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setInsightMode('demo')}
                  className="h-8 px-3 rounded-none gap-1.5"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span className="text-xs">Demo</span>
                </Button>
              </div>
            </div>

            {/* State description */}
            <div className="ml-auto text-xs text-muted-foreground">
              {callMode === 'pre-call' 
                ? '📞 Shows SmartCallButton + static greeting'
                : `🎙️ Shows CallStatusIndicator (${turnState}) + End Call button`
              }
            </div>
          </div>
        )}

        {/* Full 3-Panel Preview */}
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-foreground mb-3">Full Interface Preview</h2>
          <div 
            className="rounded-2xl p-2 md:p-3"
            style={{
              background: isDark 
                ? 'linear-gradient(135deg, hsl(220 20% 8%) 0%, hsl(220 25% 12%) 100%)'
                : 'linear-gradient(135deg, hsl(220 20% 96%) 0%, hsl(220 25% 92%) 100%)',
              border: `2px solid ${DEMO_COLOR}30`,
            }}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={selectedStyle}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.2 }}
                className="flex gap-2 md:gap-3 h-[420px]"
              >
                {/* Context Panel - 30% */}
                <div className="w-[28%] h-full">
                  {panels.context}
                </div>
                {/* Chat Panel - 40% */}
                <div className="w-[44%] h-full">
                  {panels.chat}
                </div>
                {/* Insight Panel - 30% */}
                <div className="w-[28%] h-full">
                  {panels.insight}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Design Specs Panel - Live from Database */}
        <DesignSpecsPanel />
      </div>
    </div>
  );
};

export default PanelStyleDemo;
