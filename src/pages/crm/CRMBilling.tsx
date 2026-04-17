import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { CreditCard, DollarSign, Users, TrendingUp, Calendar, AlertCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

export default function CRMBilling() {
  // Client profiles with tier info
  const { data: profiles = [] } = useQuery({
    queryKey: ["crm-billing-profiles"],
    queryFn: async () => {
      const { data } = await supabase
        .from("client_profiles")
        .select("id, business_name, contact_name, contact_email, current_tier, trial_status, trial_started_at, trial_end_date, created_at")
        .order("created_at", { ascending: false });
      return data || [];
    },
    refetchInterval: 30000,
  });

  // Stripe customers
  const { data: stripeCustomers = [] } = useQuery({
    queryKey: ["crm-stripe-customers"],
    queryFn: async () => {
      const { data } = await supabase
        .from("stripe_customers")
        .select("*")
        .order("created_at", { ascending: false });
      return data || [];
    },
    refetchInterval: 30000,
  });

  // Subscriptions
  const { data: subscriptions = [] } = useQuery({
    queryKey: ["crm-subscriptions"],
    queryFn: async () => {
      const { data } = await supabase
        .from("subscriptions")
        .select("*")
        .order("created_at", { ascending: false });
      return data || [];
    },
    refetchInterval: 30000,
  });

  // Payment events
  const { data: payments = [] } = useQuery({
    queryKey: ["crm-payment-events"],
    queryFn: async () => {
      const { data } = await supabase
        .from("payment_events")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50);
      return data || [];
    },
    refetchInterval: 30000,
  });

  // Invoices
  const { data: invoices = [] } = useQuery({
    queryKey: ["crm-invoices"],
    queryFn: async () => {
      const { data } = await supabase
        .from("invoices")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50);
      return data || [];
    },
    refetchInterval: 30000,
  });

  const tierCounts = profiles.reduce((acc: Record<string, number>, p: any) => {
    const tier = p.current_tier || "none";
    acc[tier] = (acc[tier] || 0) + 1;
    return acc;
  }, {});

  const activeSubs = subscriptions.filter((s: any) => s.status === "active").length;
  const trialUsers = profiles.filter((p: any) => p.trial_status === "active").length;

  const tierColor: Record<string, string> = {
    starter: "bg-blue-500/20 text-blue-500",
    foundation: "bg-cyan-500/20 text-cyan-500",
    essential: "bg-purple-500/20 text-purple-500",
    growth: "bg-orange-500/20 text-orange-500",
    pro: "bg-yellow-500/20 text-yellow-500",
    enterprise: "bg-red-500/20 text-red-500",
    none: "bg-muted text-muted-foreground",
  };

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold">Billing Overview</h1>
        <p className="text-sm text-muted-foreground">Subscription status, payments, and revenue across all clients</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="overflow-hidden border-border/50 shadow-[var(--shadow-card)]">
          <div className="h-1 bg-gradient-to-r from-green-500 to-emerald-500" />
          <div className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-green-500/20 flex items-center justify-center">
                <DollarSign className="h-5 w-5 text-green-500" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Active Subscriptions</p>
                <p className="text-2xl font-bold">{activeSubs}</p>
              </div>
            </div>
          </div>
        </Card>

        <Card className="overflow-hidden border-border/50 shadow-[var(--shadow-card)]">
          <div className="h-1 bg-gradient-to-r from-blue-500 to-cyan-500" />
          <div className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center">
                <Users className="h-5 w-5 text-blue-500" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Active Trials</p>
                <p className="text-2xl font-bold">{trialUsers}</p>
              </div>
            </div>
          </div>
        </Card>

        <Card className="overflow-hidden border-border/50 shadow-[var(--shadow-card)]">
          <div className="h-1 bg-gradient-to-r from-purple-500 to-pink-500" />
          <div className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-500/20 flex items-center justify-center">
                <CreditCard className="h-5 w-5 text-purple-500" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Stripe Customers</p>
                <p className="text-2xl font-bold">{stripeCustomers.length}</p>
              </div>
            </div>
          </div>
        </Card>

        <Card className="overflow-hidden border-border/50 shadow-[var(--shadow-card)]">
          <div className="h-1 bg-gradient-to-r from-orange-500 to-yellow-500" />
          <div className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-orange-500/20 flex items-center justify-center">
                <TrendingUp className="h-5 w-5 text-orange-500" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total Payments</p>
                <p className="text-2xl font-bold">{payments.length}</p>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Tier Distribution */}
      <Card className="overflow-hidden border-border/50 shadow-[var(--shadow-card)]">
        <div className="h-1 bg-gradient-to-r from-primary to-accent" />
        <div className="p-4">
          <h3 className="text-sm font-semibold mb-3">Client Tier Distribution</h3>
          <div className="flex flex-wrap gap-2">
            {Object.entries(tierCounts).map(([tier, count]) => (
              <div key={tier} className={`px-3 py-2 rounded-lg flex items-center gap-2 ${tierColor[tier] || 'bg-muted'}`}>
                <span className="text-sm font-bold">{count as number}</span>
                <span className="text-xs capitalize">{tier}</span>
              </div>
            ))}
          </div>
        </div>
      </Card>

      <div className="grid lg:grid-cols-2 gap-4">
        {/* Recent Payments */}
        <Card className="overflow-hidden border-border/50 shadow-[var(--shadow-card)]">
          <div className="h-1 bg-green-500" />
          <div className="p-4">
            <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-green-500" /> Recent Payments
            </h3>
            <div className="space-y-2">
              {payments.length === 0 && (
                <p className="text-xs text-muted-foreground py-4 text-center">No payment events recorded yet.</p>
              )}
              {payments.slice(0, 10).map((p: any) => (
                <div key={p.id} className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/30 transition-colors">
                  <div>
                    <p className="text-sm font-medium">{p.event_type || "Payment"}</p>
                    <p className="text-[10px] text-muted-foreground">{format(new Date(p.created_at), "MMM d, yyyy h:mm a")}</p>
                  </div>
                  {p.amount && (
                    <span className="text-sm font-bold text-green-500">${(p.amount / 100).toFixed(2)}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </Card>

        {/* Invoices */}
        <Card className="overflow-hidden border-border/50 shadow-[var(--shadow-card)]">
          <div className="h-1 bg-blue-500" />
          <div className="p-4">
            <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-blue-500" /> Recent Invoices
            </h3>
            <div className="space-y-2">
              {invoices.length === 0 && (
                <p className="text-xs text-muted-foreground py-4 text-center">No invoices recorded yet.</p>
              )}
              {invoices.slice(0, 10).map((inv: any) => (
                <div key={inv.id} className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/30 transition-colors">
                  <div>
                    <p className="text-sm font-medium">{inv.description || `Invoice #${inv.id.slice(0, 8)}`}</p>
                    <p className="text-[10px] text-muted-foreground">{format(new Date(inv.created_at), "MMM d, yyyy")}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className={`text-[10px] ${inv.status === 'paid' ? 'text-green-500 border-green-500/30' : inv.status === 'overdue' ? 'text-red-500 border-red-500/30' : ''}`}>
                      {inv.status}
                    </Badge>
                    {inv.amount && <span className="text-sm font-medium">${(inv.amount / 100).toFixed(2)}</span>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {/* Trials expiring soon */}
      <Card className="overflow-hidden border-border/50 shadow-[var(--shadow-card)]">
        <div className="h-1 bg-gradient-to-r from-yellow-500 to-orange-500" />
        <div className="p-4">
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-yellow-500" /> Trial Status
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/50">
                  <th className="text-left p-2 text-xs text-muted-foreground">Client</th>
                  <th className="text-left p-2 text-xs text-muted-foreground">Tier</th>
                  <th className="text-left p-2 text-xs text-muted-foreground">Trial Status</th>
                  <th className="text-left p-2 text-xs text-muted-foreground">Trial End</th>
                </tr>
              </thead>
              <tbody>
                {profiles.filter((p: any) => p.trial_status).slice(0, 15).map((p: any) => (
                  <tr key={p.id} className="border-b border-border/20 hover:bg-muted/20">
                    <td className="p-2">
                      <p className="font-medium">{p.business_name || p.contact_name || p.contact_email}</p>
                    </td>
                    <td className="p-2">
                      <Badge variant="outline" className={`text-[10px] ${tierColor[p.current_tier] || ''}`}>
                        {p.current_tier || "none"}
                      </Badge>
                    </td>
                    <td className="p-2">
                      <Badge variant="outline" className={`text-[10px] ${p.trial_status === 'active' ? 'text-green-500 border-green-500/30' : 'text-muted-foreground'}`}>
                        {p.trial_status}
                      </Badge>
                    </td>
                    <td className="p-2 text-xs text-muted-foreground">
                      {p.trial_end_date ? format(new Date(p.trial_end_date), "MMM d, yyyy") : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Card>
    </div>
  );
}
