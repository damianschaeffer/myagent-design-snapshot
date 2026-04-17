import { useRef } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';

interface HeroAvatarProps {
  avatarUrl: string;
  alt: string;
}

const HeroAvatar = ({ avatarUrl, alt }: HeroAvatarProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Mouse position for cursor-reactive effects
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  
  // Smooth spring physics for cursor following
  const springConfig = { damping: 25, stiffness: 150 };
  const smoothX = useSpring(mouseX, springConfig);
  const smoothY = useSpring(mouseY, springConfig);
  
  // Transform mouse position to subtle rotation
  const rotateX = useTransform(smoothY, [-100, 100], [3, -3]);
  const rotateY = useTransform(smoothX, [-100, 100], [-3, 3]);
  
  // Transform for glow offset
  const glowX = useTransform(smoothX, [-100, 100], [-15, 15]);
  const glowY = useTransform(smoothY, [-100, 100], [-15, 15]);

  // Track mouse position relative to avatar
  const handleMouseMove = (e: React.MouseEvent) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    mouseX.set(e.clientX - centerX);
    mouseY.set(e.clientY - centerY);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <div 
      ref={containerRef}
      className="relative flex items-center justify-center overflow-hidden"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ perspective: 800 }}
    >
      {/* Outer ambient glow - cursor reactive */}
      <motion.div 
        className="absolute w-[200%] h-[200%] rounded-full opacity-30"
        style={{
          background: 'radial-gradient(circle, rgba(var(--primary-rgb), 0.075) 0%, rgba(var(--primary-rgb), 0.025) 40%, transparent 70%)',
          x: glowX,
          y: glowY,
          filter: 'blur(40px)'
        }}
      />
      <motion.div
        className="relative w-36 h-36 md:w-44 md:h-44 lg:w-48 lg:h-48"
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d'
        }}
      >
        {/* Breathing glow behind avatar */}
        <motion.div 
          className="absolute inset-0 rounded-full"
          animate={{
            boxShadow: [
              '0 0 15px rgba(var(--primary-rgb), 0.15), 0 0 30px rgba(var(--primary-rgb), 0.075)',
              '0 0 25px rgba(var(--primary-rgb), 0.25), 0 0 50px rgba(var(--primary-rgb), 0.125)',
              '0 0 15px rgba(var(--primary-rgb), 0.15), 0 0 30px rgba(var(--primary-rgb), 0.075)'
            ],
            scale: [1, 1.02, 1]
          }}
          transition={{
            duration: 4,
            repeat: Infinity,
            ease: "easeInOut"
          }}
        />

        {/* Avatar image with breathing scale */}
        <motion.div 
          className="relative w-full h-full rounded-full overflow-hidden border-4 border-primary/30 shadow-2xl"
          animate={{
            scale: [1, 1.015, 1]
          }}
          transition={{
            duration: 4,
            repeat: Infinity,
            ease: "easeInOut"
          }}
        >
          <img
            src={avatarUrl}
            alt={alt}
            className="w-full h-full object-cover"
            loading="lazy"
          />
          
          {/* Subtle scanline overlay */}
          <motion.div 
            className="absolute inset-0 pointer-events-none opacity-[0.03]"
            style={{
              background: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(var(--primary-rgb), 0.5) 2px, rgba(var(--primary-rgb), 0.5) 4px)'
            }}
            initial={{ y: '-100%' }}
            animate={{ y: '100%' }}
            transition={{
              duration: 3,
              repeat: Infinity,
              ease: "linear",
              repeatDelay: 5
            }}
          />

          {/* Chromatic aberration on hover - subtle RGB split */}
          <motion.div 
            className="absolute inset-0 rounded-full pointer-events-none mix-blend-screen opacity-0 hover:opacity-100 transition-opacity duration-300"
            style={{
              background: 'linear-gradient(135deg, rgba(255,0,0,0.03) 0%, transparent 50%, rgba(0,0,255,0.03) 100%)'
            }}
          />
        </motion.div>

        {/* Status indicator with enhanced pulse - synced with breathing */}
        <motion.div 
          className="absolute bottom-3 right-3 w-5 h-5 rounded-full border-2 border-background z-10"
          style={{
            background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
            boxShadow: '0 0 10px rgba(34, 197, 94, 0.5)'
          }}
          animate={{
            scale: [1, 1.2, 1],
            boxShadow: [
              '0 0 10px rgba(34, 197, 94, 0.5)',
              '0 0 20px rgba(34, 197, 94, 0.8)',
              '0 0 10px rgba(34, 197, 94, 0.5)'
            ]
          }}
          transition={{
            duration: 4,
            repeat: Infinity,
            ease: "easeInOut"
          }}
        />
      </motion.div>

      {/* Materialization particles on entrance */}
      <motion.div
        className="absolute inset-0 pointer-events-none"
        initial={{ opacity: 1 }}
        animate={{ opacity: 0 }}
        transition={{ delay: 1.5, duration: 1 }}
      >
        {[...Array(8)].map((_, i) => (
          <motion.div
            key={`entrance-${i}`}
            className="absolute left-1/2 top-1/2 w-1 h-1 rounded-full bg-primary"
            initial={{
              x: (Math.random() - 0.5) * 200,
              y: (Math.random() - 0.5) * 200,
              opacity: 1,
              scale: 2
            }}
            animate={{
              x: 0,
              y: 0,
              opacity: 0,
              scale: 0
            }}
            transition={{
              duration: 1,
              delay: 0.5 + i * 0.1,
              ease: "easeOut"
            }}
          />
        ))}
      </motion.div>
    </div>
  );
};

export default HeroAvatar;
