import { motion } from 'framer-motion';
import { useTheme } from 'next-themes';
import smartCallIconBlack from '@/assets/smart-call-icon-black.png';
import smartCallIconWhite from '@/assets/smart-call-icon-white.png';

interface FloatingAgentBubbleProps {
  agent: {
    name: string;
    avatar_url?: string;
    primary_color?: string;
    glow_color?: string;
  };
  isConnected: boolean;
  onClick: () => void;
}

const FloatingAgentBubble = ({ agent, isConnected, onClick }: FloatingAgentBubbleProps) => {
  const { theme } = useTheme();
  const agentColor = agent.primary_color || '#22c55e';
  const glowColor = agent.glow_color || agentColor;
  const iconSrc = theme === 'dark' ? smartCallIconBlack : smartCallIconWhite;
  
  return (
    <motion.button
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0, opacity: 0 }}
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className="fixed bottom-6 right-6 z-50 w-16 h-16 rounded-full shadow-2xl overflow-hidden transition-shadow duration-300"
      style={{
        border: `3px solid ${agentColor}`,
        boxShadow: isConnected 
          ? `0 0 20px ${glowColor}60, 0 4px 20px rgba(0,0,0,0.3)` 
          : `0 0 10px ${agentColor}40, 0 4px 20px rgba(0,0,0,0.3)`,
      }}
      title={`Chat with ${agent.name}`}
    >
      {agent.avatar_url ? (
        <img
          src={agent.avatar_url}
          alt={agent.name}
          className="w-full h-full object-cover"
        />
      ) : (
        <div 
          className="w-full h-full flex items-center justify-center text-white text-xl font-bold"
          style={{ backgroundColor: agentColor }}
        >
          {agent.name[0]}
        </div>
      )}
      
      {/* Connection indicator - uses smart call icon */}
      {isConnected && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="absolute -top-2 -right-2 w-8 h-8 rounded-full flex items-center justify-center border-2 border-white"
          style={{ backgroundColor: agentColor }}
        >
          <img src={iconSrc} alt="On Call" className="w-5 h-5 object-contain" />
        </motion.div>
      )}
      
      {/* Pulse animation when connected - CSS animation instead of Framer Motion infinite */}
      {isConnected && (
        <div
          className="absolute inset-0 rounded-full border-2 animate-pulse-ring"
          style={{ borderColor: glowColor }}
        />
      )}
    </motion.button>
  );
};

export default FloatingAgentBubble;