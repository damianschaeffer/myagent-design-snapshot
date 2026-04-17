import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Users, Clock, AlertCircle, TrendingUp } from 'lucide-react';
import { Slider } from '@/components/ui/slider';
import { LeadCapacityContent, InsightInteraction } from '@/types/insightPanel';
import { CARDS_UNIFIED_TYPOGRAPHY, INSIGHT_CARD_SPACING } from '@/config/cardsUnified';

interface Props {
  content: LeadCapacityContent;
  color: string;
  insightId: string;
  onInteraction?: (interaction: InsightInteraction) => void;
}

export const LeadCapacityCard: React.FC<Props> = ({ content, color, insightId, onInteraction }) => {
  const [incomingLeads, setIncomingLeads] = useState(content.incomingLeadsPerDay ?? 50);
  const [teamCapacity, setTeamCapacity] = useState(content.teamCapacity ?? 30);
  
  const avgTimePerLead = content.avgTimePerLead ?? 15;
  const hourlyRate = content.hourlyRate ?? 50;
  
  const efficiency = Math.min(100, (teamCapacity / incomingLeads) * 100);
  const overflow = Math.max(0, incomingLeads - teamCapacity);
  const overflowPerMonth = overflow * 22;
  const lostRevenue = overflowPerMonth * 2500 * 0.2;

  useEffect(() => {
    onInteraction?.({
      type: 'slider_change',
      insightId,
      data: { incomingLeads, teamCapacity, efficiency, lostRevenue }
    });
  }, [incomingLeads, teamCapacity]);

  const getEfficiencyColor = () => {
    if (efficiency >= 90) return '#22c55e';
    if (efficiency >= 70) return '#eab308';
    return '#ef4444';
  };

  return (
    <div className={INSIGHT_CARD_SPACING.container}>
      {/* Dual Sliders */}
      <div className="space-y-2">
        <div className={INSIGHT_CARD_SPACING.sliderSection}>
          <div className="flex justify-between items-center">
            <span className={`${CARDS_UNIFIED_TYPOGRAPHY.insightBody} text-muted-foreground flex items-center gap-1`}>
              <Users className="w-3 h-3" /> Leads/Day
            </span>
            <motion.span 
              className={CARDS_UNIFIED_TYPOGRAPHY.insightMetricSmall}
              style={{ color }}
              key={incomingLeads}
              initial={{ scale: 1.1 }}
              animate={{ scale: 1 }}
            >
              {incomingLeads}
            </motion.span>
          </div>
          <Slider
            value={[incomingLeads]}
            onValueChange={([v]) => setIncomingLeads(v)}
            min={10}
            max={200}
            step={5}
            className="w-full"
          />
        </div>

        <div className={INSIGHT_CARD_SPACING.sliderSection}>
          <div className="flex justify-between items-center">
            <span className={`${CARDS_UNIFIED_TYPOGRAPHY.insightBody} text-muted-foreground flex items-center gap-1`}>
              <Clock className="w-3 h-3" /> Team Capacity
            </span>
            <span className={CARDS_UNIFIED_TYPOGRAPHY.insightMetricSmall}>{teamCapacity}</span>
          </div>
          <Slider
            value={[teamCapacity]}
            onValueChange={([v]) => setTeamCapacity(v)}
            min={5}
            max={150}
            step={5}
            className="w-full"
          />
        </div>
      </div>

      {/* Efficiency Gauge */}
      <motion.div 
        className={`${INSIGHT_CARD_SPACING.statPadding} rounded-lg border`}
        style={{ borderColor: getEfficiencyColor(), backgroundColor: `${getEfficiencyColor()}10` }}
      >
        <div className="flex items-center justify-between mb-1">
          <span className={CARDS_UNIFIED_TYPOGRAPHY.insightBody}>Team Efficiency</span>
          <motion.span 
            className={CARDS_UNIFIED_TYPOGRAPHY.insightMetric}
            style={{ color: getEfficiencyColor() }}
            key={efficiency.toFixed(0)}
            initial={{ scale: 1.1 }}
            animate={{ scale: 1 }}
          >
            {efficiency.toFixed(0)}%
          </motion.span>
        </div>
        <div className="h-1.5 bg-muted rounded-full overflow-hidden">
          <motion.div 
            className="h-full rounded-full"
            style={{ backgroundColor: getEfficiencyColor() }}
            initial={{ width: 0 }}
            animate={{ width: `${efficiency}%` }}
            transition={{ duration: 0.5 }}
          />
        </div>
      </motion.div>

      {/* Overflow Warning */}
      {overflow > 0 && (
        <motion.div 
          className={`${INSIGHT_CARD_SPACING.alertPadding} rounded-lg border border-red-500/50 bg-red-500/10`}
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="flex items-center gap-1.5">
            <AlertCircle className="w-3 h-3 text-red-500 flex-shrink-0" />
            <span className={`${CARDS_UNIFIED_TYPOGRAPHY.insightBody} text-red-400`}>
              {overflow} leads/day overflow
            </span>
          </div>
          <div className={`grid grid-cols-2 ${INSIGHT_CARD_SPACING.gridGap} mt-1`}>
            <div className={CARDS_UNIFIED_TYPOGRAPHY.insightLabel}>
              Monthly: <span className="font-medium text-foreground">{overflowPerMonth.toLocaleString()}</span>
            </div>
            <div className={CARDS_UNIFIED_TYPOGRAPHY.insightLabel}>
              At risk: <span className="font-medium text-red-500">${lostRevenue.toLocaleString()}</span>
            </div>
          </div>
        </motion.div>
      )}

      {/* Recommendation */}
      {efficiency < 80 && (
        <motion.div 
          className={`${INSIGHT_CARD_SPACING.alertPadding} rounded-lg text-center`}
          style={{ backgroundColor: `${color}15` }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <TrendingUp className="w-3 h-3 inline mr-1" style={{ color }} />
          <span className={CARDS_UNIFIED_TYPOGRAPHY.insightLabel}>
            AI can handle <strong className="text-foreground">{overflow}</strong> extra leads
          </span>
        </motion.div>
      )}
    </div>
  );
};