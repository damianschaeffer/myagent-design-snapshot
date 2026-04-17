// src/lib/templateAssembler.ts
// Pure functions for assembling Gemini config from call template data.
// Ported from supabase/functions/_shared/templateLoader.ts with dynamic phase support.

export interface AssemblerField {
  field_key: string;
  field_label: string;
  question_prompt: string | null;
  phase: string | null;
  display_order: number;
  is_required: boolean;
  is_during_call: boolean;
  weight: number;
  field_type: string;
}

export interface AssemblerCue {
  phase: string;
  position: number;
  cue_type: string;
  label: string;
  content: string;
}

export interface AssemblerTemplate {
  system_prompt: string;
  tone_cues: Record<string, number | string>;
  pacing: Record<string, any>;
  fields: AssemblerField[];
  cues: AssemblerCue[];
}

/**
 * Discover phase ordering from actual template data.
 * Instead of hardcoding ['discovery', 'value', 'close'], reads phases
 * from cues and fields, ordered by lowest position/display_order.
 */
export function getPhaseOrder(template: AssemblerTemplate): { key: string; label: string }[] {
  const phaseMinOrder = new Map<string, number>();

  for (const cue of template.cues) {
    if (cue.phase === 'global') continue;
    const current = phaseMinOrder.get(cue.phase);
    if (current === undefined || cue.position < current) {
      phaseMinOrder.set(cue.phase, cue.position);
    }
  }

  for (const field of template.fields) {
    if (!field.phase) continue;
    const current = phaseMinOrder.get(field.phase);
    if (current === undefined || field.display_order < current) {
      phaseMinOrder.set(field.phase, field.display_order);
    }
  }

  return Array.from(phaseMinOrder.entries())
    .sort((a, b) => a[1] - b[1])
    .map(([key]) => ({
      key,
      label: key.charAt(0).toUpperCase() + key.slice(1),
    }));
}

/**
 * Build the full Gemini system prompt from template data.
 * Mirrors the logic in supabase/functions/_shared/templateLoader.ts buildSystemPrompt()
 * but with dynamic phase discovery.
 */
export function assembleSystemPrompt(
  template: AssemblerTemplate,
  agentName: string,
  ownerName?: string,
): string {
  let prompt = template.system_prompt
    .replace(/\[AGENT_NAME\]/g, agentName);
  if (ownerName) {
    prompt = prompt.replace(/\[OWNER_NAME\]/g, ownerName);
  }

  // Tone cues as natural language
  const tonePhrases: string[] = [];
  const warmth = template.tone_cues.warmth as number | undefined;
  const humor = template.tone_cues.humor as number | undefined;
  const formality = template.tone_cues.formality as number | undefined;
  const pace = template.tone_cues.pace as string | undefined;

  if (warmth !== undefined) {
    if (warmth >= 0.6) tonePhrases.push('Be very warm and friendly.');
    else if (warmth >= 0.3) tonePhrases.push('Be pleasant and approachable.');
    else tonePhrases.push('Be professional and businesslike.');
  }
  if (humor !== undefined) {
    if (humor >= 0.6) tonePhrases.push('Use humor freely when appropriate.');
    else if (humor >= 0.3) tonePhrases.push('Use light humor occasionally.');
  }
  if (formality !== undefined) {
    if (formality >= 0.6) tonePhrases.push('Maintain a formal, polished tone.');
    else if (formality <= 0.2) tonePhrases.push('Keep it casual and relaxed.');
  }
  if (pace === 'relaxed') tonePhrases.push('Take your time. Let the caller set the pace.');
  else if (pace === 'efficient') tonePhrases.push('Keep the conversation moving. Be concise.');

  if (tonePhrases.length > 0) {
    prompt += ' ' + tonePhrases.join(' ');
  }

  // Global cues (apply to entire call)
  const globalCues = template.cues.filter(c => c.phase === 'global');
  if (globalCues.length > 0) {
    prompt += '\n\nIMPORTANT INSTRUCTIONS:\n';
    prompt += globalCues.map(c => `- ${c.content}`).join('\n');
  }

  // Phase-by-phase call flow
  const phases = getPhaseOrder(template);
  const flowLines: string[] = [];

  for (const phase of phases) {
    const phaseCues = template.cues.filter(c => c.phase === phase.key);
    const phaseFields = template.fields.filter(
      f => (f.phase || 'discovery') === phase.key && f.is_during_call
    );

    if (phaseCues.length === 0 && phaseFields.length === 0) continue;

    flowLines.push(`\n${phase.label.toUpperCase()}:`);

    for (const cue of phaseCues) {
      const prefix =
        cue.cue_type === 'script' ? '  SAY:' :
        cue.cue_type === 'reminder' ? '  REMEMBER:' :
        cue.cue_type === 'transition' ? '  TRANSITION:' : '  -';
      flowLines.push(`${prefix} ${cue.content}`);
    }

    const required = phaseFields.filter(f => f.is_required);
    const optional = phaseFields.filter(f => !f.is_required);
    if (required.length > 0) {
      flowLines.push(`  MUST collect: ${required.map(f => f.field_label).join(', ')}`);
    }
    if (optional.length > 0) {
      flowLines.push(`  Try to get: ${optional.map(f => f.field_label).join(', ')}`);
    }

    phaseFields.forEach(f => {
      if (f.question_prompt) {
        flowLines.push(`    ${f.field_label}: "${f.question_prompt}"`);
      }
    });
  }

  if (flowLines.length > 0) {
    prompt += '\n\nCALL FLOW:' + flowLines.join('\n');
  }

  // Final [OWNER_NAME] pass (cues may reference owner)
  if (ownerName) {
    prompt = prompt.replace(/\[OWNER_NAME\]/g, ownerName);
  }

  return prompt;
}

/**
 * Build the field key enum for the Gemini update_context tool.
 * @param fields Template fields
 * @param duringCallOnly If true, only include fields marked is_during_call
 */
export function buildContextToolEnum(
  fields: AssemblerField[],
  duringCallOnly: boolean = false,
): string[] {
  const activeFields = duringCallOnly
    ? fields.filter(f => f.is_during_call)
    : fields;
  return activeFields.map(f => f.field_key);
}
