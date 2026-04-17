import { motion } from 'framer-motion';
import { ReactNode } from 'react';

interface HighlightPulseProps {
  isActive: boolean;
  color?: string;
  children: ReactNode;
  className?: string;
  /** Intensity of the glow effect */
  intensity?: 'subtle' | 'medium' | 'strong';
}

/**
 * Wrapper component that adds a pulsing glow effect around its children.
 * Used during the guided tour to draw attention to specific UI elements.
 */
export const HighlightPulse = ({
  isActive,
  color = '#00D4FF',
  children,
  className = '',
  intensity = 'medium',
}: HighlightPulseProps) => {
  if (!isActive) {
    return <>{children}</>;
  }

  const glowIntensity = {
    subtle: { blur: 8, spread: 2, opacity: 0.4 },
    medium: { blur: 15, spread: 4, opacity: 0.6 },
    strong: { blur: 25, spread: 8, opacity: 0.8 },
  }[intensity];

  return (
    <motion.div
      className={`relative ${className}`}
      animate={{
        boxShadow: [
          `0 0 ${glowIntensity.blur}px ${glowIntensity.spread}px ${color}${Math.round(glowIntensity.opacity * 100).toString(16).padStart(2, '0')}`,
          `0 0 ${glowIntensity.blur * 1.5}px ${glowIntensity.spread * 1.5}px ${color}${Math.round(glowIntensity.opacity * 1.3 * 100).toString(16).padStart(2, '0')}`,
          `0 0 ${glowIntensity.blur}px ${glowIntensity.spread}px ${color}${Math.round(glowIntensity.opacity * 100).toString(16).padStart(2, '0')}`,
        ],
      }}
      transition={{
        duration: 1.2,
        repeat: Infinity,
        ease: 'easeInOut',
      }}
      style={{
        borderRadius: 'inherit',
      }}
    >
      {children}
    </motion.div>
  );
};

/**
 * Floating navigation arrow that pulses to indicate swipe direction
 */
interface SwipeArrowProps {
  direction: 'left' | 'right';
  isVisible: boolean;
  color?: string;
  label?: string;
}

export const SwipeArrow = ({
  direction,
  isVisible,
  color = '#00D4FF',
  label,
}: SwipeArrowProps) => {
  if (!isVisible) return null;

  const arrowPath = direction === 'left' 
    ? 'M15 19l-7-7 7-7' 
    : 'M9 5l7 7-7 7';

  return (
    <motion.div
      className={`fixed z-50 flex flex-col items-center gap-1 ${
        direction === 'left' ? 'left-4' : 'right-4'
      }`}
      style={{ top: '50%', transform: 'translateY(-50%)' }}
      initial={{ opacity: 0, x: direction === 'left' ? -20 : 20 }}
      animate={{ 
        opacity: [0.7, 1, 0.7],
        x: direction === 'left' ? [-5, 0, -5] : [5, 0, 5],
      }}
      exit={{ opacity: 0, x: direction === 'left' ? -20 : 20 }}
      transition={{
        duration: 1.5,
        repeat: Infinity,
        ease: 'easeInOut',
      }}
    >
      <motion.div
        className="w-12 h-12 rounded-full flex items-center justify-center backdrop-blur-sm"
        style={{
          backgroundColor: `${color}30`,
          border: `2px solid ${color}`,
          boxShadow: `0 0 20px ${color}60`,
        }}
      >
        <svg 
          width="28" 
          height="28" 
          viewBox="0 0 24 24" 
          fill="none" 
          stroke={color}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d={arrowPath} />
        </svg>
      </motion.div>
      {label && (
        <span 
          className="text-xs font-semibold px-2 py-0.5 rounded-full whitespace-nowrap"
          style={{
            backgroundColor: `${color}20`,
            color: color,
            border: `1px solid ${color}50`,
          }}
        >
          {label}
        </span>
      )}
    </motion.div>
  );
};
