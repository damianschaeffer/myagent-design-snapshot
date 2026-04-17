import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Sparkles, X } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import BrandText from '@/components/BrandText';

interface PostDemoHandoffProps {
  /** Whether the handoff should be shown */
  isOpen: boolean;
  /** Close callback */
  onClose: () => void;
  /** The solutions agent they just spoke with */
  currentAgentName?: string;
  /** Optional specific specialist to route to (defaults to Sophia) */
  targetSpecialistId?: string;
}

/**
 * PostDemoHandoff - Shown after a user completes a demo with a solutions agent
 * Encourages them to speak with a featured "Specialist" for onboarding
 */
const PostDemoHandoff = ({ 
  isOpen, 
  onClose, 
  currentAgentName = 'our agent',
  targetSpecialistId 
}: PostDemoHandoffProps) => {
  const navigate = useNavigate();
  const [isRedirecting, setIsRedirecting] = useState(false);

  // Fetch a random featured agent to recommend (or use Sophia as default)
  const { data: specialist } = useQuery({
    queryKey: ['featured-specialist', targetSpecialistId],
    queryFn: async () => {
      if (targetSpecialistId) {
        const { data } = await supabase
          .from('agents')
          .select('id, name, avatar_url, primary_color, role')
          .eq('id', targetSpecialistId)
          .single();
        return data;
      }
      
      // Default: get Sophia or first featured agent
      const { data } = await supabase
        .from('agents')
        .select('id, name, avatar_url, primary_color, role')
        .eq('is_featured', true)
        .eq('is_active', true)
        .order('feature_priority', { ascending: true })
        .limit(1)
        .single();
      return data;
    },
    enabled: isOpen,
  });

  const handleContinue = () => {
    if (!specialist) return;
    setIsRedirecting(true);
    
    // Small delay for visual feedback
    setTimeout(() => {
      navigate(`/chat/${specialist.id}`);
      onClose();
    }, 300);
  };

  // Auto-redirect after 8 seconds if user doesn't dismiss
  useEffect(() => {
    if (!isOpen || !specialist) return;
    
    const timer = setTimeout(() => {
      handleContinue();
    }, 8000);
    
    return () => clearTimeout(timer);
  }, [isOpen, specialist]);

  const specialistColor = specialist?.primary_color || '#22c55e';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="relative w-full max-w-md bg-background border border-border rounded-2xl shadow-2xl overflow-hidden"
          >
            {/* Accent border */}
            <div 
              className="absolute top-0 left-0 right-0 h-1"
              style={{ backgroundColor: specialistColor }}
            />
            
            {/* Close button */}
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-muted/50 transition-colors z-10"
            >
              <X className="w-4 h-4 text-muted-foreground" />
            </button>

            <div className="p-6 pt-8 text-center">
              {/* Specialist avatar */}
              {specialist && (
                <motion.div 
                  className="relative w-20 h-20 mx-auto mb-4"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.2, type: 'spring' }}
                >
                  {specialist.avatar_url ? (
                    <img
                      src={specialist.avatar_url}
                      alt={specialist.name}
                      className="w-full h-full rounded-full object-cover border-3"
                      style={{ borderColor: specialistColor }}
                    />
                  ) : (
                    <div 
                      className="w-full h-full rounded-full flex items-center justify-center text-white text-2xl font-bold"
                      style={{ backgroundColor: specialistColor }}
                    >
                      {specialist.name[0]}
                    </div>
                  )}
                  
                  {/* Sparkle indicator */}
                  <motion.div
                    className="absolute -top-1 -right-1 w-8 h-8 rounded-full flex items-center justify-center"
                    style={{ backgroundColor: specialistColor }}
                    initial={{ rotate: -20 }}
                    animate={{ rotate: 0 }}
                    transition={{ delay: 0.3 }}
                  >
                    <Sparkles className="w-4 h-4 text-white" />
                  </motion.div>
                </motion.div>
              )}

              {/* Heading */}
              <h2 className="text-xl font-semibold mb-2">
                Great conversation with {currentAgentName}!
              </h2>
              
              <p className="text-muted-foreground mb-6">
                Ready to get started? Let{' '}
                <span className="font-semibold" style={{ color: specialistColor }}>
                  {specialist?.name || 'our specialist'}
                </span>
                , your <BrandText className="text-base" /> Specialist, help you set everything up.
              </p>

              {/* CTA Buttons */}
              <div className="space-y-3">
                <Button
                  onClick={handleContinue}
                  disabled={isRedirecting || !specialist}
                  className="w-full h-12 text-base font-semibold gap-2"
                  style={{ 
                    backgroundColor: specialistColor,
                    color: 'white',
                  }}
                >
                  {isRedirecting ? (
                    'Connecting...'
                  ) : (
                    <>
                      Continue with {specialist?.name || 'Specialist'}
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </Button>
                
                <button
                  onClick={onClose}
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  Maybe later
                </button>
              </div>

              {/* Auto-redirect notice */}
              <p className="mt-4 text-xs text-muted-foreground">
                Automatically continuing in a few seconds...
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default PostDemoHandoff;
