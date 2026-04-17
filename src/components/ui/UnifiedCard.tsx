import * as React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

// ═══════════════════════════════════════════════════════════════════════════
// UNIFIED CARD SYSTEM - SINGLE SOURCE OF TRUTH FOR ALL CARDS SITE-WIDE
// ═══════════════════════════════════════════════════════════════════════════
//
// CARD CONTAINER:
// - bg-card (dark background)
// - rounded-xl
// - shadow-md hover:shadow-xl transition-shadow duration-300
// - p-6 padding
// - border border-border
//
// ICON (top of card, centered):
// - Colored rounded-lg background (w-12 h-12) matching section/tier color
// - White icon (w-6 h-6) centered inside
// - mb-4 margin below
//
// TYPOGRAPHY:
// - Title: text-2xl font-bold text-white mb-2
// - Subtitle/pricing: text-sm text-gray-400 mb-3
// - Description: text-base text-gray-300 leading-relaxed mb-4
// - CTA link: text-sm with tier color hover effect
//
// TIER COLORS (for border-top on tier cards):
// - Coffee Date:   #06B6D4 (cyan-500)
// - Going Steady:  #FB923C (orange-400)  
// - Moving In:     #10B981 (green-500)
// - Engagement:    #8B5CF6 (purple-500)
// - Marriage:      #EF4444 (red-500)
// - Power Couple:  #F59E0B (amber-500)
// ═══════════════════════════════════════════════════════════════════════════

export interface UnifiedCardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Optional 4px colored top border (hex color) for tier cards */
  topBorderColor?: string;
  /** Enable hover lift animation */
  hoverable?: boolean;
  /** Animate entrance */
  animated?: boolean;
  /** Animation delay for staggered entrances */
  animationDelay?: number;
  /** Compact padding (p-4 instead of p-6) */
  compact?: boolean;
}

/**
 * UnifiedCard - The base card component for consistent site-wide styling
 * 
 * SPECIFICATIONS:
 * - Padding: p-6 (24px) or p-4 (16px) compact
 * - Border radius: rounded-xl (12px)
 * - Background: bg-card
 * - Shadow: shadow-md hover:shadow-xl
 * - Border: border border-border
 */
const UnifiedCard = React.forwardRef<HTMLDivElement, UnifiedCardProps>(
  ({ 
    className, 
    topBorderColor, 
    hoverable = true, 
    animated = false,
    animationDelay = 0,
    compact = false,
    children, 
    style,
    ...props 
  }, ref) => {
    const baseClasses = cn(
      // Option D: Floating card with pronounced lift shadow + inner highlight
      "bg-card border border-border rounded-xl transition-all duration-300",
      "shadow-[0_4px_20px_-2px_rgba(0,0,0,0.1),inset_0_1px_0_rgba(255,255,255,0.08)]",
      hoverable && "hover:shadow-[0_8px_30px_-4px_rgba(0,0,0,0.15),inset_0_1px_0_rgba(255,255,255,0.1)] hover:border-border/80",
      compact ? "p-4" : "p-6",
      className
    );

    const combinedStyle: React.CSSProperties = topBorderColor 
      ? { borderTop: `4px solid ${topBorderColor}`, ...style } 
      : style || {};

    if (animated) {
      return (
        <motion.div
          ref={ref}
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ 
            delay: animationDelay, 
            duration: 0.4,
            ease: [0.25, 0.1, 0.25, 1]
          }}
          whileHover={hoverable ? { y: -4, scale: 1.01 } : undefined}
          className={baseClasses}
          style={combinedStyle}
        >
          {children}
        </motion.div>
      );
    }

    return (
      <div 
        ref={ref} 
        className={cn(baseClasses, hoverable && "hover:-translate-y-1 hover:scale-[1.01]")} 
        style={combinedStyle}
        {...props}
      >
        {children}
      </div>
    );
  }
);
UnifiedCard.displayName = "UnifiedCard";

/**
 * UnifiedCardHeader - Consistent card header with optional icon
 */
interface UnifiedCardHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  icon?: LucideIcon;
  iconColor?: string;
  iconBgColor?: string;
}

