import React, { useState } from 'react';
import { ArrowRight, Loader2, Mail, Phone, MessageSquare, Headphones, Play } from 'lucide-react';
import BrandText from '@/components/BrandText';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { UnifiedCard } from '@/components/ui/UnifiedCard';

interface ContactFormData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  businessName: string;
  challenge: string;
}

const Contact = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState<ContactFormData>({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    businessName: '',
    challenge: '',
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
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

    // Validation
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
      toast.error('Please share how we can help');
      setIsSubmitting(false);
      return;
    }

    try {
      // Call process-lead edge function with contact_form source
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
          persona: '',
          track: '',
          tier: '',
          source: 'contact_form', // Distinct source identifier for GHL
          submittedAt: new Date().toISOString(),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Submission failed');
      }

      toast.success("Thanks for reaching out! We'll be in touch soon.");
      
      // Reset form
      setFormData({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        businessName: '',
        challenge: '',
      });
    } catch (error) {
      console.error('Contact form error:', error);
      toast.error('Something went wrong. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />

      <main className="flex-1 pt-8 sm:pt-20 pb-16 sm:pb-4">
        <div className="container mx-auto px-4 max-w-6xl flex flex-col">
          {/* Hero Section - Compact */}
          <div className="text-center mb-4">
            <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold mb-2 flex items-center justify-center gap-2 flex-wrap">
              Have questions about how <BrandText className="text-[1em]" /> could benefit you?
            </h1>
            <p className="text-base text-muted-foreground max-w-2xl mx-auto">
              We'd love to chat with you about it!
            </p>
          </div>

          <div className="grid lg:grid-cols-5 gap-6 flex-1">
            {/* Contact Form */}
            <div className="lg:col-span-3">
              <UnifiedCard topBorderColor="#10B981" hoverable={false} className="p-4 md:p-6">
                {/* Icon at top */}
                <div className="flex justify-center mb-3">
                  <div 
                    className="w-10 h-10 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: '#10B981' }}
                  >
                    <MessageSquare className="w-5 h-5 text-white" />
                  </div>
                </div>
                
                <h2 className="text-xl font-semibold mb-4 text-center">Send us a message</h2>
                
                <form onSubmit={handleSubmit} className="space-y-3">
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-sm font-medium mb-1 block">First Name *</label>
                      <Input
                        name="firstName"
                        placeholder="Your first name"
                        value={formData.firstName}
                        onChange={handleInputChange}
                        required
                        maxLength={100}
                        className="h-9"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-1 block">Last Name *</label>
                      <Input
                        name="lastName"
                        placeholder="Your last name"
                        value={formData.lastName}
                        onChange={handleInputChange}
                        required
                        maxLength={100}
                        className="h-9"
                      />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-sm font-medium mb-1 block">Email *</label>
                      <Input
                        name="email"
                        type="email"
                        placeholder="you@example.com"
                        value={formData.email}
                        onChange={handleInputChange}
                        required
                        maxLength={255}
                        className="h-9"
                      />
                    </div>

                    <div>
                      <label className="text-sm font-medium mb-1 block">Phone *</label>
                      <Input
                        name="phone"
                        type="tel"
                        placeholder="(555) 123-4567"
                        value={formData.phone}
                        onChange={handlePhoneChange}
                        required
                        maxLength={14}
                        className="h-9"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-medium mb-1 block">Business Name (if applicable)</label>
                    <Input
                      name="businessName"
                      placeholder="Your Business LLC"
                      value={formData.businessName}
                      onChange={handleInputChange}
                      
                      maxLength={150}
                      className="h-9"
                    />
                  </div>

                  <div>
                    <label className="text-sm font-medium mb-1 block">How can we help? *</label>
                    <Textarea
                      name="challenge"
                      placeholder="Tell us what you're looking for..."
                      value={formData.challenge}
                      onChange={handleInputChange}
                      rows={2}
                      required
                      maxLength={1000}
                    />
                  </div>

                  <Button
                    type="submit"
                    className="w-full py-3 text-base text-white hover:opacity-90 hover:shadow-lg transition-all"
                    style={{ backgroundColor: '#10B981' }}
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Sending...
                      </>
                    ) : (
                      <>
                        Send Message
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </>
                    )}
                  </Button>

                  <p className="text-xs text-center text-muted-foreground">
                    We respect your time. No spam, just helpful updates.
                  </p>
                </form>
              </UnifiedCard>
            </div>

            {/* Contact Info Sidebar */}
            <div className="lg:col-span-2 space-y-4">
              {/* Get in Touch Card */}
              <UnifiedCard topBorderColor="hsl(var(--primary))" hoverable={false} className="p-4">
                {/* Icon at top */}
                <div className="flex justify-center mb-2">
                  <div 
                    className="w-9 h-9 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: 'hsl(var(--primary))' }}
                  >
                    <Headphones className="w-5 h-5 text-white" />
                  </div>
                </div>
                
                <h3 className="text-base font-semibold mb-3 text-center">Get in Touch</h3>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <Mail className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-xs">Email</p>
                      <a href="mailto:Info@get-MyAgent.com" className="text-muted-foreground hover:text-primary transition-colors text-xs">
                        Info@get-MyAgent.com
                      </a>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <Phone className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-xs">Phone</p>
                      <a href="tel:+18555571501" className="text-muted-foreground hover:text-primary transition-colors text-xs">
                        1-855-557-1501
                      </a>
                    </div>
                  </div>
                </div>
              </UnifiedCard>

              {/* Live Demo Card */}
              <UnifiedCard topBorderColor="hsl(var(--primary))" hoverable={false} className="p-4">
                {/* Icon at top */}
                <div className="flex justify-center mb-2">
                  <div 
                    className="w-9 h-9 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: 'hsl(var(--primary))' }}
                  >
                    <Play className="w-5 h-5 text-white" />
                  </div>
                </div>
                
                <h3 className="text-base font-semibold mb-1 text-center">Prefer a live demo?</h3>
                <p className="text-muted-foreground text-xs mb-3 text-center">
                  Experience our AI agents in action. Click below to talk to Sophia now.
                </p>
                <Button 
                  className="w-full btn-gradient py-2 text-sm hover:opacity-90 hover:shadow-lg transition-all"
                  onClick={() => window.location.href = '/#agents'}
                >
                  Try Live Demo
                </Button>
              </UnifiedCard>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Contact;
