import React, { useState } from 'react';
import { motion, Reorder } from 'framer-motion';
import { GripVertical, TrendingUp, Target } from 'lucide-react';
import { LeadSourceROIContent, InsightInteraction } from '@/types/insightPanel';
import { CARDS_UNIFIED_TYPOGRAPHY, INSIGHT_CARD_SPACING } from '@/config/cardsUnified';

interface Props {
  content: LeadSourceROIContent;
  color: string;
  insightId: string;
  onInteraction?: (interaction: InsightInteraction) => void;
}

export const LeadSourceROICard: React.FC<Props> = ({ content, color, insightId, onInteraction }) => {
  const defaultSources = [
    { name: 'Google Ads', costPerAcquisition: 45, lifetimeValue: 2800, leadCount: 150, conversionRate: 0.22 },
    { name: 'Facebook', costPerAcquisition: 32, lifetimeValue: 1900, leadCount: 200, conversionRate: 0.15 },
    { name: 'Referrals', costPerAcquisition: 10, lifetimeValue: 3500, leadCount: 50, conversionRate: 0.35 },
    { name: 'Organic', costPerAcquisition: 5, lifetimeValue: 2200, leadCount: 100, conversionRate: 0.25 },
    { name: 'LinkedIn', costPerAcquisition: 85, lifetimeValue: 4500, leadCount: 30, conversionRate: 0.28 },
  ];

  const [sources, setSources] = useState(content.sources?.length ? content.sources : defaultSources);
  const [selectedSource, setSelectedSource] = useState<string | null>(null);

  const calculateROI = (source: typeof sources[0]) => {
    const revenue = source.lifetimeValue * source.leadCount * source.conversionRate;
    const cost = source.costPerAcquisition * source.leadCount;
    return ((revenue - cost) / cost * 100);
  };

  const getROIColor = (roi: number) => {
    if (roi > 500) return '#22c55e';
    if (roi > 200) return '#eab308';
    if (roi > 0) return color;
    return '#ef4444';
  };

  const handleReorder = (newOrder: typeof sources) => {
    setSources(newOrder);
    onInteraction?.({
      type: 'source_reorder',
      insightId,
      data: { sources: newOrder }
    });
  };

  const totalROI = sources.reduce((sum, s) => sum + calculateROI(s), 0) / sources.length;

  return (
    <div className={INSIGHT_CARD_SPACING.container}>
      {/* Drag to Rank List */}
      <div>
        <div className={`flex justify-between ${CARDS_UNIFIED_TYPOGRAPHY.insightHeader} mb-1.5`}>
          <span>Source (drag to rank)</span>
          <span>ROI</span>
        </div>
        <Reorder.Group axis="y" values={sources} onReorder={handleReorder} className="space-y-0.5">
          {sources.map((source, index) => {
            const roi = calculateROI(source);
            return (
              <Reorder.Item 
                key={source.name} 
                value={source}
                className={`flex items-center gap-1.5 ${INSIGHT_CARD_SPACING.alertPadding} rounded-lg cursor-grab active:cursor-grabbing transition-all ${
                  selectedSource === source.name ? 'ring-1 ring-white' : ''
                }`}
                style={{ backgroundColor: `${getROIColor(roi)}15` }}
                onClick={() => setSelectedSource(selectedSource === source.name ? null : source.name)}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
              >
                <GripVertical className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className={`${CARDS_UNIFIED_TYPOGRAPHY.insightLabel} bg-muted px-1 py-0.5 rounded`}>{index + 1}</span>
                    <span className={`${CARDS_UNIFIED_TYPOGRAPHY.insightBody} font-medium truncate`}>{source.name}</span>
                  </div>
                </div>
                <motion.span 
                  className={CARDS_UNIFIED_TYPOGRAPHY.insightBody}
                  style={{ color: getROIColor(roi) }}
                  key={roi.toFixed(0)}
                  initial={{ scale: 1.05 }}
                  animate={{ scale: 1 }}
                >
                  {roi > 0 ? '+' : ''}{roi.toFixed(0)}%
                </motion.span>
              </Reorder.Item>
            );
          })}
        </Reorder.Group>
      </div>

      {/* Selected Source Details */}
      {selectedSource && (
        <motion.div 
          className={`${INSIGHT_CARD_SPACING.statPadding} rounded-lg border`}
          style={{ borderColor: color, backgroundColor: `${color}10` }}
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
        >
          {(() => {
            const source = sources.find(s => s.name === selectedSource);
            if (!source) return null;
            return (
              <div className="grid grid-cols-2 gap-1">
                <div className={CARDS_UNIFIED_TYPOGRAPHY.insightLabel}>
                  CPA: <span className="text-foreground font-medium">${source.costPerAcquisition}</span>
                </div>
                <div className={CARDS_UNIFIED_TYPOGRAPHY.insightLabel}>
                  LTV: <span className="text-foreground font-medium">${source.lifetimeValue.toLocaleString()}</span>
                </div>
                <div className={CARDS_UNIFIED_TYPOGRAPHY.insightLabel}>
                  Conv: <span className="text-foreground font-medium">{(source.conversionRate * 100).toFixed(0)}%</span>
                </div>
                <div className={CARDS_UNIFIED_TYPOGRAPHY.insightLabel}>
                  Leads: <span className="text-foreground font-medium">{source.leadCount}</span>
                </div>
              </div>
            );
          })()}
        </motion.div>
      )}

      {/* Summary */}
      <div className={`grid grid-cols-2 ${INSIGHT_CARD_SPACING.gridGap}`}>
        <motion.div 
          className={`${INSIGHT_CARD_SPACING.statPadding} rounded-lg bg-muted/50`}
          initial={{ opacity: 0, x: -5 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <div className={`flex items-center gap-1 ${CARDS_UNIFIED_TYPOGRAPHY.insightLabel} mb-0.5`}>
            <Target className="w-3 h-3" />
            Best Source
          </div>
          <div className={`${CARDS_UNIFIED_TYPOGRAPHY.insightBody} font-medium`} style={{ color }}>
            {sources.reduce((best, s) => calculateROI(s) > calculateROI(best) ? s : best).name}
          </div>
        </motion.div>
        
        <motion.div 
          className={`${INSIGHT_CARD_SPACING.statPadding} rounded-lg`}
          style={{ backgroundColor: `${color}15` }}
          initial={{ opacity: 0, x: 5 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <div className={`flex items-center gap-1 ${CARDS_UNIFIED_TYPOGRAPHY.insightLabel} mb-0.5`}>
            <TrendingUp className="w-3 h-3" />
            Avg ROI
          </div>
          <motion.div 
            className={CARDS_UNIFIED_TYPOGRAPHY.insightMetricSmall}
            style={{ color: getROIColor(totalROI) }}
            key={totalROI.toFixed(0)}
            initial={{ scale: 1.05 }}
            animate={{ scale: 1 }}
          >
            +{totalROI.toFixed(0)}%
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
};