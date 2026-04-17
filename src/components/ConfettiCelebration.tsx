import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface ConfettiPiece {
  id: number;
  x: number;
  color: string;
  delay: number;
  rotation: number;
  scale: number;
}

interface ConfettiCelebrationProps {
  trigger: boolean;
  color: string;
  onComplete?: () => void;
}

export const ConfettiCelebration: React.FC<ConfettiCelebrationProps> = ({
  trigger,
  color,
  onComplete
}) => {
  const [pieces, setPieces] = useState<ConfettiPiece[]>([]);
  const [isActive, setIsActive] = useState(false);

  // Generate confetti colors based on tier color
  const getConfettiColors = (baseColor: string) => {
    return [
      baseColor,
      `${baseColor}CC`,
      `${baseColor}99`,
      '#FFD700', // Gold
      '#FFFFFF', // White
    ];
  };

  useEffect(() => {
    if (trigger && !isActive) {
      setIsActive(true);
      const colors = getConfettiColors(color);
      
      // Generate confetti pieces
      const newPieces: ConfettiPiece[] = Array.from({ length: 30 }, (_, i) => ({
        id: i,
        x: Math.random() * 100, // percentage across container
        color: colors[Math.floor(Math.random() * colors.length)],
        delay: Math.random() * 0.3,
        rotation: Math.random() * 360,
        scale: 0.5 + Math.random() * 0.5,
      }));
      
      setPieces(newPieces);

      // Clean up after animation
      const timer = setTimeout(() => {
        setIsActive(false);
        setPieces([]);
        onComplete?.();
      }, 2000);

      return () => clearTimeout(timer);
    }
  }, [trigger, color, isActive, onComplete]);

  return (
    <AnimatePresence>
      {isActive && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden z-50">
          {pieces.map((piece) => (
            <motion.div
              key={piece.id}
              initial={{
                opacity: 1,
                y: -20,
                x: `${piece.x}%`,
                rotate: 0,
                scale: 0,
              }}
              animate={{
                opacity: [1, 1, 0],
                y: ["-10%", "110%"],
                rotate: piece.rotation + 720,
                scale: piece.scale,
              }}
              exit={{ opacity: 0 }}
              transition={{
                duration: 1.5 + Math.random() * 0.5,
                delay: piece.delay,
                ease: "easeOut",
              }}
              className="absolute"
              style={{
                left: `${piece.x}%`,
              }}
            >
              {/* Confetti shape - alternating between circles and rectangles */}
              {piece.id % 3 === 0 ? (
                <div
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: piece.color }}
                />
              ) : piece.id % 3 === 1 ? (
                <div
                  className="w-3 h-1.5 rounded-sm"
                  style={{ backgroundColor: piece.color }}
                />
              ) : (
                <div
                  className="w-0 h-0"
                  style={{
                    borderLeft: '4px solid transparent',
                    borderRight: '4px solid transparent',
                    borderBottom: `8px solid ${piece.color}`,
                  }}
                />
              )}
            </motion.div>
          ))}
          
          {/* Sparkle burst at center */}
          <motion.div
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: [0, 1, 0], scale: [0, 1.5, 2] }}
            transition={{ duration: 0.6 }}
            className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2"
          >
            <div 
              className="w-16 h-16 rounded-full blur-xl"
              style={{ backgroundColor: `${color}40` }}
            />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default ConfettiCelebration;
