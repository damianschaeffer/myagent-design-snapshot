import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, ArrowRight, Shield, Clock, CreditCard, Volume2, Gift, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LeadCaptureModal } from '@/components/LeadCaptureModal';
import { TrialSignupModal } from '@/components/TrialSignupModal';

// Canonical business green color - matches "Run My Business" card exactly
const BUSINESS_GREEN = '#10B981';

export const TrialCTASection = () => {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isTrialModalOpen, setIsTrialModalOpen] = useState(false);

  const scrollToAgents = () => {
    // Store context for business track
    sessionStorage.setItem('agentContext', JSON.stringify({ track: 'business', tier: 'going-steady' }));
    document.getElementById('agents')?.scrollIntoView({ behavior: 'smooth' });
    setTimeout(() => window.dispatchEvent(new CustomEvent('highlight-agents', { detail: { track: 'business', tier: 'going-steady' } })), 400);
  };

  {/* v2.8: Assessment section hidden - to be re-enabled with real example assessment later 
  
  ORIGINAL SECTION: "Get My Free Business Assessment" card
  - This entire section was hidden as part of the strategic pivot to:
    1. Let Solutions agents handle "feel the magic" demos
    2. Let Featured agents focus on selling/closing/onboarding
    3. Deliver assessment as a trial-period value-add, not first-call promise
  
  The component still exports TrialCTASection but returns null to preserve import structure.
  The StartTrialButton export is still available for use elsewhere.
  */}
  
  return null;

  /* HIDDEN SECTION - DO NOT DELETE
  return (
    <>
      <section className="relative px-4 py-16 md:py-24 overflow-hidden bg-background">
        <div className="max-w-4xl mx-auto relative z-10">
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.6 }}
            whileHover={{
              y: -4,
              transition: { duration: 0.3 }
            }}
            className="bg-card border border-border rounded-xl shadow-md hover:shadow-xl transition-shadow duration-300 p-8 md:p-10"
            style={{ borderTop: `4px solid ${BUSINESS_GREEN}` }}
          >
            <div className="text-center">
              <motion.span
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4 }}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium mb-4"
                style={{ 
                  backgroundColor: `${BUSINESS_GREEN}15`,
                  color: BUSINESS_GREEN,
                  border: `1px solid ${BUSINESS_GREEN}30`
                }}
              >
                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
                For Business Owners
              </motion.span>

              <div 
                className="w-12 h-12 rounded-lg flex items-center justify-center mx-auto mb-4"
                style={{ backgroundColor: BUSINESS_GREEN }}
              >
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
              </div>

              <motion.h2 
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.1, duration: 0.5 }}
                className="text-2xl md:text-3xl lg:text-4xl font-bold mb-4 leading-tight text-foreground"
              >
                Get My Free{' '}
                <br className="hidden md:block" />
                Business Assessment
              </motion.h2>

              <motion.p 
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2, duration: 0.5 }}
                className="text-base md:text-lg text-muted-foreground mb-6 max-w-2xl mx-auto"
              >
                We'll only suggest growing the relationship if your free plan shows clear, measurable ROI.
              </motion.p>
              
              <motion.ul
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.25, duration: 0.5 }}
                className="text-left text-sm md:text-base text-muted-foreground mb-8 max-w-md mx-auto space-y-2"
              >
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 mt-0.5 shrink-0" style={{ color: BUSINESS_GREEN }} />
                  <span>We do the initial work for free.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 mt-0.5 shrink-0" style={{ color: BUSINESS_GREEN }} />
                  <span>You see the result and decide if it's worth more.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 mt-0.5 shrink-0" style={{ color: BUSINESS_GREEN }} />
                  <span>If not, you keep the result—no obligation.</span>
                </li>
              </motion.ul>

            </div>
          </motion.div>

          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.4, duration: 0.6 }}
            className="flex flex-wrap justify-center gap-x-6 gap-y-3 text-sm md:text-base mt-8"
          >
            <div className="flex items-center gap-2 text-muted-foreground">
              <Gift className="w-4 h-4 text-primary shrink-0" />
              <span>No Setup Fees</span>
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <Clock className="w-4 h-4 text-primary shrink-0" />
              <span>14-Day Free Trial</span>
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <CreditCard className="w-4 h-4 text-primary shrink-0" />
              <span>No Credit Card Required</span>
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <Check className="w-4 h-4 text-primary shrink-0" />
              <span>Cancel Anytime</span>
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <Shield className="w-4 h-4 text-primary shrink-0" />
              <span>Your Data Stays Yours</span>
            </div>
          </motion.div>
        </div>
      </section>

      <LeadCaptureModal open={isFormOpen} onOpenChange={setIsFormOpen} />
      <TrialSignupModal open={isTrialModalOpen} onOpenChange={setIsTrialModalOpen} />
    </>
  );
  END HIDDEN SECTION */
};

// Reusable Trial CTA Button - can be used from multiple trigger points
interface StartTrialButtonProps {
  className?: string;
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'default' | 'sm' | 'lg';
  children?: React.ReactNode;
}

export const StartTrialButton = ({ 
  className = '', 
  variant = 'default',
  size = 'default',
  children 
}: StartTrialButtonProps) => {
  const [isOpen, setIsOpen] = useState(false);
  
  return (
    <>
      <Button
        variant={variant}
        size={size}
        className={`bg-gradient-to-r from-primary to-secondary hover:opacity-90 text-white ${className}`}
        onClick={() => setIsOpen(true)}
      >
        {children || (
          <>
            <Sparkles className="mr-2 h-4 w-4" />
            Start My Trial
          </>
        )}
      </Button>
      <TrialSignupModal open={isOpen} onOpenChange={setIsOpen} />
    </>
  );
};

export default TrialCTASection;
