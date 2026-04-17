import { useState, useRef, useCallback, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTheme } from "next-themes";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { Sparkles, ArrowRight, Palette, User, Info, Mic, Phone, Lock, FileText, Database, Code, Settings2, BarChart3, Shield, Lightbulb, Zap, RefreshCw, GitBranch, Users, Target, MessageSquare, Timer, Star, ClipboardCheck, ChevronRight, X, Mail, Building2, Megaphone, Clock, Flag, Heart, RotateCcw } from "lucide-react";
import BrandName from "@/components/BrandName";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import ChatPanel from "@/components/chat/ChatPanel";
import DynamicContextPanel from "@/components/chat/DynamicContextPanel";
import ColorSpectrumSlider from "@/components/admin/ColorSpectrumSlider";
import { ContextFieldValue } from "@/types/contextPhases";
import { UnifiedCard, UnifiedCardHeader, UnifiedCardTitle, UnifiedCardSubtitle, UnifiedCardContent, UnifiedCardFooter } from '@/components/ui/UnifiedCard';
import {
  CARDS_UNIFIED_LAYOUT,
  CARDS_UNIFIED_TYPOGRAPHY,
  CARDS_UNIFIED_BACKGROUNDS,
  CARDS_UNIFIED_SHADOWS,
  CARDS_UNIFIED_ICONS,
  buildHeaderClasses,
  buildFooterClasses,
} from '@/config/cardsUnified';
import { 
  SpeedToLeadCard, 
  LeadReactivationCard, 
  FollowupGapCard, 
  LeadCapacityCard, 
  ResponseHeatmapCard, 
  LeadSourceROICard, 
  FollowupFatigueCard, 
  LeadAgingCard, 
  ReviewImpactCard, 
  ColdLeadRevivalCard 
} from '@/components/insights';

// Featured agents to showcase (same as configurator page)
const FEATURED_AGENT_NAMES = ['Ava', 'Sophia', 'Anna', 'Michael', 'Marcus', 'Leo'];

// Calculate relative luminance and return appropriate text color
const getContrastTextColor = (hexColor: string): string => {
  const hex = hexColor.replace('#', '');
  const r = parseInt(hex.substring(0, 2), 16) / 255;
  const g = parseInt(hex.substring(2, 4), 16) / 255;
  const b = parseInt(hex.substring(4, 6), 16) / 255;
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.5 ? '#000000' : '#ffffff';
};

// Generate header gradient
const getHeaderGradient = (hexColor: string): string => {
  const hex = hexColor.replace('#', '');
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  const lighterR = Math.min(255, Math.round(r + (255 - r) * 0.2));
  const lighterG = Math.min(255, Math.round(g + (255 - g) * 0.2));
  const lighterB = Math.min(255, Math.round(b + (255 - b) * 0.2));
  const darkerR = Math.round(r * 0.8);
  const darkerG = Math.round(g * 0.8);
  const darkerB = Math.round(b * 0.8);
  return `linear-gradient(180deg, rgb(${lighterR}, ${lighterG}, ${lighterB}) 0%, ${hexColor} 50%, rgb(${darkerR}, ${darkerG}, ${darkerB}) 100%)`;
};

// Demo insight configurations for the 10 interactive calculators
const DEMO_INSIGHTS = [
  { type: 'speed_to_lead', title: 'Speed-to-Lead Calculator', subtitle: 'Speed To_lead', icon: Zap },
  { type: 'lead_reactivation', title: 'Lead Reactivation', subtitle: 'Cold Lead ROI', icon: RefreshCw },
  { type: 'followup_gap', title: 'Follow-Up Gap Analysis', subtitle: '7-Day Sequence', icon: GitBranch },
  { type: 'lead_capacity', title: 'Lead Capacity', subtitle: 'Team Efficiency', icon: Users },
  { type: 'response_heatmap', title: 'Response Heatmap', subtitle: '24-Hour Analysis', icon: BarChart3 },
  { type: 'lead_source_roi', title: 'Source ROI Ranker', subtitle: 'CPA vs LTV', icon: Target },
  { type: 'followup_fatigue', title: 'Fatigue Detector', subtitle: 'Contact Frequency', icon: MessageSquare },
  { type: 'lead_aging', title: 'Lead Aging Cost', subtitle: 'Value Decay Timer', icon: Timer },
  { type: 'review_impact', title: 'Review Impact', subtitle: 'Star Rating ROI', icon: Star },
  { type: 'cold_lead_revival', title: 'Revival Scorecard', subtitle: 'Quick Assessment', icon: ClipboardCheck },
];

