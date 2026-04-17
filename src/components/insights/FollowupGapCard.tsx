import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Mail, Phone, MessageSquare, Share2, AlertTriangle, DollarSign } from 'lucide-react';
import { FollowupGapContent, InsightInteraction } from '@/types/insightPanel';
import { CARDS_UNIFIED_TYPOGRAPHY, INSIGHT_CARD_SPACING } from '@/config/cardsUnified';

interface Props {
  content: FollowupGapContent;
  color: string;
  insightId: string;
  onInteraction?: (interaction: InsightInteraction) => void;
}

const typeIcons = {
  email: Mail,
  call: Phone,
  text: MessageSquare,
  social: Share2,
};

export const FollowupGapCard: React.FC<Props> = ({ content, color, insightId, onInteraction }) => {
  const defaultTouchpoints = content.touchpoints?.length ? content.touchpoints : [
    { day: 0, completed: true, type: 'call' },
    { day: 1, completed: true, type: 'email' },
    { day: 2, completed: false, type: 'call' },
    { day: 3, completed: false, type: 'text' },
    { day: 5, completed: false, type: 'email' },
    { day: 7, completed: false, type: 'call' },
  ];

  const [touchpoints, setTouchpoints] = useState(defaultTouchpoints);
  
  const dealValue = content.avgDealValue ?? 2500;
  const monthlyLeads = content.monthlyLeads ?? 200;
  
  const gaps = touchpoints.filter(t => !t.completed);
  const gapDays = gaps.map(g => g.day);
  const completionRate = touchpoints.filter(t => t.completed).length / touchpoints.length;
  const potentialLostDeals = Math.floor(monthlyLeads * (1 - completionRate) * 0.15);
  const revenueAtRisk = potentialLostDeals * dealValue;

  const handleToggle = (index: number) => {
    const updated = [...touchpoints];
    updated[index].completed = !updated[index].completed;
    setTouchpoints(updated);
    onInteraction?.({
      type: 'button_click',
      insightId,
      data: { touchpoints: updated, gapsFilled: gaps.length }
    });
  };

  return (
    <div className={INSIGHT_CARD_SPACING.container}>
      {/* 7-Day Timeline */}
      <div className={INSIGHT_CARD_SPACING.section}>
        <div className={CARDS_UNIFIED_TYPOGRAPHY.insightHeader}>7-Day Follow-Up</div>
        <div className="flex justify-between items-end h-14 gap-0.5">
          {[0, 1, 2, 3, 4, 5, 6, 7].map(day => {
            const touch = touchpoints.find(t => t.day === day);
            const Icon = touch ? typeIcons[touch.type as keyof typeof typeIcons] || Mail : null;
            
            return (
              <motion.div
                key={day}
                className="flex-1 flex flex-col items-center gap-0.5 cursor-pointer"
                onClick={() => touch && handleToggle(touchpoints.indexOf(touch))}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                {touch ? (
                  <motion.div
                    className={`w-6 h-6 rounded-full flex items-center justify-center transition-all ${
                      touch.completed 
                        ? 'bg-green-500/20 border-green-500' 
                        : 'bg-red-500/20 border-red-500 animate-pulse'
                    } border`}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: day * 0.03 }}
                  >
                    {Icon && <Icon className={`w-3 h-3 ${touch.completed ? 'text-green-500' : 'text-red-500'}`} />}
                  </motion.div>
                ) : (
                  <div className="w-6 h-6 rounded-full border border-dashed border-muted-foreground/30" />
                )}
                <span className={CARDS_UNIFIED_TYPOGRAPHY.insightLabel}>D{day}</span>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Gap Alert */}
      {gaps.length > 0 && (
        <motion.div 
          className={`${INSIGHT_CARD_SPACING.alertPadding} rounded-lg border border-red-500/50 bg-red-500/10`}
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="flex items-center gap-1.5">
            <AlertTriangle className="w-3 h-3 text-red-500 flex-shrink-0" />
            <span className={`${CARDS_UNIFIED_TYPOGRAPHY.insightBody} text-red-400`}>
              {gaps.length} Gap{gaps.length > 1 ? 's' : ''} on day{gaps.length > 1 ? 's' : ''}: {gapDays.join(', ')}
            </span>
          </div>
        </motion.div>
      )}

      {/* Revenue Impact */}
      <div className={`grid grid-cols-2 ${INSIGHT_CARD_SPACING.gridGap}`}>
        <div className={`${INSIGHT_CARD_SPACING.statPadding} rounded-lg bg-muted/50`}>
          <div className={`${CARDS_UNIFIED_TYPOGRAPHY.insightLabel} mb-0.5`}>Completion</div>
          <motion.div 
            className={CARDS_UNIFIED_TYPOGRAPHY.insightMetric}
            style={{ color: completionRate < 0.7 ? '#ef4444' : color }}
            key={completionRate.toFixed(2)}
            initial={{ scale: 1.05 }}
            animate={{ scale: 1 }}
          >
            {(completionRate * 100).toFixed(0)}%
          </motion.div>
        </div>
        <motion.div 
          className={`${INSIGHT_CARD_SPACING.statPadding} rounded-lg`}
          style={{ backgroundColor: `${color}15` }}
        >
          <div className={`flex items-center gap-1 ${CARDS_UNIFIED_TYPOGRAPHY.insightLabel} mb-0.5`}>
            <DollarSign className="w-3 h-3" />
            At Risk
          </div>
          <motion.div 
            className={`${CARDS_UNIFIED_TYPOGRAPHY.insightMetric} text-red-500`}
            key={revenueAtRisk}
            initial={{ y: -3 }}
            animate={{ y: 0 }}
          >
            ${revenueAtRisk.toLocaleString()}
          </motion.div>
        </motion.div>
      </div>

      <div className={`${CARDS_UNIFIED_TYPOGRAPHY.insightLabel} text-center`}>
        Click touchpoints to toggle
      </div>
    </div>
  );
};