import { useState } from "react";

interface TemplateCue {
  id: string;
  phase: string;
  cue_type: string;
  label: string;
  content: string;
  position: number;
}

interface CueEditorProps {
  cues: TemplateCue[];
  phaseKey: string;
  onUpdate: (cueId: string, updates: Partial<TemplateCue>) => void;
  onCreate: (cue: Omit<TemplateCue, "id">) => void;
  onDelete: (cueId: string) => void;
}

const CUE_TYPES = [
  { value: "instruction", label: "🎯 Instruction" },
  { value: "reminder", label: "⚠️ Remember" },
  { value: "script", label: "💬 Say This" },
  { value: "transition", label: "↪ Pivot To" },
];

export function CueEditor({ cues, phaseKey, onUpdate, onCreate, onDelete }: CueEditorProps) {
  return (
    <div>
      <h4 className="text-[11px] uppercase tracking-wider text-zinc-600 font-medium mb-2.5">
        Cues — What the agent should do
      </h4>

      <div className="space-y-2">
        {cues.map((cue) => (
          <CueEditorItem
            key={cue.id}
            cue={cue}
            onUpdate={(updates) => onUpdate(cue.id, updates)}
            onDelete={() => onDelete(cue.id)}
          />
        ))}
      </div>

      <button
        onClick={() =>
          onCreate({
            phase: phaseKey,
            cue_type: "instruction",
            label: "New cue",
            content: "",
            position: cues.length + 1,
          })
        }
        className="w-full mt-2 flex items-center gap-1.5 px-3 py-2 rounded-md border border-dashed border-[#222] text-[11px] text-zinc-600 hover:border-zinc-500 hover:text-zinc-400 transition-all"
      >
        + Add Cue
      </button>
    </div>
  );
}

function CueEditorItem({
  cue,
  onUpdate,
  onDelete,
}: {
  cue: TemplateCue;
  onUpdate: (updates: Partial<TemplateCue>) => void;
  onDelete: () => void;
}) {
  const [content, setContent] = useState(cue.content);

  return (
    <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-lg p-3 hover:border-[#252525] transition-all">
      <div className="flex items-center gap-2 mb-2">
        <select
          value={cue.cue_type}
          onChange={(e) => onUpdate({ cue_type: e.target.value })}
          className="bg-[#111] border border-[#222] rounded-md px-2 py-1 text-[11px] text-zinc-400 font-[Poppins,sans-serif] cursor-pointer"
        >
          {CUE_TYPES.map((ct) => (
            <option key={ct.value} value={ct.value}>
              {ct.label}
            </option>
          ))}
        </select>
        <div className="flex-1" />
        <button
          onClick={onDelete}
          className="text-zinc-600 hover:text-red-400 transition-colors text-sm px-1"
        >
          ✕
        </button>
      </div>
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        onBlur={() => {
          if (content !== cue.content) onUpdate({ content });
        }}
        className="w-full bg-transparent border-none text-xs text-zinc-300 font-[Poppins,sans-serif] leading-relaxed resize-none outline-none min-h-[40px]"
        placeholder="Enter cue text..."
      />
    </div>
  );
}
