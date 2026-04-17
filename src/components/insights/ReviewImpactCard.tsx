import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Star, TrendingUp, DollarSign, Users } from 'lucide-react';
import { Slider } from '@/components/ui/slider';
import { ReviewImpactContent, InsightInteraction } from '@/types/insightPanel';
import { CARDS_UNIFIED_TYPOGRAPHY, INSIGHT_CARD_SPACING } from '@/config/cardsUnified';

interface Props {
  content: ReviewImpactContent;
  color: string;
  insightId: string;
  onInteraction?: (interaction: InsightInteraction) => void;
}

export const ReviewImpactCard: React.FC<Props> = ({ content, color, insightId, onInteraction }) => {
  const [rating, setRating] = useState(content.currentRating ?? 3.5);
  const [reviewCount, setReviewCount] = useState(content.currentReviewCount ?? 50);
  
  const monthlyLeads = content.monthlyLeads ?? 200;
  const avgDealValue = content.avgDealValue ?? 2500;
  
  const calculateMultiplier = (stars: number) => {
    if (stars >= 4.5) return 1.35;
    if (stars >= 4.0) return 1.20;
    if (stars >= 3.5) return 1.0;
    if (stars >= 3.0) return 0.80;
    return 0.50;
  };
  
  const countMultiplier = Math.min(1.2, 0.8 + (Math.log10(reviewCount + 1) / 5));
  
  const totalMultiplier = calculateMultiplier(rating) * countMultiplier;
  const projectedLeads = Math.floor(monthlyLeads * totalMultiplier);
  const additionalRevenue = (projectedLeads - monthlyLeads) * avgDealValue * 0.2;
  
  const improvementToFiveStar = calculateMultiplier(5) * countMultiplier - totalMultiplier;
  const potentialGain = Math.floor(monthlyLeads * improvementToFiveStar);

  useEffect(() => {
    onInteraction?.({
      type: 'rating_change',
      insightId,
      data: { rating, reviewCount, projectedLeads, additionalRevenue }
    });
  }, [rating, reviewCount]);

  const renderStars = (value: number) => {
    return (
      <div className="flex gap-0.5">
        {[1, 2, 3, 4, 5].map(star => (
          <Star
            key={star}
            className={`w-3.5 h-3.5 ${star <= Math.floor(value) ? 'fill-yellow-500 text-yellow-500' : 
                                 star <= value + 0.5 ? 'fill-yellow-500/50 text-yellow-500' : 
                                 'text-muted-foreground'}`}
          />
        ))}
      </div>
    );
  };

  return (
    <div className={INSIGHT_CARD_SPACING.container}>
      {/* Star Rating Slider */}
      <div className={INSIGHT_CARD_SPACING.sliderSection}>
        <div className="flex justify-between items-center">
          <span className={`${CARDS_UNIFIED_TYPOGRAPHY.insightBody} text-muted-foreground`}>Your Rating</span>
          {renderStars(rating)}
        </div>
        <Slider
          value={[rating * 20]}
          onValueChange={([v]) => setRating(v / 20)}
          min={20}
          max={100}
          step={10}
          className="w-full"
        />
        <div className={`flex justify-between ${CARDS_UNIFIED_TYPOGRAPHY.insightLabel}`}>
          <span>1★</span>
          <span>2★</span>
          <span>3★</span>
          <span>4★</span>
          <span>5★</span>
        </div>
      </div>

      {/* Review Count */}
      <div className={INSIGHT_CARD_SPACING.sliderSection}>
        <div className="flex justify-between items-center">
          <span className={`${CARDS_UNIFIED_TYPOGRAPHY.insightBody} text-muted-foreground`}>Reviews</span>
          <motion.span 
            className={CARDS_UNIFIED_TYPOGRAPHY.insightMetricSmall}
            style={{ color }}
            key={reviewCount}
            initial={{ scale: 1.1 }}
            animate={{ scale: 1 }}
          >
            {reviewCount}
          </motion.span>
        </div>
        <Slider
          value={[reviewCount]}
          onValueChange={([v]) => setReviewCount(v)}
          min={5}
          max={500}
          step={5}
          className="w-full"
        />
      </div>

      {/* Impact Metrics */}
      <motion.div 
        className={`${INSIGHT_CARD_SPACING.statPadding} rounded-lg border`}
        style={{ borderColor: color, backgroundColor: `${color}10` }}
      >
        <div className="flex items-center justify-between mb-1">
          <span className={CARDS_UNIFIED_TYPOGRAPHY.insightBody}>Lead Multiplier</span>
          <motion.span 
            className={CARDS_UNIFIED_TYPOGRAPHY.insightMetric}
            style={{ color }}
            key={totalMultiplier.toFixed(2)}
            initial={{ scale: 1.1 }}
            animate={{ scale: 1 }}
          >
            {totalMultiplier.toFixed(2)}x
          </motion.span>
        </div>
        
        <div className="h-1.5 bg-muted rounded-full overflow-hidden">
          <motion.div 
            className="h-full rounded-full"
            style={{ backgroundColor: color }}
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(100, totalMultiplier * 75)}%` }}
            transition={{ duration: 0.5 }}
          />
        </div>
      </motion.div>

      {/* Results Grid */}
      <div className={`grid grid-cols-2 ${INSIGHT_CARD_SPACING.gridGap}`}>
        <motion.div 
          className={`${INSIGHT_CARD_SPACING.statPadding} rounded-lg bg-muted/50`}
          initial={{ opacity: 0, x: -5 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <div className={`flex items-center gap-1 ${CARDS_UNIFIED_TYPOGRAPHY.insightLabel} mb-0.5`}>
            <Users className="w-3 h-3" />
            Leads
          </div>
          <motion.div 
            className={CARDS_UNIFIED_TYPOGRAPHY.insightMetric}
            style={{ color }}
            key={projectedLeads}
            initial={{ y: -3 }}
            animate={{ y: 0 }}
          >
            {projectedLeads}/mo
          </motion.div>
          <div className={CARDS_UNIFIED_TYPOGRAPHY.insightLabel}>
            vs {monthlyLeads} baseline
          </div>
        </motion.div>

        <motion.div 
          className={`${INSIGHT_CARD_SPACING.statPadding} rounded-lg`}
          style={{ backgroundColor: additionalRevenue > 0 ? 'rgba(34,197,94,0.15)' : `${color}15` }}
          initial={{ opacity: 0, x: 5 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <div className={`flex items-center gap-1 ${CARDS_UNIFIED_TYPOGRAPHY.insightLabel} mb-0.5`}>
            <DollarSign className="w-3 h-3" />
            Revenue
          </div>
          <motion.div 
            className={`${CARDS_UNIFIED_TYPOGRAPHY.insightMetric} ${additionalRevenue > 0 ? 'text-green-500' : ''}`}
            style={additionalRevenue <= 0 ? { color } : undefined}
            key={additionalRevenue}
            initial={{ scale: 1.05 }}
            animate={{ scale: 1 }}
          >
            {additionalRevenue > 0 ? '+' : ''}${additionalRevenue.toLocaleString()}
          </motion.div>
        </motion.div>
      </div>

      {/* Improvement Tip */}
      {rating < 4.5 && (
        <motion.div 
          className={`${INSIGHT_CARD_SPACING.alertPadding} rounded-lg text-center`}
          style={{ backgroundColor: `${color}15` }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <TrendingUp className="w-3 h-3 inline mr-1" style={{ color }} />
          <span className={CARDS_UNIFIED_TYPOGRAPHY.insightLabel}>
            Reach 5★ → <strong className="text-foreground">+{potentialGain}</strong> more leads/month
          </span>
        </motion.div>
      )}
    </div>
  );
};