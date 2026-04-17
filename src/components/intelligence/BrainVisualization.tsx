import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Brain } from 'lucide-react';
import { LevelInfo } from '@/hooks/useKnowledgeScore';

interface BrainVisualizationProps {
  level: number;
  levelInfo: LevelInfo;
  score: number;
  isGlowing?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function BrainVisualization({ 
  level, 
  levelInfo, 
  score, 
  isGlowing = false,
  size = 'lg' 
}: BrainVisualizationProps) {
  const [pulseIntensity, setPulseIntensity] = useState(0.4);

  useEffect(() => {
    if (isGlowing) {
      setPulseIntensity(0.8);
      const timer = setTimeout(() => setPulseIntensity(0.4), 2000);
      return () => clearTimeout(timer);
    }
  }, [isGlowing]);

  const sizes = {
    sm: { container: 'w-24 h-24', icon: 'w-12 h-12', rings: 3 },
    md: { container: 'w-40 h-40', icon: 'w-20 h-20', rings: 4 },
    lg: { container: 'w-56 h-56', icon: 'w-28 h-28', rings: 5 },
  };

  const sizeConfig = sizes[size];

  // Create neural network rings based on level
  const rings = Array.from({ length: Math.min(level + 1, sizeConfig.rings) }, (_, i) => ({
    scale: 1 + (i + 1) * 0.15,
    delay: i * 0.3,
    opacity: 0.15 - i * 0.02,
  }));

  return (
    <div className={`relative ${sizeConfig.container} flex items-center justify-center`}>
      {/* Outer glow */}
      <motion.div
        className="absolute inset-0 rounded-full blur-3xl"
        style={{ backgroundColor: levelInfo.glowColor }}
        animate={{
          opacity: [pulseIntensity * 0.3, pulseIntensity * 0.5, pulseIntensity * 0.3],
          scale: [0.8, 1, 0.8],
        }}
        transition={{
          duration: 3,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />

      {/* Neural network rings */}
      {rings.map((ring, index) => (
        <motion.div
          key={index}
          className="absolute rounded-full border-2"
          style={{
            borderColor: levelInfo.color,
            width: `${100 * ring.scale}%`,
            height: `${100 * ring.scale}%`,
            opacity: ring.opacity,
          }}
          animate={{
            scale: [1, 1.05, 1],
            opacity: [ring.opacity, ring.opacity * 1.5, ring.opacity],
          }}
          transition={{
            duration: 2 + index * 0.5,
            delay: ring.delay,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
      ))}

      {/* Particle effects for higher levels */}
      {level >= 3 && (
        <motion.div
          className="absolute inset-0"
          animate={{ rotate: 360 }}
          transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
        >
          {Array.from({ length: 6 }).map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-2 h-2 rounded-full"
              style={{
                backgroundColor: levelInfo.color,
                top: '50%',
                left: '50%',
                transform: `rotate(${i * 60}deg) translateY(-${size === 'lg' ? 90 : size === 'md' ? 60 : 40}px)`,
              }}
              animate={{
                opacity: [0.3, 0.7, 0.3],
                scale: [0.8, 1.2, 0.8],
              }}
              transition={{
                duration: 2,
                delay: i * 0.3,
                repeat: Infinity,
              }}
            />
          ))}
        </motion.div>
      )}

      {/* Center brain icon with glow */}
      <motion.div
        className="relative z-10 flex items-center justify-center rounded-full"
        style={{
          background: `radial-gradient(circle, ${levelInfo.color}30 0%, transparent 70%)`,
        }}
        animate={{
          scale: isGlowing ? [1, 1.1, 1] : 1,
        }}
        transition={{
          duration: 0.5,
          ease: 'easeOut',
        }}
      >
        <motion.div
          animate={{
            filter: [
              `drop-shadow(0 0 10px ${levelInfo.glowColor})`,
              `drop-shadow(0 0 20px ${levelInfo.glowColor})`,
              `drop-shadow(0 0 10px ${levelInfo.glowColor})`,
            ],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        >
          <Brain
            className={sizeConfig.icon}
            style={{ color: levelInfo.color }}
            strokeWidth={1.5}
          />
        </motion.div>
      </motion.div>

      {/* Level badge */}
      {level >= 2 && (
        <motion.div
          className="absolute -bottom-2 -right-2 px-3 py-1 rounded-full text-xs font-bold shadow-lg"
          style={{
            background: `linear-gradient(135deg, ${levelInfo.color}, ${levelInfo.glowColor})`,
            color: 'white',
          }}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', delay: 0.5 }}
        >
          Lvl {level}
        </motion.div>
      )}
    </div>
  );
}
