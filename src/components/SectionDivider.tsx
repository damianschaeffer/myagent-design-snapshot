import { motion } from "framer-motion";

interface SectionDividerProps {
  /** Direction of gradient: 'down' fades to next section, 'up' fades from previous */
  direction?: 'down' | 'up';
  /** Size of the divider */
  size?: 'sm' | 'md' | 'lg';
  /** Whether to show decorative dots */
  showDots?: boolean;
}

/**
 * A subtle visual divider between homepage sections.
 * Provides gradient transitions and optional decorative elements.
 */
export const SectionDivider = ({ 
  direction = 'down', 
  size = 'md',
  showDots = false 
}: SectionDividerProps) => {
  const heights = {
    sm: 'h-8',
    md: 'h-12',
    lg: 'h-16'
  };

  const gradientClasses = direction === 'down'
    ? 'from-transparent via-border/30 to-muted/20 dark:via-primary/5 dark:to-primary/8'
    : 'from-muted/20 via-border/30 to-transparent dark:from-primary/8 dark:via-primary/5 dark:to-transparent';

  return (
    <div className={`relative ${heights[size]} w-full overflow-hidden`}>
      {/* Gradient background */}
      <div className={`absolute inset-0 bg-gradient-to-b ${gradientClasses}`} />
      
      {/* Subtle horizontal line in the middle */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-2xl px-8">
        <div className="h-px bg-gradient-to-r from-transparent via-border/50 to-transparent dark:via-primary/20" />
      </div>

      {/* Optional decorative dots */}
      {showDots && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center gap-2">
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              className="w-1.5 h-1.5 rounded-full bg-primary/30 dark:bg-primary/40"
              initial={{ scale: 0.8, opacity: 0.5 }}
              animate={{ scale: [0.8, 1, 0.8], opacity: [0.5, 0.8, 0.5] }}
              transition={{
                duration: 2,
                repeat: Infinity,
                delay: i * 0.3,
                ease: "easeInOut"
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default SectionDivider;
