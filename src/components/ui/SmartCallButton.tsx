import { useRef } from 'react';
import type { MouseEventHandler } from 'react';
import SmartCallIcon from './SmartCallIcon';

interface SmartCallButtonProps {
  onClick?: MouseEventHandler<HTMLButtonElement>;
  isConnected?: boolean;
  agentColor?: string;
  /** xs is meant for tight mobile headers (≈36px tall) */
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
  showEndCall?: boolean;
  /** Show the "Tap to Start" CTA - useful for carousel preview */
  showCallToAction?: boolean;
  /** Pulsing ring animation to draw attention — for embedded prospect widgets */
  pulse?: boolean;
}


const SmartCallButton = ({
  onClick,
  isConnected = false,
  agentColor = '#00D4FF',
  size = 'md',
  className = '',
  showEndCall = false,
  showCallToAction = false,
  pulse = false,
}: SmartCallButtonProps) => {
  const btnRef = useRef<HTMLButtonElement | null>(null);

  // Size mapping - slightly larger than other icons for visual balance (42px vs 40px)
  const sizeClasses = {
    xs: 'w-[38px] h-[38px]',
    sm: 'w-[42px] h-[42px]',
    md: 'w-[42px] h-[42px]',
    lg: 'w-[50px] h-[50px]',
  };

  // Icon sizes - proportional to container (enlarged 32% total)
  const iconSizes = {
    xs: 26,
    sm: 32,
    md: 32,
    lg: 37,
  };

  const isEndCallMode = showEndCall && isConnected;


  return (
    <div className="relative inline-flex items-center justify-center">
      {/* "Tap to Start" badge */}
      {showCallToAction && !isConnected && (
        <button
          onClick={onClick}
          className="absolute left-1/2 bottom-full -translate-x-1/2 -translate-y-1 z-50 cursor-pointer"
        >
          <div className="flex flex-col items-center">
            <span
              className="bg-background text-foreground border text-[8px] font-semibold px-1.5 py-0.5 rounded-full whitespace-nowrap"
              style={{
                borderColor: agentColor,
                boxShadow: `0 2px 8px hsl(var(--foreground) / 0.1)`,
              }}
            >
              Tap to Start
            </span>
            <span
              className="-mt-[1px] block h-0 w-0 border-l-[4px] border-r-[4px] border-t-[4px] border-l-transparent border-r-transparent"
              style={{ borderTopColor: agentColor }}
            />
          </div>
        </button>
      )}

      {/* Pulsing attention ring — active when pulse=true and not in a call */}
      {pulse && !isConnected && (
        <span
          aria-hidden="true"
          className={`absolute inset-0 rounded-lg pointer-events-none animate-ping`}
          style={{
            backgroundColor: agentColor,
            opacity: 0.5,
            animationDuration: '1.6s',
          }}
        />
      )}
      <button
        ref={btnRef}
        onClick={onClick}
        className={`
          relative flex items-center justify-center flex-shrink-0 rounded-lg
          ${sizeClasses[size]} ${className}
          transition-transform duration-150 ease-out
          hover:scale-95 active:scale-90
        `}
        style={{
          backgroundColor: isEndCallMode ? '#dc2626' : agentColor,
        }}
        title={isConnected ? 'End Call' : 'Start Smart Call'}
      >
        {isEndCallMode ? (
          <svg
            className="w-5 h-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="white"
            strokeWidth={2}
            strokeLinecap="round"
          >
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        ) : (
          <span style={{ transform: 'translate(-1px, 5px)' }}>
            <SmartCallIcon size={iconSizes[size]} />
          </span>
        )}
      </button>
    </div>
  );
};

export default SmartCallButton;
