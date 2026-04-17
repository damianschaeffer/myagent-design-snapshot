import { useState, useRef } from "react";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Volume2, Square, Globe } from "lucide-react";
import { AgentFormData } from "@/types/agentForm";
import { toast } from "sonner";
import { getVisibleVoices, getVoiceById } from "@/constants/geminiVoices";

interface VoiceStepProps {
  formData: AgentFormData;
  updateFormData: (data: Partial<AgentFormData>) => void;
}

const VoiceStep = ({ formData, updateFormData }: VoiceStepProps) => {
  const [previewLang, setPreviewLang] = useState<"en" | "es">("en");
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const geminiVoices = getVisibleVoices().map(v => ({ id: v.id, name: `${v.name} (${v.style})` }));

  const elevenlabsVoices = [
    { id: "21m00Tcm4TlvDq8ikWAM", name: "Rachel" },
    { id: "AZnzlk1XvdvUeBnXmlld", name: "Domi" },
    { id: "EXAVITQu4vr4xnSDxMaL", name: "Bella" },
    { id: "ErXwobaYiN019PkySvjV", name: "Antoni" },
  ];

  const handlePreview = () => {
    if (isPlaying && audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setIsPlaying(false);
      return;
    }

    const voice = getVoiceById(formData.voice_name);
    if (!voice) {
      toast.info("Select a voice first");
      return;
    }

    const url = previewLang === "es" ? voice.previewUrlEs : voice.previewUrl;
    if (!url) {
      toast.info("Preview not available for this voice yet");
      return;
    }

    const audio = new Audio(url);
    audioRef.current = audio;
    audio.onended = () => setIsPlaying(false);
    audio.onerror = () => {
      setIsPlaying(false);
      toast.error("Could not load voice preview");
    };
    audio.play();
    setIsPlaying(true);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-2">Voice Configuration</h2>
        <p className="text-muted-foreground">
          Choose how your agent sounds
        </p>
      </div>

      <div className="space-y-4">
        <div>
          <Label htmlFor="voice_provider">Voice Provider *</Label>
          <Select
            value={formData.voice_provider}
            onValueChange={(value) => updateFormData({ voice_provider: value })}
          >
            <SelectTrigger id="voice_provider" className="mt-2">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="native_gemini">Native Gemini (Recommended)</SelectItem>
              <SelectItem value="elevenlabs">ElevenLabs</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="voice_name">Voice *</Label>
          <Select
            value={formData.voice_name}
            onValueChange={(value) => updateFormData({ voice_name: value })}
          >
            <SelectTrigger id="voice_name" className="mt-2">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {formData.voice_provider === "native_gemini"
                ? geminiVoices.map((voice) => (
                    <SelectItem key={voice.id} value={voice.id}>
                      {voice.name}
                    </SelectItem>
                  ))
                : elevenlabsVoices.map((voice) => (
                    <SelectItem key={voice.id} value={voice.id}>
                      {voice.name}
                    </SelectItem>
                  ))}
            </SelectContent>
          </Select>

          <div className="flex items-center gap-2 mt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handlePreview}
            >
              {isPlaying ? (
                <Square className="w-4 h-4 mr-2" />
              ) : (
                <Volume2 className="w-4 h-4 mr-2" />
              )}
              {isPlaying ? "Stop" : "Preview Voice"}
            </Button>

            {formData.voice_provider === "native_gemini" && (
              <Button
                type="button"
                variant={previewLang === "es" ? "default" : "outline"}
                size="sm"
                onClick={() => setPreviewLang(previewLang === "en" ? "es" : "en")}
              >
                <Globe className="w-4 h-4 mr-2" />
                {previewLang === "en" ? "🇺🇸 EN" : "🇲🇽 ES"}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default VoiceStep;
