import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { FileText, Link2, MessageSquare, Mic, PenTool } from 'lucide-react';
import { KnowledgeScore } from '@/hooks/useKnowledgeScore';

interface KnowledgeStatsCardsProps {
  score: KnowledgeScore | null;
}

interface StatCardData {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: number;
  color: string;
  delay: number;
}

function AnimatedNumber({ value, duration = 1000 }: { value: number; duration?: number }) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    const startTime = Date.now();
    
    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(value * eased));
      
      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };
    
    requestAnimationFrame(animate);
  }, [value, duration]);

  return <>{displayValue}</>;
}

export function KnowledgeStatsCards({ score }: KnowledgeStatsCardsProps) {
  const stats: StatCardData[] = [
    {
      icon: FileText,
      label: 'Documents',
      value: score?.documents_count || 0,
      color: 'hsl(262, 83%, 58%)',
      delay: 0,
    },
    {
      icon: Link2,
      label: 'URLs Indexed',
      value: score?.urls_count || 0,
      color: 'hsl(200, 98%, 45%)',
      delay: 0.1,
    },
    {
      icon: MessageSquare,
      label: 'Conversations',
      value: score?.conversations_count || 0,
      color: 'hsl(160, 84%, 39%)',
      delay: 0.2,
    },
    {
      icon: PenTool,
      label: 'Manual Entries',
      value: score?.manual_entries_count || 0,
      color: 'hsl(38, 92%, 50%)',
      delay: 0.3,
    },
  ];

  // Only show voice notes if there are any
  if (score?.voice_notes_count && score.voice_notes_count > 0) {
    stats.push({
      icon: Mic,
      label: 'Voice Notes',
      value: score.voice_notes_count,
      color: 'hsl(340, 82%, 52%)',
      delay: 0.4,
    });
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {stats.map((stat, index) => (
        <motion.div
          key={stat.label}
          className="glass-card rounded-xl p-4 text-center group hover:scale-105 transition-transform"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: stat.delay + 0.3 }}
          whileHover={{ y: -2 }}
        >
          <div
            className="mx-auto mb-2 w-10 h-10 rounded-lg flex items-center justify-center transition-all group-hover:scale-110"
            style={{ backgroundColor: `${stat.color}20`, color: stat.color }}
          >
            <stat.icon className="w-5 h-5" />
          </div>
          <div className="text-2xl font-bold" style={{ color: stat.color }}>
            <AnimatedNumber value={stat.value} duration={1000 + index * 200} />
          </div>
          <div className="text-xs text-muted-foreground mt-1">{stat.label}</div>
        </motion.div>
      ))}
    </div>
  );
}
