import { useTheme } from "next-themes";

// North Star — four-point star (+20% size)
const NORTH_STAR_PATH = "M100 34 Q108 88 166 100 Q108 112 100 166 Q92 112 34 100 Q92 88 100 34Z";

interface BrandSymbolProps {
  className?: string;
  /** Size in pixels (square) */
  size?: number;
  /** Force a specific color instead of theme-aware behavior */
  color?: string;
}

/**
 * BrandSymbol — North Star icon
 * Theme-aware: blue on light backgrounds, white on dark.
 */
const BrandSymbol = ({ className = "", size = 80, color }: BrandSymbolProps) => {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const fill = color || (isDark ? "#ffffff" : "#2979FF");

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 200 200"
      className={className}
      role="img"
      aria-label="MyAgent symbol"
    >
      <path d={NORTH_STAR_PATH} fill={fill} />
    </svg>
  );
};

export default BrandSymbol;
