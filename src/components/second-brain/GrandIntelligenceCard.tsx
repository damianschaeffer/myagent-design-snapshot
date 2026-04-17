import { useState } from 'react';
import { Brain, ChevronUp, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { UnifiedCard } from '@/components/ui/UnifiedCard';
import { Badge } from '@/components/ui/badge';
import { useSecondBrainData, BrainNode } from '@/hooks/useSecondBrainData';
import { useKnowledgeScore, getLevelInfo } from '@/hooks/useKnowledgeScore';
import { useKnowledgeInsights } from '@/hooks/useKnowledgeInsights';
import { NeuralMindMap } from './NeuralMindMap';
import { BrainEmptyState } from './BrainEmptyState';
import { BrainStatsBar } from './BrainStatsBar';
import { CategoryLegend } from './CategoryLegend';
import { RecentActivityFeed } from './RecentActivityFeed';
import {
  CARDS_UNIFIED_ICONS,
  CARDS_UNIFIED_TYPOGRAPHY,
  CARDS_UNIFIED_BACKGROUNDS,
  CARDS_UNIFIED_SHADOWS,
  CARDS_UNIFIED_LAYOUT,
} from '@/config/cardsUnified';

interface GrandIntelligenceCardProps {
  agentColor?: string;
  agentId?: string;
  onClose?: () => void;
}

export function GrandIntelligenceCard({
  agentColor = '#8B5CF6',
  agentId,
  onClose,
}: GrandIntelligenceCardProps) {
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [selectedNode, setSelectedNode] = useState<BrainNode | null>(null);

  const { nodes, edges, stats, categoryCounts, pendingReviewCount, isLoading, isEmpty } = useSecondBrainData(agentId);
  const { levelInfo } = useKnowledgeScore(agentId);
  const { insights } = useKnowledgeInsights(agentId, 5);

  return (
    <UnifiedCard
      animated
      animationDelay={0.1}
      hoverable={false}
      topBorderColor={agentColor}
      className="flex flex-col overflow-hidden p-0"
    >
      {/* Header */}
      <div className={`${CARDS_UNIFIED_LAYOUT.headerHeight} px-3 ${CARDS_UNIFIED_BACKGROUNDS.headerFooter} ${CARDS_UNIFIED_SHADOWS.header} flex items-center justify-between`}>
        <div className="flex items-center gap-2">
          <div className={CARDS_UNIFIED_ICONS.header.containerClass} style={{ backgroundColor: agentColor }}>
            <Brain className={CARDS_UNIFIED_ICONS.header.iconClass} strokeWidth={CARDS_UNIFIED_ICONS.header.iconStrokeWidth} />
          </div>
          <div>
            <h3 className={`${CARDS_UNIFIED_TYPOGRAPHY.title} text-foreground whitespace-nowrap`}>
              Intelligence
            </h3>
            <p className={`${CARDS_UNIFIED_TYPOGRAPHY.subtitle} text-muted-foreground whitespace-nowrap`}>
              {isEmpty ? 'Your AI brain is growing' : `${stats.totalMemories} memories \u00B7 ${stats.totalConnections} connections`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {pendingReviewCount > 0 && (
            <Badge
              variant="outline"
              className="text-[9px] px-1.5 py-0 border-amber-500/40 text-amber-500 flex items-center gap-1"
            >
              <AlertCircle className="w-2.5 h-2.5" />
              {pendingReviewCount} to review
            </Badge>
          )}
          {onClose && (
            <button onClick={onClose} className="p-1 hover:bg-muted/50 rounded-md transition-colors" aria-label="Minimize">
              <ChevronUp className="w-4 h-4 text-muted-foreground" />
            </button>
          )}
        </div>
      </div>

      {/* Stats bar */}
      {!isEmpty && (
        <div className="px-3 pt-2.5 pb-1">
          <BrainStatsBar stats={stats} levelInfo={levelInfo} />
        </div>
      )}

      {/* Main visualization */}
      <div className="px-3 py-2">
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <motion.div
              className="w-8 h-8 rounded-full border-2 border-t-transparent"
              style={{ borderColor: `${agentColor}40`, borderTopColor: 'transparent' }}
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
            />
          </div>
        ) : isEmpty ? (
          <BrainEmptyState />
        ) : (
          <NeuralMindMap
            nodes={nodes}
            edges={edges}
            width={400}
            height={280}
            highlightCategory={activeCategory}
            onNodeSelect={setSelectedNode}
          />
        )}
      </div>

      {/* Category legend */}
      {!isEmpty && (
        <div className="px-3 pb-2">
          <CategoryLegend
            categoryCounts={categoryCounts}
            activeCategory={activeCategory}
            onCategoryClick={setActiveCategory}
          />
        </div>
      )}

      {/* Selected node detail */}
      {selectedNode && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="mx-3 mb-2 px-3 py-2 rounded-lg border border-border/20 bg-muted/20"
        >
          <p className="text-xs text-foreground leading-relaxed">{selectedNode.content}</p>
          <div className="flex items-center gap-2 mt-1.5">
            <Badge variant="outline" className="text-[9px] px-1 py-0 capitalize">{selectedNode.category}</Badge>
            {selectedNode.tags.map(t => (
              <Badge key={t} variant="secondary" className="text-[8px] px-1 py-0">{t}</Badge>
            ))}
            <span className="text-[9px] text-muted-foreground ml-auto">
              {Math.round(selectedNode.confidence * 100)}% confidence
            </span>
          </div>
        </motion.div>
      )}

      {/* Divider */}
      {!isEmpty && <div className="mx-3 border-t border-border/10" />}

      {/* Recent activity feed */}
      {!isEmpty && (
        <div className="px-3 pt-2 pb-1">
          <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground mb-1.5">
            Recent Learnings
          </p>
          <RecentActivityFeed insights={insights} />
        </div>
      )}

      {/* Footer */}
      <div className={`mt-auto px-3 py-2 ${CARDS_UNIFIED_BACKGROUNDS.headerFooter} ${CARDS_UNIFIED_SHADOWS.footer} flex items-center justify-between`}>
        <div className="flex items-center gap-1.5">
          <motion.div
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: isEmpty ? agentColor : '#16A34A' }}
            animate={isEmpty ? { opacity: [0.4, 0.8, 0.4] } : {}}
            transition={{ duration: 2, repeat: Infinity }}
          />
          <span className={`${CARDS_UNIFIED_TYPOGRAPHY.footerStatus} text-foreground`}>
            {isEmpty ? 'Waiting to learn' : `${stats.totalMemories} things learned`}
          </span>
        </div>
        {!isEmpty && (
          <span className="text-[9px] text-muted-foreground">
            {levelInfo.name}
          </span>
        )}
      </div>
    </UnifiedCard>
  );
}
