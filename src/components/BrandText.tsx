import { useState, useEffect } from "react";
import { useTheme } from "next-themes";

const PRIMARY_BLUE = "#2979FF";

const HEADER_FOOTER_SEQUENCE: Array<{ color: string; durationMs: number }> = [
  { color: "hsl(217, 91%, 60%)", durationMs: 8000 },
  { color: "hsl(160, 84%, 39%)", durationMs: 4000 },
  { color: "hsl(217, 91%, 60%)", durationMs: 8000 },
  { color: "hsl(0, 84%, 60%)", durationMs: 4000 },
  { color: "hsl(217, 91%, 60%)", durationMs: 8000 },
  { color: "hsl(262, 83%, 58%)", durationMs: 4000 },
  { color: "hsl(217, 91%, 60%)", durationMs: 8000 },
  { color: "hsl(21, 90%, 48%)", durationMs: 4000 },
  { color: "hsl(217, 91%, 60%)", durationMs: 8000 },
  { color: "hsl(188, 86%, 53%)", durationMs: 4000 },
];

const CROSSFADE_S = 0.75;

interface BrandTextProps {
  className?: string;
  /** Enable color rotation on "My" */
  animate?: boolean;
  /** Custom color for static "My" (no animation) */
  myColor?: string;
  /** Custom color array for rotation (overrides default sequence) */
  colors?: string[];
  /** Interval in ms for custom color rotation (default 3500) */
  intervalMs?: number;
  /** Use the standard blue-centric header/footer timing pattern */
  useHeaderFooterPattern?: boolean;
  /** External reset trigger */
  resetTrigger?: number;
  /** Callback when color changes */
  onColorChange?: (color: string) => void;
}

/**
 * BrandText — Inline MyAgent wordmark in Poppins Bold, no icon.
 * Drop-in replacement for InlineTextLogo and inline RotatingColorLogo.
 * Scales with font-size of parent via className.
 */
const BrandText = ({
  className = "",
  animate = false,
  myColor,
  colors,
  intervalMs = 3500,
  useHeaderFooterPattern = false,
  resetTrigger,
  onColorChange,
}: BrandTextProps) => {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const agentColor = isDark ? "#ffffff" : "#0d0d1e";

  const [colorIndex, setColorIndex] = useState(0);

  const isAnimating = animate || useHeaderFooterPattern || (colors && colors.length > 1);

  const sequence = useHeaderFooterPattern
    ? HEADER_FOOTER_SEQUENCE
    : colors
      ? colors.map((c) => ({ color: c, durationMs: intervalMs }))
      : HEADER_FOOTER_SEQUENCE;

  const currentColor = isAnimating
    ? sequence[colorIndex % sequence.length].color
    : myColor || PRIMARY_BLUE;

  useEffect(() => {
    if (resetTrigger !== undefined && resetTrigger > 0) {
      setColorIndex(0);
    }
  }, [resetTrigger]);

  useEffect(() => {
    if (!isAnimating) return;
    const duration = sequence[colorIndex % sequence.length].durationMs;
    const timeout = setTimeout(() => {
      setColorIndex((prev) => (prev + 1) % sequence.length);
    }, duration);
    return () => clearTimeout(timeout);
  }, [colorIndex, isAnimating, sequence]);

  useEffect(() => {
    onColorChange?.(currentColor);
  }, [currentColor, onColorChange]);

  return (
    <span
      className={`inline-flex items-baseline whitespace-nowrap font-bold ${className}`}
      style={{
        fontFamily: "Poppins, sans-serif",
        lineHeight: 1,
      }}
    >
      <span
        style={{
          color: currentColor,
          transition: isAnimating ? `color ${CROSSFADE_S}s ease-in-out` : undefined,
        }}
      >
        My
      </span>
      <span style={{ color: agentColor }}>Agent</span>
    </span>
  );
};

export default BrandText;
