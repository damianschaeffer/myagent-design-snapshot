import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

interface KnowledgeScoreGaugeProps {
  score: number;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

export function KnowledgeScoreGauge({ score, size = 'lg', showLabel = true }: KnowledgeScoreGaugeProps) {
  const [animatedScore, setAnimatedScore] = useState(0);

  useEffect(() => {
    const duration = 1500;
    const startTime = Date.now();
    
    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // Ease out cubic
      setAnimatedScore(Math.round(score * eased));
      
      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };
    
    requestAnimationFrame(animate);
  }, [score]);

  const getScoreColor = (s: number) => {
    if (s >= 71) return { main: 'hsl(160, 84%, 39%)', glow: 'hsl(160, 84%, 50%)' }; // Green/Cyan
    if (s >= 41) return { main: 'hsl(200, 98%, 39%)', glow: 'hsl(200, 98%, 50%)' }; // Blue
    return { main: 'hsl(25, 95%, 53%)', glow: 'hsl(25, 95%, 63%)' }; // Orange
  };

  const getScoreLabel = (s: number) => {
    if (s >= 71) return 'Highly Intelligent';
    if (s >= 41) return 'Learning Well';
    return 'Building Intelligence';
  };

  const getIntelligenceLevel = (s: number) => {
    if (s >= 85) return 'Expert';
    if (s >= 71) return 'Advanced';
    if (s >= 41) return 'Intermediate';
    return 'Learning';
  };

  const colors = getScoreColor(animatedScore);
  const circumference = 2 * Math.PI * 45;
  const strokeDashoffset = circumference - (animatedScore / 100) * circumference;

  const sizes = {
    sm: { container: 'w-24 h-24', text: 'text-2xl', label: 'text-xs' },
    md: { container: 'w-36 h-36', text: 'text-4xl', label: 'text-sm' },
    lg: { container: 'w-48 h-48', text: 'text-5xl', label: 'text-base' }
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div className={`relative ${sizes[size].container}`}>
        {/* Glow effect */}
        <div 
          className="absolute inset-0 rounded-full blur-xl opacity-40"
          style={{ backgroundColor: colors.glow }}
        />
        
        {/* Background circle */}
        <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            stroke="hsl(var(--muted))"
            strokeWidth="8"
            opacity="0.3"
          />
          {/* Progress circle */}
          <motion.circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            stroke={colors.main}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 1.5, ease: 'easeOut' }}
            style={{
              filter: `drop-shadow(0 0 8px ${colors.glow})`
            }}
          />
        </svg>
        
        {/* Score text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span 
            className={`${sizes[size].text} font-bold`}
            style={{ color: colors.main }}
          >
            {animatedScore}
          </span>
          {size !== 'sm' && (
            <span className="text-muted-foreground text-xs uppercase tracking-wider">
              Score
            </span>
          )}
        </div>
      </div>

      {showLabel && (
        <div className="text-center">
          <div 
            className={`${sizes[size].label} font-semibold`}
            style={{ color: colors.main }}
          >
            {getScoreLabel(score)}
          </div>
          <div className="flex items-center gap-2 justify-center mt-1">
            <span 
              className="px-2 py-0.5 rounded-full text-xs font-medium"
              style={{ 
                backgroundColor: `${colors.main}20`,
                color: colors.main
              }}
            >
              {getIntelligenceLevel(score)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
