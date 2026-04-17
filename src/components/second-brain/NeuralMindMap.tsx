import { useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BrainNode, BrainEdge } from '@/hooks/useSecondBrainData';
import { useForceLayout } from './useForceLayout';
import { MindMapNode } from './MindMapNode';
import { MindMapEdge } from './MindMapEdge';

interface NeuralMindMapProps {
  nodes: BrainNode[];
  edges: BrainEdge[];
  width?: number;
  height?: number;
  highlightCategory?: string | null;
  onNodeSelect?: (node: BrainNode | null) => void;
}

export function NeuralMindMap({
  nodes,
  edges,
  width = 400,
  height = 280,
  highlightCategory = null,
  onNodeSelect,
}: NeuralMindMapProps) {
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  // Compute layout positions
  const layoutInput = useMemo(() => ({
    nodes: nodes.map(n => ({ id: n.id, category: n.category })),
    edges: edges.map(e => ({ source: e.source, target: e.target, weight: e.weight })),
    width,
    height,
  }), [nodes, edges, width, height]);

  const positions = useForceLayout(layoutInput);

  // Position lookup
  const posMap = useMemo(() => {
    const map = new Map<string, { x: number; y: number }>();
    for (const p of positions) map.set(p.id, { x: p.x, y: p.y });
    return map;
  }, [positions]);

  // Node lookup
  const nodeMap = useMemo(() => {
    const map = new Map<string, BrainNode>();
    for (const n of nodes) map.set(n.id, n);
    return map;
  }, [nodes]);

  // Connected node IDs for highlight
  const connectedToSelected = useMemo(() => {
    if (!selectedNodeId) return new Set<string>();
    const connected = new Set<string>();
    connected.add(selectedNodeId);
    for (const e of edges) {
      if (e.source === selectedNodeId) connected.add(e.target);
      if (e.target === selectedNodeId) connected.add(e.source);
    }
    return connected;
  }, [selectedNodeId, edges]);

  const isRecent = useCallback((createdAt: string) => {
    return Date.now() - new Date(createdAt).getTime() < 24 * 60 * 60 * 1000;
  }, []);

  const isDimmed = useCallback((nodeId: string, category: string) => {
    if (selectedNodeId && !connectedToSelected.has(nodeId)) return true;
    if (highlightCategory && category !== highlightCategory) return true;
    return false;
  }, [selectedNodeId, connectedToSelected, highlightCategory]);

  const isEdgeDimmed = useCallback((sourceId: string, targetId: string) => {
    if (selectedNodeId) {
      return !connectedToSelected.has(sourceId) || !connectedToSelected.has(targetId);
    }
    if (highlightCategory) {
      const sourceNode = nodeMap.get(sourceId);
      const targetNode = nodeMap.get(targetId);
      return sourceNode?.category !== highlightCategory && targetNode?.category !== highlightCategory;
    }
    return false;
  }, [selectedNodeId, connectedToSelected, highlightCategory, nodeMap]);

  const handleNodeClick = useCallback((nodeId: string) => {
    if (selectedNodeId === nodeId) {
      setSelectedNodeId(null);
      onNodeSelect?.(null);
    } else {
      setSelectedNodeId(nodeId);
      onNodeSelect?.(nodeMap.get(nodeId) ?? null);
    }
  }, [selectedNodeId, nodeMap, onNodeSelect]);

  const handleSvgClick = useCallback((e: React.MouseEvent<SVGSVGElement>) => {
    if (e.target === e.currentTarget) {
      setSelectedNodeId(null);
      onNodeSelect?.(null);
    }
  }, [onNodeSelect]);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="xMidYMid meet"
      className="w-full"
      style={{ maxHeight: height }}
      onClick={handleSvgClick}
    >
      {/* Subtle center glow */}
      <defs>
        <radialGradient id="brain-center-glow">
          <stop offset="0%" stopColor="#8B5CF6" stopOpacity={0.08} />
          <stop offset="60%" stopColor="#8B5CF6" stopOpacity={0.02} />
          <stop offset="100%" stopColor="#8B5CF6" stopOpacity={0} />
        </radialGradient>
      </defs>
      <circle cx={width / 2} cy={height / 2} r={Math.min(width, height) * 0.4} fill="url(#brain-center-glow)" />

      {/* Edge layer */}
      <g>
        {edges.map((edge, i) => {
          const sp = posMap.get(edge.source);
          const tp = posMap.get(edge.target);
          if (!sp || !tp) return null;
          const sNode = nodeMap.get(edge.source);
          const tNode = nodeMap.get(edge.target);
          return (
            <MindMapEdge
              key={`edge-${i}`}
              edgeId={`${i}`}
              x1={sp.x} y1={sp.y}
              x2={tp.x} y2={tp.y}
              weight={edge.weight}
              sourceCategory={sNode?.category ?? 'general'}
              targetCategory={tNode?.category ?? 'general'}
              isDimmed={isEdgeDimmed(edge.source, edge.target)}
            />
          );
        })}
      </g>

      {/* Node layer */}
      <AnimatePresence>
        {nodes.map((node) => {
          const pos = posMap.get(node.id);
          if (!pos) return null;
          return (
            <MindMapNode
              key={node.id}
              id={node.id}
              x={pos.x}
              y={pos.y}
              category={node.category}
              confidence={node.confidence}
              content={node.content}
              isRecent={isRecent(node.created_at)}
              isHighlighted={hoveredNodeId === node.id || selectedNodeId === node.id}
              isDimmed={isDimmed(node.id, node.category)}
              onHover={setHoveredNodeId}
              onClick={handleNodeClick}
            />
          );
        })}
      </AnimatePresence>

      {/* Breathing center dot */}
      <motion.circle
        cx={width / 2}
        cy={height / 2}
        r={3}
        fill="#8B5CF6"
        opacity={0.4}
        animate={{ r: [2.5, 3.5, 2.5], opacity: [0.3, 0.5, 0.3] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
      />
    </svg>
  );
}
