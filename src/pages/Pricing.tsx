import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, ArrowLeft, Shield, Clock, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { STRIPE_TIERS, type StripeTierKey } from "@/config/stripeTiers";
import { RELATIONSHIP_TIERS } from "@/config/pricing";
import { useAuth } from "@/hooks/useAuth";

// Map display tier IDs to Stripe tier keys
const TIER_DISPLAY_ORDER: { displayKey: keyof typeof RELATIONSHIP_TIERS; stripeKey: StripeTierKey }[] = [
  { displayKey: "coffeeDate", stripeKey: "starter" },
  { displayKey: "goingSteady", stripeKey: "foundation" },
  { displayKey: "movingIn", stripeKey: "essential" },
  { displayKey: "engagement", stripeKey: "growth" },
  { displayKey: "marriage", stripeKey: "pro" },
  { displayKey: "powerCouple", stripeKey: "enterprise" },
];

const Pricing = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loadingTier, setLoadingTier] = useState<string | null>(null);

  const handleSelectTier = async (stripeKey: StripeTierKey) => {
    if (stripeKey === "enterprise") {
      window.location.href = "mailto:sales@get-myagent.com?subject=Enterprise%20Plan%20Inquiry";
      return;
    }

    if (!user) {
      navigate("/auth?redirect=/pricing");
      return;
    }

    setLoadingTier(stripeKey);
    try {
      const { data, error } = await supabase.functions.invoke("create-checkout", {
        body: { price_id: STRIPE_TIERS[stripeKey].price_id },
      });

      if (error) throw error;

      if (data?.error) {
        toast.error(data.error);
        return;
      }

      if (data?.url) {
        window.location.href = data.url;
      }
    } catch (err: any) {
      console.error("Checkout error:", err);
      toast.error("Unable to start checkout. Please try again.");
    } finally {
      setLoadingTier(null);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="max-w-6xl mx-auto px-4 py-12">
        <div className="mb-8">
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="gap-2 mb-4">
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-2">
            Choose Your Plan
          </h1>
          <p className="text-muted-foreground text-lg">
            Every plan includes a 14-day free trial. Cancel anytime.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {TIER_DISPLAY_ORDER.map(({ displayKey, stripeKey }) => {
            const display = RELATIONSHIP_TIERS[displayKey];
            const stripe = STRIPE_TIERS[stripeKey];
            const Icon = display.icon;
            const isPopular = stripeKey === "growth";
            const isEnterprise = stripeKey === "enterprise";
            const isLoading = loadingTier === stripeKey;

            return (
              <Card
                key={stripeKey}
                className={`relative flex flex-col overflow-hidden transition-all duration-300 ${
                  isPopular ? "ring-2 ring-primary shadow-lg shadow-primary/20" : "hover:shadow-lg"
                }`}
              >
                {isPopular && (
                  <div className="absolute -top-0 left-1/2 -translate-x-1/2 z-10">
                    <span className="bg-primary text-primary-foreground text-xs font-semibold px-3 py-1 rounded-b-full shadow-lg">
                      Most Popular
                    </span>
                  </div>
                )}

                <div className={`bg-gradient-to-br ${display.gradient} p-5`}>
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-background/20 rounded-xl backdrop-blur-sm">
                      <Icon className={`w-6 h-6 ${display.iconColor}`} />
                    </div>
                    <div>
                      <h3 className="font-bold text-foreground text-lg">{display.label}</h3>
                      <p className="text-xs text-muted-foreground">{display.caption}</p>
                    </div>
                  </div>
                </div>

                <div className="p-5 flex flex-col flex-1">
                  <div className="mb-6">
                    <span className="text-3xl font-bold text-foreground">
                      {isEnterprise ? "Custom" : `$${stripe.amount / 100}`}
                    </span>
                    {!isEnterprise && <span className="text-muted-foreground text-sm">/mo</span>}
                  </div>

                  <div className="flex-1" />

                  <Button
                    className={`w-full ${isPopular ? "btn-gradient" : ""}`}
                    variant={isPopular ? "default" : "outline"}
                    disabled={isLoading}
                    onClick={() => handleSelectTier(stripeKey)}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Redirecting...
                      </>
                    ) : isEnterprise ? (
                      "Contact Sales"
                    ) : (
                      "Start 14-Day Trial"
                    )}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>

        <div className="flex flex-wrap justify-center gap-6 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-primary" />
            <span>Secure Stripe checkout</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-primary" />
            <span>14-day free trial on all plans</span>
          </div>
          <div className="flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-primary" />
            <span>Cancel anytime, no contracts</span>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Pricing;
