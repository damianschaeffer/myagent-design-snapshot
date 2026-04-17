import { motion, AnimatePresence } from 'framer-motion';
import { Volume2, Ear, Sparkles, WifiOff } from 'lucide-react';
import { CARDS_UNIFIED_LAYOUT } from '@/config/cardsUnified';

export type CallStatus = 'listening' | 'user_speaking' | 'thinking' | 'agent_speaking' | 'idle' | 'reconnecting' | 'connection_timeout';

interface CallStatusIndicatorProps {
  status: CallStatus;
  agentColor: string;
  agentName?: string;
  size?: 'sm' | 'md' | 'lg';
  onDisconnect?: () => void;
}

export const CallStatusIndicator = ({
  status,
  agentColor,
  agentName = 'Agent',
}: CallStatusIndicatorProps) => {
  const config = CARDS_UNIFIED_LAYOUT.callStatusIndicator;

  const getStatusConfig = () => {
    switch (status) {
      case 'agent_speaking':
        return {
          label: `${agentName} is speaking...`,
          shortLabel: 'Speaking',
          icon: <Volume2 className={config.iconClass} />,
        };
      case 'listening':
      case 'user_speaking':
        return {
          label: status === 'user_speaking' ? 'Listening to you...' : 'Your turn',
          shortLabel: 'Listening',
          icon: <Ear className={config.iconClass} />,
        };
      case 'thinking':
      case 'reconnecting':
        return {
          label: status === 'reconnecting' ? 'Reconnecting...' : 'Thinking...',
          shortLabel: status === 'reconnecting' ? 'Reconnecting' : 'Thinking',
          icon: <Sparkles className={config.iconClass} />,
        };
      case 'connection_timeout':
        return {
          label: 'Connection slow - tap to retry',
          shortLabel: 'Slow connection',
          icon: <WifiOff className={config.iconClass} />,
        };
      default:
        return {
          label: 'Ready',
          shortLabel: 'Ready',
          icon: <Sparkles className={config.iconClass} />,
        };
    }
  };

  const statusConfig = getStatusConfig();

  return (
    <div className="flex flex-col items-center gap-0">
      <motion.div
        className={`${config.containerClass} flex items-center justify-center`}
        style={{ backgroundColor: agentColor }}
        title={statusConfig.label}
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.8, opacity: 0 }}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={status}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            {statusConfig.icon}
          </motion.div>
        </AnimatePresence>
      </motion.div>

      <motion.span
        className="text-[10px] font-medium text-muted-foreground whitespace-nowrap"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
      >
        {statusConfig.shortLabel}
      </motion.span>
    </div>
  );
};

export default CallStatusIndicator;
