import { useMemo } from "react";

interface TemplateCue {
  phase: string;
  cue_type: string;
  label: string;
  content: string;
  position: number;
}

interface TemplateField {
  field_key: string;
  field_label: string;
  phase: string | null;
  is_required: boolean;
  is_during_call: boolean;
}

interface PromptPreviewProps {
  systemPrompt: string;
  toneCues: { warmth?: number; humor?: number; formality?: number; pace?: string };
  cues: TemplateCue[];
  fields: TemplateField[];
  agentName?: string;
  scopeToPhase?: string | null;
}

const PHASE_COLORS: Record<string, string> = {
  discovery: "text-emerald-400",
  value: "text-amber-400",
  close: "text-violet-400",
  global: "text-zinc-400",
};

export function PromptPreview({
  systemPrompt,
  toneCues,
  cues,
  fields,
  agentName = "[AGENT_NAME]",
  scopeToPhase = null,
}: PromptPreviewProps) {
  const rendered = useMemo(() => {
    const sections: { label: string; color: string; lines: string[] }[] = [];

    if (!scopeToPhase) {
      const base = systemPrompt.replace(/\[AGENT_NAME\]/g, agentName);
      const tonePhrases: string[] = [];
      const w = toneCues.warmth;
      const h = toneCues.humor;
      const f = toneCues.formality;
      if (w !== undefined) {
        if (w >= 0.6) tonePhrases.push("Be very warm and friendly.");
        else if (w >= 0.3) tonePhrases.push("Be pleasant and approachable.");
        else tonePhrases.push("Be professional and businesslike.");
      }
      if (h !== undefined && h >= 0.3) {
        if (h >= 0.6) tonePhrases.push("Use humor freely when appropriate.");
        else tonePhrases.push("Use light humor occasionally.");
      }
      if (f !== undefined) {
        if (f >= 0.6) tonePhrases.push("Maintain a formal, polished tone.");
        else if (f <= 0.2) tonePhrases.push("Keep it casual and relaxed.");
      }
      if (toneCues.pace === "relaxed") tonePhrases.push("Take your time. Let the caller set the pace.");
      else if (toneCues.pace === "efficient") tonePhrases.push("Keep the conversation moving. Be concise.");

      sections.push({
        label: "Base",
        color: "text-zinc-300",
        lines: [base + (tonePhrases.length ? " " + tonePhrases.join(" ") : "")],
      });
    }

    const globalCues = cues.filter((c) => c.phase === "global");
    if (globalCues.length > 0 && (!scopeToPhase || scopeToPhase === "global")) {
      sections.push({
        label: "INSTRUCTIONS",
        color: "text-zinc-400",
        lines: globalCues.map((c) => `- ${c.content}`),
      });
    }

    const phases = ["discovery", "value", "close"];
    for (const phase of phases) {
      if (scopeToPhase && scopeToPhase !== phase) continue;
      const phaseCues = cues.filter((c) => c.phase === phase);
      const phaseFields = fields.filter((f) => f.phase === phase && f.is_during_call);
      if (phaseCues.length === 0 && phaseFields.length === 0) continue;

      const lines: string[] = [];
      for (const cue of phaseCues) {
        const prefix =
          cue.cue_type === "script" ? "[Say this] " :
          cue.cue_type === "reminder" ? "[Remember] " :
          cue.cue_type === "transition" ? "[Pivot to] " : "";
        lines.push(`- ${prefix}${cue.content}`);
      }
      if (phaseFields.length > 0) {
        lines.push(`Fields: ${phaseFields.map((f) => f.field_key + (f.is_required ? "*" : "")).join(", ")}`);
      }

      sections.push({
        label: phase.charAt(0).toUpperCase() + phase.slice(1),
        color: PHASE_COLORS[phase] || "text-zinc-400",
        lines,
      });
    }

    return sections;
  }, [systemPrompt, toneCues, cues, fields, agentName, scopeToPhase]);

  return (
    <div className="bg-[#050505] border border-[#1a1a1a] rounded-lg p-4 font-mono text-[11px] leading-relaxed max-h-[300px] overflow-y-auto scrollbar-thin">
      {rendered.map((section, i) => (
        <div key={i} className={i > 0 ? "mt-3" : ""}>
          {section.label !== "Base" && (
            <div className={`font-semibold ${section.color} mb-1`}>{section.label}:</div>
          )}
          {section.lines.map((line, j) => (
            <div key={j} className="text-zinc-500">
              {section.label === "Base" ? (
                <span className="text-zinc-300">{line}</span>
              ) : (
                line
              )}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
