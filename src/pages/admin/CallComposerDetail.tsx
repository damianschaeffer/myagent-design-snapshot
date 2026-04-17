import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Panel, PanelGroup, PanelResizeHandle } from "react-resizable-panels";
import {
  ArrowLeft, Loader2, Save, Copy, Play, ChevronUp, ChevronDown,
  Star, FlaskConical, Sparkles, Clock, CheckCircle, XCircle, AlertTriangle, Phone, Mic, User,
} from "lucide-react";
import { toast } from "sonner";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { TemplateSuggestions } from "@/components/admin/TemplateSuggestions";
import { WhatWeLearned } from "@/components/admin/WhatWeLearned";
import { AutoOptimizeSettings } from "@/components/admin/AutoOptimizeSettings";
import { TestBotProfiles } from "@/components/admin/TestBotProfiles";
import { CallTimeline } from "@/components/call-composer/CallTimeline";
import { PhaseEditor } from "@/components/call-composer/PhaseEditor";

const STATUS_STYLES: Record<string, string> = {
  active: "bg-green-500/10 text-green-400 border-green-500/20",
  testing: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
  rejected: "bg-red-500/10 text-red-400 border-red-500/20",
  draft: "bg-slate-500/10 text-slate-400 border-slate-500/20",
  archived: "bg-slate-500/10 text-slate-400 border-slate-500/20",
};

