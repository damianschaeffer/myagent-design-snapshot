import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import sparkleLightMode from "@/assets/gemini-sparkle-light.png";
import sparkleDarkMode from "@/assets/gemini-sparkle-dark.png";
import sparkleColorLight from "@/assets/gemini-sparkle-color-light.png";
import sparkleColorDark from "@/assets/gemini-sparkle-color-dark.png";

const LogoExport = () => {
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  // Conic gradient matching the Gemini sparkle colors
  const pillGradientDark = "conic-gradient(from 180deg, #00ffff 0deg, #00ffff 60deg, #00ff00 120deg, #ffff00 150deg, #ff8800 180deg, #ff0000 210deg, #ff00ff 270deg, #ff00ff 300deg, #00ffff 360deg)";
  const pillGradientLight = "conic-gradient(from 180deg, #00ccff 0deg, #00ddff 60deg, #00ff66 120deg, #ffdd00 150deg, #ff9900 180deg, #ff4466 210deg, #ff44ff 270deg, #cc66ff 300deg, #00ccff 360deg)";

  const pillBorderColor = isDark ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.5)";
  const textStrokeColor = isDark ? "rgba(255,255,255,0.4)" : "rgba(0,0,0,0.3)";

  const logoVariants = [
    {
      name: "Conic Gradient Pill",
      filename: `conic-gradient-pill-${isDark ? 'dark' : 'light'}`,
      pillBg: isDark ? pillGradientDark : pillGradientLight,
      myColor: isDark ? "#0a0a0a" : "#ffffff",
      agentColor: isDark ? "#ffffff" : "#0a0a0a",
      sparkle: isDark ? sparkleColorDark : sparkleColorLight,
      pillBorder: `1px solid ${pillBorderColor}`,
      textStroke: `1px ${textStrokeColor}`,
    },
    {
      name: "White/Black Static Pill",
      filename: `static-pill-${isDark ? 'dark' : 'light'}`,
      pillBg: isDark ? "#ffffff" : "#000000",
      myColor: isDark ? "#0a0a0a" : "#ffffff",
      agentColor: isDark ? "#ffffff" : "#0a0a0a",
      sparkle: isDark ? sparkleDarkMode : sparkleLightMode,
      pillBorder: "none",
      textStroke: "none",
    },
    {
      name: "Color Rotating Pill",
      filename: `rotating-pill-${isDark ? 'dark' : 'light'}`,
      pillBg: isDark ? "#ffffff" : "#000000",
      myColor: isDark ? "#0a0a0a" : "#ffffff",
      agentColor: isDark ? "#ffffff" : "#0a0a0a",
      sparkle: isDark ? sparkleDarkMode : sparkleLightMode,
      pillBorder: "none",
      textStroke: "none",
      animated: true,
    },
  ];

  return (
    <div className="min-h-screen bg-background py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">Logo Export</h1>
          <div className="flex gap-2">
            <Button
              variant={!isDark ? "default" : "outline"}
              size="sm"
              onClick={() => setTheme("light")}
            >
              Light
            </Button>
            <Button
              variant={isDark ? "default" : "outline"}
              size="sm"
              onClick={() => setTheme("dark")}
            >
              Dark
            </Button>
          </div>
        </div>
        
        <p className="text-muted-foreground text-sm mb-8">
          Right-click each logo → "Save image as" or use browser DevTools to export as PNG.
          Toggle light/dark to export both versions.
        </p>

        <div className="grid gap-8">
          {logoVariants.map((variant, index) => (
            <div
              key={index}
              className="border border-border rounded-xl overflow-hidden"
            >
              <div className="px-4 py-2 bg-muted/30 border-b border-border flex justify-between items-center">
                <span className="text-sm font-medium">{variant.name}</span>
                <span className="text-xs text-muted-foreground">{variant.filename}.png</span>
              </div>
              
              {/* Export Container - Fixed size for consistent exports */}
              <div 
                id={variant.filename}
                className="flex items-center justify-center p-8"
                style={{ backgroundColor: isDark ? '#0a0a0a' : '#ffffff' }}
              >
                <div className="relative flex items-center h-[52px] gap-0">
                  {/* My Pill */}
                  <span 
                    className={`px-0.5 pt-2.5 pb-1.5 rounded-full ${variant.animated ? 'animate-hue-rotate-bg' : ''}`}
                    style={{
                      background: variant.pillBg,
                      border: variant.pillBorder,
                    }}
                  >
                    <span 
                      className="font-poppins font-bold text-[26px] leading-none select-none"
                      style={{
                        color: variant.myColor,
                        WebkitTextStroke: variant.textStroke !== 'none' ? variant.textStroke : undefined,
                        textShadow: variant.textStroke !== 'none' ? `0 0 2px ${textStrokeColor}` : undefined,
                      }}
                    >
                      My
                    </span>
                  </span>
                  
                  {/* Agent */}
                  <span 
                    className="font-poppins font-bold text-[32px] leading-none select-none ml-[3px]"
                    style={{ color: variant.agentColor }}
                  >
                    Agent
                  </span>
                  
                  {/* Sparkle */}
                  <img
                    src={variant.sparkle}
                    alt=""
                    className="absolute w-[18px] h-[18px] -top-[1px] right-[-14px]"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 p-4 bg-muted/30 rounded-lg">
          <h3 className="font-medium mb-2">Export Instructions:</h3>
          <ol className="text-sm text-muted-foreground space-y-1 list-decimal list-inside">
            <li>Toggle to Light mode, screenshot/export all 3 variants</li>
            <li>Toggle to Dark mode, screenshot/export all 3 variants</li>
            <li>Use browser DevTools (F12) → select element → right-click → "Capture node screenshot"</li>
          </ol>
        </div>
      </div>
    </div>
  );
};

export default LogoExport;
