import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Slider } from "@/components/ui/slider";
import { CueEditor } from "./CueEditor";
import { FieldEditor } from "./FieldEditor";
import { PromptPreview } from "./PromptPreview";

interface SelectedItem {
  type: "agent" | "phase" | "global";
  phaseKey?: string;
}

interface TemplateCue {
  id: string;
  phase: string;
  cue_type: string;
  label: string;
  content: string;
  position: number;
}

interface TemplateField {
  id: string;
  field_key: string;
  field_label: string;
  field_type: string;
  phase: string | null;
  is_required: boolean;
  is_during_call: boolean;
  question_prompt: string | null;
  display_order: number;
}

interface PhaseEditorProps {
  selectedItem: SelectedItem | null;
  systemPrompt: string;
  toneCues: { warmth?: number; humor?: number; formality?: number; pace?: string };
  voiceName: string;
  targetDuration: number;
  allCues: TemplateCue[];
  allFields: TemplateField[];
  onUpdateTemplate: (updates: Record<string, any>) => void;
  onUpdateCue: (cueId: string, updates: Partial<TemplateCue>) => void;
  onCreateCue: (cue: Omit<TemplateCue, "id">) => void;
  onDeleteCue: (cueId: string) => void;
  onUpdateField: (fieldId: string, updates: Partial<TemplateField>) => void;
  onCreateField: (field: Partial<TemplateField>) => void;
  onDeleteField: (fieldId: string) => void;
}

const PHASE_META: Record<string, { label: string; color: string; icon: string }> = {
  discovery: { label: "Discovery Phase", color: "#10b981", icon: "📞" },
  value: { label: "Value Phase", color: "#f59e0b", icon: "💎" },
  close: { label: "Close Phase", color: "#8b5cf6", icon: "🤝" },
};

const VOICES = ["Puck", "Kore", "Charon", "Zephyr", "Fenrir", "Despina"];

export function PhaseEditor({
  selectedItem,
  systemPrompt,
  toneCues,
  voiceName,
  targetDuration,
  allCues,
  allFields,
  onUpdateTemplate,
  onUpdateCue,
  onCreateCue,
  onDeleteCue,
  onUpdateField,
  onCreateField,
  onDeleteField,
}: PhaseEditorProps) {
  if (!selectedItem) {
    return (
      <div className="flex flex-col items-center justify-center h-[80%] text-zinc-600 text-center px-10">
        <div className="text-5xl mb-4 opacity-30">👈</div>
        <p className="text-[13px] leading-relaxed">
          Click any card on the left to edit it here.
          <br /><br />
          <span className="text-zinc-700">
            Drag the ⠿ handles to reorder phases.<br />
            Drag field chips between phases to move them.
          </span>
        </p>
      </div>
    );
  }

  const key = selectedItem.type === "phase" ? selectedItem.phaseKey : selectedItem.type;

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={key}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.2 }}
        className="h-full"
      >
        {selectedItem.type === "agent" && (
          <AgentEditor
            systemPrompt={systemPrompt}
            toneCues={toneCues}
            voiceName={voiceName}
            targetDuration={targetDuration}
            allCues={allCues}
            allFields={allFields}
            onUpdate={onUpdateTemplate}
          />
        )}
        {selectedItem.type === "phase" && selectedItem.phaseKey && (
          <PhaseDetailEditor
            phaseKey={selectedItem.phaseKey}
            cues={allCues.filter((c) => c.phase === selectedItem.phaseKey)}
            fields={allFields.filter((f) => f.phase === selectedItem.phaseKey)}
            allCues={allCues}
            allFields={allFields}
            systemPrompt={systemPrompt}
            toneCues={toneCues}
            onUpdateCue={onUpdateCue}
            onCreateCue={onCreateCue}
            onDeleteCue={onDeleteCue}
            onUpdateField={onUpdateField}
            onCreateField={onCreateField}
            onDeleteField={onDeleteField}
          />
        )}
        {selectedItem.type === "global" && (
          <GlobalEditor
            cues={allCues.filter((c) => c.phase === "global")}
            onUpdateCue={onUpdateCue}
            onCreateCue={onCreateCue}
            onDeleteCue={onDeleteCue}
          />
        )}
      </motion.div>
    </AnimatePresence>
  );
}

