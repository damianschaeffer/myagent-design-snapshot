import { useMemo, useRef, useState } from "react";
import { Play } from "lucide-react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import sophiaThumbnail from "@/assets/sophia-thumbnail.png";
import { useIsMobile } from "@/hooks/use-mobile";

interface HeroVideoPlayerProps {
  className?: string;
}

export const HeroVideoPlayer = ({ className = "" }: HeroVideoPlayerProps) => {
  // isPlaying = true means audio is on and we're in "active playback" mode
  const [isPlaying, setIsPlaying] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const isMobile = useIsMobile();
  const initialIsMobile = useMemo(() => {
    if (typeof window === "undefined") return false;
    return window.innerWidth < 768;
  }, []);
  const isIOS = useMemo(() => {
    if (typeof navigator === "undefined") return false;
    return /iPad|iPhone|iPod/.test(navigator.userAgent);
  }, []);
  // WebKit/iOS frequently fails to paint <video> when inside 3D transforms.
  const disable3D = initialIsMobile || isMobile || isIOS;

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

  const handlePlay = () => {
    const el = videoRef.current;
    if (!el || isPlaying) return;

    // Unmute, restart from beginning, and play with audio
    el.muted = false;
    el.loop = false;
    el.currentTime = 0;
    setIsPlaying(true);

    const p = el.play();
    if (p) {
      p.catch(() => {
        // If the browser blocks playback, revert to silent loop
        el.muted = true;
        el.loop = true;
        setIsPlaying(false);
      });
    }
  };

  const handleEnded = () => {
    const el = videoRef.current;
    if (el) {
      // Return to silent looping mode with smooth transition
      el.muted = true;
      el.loop = true;
      setIsPlaying(false);
      
      // Use requestAnimationFrame to avoid buffer stall/freeze
      requestAnimationFrame(() => {
        el.currentTime = 0;
        // Small delay before restarting to let browser settle
        setTimeout(() => {
          el.play().catch(() => {
            // Silent catch - video will naturally loop
          });
        }, 50);
      });
    } else {
      setIsPlaying(false);
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative flex items-center justify-center overflow-hidden ${className}`}
      onMouseMove={disable3D ? undefined : handleMouseMove}
      onMouseLeave={disable3D ? undefined : handleMouseLeave}
      style={disable3D ? undefined : { perspective: 800 }}
    >
      {/* Outer ambient glow - cursor reactive */}
      <motion.div
        className="absolute w-[200%] h-[200%] rounded-full opacity-30"
        style={{
          background:
            "radial-gradient(circle, rgba(var(--primary-rgb), 0.075) 0%, rgba(var(--primary-rgb), 0.025) 40%, transparent 70%)",
          x: disable3D ? 0 : glowX,
          y: disable3D ? 0 : glowY,
          filter: "blur(40px)",
        }}
      />


      {/* Main circle container with 3D transform */}
      <motion.div
        className="relative w-36 h-36 md:w-44 md:h-44 lg:w-48 lg:h-48 cursor-pointer group"
        style={{
          rotateX: disable3D || isPlaying ? 0 : rotateX,
          rotateY: disable3D || isPlaying ? 0 : rotateY,
          transformStyle: disable3D ? undefined : ("preserve-3d" as const),
        }}
        onClick={handlePlay}
      >
        {/* Breathing glow behind circle */}
        <motion.div
          className="absolute inset-0 rounded-full"
          animate={{
            boxShadow: [
              "0 0 15px rgba(var(--primary-rgb), 0.15), 0 0 30px rgba(var(--primary-rgb), 0.075)",
              "0 0 25px rgba(var(--primary-rgb), 0.25), 0 0 50px rgba(var(--primary-rgb), 0.125)",
              "0 0 15px rgba(var(--primary-rgb), 0.15), 0 0 30px rgba(var(--primary-rgb), 0.075)",
            ],
            scale: [1, 1.02, 1],
          }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        />

        {/* Circular frame */}
        <motion.div
          className="relative w-full h-full border-4 border-primary shadow-2xl bg-card"
          style={{ borderRadius: "50%" }}
          animate={
            !isPlaying
              ? {
                  scale: [1, 1.015, 1],
                }
              : {}
          }
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        >
          {/* Guaranteed visible fallback (also acts as a poster-like layer) */}
          <img
            src={sophiaThumbnail}
            alt="Sophia intro preview"
            className="absolute inset-0 w-full h-full object-cover"
            style={{ objectPosition: "50% 18%", borderRadius: "50%" }}
            loading="eager"
            draggable={false}
          />

          {/* Video autoplays muted in a loop; click to unmute and restart */}
          <video
            ref={videoRef}
            className="relative w-full h-full object-cover"
            style={{ 
              objectPosition: "50% 18%",
              // Encourage GPU compositing without 3D transforms
              transform: "translateZ(0)",
              WebkitTransform: "translateZ(0)",
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
              borderRadius: "50%",
            }}
            src="/videos/sophia-intro.mp4"
            preload="auto"
            playsInline
            autoPlay
            muted
            loop
            onEnded={handleEnded}
            poster={sophiaThumbnail}
          />

        </motion.div>

        {/* Small play badge (only when not playing) */}
        {!isPlaying && (
          <motion.div
            className="absolute bottom-3 right-3 w-8 h-8 rounded-full border-2 border-background z-10 flex items-center justify-center"
            style={{
              background: "linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(var(--primary)) 100%)",
              boxShadow: "0 0 10px rgba(var(--primary-rgb), 0.5)",
            }}
            animate={{
              scale: [1, 1.1, 1],
              boxShadow: [
                "0 0 10px rgba(var(--primary-rgb), 0.5)",
                "0 0 20px rgba(var(--primary-rgb), 0.8)",
                "0 0 10px rgba(var(--primary-rgb), 0.5)",
              ],
            }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          >
            <Play className="w-3.5 h-3.5 text-primary-foreground ml-0.5 fill-primary-foreground" />
          </motion.div>
        )}
      </motion.div>
    </div>
  );
};

export default HeroVideoPlayer;

