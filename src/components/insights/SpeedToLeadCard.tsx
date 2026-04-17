import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Clock, TrendingDown, DollarSign, Zap } from 'lucide-react';
import { Slider } from '@/components/ui/slider';
import { SpeedToLeadContent, InsightInteraction } from '@/types/insightPanel';
import { CARDS_UNIFIED_TYPOGRAPHY, INSIGHT_CARD_SPACING } from '@/config/cardsUnified';

interface Props {
  content: SpeedToLeadContent;
  color: string;
  insightId: string;
  onInteraction?: (interaction: InsightInteraction) => void;
}

export const SpeedToLeadCard: React.FC<Props> = ({ content, color, insightId, onInteraction }) => {
  const [responseTime, setResponseTime] = useState(content.responseTimeMinutes ?? 30);
  
  // Conversion rate drops ~10% for every 5 minutes of delay after first 5 min
  const calculateConversionRate = (minutes: number) => {
    const baseRate = content.baseConversionRate ?? 0.35;
    if (minutes <= 5) return baseRate;
    const decayFactor = Math.pow(0.9, Math.floor((minutes - 5) / 5));
    return Math.max(0.02, baseRate * decayFactor);
  };
  
  const currentConversion = calculateConversionRate(responseTime);
  const optimalConversion = calculateConversionRate(5);
  const monthlyLeads = content.monthlyLeads ?? 500;
  const dealValue = content.averageDealValue ?? 2500;
  
  const currentRevenue = monthlyLeads * currentConversion * dealValue;
  const potentialRevenue = monthlyLeads * optimalConversion * dealValue;
  const lostRevenue = potentialRevenue - currentRevenue;
  
  const formatTime = (mins: number) => {
    if (mins < 60) return `${mins} min`;
    if (mins < 1440) return `${Math.floor(mins / 60)}h ${mins % 60}m`;
    return `${Math.floor(mins / 1440)}d`;
  };

  useEffect(() => {
    onInteraction?.({
      type: 'slider_change',
      insightId,
      data: { responseTime, conversionRate: currentConversion, lostRevenue }
    });
  }, [responseTime]);

  return (
    <div className={INSIGHT_CARD_SPACING.container}>
      {/* Response Time Slider */}
      <div className={INSIGHT_CARD_SPACING.sliderSection}>
        <div className="flex justify-between items-center">
          <span className={`${CARDS_UNIFIED_TYPOGRAPHY.insightBody} text-muted-foreground flex items-center gap-1`}>
            <Clock className="w-3 h-3" /> Response Time
          </span>
          <motion.span 
            className={CARDS_UNIFIED_TYPOGRAPHY.insightMetricSmall}
            style={{ color }}
            key={responseTime}
            initial={{ scale: 1.1 }}
            animate={{ scale: 1 }}
          >
            {formatTime(responseTime)}
          </motion.span>
        </div>
        <Slider
          value={[responseTime]}
          onValueChange={([v]) => setResponseTime(v)}
          min={5}
          max={1440}
          step={5}
          className="w-full"
        />
        <div className={`flex justify-between ${CARDS_UNIFIED_TYPOGRAPHY.insightLabel}`}>
          <span>5 min</span>
          <span>1 hour</span>
          <span>24 hours</span>
        </div>
      </div>

      {/* Impact Metrics */}
      <div className={`grid grid-cols-2 ${INSIGHT_CARD_SPACING.gridGap}`}>
        <motion.div 
          className={`${INSIGHT_CARD_SPACING.statPadding} rounded-lg bg-muted/50`}
          animate={{ opacity: [0.7, 1] }}
          transition={{ duration: 0.3 }}
        >
          <div className={`flex items-center gap-1 ${CARDS_UNIFIED_TYPOGRAPHY.insightLabel} mb-0.5`}>
            <TrendingDown className="w-3 h-3" />
            Conversion Rate
          </div>
          <motion.div 
            className={CARDS_UNIFIED_TYPOGRAPHY.insightMetric}
            style={{ color: currentConversion < optimalConversion * 0.5 ? '#ef4444' : color }}
            key={currentConversion.toFixed(2)}
            initial={{ y: -3, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
          >
            {(currentConversion * 100).toFixed(1)}%
          </motion.div>
          <div className={CARDS_UNIFIED_TYPOGRAPHY.insightLabel}>
            vs {(optimalConversion * 100).toFixed(0)}% optimal
          </div>
        </motion.div>

        <motion.div 
          className={`${INSIGHT_CARD_SPACING.statPadding} rounded-lg`}
          style={{ backgroundColor: `${color}15` }}
          animate={{ opacity: [0.7, 1] }}
        >
          <div className={`flex items-center gap-1 ${CARDS_UNIFIED_TYPOGRAPHY.insightLabel} mb-0.5`}>
            <DollarSign className="w-3 h-3" />
            Revenue at Risk
          </div>
          <motion.div 
            className={`${CARDS_UNIFIED_TYPOGRAPHY.insightMetric} text-red-500`}
            key={lostRevenue.toFixed(0)}
            initial={{ scale: 1.05 }}
            animate={{ scale: 1 }}
          >
            ${lostRevenue.toLocaleString()}
          </motion.div>
          <div className={CARDS_UNIFIED_TYPOGRAPHY.insightLabel}>
            /month if unchanged
          </div>
        </motion.div>
      </div>

      {/* Quick Win Banner */}
      {responseTime > 15 && (
        <motion.div 
          className={`${INSIGHT_CARD_SPACING.alertPadding} rounded-lg border flex items-center gap-1.5`}
          style={{ borderColor: color, backgroundColor: `${color}10` }}
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Zap className="w-3 h-3 flex-shrink-0" style={{ color }} />
          <span className={CARDS_UNIFIED_TYPOGRAPHY.insightLabel}>
            Reduce to 5 min → <strong className="text-foreground">+${(lostRevenue).toLocaleString()}/mo</strong>
          </span>
        </motion.div>
      )}
    </div>
  );
};