function AgentEditor({
  systemPrompt,
  toneCues,
  voiceName,
  targetDuration,
  allCues,
  allFields,
  onUpdate,
}: {
  systemPrompt: string;
  toneCues: { warmth?: number; humor?: number; formality?: number; pace?: string };
  voiceName: string;
  targetDuration: number;
  allCues: TemplateCue[];
  allFields: TemplateField[];
  onUpdate: (updates: Record<string, any>) => void;
}) {
  const [prompt, setPrompt] = useState(systemPrompt);
  const [warmth, setWarmth] = useState(toneCues.warmth ?? 0.5);
  const [humor, setHumor] = useState(toneCues.humor ?? 0.3);
  const [formality, setFormality] = useState(toneCues.formality ?? 0.5);

  useEffect(() => { setPrompt(systemPrompt); }, [systemPrompt]);

  const toneValueLabel = (key: string, v: number): string => {
    if (key === "warmth") return v >= 0.6 ? "Very Warm" : v >= 0.3 ? "Warm" : "Professional";
    if (key === "humor") return v >= 0.6 ? "Playful" : v >= 0.3 ? "Light" : "Serious";
    if (key === "formality") return v >= 0.6 ? "Formal" : v >= 0.3 ? "Balanced" : "Casual";
    return "";
  };

  return (
    <div>
      <div className="px-5 py-4 border-b border-[#1a1a1a]">
        <h3 className="text-[13px] font-medium text-zinc-500 uppercase tracking-wide">🎭 Agent Identity</h3>
      </div>
      <div className="p-5 space-y-6 overflow-y-auto" style={{ maxHeight: "calc(100vh - 120px)" }}>
        <div>
          <h4 className="text-[11px] uppercase tracking-wider text-zinc-600 font-medium mb-2.5">System Prompt</h4>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onBlur={() => { if (prompt !== systemPrompt) onUpdate({ system_prompt: prompt }); }}
            rows={4}
            className="w-full bg-[#0a0a0a] border border-[#1a1a1a] rounded-lg p-3 text-[13px] text-zinc-300 font-[Poppins,sans-serif] resize-y outline-none focus:border-[#333] transition-colors"
            placeholder="You are [AGENT_NAME], a..."
          />
        </div>

        <div>
          <h4 className="text-[11px] uppercase tracking-wider text-zinc-600 font-medium mb-2.5">Tone</h4>
          <div className="space-y-4">
            {([
              { key: "warmth" as const, value: warmth, setter: setWarmth },
              { key: "humor" as const, value: humor, setter: setHumor },
              { key: "formality" as const, value: formality, setter: setFormality },
            ]).map(({ key, value, setter }) => (
              <div key={key}>
                <div className="flex justify-between items-center mb-1.5">
                  <span className="text-xs text-zinc-500 capitalize">{key}</span>
                  <span className="text-[11px] text-cyan-500 font-medium">
                    {value.toFixed(1)} — {toneValueLabel(key, value)}
                  </span>
                </div>
                <Slider
                  value={[value]}
                  onValueChange={([v]: number[]) => setter(v)}
                  onValueCommit={([v]: number[]) => onUpdate({ tone_cues: { ...toneCues, [key]: v } })}
                  min={0}
                  max={1}
                  step={0.05}
                />
              </div>
            ))}
          </div>
        </div>

        <div>
          <h4 className="text-[11px] uppercase tracking-wider text-zinc-600 font-medium mb-2.5">Voice & Pacing</h4>
          <div className="flex gap-2.5">
            <select
              value={voiceName}
              onChange={(e) => onUpdate({ voice_name: e.target.value })}
              className="flex-1 bg-[#0a0a0a] border border-[#1a1a1a] rounded-lg px-3 py-2 text-[13px] text-zinc-300 font-[Poppins,sans-serif] outline-none focus:border-[#333]"
            >
              {VOICES.map((v) => (
                <option key={v} value={v}>{v}</option>
              ))}
            </select>
            <input
              type="text"
              defaultValue={`${Math.floor(targetDuration / 60)}m ${targetDuration % 60}s`}
              className="flex-1 bg-[#0a0a0a] border border-[#1a1a1a] rounded-lg px-3 py-2 text-[13px] text-zinc-300 font-[Poppins,sans-serif] outline-none focus:border-[#333]"
              placeholder="Max duration"
            />
          </div>
        </div>

        <div>
          <h4 className="text-[11px] uppercase tracking-wider text-zinc-600 font-medium mb-2.5">Live Prompt Preview</h4>
          <PromptPreview
            systemPrompt={prompt}
            toneCues={{ warmth, humor, formality, pace: toneCues.pace }}
            cues={allCues}
            fields={allFields}
          />
        </div>
      </div>
    </div>
  );
}

