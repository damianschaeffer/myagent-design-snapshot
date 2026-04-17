import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Edit2 } from "lucide-react";
import { AgentFormData } from "@/types/agentForm";

interface ReviewStepProps {
  formData: AgentFormData;
  onEdit: (step: number) => void;
}

const ReviewStep = ({ formData, onEdit }: ReviewStepProps) => {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-2">Review Your Agent</h2>
        <p className="text-muted-foreground">
          Double-check everything before creating your agent
        </p>
      </div>

      <div className="space-y-4">
        {/* Basics */}
        <div className="p-4 border border-border/50 rounded-lg bg-card/30">
          <div className="flex items-start justify-between mb-3">
            <h3 className="font-semibold">Basic Information</h3>
            <Button variant="ghost" size="sm" onClick={() => onEdit(0)}>
              <Edit2 className="w-3 h-3 mr-1" />
              Edit
            </Button>
          </div>
          <div className="space-y-2 text-sm">
            <div>
              <span className="text-muted-foreground">Name:</span> {formData.name || "—"}
            </div>
            <div>
              <span className="text-muted-foreground">Role:</span> {formData.role || "—"}
            </div>
            <div>
              <span className="text-muted-foreground">Description:</span> {formData.description || "—"}
            </div>
          </div>
        </div>

        {/* Personality */}
        <div className="p-4 border border-border/50 rounded-lg bg-card/30">
          <div className="flex items-start justify-between mb-3">
            <h3 className="font-semibold">Personality</h3>
            <Button variant="ghost" size="sm" onClick={() => onEdit(1)}>
              <Edit2 className="w-3 h-3 mr-1" />
              Edit
            </Button>
          </div>
          <div className="text-sm">
            <span className="text-muted-foreground">System Prompt:</span>
            <p className="mt-1 text-xs bg-muted/30 p-2 rounded max-h-20 overflow-y-auto">
              {formData.system_prompt || "—"}
            </p>
          </div>
        </div>

        {/* Appearance */}
        <div className="p-4 border border-border/50 rounded-lg bg-card/30">
          <div className="flex items-start justify-between mb-3">
            <h3 className="font-semibold">Appearance</h3>
            <Button variant="ghost" size="sm" onClick={() => onEdit(2)}>
              <Edit2 className="w-3 h-3 mr-1" />
              Edit
            </Button>
          </div>
          <div className="flex items-center gap-4">
            {formData.avatar_url && (
              <img
                src={formData.avatar_url}
                alt="Avatar"
                className="w-16 h-16 rounded-full"
              />
            )}
            <div className="flex gap-2">
              <div
                className="w-8 h-8 rounded-full border"
                style={{ backgroundColor: formData.primary_color }}
              />
              <div
                className="w-8 h-8 rounded-full border"
                style={{ backgroundColor: formData.secondary_color }}
              />
              <div
                className="w-8 h-8 rounded-full border"
                style={{ backgroundColor: formData.glow_color }}
              />
            </div>
          </div>
        </div>

        {/* Voice */}
        <div className="p-4 border border-border/50 rounded-lg bg-card/30">
          <div className="flex items-start justify-between mb-3">
            <h3 className="font-semibold">Voice</h3>
            <Button variant="ghost" size="sm" onClick={() => onEdit(3)}>
              <Edit2 className="w-3 h-3 mr-1" />
              Edit
            </Button>
          </div>
          <div className="space-y-2 text-sm">
            <div>
              <span className="text-muted-foreground">Provider:</span> {formData.voice_provider}
            </div>
            <div>
              <span className="text-muted-foreground">Voice:</span> {formData.voice_name}
            </div>
          </div>
        </div>

        {/* Context Fields */}
        <div className="p-4 border border-border/50 rounded-lg bg-card/30">
          <div className="flex items-start justify-between mb-3">
            <h3 className="font-semibold">Context Fields</h3>
            <Button variant="ghost" size="sm" onClick={() => onEdit(4)}>
              <Edit2 className="w-3 h-3 mr-1" />
              Edit
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {formData.context_fields.length > 0 ? (
              formData.context_fields.map((field, index) => (
                <Badge key={index} variant="secondary">
                  {field.field_label}
                  {field.is_required && " *"}
                </Badge>
              ))
            ) : (
              <span className="text-sm text-muted-foreground">No context fields</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReviewStep;
