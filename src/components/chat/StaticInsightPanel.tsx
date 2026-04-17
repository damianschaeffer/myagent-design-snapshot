import React from 'react';
import { motion } from 'framer-motion';
import { useTheme } from 'next-themes';
import { Lightbulb, Zap, RefreshCw, GitBranch, Users, BarChart3, Target, MessageSquare, Timer, Star, ClipboardCheck } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { UnifiedCard } from '@/components/ui/UnifiedCard';
import {
  CARDS_UNIFIED_TYPOGRAPHY,
  CARDS_UNIFIED_ICONS,
  getThemeAwareColor,
  buildHeaderClasses,
  buildFooterClasses,
  buildFieldItemClasses,
} from '@/config/cardsUnified';

interface StaticInsightPanelProps {
  agentColor?: string;
  agentName?: string;
  secondaryColor?: string;
  glowColor?: string;
}

// Same insight types as InsightPanelInline for visual parity
const INSIGHT_TYPES = [
  { type: 'speed_to_lead', label: 'Speed-to-Lead', description: 'Response time vs conversion', icon: Zap },
  { type: 'lead_reactivation', label: 'Lead Reactivation', description: 'Cold lead campaign ROI', icon: RefreshCw },
  { type: 'followup_gap', label: 'Follow-Up Gaps', description: '7-day sequence analyzer', icon: GitBranch },
  { type: 'lead_capacity', label: 'Lead Capacity', description: 'Team efficiency calculator', icon: Users },
  { type: 'response_heatmap', label: 'Response Heatmap', description: '24-hour conversion rates', icon: BarChart3 },
  { type: 'lead_source_roi', label: 'Source ROI Ranker', description: 'CPA vs LTV analysis', icon: Target },
  { type: 'followup_fatigue', label: 'Fatigue Detector', description: 'Contact frequency optimizer', icon: MessageSquare },
  { type: 'lead_aging', label: 'Lead Aging Cost', description: 'Value depreciation timer', icon: Timer },
  { type: 'review_impact', label: 'Review Impact', description: 'Star rating multiplier', icon: Star },
  { type: 'cold_lead_revival', label: 'Revival Scorecard', description: 'Quick lead assessment', icon: ClipboardCheck },
];

/**
 * StaticInsightPanel - Visual placeholder matching InsightPanelInline styling exactly.
 * Used for Solutions Agents to maintain 3-panel visual consistency without functionality.
 */
export const StaticInsightPanel: React.FC<StaticInsightPanelProps> = ({
  agentColor: primaryColor = '#6366f1',
  secondaryColor,
  glowColor,
}) => {
  const { resolvedTheme } = useTheme();
  const agentColor = getThemeAwareColor(primaryColor, secondaryColor, glowColor, resolvedTheme);
  // Use raw primary color for icon container (same as InsightPanelInline)
  const iconBgColor = primaryColor || '#6366f1';

  return (
    <UnifiedCard 
      topBorderColor={iconBgColor} 
      hoverable={false} 
      className="h-full flex flex-col overflow-hidden p-0"
    >
      {/* Header - EXACTLY matching InsightPanelInline */}
      <div className={buildHeaderClasses()}>
        <div className="flex items-center gap-2">
          {/* Solid colored icon container - using centralized icon config */}
          <div 
            className={CARDS_UNIFIED_ICONS.header.containerClass}
            style={{ backgroundColor: iconBgColor }}
          >
            <Lightbulb className={CARDS_UNIFIED_ICONS.header.iconClass} strokeWidth={CARDS_UNIFIED_ICONS.header.iconStrokeWidth} />
          </div>
          <div>
            <h2 className={`${CARDS_UNIFIED_TYPOGRAPHY.title} text-foreground whitespace-nowrap`}>Visual Insights</h2>
            <p className={`${CARDS_UNIFIED_TYPOGRAPHY.subtitle} text-muted-foreground whitespace-nowrap`}>Available with featured agents</p>
          </div>
        </div>
      </div>

      {/* Content Area - same styling as InsightPanelInline */}
      <ScrollArea className="flex-1 bg-muted/30">
        <div className="p-3 space-y-2">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2">
            {INSIGHT_TYPES.map((item, index) => (
              <motion.div
                key={item.type}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 0.6, y: 0 }}
                transition={{ delay: index * 0.05, duration: 0.3 }}
                className={buildFieldItemClasses()}
              >
                {/* Minimal icon style - using centralized field icon config */}
                <div className={CARDS_UNIFIED_ICONS.field.containerClass}>
                  <item.icon 
                    className={CARDS_UNIFIED_ICONS.field.iconClass} 
                    style={{ color: agentColor }} 
                    strokeWidth={CARDS_UNIFIED_ICONS.field.iconStrokeWidth} 
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>{item.label}</p>
                  <p className={`${CARDS_UNIFIED_TYPOGRAPHY.subtitle} text-muted-foreground/70`}>{item.description}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </ScrollArea>

      {/* Footer - matching InsightPanelInline structure */}
      <div className={buildFooterClasses()}>
        <div className={`flex items-center justify-between ${CARDS_UNIFIED_TYPOGRAPHY.footerStatus} mb-1`}>
          <span className="text-muted-foreground">
            Try our featured specialists
          </span>
          <span className="flex items-center gap-1 text-muted-foreground">
            <Lightbulb className="w-3 h-3" />
            Preview
          </span>
        </div>
        {/* Static progress bar at 0% */}
        <div className="h-1 bg-muted rounded-full overflow-hidden">
          <div 
            className="h-full rounded-full w-0" 
            style={{ backgroundColor: agentColor }}
          />
        </div>
      </div>
    </UnifiedCard>
  );
};

export default StaticInsightPanel;
