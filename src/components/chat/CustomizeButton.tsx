import { motion } from 'framer-motion';

interface CustomizeButtonProps {
  onClick: () => void;
  isExpanded?: boolean;
  agentColor?: string;
}

const CustomizeButton = ({
  onClick,
  isExpanded = false,
  agentColor = '#3B82F6'
}: CustomizeButtonProps) => {
  if (isExpanded) return null;
  
  // PERF FIX: Removed ALL infinite animations (background-position, framer-motion animate)
  // These were causing continuous style mutations that starved the audio thread during initial buffering
  // The rainbow gradient is now static - still looks good, but doesn't consume CPU
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      className="w-full cursor-pointer"
      onClick={onClick}
    >
      {/* Minimized Panel Container - Static rainbow border (no animation) */}
      <motion.div
        whileHover={{ scale: 1.005, y: -2 }}
        whileTap={{ scale: 0.995 }}
        className="w-full overflow-hidden relative"
        style={{
          borderRadius: '14px',
          padding: '2px 0',
          background: 'linear-gradient(90deg, #FF6B6B, #FFE66D, #4ECB71, #4CC9F0, #7B68EE, #FF6B6B, #FFE66D, #4ECB71)',
          backgroundSize: '200% 100%',
          boxShadow: `
            0 0 30px rgba(255,107,107,0.3),
            0 0 60px rgba(78,203,113,0.2)
          `
        }}
        // REMOVED: animate={{ backgroundPosition: [...] }} - was causing continuous repaints
      >
        <div className="w-full h-full overflow-hidden rounded-[12px] bg-card">
          {/* Header Section */}
          <div
            className="px-5 flex items-center justify-center gap-[6px] my-px py-px mb-0 pt-px pb-px border-b border-border"
            style={{
              background: `linear-gradient(180deg, ${agentColor}1A 0%, transparent 100%)`
            }}
          >
            {/* Text Content - Static gradient (no animation) */}
            <h3
              style={{
                background: 'linear-gradient(90deg, #FF6B6B, #FFE66D, #4ECB71, #4CC9F0, #7B68EE, #FF6B6B, #FFE66D, #4ECB71)',
                backgroundSize: '200% 100%',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text'
              }}
              // REMOVED: animate={{ backgroundPosition: [...] }} - was causing continuous repaints
              className="font-bold tracking-tight text-2xl"
            >
              Customize Your Agent
            </h3>
          </div>

          <div className="flex items-center justify-center px-4 py-0 rounded-b-lg bg-muted/50 border-t border-border" />
        </div>
      </motion.div>
    </motion.div>
  );
};

export default CustomizeButton;
