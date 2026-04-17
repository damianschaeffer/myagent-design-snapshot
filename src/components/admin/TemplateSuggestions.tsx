// src/components/admin/TemplateSuggestions.tsx
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Sparkles, Check, X, ChevronDown, ChevronUp } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";

interface TemplateSuggestion {
  id: string;
  template_id: string;
  change_type: string;
  change_description: string;
  hypothesis: string;
  confidence: number;
  supporting_evidence: any;
  priority: string;
  status: string;
  source: string;
  optimization_id: string | null;
  created_at: string;
}

const PRIORITY_STYLES: Record<string, string> = {
  critical: "bg-red-500/10 text-red-400 border-red-500/20",
  high: "bg-orange-500/10 text-orange-400 border-orange-500/20",
  medium: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
  low: "bg-slate-500/10 text-slate-400 border-slate-500/20",
};

const CHANGE_TYPE_LABELS: Record<string, string> = {
  field_add: "Add Field",
  field_remove: "Remove Field",
  field_reorder: "Reorder Fields",
  question_edit: "Edit Question",
  prompt_edit: "Edit Prompt",
  tone_adjust: "Adjust Tone",
  pacing_change: "Change Pacing",
  during_call_toggle: "Toggle During-Call",
};

export function TemplateSuggestions({ templateId }: { templateId: string }) {
  const queryClient = useQueryClient();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { data: suggestions, isLoading } = useQuery({
    queryKey: ["template-suggestions", templateId],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("template_suggestions")
        .select("*")
        .eq("template_id", templateId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as TemplateSuggestion[];
    },
  });

  const applyMutation = useMutation({
    mutationFn: async (suggestion: TemplateSuggestion) => {
      // Update suggestion status to approved
      await (supabase as any)
        .from("template_suggestions")
        .update({ status: "approved" })
        .eq("id", suggestion.id);

      // Trigger voice-optimizer with suggestion_id
      const { error } = await supabase.functions.invoke("voice-optimizer", {
        body: {
          template_id: suggestion.template_id,
          suggestion_id: suggestion.id,
          proposed_change: {
            change_type: suggestion.change_type,
            change_description: suggestion.change_description,
            hypothesis: suggestion.hypothesis,
          },
        },
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["template-suggestions", templateId] });
      toast.success("Suggestion applied — optimization in progress");
    },
    onError: (e: any) => toast.error(`Failed to apply: ${e.message}`),
  });

  const dismissMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any)
        .from("template_suggestions")
        .update({ status: "rejected" })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["template-suggestions", templateId] });
      toast.success("Suggestion dismissed");
    },
  });

  const pending = suggestions?.filter(s => s.status === 'pending') || [];
  const resolved = suggestions?.filter(s => s.status !== 'pending') || [];

  if (isLoading) return <div className="text-sm text-muted-foreground">Loading suggestions...</div>;

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold flex items-center gap-2">
        <Sparkles className="h-5 w-5 text-primary" />
        Improvement Suggestions
        {pending.length > 0 && (
          <Badge variant="secondary">{pending.length} pending</Badge>
        )}
      </h3>

      {pending.length === 0 && resolved.length === 0 && (
        <Card className="p-6 text-center text-muted-foreground">
          No suggestions yet. Suggestions appear after test runs reveal improvement opportunities.
        </Card>
      )}

      {pending.map(s => (
        <Card key={s.id} className="p-4 space-y-3">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Badge className={PRIORITY_STYLES[s.priority]}>{s.priority}</Badge>
                <Badge variant="outline">{CHANGE_TYPE_LABELS[s.change_type] || s.change_type}</Badge>
                <Badge variant="outline" className="text-xs">{s.source}</Badge>
              </div>
              <p className="font-medium">{s.change_description}</p>
            </div>
            <div className="flex items-center gap-1">
              <Progress value={s.confidence * 100} className="w-16 h-2" />
              <span className="text-xs text-muted-foreground">{Math.round(s.confidence * 100)}%</span>
            </div>
          </div>

          <button
            onClick={() => setExpandedId(expandedId === s.id ? null : s.id)}
            className="text-sm text-muted-foreground flex items-center gap-1 hover:text-foreground"
          >
            {expandedId === s.id ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            Hypothesis
          </button>

          {expandedId === s.id && (
            <p className="text-sm text-muted-foreground bg-muted/50 rounded p-3">{s.hypothesis}</p>
          )}

          <div className="flex gap-2">
            <Button size="sm" onClick={() => applyMutation.mutate(s)} disabled={applyMutation.isPending}>
              <Check className="h-4 w-4 mr-1" /> Apply
            </Button>
            <Button size="sm" variant="ghost" onClick={() => dismissMutation.mutate(s.id)}>
              <X className="h-4 w-4 mr-1" /> Dismiss
            </Button>
          </div>
        </Card>
      ))}

      {resolved.length > 0 && (
        <details className="mt-4">
          <summary className="text-sm text-muted-foreground cursor-pointer">
            {resolved.length} resolved suggestions
          </summary>
          <div className="mt-2 space-y-2">
            {resolved.map(s => (
              <Card key={s.id} className="p-3 opacity-60">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-xs">{s.status}</Badge>
                  <span className="text-sm">{s.change_description}</span>
                </div>
              </Card>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
