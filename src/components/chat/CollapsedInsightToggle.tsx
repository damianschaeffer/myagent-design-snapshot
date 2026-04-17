import { motion, AnimatePresence } from 'framer-motion';
import { Lightbulb, ChevronLeft } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { UnifiedCard } from '@/components/ui/UnifiedCard';
import {
  CARDS_UNIFIED_ICONS,
  CARDS_UNIFIED_TYPOGRAPHY,
} from '@/config/cardsUnified';

interface CollapsedInsightToggleProps {
  insightCount: number;
  hasNewInsight: boolean;
  onClick: () => void;
  agentColor?: string;
}

export const CollapsedInsightToggle = ({
  insightCount,
  hasNewInsight,
  onClick,
  agentColor = '#22c55e',
}: CollapsedInsightToggleProps) => {
  return (
    <UnifiedCard 
      topBorderColor={agentColor} 
      hoverable={false} 
      className="h-full flex flex-col overflow-hidden p-0 cursor-pointer"
      onClick={onClick}
    >
      <div className="flex-1 flex flex-col items-center justify-center gap-3">
        {/* Icon with pulse effect when new insight */}
        <div className="relative">
          <div 
            className={CARDS_UNIFIED_ICONS.header.containerClass}
            style={{ backgroundColor: agentColor }}
          >
            <Lightbulb className={CARDS_UNIFIED_ICONS.header.iconClass} strokeWidth={CARDS_UNIFIED_ICONS.header.iconStrokeWidth} />
          </div>
          
          {/* New insight indicator */}
          <AnimatePresence>
            {hasNewInsight && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
                className="absolute -top-1 -right-1 w-3 h-3 rounded-full"
                style={{ backgroundColor: agentColor }}
              >
                <motion.div
                  className="absolute inset-0 rounded-full"
                  style={{ backgroundColor: agentColor }}
                  animate={{ scale: [1, 1.5, 1], opacity: [1, 0, 1] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Count badge */}
        {insightCount > 0 && (
          <Badge 
            variant="secondary" 
            className="h-6 min-w-6 px-2 flex items-center justify-center text-xs font-medium"
            style={{ 
              backgroundColor: `${agentColor}20`, 
              color: agentColor,
              border: `1px solid ${agentColor}30`
            }}
          >
            {insightCount}
          </Badge>
        )}

        {/* Expand indicator */}
        <ChevronLeft 
          className="w-4 h-4 text-muted-foreground rotate-180"
          style={{ opacity: 0.5 }}
        />
        
        {/* Vertical label */}
        <div 
          className={`${CARDS_UNIFIED_TYPOGRAPHY.label} font-medium uppercase tracking-widest text-muted-foreground`}
          style={{ writingMode: 'vertical-lr', textOrientation: 'mixed' }}
        >
          Insights
        </div>
      </div>
    </UnifiedCard>
  );
};

export default CollapsedInsightToggle;