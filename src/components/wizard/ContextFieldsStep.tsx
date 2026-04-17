import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Trash2 } from "lucide-react";
import { AgentFormData } from "@/types/agentForm";

interface ContextFieldsStepProps {
  formData: AgentFormData;
  updateFormData: (data: Partial<AgentFormData>) => void;
}

const ContextFieldsStep = ({ formData, updateFormData }: ContextFieldsStepProps) => {
  const addField = () => {
    updateFormData({
      context_fields: [
        ...formData.context_fields,
        {
          field_key: "",
          field_label: "",
          field_type: "text",
          is_required: false,
        },
      ],
    });
  };

  const removeField = (index: number) => {
    updateFormData({
      context_fields: formData.context_fields.filter((_, i) => i !== index),
    });
  };

  const updateField = (index: number, updates: Partial<typeof formData.context_fields[0]>) => {
    const newFields = [...formData.context_fields];
    newFields[index] = { ...newFields[index], ...updates };
    updateFormData({ context_fields: newFields });
  };

  const addPresetField = (preset: { key: string; label: string; type: string }) => {
    updateFormData({
      context_fields: [
        ...formData.context_fields,
        {
          field_key: preset.key,
          field_label: preset.label,
          field_type: preset.type,
          is_required: true,
        },
      ],
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-2">Context Fields</h2>
        <p className="text-muted-foreground">
          Define what information your agent should collect from users
        </p>
      </div>

      <div className="space-y-4">
        <div>
          <Label>Quick Add Common Fields</Label>
          <div className="flex flex-wrap gap-2 mt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => addPresetField({ key: "name", label: "Full Name", type: "text" })}
            >
              + Name
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => addPresetField({ key: "email", label: "Email Address", type: "email" })}
            >
              + Email
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => addPresetField({ key: "phone", label: "Phone Number", type: "tel" })}
            >
              + Phone
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => addPresetField({ key: "company", label: "Company Name", type: "text" })}
            >
              + Company
            </Button>
          </div>
        </div>

        <div className="space-y-4">
          {formData.context_fields.map((field, index) => (
            <div key={index} className="p-4 border border-border/50 rounded-lg space-y-3 bg-card/30">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Field Key</Label>
                  <Input
                    value={field.field_key}
                    onChange={(e) => updateField(index, { field_key: e.target.value })}
                    placeholder="e.g., email"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label className="text-xs">Field Label</Label>
                  <Input
                    value={field.field_label}
                    onChange={(e) => updateField(index, { field_label: e.target.value })}
                    placeholder="e.g., Email Address"
                    className="mt-1"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div>
                    <Label className="text-xs">Type</Label>
                    <Select
                      value={field.field_type}
                      onValueChange={(value) => updateField(index, { field_type: value })}
                    >
                      <SelectTrigger className="mt-1 w-[140px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="text">Text</SelectItem>
                        <SelectItem value="email">Email</SelectItem>
                        <SelectItem value="tel">Phone</SelectItem>
                        <SelectItem value="number">Number</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-center space-x-2 pt-5">
                    <Checkbox
                      id={`required-${index}`}
                      checked={field.is_required}
                      onCheckedChange={(checked) =>
                        updateField(index, { is_required: checked as boolean })
                      }
                    />
                    <Label htmlFor={`required-${index}`} className="text-xs cursor-pointer">
                      Required
                    </Label>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => removeField(index)}
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>

        <Button type="button" variant="outline" onClick={addField} className="w-full">
          <Plus className="w-4 h-4 mr-2" />
          Add Custom Field
        </Button>
      </div>
    </div>
  );
};

export default ContextFieldsStep;
