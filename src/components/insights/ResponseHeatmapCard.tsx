import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Sun, Moon, TrendingUp, TrendingDown } from 'lucide-react';
import { ResponseHeatmapContent, InsightInteraction } from '@/types/insightPanel';
import { CARDS_UNIFIED_TYPOGRAPHY, INSIGHT_CARD_SPACING } from '@/config/cardsUnified';

interface Props {
  content: ResponseHeatmapContent;
  color: string;
  insightId: string;
  onInteraction?: (interaction: InsightInteraction) => void;
}

export const ResponseHeatmapCard: React.FC<Props> = ({ content, color, insightId, onInteraction }) => {
  const [selectedHour, setSelectedHour] = useState<number | null>(null);

  const defaultData = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    conversionRate: hour >= 9 && hour <= 11 ? 0.35 + Math.random() * 0.1 :
                    hour >= 14 && hour <= 16 ? 0.25 + Math.random() * 0.1 :
                    hour >= 6 && hour <= 20 ? 0.15 + Math.random() * 0.1 :
                    0.05 + Math.random() * 0.05,
    leadCount: hour >= 9 && hour <= 17 ? 20 + Math.floor(Math.random() * 30) : 5 + Math.floor(Math.random() * 10)
  }));

  const hourlyData = content.hourlyData?.length ? content.hourlyData : defaultData;
  
  const maxRate = Math.max(...hourlyData.map(h => h.conversionRate));
  const minRate = Math.min(...hourlyData.map(h => h.conversionRate));
  const bestHour = content.bestHour ?? hourlyData.find(h => h.conversionRate === maxRate)?.hour ?? 10;
  const worstHour = content.worstHour ?? hourlyData.find(h => h.conversionRate === minRate)?.hour ?? 2;

  const getHeatColor = (rate: number) => {
    const normalized = (rate - minRate) / (maxRate - minRate);
    if (normalized > 0.7) return '#22c55e';
    if (normalized > 0.4) return '#eab308';
    return '#ef4444';
  };

  const formatHour = (hour: number) => {
    if (hour === 0) return '12am';
    if (hour === 12) return '12pm';
    return hour > 12 ? `${hour - 12}pm` : `${hour}am`;
  };

  const handleHourClick = (hour: number) => {
    setSelectedHour(hour);
    onInteraction?.({
      type: 'button_click',
      insightId,
      data: { selectedHour: hour, data: hourlyData.find(h => h.hour === hour) }
    });
  };

  return (
    <div className={INSIGHT_CARD_SPACING.container}>
      {/* 24-Hour Grid */}
      <div className={INSIGHT_CARD_SPACING.section}>
        <div className={`flex justify-between items-center ${CARDS_UNIFIED_TYPOGRAPHY.insightLabel}`}>
          <span className="flex items-center gap-0.5"><Moon className="w-2.5 h-2.5" /> Night</span>
          <span className="flex items-center gap-0.5"><Sun className="w-2.5 h-2.5" /> Day</span>
          <span className="flex items-center gap-0.5"><Moon className="w-2.5 h-2.5" /> Night</span>
        </div>
        <div className="grid grid-cols-12 gap-0.5">
          {hourlyData.slice(0, 12).map((data, idx) => (
            <motion.div
              key={idx}
              className={`h-5 rounded cursor-pointer transition-all ${selectedHour === data.hour ? 'ring-1 ring-white' : ''}`}
              style={{ backgroundColor: getHeatColor(data.conversionRate) }}
              onClick={() => handleHourClick(data.hour)}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.02 }}
            />
          ))}
        </div>
        <div className="grid grid-cols-12 gap-0.5">
          {hourlyData.slice(12, 24).map((data, idx) => (
            <motion.div
              key={idx + 12}
              className={`h-5 rounded cursor-pointer transition-all ${selectedHour === data.hour ? 'ring-1 ring-white' : ''}`}
              style={{ backgroundColor: getHeatColor(data.conversionRate) }}
              onClick={() => handleHourClick(data.hour)}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: (idx + 12) * 0.02 }}
            />
          ))}
        </div>
        <div className={`flex justify-between ${CARDS_UNIFIED_TYPOGRAPHY.insightLabel}`}>
          <span>12am</span>
          <span>6am</span>
          <span>12pm</span>
          <span>6pm</span>
          <span>12am</span>
        </div>
      </div>

      {/* Selected Hour Detail */}
      {selectedHour !== null && (
        <motion.div 
          className={`${INSIGHT_CARD_SPACING.alertPadding} rounded-lg border`}
          style={{ borderColor: color, backgroundColor: `${color}10` }}
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="flex items-center justify-between">
            <span className={CARDS_UNIFIED_TYPOGRAPHY.insightBody}>{formatHour(selectedHour)}</span>
            <span className={CARDS_UNIFIED_TYPOGRAPHY.insightMetricSmall} style={{ color }}>
              {((hourlyData.find(h => h.hour === selectedHour)?.conversionRate ?? 0) * 100).toFixed(1)}%
            </span>
          </div>
          <div className={CARDS_UNIFIED_TYPOGRAPHY.insightLabel}>
            {hourlyData.find(h => h.hour === selectedHour)?.leadCount ?? 0} leads typically
          </div>
        </motion.div>
      )}

      {/* Best/Worst Summary */}
      <div className={`grid grid-cols-2 ${INSIGHT_CARD_SPACING.gridGap}`}>
        <motion.div 
          className={`${INSIGHT_CARD_SPACING.statPadding} rounded-lg bg-green-500/10 border border-green-500/50`}
          initial={{ opacity: 0, x: -5 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <div className={`flex items-center gap-1 ${CARDS_UNIFIED_TYPOGRAPHY.insightLabel} text-green-400 mb-0.5`}>
            <TrendingUp className="w-3 h-3" />
            Best
          </div>
          <div className={`${CARDS_UNIFIED_TYPOGRAPHY.insightMetricSmall} text-green-400`}>{formatHour(bestHour)}</div>
          <div className={CARDS_UNIFIED_TYPOGRAPHY.insightLabel}>
            {((hourlyData.find(h => h.hour === bestHour)?.conversionRate ?? 0) * 100).toFixed(0)}%
          </div>
        </motion.div>
        
        <motion.div 
          className={`${INSIGHT_CARD_SPACING.statPadding} rounded-lg bg-red-500/10 border border-red-500/50`}
          initial={{ opacity: 0, x: 5 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <div className={`flex items-center gap-1 ${CARDS_UNIFIED_TYPOGRAPHY.insightLabel} text-red-400 mb-0.5`}>
            <TrendingDown className="w-3 h-3" />
            Worst
          </div>
          <div className={`${CARDS_UNIFIED_TYPOGRAPHY.insightMetricSmall} text-red-400`}>{formatHour(worstHour)}</div>
          <div className={CARDS_UNIFIED_TYPOGRAPHY.insightLabel}>
            {((hourlyData.find(h => h.hour === worstHour)?.conversionRate ?? 0) * 100).toFixed(0)}%
          </div>
        </motion.div>
      </div>

      <div className={`${CARDS_UNIFIED_TYPOGRAPHY.insightLabel} text-center`}>
        Click hour for details
      </div>
    </div>
  );
};