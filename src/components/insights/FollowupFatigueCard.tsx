import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { MessageSquare, AlertTriangle, Heart } from 'lucide-react';
import { Slider } from '@/components/ui/slider';
import { FollowupFatigueContent, InsightInteraction } from '@/types/insightPanel';
import { CARDS_UNIFIED_TYPOGRAPHY, INSIGHT_CARD_SPACING } from '@/config/cardsUnified';

interface Props {
  content: FollowupFatigueContent;
  color: string;
  insightId: string;
  onInteraction?: (interaction: InsightInteraction) => void;
}

export const FollowupFatigueCard: React.FC<Props> = ({ content, color, insightId, onInteraction }) => {
  const [frequency, setFrequency] = useState(content.contactsPerWeek ?? 4);
  
  const optimalFrequency = content.optimalFrequency ?? 3;
  
  const calculateEngagement = (freq: number) => {
    const base = content.currentEngagementRate ?? 0.25;
    if (freq <= optimalFrequency) {
      return base * (0.7 + 0.3 * (freq / optimalFrequency));
    } else {
      const excess = freq - optimalFrequency;
      return Math.max(0.02, base * Math.pow(0.8, excess));
    }
  };

  const currentEngagement = calculateEngagement(frequency);
  const optimalEngagement = calculateEngagement(optimalFrequency);
  const engagementDrop = optimalEngagement - currentEngagement;
  
  const curveData = Array.from({ length: 10 }, (_, i) => ({
    frequency: i + 1,
    engagement: calculateEngagement(i + 1)
  }));

  useEffect(() => {
    onInteraction?.({
      type: 'slider_change',
      insightId,
      data: { frequency, engagement: currentEngagement }
    });
  }, [frequency]);

  const isInSweetSpot = Math.abs(frequency - optimalFrequency) <= 1;
  const isOverContacting = frequency > optimalFrequency + 2;

  return (
    <div className={INSIGHT_CARD_SPACING.container}>
      {/* Frequency Slider */}
      <div className={INSIGHT_CARD_SPACING.sliderSection}>
        <div className="flex justify-between items-center">
          <span className={`${CARDS_UNIFIED_TYPOGRAPHY.insightBody} text-muted-foreground flex items-center gap-1`}>
            <MessageSquare className="w-3 h-3" /> Contacts/Week
          </span>
          <motion.span 
            className={CARDS_UNIFIED_TYPOGRAPHY.insightMetricSmall}
            style={{ color: isOverContacting ? '#ef4444' : isInSweetSpot ? '#22c55e' : color }}
            key={frequency}
            initial={{ scale: 1.1 }}
            animate={{ scale: 1 }}
          >
            {frequency}x
          </motion.span>
        </div>
        <Slider
          value={[frequency]}
          onValueChange={([v]) => setFrequency(v)}
          min={1}
          max={10}
          step={1}
          className="w-full"
        />
        <div className={`flex justify-between ${CARDS_UNIFIED_TYPOGRAPHY.insightLabel}`}>
          <span>1x</span>
          <span className="text-green-500">Sweet Spot</span>
          <span>10x</span>
        </div>
      </div>

      {/* Engagement Curve */}
      <div className={INSIGHT_CARD_SPACING.section}>
        <div className={CARDS_UNIFIED_TYPOGRAPHY.insightLabel}>Engagement Curve</div>
        <div className="h-10 flex items-end gap-0.5">
          {curveData.map((d, i) => (
            <motion.div
              key={i}
              className="flex-1 rounded-t"
              style={{
                backgroundColor: d.frequency === frequency ? color : 
                              d.frequency === optimalFrequency ? '#22c55e' : 
                              'hsl(var(--muted))',
                height: `${d.engagement * 100 * 2}%`,
                minHeight: '2px'
              }}
              initial={{ height: 0 }}
              animate={{ height: `${d.engagement * 100 * 2}%` }}
              transition={{ delay: i * 0.03 }}
            />
          ))}
        </div>
      </div>

      {/* Status Cards */}
      <div className={`grid grid-cols-2 ${INSIGHT_CARD_SPACING.gridGap}`}>
        <motion.div 
          className={`${INSIGHT_CARD_SPACING.statPadding} rounded-lg`}
          style={{ 
            backgroundColor: isInSweetSpot ? 'rgba(34,197,94,0.15)' : 
                           isOverContacting ? 'rgba(239,68,68,0.15)' : `${color}15`
          }}
        >
          <div className={`flex items-center gap-1 ${CARDS_UNIFIED_TYPOGRAPHY.insightLabel} mb-0.5`}>
            <Heart className="w-3 h-3" />
            Engagement
          </div>
          <motion.div 
            className={CARDS_UNIFIED_TYPOGRAPHY.insightMetric}
            style={{ color: isInSweetSpot ? '#22c55e' : isOverContacting ? '#ef4444' : color }}
            key={currentEngagement.toFixed(2)}
            initial={{ scale: 1.05 }}
            animate={{ scale: 1 }}
          >
            {(currentEngagement * 100).toFixed(1)}%
          </motion.div>
        </motion.div>

        <div className={`${INSIGHT_CARD_SPACING.statPadding} rounded-lg bg-muted/50`}>
          <div className={`${CARDS_UNIFIED_TYPOGRAPHY.insightLabel} mb-0.5`}>
            Sweet Spot
          </div>
          <div className={`${CARDS_UNIFIED_TYPOGRAPHY.insightMetric} text-green-500`}>
            {optimalFrequency}x/wk
          </div>
        </div>
      </div>

      {/* Warning/Success Banner */}
      {isOverContacting && (
        <motion.div 
          className={`${INSIGHT_CARD_SPACING.alertPadding} rounded-lg border border-red-500/50 bg-red-500/10`}
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="flex items-center gap-1.5">
            <AlertTriangle className="w-3 h-3 text-red-500 flex-shrink-0" />
            <span className={`${CARDS_UNIFIED_TYPOGRAPHY.insightBody} text-red-400`}>Contact Fatigue</span>
          </div>
          <div className={`${CARDS_UNIFIED_TYPOGRAPHY.insightLabel} mt-0.5`}>
            Reduce to {optimalFrequency}x/week → +{(engagementDrop * 100).toFixed(0)}% engagement
          </div>
        </motion.div>
      )}

      {isInSweetSpot && (
        <motion.div 
          className={`${INSIGHT_CARD_SPACING.alertPadding} rounded-lg bg-green-500/10 border border-green-500/50 text-center`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <span className={`${CARDS_UNIFIED_TYPOGRAPHY.insightLabel} text-green-400`}>✓ You're in the sweet spot!</span>
        </motion.div>
      )}
    </div>
  );
};