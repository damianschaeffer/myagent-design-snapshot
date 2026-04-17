import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Loader2, Sparkles, ArrowRight, MessageSquare, Settings, FileText, Check } from "lucide-react";
import { motion } from "framer-motion";
import { ConfettiCelebration } from "@/components/ConfettiCelebration";
import { useTheme } from "next-themes";

interface WelcomeData {
  businessName: string;
  contactName: string;
  agentId: string | null;
  trialEndDate: string | null;
}

export default function Welcome() {
  const { clientId } = useParams<{ clientId: string }>();
  const navigate = useNavigate();
  const { theme } = useTheme();
  
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<WelcomeData | null>(null);
  const [showConfetti, setShowConfetti] = useState(true);

  useEffect(() => {
    async function fetchData() {
      if (!clientId) {
        setLoading(false);
        return;
      }

      // Use edge function instead of direct DB query (RLS protected)
      const { data, error } = await supabase.functions.invoke("signup-profile", {
        body: { action: "get_for_welcome", profile_id: clientId },
      });

      if (error || !data?.profile) {
        setLoading(false);
        return;
      }

      const profile = data.profile;

      setData({
        businessName: profile.business_name || "Your Business",
        contactName: profile.contact_name || "there",
        agentId: profile.agent_id,
        trialEndDate: profile.trial_end_date,
      });
      setLoading(false);
    }

    fetchData();
    
    // Stop confetti after 5 seconds
    const timer = setTimeout(() => setShowConfetti(false), 5000);
    return () => clearTimeout(timer);
  }, [clientId]);

  // Primary color based on theme
  const confettiColor = theme === "dark" ? "#a855f7" : "#9333ea";

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const trialDaysLeft = data?.trialEndDate 
    ? Math.max(0, Math.ceil((new Date(data.trialEndDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : 14;

  const nextSteps = [
    {
      icon: MessageSquare,
      title: "Test Your Agent",
      description: "Have a conversation with your new AI agent",
      action: data?.agentId ? () => navigate(`/chat/${data.agentId}`) : undefined,
      buttonText: "Chat Now",
    },
    {
      icon: Settings,
      title: "Customize Your Agent",
      description: "Personalize the voice, personality, and knowledge",
      action: data?.agentId ? () => navigate(`/admin/agents/${data.agentId}`) : undefined,
      buttonText: "Customize",
    },
    {
      icon: FileText,
      title: "Add Your Knowledge",
      description: "Upload docs or add URLs to train your agent",
      action: data?.agentId ? () => navigate(`/admin/agents/${data.agentId}`) : undefined,
      buttonText: "Add Content",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/30 py-12 px-4">
      <ConfettiCelebration 
        trigger={showConfetti} 
        color={confettiColor}
        onComplete={() => setShowConfetti(false)}
      />
      
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <motion.div 
          className="text-center mb-10"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Avatar className="h-24 w-24 mx-auto mb-6 ring-4 ring-primary/20">
            <AvatarImage src="/avatars/avatar-01.png" />
            <AvatarFallback>
              <Sparkles className="h-10 w-10" />
            </AvatarFallback>
          </Avatar>
          
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.3, type: "spring" }}
            className="inline-flex items-center gap-2 bg-green-500/10 text-green-600 dark:text-green-400 px-4 py-2 rounded-full mb-4"
          >
            <Check className="h-5 w-5" />
            <span className="font-medium">You're all set!</span>
          </motion.div>

          <h1 className="text-3xl font-bold mb-2">
            Welcome, {data?.contactName}! 🎉
          </h1>
          <p className="text-lg text-muted-foreground">
            Your AI agent for <span className="font-semibold">{data?.businessName}</span> is ready to go.
          </p>
        </motion.div>

        {/* Trial Info */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mb-8"
        >
          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="py-4 text-center">
              <p className="text-sm text-muted-foreground">
                Your free trial is active
              </p>
              <p className="text-2xl font-bold text-primary">
                {trialDaysLeft} days remaining
              </p>
            </CardContent>
          </Card>
        </motion.div>

        {/* Next Steps */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <h2 className="text-xl font-semibold mb-4">What's Next?</h2>
          <div className="space-y-4">
            {nextSteps.map((step, index) => (
              <motion.div
                key={step.title}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.6 + index * 0.1 }}
              >
                <Card className="hover:shadow-md transition-shadow">
                  <CardContent className="py-4">
                    <div className="flex items-center gap-4">
                      <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <step.icon className="h-6 w-6 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold">{step.title}</h3>
                        <p className="text-sm text-muted-foreground">{step.description}</p>
                      </div>
                      {step.action && (
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={step.action}
                          className="flex-shrink-0"
                        >
                          {step.buttonText}
                          <ArrowRight className="ml-1 h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="mt-10 text-center"
        >
          {data?.agentId && (
            <Button 
              size="lg" 
              onClick={() => navigate(`/chat/${data.agentId}`)}
              className="h-14 px-8 text-lg"
            >
              <Sparkles className="mr-2 h-5 w-5" />
              Talk to Your Agent Now
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          )}
          
          <p className="mt-4 text-sm text-muted-foreground">
            Questions? Just ask your agent - it knows how to help you get started!
          </p>
        </motion.div>
      </div>
    </div>
  );
}
