import { motion } from "framer-motion";
import BrandName from "@/components/BrandName";

interface PricingHeaderProps {
  onScrollToPlan: (planId: string) => void;
}

export const PricingHeader = ({ onScrollToPlan }: PricingHeaderProps) => {
  return (
    <section className="pt-24 pb-8 md:pt-32 md:pb-12 px-4">
      <div className="max-w-4xl mx-auto text-center">
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-4xl md:text-5xl lg:text-6xl font-bold gradient-text mb-6 leading-relaxed"
        >
          Your Relationship Journey
        </motion.h1>
        
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.6 }}
          className="text-lg md:text-xl text-muted-foreground max-w-3xl mx-auto mb-4"
        >
          Just like any great relationship, your <BrandName className="text-[1em]" /> journey starts simple and grows naturally. 
          Begin with Coffee Date—no commitment, just getting to know each other.
        </motion.p>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.6 }}
          className="text-sm text-muted-foreground/80 max-w-2xl mx-auto"
        >
          Every relationship tier unlocks new services as trust builds. Move up when you're ready—never before.
        </motion.p>
      </div>
    </section>
  );
};

export default PricingHeader;
