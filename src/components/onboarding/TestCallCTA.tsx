import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Phone, Sparkles, CheckCircle2, ArrowRight, Headphones } from 'lucide-react';

interface TestCallCTAProps {
  agentName: string;
  agentColor: string;
  onCallClick?: () => void;
  onCallComplete?: () => void;
}

export function TestCallCTA({ agentName, agentColor, onCallClick, onCallComplete }: TestCallCTAProps) {
  const [callState, setCallState] = useState<'ready' | 'calling' | 'done'>('ready');

  // Parse hex to RGB for glow effects
  const r = parseInt(agentColor.slice(1, 3), 16) || 0;
  const g = parseInt(agentColor.slice(3, 5), 16) || 0;
  const b = parseInt(agentColor.slice(5, 7), 16) || 0;

  const handleCallClick = () => {
    setCallState('calling');
    onCallClick?.();
    // Simulate call completion after user returns (they can also click "I'm done")
  };

  const handleCallDone = () => {
    setCallState('done');
    // Brief celebration then advance
    setTimeout(() => onCallComplete?.(), 1500);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-col items-center gap-6 py-10"
    >
      <AnimatePresence mode="wait">
        {callState === 'ready' && (
          <motion.div
            key="ready"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -20 }}
            className="flex flex-col items-center gap-6"
          >
            {/* Headline */}
            <div className="text-center space-y-2">
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.2 }}
                className="flex items-center justify-center gap-2"
              >
                <Sparkles className="w-5 h-5 text-primary" />
                <span className="text-sm font-semibold uppercase tracking-wider text-primary">
                  Step 5 · Hear Your Agent
                </span>
                <Sparkles className="w-5 h-5 text-primary" />
              </motion.div>
              <h2 className="text-2xl sm:text-3xl font-bold text-foreground">
                Time to hear {agentName} in action
              </h2>
              <p className="text-muted-foreground text-sm max-w-md mx-auto">
                Talk to your agent right here in your browser — hear the voice, personality, and greeting you just set up. No phone forwarding needed yet.
              </p>
            </div>

            {/* Big 3D-press CTA button */}
            <motion.button
              onClick={handleCallClick}
              whileHover={{ scale: 1.03, y: -2 }}
              whileTap={{ scale: 0.97, y: 4, boxShadow: `0 2px 8px rgba(${r}, ${g}, ${b}, 0.3)` }}
              transition={{ type: 'spring', stiffness: 400, damping: 20 }}
              className="relative group cursor-pointer rounded-2xl px-10 py-5 text-white font-bold text-xl sm:text-2xl flex items-center gap-4 select-none"
              style={{
                background: `linear-gradient(135deg, ${agentColor}, ${agentColor}dd)`,
                boxShadow: `0 8px 24px rgba(${r}, ${g}, ${b}, 0.4), 0 4px 8px rgba(${r}, ${g}, ${b}, 0.2), inset 0 1px 0 rgba(255,255,255,0.2)`,
                borderBottom: `4px solid rgba(0,0,0,0.15)`,
              }}
            >
              {/* Animated ring behind phone icon */}
              <span className="relative flex items-center justify-center">
                <motion.span
                  animate={{
                    scale: [1, 1.4, 1],
                    opacity: [0.6, 0, 0.6],
                  }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                  className="absolute inset-0 rounded-full"
                  style={{
                    width: 48,
                    height: 48,
                    marginLeft: -8,
                    marginTop: -8,
                    background: `rgba(255,255,255,0.2)`,
                  }}
                />
                <Headphones className="w-8 h-8 relative z-10" />
              </span>
              <span>Call Your Agent Now</span>
            </motion.button>

            {/* Subtle reassurance */}
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
              className="text-xs text-muted-foreground"
            >
              Browser-based · No phone needed · Takes ~30 seconds
            </motion.p>
          </motion.div>
        )}

        {callState === 'calling' && (
          <motion.div
            key="calling"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="flex flex-col items-center gap-5"
          >
            <div className="text-center space-y-2">
              <div className="flex items-center justify-center gap-2">
                <motion.div
                  animate={{ scale: [1, 1.2, 1] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: agentColor }}
                />
                <span className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                  Call in progress
                </span>
              </div>
              <h2 className="text-xl font-bold text-foreground">
                You're talking to {agentName}!
              </h2>
              <p className="text-muted-foreground text-sm max-w-sm mx-auto">
                When you're finished, tap below to continue setup.
              </p>
            </div>

            <motion.button
              onClick={handleCallDone}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="rounded-xl px-8 py-3 font-semibold text-base border-2 flex items-center gap-2"
              style={{ borderColor: agentColor, color: agentColor }}
            >
              <CheckCircle2 className="w-5 h-5" />
              I'm Done — Continue Setup
            </motion.button>
          </motion.div>
        )}

        {callState === 'done' && (
          <motion.div
            key="done"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center gap-3"
          >
            <motion.div
              animate={{ scale: [1, 1.15, 1] }}
              transition={{ duration: 0.5 }}
            >
              <CheckCircle2 className="w-12 h-12" style={{ color: agentColor }} />
            </motion.div>
            <h3 className="text-lg font-bold text-foreground">Test call complete!</h3>
            <p className="text-sm text-muted-foreground flex items-center gap-1">
              Now let's connect your phone line <ArrowRight className="w-4 h-4" />
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
