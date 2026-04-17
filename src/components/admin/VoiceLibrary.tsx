import { useState } from "react";
import { Volume2, Check, Mic, Globe } from "lucide-react";
import { GEMINI_VOICES, getVoicesByGender, type GeminiVoice } from "@/constants/geminiVoices";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface VoiceLibraryProps {
  selectedVoiceId: string | null;
  onSelectVoice: (voiceId: string) => void;
}

const VoiceLibrary = ({ selectedVoiceId, onSelectVoice }: VoiceLibraryProps) => {
  const [genderFilter, setGenderFilter] = useState<"All" | "Male" | "Female">("All");
  const [previewLang, setPreviewLang] = useState<"en" | "es">("en");
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);
  const [currentAudio, setCurrentAudio] = useState<HTMLAudioElement | null>(null);

  const filteredVoices = getVoicesByGender(genderFilter);

  const selectedVoice = GEMINI_VOICES.find(v => v.id === selectedVoiceId);

  const handlePreview = async (voice: GeminiVoice, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (currentAudio) {
      currentAudio.pause();
      currentAudio.src = '';
      setCurrentAudio(null);
      setPlayingVoiceId(null);
    }
    if (playingVoiceId === voice.id) return;
    const url = previewLang === "es" ? voice.previewUrlEs : voice.previewUrl;
    if (!url) {
      toast.error(previewLang === "es" ? 'No Spanish preview available' : 'No preview available');
      return;
    }
    try {
      const audio = new Audio(url);
      setCurrentAudio(audio);
      setPlayingVoiceId(voice.id);
      audio.play();
      audio.onended = () => { setPlayingVoiceId(null); setCurrentAudio(null); };
      audio.onerror = () => { toast.error('Failed to play'); setPlayingVoiceId(null); setCurrentAudio(null); };
    } catch {
      toast.error('Preview failed');
      setPlayingVoiceId(null);
    }
  };

  return (
    <div className="space-y-1 py-1 px-0">
      {/* Header - matching Avatar Library style */}
      <div className="flex items-center gap-2">
        <div className="w-5 h-5 rounded flex items-center justify-center" style={{ backgroundColor: 'hsl(var(--foreground) / 0.8)' }}>
          <Mic className="w-3 h-3 text-white" strokeWidth={2.5} />
        </div>
        <span className="text-xs font-bold text-foreground">Voice Library</span>
      </div>

      {/* Bilingual explanation */}
      <div className="rounded bg-muted/40 border border-border/50 px-2 py-1">
        <p className="text-[10px] text-muted-foreground leading-snug">
          <Globe className="w-3 h-3 inline-block mr-1 -mt-0.5 text-primary" />
          Your agent automatically detects whether a caller speaks English or Spanish and responds in their language — no setup needed. Preview how each voice sounds in both languages below.
        </p>
      </div>

      {/* Filter row */}
      <div className="space-y-1">
        <div className="flex items-center gap-1">
          {(["All", "Male", "Female"] as const).map((filter) => {
            const baseColor = filter === "Male" 
              ? "bg-blue-200 text-blue-800 dark:bg-blue-800/50 dark:text-blue-200" 
              : filter === "Female" 
              ? "bg-pink-200 text-pink-800 dark:bg-pink-800/50 dark:text-pink-200"
              : "";
            const isActive = genderFilter === filter;
            return (
              <button
                key={filter}
                onClick={() => setGenderFilter(filter)}
                className={cn(
                  "px-2 py-0.5 text-[10px] font-medium rounded-full transition-colors",
                  baseColor || (isActive ? "bg-foreground/80 text-white" : "bg-muted text-muted-foreground hover:bg-muted/80"),
                  isActive && baseColor && "ring-1 ring-offset-1 ring-foreground/30",
                  !isActive && baseColor && "opacity-60 hover:opacity-80"
                )}
              >
                {filter}
              </button>
            );
          })}

          {/* Language toggle */}
          <div className="ml-auto flex items-center gap-0.5 bg-muted/60 p-0.5 rounded-full border border-border/50">
            <button
              onClick={() => setPreviewLang("en")}
              className={cn(
                "px-2 py-0.5 text-[10px] font-medium rounded-full transition-colors",
                previewLang === "en"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              English
            </button>
            <button
              onClick={() => setPreviewLang("es")}
              className={cn(
                "px-2 py-0.5 text-[10px] font-medium rounded-full transition-colors",
                previewLang === "es"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Spanish
            </button>
          </div>
        </div>
      </div>

      {/* Voice cards - compact list */}
      <div className="space-y-1 max-h-[280px] overflow-y-auto pr-1">
        {filteredVoices.map((voice) => {
          const isSelected = selectedVoiceId === voice.id;
          const isPlaying = playingVoiceId === voice.id;
          const genderTint = voice.gender === "Male"
            ? "bg-blue-50 dark:bg-blue-950/30"
            : voice.gender === "Female"
            ? "bg-pink-50 dark:bg-pink-950/30"
            : "bg-card";

          return (
              <div
              key={voice.id}
              onClick={() => onSelectVoice(voice.id)}
              className={cn(
                "flex items-center gap-1 px-1 py-0.5 rounded-lg cursor-pointer transition-all border",
                isSelected
                  ? voice.gender === "Female"
                    ? "border-pink-400 bg-pink-100 dark:border-pink-500 dark:bg-pink-950/40"
                    : "border-primary bg-primary/5"
                  : `border-border hover:border-primary/40 ${genderTint}`
              )}
            >
              {/* Selection indicator */}
              <div className={cn(
                "w-4 h-4 rounded-full flex-shrink-0 flex items-center justify-center border-2 transition-colors",
                isSelected
                  ? voice.gender === "Female"
                    ? "bg-pink-500 border-pink-500"
                    : "bg-primary border-primary"
                  : "border-muted-foreground/30"
              )}>
                {isSelected && <Check className="w-2.5 h-2.5 text-white" />}
              </div>

              {/* Voice name + tags */}
              <div className="flex items-center gap-1 min-w-0 flex-1">
                <span className="text-xs font-bold text-foreground flex-shrink-0">{voice.name}</span>
                {voice.tags.slice(0, 2).map(tag => (
                  <span key={tag} className="px-1 py-0 rounded text-[9px] bg-muted text-muted-foreground border border-border flex-shrink-0">
                    {tag}
                  </span>
                ))}
              </div>

              {/* Preview button - always right */}
              {voice.previewUrl && (
                <button
                  onClick={(e) => handlePreview(voice, e)}
                  disabled={isPlaying}
                  className={cn(
                    "h-6 px-1.5 rounded-md flex items-center gap-0.5 text-[10px] font-medium flex-shrink-0 transition-colors ml-auto",
                    "bg-muted/60 hover:bg-muted text-foreground border border-border"
                  )}
                >
                  <Volume2 className={cn("w-3 h-3", isPlaying && "animate-pulse")} />
                </button>
              )}
            </div>
          );
        })}

        {filteredVoices.length === 0 && (
          <p className="text-xs text-muted-foreground text-center py-4">No voices found.</p>
        )}
      </div>
    </div>
  );
};

export default VoiceLibrary;
