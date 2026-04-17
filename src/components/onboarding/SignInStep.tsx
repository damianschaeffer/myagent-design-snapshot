import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { UnifiedCard } from '@/components/ui/UnifiedCard';
import { Sparkles, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useState } from 'react';
import BrandLogo from '@/components/BrandLogo';

export function SignInStep() {
  const [isLoading, setIsLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    try {
      await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/onboarding`,
        },
      });
    } catch (err) {
      console.error('Google sign-in error:', err);
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-8">
          <div className="flex justify-center mb-6">
            <BrandLogo height={40} animate />
          </div>
          <h1 className="text-3xl font-bold text-foreground mb-3">
            Welcome to Your Agent
          </h1>
          <p className="text-muted-foreground text-sm max-w-sm mx-auto">
            One click to get started. We'll match your account and start learning about your business automatically.
          </p>
        </div>

        <UnifiedCard animated className="p-8">
          <div className="space-y-6">
            <div className="flex items-center justify-center">
              <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
                <Sparkles className="w-8 h-8 text-primary" />
              </div>
            </div>

            <div className="text-center space-y-2">
              <h2 className="text-lg font-semibold text-foreground">Sign in to activate</h2>
              <p className="text-xs text-muted-foreground">
                We'll use your Google account to identify you and pre-fill everything we already know from your demo.
              </p>
            </div>

            <Button
              onClick={handleGoogleSignIn}
              disabled={isLoading}
              className="w-full h-12 text-sm font-semibold gap-3"
              size="lg"
            >
              {isLoading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
                  <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
              )}
              {isLoading ? 'Connecting...' : 'Continue with Google'}
            </Button>

            <div className="text-[10px] text-muted-foreground/60 text-center space-y-1">
              <p>
                By signing in, you consent to receive account setup messages from <strong className="text-muted-foreground">MyAgent AI (Natyv Ventures LLC)</strong> via SMS, including call forwarding codes and agent configuration links. Message frequency varies (typically 1–5 msgs during setup). Msg & data rates may apply. Reply HELP for help, STOP to opt out.
              </p>
              <p>
                <Link to="/privacy" className="text-primary hover:underline">Privacy Policy</Link>
                {' · '}
                <Link to="/terms" className="text-primary hover:underline">Terms & Conditions</Link>
              </p>
            </div>
          </div>
        </UnifiedCard>
      </motion.div>
    </div>
  );
}
