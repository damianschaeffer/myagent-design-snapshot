import { motion } from 'framer-motion';
import { getCategoryColor } from '@/hooks/useSecondBrainData';

interface MindMapNodeProps {
  id: string;
  x: number;
  y: number;
  category: string;
  confidence: number;
  content: string;
  isRecent: boolean; // created within last 24h
  isHighlighted: boolean;
  isDimmed: boolean;
  onHover: (id: string | null) => void;
  onClick: (id: string) => void;
}

export function MindMapNode({
  id, x, y, category, confidence, content, isRecent,
  isHighlighted, isDimmed, onHover, onClick,
}: MindMapNodeProps) {
  const color = getCategoryColor(category);
  const radius = 4 + confidence * 6; // 4px–10px based on confidence

  return (
    <motion.g
      initial={{ scale: 0, opacity: 0 }}
      animate={{
        scale: 1,
        opacity: isDimmed ? 0.12 : 1,
        x: 0,
        y: 0,
      }}
      transition={{ type: 'spring', stiffness: 200, damping: 20, delay: Math.random() * 0.3 }}
      style={{ cursor: 'pointer' }}
      onMouseEnter={() => onHover(id)}
      onMouseLeave={() => onHover(null)}
      onClick={() => onClick(id)}
    >
      {/* Glow ring for recent nodes */}
      {isRecent && !isDimmed && (
        <motion.circle
          cx={x} cy={y} r={radius + 6}
          fill="none"
          stroke={color}
          strokeWidth={1}
          opacity={0.4}
          animate={{ r: [radius + 4, radius + 8, radius + 4], opacity: [0.2, 0.5, 0.2] }}
          transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
        />
      )}

      {/* Highlight ring */}
      {isHighlighted && (
        <motion.circle
          cx={x} cy={y} r={radius + 4}
          fill="none"
          stroke={color}
          strokeWidth={1.5}
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 0.7 }}
          transition={{ type: 'spring', stiffness: 300 }}
        />
      )}

      {/* Main node circle */}
      <circle
        cx={x} cy={y} r={radius}
        fill={color}
        opacity={isDimmed ? 0.15 : 0.9}
        filter={isHighlighted ? `drop-shadow(0 0 6px ${color})` : undefined}
      />

      {/* Inner bright core */}
      <circle
        cx={x} cy={y} r={radius * 0.4}
        fill="white"
        opacity={isDimmed ? 0.05 : 0.3}
      />

      {/* Tooltip on hover — rendered as SVG foreignObject */}
      {isHighlighted && (
        <foreignObject
          x={x + radius + 6}
          y={y - 20}
          width={180}
          height={60}
          style={{ pointerEvents: 'none', overflow: 'visible' }}
        >
          <div
            style={{
              background: 'hsl(0 0% 8% / 0.95)',
              border: `1px solid ${color}40`,
              borderRadius: 8,
              padding: '6px 10px',
              maxWidth: 180,
              backdropFilter: 'blur(8px)',
            }}
          >
            <p style={{ fontSize: 10, color: '#fff', margin: 0, lineHeight: 1.3, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
              {content}
            </p>
            <p style={{ fontSize: 9, color: color, margin: '2px 0 0', textTransform: 'capitalize' }}>
              {category}
            </p>
          </div>
        </foreignObject>
      )}
    </motion.g>
  );
}
