import { motion, useMotionValue, useTransform, animate } from 'framer-motion';
import { Brain, Link2, FolderOpen, Star } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { BrainStats } from '@/hooks/useSecondBrainData';
import { LevelInfo } from '@/hooks/useKnowledgeScore';

interface BrainStatsBarProps {
  stats: BrainStats;
  levelInfo: LevelInfo;
}

function AnimatedCounter({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const motionVal = useMotionValue(0);
  const display = useTransform(motionVal, (v) => Math.round(v));

  useEffect(() => {
    const controls = animate(motionVal, value, { duration: 1.2, ease: 'easeOut' });
    return controls.stop;
  }, [value, motionVal]);

  useEffect(() => {
    return display.on('change', (v) => {
      if (ref.current) ref.current.textContent = String(v);
    });
  }, [display]);

  return <span ref={ref}>0</span>;
}

export function BrainStatsBar({ stats, levelInfo }: BrainStatsBarProps) {
  const items = [
    { icon: Brain, label: 'Memories', value: stats.totalMemories, color: '#8B5CF6' },
    { icon: Link2, label: 'Connections', value: stats.totalConnections, color: '#06B6D4' },
    { icon: FolderOpen, label: 'Categories', value: stats.uniqueCategories, color: '#F59E0B' },
    { icon: Star, label: `Level ${levelInfo.level}`, value: null, color: levelInfo.color, sublabel: levelInfo.name },
  ];

  return (
    <div className="flex items-center justify-between gap-2 px-1">
      {items.map((item, i) => (
        <motion.div
          key={item.label}
          className="flex items-center gap-1.5 min-w-0"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.1 }}
        >
          <item.icon className="w-3.5 h-3.5 flex-shrink-0" style={{ color: item.color }} />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-foreground leading-none">
              {item.value !== null ? <AnimatedCounter value={item.value} /> : item.sublabel}
            </p>
            <p className="text-[9px] text-muted-foreground leading-tight truncate">{item.label}</p>
          </div>
        </motion.div>
      ))}
    </div>
  );
}