const UnifiedCardHeader = React.forwardRef<HTMLDivElement, UnifiedCardHeaderProps>(
  ({ className, icon: Icon, iconColor, iconBgColor, children, ...props }, ref) => (
    <div ref={ref} className={cn("flex items-start gap-4 mb-4", className)} {...props}>
      {Icon && (
        <div 
          className="w-12 h-12 rounded-lg flex items-center justify-center shrink-0"
          style={{ backgroundColor: iconBgColor || 'hsl(var(--primary) / 0.1)' }}
        >
          <Icon 
            className="w-6 h-6" 
            style={{ color: iconColor || 'hsl(var(--primary))' }} 
          />
        </div>
      )}
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  )
);
UnifiedCardHeader.displayName = "UnifiedCardHeader";

/**
 * UnifiedCardTitle - text-2xl font-bold text-white mb-2
 */
const UnifiedCardTitle = React.forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className, ...props }, ref) => (
    <h3 
      ref={ref} 
      className={cn("text-2xl font-bold text-foreground mb-2 leading-tight", className)} 
      {...props} 
    />
  )
);
UnifiedCardTitle.displayName = "UnifiedCardTitle";

/**
 * UnifiedCardSubtitle - text-sm text-gray-400 mb-3
 */
const UnifiedCardSubtitle = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
  ({ className, ...props }, ref) => (
    <p 
      ref={ref} 
      className={cn("text-sm text-muted-foreground mb-3", className)} 
      {...props} 
    />
  )
);
UnifiedCardSubtitle.displayName = "UnifiedCardSubtitle";

/**
 * UnifiedCardDescription - text-base text-gray-300 leading-relaxed mb-4
 */
const UnifiedCardDescription = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
  ({ className, ...props }, ref) => (
    <p 
      ref={ref} 
      className={cn("text-base text-muted-foreground leading-relaxed mb-4", className)} 
      {...props} 
    />
  )
);
UnifiedCardDescription.displayName = "UnifiedCardDescription";

/**
 * UnifiedCardContent - Consistent spacing for card body
 */
const UnifiedCardContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("space-y-4", className)} {...props} />
  )
);
UnifiedCardContent.displayName = "UnifiedCardContent";

/**
 * UnifiedCardFooter - Consistent footer with mt-6
 */
const UnifiedCardFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("mt-6 pt-4 border-t border-border/50", className)} {...props} />
  )
);
UnifiedCardFooter.displayName = "UnifiedCardFooter";

/**
 * UnifiedFeatureList - Consistent feature list styling
 */
interface UnifiedFeatureListProps extends React.HTMLAttributes<HTMLUListElement> {
  features: { name: string; isNew?: boolean; isDoneForYou?: boolean }[];
  checkColor?: string;
  badgeColor?: string;
  columns?: 1 | 2;
}

const UnifiedFeatureList = React.forwardRef<HTMLUListElement, UnifiedFeatureListProps>(
  ({ className, features, checkColor = "#10B981", badgeColor, columns = 1, ...props }, ref) => (
    <ul 
      ref={ref} 
      className={cn(
        "space-y-2",
        columns === 2 && "grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 space-y-0",
        className
      )} 
      {...props}
    >
      {features.map((feature, idx) => (
        <li key={idx} className="flex items-start gap-2 text-sm">
          <svg 
            className="w-4 h-4 mt-0.5 shrink-0" 
            fill="none" 
            stroke={checkColor} 
            viewBox="0 0 24 24"
          >
            <path 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              strokeWidth={2.5} 
              d="M5 13l4 4L19 7" 
            />
          </svg>
          <span className="text-foreground/80">
            {feature.isDoneForYou && "🪄 "}
            {feature.name}
          </span>
          {feature.isNew && (
            <span 
              className="text-[10px] font-bold px-1.5 py-0.5 rounded uppercase shrink-0"
              style={{ 
                backgroundColor: badgeColor ? `${badgeColor}20` : 'hsl(var(--primary) / 0.15)',
                color: badgeColor || 'hsl(var(--primary))'
              }}
            >
              New
            </span>
          )}
        </li>
      ))}
    </ul>
  )
);
UnifiedFeatureList.displayName = "UnifiedFeatureList";

export {
  UnifiedCard,
  UnifiedCardHeader,
  UnifiedCardTitle,
  UnifiedCardSubtitle,
  UnifiedCardDescription,
  UnifiedCardContent,
  UnifiedCardFooter,
  UnifiedFeatureList,
};
