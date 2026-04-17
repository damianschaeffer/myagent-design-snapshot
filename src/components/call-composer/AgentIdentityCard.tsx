interface AgentIdentityCardProps {
  systemPrompt: string;
  toneCues: { warmth?: number; humor?: number; formality?: number; pace?: string };
  voiceName: string;
  isSelected: boolean;
  onClick: () => void;
}

const toneLabel = (key: string, value: number): string => {
  if (key === "warmth") return `Warmth: ${value.toFixed(1)}`;
  if (key === "humor") return `Humor: ${value.toFixed(1)}`;
  if (key === "formality") return `Formality: ${value.toFixed(1)}`;
  return `${key}: ${value}`;
};

export function AgentIdentityCard({
  systemPrompt,
  toneCues,
  voiceName,
  isSelected,
  onClick,
}: AgentIdentityCardProps) {
  return (
    <div
      onClick={onClick}
      className={`
        bg-[#0a0a1a] border rounded-xl p-4 cursor-pointer transition-all duration-250
        ${isSelected
          ? "border-indigo-500/50 shadow-[0_0_20px_rgba(99,102,241,0.1)]"
          : "border-[#1a1a2e] hover:border-[#2a2a4e]"
        }
      `}
    >
      <div className="flex items-center gap-3 mb-3">
        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-lg">
          🎭
        </div>
        <div>
          <h3 className="text-sm font-semibold text-white">Agent Identity</h3>
          <p className="text-[11px] text-zinc-500">Personality, voice, tone</p>
        </div>
      </div>

      <div
        className={`
          text-xs text-zinc-400 bg-[#06060f] rounded-lg p-2.5 border border-[#111]
          overflow-hidden transition-all duration-300
          ${isSelected ? "max-h-[200px]" : "max-h-[48px]"}
        `}
      >
        {systemPrompt || "No system prompt set..."}
      </div>

      <div className="flex gap-1.5 mt-2.5 flex-wrap">
        {typeof toneCues.warmth === "number" && (
          <span className="text-[10px] px-2 py-0.5 rounded bg-[#111] border border-[#1a1a1a] text-zinc-500">
            {toneLabel("warmth", toneCues.warmth)}
          </span>
        )}
        {typeof toneCues.humor === "number" && (
          <span className="text-[10px] px-2 py-0.5 rounded bg-[#111] border border-[#1a1a1a] text-zinc-500">
            {toneLabel("humor", toneCues.humor)}
          </span>
        )}
        {typeof toneCues.formality === "number" && (
          <span className="text-[10px] px-2 py-0.5 rounded bg-[#111] border border-[#1a1a1a] text-zinc-500">
            {toneLabel("formality", toneCues.formality)}
          </span>
        )}
        <span className="text-[10px] px-2 py-0.5 rounded bg-[#111] border border-[#1a1a1a] text-zinc-500">
          Voice: {voiceName}
        </span>
      </div>
    </div>
  );
}
