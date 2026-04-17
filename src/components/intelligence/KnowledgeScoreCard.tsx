import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Progress } from '@/components/ui/progress';
import { LevelInfo, getProgressToNextLevel, LEVEL_THRESHOLDS } from '@/hooks/useKnowledgeScore';

interface KnowledgeScoreCardProps {
  score: number;
  levelInfo: LevelInfo;
  agentName?: string;
}

export function KnowledgeScoreCard({ score, levelInfo, agentName = 'Your agent' }: KnowledgeScoreCardProps) {
  const [animatedScore, setAnimatedScore] = useState(0);
  const progress = getProgressToNextLevel(score);
  const nextLevel = LEVEL_THRESHOLDS.find(l => l.level === levelInfo.level + 1);

  useEffect(() => {
    const duration = 1500;
    const startTime = Date.now();
    
    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progressRatio = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progressRatio, 3);
      setAnimatedScore(Math.round(score * eased));
      
      if (progressRatio < 1) {
        requestAnimationFrame(animate);
      }
    };
    
    requestAnimationFrame(animate);
  }, [score]);

  return (
    <motion.div
      className="glass-card rounded-2xl p-6 text-center"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
    >
      {/* Score display */}
      <div className="mb-4">
        <motion.div
          className="text-5xl font-bold mb-1"
          style={{ color: levelInfo.color }}
          key={score}
          initial={{ scale: 1.2 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 200 }}
        >
          {animatedScore}
        </motion.div>
        <div className="text-sm text-muted-foreground uppercase tracking-wider">
          Knowledge Score
        </div>
      </div>

      {/* Level badge */}
      <motion.div
        className="inline-flex items-center gap-2 px-4 py-2 rounded-full mb-4"
        style={{
          background: `${levelInfo.color}20`,
          border: `1px solid ${levelInfo.color}40`,
        }}
      >
        <span
          className="w-2 h-2 rounded-full animate-pulse"
          style={{ backgroundColor: levelInfo.color }}
        />
        <span className="font-semibold" style={{ color: levelInfo.color }}>
          Level {levelInfo.level}: {levelInfo.name}
        </span>
      </motion.div>

      {/* Progress to next level */}
      {levelInfo.level < 5 && nextLevel && (
        <div className="mt-4">
          <div className="flex justify-between text-xs text-muted-foreground mb-2">
            <span>Progress to Level {nextLevel.level}</span>
            <span>{nextLevel.minScore - score} pts needed</span>
          </div>
          <div className="relative">
            <Progress 
              value={progress} 
              className="h-2"
              style={{
                // @ts-ignore - custom CSS variable
                '--progress-background': levelInfo.color,
              } as React.CSSProperties}
            />
          </div>
        </div>
      )}

      {/* Max level celebration */}
      {levelInfo.level === 5 && (
        <motion.div
          className="mt-4 text-sm"
          style={{ color: levelInfo.color }}
          animate={{
            textShadow: [
              `0 0 10px ${levelInfo.glowColor}`,
              `0 0 20px ${levelInfo.glowColor}`,
              `0 0 10px ${levelInfo.glowColor}`,
            ],
          }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          ✨ Maximum Intelligence Achieved ✨
        </motion.div>
      )}

      {/* Friendly message */}
      <p className="mt-4 text-sm text-muted-foreground">
        {agentName} knows <span className="font-semibold text-foreground">{score}</span> facts about your business
      </p>
    </motion.div>
  );
}
