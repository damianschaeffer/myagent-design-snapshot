import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Users, Handshake, DollarSign, Phone, Calendar, TrendingUp,
  ArrowUpRight, ArrowDownRight, Clock, UserPlus, Star, AlertTriangle, CheckCircle2
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { format, subDays, startOfWeek, formatDistanceToNow } from "date-fns";
import { useNavigate } from "react-router-dom";

function StatCard({ label, value, sub, icon: Icon, trend, color, topColor, onClick }: {
  label: string; value: string | number; sub?: string;
  icon: any; trend?: { value: string; up: boolean }; color: string; topColor: string;
  onClick?: () => void;
}) {
  return (
    <Card
      className={`overflow-hidden border-border/50 shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-lg)] transition-all ${onClick ? 'cursor-pointer hover:border-primary/30' : ''}`}
      onClick={onClick}
    >
      <div className={`h-1 ${topColor}`} />
      <div className="p-4 flex items-start gap-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${color}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="text-2xl font-bold">{value}</p>
          {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
        </div>
        {trend && (
          <Badge variant="outline" className={`text-xs ${trend.up ? 'text-green-500 border-green-500/30' : 'text-red-500 border-red-500/30'}`}>
            {trend.up ? <ArrowUpRight className="h-3 w-3 mr-0.5" /> : <ArrowDownRight className="h-3 w-3 mr-0.5" />}
            {trend.value}
          </Badge>
        )}
      </div>
    </Card>
  );
}

export default function CRMDashboard() {
  const navigate = useNavigate();
  const sevenAgo = subDays(new Date(), 7).toISOString();
  const weekStart = startOfWeek(new Date()).toISOString();

  const { data: stats } = useQuery({
    queryKey: ["crm-dashboard-stats"],
    queryFn: async () => {
      const [
        leadsTotal, leadsNew, dealsTotal, dealsOpen, dealsWonVal,
        callsTotal, callsToday, appointmentsWeek, activitiesRecent, reviewsAvg
      ] = await Promise.all([
        supabase.from("leads").select("id", { count: "exact", head: true }).neq("status", "junk"),
        supabase.from("leads").select("id", { count: "exact", head: true }).neq("status", "junk").gte("created_at", sevenAgo),
        supabase.from("deals").select("id", { count: "exact", head: true }),
        supabase.from("deals").select("id", { count: "exact", head: true }).not("stage", "in", '("won","lost")'),
        supabase.from("deals").select("value").eq("stage", "won"),
        supabase.from("calls").select("id", { count: "exact", head: true }),
        supabase.from("calls").select("id", { count: "exact", head: true }).gte("started_at", new Date().toISOString().split("T")[0]),
        supabase.from("appointments").select("id", { count: "exact", head: true }).gte("start_time", weekStart),
        supabase.from("activities").select("*").order("created_at", { ascending: false }).limit(15),
        supabase.from("google_reviews").select("rating"),
      ]);

      const wonValues = (dealsWonVal.data || []) as { value: number | null }[];
      const totalRevenue = wonValues.reduce((s, d) => s + (d.value || 0), 0);
      const ratings = (reviewsAvg.data || []) as { rating: number }[];
      const avgRating = ratings.length > 0
        ? Math.round((ratings.reduce((s, r) => s + r.rating, 0) / ratings.length) * 10) / 10
        : null;

      return {
        leadsTotal: leadsTotal.count || 0,
        leadsNew: leadsNew.count || 0,
        dealsTotal: dealsTotal.count || 0,
        dealsOpen: dealsOpen.count || 0,
        totalRevenue,
        callsTotal: callsTotal.count || 0,
        callsToday: callsToday.count || 0,
        appointmentsWeek: appointmentsWeek.count || 0,
        activities: (activitiesRecent.data || []) as any[],
        avgRating,
      };
    },
    refetchInterval: 30000,
  });

  // Recent deals
  const { data: recentDeals = [] } = useQuery({
    queryKey: ["crm-recent-deals"],
    queryFn: async () => {
      const { data } = await supabase
        .from("deals")
        .select("*, leads(first_name, last_name, business_name)")
        .order("updated_at", { ascending: false })
        .limit(8);
      return data || [];
    },
    refetchInterval: 30000,
  });

  // Recent leads
  const { data: recentLeads = [] } = useQuery({
    queryKey: ["crm-recent-leads"],
    queryFn: async () => {
      const { data } = await supabase
        .from("leads")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(8);
      return data || [];
    },
    refetchInterval: 30000,
  });

  // Escalations
  const { data: escalations = [] } = useQuery({
    queryKey: ["crm-escalations"],
    queryFn: async () => {
      const { data } = await supabase
        .from("escalated_items")
        .select("*, client_profiles(contact_name, business_name)")
        .order("created_at", { ascending: false })
        .limit(20);
      return data || [];
    },
    refetchInterval: 15000,
  });

  const pendingEscalations = escalations.filter((e: any) => e.status === "pending");
  const resolvedEscalations = escalations.filter((e: any) => e.status === "resolved");

  const stageColor: Record<string, string> = {
    new: "bg-blue-500/20 text-blue-500",
    qualified: "bg-cyan-500/20 text-cyan-500",
    proposal: "bg-yellow-500/20 text-yellow-500",
    negotiation: "bg-orange-500/20 text-orange-500",
    won: "bg-green-500/20 text-green-500",
    lost: "bg-red-500/20 text-red-500",
  };

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold">Command Center</h1>
        <p className="text-sm text-muted-foreground">Your agency at a glance — all clients, all pipelines.</p>
      </div>

      {/* Stats Grid - Clickable */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label="Total Leads" value={stats?.leadsTotal ?? "—"} sub={`+${stats?.leadsNew ?? 0} this week`}
          icon={Users} color="bg-blue-500/20 text-blue-500" topColor="bg-blue-500"
          trend={stats?.leadsNew ? { value: `${stats.leadsNew} new`, up: true } : undefined}
          onClick={() => navigate("/admin/leads")}
        />
        <StatCard
          label="Open Deals" value={stats?.dealsOpen ?? "—"} sub={`${stats?.dealsTotal ?? 0} total`}
          icon={Handshake} color="bg-purple-500/20 text-purple-500" topColor="bg-purple-500"
          onClick={() => navigate("/admin/deals")}
        />
        <StatCard
          label="Revenue Won" value={`$${((stats?.totalRevenue ?? 0) / 1000).toFixed(1)}k`}
          sub="Closed deals" icon={DollarSign} color="bg-green-500/20 text-green-500" topColor="bg-green-500"
          onClick={() => navigate("/admin/billing")}
        />
        <StatCard
          label="Calls Today" value={stats?.callsToday ?? "—"} sub={`${stats?.callsTotal ?? 0} total`}
          icon={Phone} color="bg-orange-500/20 text-orange-500" topColor="bg-orange-500"
          onClick={() => navigate("/admin/calls")}
        />
      </div>

      {/* Secondary stats */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        <StatCard label="Appointments" value={stats?.appointmentsWeek ?? "—"} sub="This week"
          icon={Calendar} color="bg-cyan-500/20 text-cyan-500" topColor="bg-cyan-500"
          onClick={() => navigate("/admin/calendar")}
        />
        <StatCard label="Avg Rating" value={stats?.avgRating ?? "—"} sub="Google Reviews"
          icon={Star} color="bg-yellow-500/20 text-yellow-500" topColor="bg-yellow-500"
          onClick={() => navigate("/admin/reviews")}
        />
        <StatCard label="Activities" value={stats?.activities?.length ?? 0} sub="Recent actions"
          icon={TrendingUp} color="bg-pink-500/20 text-pink-500" topColor="bg-pink-500"
          onClick={() => navigate("/admin/activity")}
        />
      </div>

      {/* Two-column: Recent Deals + Recent Leads */}
      <div className="grid lg:grid-cols-2 gap-4">
        {/* Recent Deals */}
        <Card className="overflow-hidden border-border/50 shadow-[var(--shadow-card)]">
          <div className="h-1 bg-purple-500" />
          <div className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-sm flex items-center gap-2">
                <Handshake className="h-4 w-4 text-purple-500" /> Recent Deals
              </h3>
              <button onClick={() => navigate("/admin/deals")} className="text-xs text-primary hover:underline">View all →</button>
            </div>
            <div className="space-y-2">
              {recentDeals.length === 0 && (
                <p className="text-xs text-muted-foreground py-4 text-center">No deals yet — they'll appear here as your agents capture them.</p>
              )}
              {recentDeals.map((deal: any) => (
                <div key={deal.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/30 transition-colors cursor-pointer"
                  onClick={() => navigate("/admin/deals")}>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{deal.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {deal.leads?.business_name || `${deal.leads?.first_name || ''} ${deal.leads?.last_name || ''}`}
                    </p>
                  </div>
                  <Badge variant="outline" className={`text-[10px] ${stageColor[deal.stage] || ''}`}>
                    {deal.stage}
                  </Badge>
                  {deal.value && (
                    <span className="text-xs font-medium text-green-500">${deal.value.toLocaleString()}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </Card>

        {/* Recent Leads */}
        <Card className="overflow-hidden border-border/50 shadow-[var(--shadow-card)]">
          <div className="h-1 bg-blue-500" />
          <div className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-sm flex items-center gap-2">
                <UserPlus className="h-4 w-4 text-blue-500" /> Recent Leads
              </h3>
              <button onClick={() => navigate("/admin/leads")} className="text-xs text-primary hover:underline">View all →</button>
            </div>
            <div className="space-y-2">
              {recentLeads.length === 0 && (
                <p className="text-xs text-muted-foreground py-4 text-center">No leads yet — call data will populate here automatically.</p>
              )}
              {recentLeads.map((lead: any) => (
                <div key={lead.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/30 transition-colors cursor-pointer"
                  onClick={() => navigate("/admin/leads")}>
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-medium text-xs shrink-0">
                    {lead.first_name?.charAt(0) || '?'}{lead.last_name?.charAt(0) || ''}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {lead.first_name || lead.last_name ? `${lead.first_name || ''} ${lead.last_name || ''}`.trim() : lead.phone || 'Unknown'}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">{lead.business_name} {lead.email && `· ${lead.email}`}</p>
                  </div>
                  <div className="text-right shrink-0">
                    {lead.lead_score && (
                      <Badge variant="outline" className="text-[10px]">{lead.lead_score}pts</Badge>
                    )}
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      {format(new Date(lead.created_at), "MMM d")}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {/* Escalations */}
      {escalations.length > 0 && (
        <Card className="overflow-hidden border-border/50 shadow-[var(--shadow-card)]">
          <div className="h-1 bg-gradient-to-r from-yellow-500 to-orange-500" />
          <div className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-sm flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-yellow-500" /> Escalations
              </h3>
              {pendingEscalations.length > 0 && (
                <Badge className="bg-yellow-500/20 text-yellow-600 border-yellow-500/30 text-[10px]">
                  {pendingEscalations.length} pending
                </Badge>
              )}
            </div>
            <div className="space-y-2">
              {pendingEscalations.map((esc: any) => (
                <div key={esc.id} className="flex items-start gap-3 p-2 rounded-lg bg-yellow-500/5 border border-yellow-500/10">
                  <div className="w-2 h-2 rounded-full bg-yellow-500 mt-1.5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <Badge variant="outline" className="text-[10px] bg-yellow-500/10 text-yellow-600 border-yellow-500/30">
                        Pending Escalation
                      </Badge>
                    </div>
                    <p className="text-sm font-medium">
                      {esc.client_profiles?.contact_name || esc.client_profiles?.business_name || "Unknown Client"}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {esc.original_message?.substring(0, 100)}{esc.original_message?.length > 100 ? "…" : ""}
                    </p>
                  </div>
                  <span className="text-[10px] text-muted-foreground shrink-0">
                    {formatDistanceToNow(new Date(esc.created_at), { addSuffix: true })}
                  </span>
                </div>
              ))}
              {resolvedEscalations.map((esc: any) => {
                const resolveTime = esc.resolved_at && esc.created_at
                  ? formatDistanceToNow(new Date(esc.created_at), { includeSeconds: true })
                  : null;
                return (
                  <div key={esc.id} className="flex items-start gap-3 p-2 rounded-lg hover:bg-muted/30 transition-colors">
                    <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <Badge variant="outline" className="text-[10px] bg-green-500/10 text-green-600 border-green-500/30">
                          Resolved
                        </Badge>
                        {esc.resolved_by && (
                          <span className="text-[10px] text-muted-foreground">by {esc.resolved_by}</span>
                        )}
                      </div>
                      <p className="text-sm font-medium">
                        {esc.client_profiles?.contact_name || esc.client_profiles?.business_name || "Unknown Client"}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {esc.original_message?.substring(0, 100)}{esc.original_message?.length > 100 ? "…" : ""}
                      </p>
                      {esc.resolution && (
                        <p className="text-xs text-green-600/80 mt-0.5 truncate">
                          Resolution: {esc.resolution.substring(0, 80)}{esc.resolution.length > 80 ? "…" : ""}
                        </p>
                      )}
                    </div>
                    <span className="text-[10px] text-muted-foreground shrink-0">
                      {resolveTime && `Resolved in ${resolveTime}`}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </Card>
      )}

      {/* Activity Feed */}
      <Card className="overflow-hidden border-border/50 shadow-[var(--shadow-card)]">
        <div className="h-1 bg-gradient-to-r from-primary to-accent" />
        <div className="p-4">
          <h3 className="font-semibold text-sm flex items-center gap-2 mb-3">
            <Clock className="h-4 w-4 text-primary" /> Recent Activity
          </h3>
          <div className="space-y-2">
            {(!stats?.activities || stats.activities.length === 0) && (
              <p className="text-xs text-muted-foreground py-4 text-center">Activity feed will populate as agents interact with leads and deals.</p>
            )}
            {stats?.activities?.map((act: any) => (
              <div key={act.id} className="flex items-start gap-3 p-2 rounded-lg hover:bg-muted/30 transition-colors">
                <div className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm">
                    <span className="font-medium">{act.activity_type}</span>
                    {act.subject && <span className="text-muted-foreground"> — {act.subject}</span>}
                  </p>
                  {act.body && <p className="text-xs text-muted-foreground truncate">{act.body}</p>}
                </div>
                <span className="text-[10px] text-muted-foreground shrink-0">
                  {format(new Date(act.created_at), "MMM d, h:mm a")}
                </span>
              </div>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
}
