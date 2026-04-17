import * as React from "react";
import * as SliderPrimitive from "@radix-ui/react-slider";

import { cn } from "@/lib/utils";

interface SliderProps extends React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root> {
  variant?: "primary" | "green";
}

const Slider = React.forwardRef<
  React.ElementRef<typeof SliderPrimitive.Root>,
  SliderProps
>(({ className, variant = "primary", ...props }, ref) => {
  const isGreen = variant === "green";
  
  return (
    <SliderPrimitive.Root
      ref={ref}
      className={cn("relative flex w-full touch-none select-none items-center", className)}
      {...props}
    >
      <SliderPrimitive.Track className="relative h-3 w-full grow overflow-hidden rounded-full bg-muted-foreground/20 dark:bg-muted-foreground/30">
        <SliderPrimitive.Range 
          className={cn(
            "absolute h-full",
            isGreen 
              ? "bg-gradient-to-r from-green-500 via-green-500 to-green-500/80" 
              : "bg-gradient-to-r from-primary via-primary to-primary/80"
          )} 
        />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb 
        className={cn(
          "block h-6 w-6 rounded-full border-2 bg-background ring-offset-background transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 hover:scale-110 hover:animate-pulse-glow disabled:pointer-events-none disabled:opacity-50 cursor-grab active:cursor-grabbing active:scale-95",
          isGreen 
            ? "border-green-500 shadow-lg shadow-green-500/30 hover:shadow-xl hover:shadow-green-500/50" 
            : "border-primary shadow-lg shadow-primary/30 hover:shadow-xl hover:shadow-primary/50"
        )} 
      />
    </SliderPrimitive.Root>
  );
});
Slider.displayName = SliderPrimitive.Root.displayName;

export { Slider };
