import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary text-primary-foreground hover:bg-primary/80",
        secondary: "border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80",
        destructive: "border-transparent bg-destructive text-destructive-foreground hover:bg-destructive/80",
        outline: "text-foreground",
        // Vibrant Gemini-inspired variants
        success: "border-transparent bg-[#00FF66] text-black hover:bg-[#00FF66]/80",
        warning: "border-transparent bg-[#FFAA00] text-black hover:bg-[#FFAA00]/80",
        info: "border-transparent bg-[#00BFFF] text-black hover:bg-[#00BFFF]/80",
        cyan: "border-transparent bg-[#00FFFF] text-black hover:bg-[#00FFFF]/80",
        purple: "border-transparent bg-[#9933FF] text-white hover:bg-[#9933FF]/80",
        pink: "border-transparent bg-[#FF33AA] text-white hover:bg-[#FF33AA]/80",
        lime: "border-transparent bg-[#AAFF00] text-black hover:bg-[#AAFF00]/80",
        orange: "border-transparent bg-[#FF6600] text-white hover:bg-[#FF6600]/80",
        featured: "border-transparent bg-gradient-to-r from-[#FFAA00] to-[#FF6600] text-white",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
