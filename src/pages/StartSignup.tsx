import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { TrialSignupModal } from "@/components/TrialSignupModal";
import { Loader2, Sparkles, Check, CreditCard, Clock } from "lucide-react";
import { toast } from "sonner";
import { motion } from "framer-motion";

const INDUSTRIES = [
  { value: "healthcare", label: "Healthcare" },
  { value: "real_estate", label: "Real Estate" },
  { value: "home_services", label: "Home Services" },
  { value: "coaching", label: "Coaching" },
  { value: "other", label: "Other" },
];

interface ClientProfile {
  id: string;
  business_name: string | null;
  contact_name: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  industry: string | null;
  website_url: string | null;
  agent_id: string | null;
}

export default function StartSignup() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [profile, setProfile] = useState<ClientProfile | null>(null);
  const [notFound, setNotFound] = useState(false);
  
  // Form state
  const [businessName, setBusinessName] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [industry, setIndustry] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Trial signup token (new demo call flow)
  const [trialToken, setTrialToken] = useState<{
    first_name: string | null;
    last_name: string | null;
    email: string;
    phone: string | null;
    business_name: string | null;
    website_url: string | null;
  } | null>(null);
  const [showTrialModal, setShowTrialModal] = useState(false);

  useEffect(() => {
    async function fetchProfile() {
      if (!token) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      // First: check trial_signup_tokens (new demo call flow)
      const { data: tokenData, error: tokenError } = await supabase.rpc(
        "get_trial_signup_token",
        { p_token: token }
      );

      if (tokenData && !tokenError) {
        const t = tokenData as {
          first_name: string | null;
          last_name: string | null;
          email: string;
          phone: string | null;
          business_name: string | null;
          website_url: string | null;
          expired: boolean;
          redeemed: boolean;
        };

        if (t.expired) {
          setNotFound(true);
          setLoading(false);
          return;
        }

        if (t.redeemed) {
          // Already signed up — redirect to login
          toast.info("You've already signed up! Please log in.");
          setLoading(false);
          navigate("/login");
          return;
        }

        // Valid trial token — use TrialSignupModal flow
        setTrialToken(t);
        setShowTrialModal(true);
        setLoading(false);
        return;
      }

      // Fallback: check client_profiles via signup-profile edge function (legacy flow)
      const { data, error } = await supabase.functions.invoke("signup-profile", {
        body: { action: "get_by_token", signup_token: token },
      });

      if (error || !data?.profile) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      const p = data.profile;
      setProfile(p);
      setBusinessName(p.business_name || "");
      setContactName(p.contact_name || "");
      setEmail(p.contact_email || "");
      setPhone(p.contact_phone || "");
      setIndustry(p.industry || "");
      setWebsiteUrl(p.website_url || "");
      setLoading(false);
    }

    fetchProfile();
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (password !== confirmPassword) {
      toast.error("Passwords don't match");
      return;
    }
    
    if (password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }

    if (!email) {
      toast.error("Email is required");
      return;
    }

    setSubmitting(true);

    try {
      // 1. Create auth user
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/onboarding`,
          data: {
            full_name: contactName,
            business_name: businessName,
          },
        },
      });

      if (authError) {
        if (authError.message.includes("already registered")) {
          toast.error("This email is already registered. Please sign in instead.");
        } else {
          toast.error(authError.message);
        }
        setSubmitting(false);
        return;
      }

      const userId = authData.user?.id;

      // 2. Update client_profiles via edge function (token-validated)
      const trialStart = new Date();
      const trialEnd = new Date();
      trialEnd.setDate(trialEnd.getDate() + 14);

      const { error: profileError } = await supabase.functions.invoke("signup-profile", {
        body: {
          action: "update_signup",
          profile_id: profile!.id,
          signup_token: token,
          updates: {
            business_name: businessName,
            contact_name: contactName,
            contact_email: email,
            contact_phone: phone,
            industry,
            website_url: websiteUrl || null,
            trial_status: "trial_active",
            trial_start_date: trialStart.toISOString(),
            trial_end_date: trialEnd.toISOString(),
            onboarding_phase: "setup",
            onboarding_started_at: trialStart.toISOString(),
            ...(userId ? { user_id: userId } : {}),
          },
        },
      });

      if (profileError) {
        console.error("Profile update error:", profileError);
        toast.error("Failed to update profile");
        setSubmitting(false);
        return;
      }

      // 3. Create a starter agent for them
      const { data: newAgent, error: agentError } = await supabase
        .from("agents")
        .insert({
          name: `${businessName} Agent`,
          role: `${industry ? INDUSTRIES.find(i => i.value === industry)?.label : "Business"} AI Assistant`,
          description: `AI assistant for ${businessName}`,
          system_prompt: `You are a helpful AI assistant for ${businessName}. You help answer questions about the business and assist customers with their needs. Be friendly, professional, and helpful.`,
          is_active: true,
          is_public: false,
        })
        .select()
        .single();

      if (agentError) {
        console.error("Agent creation error:", agentError);
      }

      // 4. Link agent to client profile if created
      if (newAgent) {
        await supabase.functions.invoke("signup-profile", {
          body: {
            action: "update_signup",
            profile_id: profile!.id,
            signup_token: token,
            updates: { agent_id: newAgent.id },
          },
        });
      }

      // 5. Assign a trial account (Twilio number)
      let assignedPhone: string | null = null;
      try {
        const { data: assignResult, error: assignError } = await supabase.functions.invoke("assign-trial-account", {
          body: { email, user_id: userId || null },
        });

        if (assignError) {
          console.warn("Trial account assignment warning:", assignError);
        } else if (assignResult?.success) {
          assignedPhone = assignResult.phone_number;
          console.log("Trial account assigned:", assignResult);
        } else {
          console.warn("Trial account assignment failed:", assignResult?.error);
        }
      } catch (assignErr) {
        console.warn("Trial account assignment error:", assignErr);
      }

      toast.success("Account created! Welcome aboard!");
      navigate("/onboarding");

    } catch (err) {
      console.error("Signup error:", err);
      toast.error("Something went wrong. Please try again.");
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <h1 className="text-xl font-semibold mb-2">Link Not Found</h1>
            <p className="text-muted-foreground mb-4">
              This signup link is invalid or has expired. Please contact us to get a new link.
            </p>
            <Button onClick={() => navigate("/")} variant="outline">
              Go to Homepage
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // If trial token flow is active, show only the TrialSignupModal
  if (trialToken) {
    const fullName = [trialToken.first_name, trialToken.last_name]
      .filter(Boolean)
      .join(" ");
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <TrialSignupModal
          open={showTrialModal}
          onOpenChange={(open) => {
            setShowTrialModal(open);
            if (!open) navigate("/");
          }}
          prefillData={{
            fullName,
            email: trialToken.email,
            phone: trialToken.phone || "",
            website: trialToken.website_url || "",
          }}
          signupToken={token}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/30 py-8 px-4">
      <div className="max-w-md mx-auto">
        <motion.div 
          className="text-center mb-8"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Avatar className="h-20 w-20 mx-auto mb-4 ring-4 ring-primary/20">
            <AvatarImage src="/avatars/avatar-01.png" />
            <AvatarFallback>
              <Sparkles className="h-8 w-8" />
            </AvatarFallback>
          </Avatar>
          <h1 className="text-2xl font-bold mb-2">Let's get you set up!</h1>
          <p className="text-muted-foreground">
            Based on our conversation, here's what I have...
          </p>
        </motion.div>

        <motion.div 
          className="flex items-center justify-center gap-2 mb-6 text-sm text-muted-foreground"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <Clock className="h-4 w-4" />
          <span>60 seconds to your own AI agent</span>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Card>
            <CardContent className="pt-6">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                    <Check className="h-4 w-4 text-green-500" />
                    <span>From our conversation</span>
                  </div>
                  
                  <div>
                    <Label htmlFor="businessName">Business Name</Label>
                    <Input id="businessName" value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="Your Business Name" required />
                  </div>

                  <div>
                    <Label htmlFor="contactName">Your Name</Label>
                    <Input id="contactName" value={contactName} onChange={(e) => setContactName(e.target.value)} placeholder="Your Name" required />
                  </div>

                  <div>
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required />
                  </div>

                  <div>
                    <Label htmlFor="phone">Phone</Label>
                    <Input id="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="(555) 123-4567" />
                  </div>
                </div>

                <div className="border-t pt-4 mt-4 space-y-4">
                  <div className="text-sm text-muted-foreground mb-2">Just a couple more details...</div>

                  <div>
                    <Label htmlFor="industry">Business Type</Label>
                    <Select value={industry} onValueChange={setIndustry}>
                      <SelectTrigger><SelectValue placeholder="Select your industry" /></SelectTrigger>
                      <SelectContent>
                        {INDUSTRIES.map((ind) => (
                          <SelectItem key={ind.value} value={ind.value}>{ind.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="websiteUrl">Website URL (optional)</Label>
                    <Input id="websiteUrl" type="url" value={websiteUrl} onChange={(e) => setWebsiteUrl(e.target.value)} placeholder="https://yourbusiness.com" />
                    <p className="text-xs text-muted-foreground mt-1">We'll use this to learn about your business</p>
                  </div>
                </div>

                <div className="border-t pt-4 mt-4 space-y-4">
                  <div className="text-sm text-muted-foreground mb-2">Create your dashboard access</div>

                  <div>
                    <Label htmlFor="password">Password</Label>
                    <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters" required minLength={6} />
                  </div>

                  <div>
                    <Label htmlFor="confirmPassword">Confirm Password</Label>
                    <Input id="confirmPassword" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Confirm your password" required />
                  </div>
                </div>

                <div className="flex items-center justify-center gap-2 py-3 bg-green-500/10 rounded-lg text-green-600 dark:text-green-400 text-sm">
                  <CreditCard className="h-4 w-4" />
                  <span className="font-medium">No credit card required</span>
                </div>

                <Button type="submit" className="w-full h-12 text-lg" disabled={submitting}>
                  {submitting ? (
                    <><Loader2 className="mr-2 h-5 w-5 animate-spin" />Creating your agent...</>
                  ) : (
                    <><Sparkles className="mr-2 h-5 w-5" />Start My Free Trial</>
                  )}
                </Button>

                <p className="text-xs text-center text-muted-foreground">14 days free • Cancel anytime • No commitments</p>
              </form>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
