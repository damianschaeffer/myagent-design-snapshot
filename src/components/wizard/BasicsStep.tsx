import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { AgentFormData } from "@/types/agentForm";

interface BasicsStepProps {
  formData: AgentFormData;
  updateFormData: (data: Partial<AgentFormData>) => void;
}

const BasicsStep = ({ formData, updateFormData }: BasicsStepProps) => {
  const descriptionMaxLength = 200;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-2">Basic Information</h2>
        <p className="text-muted-foreground">
          Let's start with the essentials about your AI agent
        </p>
      </div>

      <div className="space-y-4">
        <div>
          <Label htmlFor="name">Agent Name *</Label>
          <Input
            id="name"
            value={formData.name}
            onChange={(e) => updateFormData({ name: e.target.value })}
            placeholder="e.g., Sarah the Sales Assistant"
            className="mt-2"
            autoCapitalize="words"
            autoComplete="off"
            spellCheck={false}
          />
        </div>

        <div>
          <Label htmlFor="role">Role *</Label>
          <Input
            id="role"
            value={formData.role}
            onChange={(e) => updateFormData({ role: e.target.value })}
            placeholder="e.g., Sales Assistant"
            className="mt-2"
            autoCapitalize="words"
            autoComplete="off"
            spellCheck={false}
          />
        </div>

        <div>
          <Label htmlFor="description">Description *</Label>
          <Textarea
            id="description"
            value={formData.description}
            onChange={(e) => updateFormData({ description: e.target.value })}
            placeholder="Describe what your agent does and how it helps users..."
            className="mt-2 min-h-[120px]"
            maxLength={descriptionMaxLength}
          />
          <p className="text-xs text-muted-foreground mt-1 text-right">
            {formData.description.length} / {descriptionMaxLength}
          </p>
        </div>
      </div>
    </div>
  );
};

export default BasicsStep;
