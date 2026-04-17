import { useState, useRef, useEffect, useCallback } from "react";
import { generateColorVariants } from "@/lib/utils";
import { Sun, Moon, Sparkles, ChevronDown, ChevronUp } from "lucide-react";
import { useTheme } from "next-themes";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface ColorSpectrumSliderProps {
  value: string;
  onChange: (color: string, variants: { primary: string; secondary: string; glow: string }) => void;
}

function hsvToHex(h: number, s: number, v: number): string {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; }
  else if (h < 120) { r = x; g = c; }
  else if (h < 180) { g = c; b = x; }
  else if (h < 240) { g = x; b = c; }
  else if (h < 300) { r = x; b = c; }
  else { r = c; b = x; }
  const toHex = (n: number) => Math.round((n + m) * 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

function hexToHsv(hex: string): [number, number, number] {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = 60 * (((g - b) / d) % 6);
    else if (max === g) h = 60 * ((b - r) / d + 2);
    else h = 60 * ((r - g) / d + 4);
  }
  if (h < 0) h += 360;
  const s = max === 0 ? 0 : d / max;
  return [h, s, max];
}

function isValidHex(hex: string): boolean {
  return /^#([A-Fa-f0-9]{6})$/.test(hex);
}

const ColorSpectrumSlider = ({ value, onChange }: ColorSpectrumSliderProps) => {
  const [expanded, setExpanded] = useState(false);
  const [autoOptimize, setAutoOptimize] = useState(true);
  const [hexInput, setHexInput] = useState(value || "#2563EB");
  const { theme, setTheme } = useTheme();

  const [hue, setHue] = useState(0);
  const [sat, setSat] = useState(1);
  const [val, setVal] = useState(0.92);

  const areaRef = useRef<HTMLDivElement>(null);
  const hueRef = useRef<HTMLDivElement>(null);
  const [draggingArea, setDraggingArea] = useState(false);
  const [draggingHue, setDraggingHue] = useState(false);

  useEffect(() => {
    if (value && isValidHex(value)) {
      setHexInput(value);
      const [h, s, v] = hexToHsv(value);
      setHue(h); setSat(s); setVal(v);
    }
  }, []);

  const emitColor = useCallback((hex: string) => {
    setHexInput(hex);
    const variants = generateColorVariants(hex, autoOptimize);
    onChange(hex, variants);
  }, [autoOptimize, onChange]);

  const handleAreaInteraction = useCallback((clientX: number, clientY: number) => {
    if (!areaRef.current) return;
    const rect = areaRef.current.getBoundingClientRect();
    const s = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const v = Math.max(0, Math.min(1, 1 - (clientY - rect.top) / rect.height));
    setSat(s); setVal(v);
    emitColor(hsvToHex(hue, s, v));
  }, [hue, emitColor]);

  const handleHueInteraction = useCallback((clientX: number) => {
    if (!hueRef.current) return;
    const rect = hueRef.current.getBoundingClientRect();
    const h = Math.max(0, Math.min(360, (clientX - rect.left) / rect.width * 360));
    setHue(h);
    emitColor(hsvToHex(h, sat, val));
  }, [sat, val, emitColor]);

  useEffect(() => {
    const onMove = (e: MouseEvent | TouchEvent) => {
      const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
      const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
      if (draggingArea) handleAreaInteraction(clientX, clientY);
      if (draggingHue) handleHueInteraction(clientX);
    };
    const onEnd = () => { setDraggingArea(false); setDraggingHue(false); };
    if (draggingArea || draggingHue) {
      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onEnd);
      window.addEventListener("touchmove", onMove);
      window.addEventListener("touchend", onEnd);
    }
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onEnd);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
    };
  }, [draggingArea, draggingHue, handleAreaInteraction, handleHueInteraction]);

  useEffect(() => {
    if (isValidHex(hexInput)) {
      const variants = generateColorVariants(hexInput, autoOptimize);
      onChange(hexInput, variants);
    }
  }, [autoOptimize]);

  const handleHexInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let v = e.target.value;
    if (v && !v.startsWith('#')) v = '#' + v;
    setHexInput(v.toUpperCase());
    if (isValidHex(v)) {
      const [h, s, br] = hexToHsv(v);
      setHue(h); setSat(s); setVal(br);
      const variants = generateColorVariants(v, autoOptimize);
      onChange(v, variants);
    }
  };

  const currentColor = isValidHex(hexInput) ? hexInput : hsvToHex(hue, sat, val);
  const variants = generateColorVariants(currentColor, autoOptimize);
  const pureHueHex = hsvToHex(hue, 1, 1);

  return (
    <div className="w-full space-y-3">
      {/* Hue strip — always visible as a teaser / quick pick */}
      <div className="space-y-1.5">
        <span className="text-[10px] sm:text-xs font-medium text-muted-foreground">
          Slide to select hue — tap area below for full control
        </span>
        <div
          ref={hueRef}
          className="relative w-full h-7 rounded-lg cursor-pointer touch-none select-none overflow-hidden border border-border"
          style={{
            background: 'linear-gradient(to right, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%)',
          }}
          onMouseDown={(e) => { setDraggingHue(true); handleHueInteraction(e.clientX); }}
          onTouchStart={(e) => { setDraggingHue(true); handleHueInteraction(e.touches[0].clientX); }}
        >
          <div
            className="absolute top-1/2 -translate-y-1/2 w-3.5 h-9 rounded-sm border-2 border-white pointer-events-none"
            style={{
              left: `calc(${(hue / 360) * 100}% - 7px)`,
              backgroundColor: pureHueHex,
              boxShadow: `0 0 0 1px rgba(0,0,0,0.3), 0 2px 4px rgba(0,0,0,0.25)`,
            }}
          />
        </div>
      </div>

      {/* Controls row */}
      <div className="flex flex-wrap items-center gap-2">
        <div
          className="w-7 h-7 rounded-md border border-border shadow-sm flex-shrink-0"
          style={{ backgroundColor: currentColor }}
        />
        <div className="flex flex-col gap-0.5">
          <span className="text-[10px] font-medium text-muted-foreground">Hex</span>
          <Input
            type="text"
            value={hexInput}
            onChange={handleHexInputChange}
            placeholder="#000000"
            className={cn(
              "h-7 w-24 text-xs font-mono px-2",
              isValidHex(hexInput) ? 'border-border' : 'border-destructive'
            )}
          />
        </div>

        <div className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-muted border border-border">
          <Sparkles className={cn("w-3 h-3", autoOptimize ? "text-yellow-500" : "text-muted-foreground")} />
          <Label htmlFor="auto-optimize" className="text-[10px] sm:text-xs cursor-pointer text-muted-foreground">Auto</Label>
          <Switch
            id="auto-optimize"
            checked={autoOptimize}
            onCheckedChange={setAutoOptimize}
            className="scale-75 data-[state=checked]:bg-gradient-to-r data-[state=checked]:from-yellow-500 data-[state=checked]:to-orange-500"
          />
        </div>

        <button
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          className="flex items-center gap-1 px-2 py-1.5 rounded-lg transition-colors bg-muted border border-border text-muted-foreground hover:text-foreground"
        >
          {theme === "dark" ? (
            <><Sun className="w-3.5 h-3.5 text-yellow-500" /><span className="text-xs">Light</span></>
          ) : (
            <><Moon className="w-3.5 h-3.5 text-blue-500" /><span className="text-xs">Dark</span></>
          )}
        </button>

        {/* Expand/collapse full picker */}
        <button
          onClick={() => setExpanded(!expanded)}
          className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-muted border border-border text-muted-foreground hover:text-foreground transition-colors ml-auto"
        >
          <span className="text-[10px] sm:text-xs">{expanded ? 'Less' : 'More Colors'}</span>
          {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Expandable saturation/brightness area */}
      <div
        className={cn(
          "overflow-hidden transition-all duration-300 ease-in-out",
          expanded ? "max-h-[300px] opacity-100" : "max-h-0 opacity-0"
        )}
      >
        <div
          ref={areaRef}
          className="relative w-full aspect-[2/1] rounded-lg cursor-crosshair touch-none select-none overflow-hidden border border-border"
          style={{
            background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, ${pureHueHex})`,
          }}
          onMouseDown={(e) => { setDraggingArea(true); handleAreaInteraction(e.clientX, e.clientY); }}
          onTouchStart={(e) => { setDraggingArea(true); handleAreaInteraction(e.touches[0].clientX, e.touches[0].clientY); }}
        >
          <div
            className="absolute w-4 h-4 rounded-full border-2 border-white pointer-events-none"
            style={{
              left: `calc(${sat * 100}% - 8px)`,
              top: `calc(${(1 - val) * 100}% - 8px)`,
              backgroundColor: currentColor,
              boxShadow: `0 0 0 1px rgba(0,0,0,0.3), 0 2px 6px rgba(0,0,0,0.3)`,
            }}
          />
        </div>
      </div>

      {/* Variant preview */}
      {autoOptimize && (
        <div className="flex items-center gap-3 px-2 py-1.5 rounded-lg bg-muted/30 border border-border/30">
          <span className="text-[10px] text-muted-foreground">Variants:</span>
          <div className="flex items-center gap-1.5">
            <div className="w-5 h-5 rounded border border-border/50" style={{ backgroundColor: variants.secondary }} />
            <span className="text-[10px] text-muted-foreground">Light</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-5 h-5 rounded border border-border/50" style={{ backgroundColor: variants.glow }} />
            <span className="text-[10px] text-muted-foreground">Dark</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default ColorSpectrumSlider;