function PhaseDetailEditor({
  phaseKey,
  cues,
  fields,
  allCues,
  allFields,
  systemPrompt,
  toneCues,
  onUpdateCue,
  onCreateCue,
  onDeleteCue,
  onUpdateField,
  onCreateField,
  onDeleteField,
}: {
  phaseKey: string;
  cues: TemplateCue[];
  fields: TemplateField[];
  allCues: TemplateCue[];
  allFields: TemplateField[];
  systemPrompt: string;
  toneCues: any;
  onUpdateCue: (id: string, updates: Partial<TemplateCue>) => void;
  onCreateCue: (cue: Omit<TemplateCue, "id">) => void;
  onDeleteCue: (id: string) => void;
  onUpdateField: (id: string, updates: Partial<TemplateField>) => void;
  onCreateField: (field: Partial<TemplateField>) => void;
  onDeleteField: (id: string) => void;
}) {
  const meta = PHASE_META[phaseKey] || { label: phaseKey, color: "#666", icon: "📋" };

  return (
    <div>
      <div className="px-5 py-4 border-b border-[#1a1a1a]" style={{ borderLeftWidth: "3px", borderLeftColor: meta.color }}>
        <h3 className="text-[13px] font-medium uppercase tracking-wide" style={{ color: meta.color }}>
          {meta.icon} {meta.label}
        </h3>
      </div>
      <div className="p-5 space-y-6 overflow-y-auto" style={{ maxHeight: "calc(100vh - 120px)" }}>
        <CueEditor
          cues={cues}
          phaseKey={phaseKey}
          onUpdate={onUpdateCue}
          onCreate={onCreateCue}
          onDelete={onDeleteCue}
        />
        <FieldEditor
          fields={fields}
          phaseKey={phaseKey}
          onUpdate={onUpdateField}
          onCreate={onCreateField}
          onDelete={onDeleteField}
        />
        <div>
          <h4 className="text-[11px] uppercase tracking-wider text-zinc-600 font-medium mb-2.5">
            Prompt Preview — {meta.label}
          </h4>
          <PromptPreview
            systemPrompt={systemPrompt}
            toneCues={toneCues}
            cues={allCues}
            fields={allFields}
            scopeToPhase={phaseKey}
          />
        </div>
      </div>
    </div>
  );
}

function GlobalEditor({
  cues,
  onUpdateCue,
  onCreateCue,
  onDeleteCue,
}: {
  cues: TemplateCue[];
  onUpdateCue: (id: string, updates: Partial<TemplateCue>) => void;
  onCreateCue: (cue: Omit<TemplateCue, "id">) => void;
  onDeleteCue: (id: string) => void;
}) {
  return (
    <div>
      <div className="px-5 py-4 border-b border-[#1a1a1a]" style={{ borderLeftWidth: "3px", borderLeftColor: "#666" }}>
        <h3 className="text-[13px] font-medium text-zinc-500 uppercase tracking-wide">⚡ Always Active Rules</h3>
      </div>
      <div className="p-5 space-y-6 overflow-y-auto" style={{ maxHeight: "calc(100vh - 120px)" }}>
        <div>
          <h4 className="text-[11px] uppercase tracking-wider text-zinc-600 font-medium mb-2.5">
            These apply throughout the entire call
          </h4>
          <CueEditor
            cues={cues}
            phaseKey="global"
            onUpdate={onUpdateCue}
            onCreate={onCreateCue}
            onDelete={onDeleteCue}
          />
        </div>
      </div>
    </div>
  );
}
