import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle, XCircle, HelpCircle, DollarSign, TrendingUp, Zap } from 'lucide-react';
import { ColdLeadRevivalContent, InsightInteraction } from '@/types/insightPanel';
import { CARDS_UNIFIED_TYPOGRAPHY, INSIGHT_CARD_SPACING } from '@/config/cardsUnified';

interface Props {
  content: ColdLeadRevivalContent;
  color: string;
  insightId: string;
  onInteraction?: (interaction: InsightInteraction) => void;
}

type Answer = 'yes' | 'no' | 'maybe';

export const ColdLeadRevivalCard: React.FC<Props> = ({ content, color, insightId, onInteraction }) => {
  const defaultQuestions = [
    { question: 'Engaged with recent emails?', answer: undefined, weight: 30 },
    { question: 'Visited site in 30 days?', answer: undefined, weight: 35 },
    { question: 'Responded to outreach?', answer: undefined, weight: 35 },
  ];

  const [questions, setQuestions] = useState(
    content.questions?.length ? content.questions : defaultQuestions
  );
  
  const potentialValue = content.potentialValue ?? 2500;

  const calculateScore = () => {
    let totalWeight = 0;
    let earnedWeight = 0;
    
    questions.forEach(q => {
      totalWeight += q.weight;
      if (q.answer === 'yes') earnedWeight += q.weight;
      else if (q.answer === 'maybe') earnedWeight += q.weight * 0.5;
    });
    
    return totalWeight > 0 ? (earnedWeight / totalWeight) * 100 : 0;
  };

  const score = calculateScore();
  const answeredCount = questions.filter(q => q.answer).length;
  const allAnswered = answeredCount === questions.length;
  
  const revivalProbability = score / 100 * 0.4;
  const expectedValue = potentialValue * revivalProbability;

  useEffect(() => {
    onInteraction?.({
      type: 'answer_change',
      insightId,
      data: { questions, score, expectedValue }
    });
  }, [questions]);

  const handleAnswer = (index: number, answer: Answer) => {
    const updated = [...questions];
    updated[index] = { ...updated[index], answer };
    setQuestions(updated);
  };

  const getScoreColor = () => {
    if (score >= 70) return '#22c55e';
    if (score >= 40) return '#eab308';
    return '#ef4444';
  };

  const getRecommendation = () => {
    if (score >= 70) return { text: 'High Priority - Contact Now', icon: Zap, color: '#22c55e' };
    if (score >= 40) return { text: 'Medium - Worth a Try', icon: TrendingUp, color: '#eab308' };
    return { text: 'Low - Needs Nurturing', icon: HelpCircle, color: '#ef4444' };
  };

  const recommendation = getRecommendation();

  return (
    <div className={INSIGHT_CARD_SPACING.container}>
      {/* Questions */}
      <div className={INSIGHT_CARD_SPACING.section}>
        <div className={CARDS_UNIFIED_TYPOGRAPHY.insightHeader}>Quick Assessment</div>
        {questions.map((q, idx) => (
          <motion.div 
            key={idx}
            className={`${INSIGHT_CARD_SPACING.alertPadding} rounded-lg bg-muted/50`}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
          >
            <div className={`${CARDS_UNIFIED_TYPOGRAPHY.insightBody} mb-1`}>{q.question}</div>
            <div className="flex gap-1">
              {(['yes', 'no', 'maybe'] as Answer[]).map(answer => (
                <motion.button
                  key={answer}
                  className={`flex-1 py-1 px-1.5 rounded text-[10px] font-medium flex items-center justify-center gap-0.5 transition-all ${
                    q.answer === answer 
                      ? answer === 'yes' ? 'bg-green-500 text-white' :
                        answer === 'no' ? 'bg-red-500 text-white' :
                        'bg-yellow-500 text-white'
                      : 'bg-muted hover:bg-muted/80'
                  }`}
                  onClick={() => handleAnswer(idx, answer)}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  {answer === 'yes' && <CheckCircle className="w-2.5 h-2.5" />}
                  {answer === 'no' && <XCircle className="w-2.5 h-2.5" />}
                  {answer === 'maybe' && <HelpCircle className="w-2.5 h-2.5" />}
                  {answer.charAt(0).toUpperCase() + answer.slice(1)}
                </motion.button>
              ))}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Score Display */}
      {answeredCount > 0 && (
        <motion.div 
          className={`${INSIGHT_CARD_SPACING.statPadding} rounded-lg border`}
          style={{ borderColor: getScoreColor(), backgroundColor: `${getScoreColor()}10` }}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <div className="flex items-center justify-between mb-1">
            <span className={CARDS_UNIFIED_TYPOGRAPHY.insightBody}>Revival Score</span>
            <motion.span 
              className={CARDS_UNIFIED_TYPOGRAPHY.insightMetric}
              style={{ color: getScoreColor() }}
              key={score.toFixed(0)}
              initial={{ scale: 1.2 }}
              animate={{ scale: 1 }}
            >
              {score.toFixed(0)}%
            </motion.span>
          </div>
          
          <div className="h-1.5 bg-muted rounded-full overflow-hidden mb-1.5">
            <motion.div 
              className="h-full rounded-full"
              style={{ backgroundColor: getScoreColor() }}
              initial={{ width: 0 }}
              animate={{ width: `${score}%` }}
              transition={{ duration: 0.5 }}
            />
          </div>

          {allAnswered && (
            <motion.div 
              className="flex items-center gap-1.5"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <recommendation.icon className="w-3 h-3" style={{ color: recommendation.color }} />
              <span className={CARDS_UNIFIED_TYPOGRAPHY.insightLabel} style={{ color: recommendation.color }}>{recommendation.text}</span>
            </motion.div>
          )}
        </motion.div>
      )}

      {/* Expected Value */}
      {allAnswered && (
        <motion.div 
          className={`${INSIGHT_CARD_SPACING.alertPadding} rounded-lg`}
          style={{ backgroundColor: `${color}15` }}
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1">
              <DollarSign className="w-3 h-3" style={{ color }} />
              <span className={CARDS_UNIFIED_TYPOGRAPHY.insightBody}>Expected Value</span>
            </div>
            <motion.span 
              className={CARDS_UNIFIED_TYPOGRAPHY.insightMetricSmall}
              style={{ color }}
              key={expectedValue.toFixed(0)}
              initial={{ scale: 1.1 }}
              animate={{ scale: 1 }}
            >
              ${expectedValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </motion.span>
          </div>
          <div className={CARDS_UNIFIED_TYPOGRAPHY.insightLabel}>
            {(revivalProbability * 100).toFixed(0)}% probability × ${potentialValue.toLocaleString()}
          </div>
        </motion.div>
      )}

      {!allAnswered && (
        <div className={`${CARDS_UNIFIED_TYPOGRAPHY.insightLabel} text-center`}>
          Answer all {questions.length} questions for score
        </div>
      )}
    </div>
  );
};