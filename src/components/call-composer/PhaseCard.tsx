import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

interface TemplateCue {
  id?: string;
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
  phase: string | null;
  is_required: boolean;
}

interface PhaseCardProps {
  phaseKey: string;
  icon: string;
  title: string;
  subtitle: string;
  color: string;
  cues: TemplateCue[];
  fields: TemplateField[];
  isSelected: boolean;
  onClick: () => void;
}

const CUE_ICONS: Record<string, string> = {
  instruction: "🎯",
  reminder: "⚠️",
  script: "💬",
  transition: "↪",
};

export function PhaseCard({
  phaseKey,
  icon,
  title,
  subtitle,
  color,
  cues,
  fields,
  isSelected,
  onClick,
}: PhaseCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: phaseKey });

  const dragStyle = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const requiredFields = fields.filter((f) => f.is_required);
  const optionalFields = fields.filter((f) => !f.is_required);

  return (
    <div
      ref={setNodeRef}
      onClick={onClick}
      className={`
        bg-[#0a0a0a] border rounded-xl cursor-pointer transition-all duration-250 overflow-hidden
        ${isDragging ? "opacity-70 scale-[0.98] border-dashed border-zinc-500" : ""}
        ${isSelected
          ? "shadow-[0_0_24px_rgba(0,0,0,0.3)]"
          : "border-[#1a1a1a] hover:border-[#2a2a2a]"
        }
      `}
      style={{
        ...dragStyle,
        borderLeftWidth: "3px",
        borderLeftColor: color,
        ...(isSelected ? { borderColor: color, backgroundColor: `${color}08` } : {}),
      }}
    >
      {/* Header */}
      <div className="flex items-center gap-2.5 px-4 py-3.5">
        <span
          {...attributes}
          {...listeners}
          className="text-zinc-600 hover:text-zinc-400 cursor-grab text-sm select-none"
          onClick={(e) => e.stopPropagation()}
        >
          ⠿
        </span>
        <span className="text-base">{icon}</span>
        <span className="text-[13px] font-semibold flex-1" style={{ color }}>
          {title}
        </span>
        <span className="text-[11px] text-zinc-600">{subtitle}</span>
        <span className="text-[10px] px-2 py-0.5 rounded bg-[#111] border border-[#1a1a1a] text-zinc-600">
          {cues.length} cue{cues.length !== 1 ? "s" : ""} · {fields.length} field{fields.length !== 1 ? "s" : ""}
        </span>
      </div>

      {/* Expandable Body */}
      <div
        className={`
          overflow-hidden transition-all duration-350 ease-in-out
          ${isSelected ? "max-h-[600px] px-4 pb-4" : "max-h-0 px-4 pb-0"}
        `}
      >
        {/* Cues */}
        {cues.length > 0 && (
          <div className="mb-3">
            <div className="text-[10px] uppercase tracking-wider text-zinc-600 mb-2 flex items-center gap-1.5">
              Cues <span className="bg-[#1a1a1a] px-1.5 py-px rounded text-[9px] text-zinc-600">{cues.length}</span>
            </div>
            <div className="space-y-1">
              {cues.map((cue, i) => (
                <div
                  key={cue.id || i}
                  className="flex items-start gap-2 px-2.5 py-2 bg-[#0a0a0a] border border-[#151515] rounded-lg text-xs text-zinc-400"
                >
                  <span className="text-[13px] shrink-0 mt-px">{CUE_ICONS[cue.cue_type] || "🎯"}</span>
                  <span className="leading-relaxed">{cue.content}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Fields */}
        {fields.length > 0 && (
          <div>
            <div className="text-[10px] uppercase tracking-wider text-zinc-600 mb-2 flex items-center gap-1.5">
              Capture <span className="bg-[#1a1a1a] px-1.5 py-px rounded text-[9px] text-zinc-600">{fields.length}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {requiredFields.map((f) => (
                <span
                  key={f.id}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] border"
                  style={{
                    borderColor: `${color}40`,
                    backgroundColor: `${color}12`,
                    color: color,
                  }}
                >
                  <span className="text-[9px]">★</span> {f.field_label}
                </span>
              ))}
              {optionalFields.map((f) => (
                <span
                  key={f.id}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] border border-[#222] bg-[#0a0a0a] text-zinc-600"
                >
                  {f.field_label}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
