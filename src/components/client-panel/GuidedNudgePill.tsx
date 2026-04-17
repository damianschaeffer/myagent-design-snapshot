import { motion, AnimatePresence } from 'framer-motion';
import type { GuidedStep } from '@/hooks/useGuidedMode';

interface GuidedNudgePillProps {
  nudge: GuidedStep | null;
  progress: number;
  onSkip?: () => void;
  onNudgeClick?: (target: string) => void;
  className?: string;
}

/**
 * Pulsing nudge pill that appears below the identity card
 * to guide the user to their next action.
 */
export function GuidedNudgePill({ nudge, progress, onSkip, onNudgeClick, className = '' }: GuidedNudgePillProps) {
  return (
    <AnimatePresence mode="wait">
      {nudge && (
        <motion.div
          key={nudge.id}
          initial={{ opacity: 0, y: -8, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, scale: 0.95 }}
          transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1] }}
          className={`flex items-center gap-2 ${className}`}
        >
          {/* Nudge text with pulse */}
          <motion.div
            className="flex-1 rounded-full bg-primary/10 border border-primary/25 px-3 py-1.5 text-xs font-medium text-foreground cursor-pointer select-none active:scale-[0.98] transition-transform"
            onClick={() => onNudgeClick?.(nudge.target)}
            animate={{
              boxShadow: [
                '0 0 0 0 hsl(var(--primary) / 0.3)',
                '0 0 0 6px hsl(var(--primary) / 0)',
                '0 0 0 0 hsl(var(--primary) / 0)',
              ],
            }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeOut' }}
          >
            {nudge.nudgeText}
          </motion.div>

          {/* Skip button */}
          {onSkip && (
            <button
              onClick={onSkip}
              className="flex-shrink-0 text-[10px] text-muted-foreground hover:text-foreground transition-colors px-2 py-1"
            >
              Skip
            </button>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface GuidedProgressBarProps {
  progress: number;
  phase: string;
}

/**
 * Thin progress bar that sits at the very top of the dashboard
 */
export function GuidedProgressBar({ progress, phase }: GuidedProgressBarProps) {
  if (phase === 'unlocked') return null;

  return (
    <div className="w-full h-1 bg-muted/50 overflow-hidden rounded-full">
      <motion.div
        className="h-full bg-primary rounded-full"
        initial={{ width: '0%' }}
        animate={{ width: `${progress}%` }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      />
    </div>
  );
}
