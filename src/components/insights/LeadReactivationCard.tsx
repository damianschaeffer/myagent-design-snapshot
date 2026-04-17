import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Calendar, RefreshCw, DollarSign, TrendingUp } from 'lucide-react';
import { Slider } from '@/components/ui/slider';
import { LeadReactivationContent, InsightInteraction } from '@/types/insightPanel';
import { CARDS_UNIFIED_TYPOGRAPHY, INSIGHT_CARD_SPACING } from '@/config/cardsUnified';

interface Props {
  content: LeadReactivationContent;
  color: string;
  insightId: string;
  onInteraction?: (interaction: InsightInteraction) => void;
}

export const LeadReactivationCard: React.FC<Props> = ({ content, color, insightId, onInteraction }) => {
  const [leadAge, setLeadAge] = useState(content.leadAgeDays ?? 90);
  const [coldLeads, setColdLeads] = useState(content.totalColdLeads ?? 500);
  
  const baseReactivationRate = content.expectedReactivationRate ?? 0.08;
  const ageMultiplier = Math.max(0.2, 1 - (leadAge - 30) * 0.005);
  const adjustedRate = baseReactivationRate * ageMultiplier;
  
  const reactivatedLeads = Math.floor(coldLeads * adjustedRate);
  const campaignCost = coldLeads * (content.reactivationCost ?? 2);
  const dealValue = content.averageDealValue ?? 2500;
  const revenueRecovered = reactivatedLeads * dealValue;
  const roi = ((revenueRecovered - campaignCost) / campaignCost * 100);

  useEffect(() => {
    onInteraction?.({
      type: 'slider_change',
      insightId,
      data: { leadAge, coldLeads, roi, revenueRecovered }
    });
  }, [leadAge, coldLeads]);

  const ageLabels = ['30d', '90d', '180d', '365d'];

  return (
    <div className={INSIGHT_CARD_SPACING.container}>
      {/* Lead Age Slider */}
      <div className={INSIGHT_CARD_SPACING.sliderSection}>
        <div className="flex justify-between items-center">
          <span className={`${CARDS_UNIFIED_TYPOGRAPHY.insightBody} text-muted-foreground flex items-center gap-1`}>
            <Calendar className="w-3 h-3" /> Lead Age
          </span>
          <motion.span 
            className={CARDS_UNIFIED_TYPOGRAPHY.insightMetricSmall}
            style={{ color }}
            key={leadAge}
            initial={{ scale: 1.1 }}
            animate={{ scale: 1 }}
          >
            {leadAge} days
          </motion.span>
        </div>
        <Slider
          value={[leadAge]}
          onValueChange={([v]) => setLeadAge(v)}
          min={30}
          max={365}
          step={15}
          className="w-full"
        />
        <div className={`flex justify-between ${CARDS_UNIFIED_TYPOGRAPHY.insightLabel}`}>
          {ageLabels.map(l => <span key={l}>{l}</span>)}
        </div>
      </div>

      {/* Cold Leads Count */}
      <div className={INSIGHT_CARD_SPACING.sliderSection}>
        <div className="flex justify-between items-center">
          <span className={`${CARDS_UNIFIED_TYPOGRAPHY.insightBody} text-muted-foreground`}>Cold Leads in CRM</span>
          <span className={CARDS_UNIFIED_TYPOGRAPHY.insightMetricSmall}>{coldLeads.toLocaleString()}</span>
        </div>
        <Slider
          value={[coldLeads]}
          onValueChange={([v]) => setColdLeads(v)}
          min={100}
          max={5000}
          step={50}
          className="w-full"
        />
      </div>

      {/* Results Grid */}
      <div className={`grid grid-cols-2 ${INSIGHT_CARD_SPACING.gridGap}`}>
        <motion.div 
          className={`${INSIGHT_CARD_SPACING.statPadding} rounded-lg bg-muted/50`}
          animate={{ opacity: [0.7, 1] }}
        >
          <div className={`flex items-center gap-1 ${CARDS_UNIFIED_TYPOGRAPHY.insightLabel} mb-0.5`}>
            <RefreshCw className="w-3 h-3" />
            Reactivations
          </div>
          <motion.div 
            className={CARDS_UNIFIED_TYPOGRAPHY.insightMetric}
            style={{ color }}
            key={reactivatedLeads}
            initial={{ y: -3, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
          >
            {reactivatedLeads}
          </motion.div>
          <div className={CARDS_UNIFIED_TYPOGRAPHY.insightLabel}>
            at {(adjustedRate * 100).toFixed(1)}% rate
          </div>
        </motion.div>

        <motion.div 
          className={`${INSIGHT_CARD_SPACING.statPadding} rounded-lg`}
          style={{ backgroundColor: `${color}15` }}
        >
          <div className={`flex items-center gap-1 ${CARDS_UNIFIED_TYPOGRAPHY.insightLabel} mb-0.5`}>
            <DollarSign className="w-3 h-3" />
            Revenue
          </div>
          <motion.div 
            className={CARDS_UNIFIED_TYPOGRAPHY.insightMetric}
            style={{ color }}
            key={revenueRecovered}
            initial={{ scale: 1.05 }}
            animate={{ scale: 1 }}
          >
            ${revenueRecovered.toLocaleString()}
          </motion.div>
        </motion.div>
      </div>

      {/* ROI Banner */}
      <motion.div 
        className={`${INSIGHT_CARD_SPACING.statPadding} rounded-lg border`}
        style={{ 
          borderColor: roi > 100 ? '#22c55e' : color, 
          backgroundColor: roi > 100 ? 'rgba(34,197,94,0.1)' : `${color}10` 
        }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <TrendingUp className="w-3 h-3" style={{ color: roi > 100 ? '#22c55e' : color }} />
            <span className={CARDS_UNIFIED_TYPOGRAPHY.insightBody}>Campaign ROI</span>
          </div>
          <motion.span 
            className={CARDS_UNIFIED_TYPOGRAPHY.insightMetricSmall}
            style={{ color: roi > 100 ? '#22c55e' : roi > 0 ? color : '#ef4444' }}
            key={roi.toFixed(0)}
            initial={{ scale: 1.1 }}
            animate={{ scale: 1 }}
          >
            {roi > 0 ? '+' : ''}{roi.toFixed(0)}%
          </motion.span>
        </div>
        <div className={`${CARDS_UNIFIED_TYPOGRAPHY.insightLabel} mt-0.5`}>
          Campaign cost: ${campaignCost.toLocaleString()}
        </div>
      </motion.div>
    </div>
  );
};