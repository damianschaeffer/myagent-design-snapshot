import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Loader2, 
  Sparkles,
  Check,
  CreditCard,
  Phone,
  Mail,
  Gift,
  Clock,
  Shield,
  Smartphone,
  Eye,
  EyeOff,
  Globe
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';


interface TrialFormData {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  website: string;
}

interface TrialSignupModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  prefillData?: Partial<TrialFormData>;
  signupToken?: string;
}

export const TrialSignupModal = ({
  open,
  onOpenChange,
  prefillData,
  signupToken
}: TrialSignupModalProps) => {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [formData, setFormData] = useState<TrialFormData>({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    website: '',
  });
  const [errors, setErrors] = useState<Partial<Record<keyof TrialFormData, string>>>({});

  const handleGoogleSignIn = async () => {
    setIsGoogleLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: 'https://app.get-myagent.com',
        },
      });
      if (error) {
        toast.error('Google sign-in failed. Please try again.');
        console.error('Google OAuth error:', error);
      }
    } catch (err) {
      console.error('Google sign-in error:', err);
      toast.error('Something went wrong with Google sign-in.');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    
    const storedContext = sessionStorage.getItem('agentContext');
    let contextData: Partial<TrialFormData> = {};
    
    if (storedContext) {
      try {
        const parsed = JSON.parse(storedContext);
        contextData = {
          fullName: parsed.userName || parsed.fullName || '',
          email: parsed.email || '',
          phone: parsed.phone || '',
        };
      } catch {}
    }
    
    setFormData(prev => ({
      ...prev,
      ...contextData,
      ...prefillData,
    }));
    setErrors({});
  }, [open, prefillData]);

  const formatPhoneNumber = (value: string): string => {
    const digits = value.replace(/\D/g, '');
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6, 10)}`;
  };

  const handleInputChange = (field: keyof TrialFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  const validate = (): boolean => {
    const newErrors: Partial<Record<keyof TrialFormData, string>> = {};
    
    if (!formData.fullName.trim()) newErrors.fullName = 'Your name is required';
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email.trim())) newErrors.email = 'Valid email is required';
    
    const phoneDigits = formData.phone.replace(/\D/g, '');
    if (!phoneDigits || phoneDigits.length < 10) newErrors.phone = 'Valid phone number is required';
    
    if (formData.password.length < 8) newErrors.password = 'Password must be at least 8 characters with letters and numbers';
    else if (!/[a-zA-Z]/.test(formData.password) || !/[0-9]/.test(formData.password)) newErrors.password = 'Password must include both letters and numbers';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const invokeWithRetry = async (fnName: string, body: Record<string, unknown>, retries = 2): Promise<{ data: unknown; error: unknown }> => {
    for (let attempt = 0; attempt <= retries; attempt++) {
      const { data, error } = await supabase.functions.invoke(fnName, { body });
      if (!error) return { data, error: null };
      console.warn(`[${fnName}] attempt ${attempt + 1}/${retries + 1} failed:`, error);
      if (attempt < retries) {
        await new Promise(r => setTimeout(r, (attempt + 1) * 2000));
      } else {
        return { data, error };
      }
    }
    return { data: null, error: 'Max retries exceeded' };
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    
    setIsSubmitting(true);

    try {
      const { error: authError } = await supabase.auth.signUp({
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
        options: {
          emailRedirectTo: 'https://app.get-myagent.com',
          data: {
            full_name: formData.fullName,
          },
        },
      });

      if (authError) {
        if (authError.message.includes('already registered')) {
          toast.error('This email is already registered. Please sign in instead.');
        } else {
          toast.error(authError.message);
        }
        setIsSubmitting(false);
        return;
      }

      // Get the newly created user's session
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData?.session?.user?.id;

      // Route ALL profile + agent creation through initialize-client edge function
      // (uses service role, bypasses RLS) — with retry for cold starts
      const { data: initResult, error: initError } = await invokeWithRetry('initialize-client', {
        user_id: userId || null,
        contact_name: formData.fullName.trim(),
        business_name: formData.fullName.trim(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.replace(/\D/g, ''),
        website_url: formData.website.trim() || null,
        source: signupToken ? 'demo_call' : 'trial_signup',
        signup_token: signupToken || null,
      });

      if (initError) {
        console.error('Initialize client error after retries:', initError);
        toast.error('Failed to create profile. Please try again.');
        setIsSubmitting(false);
        return;
      }

      const result = initResult as { client_profile_id?: string; agent_id?: string } | null;
      const profileId = result?.client_profile_id;
      const agentId = result?.agent_id || null;

      // If no agent was assigned, fetch default
      let resolvedAgentId = agentId;
      if (!resolvedAgentId) {
        const { data: defaultAgent } = await supabase
          .from('agents')
          .select('id')
          .eq('is_active', true)
          .limit(1)
          .maybeSingle();
        resolvedAgentId = defaultAgent?.id || null;
      }

      // Send agent link via iMessage/SMS (non-fatal)
      if (profileId) {
        try {
          // Provide absolute URL based on the current origin
          const agentLink = 'https://app.get-myagent.com/login';
          await supabase.functions.invoke('send-agent-link', {
            body: {
              phone: formData.phone.replace(/\D/g, ''),
              email: formData.email.trim(),
              agent_link: agentLink,
              contact_name: formData.fullName.trim(),
              client_profile_id: profileId,
            },
          });
        } catch (smsErr) {
          console.warn('Agent link SMS error (non-fatal):', smsErr);
        }
      }

      toast.success('Welcome! Your AI agent is ready.');
      onOpenChange(false);
      window.location.href = 'https://app.get-myagent.com';

    } catch (err) {
      console.error('Signup error:', err);
      toast.error('Something went wrong. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[420px] p-0 max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <DialogHeader className="mb-5">
            <DialogTitle className="text-2xl font-bold text-center">
              Start Your Free Trial
            </DialogTitle>
            <p className="text-center text-muted-foreground text-sm mt-1">
              Get your own AI agent in under 60 seconds
            </p>
          </DialogHeader>
          
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="space-y-3.5"
          >
            {/* Google OAuth Button - Primary Option */}
            <Button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isGoogleLoading || isSubmitting}
              variant="outline"
              className="w-full h-12 text-sm font-semibold gap-3 border-2"
              size="lg"
            >
              {isGoogleLoading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
              )}
              {isGoogleLoading ? 'Connecting...' : 'Continue with Google'}
            </Button>

            {/* Divider */}
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">Or sign up with email</span>
              </div>
            </div>

            <div>
              <Label htmlFor="fullName">Your Name *</Label>
              <Input
                id="fullName"
                value={formData.fullName}
                onChange={(e) => handleInputChange('fullName', e.target.value)}
                placeholder="John Smith"
                className={errors.fullName ? 'border-destructive' : ''}
                maxLength={100}
              />
              {errors.fullName && <p className="text-xs text-destructive mt-0.5">{errors.fullName}</p>}
            </div>

            <div>
              <Label htmlFor="email">Email *</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  placeholder="you@example.com"
                  className={`pl-10 ${errors.email ? 'border-destructive' : ''}`}
                  maxLength={255}
                />
              </div>
              {errors.email && <p className="text-xs text-destructive mt-0.5">{errors.email}</p>}
            </div>

            <div>
              <Label htmlFor="phone">Phone *</Label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => handleInputChange('phone', formatPhoneNumber(e.target.value))}
                  placeholder="(555) 123-4567"
                  className={`pl-10 ${errors.phone ? 'border-destructive' : ''}`}
                  maxLength={14}
                />
              </div>
              {errors.phone && <p className="text-xs text-destructive mt-0.5">{errors.phone}</p>}
            </div>

            <div>
              <Label htmlFor="password">Password *</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={formData.password}
                  onChange={(e) => handleInputChange('password', e.target.value)}
                  placeholder="At least 8 characters with letters & numbers"
                  className={`pr-10 ${errors.password ? 'border-destructive' : ''}`}
                  minLength={8}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && <p className="text-xs text-destructive mt-0.5">{errors.password}</p>}
            </div>

            <div>
              <Label htmlFor="website" className="text-muted-foreground text-xs">Business Website <span className="text-muted-foreground/50">(optional)</span></Label>
              <div className="relative">
                <Globe className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="website"
                  type="url"
                  value={formData.website}
                  onChange={(e) => handleInputChange('website', e.target.value)}
                  placeholder="yourcompany.com"
                  className="pl-10"
                  maxLength={255}
                />
              </div>
              <p className="text-[10px] text-muted-foreground/70 mt-0.5">We'll auto-learn your services & brand voice</p>
            </div>

            {/* SMS Consent Disclosure — required for A2P 10DLC compliance */}
            <div className="rounded-lg border border-border bg-muted/30 p-3 space-y-1.5">
              <p className="text-[10px] leading-relaxed text-muted-foreground">
                By providing your phone number, you consent to receive account setup messages from <strong className="text-foreground">MyAgent AI (Natyv Ventures LLC)</strong>, including call forwarding codes and agent configuration links via SMS. Message frequency varies (typically 1–5 messages during setup). Message and data rates may apply. Reply <strong className="text-foreground">HELP</strong> for help. Reply <strong className="text-foreground">STOP</strong> to opt out.
              </p>
              <p className="text-[10px] text-muted-foreground">
                <a href="/privacy" className="text-primary hover:underline">Privacy Policy</a>
                {' · '}
                <a href="/terms" className="text-primary hover:underline">Terms & Conditions</a>
              </p>
            </div>

            <Button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="w-full bg-gradient-to-r from-primary to-secondary hover:opacity-90 mt-2"
              size="lg"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating your agent...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" />
                  Start Free Trial
                </>
              )}
            </Button>

            {/* Activation notice */}
            <div className="flex items-center gap-2 justify-center py-2 bg-primary/5 rounded-lg">
              <Smartphone className="h-4 w-4 text-primary shrink-0" />
              <span className="text-xs text-muted-foreground">
                Your AI agent link will be texted and emailed to you instantly
              </span>
            </div>

            {/* Trust badges */}
            <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 text-xs text-muted-foreground pt-1">
              <div className="flex items-center gap-1.5">
                <Gift className="w-3.5 h-3.5 text-primary shrink-0" />
                <span>No Setup Fees</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-primary shrink-0" />
                <span>14-Day Free Trial</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5 text-primary shrink-0" />
                <span>No Credit Card Required</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-primary shrink-0" />
                <span>Cancel Anytime</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-primary shrink-0" />
                <span>Your Data Stays Yours</span>
              </div>
            </div>
          </motion.div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default TrialSignupModal;
