// src/pages/admin/TemplateInsights.tsx
import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, TrendingUp, TrendingDown, Minus, Bot, Target, BarChart3 } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from "recharts";

export default function TemplateInsights() {
  const { slug } = useParams<{ slug: string }>();

  // Load template
  const { data: template } = useQuery({
    queryKey: ["template-insights", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("call_templates")
        .select("*")
        .eq("slug", slug!)
        .eq("status", "active")
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!slug,
  });

  // Load test runs for quality trajectory
  const { data: testRuns } = useQuery({
    queryKey: ["template-test-runs", template?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("call_test_runs")
        .select("id, quality_score, fields_captured, fields_total, per_field_timing, test_tier, test_bot_profile_id, created_at, status")
        .eq("template_id", template!.id)
        .eq("status", "complete")
        .order("created_at", { ascending: true })
        .limit(100);
      if (error) throw error;
      return data;
    },
    enabled: !!template?.id,
  });

  // Load optimizations for change-point annotations
  const { data: optimizations } = useQuery({
    queryKey: ["template-optimizations", template?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("call_optimizations")
        .select("id, change_type, change_description, score_before, score_after, status, created_at")
        .eq("source_template_id", template!.id)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data;
    },
    enabled: !!template?.id,
  });

  // Load fields for field health
  const { data: fields } = useQuery({
    queryKey: ["template-fields", template?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("call_template_fields")
        .select("field_key, field_label, is_during_call, is_required")
        .eq("template_id", template!.id)
        .eq("is_during_call", true);
      if (error) throw error;
      return data;
    },
    enabled: !!template?.id,
  });

  // Load top bot profiles
  const { data: topBots } = useQuery({
    queryKey: ["top-bot-profiles"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("test_bot_profiles")
        .select("id, name, effectiveness_score, test_run_count")
        .eq("is_active", true)
        .order("effectiveness_score", { ascending: false })
        .limit(5);
      if (error) throw error;
      return data;
    },
  });

  // Build quality trajectory chart data
  const chartData = testRuns?.filter(r => r.quality_score != null).map((r, i) => ({
    index: i + 1,
    score: r.quality_score,
    date: new Date(r.created_at).toLocaleDateString(),
    tier: r.test_tier,
  })) || [];

  // Build field health stats
  const fieldHealth = fields?.map(f => {
    const runsWithField = testRuns?.filter(r => r.per_field_timing) || [];
    const captured = runsWithField.filter(r => f.field_key in (r.per_field_timing as any)).length;
    const total = runsWithField.length;
    const rate = total > 0 ? captured / total : 0;

    // Trend: compare last 5 vs previous 5
    const recent = runsWithField.slice(-5);
    const previous = runsWithField.slice(-10, -5);
    const recentRate = recent.length > 0 ? recent.filter(r => f.field_key in (r.per_field_timing as any)).length / recent.length : 0;
    const prevRate = previous.length > 0 ? previous.filter(r => f.field_key in (r.per_field_timing as any)).length / previous.length : 0;
    const trend = recentRate - prevRate;

    return { ...f, rate, trend, captured, total };
  }) || [];

  // Summary stats
  const gradedRuns = testRuns?.filter(r => r.quality_score != null) || [];
  const firstScore = gradedRuns[0]?.quality_score ?? 0;
  const lastScore = gradedRuns[gradedRuns.length - 1]?.quality_score ?? 0;

  if (!template) {
    return <div className="p-8 text-muted-foreground">Loading template insights...</div>;
  }

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link to={`/admin/call-composer/${slug}`}>
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4 mr-1" /> Back to Template
          </Button>
        </Link>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <BarChart3 className="h-6 w-6" />
          {template.name} — Insights
        </h1>
      </div>

      {/* Summary card */}
      <Card className="p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">Quality Trajectory</p>
            <p className="text-3xl font-bold">
              {firstScore.toFixed(0)} → {lastScore.toFixed(0)}
            </p>
            <p className="text-sm text-muted-foreground">
              Over {gradedRuns.length} graded test calls
            </p>
          </div>
          <div className="text-right">
            <Badge variant={lastScore - firstScore > 0 ? "default" : "outline"} className="text-lg px-3 py-1">
              {lastScore - firstScore > 0 ? "+" : ""}{(lastScore - firstScore).toFixed(1)} pts
            </Badge>
            <p className="text-xs text-muted-foreground mt-1">
              {optimizations?.filter(o => o.status === "accepted").length || 0} accepted optimizations
            </p>
          </div>
        </div>
      </Card>

      {/* Quality score chart */}
      {chartData.length > 0 && (
        <Card className="p-5">
          <h3 className="text-sm font-medium mb-3">Quality Score Over Time</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="index" stroke="hsl(var(--muted-foreground))" fontSize={12} />
              <YAxis domain={[0, 100]} stroke="hsl(var(--muted-foreground))" fontSize={12} />
              <Tooltip
                contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }}
                formatter={(value: number) => [value.toFixed(1), "Score"]}
                labelFormatter={(label) => `Test #${label}`}
              />
              <Line type="monotone" dataKey="score" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
              {/* Mark accepted optimizations as reference lines */}
              {optimizations?.filter(o => o.status === "accepted").map((o, i) => {
                const matchIdx = chartData.findIndex(d => new Date(d.date) >= new Date(o.created_at));
                return matchIdx >= 0 ? (
                  <ReferenceLine key={o.id} x={matchIdx + 1} stroke="hsl(var(--primary))" strokeDasharray="3 3" opacity={0.5} />
                ) : null;
              })}
            </LineChart>
          </ResponsiveContainer>
        </Card>
      )}

      {/* Field health + Bot leaderboard side by side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Field health */}
        <Card className="p-5">
          <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
            <Target className="h-4 w-4" /> Field Health
          </h3>
          <div className="space-y-2">
            {fieldHealth.map(f => (
              <div key={f.field_key} className="flex items-center justify-between text-sm">
                <span>{f.field_label}</span>
                <div className="flex items-center gap-2">
                  <div className="w-24 bg-muted rounded-full h-2">
                    <div
                      className="bg-primary rounded-full h-2 transition-all"
                      style={{ width: `${f.rate * 100}%` }}
                    />
                  </div>
                  <span className="text-xs text-muted-foreground w-10 text-right">
                    {(f.rate * 100).toFixed(0)}%
                  </span>
                  <span className="w-4">
                    {f.trend > 0.05 ? <TrendingUp className="h-3 w-3 text-green-400" /> :
                     f.trend < -0.05 ? <TrendingDown className="h-3 w-3 text-red-400" /> :
                     <Minus className="h-3 w-3 text-muted-foreground" />}
                  </span>
                </div>
              </div>
            ))}
            {fieldHealth.length === 0 && (
              <p className="text-sm text-muted-foreground">No field data yet</p>
            )}
          </div>
        </Card>

        {/* Bot leaderboard */}
        <Card className="p-5">
          <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
            <Bot className="h-4 w-4" /> Top Test Bots
          </h3>
          <div className="space-y-2">
            {topBots?.map((bot: any, i: number) => (
              <div key={bot.id} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground w-4">#{i + 1}</span>
                  <span>{bot.name}</span>
                </div>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span>{bot.effectiveness_score.toFixed(1)} eff</span>
                  <span>{bot.test_run_count} runs</span>
                </div>
              </div>
            ))}
            {(!topBots || topBots.length === 0) && (
              <p className="text-sm text-muted-foreground">No bot data yet</p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
