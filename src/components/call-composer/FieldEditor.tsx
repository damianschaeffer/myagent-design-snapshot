import { SortableContext, verticalListSortingStrategy, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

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

interface FieldEditorProps {
  fields: TemplateField[];
  phaseKey: string;
  onUpdate: (fieldId: string, updates: Partial<TemplateField>) => void;
  onCreate: (field: Partial<TemplateField>) => void;
  onDelete: (fieldId: string) => void;
}

export function FieldEditor({ fields, phaseKey, onUpdate, onCreate, onDelete }: FieldEditorProps) {
  return (
    <div>
      <h4 className="text-[11px] uppercase tracking-wider text-zinc-600 font-medium mb-2.5">
        Fields — What to capture in this phase
      </h4>

      <SortableContext items={fields.map((f) => f.id)} strategy={verticalListSortingStrategy}>
        <div className="space-y-2">
          {fields.map((field) => (
            <SortableFieldItem
              key={field.id}
              field={field}
              onUpdate={(updates) => onUpdate(field.id, updates)}
              onDelete={() => onDelete(field.id)}
            />
          ))}
        </div>
      </SortableContext>

      <button
        onClick={() =>
          onCreate({
            phase: phaseKey,
            field_key: "",
            field_label: "New Field",
            field_type: "text",
            is_required: false,
            is_during_call: true,
            display_order: fields.length + 1,
          })
        }
        className="w-full mt-2 flex items-center gap-1.5 px-3 py-2 rounded-md border border-dashed border-[#222] text-[11px] text-zinc-600 hover:border-zinc-500 hover:text-zinc-400 transition-all"
      >
        + Add Field
      </button>
    </div>
  );
}

function SortableFieldItem({
  field,
  onUpdate,
  onDelete,
}: {
  field: TemplateField;
  onUpdate: (updates: Partial<TemplateField>) => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: field.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-lg p-3 flex items-center gap-2.5 hover:border-[#252525] transition-all"
    >
      <span
        {...attributes}
        {...listeners}
        className="text-zinc-600 hover:text-zinc-400 cursor-grab text-xs select-none"
      >
        ⠿
      </span>
      <span className="text-[13px] flex-1 text-white">{field.field_label}</span>
      <div className="flex items-center gap-2">
        <button
          onClick={() => onUpdate({ is_required: !field.is_required })}
          className={`text-[10px] px-2 py-0.5 rounded border font-[Poppins,sans-serif] transition-all ${
            field.is_required
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
              : "bg-transparent border-[#222] text-zinc-600"
          }`}
        >
          {field.is_required ? "★ Required" : "Optional"}
        </button>
        <button
          onClick={onDelete}
          className="text-zinc-600 hover:text-red-400 transition-colors text-sm px-1"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
