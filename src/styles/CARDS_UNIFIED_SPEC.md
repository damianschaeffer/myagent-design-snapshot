# Cards Unified Specification v2.0 (FINAL)

> **Source of Truth**: `design_config` database table (categories: `cards-unified`, `smartcall-button`, `btn-3d-press`)
> **Demo Preview**: `/panel-style-demo` page
> **Last Updated**: 2026-01-09
> **Status**: ✅ FINALIZED - This is the ONLY supported style

This document defines the production standard for all chat interface panels (ChatPanel, DynamicContextPanel, InsightPanel) and all CTA buttons site-wide.

---

## ⚠️ DEPRECATION NOTICE

The following styles have been **DEPRECATED** and removed from the codebase:
- ~~`current` (Branded)~~ - Metallic gradients, removed
- ~~`unified-clean`~~ - Removed
- ~~`unified-subtle`~~ - Removed  
- ~~`unified-minimal`~~ - Removed

**`cards-unified` is now the ONLY supported style.**

---

## Typography Hierarchy

| Element | Size | Weight | Notes |
|---------|------|--------|-------|
| Titles | `text-sm` (14px) | `font-bold` | Panel headers, section titles (whitespace-nowrap) |
| Subtitles | `text-[11px]` | normal | Secondary headers (whitespace-nowrap) |
| Labels/Metadata | `text-[10px]` | normal | Timestamps, field labels |
| Values/Body/Messages | `text-xs` (12px) or `text-[11px]` | normal or `font-medium` | Chat messages (text-xs), field values (text-[11px] font-medium) |
| Input placeholder | `text-xs` (12px) | normal | Chat input field |
| Footer status | `text-xs` (12px) | `font-medium` | "9/9 Captured", "Demo 9/10" |

---

## Header Specification

- **Height**: `h-[60px]` (fixed)
- **Background**: `bg-muted/30`
- **Shadow**: `shadow-[inset_0_-2px_4px_rgba(0,0,0,0.03)]` (inner bottom shadow)
- **Padding**: `px-2` or `px-3` (reduced to prevent text wrapping)
- **Text**: `whitespace-nowrap` on title text

### Header Layout (Chat Panel)
```
┌─────────────────────────────────────────────┐
│ [Icon Container]  Title + Subtitle  [Minimize] │
│                   [Avatar 58px]              │
│                   [Status Badge]             │
└─────────────────────────────────────────────┘
```

- **Icon Container**: `w-10 h-10`, solid agent **primary** color (NOT theme-aware glow), `rounded-lg`
- **Icon**: White, `w-5 h-5`, `strokeWidth={2}` (SmartCallIcon for Chat, ClipboardList for Context, Lightbulb for Insights)
- **Avatar**: `w-[58px] h-[58px]`, **NO colored border ring**
- **Minimize Button**: `Minimize2` icon (inward arrows), positioned top-right

### During Active Call
- **End Call Button**: Red `X` button, positioned top-left (replacing SmartCallButton)
- **Status Indicators**: Speaker/Status icon cycles through Speaking/Listening/Thinking states

---

## Footer Specification

- **Height**: `h-[56px]` (fixed)
- **Background**: `bg-muted/30`
- **Shadow**: `shadow-[inset_0_2px_4px_rgba(0,0,0,0.03)]` (inner top shadow)
- **Padding**: `px-3 py-2`

### Footer Content Pattern
```
┌─────────────────────────────────────────────┐
│ [●] 9/9 Captured              Goal Progress │
│ [========================================]  │
└─────────────────────────────────────────────┘
```

- **Status Dot**: `w-2 h-2 rounded-full`, agent primary color
- **Status Text**: `text-xs font-medium text-foreground` (e.g., "9/9 Captured")
- **Progress Bar**: `h-1 bg-muted rounded-full`, fill uses agent primary color

---

## Content Area

### Chat Messages (Bubble Style)
- **Container**: `bg-background border border-border/60 shadow-sm rounded-lg`
- **Padding**: `px-2 py-1.5`
- **Agent Messages** (left-aligned):
  - `borderLeftWidth: 3px`, `borderLeftColor: {agentColor}`
  - Small avatar with colored border: `w-6 h-6`, `border: 1.5px solid {agentColor}`
- **User Messages** (right-aligned):
  - `borderRightWidth: 3px`, `borderRightColor: #94a3b8` (or green `#22c55e` if agent is blue)

### Context Fields
- **Container**: `bg-background border border-border/60 shadow-sm rounded-lg p-2`
- **Icon**: `w-4 h-4`, agent primary color, `strokeWidth={1.5}`, NO background
- **Label**: `text-[10px] text-muted-foreground`, Title Case (e.g., "Full Name")
- **Value**: `text-[11px] text-foreground`

