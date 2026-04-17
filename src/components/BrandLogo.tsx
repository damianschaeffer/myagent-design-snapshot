import { useState, useEffect } from "react";
import { useTheme } from "next-themes";

const PRIMARY_BLUE = "#2979FF";

const AGENT_COLORS = {
  blue: "hsl(217, 91%, 60%)",
  green: "hsl(160, 84%, 39%)",
  red: "hsl(0, 84%, 60%)",
  purple: "hsl(262, 83%, 58%)",
  orange: "hsl(21, 90%, 48%)",
  cyan: "hsl(188, 86%, 53%)",
};

// Blue-centric rotation: Blue (8s) → Color (4s) → Blue (8s)...
const COLOR_SEQUENCE: Array<{ color: string; durationMs: number }> = [
  { color: AGENT_COLORS.blue, durationMs: 8000 },
  { color: AGENT_COLORS.green, durationMs: 4000 },
  { color: AGENT_COLORS.blue, durationMs: 8000 },
  { color: AGENT_COLORS.red, durationMs: 4000 },
  { color: AGENT_COLORS.blue, durationMs: 8000 },
  { color: AGENT_COLORS.purple, durationMs: 4000 },
  { color: AGENT_COLORS.blue, durationMs: 8000 },
  { color: AGENT_COLORS.orange, durationMs: 4000 },
  { color: AGENT_COLORS.blue, durationMs: 8000 },
  { color: AGENT_COLORS.cyan, durationMs: 4000 },
];

const CROSSFADE_S = 0.75;

// North Star symbol path — four-point star (+20% size)
const NORTH_STAR_PATH = "M100 34 Q108 88 166 100 Q108 112 100 166 Q92 112 34 100 Q92 88 100 34Z";

interface BrandLogoProps {
  className?: string;
  /** Height in pixels — icon container is this height, text scales to match */
  height?: number;
  /** Enable color rotation on "My" text and icon */
  animate?: boolean;
}

/**
 * BrandLogo — Horizontal app icon + MyAgent wordmark in Poppins Bold.
 * Option C: 44px icon, 44px text (at default height=44).
 * Icon fills ~80% of container (20% padding).
 * When animate=true, "My" text and icon background cycle through agent colors.
 */
const BrandLogo = ({ className = "", height = 44, animate = false }: BrandLogoProps) => {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const agentColor = isDark ? "#ffffff" : "#0d0d1e";

  const [colorIndex, setColorIndex] = useState(0);
  const accentColor = animate ? COLOR_SEQUENCE[colorIndex].color : PRIMARY_BLUE;

  useEffect(() => {
    if (!animate) return;
    const duration = COLOR_SEQUENCE[colorIndex].durationMs;
    const timeout = setTimeout(() => {
      setColorIndex((prev) => (prev + 1) % COLOR_SEQUENCE.length);
    }, duration);
    return () => clearTimeout(timeout);
  }, [colorIndex, animate]);

  // Icon is 80% of container height (20% padding)
  const iconSize = Math.round(height * 0.8);
  const borderRadius = Math.round(height * 0.227); // ~10px at 44px

  const transition = animate ? `${CROSSFADE_S}s ease-in-out` : undefined;

  return (
    <span
      className={className}
      role="img"
      aria-label="MyAgent"
      style={{
        display: "inline-flex",
        alignItems: "center",
        height,
        gap: `${Math.round(height * 0.25)}px`,
      }}
    >
      {/* North Star icon in colored container */}
      <span
        style={{
          width: height,
          height: height,
          borderRadius,
          background: accentColor,
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          transition: animate ? `background ${transition}` : undefined,
        }}
      >
        <svg
          width={iconSize}
          height={iconSize}
          viewBox="24 24 152 152"
        >
          <path d={NORTH_STAR_PATH} fill="#ffffff" />
        </svg>
      </span>
      {/* MyAgent wordmark in Poppins Bold */}
      <span
        style={{
          fontFamily: "Poppins, sans-serif",
          fontWeight: 700,
          fontSize: height,
          lineHeight: 1,
          whiteSpace: "nowrap",
          letterSpacing: "-0.02em",
        }}
      >
        <span
          style={{
            color: accentColor,
            transition: animate ? `color ${transition}` : undefined,
          }}
        >
          My
        </span>
        <span style={{ color: agentColor }}>Agent</span>
      </span>
    </span>
  );
};

export default BrandLogo;
