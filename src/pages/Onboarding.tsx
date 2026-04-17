import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useOnboardingEnrichment } from '@/hooks/useOnboardingEnrichment';
import { SignInStep } from '@/components/onboarding/SignInStep';
import { DemoActiveDashboard } from '@/components/client-panel/DemoActiveDashboard';
import { ConfettiCelebration } from '@/components/ConfettiCelebration';
import { Button } from '@/components/ui/button';
import { Moon, Sun, Loader2, LogIn, Settings, Sparkles, Phone, PhoneCall, PhoneForwarded, LayoutDashboard } from 'lucide-react';
import { useTheme } from 'next-themes';
import { AnimatePresence, motion } from 'framer-motion';
import BrandLogo from '@/components/BrandLogo';
import { supabase } from '@/integrations/supabase/client';
import { useAssignedPhoneNumber } from '@/hooks/useAssignedPhoneNumber';

type OnboardingPhase = 'sign-in' | 'setup' | 'celebration' | 'phone' | 'test-call' | 'verify-line' | 'dashboard';

const PHASES: { key: OnboardingPhase; label: string; icon: React.ReactNode }[] = [
  { key: 'sign-in', label: 'Sign In', icon: <LogIn className="w-3 h-3" /> },
  { key: 'setup', label: 'Setup', icon: <Settings className="w-3 h-3" /> },
  { key: 'celebration', label: 'Celebrate', icon: <Sparkles className="w-3 h-3" /> },
  { key: 'phone', label: 'Phone', icon: <Phone className="w-3 h-3" /> },
  { key: 'test-call', label: 'Test Call', icon: <PhoneCall className="w-3 h-3" /> },
  { key: 'verify-line', label: 'Verify Line', icon: <PhoneForwarded className="w-3 h-3" /> },
  { key: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-3 h-3" /> },
];

interface AgentConfig {
  primaryColor: string;
  secondaryColor: string;
  glowColor: string;
  avatarUrl: string;
  voiceName: string;
  personalityTraits: string[];
  agentName: string;
  agentRole?: string;
}

export default function Onboarding() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, isLoading: authLoading } = useAuth();
  const { clientProfile, isEnriching, enrichmentComplete, isLoadingProfile } = useOnboardingEnrichment(user);
  const { theme, setTheme } = useTheme();
  const [showCelebration, setShowCelebration] = useState(false);
  const [celebrationColor, setCelebrationColor] = useState('#2563EB');
  const [assignedPhone, setAssignedPhone] = useState<string | null>(null);
  const { data: assignedNumber } = useAssignedPhoneNumber();

  // Dev mode: enable phase jumping via ?dev=true query param
  const devMode = searchParams.get('dev') === 'true';
  const phaseParam = searchParams.get('phase') as OnboardingPhase | null;
  const [currentPhase, setCurrentPhase] = useState<OnboardingPhase>(phaseParam || 'setup');

  const setDevPhase = (phase: OnboardingPhase) => {
    setCurrentPhase(phase);
    const params: Record<string, string> = { phase };
    if (devMode) params.dev = 'true';
    setSearchParams(params);
  };

  const [agentConfig, setAgentConfig] = useState<AgentConfig>({
    primaryColor: '#2563EB',
    secondaryColor: '#1D4ED8',
    glowColor: '#3B82F6',
    avatarUrl: '',
    voiceName: 'Kore',
    personalityTraits: [],
    agentName: 'My Agent',
  });

  // Pre-fill agent name from profile
  useEffect(() => {
    if (clientProfile?.business_name && agentConfig.agentName === 'My Agent') {
      setAgentConfig(prev => ({
        ...prev,
        agentName: `${clientProfile.business_name} Agent`,
      }));
    }
  }, [clientProfile?.business_name]);

  // Load assigned phone number for current user
  useEffect(() => {
    async function loadAssignedPhone() {
      if (!user?.email) return;
      try {
        // Query via edge function to avoid type issues with untyped tables
        const { data } = await supabase.functions.invoke('assign-trial-account', {
          body: { email: user.email, lookup_only: true },
        });
        if (data?.phone_number) {
          setAssignedPhone(data.phone_number);
        }
      } catch (err) {
        console.warn('Could not load assigned phone:', err);
      }
    }
    loadAssignedPhone();
  }, [user?.email]);

  const handleConfetti = (color?: string) => {
    setCelebrationColor(color || agentConfig.primaryColor);
    setShowCelebration(true);
    setTimeout(() => setShowCelebration(false), 2500);
  };

  // Auth gates (skipped in dev mode)
  if (!devMode) {
    if (authLoading) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      );
    }
    if (!user) {
      return <SignInStep />;
    }
    if (isLoadingProfile) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">Finding your profile...</p>
          </div>
        </div>
      );
    }
  }

  // Show sign-in phase
  if (currentPhase === 'sign-in') {
    return (
      <>
        {devMode && <DevPhaseToolbar current={currentPhase} onSelect={setDevPhase} />}
        <SignInStep />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30">
      {/* Phase Toolbar - only in dev mode */}
      {devMode && <DevPhaseToolbar current={currentPhase} onSelect={setDevPhase} />}

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border/50 bg-background/80 backdrop-blur-lg">
        <div className="max-w-4xl mx-auto flex items-center justify-between px-4 h-14">
          <BrandLogo height={28} />
          <div className="flex items-center gap-2">
            {/* Show assigned phone number */}
            {assignedPhone && (
              <div className="hidden sm:flex items-center gap-1.5 text-xs text-muted-foreground bg-muted/50 px-3 py-1.5 rounded-full border border-border/50">
                <Phone className="w-3 h-3 text-primary" />
                <span>{assignedPhone}</span>
              </div>
            )}
            <AnimatePresence>
              {isEnriching && (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/50 px-3 py-1.5 rounded-full border border-border/50"
                >
                  <Loader2 className="w-3 h-3 animate-spin text-primary" />
                  <span>Learning about {clientProfile?.business_name || 'your business'}...</span>
                </motion.div>
              )}
              {!isEnriching && enrichmentComplete && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex items-center gap-2 text-xs text-primary bg-primary/10 px-3 py-1.5 rounded-full border border-primary/20"
                >
                  <span>✨ Business data ready</span>
                </motion.div>
              )}
            </AnimatePresence>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6">
        <DemoActiveDashboard
          agentName={agentConfig.agentName}
          avatarUrl={agentConfig.avatarUrl}
          primaryColor={agentConfig.primaryColor}
          onColorChange={(c) => setAgentConfig(prev => ({ ...prev, primaryColor: c }))}
          onAvatarChange={(u) => setAgentConfig(prev => ({ ...prev, avatarUrl: u }))}
          onConfetti={handleConfetti}
          onboardingPhase={currentPhase}
          assignedPhoneNumber={assignedNumber || undefined}
        />
      </main>

      <ConfettiCelebration trigger={showCelebration} color={celebrationColor} />
    </div>
  );
}

/* ── Dev-only Phase Toolbar ── */
function DevPhaseToolbar({ current, onSelect }: { current: OnboardingPhase; onSelect: (p: OnboardingPhase) => void }) {
  return (
    <div className="sticky top-0 z-50 bg-accent/30 border-b border-accent/50 backdrop-blur-lg">
      <div className="max-w-4xl mx-auto px-4 py-2 flex items-center gap-2 overflow-x-auto">
        <span className="text-[10px] font-bold uppercase tracking-wider text-accent-foreground shrink-0">
          🛠 Dev
        </span>
        {PHASES.map((phase, idx) => {
          const isActive = phase.key === current;
          const phaseIdx = PHASES.findIndex(p => p.key === current);
          const isPast = idx < phaseIdx;
          return (
            <button
              key={phase.key}
              onClick={() => onSelect(phase.key)}
              className={`
                flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-all shrink-0
                ${isActive
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : isPast
                  ? 'bg-primary/20 text-primary'
                  : 'bg-muted/50 text-muted-foreground hover:bg-muted'
                }
              `}
            >
              {phase.icon}
              {phase.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
