import { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useKnowledgeScore } from '@/hooks/useKnowledgeScore';
import { useKnowledgeInsights } from '@/hooks/useKnowledgeInsights';
import { BrainVisualization } from './BrainVisualization';
import { KnowledgeScoreCard } from './KnowledgeScoreCard';
import { KnowledgeStatsCards } from './KnowledgeStatsCards';
import { RecentLearningsTimeline } from './RecentLearningsTimeline';
import { AddKnowledgePanel } from './AddKnowledgePanel';
import { Skeleton } from '@/components/ui/skeleton';
import { ConfettiCelebration } from '@/components/ConfettiCelebration';

interface AgentIntelligenceDashboardProps {
  agentId: string | undefined;
  agentName?: string;
}

export function AgentIntelligenceDashboard({ agentId, agentName = 'Your agent' }: AgentIntelligenceDashboardProps) {
  const [isGlowing, setIsGlowing] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [previousLevel, setPreviousLevel] = useState<number | null>(null);

  const {
    score,
    isLoading: isLoadingScore,
    levelInfo,
  } = useKnowledgeScore(agentId);

  const {
    insights,
    isLoading: isLoadingInsights,
  } = useKnowledgeInsights(agentId, 10);

  // Handle knowledge added - trigger animations
  const handleKnowledgeAdded = useCallback(() => {
    setIsGlowing(true);
    setTimeout(() => setIsGlowing(false), 2000);

    // Check for level up
    if (score && previousLevel !== null && score.current_level > previousLevel) {
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 5000);
    }
    
    if (score) {
      setPreviousLevel(score.current_level);
    }
  }, [score, previousLevel]);

  if (isLoadingScore) {
    return (
      <div className="space-y-6 p-4">
        <div className="flex flex-col lg:flex-row gap-6">
          <Skeleton className="w-56 h-56 rounded-full mx-auto" />
          <div className="flex-1 space-y-4">
            <Skeleton className="h-32 w-full rounded-xl" />
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-24 rounded-xl" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 relative">
      {/* Confetti celebration for level up */}
      <ConfettiCelebration 
        trigger={showConfetti} 
        color={levelInfo.color}
        onComplete={() => setShowConfetti(false)}
      />

      {/* Header */}
      <motion.div
        className="text-center"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h2 className="text-2xl font-bold bg-gradient-to-r from-primary via-accent to-secondary bg-clip-text text-transparent">
          Agent Intelligence
        </h2>
        <p className="text-muted-foreground mt-1">
          {agentName} is getting smarter every day
        </p>
      </motion.div>

      {/* Main content: Brain + Score */}
      <div className="flex flex-col lg:flex-row items-center lg:items-start gap-8">
        {/* Brain visualization */}
        <motion.div
          className="flex-shrink-0"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', delay: 0.1 }}
        >
          <BrainVisualization
            level={score?.current_level || 1}
            levelInfo={levelInfo}
            score={score?.total_score || 0}
            isGlowing={isGlowing}
            size="lg"
          />
        </motion.div>

        {/* Score and stats */}
        <div className="flex-1 w-full space-y-6">
          <KnowledgeScoreCard
            score={score?.total_score || 0}
            levelInfo={levelInfo}
            agentName={agentName}
          />
          <KnowledgeStatsCards score={score || null} />
        </div>
      </div>

      {/* Recent Learnings */}
      <motion.div
        className="glass-card rounded-xl p-4"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <RecentLearningsTimeline
          insights={insights}
          agentId={agentId}
          isLoading={isLoadingInsights}
        />
      </motion.div>

      {/* Add Knowledge Panel */}
      <AddKnowledgePanel
        agentId={agentId}
        onKnowledgeAdded={handleKnowledgeAdded}
      />
    </div>
  );
}
