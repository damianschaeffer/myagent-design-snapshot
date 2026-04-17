import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Clock, TrendingDown } from 'lucide-react';
import { Slider } from '@/components/ui/slider';
import { LeadAgingContent, InsightInteraction } from '@/types/insightPanel';
import { CARDS_UNIFIED_TYPOGRAPHY, INSIGHT_CARD_SPACING } from '@/config/cardsUnified';

interface Props {
  content: LeadAgingContent;
  color: string;
  insightId: string;
  onInteraction?: (interaction: InsightInteraction) => void;
}

export const LeadAgingCard: React.FC<Props> = ({ content, color, insightId, onInteraction }) => {
  const [currentAge, setCurrentAge] = useState(content.currentAgeDays ?? 7);
  
  const initialValue = content.leadValue ?? 2500;
  const depreciationRate = content.depreciationRatePerDay ?? 0.03;
  const maxAge = content.maxAgeDays ?? 90;
  
  const calculateValue = (days: number) => {
    return initialValue * Math.pow(1 - depreciationRate, days);
  };
  
  const currentValue = calculateValue(currentAge);
  const lostValue = initialValue - currentValue;
  const percentLost = (lostValue / initialValue) * 100;
  
  const [animatedDays, setAnimatedDays] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    if (isPlaying) {
      const timer = setInterval(() => {
        setAnimatedDays(prev => {
          if (prev >= 30) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, 100);
      return () => clearInterval(timer);
    }
  }, [isPlaying]);

  useEffect(() => {
    onInteraction?.({
      type: 'slider_change',
      insightId,
      data: { currentAge, currentValue, lostValue }
    });
  }, [currentAge]);

  const getValueColor = () => {
    if (percentLost < 20) return '#22c55e';
    if (percentLost < 50) return '#eab308';
    return '#ef4444';
  };

  return (
    <div className={INSIGHT_CARD_SPACING.container}>
      {/* Lead Age Slider */}
      <div className={INSIGHT_CARD_SPACING.sliderSection}>
        <div className="flex justify-between items-center">
          <span className={`${CARDS_UNIFIED_TYPOGRAPHY.insightBody} text-muted-foreground flex items-center gap-1`}>
            <Clock className="w-3 h-3" /> Lead Age
          </span>
          <motion.span 
            className={CARDS_UNIFIED_TYPOGRAPHY.insightMetricSmall}
            style={{ color: getValueColor() }}
            key={currentAge}
            initial={{ scale: 1.1 }}
            animate={{ scale: 1 }}
          >
            {currentAge} days
          </motion.span>
        </div>
        <Slider
          value={[currentAge]}
          onValueChange={([v]) => setCurrentAge(v)}
          min={0}
          max={maxAge}
          step={1}
          className="w-full"
        />
        <div className={`flex justify-between ${CARDS_UNIFIED_TYPOGRAPHY.insightLabel}`}>
          <span>Fresh</span>
          <span>30d</span>
          <span>60d</span>
          <span>90d</span>
        </div>
      </div>

      {/* Value Depreciation Gauge */}
      <motion.div 
        className={`${INSIGHT_CARD_SPACING.statPadding} rounded-lg border`}
        style={{ borderColor: getValueColor(), backgroundColor: `${getValueColor()}10` }}
      >
        <div className="flex items-center justify-between mb-1.5">
          <div>
            <div className={CARDS_UNIFIED_TYPOGRAPHY.insightLabel}>Initial</div>
            <div className={`${CARDS_UNIFIED_TYPOGRAPHY.insightBody} line-through text-muted-foreground`}>${initialValue.toLocaleString()}</div>
          </div>
          <div className="text-right">
            <div className={CARDS_UNIFIED_TYPOGRAPHY.insightLabel}>Current</div>
            <motion.div 
              className={CARDS_UNIFIED_TYPOGRAPHY.insightMetric}
              style={{ color: getValueColor() }}
              key={currentValue.toFixed(0)}
              initial={{ scale: 1.1 }}
              animate={{ scale: 1 }}
            >
              ${currentValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </motion.div>
          </div>
        </div>
        
        <div className="h-1.5 bg-muted rounded-full overflow-hidden">
          <motion.div 
            className="h-full rounded-full"
            style={{ backgroundColor: getValueColor() }}
            initial={{ width: '100%' }}
            animate={{ width: `${100 - percentLost}%` }}
            transition={{ duration: 0.5 }}
          />
        </div>
        <div className={`flex justify-between ${CARDS_UNIFIED_TYPOGRAPHY.insightLabel} mt-0.5`}>
          <span>Value Remaining</span>
          <span style={{ color: getValueColor() }}>{(100 - percentLost).toFixed(0)}%</span>
        </div>
      </motion.div>

      {/* Lost Value Alert */}
      <motion.div 
        className={`${INSIGHT_CARD_SPACING.alertPadding} rounded-lg bg-red-500/10 border border-red-500/30`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <div className="flex items-center gap-1.5">
          <TrendingDown className="w-3 h-3 text-red-500 flex-shrink-0" />
          <span className={`${CARDS_UNIFIED_TYPOGRAPHY.insightBody} text-red-400`}>Value Lost</span>
          <motion.span 
            className={`${CARDS_UNIFIED_TYPOGRAPHY.insightMetricSmall} text-red-500 ml-auto`}
            key={lostValue.toFixed(0)}
            initial={{ x: -5, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
          >
            -${lostValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </motion.span>
        </div>
        <div className={`${CARDS_UNIFIED_TYPOGRAPHY.insightLabel} mt-0.5`}>
          at {(depreciationRate * 100).toFixed(0)}% per day depreciation
        </div>
      </motion.div>

      {/* Simulate Button */}
      <div className="text-center">
        <motion.button
          className={`px-3 py-1 rounded-lg ${CARDS_UNIFIED_TYPOGRAPHY.insightBody} font-medium`}
          style={{ backgroundColor: `${color}20`, color }}
          onClick={() => { setAnimatedDays(0); setIsPlaying(true); }}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
        >
          <Clock className="w-3 h-3 inline mr-1" />
          Simulate 30-Day Decay
        </motion.button>
        {isPlaying && (
          <motion.div 
            className={`mt-1 ${CARDS_UNIFIED_TYPOGRAPHY.insightBody}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            Day {animatedDays}: ${calculateValue(animatedDays).toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </motion.div>
        )}
      </div>
    </div>
  );
};