// Static preview insights panel with cycling demos - matches InsightPanel styling
const InsightPanelPreview = ({ agentColor, glowColor, panelStyle = 'cards-unified' }: { agentColor: string; glowColor: string; panelStyle?: 'branded' | 'cards-unified' }) => {
  const { resolvedTheme } = useTheme();
  const textOnColor = getContrastTextColor(agentColor);
  const headerGradient = getHeaderGradient(agentColor);
  const [currentDemoIndex, setCurrentDemoIndex] = useState(0);

  // Auto-cycle through demos every 2.5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentDemoIndex((prev) => (prev + 1) % DEMO_INSIGHTS.length);
    }, 2500);
    return () => clearInterval(interval);
  }, []);

  const currentDemo = DEMO_INSIGHTS[currentDemoIndex];
  const IconComponent = currentDemo.icon;

  // Render the appropriate insight card based on type
  const renderInsightCard = () => {
    const commonProps = {
      color: agentColor,
      insightId: `demo-${currentDemo.type}`,
      onInteraction: () => {},
    };

    switch (currentDemo.type) {
      case 'speed_to_lead':
        return <SpeedToLeadCard content={{ responseTimeMinutes: 30, baseConversionRate: 0.35, monthlyLeads: 500, averageDealValue: 2500 }} {...commonProps} />;
      case 'lead_reactivation':
        return <LeadReactivationCard content={{ leadAgeDays: 90, totalColdLeads: 500, reactivationCost: 50, expectedReactivationRate: 0.08, averageDealValue: 2000 }} {...commonProps} />;
      case 'followup_gap':
        return <FollowupGapCard content={{ touchpoints: [{ day: 1, completed: true, type: 'email' }, { day: 2, completed: true, type: 'call' }, { day: 3, completed: false, type: 'email' }, { day: 5, completed: true, type: 'text' }, { day: 7, completed: false, type: 'call' }], avgDealValue: 2500, monthlyLeads: 100 }} {...commonProps} />;
      case 'lead_capacity':
        return <LeadCapacityCard content={{ incomingLeadsPerDay: 50, teamCapacity: 40, avgTimePerLead: 15, hourlyRate: 50 }} {...commonProps} />;
      case 'response_heatmap':
        return <ResponseHeatmapCard content={{ hourlyData: Array.from({length: 24}, (_, i) => ({ hour: i, conversionRate: Math.random() * 0.3 + 0.1, leadCount: Math.floor(Math.random() * 20) + 5 })), bestHour: 10, worstHour: 3 }} {...commonProps} />;
      case 'lead_source_roi':
        return <LeadSourceROICard content={{ sources: [{ name: 'Google Ads', costPerAcquisition: 120, lifetimeValue: 800, leadCount: 150, conversionRate: 0.22 }, { name: 'Facebook', costPerAcquisition: 80, lifetimeValue: 500, leadCount: 200, conversionRate: 0.15 }, { name: 'Referrals', costPerAcquisition: 30, lifetimeValue: 1200, leadCount: 50, conversionRate: 0.35 }] }} {...commonProps} />;
      case 'followup_fatigue':
        return <FollowupFatigueCard content={{ contactsPerWeek: 4, currentEngagementRate: 0.25, optimalFrequency: 3, engagementByFrequency: [{ frequency: 1, engagement: 0.35 }, { frequency: 2, engagement: 0.40 }, { frequency: 3, engagement: 0.42 }, { frequency: 4, engagement: 0.32 }, { frequency: 5, engagement: 0.20 }] }} {...commonProps} />;
      case 'lead_aging':
        return <LeadAgingCard content={{ leadValue: 5000, depreciationRatePerDay: 0.03, currentAgeDays: 14, maxAgeDays: 60 }} {...commonProps} />;
      case 'review_impact':
        return <ReviewImpactCard content={{ currentRating: 4.2, currentReviewCount: 89, monthlyLeads: 200, avgDealValue: 1500 }} {...commonProps} />;
      case 'cold_lead_revival':
        return <ColdLeadRevivalCard content={{ questions: [{ question: 'Recently opened email?', answer: 'yes', weight: 25 }, { question: 'Visited website in 30 days?', answer: 'maybe', weight: 20 }, { question: 'Previously purchased?', answer: 'no', weight: 35 }], potentialValue: 2500 }} {...commonProps} />;
      default:
        return null;
    }
  };

  // Cards Unified Style
  if (panelStyle === 'cards-unified') {
    return (
      <UnifiedCard topBorderColor={agentColor} hoverable={false} className="h-full flex flex-col overflow-hidden p-0">
        {/* Header - Using centralized constants */}
        <div className={buildHeaderClasses()}>
          <div className="flex items-center gap-2">
            {/* Solid colored icon container */}
            <div 
              className={CARDS_UNIFIED_ICONS.header.containerClass}
              style={{ backgroundColor: agentColor }}
            >
              <Lightbulb className={CARDS_UNIFIED_ICONS.header.iconClass} strokeWidth={CARDS_UNIFIED_ICONS.header.iconStrokeWidth} />
            </div>
            <div>
              <UnifiedCardTitle className={`${CARDS_UNIFIED_TYPOGRAPHY.title} mb-0`}>Visual Insights</UnifiedCardTitle>
              <UnifiedCardSubtitle className={`mb-0 ${CARDS_UNIFIED_TYPOGRAPHY.subtitle}`}>AI-Generated Analysis</UnifiedCardSubtitle>
            </div>
          </div>
        </div>
        <ScrollArea className="flex-1">
          <UnifiedCardContent className="p-3">
            <AnimatePresence mode="wait">
              <motion.div key={currentDemoIndex} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.3 }}>
                {/* Insight card bubble - matches Cards Unified bubble style */}
                <div className="bg-background border border-border/60 shadow-sm rounded-lg overflow-hidden">
                  <div className="flex items-center justify-between p-2 border-b border-border/30">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${agentColor}15` }}>
                        <IconComponent className="w-3.5 h-3.5" style={{ color: agentColor }} />
                      </div>
                      <div>
                        <h3 className="font-medium text-[11px]">{currentDemo.title}</h3>
                        <p className="text-[10px] text-muted-foreground">{currentDemo.subtitle}</p>
                      </div>
                    </div>
                    <X className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <div className="p-2">{renderInsightCard()}</div>
                </div>
              </motion.div>
            </AnimatePresence>
          </UnifiedCardContent>
        </ScrollArea>
        {/* Footer - Using centralized constants */}
        <UnifiedCardFooter className={buildFooterClasses()}>
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: agentColor }} />
              <span className="text-xs font-medium text-foreground">Demo {currentDemoIndex + 1}/{DEMO_INSIGHTS.length}</span>
            </div>
            <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
              <span className="flex items-center gap-1">Next <ChevronRight className="w-3 h-3" /></span>
              <span className="opacity-60">Exit</span>
            </div>
          </div>
          <div className="h-1 bg-muted rounded-full overflow-hidden">
            <motion.div className="h-full rounded-full" style={{ backgroundColor: agentColor }} initial={{ width: '0%' }} animate={{ width: `${((currentDemoIndex + 1) / DEMO_INSIGHTS.length) * 100}%` }} transition={{ duration: 0.3 }} />
          </div>
        </UnifiedCardFooter>
      </UnifiedCard>
    );
  }

  // Branded Style (default)
  return (
    <div 
      className="h-full flex flex-col bg-card rounded-2xl shadow-lg overflow-hidden"
      style={{
        border: `1px solid ${agentColor}`,
        boxShadow: resolvedTheme === 'dark' 
          ? `0 0 30px ${glowColor}40, 0 0 60px ${glowColor}20, inset 0 1px 0 rgba(255,255,255,0.05)`
          : `0 0 20px ${agentColor}20`,
      }}
    >
      {/* Inner border */}
      <div className="relative flex flex-col flex-1 min-h-0 rounded-[15px] overflow-hidden" style={{ border: '1px solid #000000' }}>
        {/* Header */}
        <div 
          className="py-[6px] rounded-t-[12px] h-[70px] flex items-center justify-start lg:justify-center relative overflow-hidden px-0 lg:px-[6px]"
          style={{
            background: headerGradient,
            borderBottom: `2px solid ${textOnColor === '#ffffff' ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.15)'}`,
            boxShadow: `
              0 4px 12px rgba(0,0,0,0.3), 
              0 2px 4px rgba(0,0,0,0.2), 
              inset 0 2px 0 ${textOnColor === '#ffffff' ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.4)'},
              inset 0 1px 2px ${textOnColor === '#ffffff' ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.25)'}, 
              inset 0 -2px 0 rgba(0,0,0,0.2), 
              inset 0 -1px 3px rgba(0,0,0,0.15)
            `,
          }}
        >
          <div className="absolute inset-0 pointer-events-none rounded-t-[12px]" style={{
            background: `linear-gradient(135deg, transparent 0%, ${textOnColor === '#ffffff' ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.15)'} 25%, transparent 50%, ${textOnColor === '#ffffff' ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.1)'} 75%, transparent 100%)`
          }} />
          
          <div className="relative z-10 flex w-full lg:w-auto items-center justify-start lg:justify-center gap-0 max-w-full overflow-hidden px-0">
            <Lightbulb className="w-10 h-10 flex-shrink-0" style={{ color: textOnColor }} />
            <div className="text-left lg:text-center flex flex-col gap-0.5">
              <h2 className="text-xl font-bold leading-tight truncate" style={{ color: textOnColor }}>
                Visual Insights
              </h2>
              <p className="text-base font-normal leading-tight truncate" style={{ color: textOnColor, opacity: 0.85 }}>
                AI-Generated Insights
              </p>
            </div>
          </div>
        </div>

        {/* Insight Card with Fade Animation */}
        <ScrollArea className="flex-1 min-h-0 bg-muted/30">
          <div className="p-3">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentDemoIndex}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
                className="bg-card rounded-xl border border-border/50 overflow-hidden"
                style={{ boxShadow: `0 2px 8px ${agentColor}10` }}
              >
                {/* Card Header */}
                <div 
                  className="px-3 py-2 flex items-center justify-between"
                  style={{ background: `linear-gradient(135deg, ${agentColor}15 0%, transparent 100%)` }}
                >
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <div 
                      className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                      style={{ background: `linear-gradient(135deg, ${agentColor}30, ${agentColor}10)` }}
                    >
                      <IconComponent className="w-3.5 h-3.5" style={{ color: agentColor }} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-sm truncate">{currentDemo.title}</h3>
                      <p className="text-xs text-muted-foreground truncate">{currentDemo.subtitle}</p>
                    </div>
                  </div>
                  <X className="w-4 h-4 text-muted-foreground shrink-0" />
                </div>

                {/* Card Content */}
                <div className="px-3 py-3 border-t border-border/30">
                  {renderInsightCard()}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </ScrollArea>

        {/* Footer with Demo Progress */}
        <div 
          className="min-h-[72px] px-3 py-2 flex flex-col justify-center rounded-b-[12px]"
          style={{
            background: `linear-gradient(180deg, ${agentColor}dd 0%, ${agentColor} 50%, ${agentColor}cc 100%)`,
            borderTop: `2px solid ${textOnColor === '#ffffff' ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.15)'}`,
            boxShadow: `
              0 -4px 12px rgba(0,0,0,0.2),
              inset 0 2px 0 ${textOnColor === '#ffffff' ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.3)'},
              inset 0 -1px 0 rgba(0,0,0,0.2)
            `,
          }}
        >
          <div className="flex items-center justify-between" style={{ color: textOnColor }}>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-amber-400" />
              <span className="text-sm font-medium">Demo {currentDemoIndex + 1}/{DEMO_INSIGHTS.length}</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm flex items-center gap-1 opacity-80">
                Next <ChevronRight className="w-3 h-3" />
              </span>
              <span className="text-sm opacity-60">Exit</span>
            </div>
          </div>
          {/* Progress bar */}
          <div className="mt-2 h-1 bg-black/20 rounded-full overflow-hidden">
            <motion.div 
              className="h-full rounded-full bg-amber-400"
              initial={{ width: '0%' }}
              animate={{ width: `${((currentDemoIndex + 1) / DEMO_INSIGHTS.length) * 100}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

// Demo context fields - matches UNIFIED_CONTEXT_CONFIG with proper icons and labels
const DEMO_FIELDS: ContextFieldValue[] = [{
  key: 'customer_name',
  label: 'Full Name',
  value: '',
  icon: User
}, {
  key: 'customer_phone',
  label: 'Phone',
  value: '',
  icon: Phone
}, {
  key: 'customer_email',
  label: 'Email',
  value: '',
  icon: Mail
}, {
  key: 'business_name_industry',
  label: 'Business Name/Industry',
  value: '',
  icon: Building2
}, {
  key: 'primary_business_challenge',
  label: 'Primary Business Challenge',
  value: '',
  icon: Target
}, {
  key: 'how_heard_about_you',
  label: 'How They Heard About You',
  value: '',
  icon: Megaphone
}, {
  key: 'best_time_to_connect',
  label: 'Best Time to Connect',
  value: '',
  icon: Clock
}, {
  key: 'current_goals_priorities',
  label: 'Current Goals/Priorities',
  value: '',
  icon: Flag
}, {
  key: 'engagement_sentiment',
  label: 'Sentiment',
  value: '',
  icon: Heart
}];
const CLIENT_FIELDS: ContextFieldValue[] = [{
  key: 'client_name_real',
  label: 'CLIENT NAME',
  value: ''
}, {
  key: 'client_email_real',
  label: 'CLIENT EMAIL',
  value: ''
}, {
  key: 'client_business_type',
  label: 'BUSINESS TYPE',
  value: ''
}, {
  key: 'client_notes',
  label: 'NOTES',
  value: ''
}];

// Tab configuration - matches AgentConfigurator exactly
const TABS = [{
  id: 'colors',
  label: 'Colors',
  icon: Palette,
  locked: false
}, {
  id: 'avatar',
  label: 'Avatar',
  icon: User,
  locked: false
}, {
  id: 'info',
  label: 'Info',
  icon: Info,
  locked: false
}, {
  id: 'personality',
  label: 'Personality',
  icon: Sparkles,
  locked: false
}, {
  id: 'voice',
  label: 'Voice',
  icon: Mic,
  locked: false
}, {
  id: 'phone',
  label: 'Phone',
  icon: Phone,
  locked: false
}, {
  id: 'prompt',
  label: 'Prompt',
  icon: FileText,
  locked: true
}, {
  id: 'context',
  label: 'Context',
  icon: Database,
  locked: true
}, {
  id: 'knowledge',
  label: 'Knowledge',
  icon: FileText,
  locked: true
}, {
  id: 'tools',
  label: 'Tools',
  icon: Code,
  locked: true
}, {
  id: 'outputs',
  label: 'Outputs',
  icon: Settings2,
  locked: true
}, {
  id: 'analysis',
  label: 'Analysis',
  icon: BarChart3,
  locked: true
}, {
  id: 'advanced',
  label: 'Advanced',
  icon: Shield,
  locked: true
}];
interface Agent {
  id: string;
  name: string;
  role: string;
  avatar_url?: string;
  description?: string;
  primary_color?: string;
  secondary_color?: string;
  glow_color?: string;
  personality_traits?: string[];
}
export const DynamicConfiguratorShowcase = () => {
  const {
    resolvedTheme
  } = useTheme();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('colors');
  const [selectedAgentIndex, setSelectedAgentIndex] = useState(0);

  // Fetch featured agents from database
  const {
    data: featuredAgents = []
  } = useQuery({
    queryKey: ["showcase-featured-agents"],
    queryFn: async () => {
      const {
        data,
        error
      } = await supabase.from('agents').select('*').eq('is_featured', true).eq('is_active', true);
      if (error) throw error;

      // Filter by featured agent names and sort by feature_priority (1-6)
      const filtered = (data || []).filter(a => FEATURED_AGENT_NAMES.includes(a.name));
      return filtered.sort((a, b) => (a.feature_priority || 999) - (b.feature_priority || 999));
    }
  });

  // Get current agent based on selection
  const currentAgent = featuredAgents[selectedAgentIndex] || null;

  // Live config for color modifications
  const [liveColorConfig, setLiveColorConfig] = useState<{
    primary_color?: string;
    secondary_color?: string;
    glow_color?: string;
  }>({});
  

  // Effective agent with live color overrides
  const agentConfig = currentAgent ? {
    ...currentAgent,
    primary_color: liveColorConfig.primary_color || currentAgent.primary_color,
    secondary_color: liveColorConfig.secondary_color || currentAgent.secondary_color,
    glow_color: liveColorConfig.glow_color || currentAgent.glow_color
  } : null;

  // Fade state for agent transitions
  const [isFading, setIsFading] = useState(false);

  // Auto-rotate agents every 5 seconds with fade effect
  useEffect(() => {
    if (featuredAgents.length === 0) return;
    const interval = setInterval(() => {
      // Start fade out
      setIsFading(true);

      // After fade out completes, change agent and fade back in
      setTimeout(() => {
        setSelectedAgentIndex(prev => (prev + 1) % featuredAgents.length);
        setLiveColorConfig({}); // Reset color overrides when agent changes
        setIsFading(false);
      }, 400); // Match the CSS transition duration
    }, 5000);
    return () => clearInterval(interval);
  }, [featuredAgents.length]);

  // Draggable panel state - matches AgentConfigurator
  const [panelTopPercent, setPanelTopPercent] = useState(52);
  const isDraggingRef = useRef(false);
  const startYRef = useRef(0);
  const startTopRef = useRef(52);

  // Drag handlers - identical to AgentConfigurator
  const handleDragStart = useCallback((clientY: number) => {
    isDraggingRef.current = true;
    startYRef.current = clientY;
    startTopRef.current = panelTopPercent;
    document.body.style.cursor = 'grabbing';
    document.body.style.userSelect = 'none';
  }, [panelTopPercent]);
  const handleDragMove = useCallback((clientY: number) => {
    if (!isDraggingRef.current) return;
    const deltaY = clientY - startYRef.current;
    const deltaPercent = deltaY / window.innerHeight * 100;
    const newTop = Math.min(85, Math.max(20, startTopRef.current + deltaPercent));
    setPanelTopPercent(newTop);
  }, []);
  const handleDragEnd = useCallback(() => {
    isDraggingRef.current = false;
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
  }, []);

  // Mouse events
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    handleDragStart(e.clientY);
    const onMouseMove = (e: MouseEvent) => handleDragMove(e.clientY);
    const onMouseUp = () => {
      handleDragEnd();
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  // Touch events
  const handleTouchStart = (e: React.TouchEvent) => {
    handleDragStart(e.touches[0].clientY);
  };
  const handleTouchMove = (e: React.TouchEvent) => {
    handleDragMove(e.touches[0].clientY);
  };
  const handleTouchEnd = () => {
    handleDragEnd();
  };
  const handleColorChange = (color: string, variants: {
    primary: string;
    secondary: string;
    glow: string;
  }) => {
    setLiveColorConfig({
      primary_color: variants.primary,
      secondary_color: variants.secondary,
      glow_color: variants.glow
    });
  };

  // Navigate to configurator for any non-color interactions
  const handleNavigateToConfigurator = () => {
    navigate('/configurator');
  };
  const handleTabClick = (tabId: string, locked: boolean) => {
    if (tabId === 'colors' && !locked) {
      setActiveTab(tabId);
    } else {
      // All other tabs navigate to configurator
      handleNavigateToConfigurator();
    }
  };

  // Stub handlers for ChatPanel (clicking navigates to configurator)
  const handleConnect = () => handleNavigateToConfigurator();
  const handleDisconnect = () => handleNavigateToConfigurator();
  const handleMinimize = () => handleNavigateToConfigurator();
  if (!agentConfig) {
    return <section className="py-16 md:py-24 bg-gradient-to-b from-primary/5 to-background">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading showcase...</p>
        </div>
      </section>;
  }
  const agentColor = agentConfig.primary_color || '#22c55e';
  return <section className="py-6 sm:py-10 md:py-12 bg-gradient-to-b from-primary/5 to-background overflow-visible">
      <div className="max-w-[1600px] mx-auto px-0 overflow-visible">
        {/* Header */}
        <motion.div 
          initial={{ y: 30, opacity: 0 }}
          whileInView={{ y: 0, opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-6 px-4 sm:px-0"
        >
          <motion.h2 
            initial={{ y: 20, opacity: 0 }}
            whileInView={{ y: 0, opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-2xl md:text-3xl lg:text-4xl font-bold mb-2 text-foreground"
          >
            Customize <BrandName myColor={agentColor} /> To Rep
          </motion.h2>
          <motion.h2 
            initial={{ y: 20, opacity: 0 }}
            whileInView={{ y: 0, opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.15 }}
            className="text-2xl md:text-3xl lg:text-4xl font-bold mb-3 text-foreground"
          >
            <span style={{ color: agentColor, transition: 'color 0.4s ease' }}>My</span>Brand... <span style={{ color: agentColor, transition: 'color 0.4s ease' }}>My</span>Style
          </motion.h2>
          <motion.p 
            initial={{ y: 20, opacity: 0 }}
            whileInView={{ y: 0, opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-lg text-muted-foreground max-w-3xl mx-auto"
          >
            Customize personality, goals, tone, voice, avatar, color, and much more...
          </motion.p>
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            whileInView={{ y: 0, opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="mt-4"
          >
            <Button 
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-base font-semibold text-white hover:opacity-90 hover:shadow-lg transition-all"
              style={{ 
                backgroundColor: agentColor,
                transition: 'background-color 0.4s ease'
              }}
              asChild
            >
              <Link to="/configurator">
                Customize Now
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </motion.div>
        </motion.div>


        {/* Full Configurator Preview - Chat interface with floating overlay configurator */}
        <div className="relative w-full pb-48 sm:pb-32">
          {/* Chat Widget Container - Full height with all content visible */}
          <div className="relative cursor-pointer" onClick={e => {
          // Only navigate if not clicking inside color slider or tab area
          const target = e.target as HTMLElement;
          if (!target.closest('.color-slider-area') && !target.closest('.tab-area')) {
            handleNavigateToConfigurator();
          }
        }} style={{
          background: resolvedTheme === 'dark' ? 'linear-gradient(180deg, hsl(220 20% 14%) 0%, hsl(220 25% 10%) 100%)' : 'linear-gradient(180deg, hsl(220 30% 98%) 0%, hsl(220 25% 94%) 100%)'
        }}>
            {/* Three-Panel Row - Context | Chat | Insights - matching FullAgentShowcaseCard */}
            <div className="px-0" style={{
            opacity: isFading ? 0 : 1,
            transition: 'opacity 400ms ease-in-out'
          }}>
              {/* Mobile: Full-width chat only */}
              <div className="block md:hidden h-[420px]">
                <ChatPanel agent={agentConfig} isConnected={false} transcript={[]} onConnect={handleConnect} onDisconnect={handleDisconnect} onMinimize={handleMinimize} hideScrollContent={true} previewMode={true} />
              </div>
              
              {/* Tablet+: 3-panel layout - matching FullAgentShowcaseCard exactly */}
              <div 
                className="hidden md:flex relative flex-row gap-0 h-[420px] p-1 rounded-2xl overflow-visible bg-background"
                style={{
                  border: `2px solid ${agentColor}30`,
                  boxShadow: resolvedTheme === 'dark' 
                    ? `0 0 40px ${agentConfig.glow_color || agentColor}15, 0 20px 60px rgba(0,0,0,0.4)` 
                    : `0 10px 40px rgba(0,0,0,0.08)`,
                }}
              >
                {/* Context Panel - Left - 30% on tablet, 29% on desktop */}
                <div className="w-[30%] lg:w-[29%] lg:min-w-[326px] h-full shrink-0 lg:shrink pointer-events-none">
                  <DynamicContextPanel currentPhase="unified" demoFields={DEMO_FIELDS} clientFields={CLIENT_FIELDS} agentName={agentConfig.name} agentColor={agentConfig.primary_color} secondaryColor={agentConfig.secondary_color} glowColor={agentConfig.glow_color} />
                </div>

                {/* ChatPanel - Center - 40% on tablet, flex on desktop */}
                <div className="w-[40%] lg:w-auto lg:flex-1 lg:min-w-[308px] h-full shrink-0 lg:shrink pointer-events-none">
                  <ChatPanel agent={agentConfig} isConnected={false} transcript={[]} onConnect={handleConnect} onDisconnect={handleDisconnect} onMinimize={handleMinimize} hideScrollContent={true} previewMode={true} />
                </div>

                {/* Insight Panel - Right - 30% on tablet, 29% on desktop */}
                <div className="w-[30%] lg:w-[29%] lg:min-w-[326px] h-full shrink-0 lg:shrink pointer-events-none">
                  <InsightPanelPreview agentColor={agentConfig.primary_color || '#22c55e'} glowColor={agentConfig.glow_color || agentConfig.primary_color || '#22c55e'} />
                </div>

                {/* Portrait tablet ONLY: Animated rotate hint badge - shown only on md+ portrait, hidden on landscape + desktop */}
                <motion.div 
                  className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 items-center gap-2 px-4 py-2 bg-background/95 backdrop-blur-sm rounded-full shadow-xl border-2 z-20 pointer-events-none hidden md:flex lg:hidden [@media(orientation:landscape)]:!hidden"
                  style={{ 
                    borderColor: agentColor, 
                    boxShadow: `0 4px 20px ${agentColor}40`,
                  }}
                  animate={{ 
                    y: [0, -4, 0],
                    boxShadow: [
                      `0 4px 20px ${agentColor}40`,
                      `0 8px 30px ${agentColor}60`,
                      `0 4px 20px ${agentColor}40`
                    ]
                  }}
                  transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                >
                  <motion.div
                    animate={{ rotate: [0, -15, 15, 0] }}
                    transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                  >
                    <RotateCcw className="w-5 h-5" style={{ color: agentColor }} />
                  </motion.div>
                  <span className="text-sm font-medium whitespace-nowrap" style={{ color: agentColor }}>Rotate for full view</span>
                </motion.div>
              </div>
            </div>

            {/* Configurator Panel - Floating overlay, compact height */}
            <div 
              className="absolute left-0 right-0 flex flex-col z-20 bg-card border-2 border-border"
              style={{
                top: `${panelTopPercent}%`,
                borderRadius: '20px',
                boxShadow: `0 -10px 30px ${agentColor}20, 0 -4px 15px ${agentColor}15, 0 10px 30px rgba(0,0,0,0.25)`
              }}
            >
              {/* Drag handle visual + Header */}
              <div
                className="flex flex-col items-center pt-3 pb-3 cursor-grab active:cursor-grabbing select-none relative py-[6px] border-b border-border"
                style={{ background: `linear-gradient(180deg, ${agentColor}15 0%, transparent 100%)` }}
                onMouseDown={handleMouseDown}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
              >
                {/* Drag handle indicator */}
                <div className="w-16 h-1.5 rounded-full mb-3 transition-all hover:w-20 bg-muted-foreground/30" />
              </div>

            {/* Tabs and Content */}
            <Tabs value={activeTab} className="flex flex-col flex-1 min-h-0 tab-area">
              {/* Tab Navigation */}
              <div className="px-4 py-2 overflow-x-auto flex-shrink-0 bg-muted/50 border-b border-border">
                <TabsList className="h-auto bg-transparent gap-1.5 flex-nowrap inline-flex w-max p-1">
                  {TABS.map(tab => {
                    const isActive = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        onClick={e => {
                          e.stopPropagation();
                          handleTabClick(tab.id, tab.locked);
                        }}
                        className={`px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all whitespace-nowrap border ${
                          tab.locked ? 'cursor-pointer opacity-50' : 'hover:scale-105'
                        } ${
                          isActive
                            ? 'text-white border-transparent'
                            : 'bg-muted text-muted-foreground border-border hover:text-foreground'
                        }`}
                        style={isActive ? {
                          background: 'linear-gradient(90deg, #F97316, #EAB308, #22C55E, #3B82F6, #8B5CF6, #EC4899)',
                          boxShadow: '0 4px 12px rgba(139, 92, 246, 0.4)',
                          transform: 'translateY(-1px)'
                        } : {}}
                      >
                        <tab.icon className="w-3.5 h-3.5" />
                        {tab.label}
                        {tab.locked && <Lock className="w-2.5 h-2.5 ml-0.5" />}
                      </button>
                    );
                  })}
                </TabsList>
              </div>

              {/* Tab Content */}
              <div className="p-4 color-slider-area bg-background" onClick={e => e.stopPropagation()}>
                {activeTab === 'colors' && (
                  <div className="p-4 rounded-xl bg-card border border-border">
                    <ColorSpectrumSlider
                      value={agentConfig.primary_color}
                      onChange={handleColorChange}
                    />
                  </div>
                )}

                {activeTab !== 'colors' && (
                  <div className="p-4 rounded-xl text-center bg-card border border-border">
                    <p className="text-muted-foreground text-sm">
                      Click to customize {activeTab} options
                    </p>
                  </div>
                )}
              </div>
            </Tabs>

            {/* Compact Footer */}
            <div
              className="flex items-center justify-center py-1.5 px-4 bg-muted border-t border-border"
              style={{
                borderBottomLeftRadius: '17px',
                borderBottomRightRadius: '17px'
              }}
            >
              <p className="text-xs text-muted-foreground font-medium">
                Powered by NATYV AI
              </p>
            </div>

            </div>
          </div>
        </div>
      </div>
    </section>;
};