import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Convert hex color to HSL
 */
export function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const cleanHex = hex.replace('#', '');
  const r = parseInt(cleanHex.substring(0, 2), 16) / 255;
  const g = parseInt(cleanHex.substring(2, 4), 16) / 255;
  const b = parseInt(cleanHex.substring(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }

  return { h: h * 360, s: s * 100, l: l * 100 };
}

/**
 * Convert HSL to hex color
 */
export function hslToHex(h: number, s: number, l: number): string {
  s /= 100;
  l /= 100;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

/**
 * Generate color variants from a single brand color
 * @param brandColor - The selected hex color
 * @param autoOptimize - When true, generates optimized variants for light/dark modes
 *                       When false (default), uses exact color for all variants
 */
export function generateColorVariants(brandColor: string, autoOptimize: boolean = false): {
  primary: string;
  secondary: string;
  glow: string;
} {
  // When not optimizing, use the exact same color for all variants
  if (!autoOptimize) {
    return { 
      primary: brandColor, 
      secondary: brandColor, 
      glow: brandColor 
    };
  }

  // Auto-optimize: light mode = exact color, dark mode = brighter/more fluorescent version
  const hsl = hexToHsl(brandColor);
  
  // Primary stays the same
  const primary = brandColor;
  
  // Secondary (light mode): use the EXACT selected color - no darkening
  const secondary = brandColor;
  
  // Glow (dark mode): brighter, more fluorescent version of the SAME hue
  // Increase lightness by 15-25% and boost saturation slightly
  const glowLightness = Math.min(75, hsl.l + 20);
  const glowSaturation = Math.min(100, hsl.s + 5);
  const glow = hslToHex(hsl.h, glowSaturation, glowLightness);
  
  return { primary, secondary, glow };
}

/**
 * Calculate relative luminance of a hex color
 * Returns the optimal text color (black or white) for maximum contrast
 * Adjusted threshold favors white text on saturated accent colors
 */
export function getContrastTextColor(hexColor: string): string {
  const hex = hexColor.replace('#', '');
  const r = parseInt(hex.substring(0, 2), 16) / 255;
  const g = parseInt(hex.substring(2, 4), 16) / 255;
  const b = parseInt(hex.substring(4, 6), 16) / 255;
  
  const rLinear = r <= 0.03928 ? r / 12.92 : Math.pow((r + 0.055) / 1.055, 2.4);
  const gLinear = g <= 0.03928 ? g / 12.92 : Math.pow((g + 0.055) / 1.055, 2.4);
  const bLinear = b <= 0.03928 ? b / 12.92 : Math.pow((b + 0.055) / 1.055, 2.4);
  
  const luminance = 0.2126 * rLinear + 0.7152 * gLinear + 0.0722 * bLinear;
  // Higher threshold (0.4) means more colors will get white text
  // This looks better on saturated accent buttons
  return luminance > 0.4 ? '#000000' : '#ffffff';
}
