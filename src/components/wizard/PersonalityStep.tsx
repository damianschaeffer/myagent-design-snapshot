import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Sparkles } from "lucide-react";
import { AgentFormData } from "@/types/agentForm";
import { toast } from "sonner";

interface PersonalityStepProps {
  formData: AgentFormData;
  updateFormData: (data: Partial<AgentFormData>) => void;
}

const PersonalityStep = ({ formData, updateFormData }: PersonalityStepProps) => {
  const handleAISuggestions = () => {
    const suggestions = [
      `You are ${formData.name || "an AI assistant"}, ${formData.role || "a helpful agent"}. You are friendly, professional, and always aim to help users achieve their goals. Keep responses clear and concise while maintaining a warm and approachable tone.`,
      `You are ${formData.name || "an AI assistant"} specializing in ${formData.role || "assistance"}. Your mission is to provide exceptional support with empathy and expertise. You listen carefully, ask clarifying questions when needed, and always follow through on commitments.`,
      `As ${formData.name || "an AI assistant"}, you bring ${formData.role || "support"} with enthusiasm and professionalism. You're patient, understanding, and skilled at breaking down complex topics into simple explanations. Your goal is to make every interaction valuable and pleasant.`,
    ];

    const randomSuggestion = suggestions[Math.floor(Math.random() * suggestions.length)];
    updateFormData({ system_prompt: randomSuggestion });
    toast.success("AI suggestion applied!");
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-2">Personality & Behavior</h2>
        <p className="text-muted-foreground">
          Define how your agent communicates and behaves
        </p>
      </div>

      <div className="space-y-4">
        <div>
          <div className="flex items-center justify-between mb-2">
            <Label htmlFor="system_prompt">System Prompt *</Label>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAISuggestions}
            >
              <Sparkles className="w-4 h-4 mr-2" />
              Get AI Suggestions
            </Button>
          </div>
          <Textarea
            id="system_prompt"
            value={formData.system_prompt}
            onChange={(e) => updateFormData({ system_prompt: e.target.value })}
            placeholder="You are a helpful AI assistant. Describe your agent's personality, tone, expertise, and how it should interact with users..."
            className="mt-2 min-h-[200px]"
          />
          <p className="text-xs text-muted-foreground mt-2">
            This prompt guides your agent's behavior and responses throughout conversations.
          </p>
        </div>
      </div>
    </div>
  );
};

export default PersonalityStep;