### Insight Cards
- **Same bubble style as context fields**
- **Icon container**: Agent primary color (NOT hardcoded yellow/gold)

---

## Welcome Message (Pre-Call State)

When no call is active, display a single agent message inviting the user to start:

```
Hi! I'm {AgentName}. Please tap the smart call button above ☝️ 
(by my picture) to start our conversation. I look forward to speaking with you!
```

- Uses standard agent message bubble styling
- Timestamp: "Just now"

---

## SmartCallButton (3D Pressable Effect)

- **Container**: Solid agent primary color, `rounded-lg`
- **Sizes**: xs (`w-9 h-9`), sm/md (`w-12 h-12`), lg (`w-14 h-14`)
- **Icon**: SmartCallIcon (Mic + Sparkles), white, 2px stroke
- **Icon Size**: xs (28px), sm/md (32px), lg (40px)
- **Icon Position**: `translate(-1px, 5px)` for visual centering

### 3D Depth Effect
- **Animation**: `smartcallDepthBob` at 3.5s cycle (slow breathing)
- **Keyframes**: translateY oscillates 0px → 3px → 0px, shadows shrink/grow in sync
- **Shadow Structure**:
  - Top highlight: `inset 0 2px 0 rgba(255,255,255,0.3)`
  - Bottom shadow: `inset 0 -3px 0 rgba(0,0,0,0.15)`
  - Side drop shadow: `color-mix(in srgb, {agentColor} 70%, black)` - 4px at rest, 1px at pressed
  - Ambient shadow: `rgba(0,0,0,0.25)` - 12px spread
- **Connected State**: No pulse animation
- **End Call State**: Red background (`#dc2626`), white X icon
- **showCallToAction**: `false` - NO floating "Tap to Start" badge

---

## 3D CTA Buttons (.btn-3d-press)

All primary CTA buttons site-wide use the `.btn-3d-press` CSS class for consistent 3D depth effect.

### CSS Variables
```css
--btn-color: hsl(var(--primary));           /* Button background color */
--btn-side-shadow: color-mix(in srgb, var(--btn-color) 70%, black);  /* Dark side shadow */
--btn-ambient-shadow: rgba(0,0,0,0.25);     /* Soft ambient glow */
```

### Animation
- **Name**: `btn3dDepthBob`
- **Duration**: 3.5s infinite ease-in-out
- **Effect**: Same depth-bob as SmartCallButton

### Usage
```tsx
<Button className="btn-3d-press">Start Trial</Button>
```

---

## Color Rules

- **All agent-colored elements** MUST use the agent's `primary_color` from database
- **Insight panel** icon/border/footer uses agent primary color (not hardcoded yellow)
- **User message accent**: Gray (`#94a3b8`) unless agent is blue (HSL 210), then green (`#22c55e`)

---

## Component Rollout Status

| Component | Status | Notes |
|-----------|--------|-------|
| `PanelStyleDemo.tsx` | ✅ Complete | North Star reference, cards-unified only |
| `DynamicConfiguratorShowcase.tsx` | ✅ Complete | Static demo |
| `FullAgentShowcaseCard.tsx` | ✅ Complete | Static showcase, panelStyle removed |
| `MiniChatWidgetCard.tsx` | ✅ Complete | Uses ChatPanel with previewMode |
| `ChatPanel.tsx` | ✅ Complete | cards-unified only, panelStyle removed |
| `DynamicContextPanel.tsx` | ✅ Complete | cards-unified only, panelStyle removed |
| `InsightPanel.tsx` | ✅ Complete | Unified styling |
| `InsightPanelInline.tsx` | ✅ Complete | Unified styling |
| CTA Buttons (site-wide) | ✅ Complete | .btn-3d-press applied |

---

## Database Persistence

All specifications are stored in `design_config` table:

| Category | Keys |
|----------|------|
| `cards-unified` | header-height, footer-height, avatar-size, typography-*, bubble-*, etc. |
| `smartcall-button` | button-sizes, icon-size, animation-*, shadow-*, etc. |
| `btn-3d-press` | animation-*, shadow-structure, css-variables, usage |

Query: `SELECT * FROM design_config WHERE category IN ('cards-unified', 'smartcall-button', 'btn-3d-press')`

---

## Mobile Considerations

- Preserve existing mobile functionality (swipe gestures, viewport handling)
- Maintain `previewMode` prop system for MiniChatWidgetCard
- Keep turn-taking indicators functional
- Respect locked-viewport architecture for PWA compatibility
