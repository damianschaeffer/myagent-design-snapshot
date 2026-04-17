/**
 * Cards Unified Design System - SINGLE SOURCE OF TRUTH
 * 
 * All typography, spacing, and sizing constants for the Cards Unified panels.
 * These values are synchronized with the design_config database table.
 * 
 * Components using this config:
 * - ChatPanel.tsx
 * - DynamicContextPanel.tsx
 * - InsightPanelInline.tsx
 * - FullAgentShowcaseCard.tsx (InsightPanelPreview)
 * - PanelStyleDemo.tsx (North Star reference)
 * 
 * @see /panel-style-demo for live preview
 * @see src/styles/CARDS_UNIFIED_SPEC.md for full documentation
 */

// ═══════════════════════════════════════════════════════════════════════════
// LAYOUT DIMENSIONS
// ═══════════════════════════════════════════════════════════════════════════

export const CARDS_UNIFIED_LAYOUT = {
  /** Fixed header height for all panels */
  headerHeight: 'h-[60px]',
  headerHeightPx: 60,
  
  /** Fixed footer height for all panels */
  footerHeight: 'h-[56px]',
  footerHeightPx: 56,
  
  /** Agent avatar diameter in chat header */
  avatarSize: 'w-[58px] h-[58px]',
  avatarSizePx: 58,
  
  /** Top border width for panel accent */
  topBorderWidth: '4px',
  topBorderWidthPx: 4,
  
  /** Avatar border/ring width - unified across all agent cards */
  avatarBorderWidth: '2px',
  avatarBorderWidthPx: 2,
  
  /** Bubble border width for messages */
  bubbleBorderWidth: '3px',
  bubbleBorderWidthPx: 3,
  
  /** Header icon container dimensions */
  headerIconContainer: 'w-10 h-10',
  headerIconContainerPx: 40,
  
  /** SmartCallButton vertical offset to counteract 3D shadow weight */
  smartCallButtonOffset: 'translateY(-2px)',
  smartCallButtonOffsetPx: -2,
  
  /** SmartCallButton size */
  smartCallButtonSize: 'w-[42px] h-[42px]',
  smartCallButtonSizePx: 42,
  
  /** CallStatusIndicator sizes - matches headerIconContainer (40px) */
  callStatusIndicator: {
    containerClass: 'w-10 h-10 rounded-xl',
    containerPx: 40,
    iconClass: 'w-5 h-5 text-white',
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 3-PANEL WIDTH DISTRIBUTION (Desktop/Tablet)
  // ═══════════════════════════════════════════════════════════════════════════
  
  /** 
   * Panel width percentages for the 3-panel layout
   * Context (30%) | Chat (40%) | Insights (30%) = 100%
   */
  panelWidths: {
    /** Context panel (left) - 30% */
    context: 30,
    contextMin: 15,
    contextMax: 40,
    
    /** Chat panel (center) - 40% */
    chat: 40,
    chatMin: 30,
    chatMax: 60,
    
    /** Insights panel (right) - 30% */
    insights: 30,
    insightsMin: 15,
    insightsMax: 40,
  },
  
  /** Minimum widths in pixels for each panel */
  panelMinWidthsPx: {
    context: 280,
    chat: 300,
    insights: 280,
  },
} as const;

// ═══════════════════════════════════════════════════════════════════════════
// TYPOGRAPHY
// ═══════════════════════════════════════════════════════════════════════════

export const CARDS_UNIFIED_TYPOGRAPHY = {
  /** Panel headers, section titles - 14px bold */
  title: 'text-sm font-bold',
  titleSize: '14px',
  
  /** Secondary headers - 12px normal (bumped from 11px) */
  subtitle: 'text-xs',
  subtitleSize: '12px',
  
  /** Timestamps, field labels, metadata - 11px normal (bumped from 10px) */
  label: 'text-[11px]',
  labelSize: '11px',
  
  /** Chat messages - 12px (text-xs) - unchanged */
  message: 'text-xs',
  messageSize: '12px',
  
  /** Field values - 12px medium (bumped from 11px) */
  value: 'text-xs font-medium',
  valueSize: '12px',
  
  /** Footer status text - 12px medium */
  footerStatus: 'text-xs font-medium',
  footerStatusSize: '12px',
  
  /** Chat input placeholder */
  inputPlaceholder: '!text-xs',
  inputPlaceholderSize: '12px',
  
  // ═══════════════════════════════════════════════════════════════════════════
  // INSIGHT CARD COMPACT TYPOGRAPHY (smaller than headers, fits 30% panel)
  // ═══════════════════════════════════════════════════════════════════════════
  
  /** Insight card section headers - 13px semibold (smaller than panel title) */
  insightHeader: 'text-[13px] font-semibold',
  insightHeaderSize: '13px',
  
  /** Insight card main metrics - text-base (16px) NOT larger than headers */
  insightMetric: 'text-base font-bold',
  insightMetricSize: '16px',
  
  /** Insight card secondary metrics - text-sm (14px) */
  insightMetricSmall: 'text-sm font-semibold',
  insightMetricSmallSize: '14px',
  
  /** Insight card labels - 10px for compact fit */
  insightLabel: 'text-[10px] text-muted-foreground',
  insightLabelSize: '10px',
  
  /** Insight card body text - 11px */
  insightBody: 'text-[11px]',
  insightBodySize: '11px',
} as const;

// ═══════════════════════════════════════════════════════════════════════════
// INSIGHT CARD SPACING (compact to fit 30% panel without scrolling)
// ═══════════════════════════════════════════════════════════════════════════

export const INSIGHT_CARD_SPACING = {
  /** Main container padding */
  container: 'space-y-2.5 p-2',
  
  /** Section wrapper spacing */
  section: 'space-y-2',
  
  /** Slider section spacing */
  sliderSection: 'space-y-1.5',
  
  /** Grid gap for stats */
  gridGap: 'gap-2',
  
  /** Stat card padding */
  statPadding: 'p-2',
  
  /** Alert/banner padding */
  alertPadding: 'p-2',
  
  /** Tight vertical spacing */
  tightStack: 'space-y-1',
} as const;

// ═══════════════════════════════════════════════════════════════════════════
// SHADOWS
// ═══════════════════════════════════════════════════════════════════════════

export const CARDS_UNIFIED_SHADOWS = {
  /** Inner bottom shadow for headers */
  header: 'shadow-[inset_0_-2px_4px_rgba(0,0,0,0.03)]',
  headerRaw: 'inset 0 -2px 4px rgba(0,0,0,0.03)',
  
  /** Inner top shadow for footers */
  footer: 'shadow-[inset_0_2px_4px_rgba(0,0,0,0.03)]',
  footerRaw: 'inset 0 2px 4px rgba(0,0,0,0.03)',
  
  /** Card container shadow */
  card: '0 4px 20px -2px rgba(0,0,0,0.1)',
  
  /** Inner highlight for depth */
  innerHighlight: 'inset 0 1px 0 rgba(255,255,255,0.08)',
} as const;

// ═══════════════════════════════════════════════════════════════════════════
// BACKGROUNDS
// ═══════════════════════════════════════════════════════════════════════════

export const CARDS_UNIFIED_BACKGROUNDS = {
  /** Header and footer background */
  headerFooter: 'bg-muted/30',
  
  /** Content area field items */
  fieldItem: 'bg-muted/40',
  fieldItemHover: 'hover:bg-muted/60',
  
  /** Message bubble with agent tint (append agentColor + '20') */
  agentBubbleOpacity: '20', // 12.5% opacity hex
  
  /** Content card background */
  contentCard: 'bg-background',
} as const;

// ═══════════════════════════════════════════════════════════════════════════
// ICON STYLES
// ═══════════════════════════════════════════════════════════════════════════

export const CARDS_UNIFIED_ICONS = {
  /** Header icons - solid background, white icon */
  header: {
    containerClass: 'w-10 h-10 rounded-lg flex items-center justify-center shrink-0',
    iconClass: 'w-5 h-5 text-white',
    iconStrokeWidth: 2,
  },
  
  /** Content/field icons - no background, thin stroke, primary color */
  field: {
    containerClass: 'w-7 h-7 flex items-center justify-center shrink-0',
    // +25% icon size (16px -> 20px) without changing container size (no extra vertical space)
    iconClass: 'w-5 h-5',
    iconStrokeWidth: 1.5,
    // Note: color should be set via style={{ color: agentColor }}
  },
  
  /** Small inline icons */
  inline: {
    iconClass: 'w-4 h-4',
    iconStrokeWidth: 1.5,
  },
  
  /** Footer control buttons (Paperclip, Send) - 3D styled primary buttons */
  footerButton: {
    containerClass: 'flex-shrink-0 w-7 h-7 rounded-md flex items-center justify-center transition-transform active:translate-y-[1px]',
    iconClass: 'w-3.5 h-3.5 text-white',
    /** 3D shadow depth (no animation) - use with style prop */
    shadowStyle: (color: string) => ({
      boxShadow: `0 2px 0 0 color-mix(in srgb, ${color} 70%, black), 0 3px 4px -1px rgba(0,0,0,0.15)`,
    }),
  },
  
  /** Minimize/End Call button in panel headers - same size as footer buttons */
  minimizeButton: {
    containerClass: 'flex-shrink-0 w-7 h-7 rounded-lg flex items-center justify-center transition-transform active:translate-y-[1px] p-0',
    iconClass: 'w-3.5 h-3.5 text-white',
    /** 3D shadow depth (no animation) - use with style prop */
    shadowStyle: (color: string) => ({
      boxShadow: `0 2px 0 0 color-mix(in srgb, ${color} 70%, black), 0 3px 4px -1px rgba(0,0,0,0.15)`,
    }),
  },
  
  /** In-call status indicator - matches header icon style (no 3D effect, rounded corners) */
  inCallStatus: {
    containerClass: 'w-[42px] h-[42px] rounded-xl flex items-center justify-center transition-all duration-300',
    iconClass: 'w-5 h-5 text-white',
  },
  
  /** Collapse button in insight/context headers */
  collapseButton: {
    containerClass: 'ml-auto h-7 w-7 rounded-md hover:bg-muted/50',
    iconClass: 'w-4 h-4',
  },
};

// ═══════════════════════════════════════════════════════════════════════════
// BUBBLE STYLES
// ═══════════════════════════════════════════════════════════════════════════

export const CARDS_UNIFIED_BUBBLES = {
  /** Agent message bubble classes */
  agent: {
    baseClass: 'rounded-xl rounded-tl-sm px-2.5 py-1.5 max-w-[85%] border shadow-sm',
    borderSide: 'left',
    // backgroundColor: `${agentColor}20` (set dynamically)
  },
  
  /** User message bubble classes */
  user: {
    baseClass: 'rounded-xl rounded-tr-sm px-2.5 py-1.5 max-w-[85%] bg-muted border shadow-sm',
    borderSide: 'right',
    borderColor: '#9ca3af', // gray-400 - standard for all user messages
  },
  
  /** Small avatar in chat messages */
  messageAvatar: 'w-6 h-6',
  messageAvatarBorder: '1.5px',
} as const;

// ═══════════════════════════════════════════════════════════════════════════
// UTILITY FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Get theme-aware agent color - darker for light mode, lighter/glow for dark mode
 */
export const getThemeAwareColor = (
  primaryColor: string | undefined,
  secondaryColor: string | undefined,
  glowColor: string | undefined,
  theme: string | undefined
): string => {
  const isDark = theme === 'dark';
  if (isDark) {
    return glowColor || primaryColor || '#00D4FF';
  }
  return secondaryColor || primaryColor || '#00A0B0';
};

/**
 * Calculate relative luminance and return appropriate text color (black or white)
 */
export const getContrastTextColor = (hexColor: string): string => {
  const hex = hexColor.replace('#', '');
  const r = parseInt(hex.substring(0, 2), 16) / 255;
  const g = parseInt(hex.substring(2, 4), 16) / 255;
  const b = parseInt(hex.substring(4, 6), 16) / 255;
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.5 ? '#000000' : '#ffffff';
};

/**
 * Check if color is blue-ish (for user message contrast rule)
 */
export const isBlueColor = (hexColor: string): boolean => {
  const hex = hexColor.replace('#', '');
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  if (max !== min) {
    const d = max - min;
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (max === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
  }
  return h >= 180 && h <= 260;
};

/**
 * Get message bubble border color for user - always gray
 */
export const getMessageBubbleColor = (_agentPrimaryColor: string): string => {
  return CARDS_UNIFIED_BUBBLES.user.borderColor;
};

/**
 * Generate agent bubble background style
 */
export const getAgentBubbleStyle = (agentColor: string) => ({
  backgroundColor: `${agentColor}${CARDS_UNIFIED_BACKGROUNDS.agentBubbleOpacity}`,
  borderLeftWidth: CARDS_UNIFIED_LAYOUT.bubbleBorderWidth,
  borderLeftColor: agentColor,
  borderTopColor: 'transparent',
  borderRightColor: 'transparent',
  borderBottomColor: 'transparent',
});

/**
 * Generate user bubble border style
 */
export const getUserBubbleStyle = (agentColor: string) => ({
  borderRightWidth: CARDS_UNIFIED_LAYOUT.bubbleBorderWidth,
  borderRightColor: getMessageBubbleColor(agentColor),
});

/**
 * Generate avatar border style using unified border width
 * Uses boxShadow for better anti-aliasing on rounded elements
 */
export const getAvatarBorderStyle = (agentColor: string) => ({
  boxShadow: `0 0 0 ${CARDS_UNIFIED_LAYOUT.avatarBorderWidth} ${agentColor}`,
});

// ═══════════════════════════════════════════════════════════════════════════
// COMPONENT CLASS BUILDERS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Build header classes for panels
 */
export const buildHeaderClasses = () => 
  `${CARDS_UNIFIED_LAYOUT.headerHeight} px-3 ${CARDS_UNIFIED_BACKGROUNDS.headerFooter} ${CARDS_UNIFIED_SHADOWS.header} flex items-center`;

/**
 * Build footer classes for panels
 */
export const buildFooterClasses = () =>
  `mt-0 px-3 py-2 ${CARDS_UNIFIED_BACKGROUNDS.headerFooter} ${CARDS_UNIFIED_LAYOUT.footerHeight} flex flex-col justify-center ${CARDS_UNIFIED_SHADOWS.footer}`;

/**
 * Build field item classes for context/insight panels
 * Unified padding: p-2 (8px) with gap-2.5 (10px)
 */
export const buildFieldItemClasses = () =>
  `flex items-center gap-2.5 p-2 rounded-lg ${CARDS_UNIFIED_BACKGROUNDS.fieldItem} ${CARDS_UNIFIED_BACKGROUNDS.fieldItemHover} transition-colors`;
