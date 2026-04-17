import { useTheme } from "next-themes";
import { Sun, Moon } from "lucide-react";
import { Button } from "@/components/ui/button";
import sparkleLightMode from "@/assets/gemini-sparkle-light.png";
import sparkleDarkMode from "@/assets/gemini-sparkle-dark.png";
import sparkleColorLight from "@/assets/gemini-sparkle-color-light.png";
import sparkleColorDark from "@/assets/gemini-sparkle-color-dark.png";
import BrandText from "@/components/BrandText";
const LogoStyleDemo = () => {
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const sparkle = isDark ? sparkleDarkMode : sparkleLightMode;
  const sparkleColor = isDark ? sparkleColorDark : sparkleColorLight;
  const agentColor = isDark ? "#ffffff" : "#0a0a0a";
  // Inverse pill: text matches opposite of theme
  const inversePillText = isDark ? "#0a0a0a" : "#ffffff";
  const pillBorderColor = isDark ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.5)";
  const textStrokeColor = isDark ? "rgba(255,255,255,0.4)" : "rgba(0,0,0,0.3)";
  
  // Conic gradient matching the Gemini sparkle colors
  const pillGradientDark = "conic-gradient(from 180deg, #00ffff 0deg, #00ffff 60deg, #00ff00 120deg, #ffff00 150deg, #ff8800 180deg, #ff0000 210deg, #ff00ff 270deg, #ff00ff 300deg, #00ffff 360deg)";
  const pillGradientLight = "conic-gradient(from 180deg, #00ccff 0deg, #00ddff 60deg, #00ff66 120deg, #ffdd00 150deg, #ff9900 180deg, #ff4466 210deg, #ff44ff 270deg, #cc66ff 300deg, #00ccff 360deg)";

  const variations = [
    {
      name: "Static Primary Blue",
      myStyle: "text-primary",
      myWrapper: "",
      inverse: false,
      noGap: true,
    },
    {
      name: "Current (No Box)",
      myStyle: "animate-hue-rotate",
      myWrapper: "",
      inverse: false,
    },
    {
      name: "Inverse Pill (Static)",
      myStyle: "",
      myWrapper: "px-0.5 pt-2.5 pb-1.5 rounded-full",
      inverse: true,
      textColor: inversePillText,
      useColorSparkle: true,
      useGradientBg: true,
      usePillBorder: true,
      useTextStroke: true,
    },
    {
      name: "Inverse Rounded Box",
      myStyle: "",
      myWrapper: "animate-hue-rotate-bg px-2 py-0.5 rounded-md",
      inverse: true,
    },
    {
      name: "Subtle Pill",
      myStyle: "animate-hue-rotate",
      myWrapper: "bg-current/10 px-2 py-0.5 rounded-full",
      inverse: false,
    },
    {
      name: "Frosted Glass Pill",
      myStyle: "animate-hue-rotate",
      myWrapper: "backdrop-blur-sm bg-white/10 dark:bg-white/5 px-2.5 py-1 rounded-full border border-white/20",
      inverse: false,
    },
    {
      name: "Color-Matched Border",
      myStyle: "animate-hue-rotate",
      myWrapper: "border-2 border-current px-2 py-0.5 rounded-md",
      inverse: false,
    },
    {
      name: "Glow Pill",
      myStyle: "animate-hue-rotate drop-shadow-[0_0_8px_currentColor]",
      myWrapper: "bg-current/5 px-2 py-0.5 rounded-full",
      inverse: false,
    },
    {
      name: "Underline Accent",
      myStyle: "animate-hue-rotate border-b-2 border-current pb-0.5",
      myWrapper: "",
      inverse: false,
    },
  ];

  return (
    <div className="min-h-screen bg-background py-16 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-3xl font-bold">Logo Style Variations</h1>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setTheme(isDark ? "light" : "dark")}
          >
            {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </Button>
        </div>
        <p className="text-muted-foreground text-center mb-12">
          Each variation maintains the hue-rotate animation on "My"
        </p>

        <div className="grid gap-8 md:grid-cols-2">
          {variations.map((variant, index) => (
            <div
              key={index}
              className="bg-card border border-border rounded-xl p-8 flex flex-col items-center gap-4"
            >
              <span className="text-sm text-muted-foreground font-medium">
                {variant.name}
              </span>
              
              {/* Logo Preview */}
              <div className="relative flex items-center h-[52px] gap-0">
                {variant.myWrapper ? (
                  <span 
                    className={variant.myWrapper}
                    style={{
                      ...(variant.useGradientBg ? { background: isDark ? pillGradientDark : pillGradientLight } : {}),
                      ...(variant.usePillBorder ? { border: `1px solid ${pillBorderColor}` } : {})
                    }}
                  >
                    <span 
                      className={`font-poppins font-bold text-[32px] leading-none select-none ${variant.myStyle}`}
                      style={{
                        ...(variant.inverse ? { color: variant.textColor } : {}),
                        ...(variant.useTextStroke ? { 
                          WebkitTextStroke: `1px ${textStrokeColor}`,
                          textShadow: `0 0 2px ${textStrokeColor}`
                        } : {})
                      }}
                    >
                      My
                    </span>
                  </span>
                ) : (
                  <span className={`font-poppins font-bold text-[32px] leading-none select-none ${variant.myStyle}`}>
                    My
                  </span>
                )}
                
                <span 
                  className={`font-poppins font-bold text-[32px] leading-none select-none ${variant.noGap ? '' : 'ml-[3px]'}`}
                  style={{ color: agentColor }}
                >
                  Agent
                </span>
                
                <img
                  src={variant.useColorSparkle ? sparkleColor : sparkle}
                  alt=""
                  className="absolute w-[18px] h-[18px] -top-[1px] right-[-14px]"
                />
              </div>
            </div>
          ))}
        </div>

        {/* Inline Text Logo Test Section */}
        <div className="mt-16 bg-card border border-border rounded-xl p-8">
          <h2 className="text-2xl font-bold mb-2 text-center">Inline Text Logo Test</h2>
          <p className="text-muted-foreground text-center mb-8">
            Testing sparkle scaling at different font sizes
          </p>
          
          <div className="space-y-8">
            {/* Small - 16px */}
            <div className="border-b border-border pb-6">
              <span className="text-xs text-muted-foreground block mb-2">Small (16px)</span>
              <p className="text-[16px] leading-relaxed">
                Experience the future of AI with <BrandText className="text-[16px]" /> — your intelligent assistant that feels human.
              </p>
            </div>
            
            {/* Medium - 24px */}
            <div className="border-b border-border pb-6">
              <span className="text-xs text-muted-foreground block mb-2">Medium (24px)</span>
              <p className="text-[24px] leading-relaxed">
                Experience the future of AI with <BrandText className="text-[24px]" /> — your intelligent assistant.
              </p>
            </div>
            
            {/* Large - 36px */}
            <div>
              <span className="text-xs text-muted-foreground block mb-2">Large (36px)</span>
              <p className="text-[36px] leading-relaxed">
                Welcome to <BrandText className="text-[36px]" /> today!
              </p>
            </div>
          </div>
        </div>

        {/* Dark/Light comparison section */}
        <div className="mt-16 text-center">
          <p className="text-muted-foreground">
            Toggle dark/light mode in the header to see how each variation adapts
          </p>
        </div>
      </div>
    </div>
  );
};

export default LogoStyleDemo;
