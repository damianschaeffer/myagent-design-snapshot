import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Upload, Sparkles } from "lucide-react";
import { AgentFormData } from "@/types/agentForm";
import { toast } from "sonner";
import ColorSpectrumSlider from "@/components/admin/ColorSpectrumSlider";

interface AppearanceStepProps {
  formData: AgentFormData;
  updateFormData: (data: Partial<AgentFormData>) => void;
}

const AppearanceStep = ({ formData, updateFormData }: AppearanceStepProps) => {
  const handleGenerateAvatar = () => {
    const avatars = [
      "https://api.dicebear.com/7.x/bottts/svg?seed=agent1",
      "https://api.dicebear.com/7.x/bottts/svg?seed=agent2",
      "https://api.dicebear.com/7.x/bottts/svg?seed=agent3",
      "https://api.dicebear.com/7.x/avataaars/svg?seed=agent1",
      "https://api.dicebear.com/7.x/avataaars/svg?seed=agent2",
    ];
    const randomAvatar = avatars[Math.floor(Math.random() * avatars.length)];
    updateFormData({ avatar_url: randomAvatar });
    toast.success("Avatar generated!");
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-2">Visual Appearance</h2>
        <p className="text-muted-foreground">
          Customize how your agent looks and feels
        </p>
      </div>

      <div className="space-y-6">
        <div>
          <Label>Avatar</Label>
          <div className="mt-2 flex items-center gap-4">
            <div className="w-24 h-24 rounded-full bg-muted flex items-center justify-center overflow-hidden">
              {formData.avatar_url ? (
                <img
                  src={formData.avatar_url}
                  alt="Avatar preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <Upload className="w-8 h-8 text-muted-foreground" />
              )}
            </div>
            <div className="space-y-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleGenerateAvatar}
              >
                <Sparkles className="w-4 h-4 mr-2" />
                Generate Avatar
              </Button>
            </div>
          </div>
        </div>

        {/* Beautiful full-width color spectrum slider */}
        <div>
          <Label htmlFor="brand_color" className="mb-2 block">Brand Color</Label>
          <p className="text-sm text-muted-foreground mb-4">
            Slide to pick your color — automatically optimized for light and dark modes
          </p>
          <ColorSpectrumSlider
            value={formData.primary_color}
            onChange={(color, variants) => {
              updateFormData({
                primary_color: variants.primary,
                secondary_color: variants.secondary,
                glow_color: variants.glow,
              });
            }}
          />
        </div>

        {/* Live preview for both modes */}
        <div className="mt-6 grid grid-cols-2 gap-4">
          <div className="p-6 rounded-lg border border-border/50 bg-white">
            <p className="text-sm text-gray-500 mb-4">Light Mode Preview</p>
            <div
              className="w-24 h-24 mx-auto rounded-full"
              style={{
                background: `radial-gradient(circle, ${formData.primary_color}, ${formData.secondary_color})`,
                boxShadow: `0 0 30px ${formData.secondary_color}40`,
              }}
            />
          </div>
          <div className="p-6 rounded-lg border border-border/50 bg-gray-900">
            <p className="text-sm text-gray-400 mb-4">Dark Mode Preview</p>
            <div
              className="w-24 h-24 mx-auto rounded-full"
              style={{
                background: `radial-gradient(circle, ${formData.primary_color}, ${formData.secondary_color})`,
                boxShadow: `0 0 60px ${formData.glow_color}`,
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default AppearanceStep;
