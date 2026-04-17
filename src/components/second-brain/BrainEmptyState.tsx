import { motion } from 'framer-motion';

interface BrainEmptyStateProps {
  width?: number;
  height?: number;
}

// Ghost nodes that drift to show what the mind map WILL look like
const GHOST_NODES = [
  { x: 120, y: 80, r: 6, delay: 0 },
  { x: 200, y: 140, r: 8, delay: 0.3 },
  { x: 280, y: 90, r: 5, delay: 0.6 },
  { x: 160, y: 180, r: 7, delay: 0.9 },
  { x: 240, y: 200, r: 5, delay: 1.2 },
  { x: 300, y: 160, r: 6, delay: 0.4 },
];

const GHOST_EDGES = [
  [0, 1], [1, 2], [1, 3], [3, 4], [2, 5], [4, 5],
];

export function BrainEmptyState({ width = 400, height = 260 }: BrainEmptyStateProps) {
  return (
    <div className="relative flex flex-col items-center">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="xMidYMid meet"
        className="w-full"
        style={{ maxHeight: height }}
      >
        {/* Ghost edges */}
        {GHOST_EDGES.map(([from, to], i) => (
          <motion.line
            key={`ghost-edge-${i}`}
            x1={GHOST_NODES[from].x} y1={GHOST_NODES[from].y}
            x2={GHOST_NODES[to].x} y2={GHOST_NODES[to].y}
            stroke="#8B5CF6"
            strokeWidth={0.5}
            strokeDasharray="4 4"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0.05, 0.12, 0.05] }}
            transition={{ duration: 4, repeat: Infinity, delay: i * 0.3 }}
          />
        ))}

        {/* Ghost nodes */}
        {GHOST_NODES.map((node, i) => (
          <motion.circle
            key={`ghost-node-${i}`}
            cx={node.x} cy={node.y} r={node.r}
            fill="none"
            stroke="#8B5CF6"
            strokeWidth={1}
            initial={{ opacity: 0 }}
            animate={{
              opacity: [0.1, 0.25, 0.1],
              cx: [node.x - 3, node.x + 3, node.x - 3],
              cy: [node.y - 2, node.y + 2, node.y - 2],
            }}
            transition={{
              duration: 6 + i * 0.5,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: node.delay,
            }}
          />
        ))}

        {/* Center breathing core */}
        <motion.circle
          cx={width / 2}
          cy={height / 2}
          r={12}
          fill="#8B5CF6"
          opacity={0.06}
          animate={{ r: [10, 14, 10], opacity: [0.04, 0.08, 0.04] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        />
      </svg>

      {/* Overlay text */}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-8">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <p className="text-sm font-semibold text-foreground/80 mb-1">
            Your AI brain is ready to grow
          </p>
          <p className="text-xs text-muted-foreground max-w-[260px]">
            Every conversation teaches your agent something new. Watch the connections form as it learns about you.
          </p>
        </motion.div>
      </div>
    </div>
  );
}