const OPT_STATUS_STYLES: Record<string, { style: string; icon: any }> = {
  accepted: { style: "bg-green-500/10 text-green-400 border-green-500/20", icon: CheckCircle },
  rejected: { style: "bg-red-500/10 text-red-400 border-red-500/20", icon: XCircle },
  testing: { style: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20", icon: AlertTriangle },
  proposed: { style: "bg-blue-500/10 text-blue-400 border-blue-500/20", icon: Sparkles },
};

// ---------- Editor Tab (V2: replaced by CallTimeline + PhaseEditor split panel) ----------
function EditorTab_LEGACY({ template, fields, onSave }: { template: any; fields: any[]; onSave: (t: any) => void }) {
  const [systemPrompt, setSystemPrompt] = useState(template.system_prompt || "");
  const [warmth, setWarmth] = useState(template.tone_warmth ?? 0.5);
  const [humor, setHumor] = useState(template.tone_humor ?? 0.3);
  const [formality, setFormality] = useState(template.tone_formality ?? 0.5);
  const [targetDuration, setTargetDuration] = useState(template.target_duration_seconds ?? 180);
  const [localFields, setLocalFields] = useState(fields);
  const queryClient = useQueryClient();

  const moveField = (index: number, direction: "up" | "down") => {
    const newFields = [...localFields];
    const swapIdx = direction === "up" ? index - 1 : index + 1;
    if (swapIdx < 0 || swapIdx >= newFields.length) return;
    [newFields[index], newFields[swapIdx]] = [newFields[swapIdx], newFields[index]];
    // Update sort_order
    newFields.forEach((f, i) => (f.sort_order = i));
    setLocalFields(newFields);
  };

  const reorderMutation = useMutation({
    mutationFn: async () => {
      for (const field of localFields) {
        await (supabase as any)
          .from("call_template_fields")
          .update({ sort_order: field.sort_order })
          .eq("id", field.id);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["call-template-fields"] });
      toast.success("Field order saved");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const handleSave = () => {
    onSave({
      ...template,
      system_prompt: systemPrompt,
      tone_warmth: warmth,
      tone_humor: humor,
      tone_formality: formality,
      target_duration_seconds: targetDuration,
    });
    if (localFields.some((f, i) => f.sort_order !== fields[i]?.sort_order)) {
      reorderMutation.mutate();
    }
  };

  const charCount = systemPrompt.length;

  return (
    <div className="space-y-6">
      {/* System Prompt */}
      <Card className="p-5 border-slate-700/60 bg-slate-900/50 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">System Prompt</h3>
          <span className={`text-xs ${charCount > 200 ? "text-yellow-400" : "text-muted-foreground"}`}>
            {charCount} chars {charCount > 200 && "- consider shortening"}
          </span>
        </div>
        <Textarea
          value={systemPrompt}
          onChange={(e) => setSystemPrompt(e.target.value)}
          rows={5}
          placeholder="You are a friendly agent calling to..."
          className="bg-slate-800/50 border-slate-700"
        />
        {charCount > 200 && (
          <p className="text-xs text-yellow-400 flex items-center gap-1">
            <AlertTriangle className="h-3 w-3" />
            Long prompts may reduce voice naturalness. Keep under 200 characters for best results.
          </p>
        )}
      </Card>

      {/* Tone Dials */}
      <Card className="p-5 border-slate-700/60 bg-slate-900/50 space-y-4">
        <h3 className="font-semibold">Tone Dials</h3>
        <div className="grid gap-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm text-muted-foreground">Warmth</label>
              <span className="text-xs font-mono text-muted-foreground">{warmth.toFixed(2)}</span>
            </div>
            <Slider
              value={[warmth]}
              onValueChange={([v]) => setWarmth(v)}
              min={0}
              max={1}
              step={0.05}
            />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm text-muted-foreground">Humor</label>
              <span className="text-xs font-mono text-muted-foreground">{humor.toFixed(2)}</span>
            </div>
            <Slider
              value={[humor]}
              onValueChange={([v]) => setHumor(v)}
              min={0}
              max={1}
              step={0.05}
            />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm text-muted-foreground">Formality</label>
              <span className="text-xs font-mono text-muted-foreground">{formality.toFixed(2)}</span>
            </div>
            <Slider
              value={[formality]}
              onValueChange={([v]) => setFormality(v)}
              min={0}
              max={1}
              step={0.05}
            />
          </div>
        </div>
      </Card>

      {/* Fields */}
      <Card className="p-5 border-slate-700/60 bg-slate-900/50 space-y-4">
        <h3 className="font-semibold">Fields ({localFields.length})</h3>
        {localFields.length === 0 ? (
          <p className="text-sm text-muted-foreground py-4 text-center">No fields defined for this template.</p>
        ) : (
          <div className="space-y-2">
            {localFields.map((field: any, idx: number) => (
              <div
                key={field.id}
                className="flex items-center gap-3 p-3 rounded-lg border border-slate-700/60 bg-slate-800/30"
              >
                <div className="flex flex-col gap-0.5">
                  <button
                    onClick={() => moveField(idx, "up")}
                    disabled={idx === 0}
                    className="text-muted-foreground hover:text-white disabled:opacity-20 transition-colors"
                  >
                    <ChevronUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => moveField(idx, "down")}
                    disabled={idx === localFields.length - 1}
                    className="text-muted-foreground hover:text-white disabled:opacity-20 transition-colors"
                  >
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-sm">{field.label || field.field_key}</span>
                    {field.required && (
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0 bg-red-500/10 text-red-400 border-red-500/20">
                        required
                      </Badge>
                    )}
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                      {field.capture_during_call ? "during call" : "post-call"}
                    </Badge>
                  </div>
                  {field.question_prompt && (
                    <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{field.question_prompt}</p>
                  )}
                </div>
                <div className="text-right shrink-0 text-xs text-muted-foreground space-y-0.5">
                  {field.weight != null && <div>w: {field.weight}</div>}
                  {field.capture_rate != null && <div>{(field.capture_rate * 100).toFixed(0)}% captured</div>}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Pacing */}
      <Card className="p-5 border-slate-700/60 bg-slate-900/50 space-y-3">
        <h3 className="font-semibold">Pacing</h3>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-sm text-muted-foreground">Target Duration</label>
            <span className="text-xs font-mono text-muted-foreground">
              {Math.floor(targetDuration / 60)}m {targetDuration % 60}s
            </span>
          </div>
          <Slider
            value={[targetDuration]}
            onValueChange={([v]) => setTargetDuration(v)}
            min={60}
            max={600}
            step={15}
          />
        </div>
      </Card>

      {/* Action Buttons */}
      <div className="flex items-center gap-3">
        <Button onClick={handleSave} className="gap-2">
          <Save className="h-4 w-4" /> Save Changes
        </Button>
        <Button variant="outline" className="gap-2">
          <Play className="h-4 w-4" /> Test Now
        </Button>
        <Button variant="outline" className="gap-2">
          <Copy className="h-4 w-4" /> Duplicate as Draft
        </Button>
      </div>

      {/* Auto-Optimization Settings */}
      <AutoOptimizeSettings
        templateId={template.id}
        config={template.auto_optimize_config}
        enabled={template.auto_optimize ?? false}
      />
    </div>
  );
}

// ---------- Tests Tab ----------

const TIER_COLORS: Record<string, string> = {
  text: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  "voice-web": "bg-purple-500/10 text-purple-400 border-purple-500/20",
  pstn: "bg-orange-500/10 text-orange-400 border-orange-500/20",
  admin_live: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
};

const TIER_LABELS: Record<string, string> = {
  text: "Text Sim",
  "voice-web": "Voice Sim",
  pstn: "PSTN Call",
  admin_live: "Admin Live",
};

const RUN_STATUS_COLORS: Record<string, string> = {
  complete: "text-green-400",
  failed: "text-red-400",
  in_progress: "text-yellow-400",
  pending: "text-slate-400",
};

function formatTranscript(transcript: any): { role: string; text: string }[] {
  if (!transcript) return [];
  if (typeof transcript === "string") {
    try { return JSON.parse(transcript); } catch { return [{ role: "system", text: transcript }]; }
  }
  if (Array.isArray(transcript)) return transcript;
  return [];
}

function TestsTab({ slug, templateId, allTemplateIds }: { slug: string; templateId?: string; allTemplateIds: string[] }) {
  const [expandedRun, setExpandedRun] = useState<string | null>(null);
  const [runningTest, setRunningTest] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Query test runs across ALL template versions (not just the current version)
  const { data: testRuns = [], isLoading } = useQuery({
    queryKey: ["call-test-runs", allTemplateIds],
    enabled: allTemplateIds.length > 0,
    refetchInterval: 15000,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("call_test_runs")
        .select("*")
        .in("template_id", allTemplateIds)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data || [];
    },
  });

  const { data: scenarios = [] } = useQuery({
    queryKey: ["call-test-scenarios"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("call_test_scenarios")
        .select("*")
        .eq("is_active", true);
      if (error) throw error;
      return data || [];
    },
  });

  const scenarioMap = Object.fromEntries(scenarios.map((s: any) => [s.id, s]));

  // Load fields for WhatWeLearned component
  const { data: templateFields = [] } = useQuery({
    queryKey: ["call-template-fields-for-tests", templateId],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("call_template_fields")
        .select("field_key, field_label, is_during_call")
        .eq("template_id", templateId!)
        .eq("is_during_call", true);
      if (error) throw error;
      return data || [];
    },
    enabled: !!templateId,
  });

  const fieldLabelMap = Object.fromEntries(
    templateFields.map((f: any) => [f.field_key, f.field_label])
  );

  // Build score-over-time chart data
  const chartData = testRuns
    .filter((r: any) => r.quality_score != null)
    .reverse()
    .map((r: any, i: number) => ({
      index: i + 1,
      score: r.quality_score,
      tier: r.test_tier,
      date: new Date(r.created_at).toLocaleDateString(),
    }));

  // Per-scenario breakdown using correct field names
  const scenarioStats: Record<string, { name: string; count: number; completion: number; quality: number; qualityCount: number }> = {};
  testRuns.forEach((r: any) => {
    const scenario = scenarioMap[r.scenario_id];
    const name = scenario?.name || r.scenario_id?.substring(0, 8) || "Unknown";
    if (!scenarioStats[name]) scenarioStats[name] = { name, count: 0, completion: 0, quality: 0, qualityCount: 0 };
    scenarioStats[name].count++;
    scenarioStats[name].completion += r.completion_rate ?? 0;
    if (r.quality_score != null) {
      scenarioStats[name].quality += r.quality_score;
      scenarioStats[name].qualityCount++;
    }
  });

  // Run a text simulation
  const runTextSim = async (scenarioId?: string) => {
    if (!templateId) return;
    setRunningTest(true);
    try {
      const targetScenarios = scenarioId ? [scenarioId] : scenarios.map((s: any) => s.id);
      for (const sid of targetScenarios) {
        const { data, error } = await supabase.functions.invoke("text-call-simulator", {
          body: { template_id: templateId, scenario_id: sid, experiment_type: "on_demand" },
        });
        if (error) {
          toast.error(`Test failed: ${error.message}`);
        } else {
          const scenarioName = scenarioMap[sid]?.name || "Test";
          toast.success(`${scenarioName}: ${data.fields_captured}/${data.fields_total} fields captured`);
        }
      }
      queryClient.invalidateQueries({ queryKey: ["call-test-runs"] });
    } catch (e: any) {
      toast.error(`Error: ${e.message}`);
    } finally {
      setRunningTest(false);
    }
  };

  // Tier summary stats
  const tierCounts = { text: 0, "voice-web": 0, pstn: 0, admin_live: 0 };
  testRuns.forEach((r: any) => { if (r.test_tier in tierCounts) tierCounts[r.test_tier as keyof typeof tierCounts]++; });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Action Buttons */}
      <div className="flex items-center gap-3 flex-wrap">
        <Button
          className="gap-2"
          onClick={() => runTextSim()}
          disabled={runningTest || scenarios.length === 0}
        >
          {runningTest ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
          {runningTest ? "Running..." : "Run All Scenarios"}
        </Button>
        {scenarios.length > 0 && (
          <div className="flex items-center gap-2">
            {scenarios.map((s: any) => (
              <Button
                key={s.id}
                variant="outline"
                size="sm"
                className="gap-1 text-xs"
                onClick={() => runTextSim(s.id)}
                disabled={runningTest}
              >
                <Play className="h-3 w-3" />
                {s.name}
              </Button>
            ))}
          </div>
        )}
        {/* Voice Test buttons */}
        {scenarios.length > 0 && (
          <div className="flex items-center gap-2 border-l border-slate-700 pl-3 ml-1">
            <span className="text-[10px] text-muted-foreground uppercase tracking-wider">Voice:</span>
            {scenarios.map((s: any) => (
              <Button
                key={`voice-${s.id}`}
                variant="outline"
                size="sm"
                className="gap-1 text-xs bg-purple-500/10 text-purple-300 border-purple-500/30 hover:bg-purple-500/20"
                onClick={() => navigate(`/admin/call-composer/${slug}/voice-test/${s.id}`)}
              >
                <Mic className="h-3 w-3" />
                {s.name}
              </Button>
            ))}
          </div>
        )}

        {/* Live Test — Admin as caller */}
        <div className="border-l border-slate-700 pl-3 ml-1">
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20"
            onClick={() => navigate(`/admin/call-composer/${slug}/live-test`)}
          >
            <User className="h-3 w-3" />
            Start Live Test
          </Button>
        </div>
      </div>

      {/* Tier Summary */}
      <div className="flex gap-3">
        {Object.entries(tierCounts).filter(([, count]) => count > 0).map(([tier, count]) => (
          <Badge key={tier} variant="outline" className={`text-xs ${TIER_COLORS[tier] || ""}`}>
            {TIER_LABELS[tier] || tier}: {count} runs
          </Badge>
        ))}
        <Badge variant="outline" className="text-xs">
          Total: {testRuns.length} runs
        </Badge>
      </div>

      {/* Score Trend Chart */}
      {chartData.length > 1 && (
        <Card className="p-5 border-slate-700/60 bg-slate-900/50">
          <h3 className="font-semibold mb-4">Quality Score Trend</h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="index" stroke="#94a3b8" fontSize={12} label={{ value: "Test #", position: "insideBottom", offset: -5, fill: "#94a3b8" }} />
              <YAxis stroke="#94a3b8" fontSize={12} domain={[0, 100]} />
              <Tooltip
                contentStyle={{ background: "#1e293b", border: "1px solid #334155", borderRadius: "8px", color: "#e2e8f0" }}
                formatter={(value: number) => [`${value.toFixed(1)}`, "Score"]}
                labelFormatter={(label) => `Test #${label}`}
              />
              <Line type="monotone" dataKey="score" stroke="#3b82f6" strokeWidth={2} dot={{ fill: "#3b82f6" }} />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      )}

      {/* Per-Scenario Breakdown */}
      {Object.keys(scenarioStats).length > 0 && (
        <Card className="p-5 border-slate-700/60 bg-slate-900/50">
          <h3 className="font-semibold mb-4">Scenario Breakdown</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-700">
                  <th className="text-left py-2 px-3 text-muted-foreground font-medium">Scenario</th>
                  <th className="text-right py-2 px-3 text-muted-foreground font-medium">Runs</th>
                  <th className="text-right py-2 px-3 text-muted-foreground font-medium">Avg Completion</th>
                  <th className="text-right py-2 px-3 text-muted-foreground font-medium">Avg Quality</th>
                </tr>
              </thead>
              <tbody>
                {Object.values(scenarioStats).map((stats) => (
                  <tr key={stats.name} className="border-b border-slate-800">
                    <td className="py-2 px-3">{stats.name}</td>
                    <td className="py-2 px-3 text-right">{stats.count}</td>
                    <td className="py-2 px-3 text-right">{(stats.completion / stats.count * 100).toFixed(0)}%</td>
                    <td className="py-2 px-3 text-right">
                      {stats.qualityCount > 0 ? (stats.quality / stats.qualityCount).toFixed(1) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Recent Test Runs */}
      <Card className="p-5 border-slate-700/60 bg-slate-900/50">
        <h3 className="font-semibold mb-4">Recent Test Runs ({testRuns.length})</h3>
        {testRuns.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">No test runs yet. Click "Run All Scenarios" to start testing.</p>
        ) : (
          <div className="space-y-2">
            {testRuns.slice(0, 30).map((run: any) => {
              const scenario = scenarioMap[run.scenario_id];
              const transcriptEntries = formatTranscript(run.transcript);
              const templateVersion = run.template_snapshot?.version;
              return (
                <div key={run.id} className="border border-slate-700/60 rounded-lg">
                  <button
                    className="w-full flex items-center justify-between p-3 text-left hover:bg-slate-800/30 transition-colors rounded-lg"
                    onClick={() => setExpandedRun(expandedRun === run.id ? null : run.id)}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <FlaskConical className={`h-4 w-4 shrink-0 ${RUN_STATUS_COLORS[run.status] || "text-muted-foreground"}`} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-medium">
                            {run.test_tier === 'admin_live' ? 'Admin Live Test' : (scenario?.name || "Test Run")}
                          </span>
                          <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${TIER_COLORS[run.test_tier] || ""}`}>
                            {TIER_LABELS[run.test_tier] || run.test_tier}
                          </Badge>
                          {templateVersion && (
                            <span className="text-[10px] text-muted-foreground">v{templateVersion}</span>
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          {new Date(run.created_at).toLocaleString()} · {run.test_tier === 'admin_live' ? 'Admin (Live)' : (run.test_caller_model || '—')}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {run.fields_captured != null && (
                        <span className="text-xs text-muted-foreground">
                          {run.fields_captured}/{run.fields_total} fields
                        </span>
                      )}
                      {run.quality_score != null ? (
                        <Badge variant="outline" className="text-xs">
                          <Star className="h-3 w-3 mr-1 text-yellow-500" />
                          {run.quality_score}
                        </Badge>
                      ) : run.status === "complete" ? (
                        <Badge variant="outline" className="text-[10px] text-slate-400">ungraded</Badge>
                      ) : null}
                      {run.total_duration_seconds != null && (
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {run.total_duration_seconds}s
                        </span>
                      )}
                      {run.status === "failed" && (
                        <Badge variant="outline" className="text-[10px] text-red-400 border-red-500/20">failed</Badge>
                      )}
                      {run.status && run.status !== 'complete' && run.status !== 'failed' && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-6 text-xs gap-1 text-green-400 border-green-500/30 hover:bg-green-500/10"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/admin/call-composer/${slug}/test/${run.id}`);
                          }}
                        >
                          <Phone className="h-3 w-3" /> Watch Live
                        </Button>
                      )}
                      {run.status === 'complete' && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-6 text-xs gap-1 text-blue-400 border-blue-500/30 hover:bg-blue-500/10"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/admin/call-composer/${slug}/playback/${run.id}`);
                          }}
                        >
                          <Play className="h-3 w-3" /> View Playback
                        </Button>
                      )}
                      {expandedRun === run.id ? (
                        <ChevronUp className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>
                  </button>
                  {expandedRun === run.id && (
                    <div className="px-3 pb-3 space-y-3 border-t border-slate-700/60 pt-3">
                      {/* Transcript — rendered as conversation */}
                      {transcriptEntries.length > 0 && (
                        <div>
                          <h4 className="text-xs font-medium text-muted-foreground mb-2">Transcript ({transcriptEntries.length} turns)</h4>
                          <div className="bg-slate-800/50 rounded-lg p-3 max-h-72 overflow-y-auto space-y-2">
                            {transcriptEntries.map((entry: any, i: number) => (
                              <div key={i} className={`flex gap-2 text-xs ${entry.role === "agent" ? "" : ""}`}>
                                <span className={`font-bold shrink-0 w-14 text-right ${
                                  entry.role === "agent" ? "text-blue-400" : "text-green-400"
                                }`}>
                                  {entry.role === "agent" ? "Agent" : "Caller"}:
                                </span>
                                <span className="text-slate-300">{entry.text}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Run Details */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <div className="text-xs">
                          <span className="text-muted-foreground block">Completion</span>
                          <span className="font-medium">{run.completion_rate != null ? `${(run.completion_rate * 100).toFixed(0)}%` : "—"}</span>
                        </div>
                        <div className="text-xs">
                          <span className="text-muted-foreground block">Quality Score</span>
                          <span className="font-medium">{run.quality_score != null ? run.quality_score : "Awaiting grading"}</span>
                        </div>
                        <div className="text-xs">
                          <span className="text-muted-foreground block">Duration</span>
                          <span className="font-medium">{run.total_duration_seconds != null ? `${run.total_duration_seconds}s` : "—"}</span>
                        </div>
                        <div className="text-xs">
                          <span className="text-muted-foreground block">Model</span>
                          <span className="font-medium font-mono">
                            {run.test_tier === 'admin_live' ? 'Admin (Live)' : (run.test_caller_model || "—")}
                          </span>
                        </div>
                      </div>

                      {/* Admin Live Test — AI analysis summary */}
                      {run.test_tier === 'admin_live' && run.diagnostics_summary && (
                        <div className="text-xs space-y-1">
                          <h4 className="font-medium text-emerald-400">AI Analysis</h4>
                          <div className="flex gap-4 text-muted-foreground flex-wrap">
                            {run.diagnostics_summary.outcome && (
                              <span>Outcome: <span className="text-slate-300">{run.diagnostics_summary.outcome}</span></span>
                            )}
                            {run.diagnostics_summary.sentiment && (
                              <span>Sentiment: <span className="text-slate-300">{run.diagnostics_summary.sentiment}</span></span>
                            )}
                          </div>
                          {run.diagnostics_summary.topics?.length > 0 && (
                            <p className="text-muted-foreground">Topics: {run.diagnostics_summary.topics.join(', ')}</p>
                          )}
                          {run.diagnostics_summary.items_learned?.length > 0 && (
                            <div className="mt-1">
                              <span className="text-muted-foreground">Learnings:</span>
                              <ul className="list-disc list-inside text-slate-300 mt-0.5">
                                {run.diagnostics_summary.items_learned.slice(0, 3).map((item: any, i: number) => (
                                  <li key={i}>{item.learning || item.what_happened}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Naturalness feedback if graded */}
                      {run.naturalness_feedback && (
                        <div className="text-xs space-y-1">
                          <h4 className="font-medium text-muted-foreground">Naturalness Feedback</h4>
                          <div className="flex gap-4 text-muted-foreground">
                            <span>Flow: {run.naturalness_feedback.flow}/10</span>
                            <span>Warmth: {run.naturalness_feedback.warmth}/10</span>
                            <span>Adaptability: {run.naturalness_feedback.adaptability}/10</span>
                          </div>
                          {run.naturalness_feedback.explanation && (
                            <p className="text-muted-foreground italic">{run.naturalness_feedback.explanation}</p>
                          )}
                        </div>
                      )}

                      {/* What We Learned — field captures */}
                      <WhatWeLearned
                        run={run}
                        fieldLabels={fieldLabelMap}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}

// ---------- Optimization Tab ----------
function OptimizationTab({ slug, templateId }: { slug: string; templateId?: string }) {
  const { data: optimizations = [], isLoading } = useQuery({
    queryKey: ["call-optimizations", templateId],
    enabled: !!templateId,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("call_optimizations")
        .select("*")
        .eq("source_template_id", templateId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Improvement Suggestions */}
      {templateId && <TemplateSuggestions templateId={templateId} />}

      <div className="flex items-center justify-between">
        <h3 className="font-semibold">Optimization History</h3>
        <Button className="gap-2">
          <Sparkles className="h-4 w-4" /> Propose New Optimization
        </Button>
      </div>

      {optimizations.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <Sparkles className="h-8 w-8 mx-auto mb-3 opacity-40" />
          <p className="text-sm">No optimizations yet. The voice optimizer will suggest improvements after test runs.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {optimizations.map((opt: any) => {
            const statusInfo = OPT_STATUS_STYLES[opt.status] || OPT_STATUS_STYLES.proposed;
            const StatusIcon = statusInfo.icon;
            return (
              <Card key={opt.id} className="p-4 border-slate-700/60 bg-slate-900/50">
                <div className="flex items-start gap-3">
                  <StatusIcon className={`h-5 w-5 mt-0.5 shrink-0 ${
                    opt.status === "accepted" ? "text-green-400" :
                    opt.status === "rejected" ? "text-red-400" :
                    opt.status === "testing" ? "text-yellow-400" : "text-blue-400"
                  }`} />
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm">{opt.change_description || "Optimization"}</span>
                      <Badge variant="outline" className={`text-xs ${statusInfo.style}`}>
                        {opt.status}
                      </Badge>
                      {opt.score_delta != null && (
                        <span className={`text-xs font-mono ${opt.score_delta >= 0 ? "text-green-400" : "text-red-400"}`}>
                          {opt.score_delta >= 0 ? "+" : ""}{opt.score_delta}%
                        </span>
                      )}
                    </div>
                    {opt.hypothesis && (
                      <p className="text-xs text-muted-foreground">{opt.hypothesis}</p>
                    )}
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      {opt.from_version && <span>v{opt.from_version} &rarr; v{opt.to_version}</span>}
                      {opt.created_at && (
                        <span>{new Date(opt.created_at).toLocaleDateString()}</span>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ---------- Main Detail Page ----------
export default function CallComposerDetail() {
  const { slug } = useParams<{ slug: string }>();
  const queryClient = useQueryClient();

  // Load ALL versions of this template by slug (needed for cross-version test run queries)
  const { data: allVersions = [] } = useQuery({
    queryKey: ["call-template-versions", slug],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("call_templates")
        .select("id, version, status")
        .eq("slug", slug!)
        .order("version", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!slug,
  });

  // Prefer the active version; if none active, show latest version
  const activeVersionId = allVersions.find((v: any) => v.status === "active")?.id;
  const displayVersionId = activeVersionId || allVersions[0]?.id;
  const allTemplateIds = allVersions.map((v: any) => v.id);

  const { data: template, isLoading } = useQuery({
    queryKey: ["call-template", displayVersionId],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("call_templates")
        .select("*")
        .eq("id", displayVersionId)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!displayVersionId,
  });

  const { data: fields = [] } = useQuery({
    queryKey: ["call-template-fields", template?.id],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("call_template_fields")
        .select("*")
        .eq("template_id", template.id)
        .order("display_order", { ascending: true });
      if (error) throw error;
      return data || [];
    },
    enabled: !!template?.id,
  });

  // Cues query
  const { data: cues = [] } = useQuery({
    queryKey: ["call-template-cues", template?.id],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("call_template_cues")
        .select("*")
        .eq("template_id", template.id)
        .eq("is_active", true)
        .order("position", { ascending: true });
      if (error) throw error;
      return data || [];
    },
    enabled: !!template?.id,
  });

  // Selection state for Composer V2
  const [selectedItem, setSelectedItem] = useState<{ type: "agent" | "phase" | "global"; phaseKey?: string } | null>(null);

  const saveMutation = useMutation({
    mutationFn: async (updated: any) => {
      const { error } = await (supabase as any)
        .from("call_templates")
        .update({
          system_prompt: updated.system_prompt,
          tone_cues: updated.tone_cues,
          voice_name: updated.voice_name,
          pacing: updated.pacing,
          updated_at: new Date().toISOString(),
        })
        .eq("id", updated.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["call-template"] });
      toast.success("Template saved");
    },
    onError: (e: any) => toast.error(e.message),
  });

  // Cue CRUD mutations
  const createCueMutation = useMutation({
    mutationFn: async (cue: any) => {
      const { error } = await (supabase as any).from("call_template_cues").insert({ ...cue, template_id: template.id });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["call-template-cues"] }),
    onError: (e: any) => toast.error(e.message),
  });

  const updateCueMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: any }) => {
      const { error } = await (supabase as any).from("call_template_cues").update(updates).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["call-template-cues"] }),
    onError: (e: any) => toast.error(e.message),
  });

  const deleteCueMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any).from("call_template_cues").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["call-template-cues"] }),
    onError: (e: any) => toast.error(e.message),
  });

  // Field CRUD mutations
  const createFieldMutation = useMutation({
    mutationFn: async (field: any) => {
      const { error } = await (supabase as any).from("call_template_fields").insert({ ...field, template_id: template.id });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["call-template-fields"] }),
    onError: (e: any) => toast.error(e.message),
  });

  const updateFieldMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: any }) => {
      const { error } = await (supabase as any).from("call_template_fields").update(updates).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["call-template-fields"] }),
    onError: (e: any) => toast.error(e.message),
  });

  const deleteFieldMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any).from("call_template_fields").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["call-template-fields"] }),
    onError: (e: any) => toast.error(e.message),
  });

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "s") {
        e.preventDefault();
        if (template) saveMutation.mutate(template);
      }
      if (e.key === "Escape") {
        setSelectedItem(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [template]);

  if (isLoading) {
    return (
      <div className="p-4 md:p-8 max-w-5xl mx-auto flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!template) {
    return (
      <div className="p-4 md:p-8 max-w-5xl mx-auto text-center py-20">
        <p className="text-muted-foreground">Template not found.</p>
        <Link to="/admin/call-composer">
          <Button variant="outline" className="mt-4 gap-2">
            <ArrowLeft className="h-4 w-4" /> Back to templates
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 max-w-[1400px] mx-auto space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link to="/admin/call-composer">
          <Button variant="ghost" size="icon"><ArrowLeft className="h-5 w-5" /></Button>
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold">{template.name}</h1>
            <Badge variant="outline" className={`text-xs ${STATUS_STYLES[template.status] || STATUS_STYLES.draft}`}>
              {template.status}
            </Badge>
            <span className="text-sm text-muted-foreground">v{template.version}</span>
          </div>
          <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
            {template.quality_score != null && (
              <span className="flex items-center gap-1">
                <Star className="h-3.5 w-3.5 text-yellow-500" />
                {template.quality_score}% quality
              </span>
            )}
            {template.lineage_parent_slug && (
              <span>Lineage: {template.lineage_parent_slug}</span>
            )}
            <Link to={`/admin/call-composer/${slug}/insights`} className="text-primary hover:underline">
              View Insights
            </Link>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="editor">
        <TabsList className="bg-slate-800/50 border border-slate-700">
          <TabsTrigger value="editor">Editor</TabsTrigger>
          <TabsTrigger value="tests">Tests</TabsTrigger>
          <TabsTrigger value="optimization">Optimization</TabsTrigger>
          <TabsTrigger value="bots">Bots</TabsTrigger>
        </TabsList>

        <TabsContent value="editor" className="mt-6">
          <PanelGroup direction="horizontal" className="min-h-[calc(100vh-200px)] rounded-xl border border-[#1a1a1a]">
            <Panel defaultSize={58} minSize={35} maxSize={75}>
              <div className="h-full overflow-y-auto p-5 scrollbar-thin">
                <CallTimeline
                  systemPrompt={template.system_prompt}
                  toneCues={template.tone_cues || {}}
                  voiceName={template.voice_name || "Puck"}
                  cues={cues}
                  fields={fields}
                  selectedItem={selectedItem}
                  onSelect={setSelectedItem}
                  onPhaseReorder={(activeKey, overKey) => {
                    toast.info("Phase reorder coming in Phase 2");
                  }}
                />
              </div>
            </Panel>
            <PanelResizeHandle className="w-1 bg-[#0a0a0a] hover:bg-cyan-600 transition-colors relative data-[resize-handle-active]:bg-cyan-600">
              <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-zinc-600 text-xs">⋮</span>
            </PanelResizeHandle>
            <Panel minSize={25}>
              <div className="h-full overflow-y-auto bg-[#050505]">
                <PhaseEditor
                  selectedItem={selectedItem}
                  systemPrompt={template.system_prompt}
                  toneCues={template.tone_cues || {}}
                  voiceName={template.voice_name || "Puck"}
                  targetDuration={template.pacing?.target_duration || 180}
                  allCues={cues}
                  allFields={fields}
                  onUpdateTemplate={(updates) => saveMutation.mutate({ ...template, ...updates })}
                  onUpdateCue={(id, updates) => updateCueMutation.mutate({ id, updates })}
                  onCreateCue={(cue) => createCueMutation.mutate(cue)}
                  onDeleteCue={(id) => deleteCueMutation.mutate(id)}
                  onUpdateField={(id, updates) => updateFieldMutation.mutate({ id, updates })}
                  onCreateField={(field) => createFieldMutation.mutate(field)}
                  onDeleteField={(id) => deleteFieldMutation.mutate(id)}
                />
              </div>
            </Panel>
          </PanelGroup>
        </TabsContent>

        <TabsContent value="tests" className="mt-6">
          <TestsTab slug={slug!} templateId={template.id} allTemplateIds={allTemplateIds} />
        </TabsContent>

        <TabsContent value="optimization" className="mt-6">
          <OptimizationTab slug={slug!} templateId={template.id} />
        </TabsContent>

        <TabsContent value="bots" className="mt-6">
          <TestBotProfiles />
        </TabsContent>
      </Tabs>
    </div>
  );
}
