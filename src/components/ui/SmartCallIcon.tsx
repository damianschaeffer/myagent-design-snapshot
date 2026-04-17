import { Mic, Sparkles } from 'lucide-react';

interface SmartCallIconProps {
  className?: string;
  size?: number;
}

/**
 * Custom Smart Call icon combining Mic + Sparkles
 * Matches Lucide icon stroke weight for visual consistency
 */
const SmartCallIcon = ({ className = '', size = 24 }: SmartCallIconProps) => {
  return (
    <div className={`relative inline-flex items-center justify-center ${className}`} style={{ width: size, height: size }}>
      {/* Main microphone icon */}
      <Mic 
        className="text-white" 
        size={size * 0.85} 
        strokeWidth={2}
      />
      {/* AI sparkle accent - positioned top-right */}
      <Sparkles 
        className="absolute text-white" 
        size={size * 0.4} 
        strokeWidth={2}
        style={{ 
          top: '-2px', 
          right: '-2px',
        }}
      />
    </div>
  );
};

export default SmartCallIcon;
