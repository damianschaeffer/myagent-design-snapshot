import { motion, AnimatePresence } from 'framer-motion';
import { Lightbulb, ChevronLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface InsightPanelToggleProps {
  isOpen: boolean;
  insightCount: number;
  hasNewInsight: boolean;
  onClick: () => void;
  agentColor?: string;
}

export const InsightPanelToggle = ({
  isOpen,
  insightCount,
  hasNewInsight,
  onClick,
  agentColor = '#22c55e',
}: InsightPanelToggleProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      className="fixed right-0 top-1/2 -translate-y-1/2 z-30"
    >
      <Button
        onClick={onClick}
        className="h-auto py-3 px-2 rounded-l-xl rounded-r-none shadow-lg border-r-0 flex flex-col items-center gap-1.5"
        style={{
          background: `linear-gradient(135deg, ${agentColor}20, ${agentColor}05)`,
          borderColor: `${agentColor}40`,
          color: agentColor,
        }}
        variant="outline"
      >
        <div className="relative">
          <Lightbulb className="w-5 h-5" />
          <AnimatePresence>
            {hasNewInsight && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
                className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: agentColor }}
              />
            )}
          </AnimatePresence>
        </div>
        
        {insightCount > 0 && (
          <Badge 
            variant="secondary" 
            className="h-5 w-5 p-0 flex items-center justify-center text-xs"
            style={{ backgroundColor: `${agentColor}30`, color: agentColor }}
          >
            {insightCount}
          </Badge>
        )}
        
        <ChevronLeft 
          className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </Button>
    </motion.div>
  );
};

export default InsightPanelToggle;
