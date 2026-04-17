import { motion } from 'framer-motion';
import { getCategoryColor } from '@/hooks/useSecondBrainData';

interface MindMapEdgeProps {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  weight: number; // 1–5+ shared tags
  sourceCategory: string;
  targetCategory: string;
  isDimmed: boolean;
  edgeId: string;
}

export function MindMapEdge({
  x1, y1, x2, y2, weight, sourceCategory, targetCategory, isDimmed, edgeId,
}: MindMapEdgeProps) {
  const sourceColor = getCategoryColor(sourceCategory);
  const targetColor = getCategoryColor(targetCategory);
  const gradientId = `edge-grad-${edgeId}`;
  const opacity = isDimmed ? 0.03 : Math.min(0.15 + weight * 0.1, 0.5);
  const strokeWidth = Math.min(0.5 + weight * 0.3, 2);

  return (
    <>
      <defs>
        <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={sourceColor} stopOpacity={opacity} />
          <stop offset="100%" stopColor={targetColor} stopOpacity={opacity} />
        </linearGradient>
      </defs>
      <motion.line
        x1={x1} y1={y1} x2={x2} y2={y2}
        stroke={`url(#${gradientId})`}
        strokeWidth={strokeWidth}
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.8, delay: Math.random() * 0.5, ease: 'easeOut' }}
      />
    </>
  );
}
