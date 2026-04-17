import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowRight, MessageCircle, Sparkles } from "lucide-react";
import BrandName from "@/components/BrandName";

interface PricingCTAProps {
  onStartTrial: () => void;
  onContactSales: () => void;
}

export const PricingCTA = ({ onStartTrial, onContactSales }: PricingCTAProps) => {
  return (
    <section className="px-4 py-16 md:py-24">
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/20 via-primary/10 to-background border border-primary/20 p-8 md:p-12 text-center"
        >
          {/* Background decoration */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-3xl" />
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl" />
          </div>

          <div className="relative z-10">
            <Sparkles className="w-12 h-12 text-primary mx-auto mb-6" />
            
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              <span className="text-foreground">Ready to Start Your </span>
              <span className="gradient-text">Relationship Journey</span>
              <span className="text-foreground">?</span>
            </h2>

            <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
              Whether you're looking to never miss a call again, or need a full business 
              operating system—<BrandName className="text-[1em]" /> grows with you at your pace.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Button
                className="inline-flex items-center gap-2 btn-gradient px-3 py-1.5 rounded-lg text-base font-semibold group hover:opacity-90 hover:shadow-lg transition-all"
                onClick={onStartTrial}
              >
                Start Your Free 14-Day Trial
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Button>

              <Button
                variant="outline"
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-base font-semibold group"
                onClick={onContactSales}
              >
                <MessageCircle className="w-4 h-4" />
                Talk to Our Team
              </Button>
            </div>

            <p className="text-sm text-muted-foreground mt-6">
              No credit card required • Cancel anytime • No long-term contracts
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default PricingCTA;
