import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { AgentIdentityCard } from "./AgentIdentityCard";
import { PhaseCard } from "./PhaseCard";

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
  phase: string | null;
  is_required: boolean;
  is_during_call: boolean;
  display_order: number;
  field_type: string;
  question_prompt: string | null;
}

interface CallTimelineProps {
  systemPrompt: string;
  toneCues: { warmth?: number; humor?: number; formality?: number; pace?: string };
  voiceName: string;
  cues: TemplateCue[];
  fields: TemplateField[];
  selectedItem: SelectedItem | null;
  onSelect: (item: SelectedItem | null) => void;
  onPhaseReorder: (activeKey: string, overKey: string) => void;
}

const PHASES = [
  { key: "discovery", icon: "📞", title: "Discovery", subtitle: "Who is calling and why?", color: "#10b981" },
  { key: "value", icon: "💎", title: "Value", subtitle: "Why they need us", color: "#f59e0b" },
  { key: "close", icon: "🤝", title: "Close", subtitle: "Confirm & wrap up", color: "#8b5cf6" },
];

function Connector() {
  return (
    <div className="flex justify-center py-1">
      <div className="w-0.5 h-5 bg-[#222] relative">
        <div className="absolute -bottom-[3px] -left-[3px] w-2 h-2 rounded-full bg-[#222]" />
      </div>
    </div>
  );
}

export function CallTimeline({
  systemPrompt,
  toneCues,
  voiceName,
  cues,
  fields,
  selectedItem,
  onSelect,
  onPhaseReorder,
}: CallTimelineProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      onPhaseReorder(active.id as string, over.id as string);
    }
  };

  const isSelected = (type: string, phaseKey?: string) => {
    if (!selectedItem) return false;
    if (type === "agent") return selectedItem.type === "agent";
    if (type === "global") return selectedItem.type === "global";
    return selectedItem.type === "phase" && selectedItem.phaseKey === phaseKey;
  };

  return (
    <div className="space-y-0">
      <AgentIdentityCard
        systemPrompt={systemPrompt}
        toneCues={toneCues}
        voiceName={voiceName}
        isSelected={isSelected("agent")}
        onClick={() => onSelect({ type: "agent" })}
      />

      <Connector />

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={PHASES.map((p) => p.key)} strategy={verticalListSortingStrategy}>
          {PHASES.map((phase, i) => (
            <div key={phase.key}>
              <PhaseCard
                phaseKey={phase.key}
                icon={phase.icon}
                title={phase.title}
                subtitle={phase.subtitle}
                color={phase.color}
                cues={cues.filter((c) => c.phase === phase.key)}
                fields={fields.filter((f) => f.phase === phase.key)}
                isSelected={isSelected("phase", phase.key)}
                onClick={() => onSelect({ type: "phase", phaseKey: phase.key })}
              />
              {i < PHASES.length - 1 && <Connector />}
            </div>
          ))}
        </SortableContext>
      </DndContext>

      <Connector />

      <button className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-lg border border-dashed border-[#222] text-zinc-600 text-xs hover:border-zinc-500 hover:text-zinc-400 transition-all font-[Poppins,sans-serif]">
        + Add Phase
      </button>

      <Connector />

      <div
        onClick={() => onSelect({ type: "global" })}
        className={`
          bg-[#0a0a0a] border rounded-xl p-4 cursor-pointer transition-all duration-250
          ${isSelected("global")
            ? "border-zinc-500 shadow-[0_0_16px_rgba(0,0,0,0.3)]"
            : "border-[#1a1a1a] hover:border-[#2a2a2a]"
          }
        `}
        style={{ borderLeftWidth: "3px", borderLeftColor: "#444" }}
      >
        <div className="flex items-center gap-2.5">
          <span className="text-base">⚡</span>
          <span className="text-[13px] font-semibold text-zinc-500 flex-1">Always Active</span>
          <span className="text-[10px] px-2 py-0.5 rounded bg-[#111] border border-[#1a1a1a] text-zinc-600">
            {cues.filter((c) => c.phase === "global").length} rules
          </span>
        </div>
      </div>

      <div className="h-10" />
    </div>
  );
}
