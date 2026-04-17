// src/components/admin/WhatWeLearned.tsx
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { CheckCircle, XCircle, Bot, Layers } from "lucide-react";

interface TestRun {
  fields_captured: number;
  fields_total: number;
  per_field_timing: Record<string, number> | null;
  naturalness_feedback: any;
  test_tier: string;
  test_bot_profile_id: string | null;
  quality_score: number | null;
  template_snapshot: any;
}

interface BotProfile {
  name: string;
  effectiveness_score: number;
}

const TIER_LABELS: Record<string, string> = {
  text: "Text Sim",
  voice_sim: "Voice Sim",
  pstn: "Phone Call",
};

export function WhatWeLearned({
  run,
  fieldLabels,
  botProfile,
}: {
  run: TestRun;
  fieldLabels: Record<string, string>; // field_key → field_label map
  botProfile?: BotProfile | null;
}) {
  const capturedKeys = run.per_field_timing ? Object.keys(run.per_field_timing) : [];
  const allFieldKeys = Object.keys(fieldLabels);
  const missedKeys = allFieldKeys.filter(k => !capturedKeys.includes(k));

  const feedback = run.naturalness_feedback;

  return (
    <Card className="p-4 space-y-3 bg-muted/30 border-dashed">
      <h4 className="text-sm font-semibold flex items-center gap-2">
        What We Learned
        <Badge variant="outline" className="text-xs">
          <Layers className="h-3 w-3 mr-1" />
          {TIER_LABELS[run.test_tier] || run.test_tier}
        </Badge>
        {botProfile && (
          <Badge variant="outline" className="text-xs">
            <Bot className="h-3 w-3 mr-1" />
            {botProfile.name} (eff: {botProfile.effectiveness_score?.toFixed(1)})
          </Badge>
        )}
      </h4>

      {/* Field capture results */}
      <div className="flex flex-wrap gap-1.5">
        {capturedKeys.map(key => (
          <Badge key={key} className="bg-green-500/10 text-green-400 border-green-500/20 text-xs">
            <CheckCircle className="h-3 w-3 mr-1" />
            {fieldLabels[key] || key}
          </Badge>
        ))}
        {missedKeys.map(key => (
          <Badge key={key} className="bg-red-500/10 text-red-400 border-red-500/20 text-xs">
            <XCircle className="h-3 w-3 mr-1" />
            {fieldLabels[key] || key}
          </Badge>
        ))}
      </div>

      {/* Naturalness feedback */}
      {feedback && (
        <div className="text-sm space-y-1">
          <div className="flex gap-4 text-xs text-muted-foreground">
            <span>Flow: {feedback.flow}/10</span>
            <span>Warmth: {feedback.warmth}/10</span>
            <span>Adaptability: {feedback.adaptability}/10</span>
            <span>Conversion: {(feedback.conversion_score * 100).toFixed(0)}%</span>
          </div>
          {feedback.explanation && (
            <p className="text-xs text-muted-foreground italic">{feedback.explanation}</p>
          )}
        </div>
      )}

      {run.quality_score == null && (
        <p className="text-xs text-muted-foreground">Awaiting grading...</p>
      )}
    </Card>
  );
}
