import React, { useState, useEffect } from 'react';
import { ArrowRight, Loader2, MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';

interface LeadFormData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  businessName: string;
  challenge: string;
  persona: string;
  track: string;
  tier: string;
}

interface LeadCaptureModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  prefillTrack?: string;
  prefillTier?: string;
}

export const LeadCaptureModal = ({ open, onOpenChange, prefillTrack, prefillTier }: LeadCaptureModalProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState<LeadFormData>({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    businessName: '',
    challenge: '',
    persona: '',
    track: '',
    tier: '',
  });

  // Pre-fill persona from track and read stored context
  useEffect(() => {
    const storedContext = sessionStorage.getItem('agentContext');
    let track = prefillTrack;
    let tier = prefillTier;
    
    if (storedContext) {
      try {
        const parsed = JSON.parse(storedContext);
        track = track || parsed.track;
        tier = tier || parsed.tier;
      } catch {}
    }
    
    if (track || tier) {
      setFormData(prev => ({
        ...prev,
        track: track || '',
        tier: tier || '',
        persona: track === 'business' ? 'business_owner' 
               : track === 'passion' ? 'passion_project'
               : track === 'life' ? 'personal_life'
               : prev.persona,
      }));
    }
  }, [open, prefillTrack, prefillTier]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handlePersonaChange = (value: string) => {
    setFormData(prev => ({ ...prev, persona: value }));
  };

  const formatPhoneNumber = (value: string): string => {
    const digits = value.replace(/\D/g, '');
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6, 10)}`;
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatPhoneNumber(e.target.value);
    setFormData(prev => ({ ...prev, phone: formatted }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    if (!formData.firstName.trim() || !formData.lastName.trim()) {
      toast.error('Please provide your first and last name');
      setIsSubmitting(false);
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email.trim())) {
      toast.error('Please enter a valid email address');
      setIsSubmitting(false);
      return;
    }

    const phoneDigits = formData.phone.replace(/\D/g, '');
    if (phoneDigits.length < 10) {
      toast.error('Please enter a valid phone number');
      setIsSubmitting(false);
      return;
    }

    if (!formData.businessName.trim()) {
      toast.error('Please enter your business name');
      setIsSubmitting(false);
      return;
    }

    if (!formData.challenge.trim()) {
      toast.error('Please share your biggest business challenge');
      setIsSubmitting(false);
      return;
    }

    try {
      // Call our process-lead edge function (CRM-agnostic abstraction layer)
      const response = await fetch('https://mpbiwfisywymkdjlwivg.supabase.co/functions/v1/process-lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: formData.firstName.trim(),
          lastName: formData.lastName.trim(),
          email: formData.email.trim().toLowerCase(),
          phone: formData.phone.replace(/\D/g, ''),
          businessName: formData.businessName.trim(),
          challenge: formData.challenge.trim(),
          persona: formData.persona,
          track: formData.track,
          tier: formData.tier,
          source: 'lead_capture_modal',
          submittedAt: new Date().toISOString(),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Lead submission failed');
      }

      // Lead is always saved to our database, even if CRM sync fails
      if (result.crmSync?.success) {
        toast.success("Got it! We'll be in touch soon.");
      } else {
        // Lead saved but CRM sync failed - still show success to user
        toast.success("Got it! We'll be in touch soon.");
        console.warn('[LeadCapture] CRM sync failed but lead saved:', result.crmSync?.error);
      }
      
      onOpenChange(false);
      setFormData({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        businessName: '',
        challenge: '',
        persona: '',
        track: '',
        tier: '',
      });
    } catch (error) {
      console.error('Form submission error:', error);
      toast.error('Something went wrong. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-center">
            Let's Stay Connected
          </DialogTitle>
          <p className="text-center text-muted-foreground text-sm mt-2">
            We'd love to chat when you're ready. Drop your info and we'll reach out.
          </p>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-1.5 block">First Name *</label>
              <Input
                name="firstName"
                placeholder="Your first name"
                value={formData.firstName}
                onChange={handleInputChange}
                required
                maxLength={100}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Last Name *</label>
              <Input
                name="lastName"
                placeholder="Your last name"
                value={formData.lastName}
                onChange={handleInputChange}
                required
                maxLength={100}
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-medium mb-1.5 block">Email *</label>
            <Input
              name="email"
              type="email"
              placeholder="you@example.com"
              value={formData.email}
              onChange={handleInputChange}
              required
              maxLength={255}
            />
          </div>

          <div>
            <label className="text-sm font-medium mb-1.5 block">Phone *</label>
            <Input
              name="phone"
              type="tel"
              placeholder="(555) 123-4567"
              value={formData.phone}
              onChange={handlePhoneChange}
              required
              maxLength={14}
            />
          </div>

          <div>
            <label className="text-sm font-medium mb-1.5 block">Business Name *</label>
            <Input
              name="businessName"
              placeholder="Your Business LLC"
              value={formData.businessName}
              onChange={handleInputChange}
              required
              maxLength={150}
            />
          </div>

          <div>
            <label className="text-sm font-medium mb-1.5 block">What's your biggest business challenge? *</label>
            <Textarea
              name="challenge"
              placeholder="Tell us what's keeping you up at night..."
              value={formData.challenge}
              onChange={handleInputChange}
              rows={3}
              required
              maxLength={1000}
            />
          </div>

          <Button
            type="submit"
            className="w-full btn-gradient py-6 text-lg hover:opacity-90 hover:shadow-lg transition-all"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Submitting...
              </>
            ) : (
              <>
                Stay in Touch
                <ArrowRight className="ml-2 h-5 w-5" />
              </>
            )}
          </Button>

          <p className="text-xs text-center text-muted-foreground">
            We respect your time. No spam, just helpful updates.
          </p>
        </form>
      </DialogContent>
    </Dialog>
  );
};

// Reusable trigger link component
interface CantChatLinkProps {
  onClick: () => void;
  className?: string;
}

export const CantChatLink = ({ onClick, className = '' }: CantChatLinkProps) => (
  <button
    onClick={onClick}
    className={`text-sm text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1.5 underline-offset-4 hover:underline ${className}`}
  >
    <MessageCircle className="w-4 h-4" />
    Can't chat right now? Start your free trial
  </button>
);

export default LeadCaptureModal;
