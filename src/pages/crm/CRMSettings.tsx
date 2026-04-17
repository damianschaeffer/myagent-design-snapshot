import { Settings, ExternalLink } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import AIReplyConfigCard from "@/components/admin/AIReplyConfigCard";

export default function CRMSettings() {
  return (
    <div className="p-4 md:p-6 space-y-6 max-w-3xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-sm text-muted-foreground">Platform configuration and integrations</p>
      </div>

      <AIReplyConfigCard />

      <Card className="overflow-hidden border-border/50 shadow-[var(--shadow-card)]">
        <div className="h-1 bg-gradient-to-r from-primary to-accent" />
        <div className="p-6 space-y-4">
          <h3 className="font-semibold">Supabase Dashboard</h3>
          <p className="text-sm text-muted-foreground">
            Manage your database tables, authentication settings, storage buckets, and edge functions directly in the Supabase dashboard.
          </p>
          <Button variant="outline" onClick={() => window.open("https://supabase.com/dashboard/project/mpbiwfisywymkdjlwivg", "_blank")}>
            <ExternalLink className="h-4 w-4 mr-2" /> Open Supabase Dashboard
          </Button>
        </div>
      </Card>

      <Card className="overflow-hidden border-border/50 shadow-[var(--shadow-card)]">
        <div className="h-1 bg-gradient-to-r from-purple-500 to-pink-500" />
        <div className="p-6 space-y-4">
          <h3 className="font-semibold">Stripe Dashboard</h3>
          <p className="text-sm text-muted-foreground">
            Manage billing, subscriptions, payment links, and customer portal settings.
          </p>
          <Button variant="outline" onClick={() => window.open("https://dashboard.stripe.com", "_blank")}>
            <ExternalLink className="h-4 w-4 mr-2" /> Open Stripe Dashboard
          </Button>
        </div>
      </Card>

      <Card className="overflow-hidden border-border/50 shadow-[var(--shadow-card)]">
        <div className="h-1 bg-gradient-to-r from-green-500 to-emerald-500" />
        <div className="p-6 text-center">
          <Settings className="h-10 w-10 mx-auto mb-3 text-muted-foreground/40" />
          <h3 className="font-semibold mb-1">More Settings Coming Soon</h3>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            API key management, notification preferences, team roles, and white-label configuration are being built next.
          </p>
        </div>
      </Card>
    </div>
  );
}
