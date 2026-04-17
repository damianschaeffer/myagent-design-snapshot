import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from 'next-themes';
import { Lightbulb, Zap, RefreshCw, GitBranch, Users, BarChart3, Target, MessageSquare, Timer, Star, ClipboardCheck, ChevronRight, X, Calendar, DollarSign, TrendingUp, CheckCircle2, RotateCcw } from 'lucide-react';
import ChatPanel from '@/components/chat/ChatPanel';
import DynamicContextPanel from '@/components/chat/DynamicContextPanel';
import { useDynamicContext } from '@/hooks/useDynamicContext';
import { ScrollArea } from '@/components/ui/scroll-area';
import { UnifiedCard } from '@/components/ui/UnifiedCard';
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
import {
  CARDS_UNIFIED_LAYOUT,
  CARDS_UNIFIED_TYPOGRAPHY,
  CARDS_UNIFIED_SHADOWS,
  CARDS_UNIFIED_BACKGROUNDS,
  CARDS_UNIFIED_ICONS,
  buildHeaderClasses,
  buildFooterClasses,
} from '@/config/cardsUnified';

interface Agent {
  id: string;
  name: string;
  role: string;
  description: string | null;
  avatar_url: string | null;
  primary_color: string | null;
  secondary_color?: string | null;
  glow_color: string | null;
  personality_traits?: string[] | null;
}

interface FullAgentShowcaseCardProps {
  agent: Agent;
}

// Display modes for insight panel
export type InsightDisplayMode = 'list' | 'browse' | 'demo';

interface InsightPanelPreviewProps {
  agentColor: string;
  glowColor: string;
  /** Display mode: 'list' (all items), 'browse' (manual single), 'demo' (auto-play) */
  displayMode?: InsightDisplayMode;
  /** Callback when user selects an insight from the list */
  onSelectInsight?: (index: number) => void;
  /** Callback to return to list view */
  onBackToList?: () => void;
  /** Callback to switch to demo mode */
  onStartDemo?: () => void;
  /** Starting index for single card view */
  startIndex?: number;
}

// Demo insight configurations for the 10 interactive calculators
// Icons match the Context panel field-style icons for visual consistency
const DEMO_INSIGHTS = [
  { type: 'speed_to_lead', title: 'Source ROI Ranker', subtitle: 'CPA vs LTV', icon: Target },
  { type: 'lead_reactivation', title: 'Fatigue Detector', subtitle: 'Contact Frequency', icon: MessageSquare },
  { type: 'followup_gap', title: 'Lead Aging Cost', subtitle: 'Value Decay Timer', icon: Timer },
  { type: 'lead_capacity', title: 'Review Impact', subtitle: 'Star Rating ROI', icon: Star },
  { type: 'response_heatmap', title: 'Revival Scorecard', subtitle: 'Quick Assessment', icon: ClipboardCheck },
  { type: 'lead_source_roi', title: 'Speed Calculator', subtitle: 'Response Time', icon: Zap },
  { type: 'followup_fatigue', title: 'Lead Reactivation', subtitle: 'Cold Lead ROI', icon: RefreshCw },
  { type: 'lead_aging', title: 'Follow-Up Gap', subtitle: '7-Day Sequence', icon: GitBranch },
  { type: 'review_impact', title: 'Lead Capacity', subtitle: 'Team Efficiency', icon: Users },
  { type: 'cold_lead_revival', title: 'Response Heatmap', subtitle: '24-Hour Analysis', icon: BarChart3 },
];

