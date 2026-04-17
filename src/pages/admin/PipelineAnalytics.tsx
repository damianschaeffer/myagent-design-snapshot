import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DollarSign, TrendingUp, Clock, AlertTriangle, ArrowDown, ArrowUp, Target, Loader2 } from "lucide-react";
import { useState, useMemo } from "react";

const STAGE_WEIGHTS: Record<string, number> = {
  new: 10,
  qualified: 25,
  proposal: 50,
  negotiation: 75,
  won: 100,
  lost: 0,
};

const STAGE_LABELS: Record<string, string> = {
  new: "New",
  qualified: "Qualified",
  proposal: "Proposal",
  negotiation: "Negotiation",
  won: "Won",
  lost: "Lost",
};

export default function PipelineAnalytics() {
  const [timeRange, setTimeRange] = useState("30");

  const { data: deals, isLoading } = useQuery({
    queryKey: ["pipeline-analytics-deals"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("deals")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });

  const { data: stageHistory } = useQuery({
    queryKey: ["deal-stage-history"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("deal_stage_history")
        .select("*")
        .order("changed_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      return data || [];
    },
  });

  const analytics = useMemo(() => {
    if (!deals) return null;

    const now = new Date();
    const cutoff = new Date(now.getTime() - parseInt(timeRange) * 24 * 60 * 60 * 1000);
    const recentDeals = deals.filter((d) => new Date(d.created_at) >= cutoff);
    const openDeals = deals.filter((d) => d.stage !== "won" && d.stage !== "lost");
    const wonDeals = deals.filter((d) => d.stage === "won");
    const lostDeals = deals.filter((d) => d.stage === "lost");

    // Weighted pipeline value
    const weightedValue = openDeals.reduce((sum, d) => {
      const weight = (STAGE_WEIGHTS[d.stage] || 10) / 100;
      return sum + (d.value || 0) * weight;
    }, 0);

    const totalPipelineValue = openDeals.reduce((sum, d) => sum + (d.value || 0), 0);
    const totalWonValue = wonDeals.reduce((sum, d) => sum + (d.value || 0), 0);

    // Win rate
    const closedDeals = wonDeals.length + lostDeals.length;
    const winRate = closedDeals > 0 ? (wonDeals.length / closedDeals) * 100 : 0;

    // Average deal velocity (days from created to closed_won)
    const velocities = wonDeals
      .filter((d) => d.closed_at)
      .map((d) => (new Date(d.closed_at!).getTime() - new Date(d.created_at).getTime()) / (1000 * 60 * 60 * 24));
    const avgVelocity = velocities.length > 0 ? velocities.reduce((a, b) => a + b, 0) / velocities.length : 0;

    // Stage distribution
    const stageDistribution = openDeals.reduce<Record<string, { count: number; value: number }>>((acc, d) => {
      if (!acc[d.stage]) acc[d.stage] = { count: 0, value: 0 };
      acc[d.stage].count++;
      acc[d.stage].value += d.value || 0;
      return acc;
    }, {});

    // Stage conversion (drop-off analysis)
    const stageOrder = ["new", "qualified", "proposal", "negotiation", "won"];
    const stageConversion = stageOrder.map((stage, i) => {
      const inStage = deals.filter((d) => {
        const stageIdx = stageOrder.indexOf(d.stage);
        return stageIdx >= i || d.stage === "lost";
      }).length;
      return { stage, count: inStage };
    });

    // Stale deals (no activity in 7+ days)
    const staleDeals = openDeals.filter((d) => {
      const lastUpdate = new Date(d.updated_at);
      return (now.getTime() - lastUpdate.getTime()) / (1000 * 60 * 60 * 24) > 7;
    });

    return {
      totalPipelineValue,
      weightedValue,
      totalWonValue,
      winRate,
      avgVelocity,
      openDeals: openDeals.length,
      wonDeals: wonDeals.length,
      lostDeals: lostDeals.length,
      stageDistribution,
      stageConversion,
      staleDeals,
      recentDeals: recentDeals.length,
    };
  }, [deals, timeRange]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!analytics) return null;

  const formatCurrency = (v: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(v);

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Pipeline Analytics</h1>
          <p className="text-sm text-muted-foreground">Revenue forecasting & deal intelligence</p>
        </div>
        <Select value={timeRange} onValueChange={setTimeRange}>
          <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="7">Last 7 days</SelectItem>
            <SelectItem value="30">Last 30 days</SelectItem>
            <SelectItem value="90">Last 90 days</SelectItem>
            <SelectItem value="365">Last year</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center gap-2 text-muted-foreground text-xs font-medium mb-1">
              <Target className="h-3.5 w-3.5" /> Weighted Forecast
            </div>
            <p className="text-2xl font-bold">{formatCurrency(analytics.weightedValue)}</p>
            <p className="text-[11px] text-muted-foreground mt-1">
              of {formatCurrency(analytics.totalPipelineValue)} total pipeline
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center gap-2 text-muted-foreground text-xs font-medium mb-1">
              <DollarSign className="h-3.5 w-3.5" /> Won Revenue
            </div>
            <p className="text-2xl font-bold text-emerald-500">{formatCurrency(analytics.totalWonValue)}</p>
            <p className="text-[11px] text-muted-foreground mt-1">{analytics.wonDeals} closed won</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center gap-2 text-muted-foreground text-xs font-medium mb-1">
              <TrendingUp className="h-3.5 w-3.5" /> Win Rate
            </div>
            <p className="text-2xl font-bold">{analytics.winRate.toFixed(1)}%</p>
            <p className="text-[11px] text-muted-foreground mt-1">
              {analytics.wonDeals}W / {analytics.lostDeals}L
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center gap-2 text-muted-foreground text-xs font-medium mb-1">
              <Clock className="h-3.5 w-3.5" /> Avg Velocity
            </div>
            <p className="text-2xl font-bold">{analytics.avgVelocity.toFixed(1)}d</p>
            <p className="text-[11px] text-muted-foreground mt-1">days to close</p>
          </CardContent>
        </Card>
      </div>

      {/* Stage Distribution */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Stage Distribution</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {Object.entries(STAGE_LABELS)
            .filter(([key]) => key !== "won" && key !== "lost")
            .map(([stage, label]) => {
              const data = analytics.stageDistribution[stage] || { count: 0, value: 0 };
              const pct = analytics.openDeals > 0 ? (data.count / analytics.openDeals) * 100 : 0;
              return (
                <div key={stage} className="flex items-center gap-3">
                  <span className="text-sm w-28 shrink-0">{label}</span>
                  <div className="flex-1">
                    <Progress value={pct} className="h-2.5" />
                  </div>
                  <span className="text-sm font-medium w-8 text-right">{data.count}</span>
                  <span className="text-xs text-muted-foreground w-24 text-right">
                    {formatCurrency(data.value)}
                  </span>
                </div>
              );
            })}
        </CardContent>
      </Card>

      {/* Conversion Funnel + Stale Deals */}
      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Conversion Funnel</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {analytics.stageConversion.map((s, i) => {
              const prev = i > 0 ? analytics.stageConversion[i - 1].count : s.count;
              const dropOff = prev > 0 ? ((prev - s.count) / prev) * 100 : 0;
              return (
                <div key={s.stage} className="flex items-center gap-3">
                  <span className="text-sm w-28 shrink-0">{STAGE_LABELS[s.stage] || s.stage}</span>
                  <span className="text-sm font-medium w-8">{s.count}</span>
                  {i > 0 && dropOff > 0 && (
                    <Badge variant="outline" className="text-[10px] text-destructive border-destructive/20">
                      <ArrowDown className="h-2.5 w-2.5 mr-0.5" />
                      {dropOff.toFixed(0)}% drop
                    </Badge>
                  )}
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Stale Deals</CardTitle>
              {analytics.staleDeals.length > 0 && (
                <Badge variant="destructive" className="text-xs">
                  <AlertTriangle className="h-3 w-3 mr-1" />
                  {analytics.staleDeals.length} at risk
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {analytics.staleDeals.length === 0 ? (
              <p className="text-sm text-muted-foreground">No stale deals — all active!</p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {analytics.staleDeals.slice(0, 10).map((deal) => {
                  const daysStale = Math.floor(
                    (Date.now() - new Date(deal.updated_at).getTime()) / (1000 * 60 * 60 * 24)
                  );
                  return (
                    <div key={deal.id} className="flex items-center justify-between text-sm p-2 rounded-lg bg-muted/30">
                      <div>
                        <span className="font-medium">{deal.title || "Untitled"}</span>
                        <span className="text-muted-foreground ml-2 text-xs">
                          {STAGE_LABELS[deal.stage] || deal.stage}
                        </span>
                      </div>
                      <Badge variant="outline" className="text-destructive text-[10px]">
                        {daysStale}d idle
                      </Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
