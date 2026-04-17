import { useMemo } from 'react';

export interface LayoutNode {
  id: string;
  category: string;
  x: number;
  y: number;
}

export interface LayoutEdge {
  source: string;
  target: string;
  weight: number;
}

interface ForceLayoutInput {
  nodes: { id: string; category: string }[];
  edges: LayoutEdge[];
  width: number;
  height: number;
}

// Category quadrant angles (radians) — spreads categories around the center
const CATEGORY_ANGLES: Record<string, number> = {
  fact: 0,
  preference: Math.PI / 3,
  interaction: (2 * Math.PI) / 3,
  milestone: Math.PI,
  task: (4 * Math.PI) / 3,
  general: (5 * Math.PI) / 3,
};

function getCategoryAngle(category: string): number {
  return CATEGORY_ANGLES[category] ?? Math.random() * Math.PI * 2;
}

export function useForceLayout({ nodes, edges, width, height }: ForceLayoutInput): LayoutNode[] {
  return useMemo(() => {
    if (nodes.length === 0) return [];

    const cx = width / 2;
    const cy = height / 2;
    const spreadRadius = Math.min(width, height) * 0.32;

    // Initialize positions: cluster near category quadrant with jitter
    const positions = nodes.map((node) => {
      const angle = getCategoryAngle(node.category);
      const jitter = () => (Math.random() - 0.5) * spreadRadius * 0.6;
      return {
        id: node.id,
        category: node.category,
        x: cx + Math.cos(angle) * spreadRadius * 0.5 + jitter(),
        y: cy + Math.sin(angle) * spreadRadius * 0.5 + jitter(),
        vx: 0,
        vy: 0,
      };
    });

    // Build adjacency lookup for edge attraction
    const edgeMap = new Map<string, Map<string, number>>();
    for (const e of edges) {
      if (!edgeMap.has(e.source)) edgeMap.set(e.source, new Map());
      if (!edgeMap.has(e.target)) edgeMap.set(e.target, new Map());
      edgeMap.get(e.source)!.set(e.target, e.weight);
      edgeMap.get(e.target)!.set(e.source, e.weight);
    }

    // Run simulation
    const iterations = 60;
    const repulsion = 800;
    const springStrength = 0.015;
    const categoryGravity = 0.008;
    const centerGravity = 0.002;
    const damping = 0.85;

    for (let iter = 0; iter < iterations; iter++) {
      const alpha = 1 - iter / iterations; // cooling

      for (let i = 0; i < positions.length; i++) {
        let fx = 0, fy = 0;
        const pi = positions[i];

        // Repulsion from all other nodes
        for (let j = 0; j < positions.length; j++) {
          if (i === j) continue;
          const pj = positions[j];
          const dx = pi.x - pj.x;
          const dy = pi.y - pj.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          const force = (repulsion * alpha) / (dist * dist);
          fx += (dx / dist) * force;
          fy += (dy / dist) * force;
        }

        // Spring attraction along edges
        const neighbors = edgeMap.get(pi.id);
        if (neighbors) {
          for (const [neighborId, weight] of neighbors) {
            const pj = positions.find(p => p.id === neighborId);
            if (!pj) continue;
            const dx = pj.x - pi.x;
            const dy = pj.y - pi.y;
            const dist = Math.sqrt(dx * dx + dy * dy) || 1;
            fx += dx * springStrength * weight * alpha;
            fy += dy * springStrength * weight * alpha;
          }
        }

        // Category gravity — pull toward category quadrant
        const catAngle = getCategoryAngle(pi.category);
        const catX = cx + Math.cos(catAngle) * spreadRadius * 0.4;
        const catY = cy + Math.sin(catAngle) * spreadRadius * 0.4;
        fx += (catX - pi.x) * categoryGravity;
        fy += (catY - pi.y) * categoryGravity;

        // Center gravity — keep everything roughly centered
        fx += (cx - pi.x) * centerGravity;
        fy += (cy - pi.y) * centerGravity;

        pi.vx = (pi.vx + fx) * damping;
        pi.vy = (pi.vy + fy) * damping;
      }

      // Apply velocities
      for (const p of positions) {
        p.x += p.vx;
        p.y += p.vy;
        // Clamp to bounds with padding
        p.x = Math.max(20, Math.min(width - 20, p.x));
        p.y = Math.max(20, Math.min(height - 20, p.y));
      }
    }

    return positions.map(({ id, category, x, y }) => ({ id, category, x, y }));
  }, [nodes, edges, width, height]);
}
