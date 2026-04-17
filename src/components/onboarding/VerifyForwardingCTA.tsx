import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PhoneForwarded, CheckCircle2, AlertTriangle, Phone, PartyPopper, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface VerifyForwardingCTAProps {
  agentName: string;
  agentColor: string;
  onComplete?: () => void;
  onSkip?: () => void;
}

export function VerifyForwardingCTA({ agentName, agentColor, onComplete, onSkip }: VerifyForwardingCTAProps) {
  const [status, setStatus] = useState<'instructions' | 'waiting' | 'success'>('instructions');

  const r = parseInt(agentColor.slice(1, 3), 16) || 0;
  const g = parseInt(agentColor.slice(3, 5), 16) || 0;
  const b = parseInt(agentColor.slice(5, 7), 16) || 0;

  const handleReadyToVerify = () => {
    setStatus('waiting');
    // In production: listen for an inbound Twilio call event
    // For now, simulate success after a reasonable wait or let user confirm
  };

  const handleConfirmWorking = () => {
    setStatus('success');
    setTimeout(() => onComplete?.(), 2000);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-col items-center gap-6 py-8"
    >
      <AnimatePresence mode="wait">
        {status === 'instructions' && (
          <motion.div
            key="instructions"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -20 }}
            className="flex flex-col items-center gap-5 max-w-md mx-auto"
          >
            {/* Header */}
            <div className="text-center space-y-2">
              <div className="flex items-center justify-center gap-2">
                <PhoneForwarded className="w-5 h-5 text-primary" />
                <span className="text-sm font-semibold uppercase tracking-wider text-primary">
                  Step 6 · Verify Your Phone Line
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-foreground">
                Let's make sure it really works
              </h2>
              <p className="text-muted-foreground text-sm">
                You set up call forwarding in Step 2. Now let's verify that calls to your number actually reach {agentName}.
              </p>
            </div>

            {/* Instructions card */}
            <div
              className="w-full rounded-xl border-2 p-5 space-y-4"
              style={{ borderColor: `rgba(${r}, ${g}, ${b}, 0.3)`, backgroundColor: `rgba(${r}, ${g}, ${b}, 0.04)` }}
            >
              <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                <Phone className="w-4 h-4" style={{ color: agentColor }} />
                Quick Verification
              </h3>
              <ol className="space-y-3 text-sm text-foreground">
                <li className="flex gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white" style={{ backgroundColor: agentColor }}>1</span>
                  <span>Make sure you've activated call forwarding on your phone using the carrier instructions from Step 2.</span>
                </li>
                <li className="flex gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white" style={{ backgroundColor: agentColor }}>2</span>
                  <span><strong>From a different phone</strong>, call your own phone number.</span>
                </li>
                <li className="flex gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white" style={{ backgroundColor: agentColor }}>3</span>
                  <span>You should hear <strong>{agentName}</strong> answer with the greeting you set up!</span>
                </li>
              </ol>
            </div>

            {/* Action buttons */}
            <div className="flex flex-col items-center gap-3 w-full">
              <motion.button
                onClick={handleReadyToVerify}
                whileHover={{ scale: 1.02, y: -1 }}
                whileTap={{ scale: 0.98, y: 2 }}
                className="w-full max-w-xs rounded-xl px-6 py-3.5 text-white font-bold text-base flex items-center justify-center gap-2"
                style={{
                  background: `linear-gradient(135deg, ${agentColor}, ${agentColor}dd)`,
                  boxShadow: `0 4px 16px rgba(${r}, ${g}, ${b}, 0.3)`,
                  borderBottom: `3px solid rgba(0,0,0,0.12)`,
                }}
              >
                <PhoneForwarded className="w-5 h-5" />
                I've Set Up Forwarding — Let Me Verify
              </motion.button>

              <button
                onClick={onSkip}
                className="text-xs text-muted-foreground hover:text-foreground transition-colors underline underline-offset-2"
              >
                Skip for now — I'll verify later
              </button>
            </div>

            {/* Warning */}
            <div className="flex items-start gap-2 text-xs text-muted-foreground bg-muted/50 rounded-lg p-3 w-full">
              <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-500" />
              <span>
                If you haven't set up call forwarding yet, go back to your Phone Settings and follow the carrier instructions first. Without forwarding, calls to your number won't reach your agent.
              </span>
            </div>
          </motion.div>
        )}

        {status === 'waiting' && (
          <motion.div
            key="waiting"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="flex flex-col items-center gap-5 max-w-sm mx-auto"
          >
            <div className="text-center space-y-2">
              <motion.div
                animate={{ scale: [1, 1.15, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <Phone className="w-10 h-10 mx-auto" style={{ color: agentColor }} />
              </motion.div>
              <h2 className="text-xl font-bold text-foreground">
                Call your number now
              </h2>
              <p className="text-muted-foreground text-sm">
                From a different phone, call your number and listen for {agentName} to answer. Once you hear the greeting, tap below.
              </p>
            </div>

            <div className="flex flex-col gap-3 w-full items-center">
              <Button
                onClick={handleConfirmWorking}
                className="gap-2 text-white font-semibold px-6"
                style={{ backgroundColor: agentColor }}
              >
                <CheckCircle2 className="w-5 h-5" />
                Yes! {agentName} Answered!
              </Button>

              <button
                onClick={() => setStatus('instructions')}
                className="text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                ← Go back to instructions
              </button>
            </div>
          </motion.div>
        )}

        {status === 'success' && (
          <motion.div
            key="success"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center gap-4 text-center"
          >
            <motion.div
              animate={{ rotate: [0, -10, 10, -5, 5, 0] }}
              transition={{ duration: 0.6 }}
            >
              <PartyPopper className="w-14 h-14" style={{ color: agentColor }} />
            </motion.div>
            <h2 className="text-2xl font-bold text-foreground">
              You're all set!
            </h2>
            <p className="text-muted-foreground text-sm max-w-sm">
              {agentName} is live and answering your calls. Welcome to the future of your business.
            </p>
            <div className="flex items-center gap-1 text-sm font-medium" style={{ color: agentColor }}>
              <span>Opening your dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