// Static preview insights panel - USES CARDS UNIFIED STYLING with centralized config
// Matches the production InsightPanelInline exactly for visual parity
export const InsightPanelPreview = ({ 
  agentColor, 
  glowColor, 
  displayMode = 'list', 
  onSelectInsight, 
  onBackToList, 
  onStartDemo,
  startIndex 
}: InsightPanelPreviewProps) => {
  const { resolvedTheme } = useTheme();
  const [currentDemoIndex, setCurrentDemoIndex] = useState(startIndex ?? 0);

  // Update index when startIndex changes (from list selection)
  useEffect(() => {
    if (startIndex !== undefined) {
      setCurrentDemoIndex(startIndex);
    }
  }, [startIndex]);

  // Auto-cycle for demo mode only - 5 seconds per insight for proper reading time
  useEffect(() => {
    if (displayMode !== 'demo') return;
    const interval = setInterval(() => {
      setCurrentDemoIndex((prev) => (prev + 1) % DEMO_INSIGHTS.length);
    }, 5000); // 5 seconds - slow enough to absorb info
    return () => clearInterval(interval);
  }, [displayMode]);

  // Manual navigation
  const handleNext = () => {
    setCurrentDemoIndex((prev) => (prev + 1) % DEMO_INSIGHTS.length);
  };
  
  const handlePrev = () => {
    setCurrentDemoIndex((prev) => (prev - 1 + DEMO_INSIGHTS.length) % DEMO_INSIGHTS.length);
  };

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

  // CARDS UNIFIED STYLE - Using UnifiedCard for visual parity
  return (
    <UnifiedCard 
      topBorderColor={agentColor} 
      hoverable={false} 
      className="h-full flex flex-col overflow-hidden p-0"
    >
      {/* Cards Unified Header - Using centralized config */}
      <div className={buildHeaderClasses()}>
        <div className="flex items-center gap-2">
          {/* Solid colored icon container - using centralized icon config */}
          <div 
            className={CARDS_UNIFIED_ICONS.header.containerClass}
            style={{ backgroundColor: agentColor }}
          >
            <Lightbulb className={CARDS_UNIFIED_ICONS.header.iconClass} strokeWidth={CARDS_UNIFIED_ICONS.header.iconStrokeWidth} />
          </div>
          <div>
            <h2 className={`${CARDS_UNIFIED_TYPOGRAPHY.title} text-foreground whitespace-nowrap`}>Visual Insights</h2>
            <p className={`${CARDS_UNIFIED_TYPOGRAPHY.subtitle} text-muted-foreground whitespace-nowrap`}>AI-Generated Analysis</p>
          </div>
        </div>
      </div>

      {/* Content Area */}
      <ScrollArea className={`flex-1 ${CARDS_UNIFIED_BACKGROUNDS.headerFooter}`}>
        <div className="p-2 space-y-1.5">
          {displayMode === 'list' ? (
            // ═══════════════════════════════════════════════════════════════
            // LIST MODE: Shows all insight cards as a scrollable list
            // ═══════════════════════════════════════════════════════════════
            DEMO_INSIGHTS.map((insight, index) => {
              const InsightIcon = insight.icon;
              return (
                <div
                  key={insight.type}
                  onClick={() => onSelectInsight?.(index)}
                  className={`p-2 rounded-lg ${CARDS_UNIFIED_BACKGROUNDS.contentCard} border border-border/50 flex items-center gap-2.5 cursor-pointer hover:bg-muted/40 transition-colors`}
                >
                  <div className={CARDS_UNIFIED_ICONS.field.containerClass}>
                    <InsightIcon 
                      className={CARDS_UNIFIED_ICONS.field.iconClass}
                      style={{ color: agentColor }}
                      strokeWidth={CARDS_UNIFIED_ICONS.field.iconStrokeWidth}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className={`font-medium ${CARDS_UNIFIED_TYPOGRAPHY.value} truncate`}>{insight.title}</h3>
                    <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground truncate`}>{insight.subtitle}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                </div>
              );
            })
          ) : (
            // ═══════════════════════════════════════════════════════════════
            // DEMO ROTATION MODE: Cycles through individual insight cards
            // ═══════════════════════════════════════════════════════════════
            <AnimatePresence mode="wait">
              <motion.div
                key={currentDemoIndex}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
                className={`p-3 rounded-xl ${CARDS_UNIFIED_BACKGROUNDS.contentCard} border border-border/50`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    {/* Minimal icon style for internal items - using centralized field icon config */}
                    <IconComponent className={CARDS_UNIFIED_ICONS.field.iconClass} style={{ color: agentColor }} strokeWidth={CARDS_UNIFIED_ICONS.field.iconStrokeWidth} />
                    <div>
                      <h3 className={`font-semibold ${CARDS_UNIFIED_TYPOGRAPHY.title}`}>{currentDemo.title}</h3>
                      <p className={`${CARDS_UNIFIED_TYPOGRAPHY.subtitle} text-muted-foreground`}>{currentDemo.subtitle}</p>
                    </div>
                  </div>
                  <button onClick={onBackToList} className="hover:bg-muted/50 rounded-full p-1 transition-colors">
                    <X className="w-4 h-4 text-muted-foreground hover:text-foreground" />
                  </button>
                </div>
                <div className="border-t border-border/30 pt-3">
                  {renderInsightCard()}
                </div>
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </ScrollArea>

      {/* Cards Unified Footer - Using centralized config */}
      <div className={buildFooterClasses()}>
        <div className={`flex items-center justify-between ${CARDS_UNIFIED_TYPOGRAPHY.footerStatus}`}>
          <span className="flex items-center gap-1 text-muted-foreground">
            <span 
              className={`w-2 h-2 rounded-full ${displayMode === 'demo' ? 'animate-pulse' : ''}`} 
              style={{ backgroundColor: agentColor }} 
            />
            {displayMode === 'list' 
              ? `${DEMO_INSIGHTS.length} insights available` 
              : `${currentDemoIndex + 1} of ${DEMO_INSIGHTS.length}`}
          </span>
          <div className="flex items-center gap-2">
            {displayMode === 'list' ? (
              <>
                <button 
                  onClick={onStartDemo}
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  ▶ Demo
                </button>
                <span className="text-muted-foreground/60">|</span>
                <span className="text-muted-foreground">Select →</span>
              </>
            ) : displayMode === 'demo' ? (
              <>
                <button 
                  onClick={onBackToList}
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  ⏹ Stop
                </button>
              </>
            ) : (
              // Browse mode - manual controls
              <>
                <button 
                  onClick={handlePrev}
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  ←
                </button>
                <button 
                  onClick={onBackToList}
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  List
                </button>
                <button 
                  onClick={handleNext}
                  className="hover:text-foreground transition-colors"
                  style={{ color: agentColor }}
                >
                  →
                </button>
              </>
            )}
          </div>
        </div>
        {displayMode !== 'list' && (
          <div className="h-1 bg-muted rounded-full overflow-hidden mt-1">
            <motion.div 
              className="h-full rounded-full"
              style={{ backgroundColor: agentColor }}
              initial={{ width: '0%' }}
              animate={{ width: `${((currentDemoIndex + 1) / DEMO_INSIGHTS.length) * 100}%` }}
              transition={{ duration: displayMode === 'demo' ? 5 : 0.3 }}
            />
          </div>
        )}
      </div>
    </UnifiedCard>
  );
};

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

/**
 * FullAgentShowcaseCard - Displays the complete 3-panel communication interface
 * (Context | Chat | Insights) for featured agents in the carousel.
 */
export const FullAgentShowcaseCard = ({ agent }: FullAgentShowcaseCardProps) => {
  const navigate = useNavigate();
  const { resolvedTheme } = useTheme();

  // Get agent colors with fallbacks
  const agentColor = agent.primary_color || '#22c55e';
  const secondaryColor = agent.secondary_color || agentColor;
  const glowColor = agent.glow_color || agentColor;

  // Dynamic context hook for the base fields structure
  const {
    currentPhase,
    demoFields: baseFields,
    clientFields,
  } = useDynamicContext({
    agentName: agent.name,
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
      // Field is captured if its index is less than the current captured index
      const isCaptured = idx < capturedFieldIndex;
      return {
        ...field,
        value: isCaptured && demoValue ? demoValue.value : null,
      };
    });
  }, [baseFields, capturedFieldIndex]);

  // Convert agent props to ChatPanel format
  const chatPanelAgent = {
    id: agent.id,
    name: agent.name,
    role: agent.role,
    avatar_url: agent.avatar_url || undefined,
    description: agent.description || undefined,
    primary_color: agent.primary_color || undefined,
    secondary_color: agent.secondary_color || undefined,
    glow_color: agent.glow_color || undefined,
    personality_traits: agent.personality_traits,
  };

  const handleClick = () => {
    navigate(`/chat/${agent.id}?autoConnect=true`);
  };

  return (
    <div
      className="w-full h-full cursor-pointer group relative"
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleClick();
        }
      }}
    >
      {/* Mobile: Full-width chat only */}
      <div 
        className="block md:hidden w-full h-full rounded-2xl overflow-visible bg-background transition-all duration-300 group-hover:shadow-2xl"
        style={{
          border: `2px solid ${agentColor}30`,
          boxShadow: resolvedTheme === 'dark' 
            ? `0 0 40px ${glowColor}15, 0 20px 60px rgba(0,0,0,0.4)` 
            : `0 10px 40px rgba(0,0,0,0.08)`,
        }}
      >
        <div className="w-full h-full pointer-events-none">
          <ChatPanel
            agent={chatPanelAgent}
            previewMode={true}
            isConnected={false}
            transcript={[]}
            onConnect={() => {}}
            onDisconnect={() => {}}
            onMinimize={() => {}}
          />
        </div>
      </div>

      {/* Tablet+: Three-panel container matching ChatInterface desktop layout */}
      <div 
        className="hidden md:flex relative w-full h-full gap-0 p-1 rounded-2xl overflow-visible bg-background transition-all duration-300 group-hover:shadow-2xl"
        style={{
          border: `2px solid ${agentColor}30`,
          boxShadow: resolvedTheme === 'dark' 
            ? `0 0 40px ${glowColor}15, 0 20px 60px rgba(0,0,0,0.4)` 
            : `0 10px 40px rgba(0,0,0,0.08)`,
        }}
      >
        {/* Context Panel - Left - 30% on tablet, 29% on desktop */}
        <div className="w-[30%] lg:w-[29%] lg:min-w-[326px] h-full shrink-0 lg:shrink pointer-events-none">
          <DynamicContextPanel
            currentPhase={currentPhase}
            demoFields={animatedDemoFields}
            clientFields={clientFields}
            agentName={agent.name}
            agentColor={agentColor}
            secondaryColor={secondaryColor}
            glowColor={glowColor}
            hideScroll={false}
          />
        </div>

        {/* Chat Panel - Center - 40% on tablet, flex on desktop */}
        <div className="w-[40%] lg:w-auto lg:flex-1 lg:min-w-[308px] h-full shrink-0 lg:shrink pointer-events-none">
          <ChatPanel
            agent={chatPanelAgent}
            previewMode={true}
            isConnected={false}
            transcript={[]}
            onConnect={() => {}}
            onDisconnect={() => {}}
            onMinimize={() => {}}
          />
        </div>

        {/* Insight Panel - Right - 30% on tablet, 29% on desktop */}
        <div className="w-[30%] lg:w-[29%] lg:min-w-[326px] h-full shrink-0 lg:shrink pointer-events-none">
          <InsightPanelPreview agentColor={agentColor} glowColor={glowColor} displayMode="demo" />
        </div>

        {/* Portrait tablet ONLY: Animated rotate hint badge - shown only on md+ portrait, hidden on landscape + desktop */}
        <motion.div 
          className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 hidden md:flex lg:hidden [@media(orientation:landscape)]:!hidden items-center gap-2 px-4 py-2 bg-background/95 backdrop-blur-sm rounded-full shadow-xl border-2 z-20 pointer-events-none"
          style={{ borderColor: agentColor, boxShadow: `0 4px 20px ${agentColor}40` }}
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

      {/* Hover overlay with CTA centered */}
      <motion.div 
        className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-2xl pointer-events-none flex items-center justify-center"
        initial={false}
      >
        <motion.div
          className="flex items-center gap-2 px-6 py-3 rounded-full font-semibold text-white shadow-xl"
          style={{ backgroundColor: agentColor }}
          whileHover={{ scale: 1.05 }}
        >
          <span>Speak with {agent.name}</span>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default FullAgentShowcaseCard;
