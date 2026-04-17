import { useEffect, useRef } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

interface AudioVisualizerProps {
  isActive: boolean;
  isSpeaking: boolean;
  isListening: boolean;
  avatar?: string | null;
  primaryColor?: string;
  secondaryColor?: string;
  glowColor?: string;
}

const AudioVisualizer = ({
  isActive,
  isSpeaking,
  isListening,
  avatar,
  primaryColor = '#4F46E5',
  secondaryColor = '#7C3AED',
  glowColor = '#8B5CF6',
}: AudioVisualizerProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const centerX = width / 2;
    const centerY = height / 2;
    const baseRadius = 120;

    let phase = 0;

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      // PERF FIX: Stop rAF loop entirely when inactive to free CPU for audio buffering
      if (!isActive) {
        // Don't schedule another frame - just return
        return;
      }

      const bars = 32;
      const intensity = isSpeaking ? 1.5 : isListening ? 0.8 : 0.3;

      for (let i = 0; i < bars; i++) {
        const angle = (i / bars) * Math.PI * 2;
        const barHeight = Math.sin(phase + i * 0.5) * 30 * intensity + baseRadius;
        
        const startX = centerX + Math.cos(angle) * baseRadius;
        const startY = centerY + Math.sin(angle) * baseRadius;
        const endX = centerX + Math.cos(angle) * barHeight;
        const endY = centerY + Math.sin(angle) * barHeight;

        const gradient = ctx.createLinearGradient(startX, startY, endX, endY);
        gradient.addColorStop(0, primaryColor + '80');
        gradient.addColorStop(1, secondaryColor + '40');

        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(endX, endY);
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      phase += 0.05;
      animationRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isActive, isSpeaking, isListening, primaryColor, secondaryColor]);

  return (
    <div className="relative flex items-center justify-center w-full h-full min-h-[500px]">
      <canvas
        ref={canvasRef}
        width={600}
        height={600}
        className="absolute inset-0 w-full h-full"
      />
      
      <div className="relative z-10">
        <div
          className="relative rounded-full p-3 transition-all duration-500"
          style={{
            boxShadow: isActive
              ? `0 0 100px ${glowColor}80, 0 0 200px ${glowColor}50, 0 0 300px ${glowColor}30`
              : `0 0 40px ${glowColor}20`,
            transform: isActive ? 'scale(1)' : 'scale(0.9)',
          }}
        >
          <Avatar className="w-48 h-48 border-4 border-border/20">
            {avatar ? (
              <img 
                src={avatar} 
                alt="Agent avatar"
                crossOrigin="anonymous"
                className="w-full h-full object-cover rounded-full"
                onError={(e) => {
                  console.error('Avatar failed to load:', avatar);
                  e.currentTarget.style.display = 'none';
                  const fallback = e.currentTarget.nextElementSibling as HTMLElement;
                  if (fallback) fallback.style.display = 'flex';
                }}
              />
            ) : null}
            <AvatarFallback 
              className="text-6xl font-bold"
              style={{
                background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})`,
                color: 'white',
                display: avatar ? 'none' : 'flex',
              }}
            >
              AI
            </AvatarFallback>
          </Avatar>
        </div>

        {/* Status indicator */}
        <div className="absolute -bottom-16 left-1/2 -translate-x-1/2 whitespace-nowrap">
          <div className="flex items-center gap-3 px-6 py-3 rounded-full bg-card/80 backdrop-blur-xl border border-border/50">
            <div 
              className={`w-3 h-3 rounded-full transition-all duration-300 ${
                isSpeaking || isListening ? 'animate-pulse' : ''
              }`}
              style={{
                backgroundColor: isActive 
                  ? isSpeaking 
                    ? secondaryColor 
                    : isListening 
                      ? primaryColor 
                      : glowColor
                  : 'hsl(var(--muted))',
                boxShadow: isActive 
                  ? `0 0 20px ${isSpeaking ? secondaryColor : isListening ? primaryColor : glowColor}`
                  : 'none',
              }}
            />
            <span className="text-base font-medium text-foreground">
              {!isActive ? 'Disconnected' : isSpeaking ? 'Speaking...' : isListening ? 'Listening...' : 'Ready'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AudioVisualizer;
