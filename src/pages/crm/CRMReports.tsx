import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { BarChart3, TrendingUp, DollarSign, Users, Phone, Handshake } from "lucide-react";
import { Card } from "@/components/ui/card";
import { subDays } from "date-fns";

export default function CRMReports() {
  const thirtyAgo = subDays(new Date(), 30).toISOString();
  const sevenAgo = subDays(new Date(), 7).toISOString();

  const { data: stats } = useQuery({
    queryKey: ["crm-reports"],
    queryFn: async () => {
      const [
        leads30, leads7, dealsWon, dealsLost, dealsOpen,
        calls30, calls7, profilesTotal
      ] = await Promise.all([
        supabase.from("leads").select("id", { count: "exact", head: true }).neq("status", "junk").gte("created_at", thirtyAgo),
        supabase.from("leads").select("id", { count: "exact", head: true }).neq("status", "junk").gte("created_at", sevenAgo),
        supabase.from("deals").select("value").eq("stage", "won").gte("closed_at", thirtyAgo),
        supabase.from("deals").select("id", { count: "exact", head: true }).eq("stage", "lost").gte("closed_at", thirtyAgo),
        supabase.from("deals").select("id, value").not("stage", "in", '("won","lost")'),
        supabase.from("calls").select("id", { count: "exact", head: true }).gte("started_at", thirtyAgo),
        supabase.from("calls").select("id", { count: "exact", head: true }).gte("started_at", sevenAgo),
        supabase.from("client_profiles").select("id", { count: "exact", head: true }),
      ]);

      const wonRevenue = ((dealsWon.data || []) as any[]).reduce((s, d) => s + (d.value || 0), 0);
      const openPipeline = ((dealsOpen.data || []) as any[]).reduce((s, d) => s + (d.value || 0), 0);

      return {
        leads30: leads30.count || 0,
        leads7: leads7.count || 0,
        wonRevenue,
        lostDeals: dealsLost.count || 0,
        openPipeline,
        openDeals: (dealsOpen.data || []).length,
        calls30: calls30.count || 0,
        calls7: calls7.count || 0,
        totalClients: profilesTotal.count || 0,
      };
    },
    refetchInterval: 60000,
  });

  const metrics = [
    { label: "New Leads (30d)", value: stats?.leads30 ?? "—", sub: `${stats?.leads7 ?? 0} this week`, icon: Users, color: "bg-blue-500/20 text-blue-400" },
    { label: "Revenue Won (30d)", value: `$${((stats?.wonRevenue ?? 0) / 1000).toFixed(1)}k`, sub: `${stats?.lostDeals ?? 0} deals lost`, icon: DollarSign, color: "bg-green-500/20 text-green-400" },
    { label: "Open Pipeline", value: `$${((stats?.openPipeline ?? 0) / 1000).toFixed(1)}k`, sub: `${stats?.openDeals ?? 0} active deals`, icon: Handshake, color: "bg-purple-500/20 text-purple-400" },
    { label: "Calls (30d)", value: stats?.calls30 ?? "—", sub: `${stats?.calls7 ?? 0} this week`, icon: Phone, color: "bg-orange-500/20 text-orange-400" },
    { label: "Total Clients", value: stats?.totalClients ?? "—", sub: "Active profiles", icon: Users, color: "bg-cyan-500/20 text-cyan-400" },
    { label: "Win Rate", value: stats ? `${stats.wonRevenue > 0 && stats.lostDeals > 0 ? Math.round((stats.wonRevenue / (stats.wonRevenue + stats.lostDeals)) * 100) : "—"}%` : "—", sub: "Won vs Lost", icon: TrendingUp, color: "bg-yellow-500/20 text-yellow-400" },
  ];

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold">Reports</h1>
        <p className="text-sm text-muted-foreground">Agency-wide performance metrics</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        {metrics.map((m) => {
          const Icon = m.icon;
          return (
            <Card key={m.label} className="p-4 border-border/50">
              <div className="flex items-start gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${m.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{m.label}</p>
                  <p className="text-2xl font-bold">{m.value}</p>
                  <p className="text-xs text-muted-foreground">{m.sub}</p>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <Card className="p-6 border-border/50 text-center">
        <BarChart3 className="h-12 w-12 mx-auto mb-3 text-primary/40" />
        <h3 className="font-semibold mb-1">Advanced Charts Coming Soon</h3>
        <p className="text-sm text-muted-foreground max-w-md mx-auto">
          Revenue trends, lead source analysis, conversion funnels, and agent performance breakdowns are being built out next.
        </p>
      </Card>
    </div>
  );
}
