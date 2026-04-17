// src/components/admin/AutoOptimizeSettings.tsx
import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Zap, Pause, Power, Save, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface AutoOptimizeConfig {
  max_changes_per_day: number;
  min_confidence: number;
  min_test_runs_between_changes: number;
  require_approval_for: string[];
  auto_approve: string[];
  quality_floor: number;
  pause_if_score_drops_below: number;
  test_interval_minutes: number;
  scenarios_per_run: number;
  tier_distribution: { text: number; voice_sim: number; pstn: number };
  prefer_effective_bots: boolean;
  pause_after_hours: number;
  resume_after_hours: number;
}

const CHANGE_TYPES = [
  "field_add", "field_remove", "field_reorder", "question_edit",
  "prompt_edit", "tone_adjust", "pacing_change", "during_call_toggle",
];

export function AutoOptimizeSettings({
  templateId,
  config: initialConfig,
  enabled: initialEnabled,
}: {
  templateId: string;
  config: AutoOptimizeConfig | null;
  enabled: boolean;
}) {
  const queryClient = useQueryClient();
  const [enabled, setEnabled] = useState(initialEnabled);
  const [config, setConfig] = useState<AutoOptimizeConfig>(
    initialConfig || {
      max_changes_per_day: 3,
      min_confidence: 0.7,
      min_test_runs_between_changes: 5,
      require_approval_for: ["field_remove", "prompt_edit"],
      auto_approve: ["question_edit", "tone_adjust", "field_reorder"],
      quality_floor: 70,
      pause_if_score_drops_below: 60,
      test_interval_minutes: 15,
      scenarios_per_run: 1,
      tier_distribution: { text: 0.95, voice_sim: 0.0, pstn: 0.05 },
      prefer_effective_bots: true,
      pause_after_hours: 22,
      resume_after_hours: 8,
    }
  );

  useEffect(() => {
    setEnabled(initialEnabled);
    if (initialConfig) setConfig(initialConfig);
  }, [initialEnabled, initialConfig]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const { error } = await (supabase as any)
        .from("call_templates")
        .update({
          auto_optimize: enabled,
          auto_optimize_config: config,
        })
        .eq("id", templateId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["template"] });
      toast.success("Auto-optimization settings saved");
    },
    onError: (e: any) => toast.error(`Save failed: ${e.message}`),
  });

  const toggleAutoApprove = (type: string) => {
    const isAutoApproved = config.auto_approve.includes(type);
    if (isAutoApproved) {
      setConfig({
        ...config,
        auto_approve: config.auto_approve.filter(t => t !== type),
        require_approval_for: [...config.require_approval_for, type],
      });
    } else {
      setConfig({
        ...config,
        auto_approve: [...config.auto_approve, type],
        require_approval_for: config.require_approval_for.filter(t => t !== type),
      });
    }
  };

  const statusLabel = !enabled ? "Off" : "Auto-optimizing";
  const statusIcon = !enabled ? Power : Zap;
  const StatusIcon = statusIcon;

  return (
    <Card className="p-5 space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <StatusIcon className="h-5 w-5" />
          Auto-Optimization
        </h3>
        <div className="flex items-center gap-3">
          <Badge variant={enabled ? "default" : "outline"}>
            {statusLabel}
          </Badge>
          <Switch checked={enabled} onCheckedChange={setEnabled} />
        </div>
      </div>

      {enabled && (
        <div className="space-y-4">
          {/* Guardrails */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm text-muted-foreground">Max changes/day</label>
              <Slider
                value={[config.max_changes_per_day]}
                onValueChange={([v]) => setConfig({ ...config, max_changes_per_day: v })}
                min={1} max={10} step={1}
              />
              <span className="text-xs text-muted-foreground">{config.max_changes_per_day}</span>
            </div>
            <div className="space-y-2">
              <label className="text-sm text-muted-foreground">Min confidence</label>
              <Slider
                value={[config.min_confidence * 100]}
                onValueChange={([v]) => setConfig({ ...config, min_confidence: v / 100 })}
                min={50} max={90} step={5}
              />
              <span className="text-xs text-muted-foreground">{(config.min_confidence * 100).toFixed(0)}%</span>
            </div>
            <div className="space-y-2">
              <label className="text-sm text-muted-foreground">Quality floor</label>
              <Slider
                value={[config.quality_floor]}
                onValueChange={([v]) => setConfig({ ...config, quality_floor: v })}
                min={50} max={90} step={5}
              />
              <span className="text-xs text-muted-foreground">{config.quality_floor}</span>
            </div>
            <div className="space-y-2">
              <label className="text-sm text-muted-foreground">Emergency brake</label>
              <Slider
                value={[config.pause_if_score_drops_below]}
                onValueChange={([v]) => setConfig({ ...config, pause_if_score_drops_below: v })}
                min={40} max={80} step={5}
              />
              <span className="text-xs text-muted-foreground">Pause if score &lt; {config.pause_if_score_drops_below}</span>
            </div>
          </div>

          {/* Auto-approve toggles */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Auto-approve change types</label>
            <div className="flex flex-wrap gap-2">
              {CHANGE_TYPES.map(type => (
                <Badge
                  key={type}
                  variant={config.auto_approve.includes(type) ? "default" : "outline"}
                  className="cursor-pointer"
                  onClick={() => toggleAutoApprove(type)}
                >
                  {type.replace(/_/g, " ")}
                </Badge>
              ))}
            </div>
          </div>

          {/* Test interval */}
          <div className="flex items-center gap-4">
            <label className="text-sm text-muted-foreground">Test interval</label>
            <Select
              value={String(config.test_interval_minutes)}
              onValueChange={(v) => setConfig({ ...config, test_interval_minutes: Number(v) })}
            >
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="15">15 min</SelectItem>
                <SelectItem value="30">30 min</SelectItem>
                <SelectItem value="60">60 min</SelectItem>
              </SelectContent>
            </Select>
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <Pause className="h-3 w-3" />
              Quiet hours: {config.pause_after_hours}:00 - {config.resume_after_hours}:00
            </span>
          </div>
        </div>
      )}

      <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}>
        {saveMutation.isPending ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Save className="h-4 w-4 mr-1" />}
        Save Settings
      </Button>
    </Card>
  );
}
