import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Wand2, 
  Sparkles, 
  Loader2, 
  RefreshCw, 
  ImagePlus,
  Upload
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

interface AvatarGeneratorProps {
  onAvatarGenerated: (imageUrl: string) => void;
}

const TRANSFORM_STYLES = [
  { id: "professional", label: "Professional" },
  { id: "pixar", label: "Pixar 3D" },
  { id: "modern-art", label: "Modern Art" },
];

export const AvatarGenerator = ({ onAvatarGenerated }: AvatarGeneratorProps) => {
  const [activeMode, setActiveMode] = useState<"keywords" | "transform">("transform");
  const [keywords, setKeywords] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedAvatar, setGeneratedAvatar] = useState<string | null>(null);
  const [selectedTransformStyle, setSelectedTransformStyle] = useState("professional");
  const [uploadedPhoto, setUploadedPhoto] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const generateAvatar = async (mode: string, style?: string, photoBase64?: string) => {
    setIsGenerating(true);
    setGeneratedAvatar(null);

    try {
      const { data, error } = await supabase.functions.invoke("generate-avatar", {
        body: {
          mode,
          keywords: mode === "keywords" ? keywords : undefined,
          style,
          photoBase64,
        },
      });

      if (error) throw error;
      
      if (data?.error) {
        toast.error(data.error);
        return;
      }

      if (data?.imageUrl) {
        setGeneratedAvatar(data.imageUrl);
        toast.success("Avatar generated! Click 'Use This Avatar' to apply it.");
      }
    } catch (err) {
      console.error("Generation error:", err);
      toast.error("Failed to generate avatar. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleKeywordGenerate = () => {
    if (!keywords.trim()) {
      toast.error("Please enter some keywords first");
      return;
    }
    generateAvatar("keywords");
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target?.result as string;
      setUploadedPhoto(base64);
    };
    reader.readAsDataURL(file);
  };

  const handleTransform = () => {
    if (!uploadedPhoto) {
      toast.error("Please upload a photo first");
      return;
    }
    generateAvatar("transform", selectedTransformStyle, uploadedPhoto);
  };

  const handleUseAvatar = () => {
    if (generatedAvatar) {
      onAvatarGenerated(generatedAvatar);
      toast.success("Avatar applied!");
    }
  };

  const darkAccent = "hsl(var(--foreground) / 0.8)";

  return (
    <div className="space-y-2.5">
      {/* Header with Mode Tabs */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <div 
            className="p-1 rounded-md"
            style={{ background: darkAccent }}
          >
            <Wand2 className="w-3.5 h-3.5 text-white" />
          </div>
          <h3 className="text-xs font-bold text-foreground">AI Avatar Generator</h3>
        </div>
        
        {/* Mode Toggle */}
        <div className="flex items-center rounded-full p-0.5 bg-muted border border-border">
          <button
            onClick={() => setActiveMode("keywords")}
            className={cn(
              "px-2.5 py-1 text-[11px] font-medium rounded-full transition-all",
              activeMode === "keywords" 
                ? "text-white shadow-sm" 
                : "text-muted-foreground hover:text-foreground"
            )}
            style={activeMode === "keywords" ? { background: darkAccent } : {}}
          >
            Keywords
          </button>
          <button
            onClick={() => setActiveMode("transform")}
            className={cn(
              "px-2.5 py-1 text-[11px] font-medium rounded-full transition-all",
              activeMode === "transform" 
                ? "text-white shadow-sm" 
                : "text-muted-foreground hover:text-foreground"
            )}
            style={activeMode === "transform" ? { background: darkAccent } : {}}
          >
            Photo
          </button>
        </div>
      </div>

      {/* Keywords Mode */}
      {activeMode === "keywords" && (
        <div className="space-y-2">
          <div className="flex gap-1.5">
            <Input
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
              placeholder="e.g., friendly, professional, blonde..."
              className="flex-1 h-7 text-xs"
              disabled={isGenerating}
            />
            <Button
              onClick={handleKeywordGenerate}
              disabled={isGenerating || !keywords.trim()}
              className="h-7 px-3 text-xs text-white font-medium"
              style={{ background: darkAccent }}
            >
              {isGenerating ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <Sparkles className="w-3 h-3" />
              )}
            </Button>
          </div>
          <div className="flex flex-wrap gap-1">
            {["friendly", "professional", "female", "male", "young", "mature", "creative", "corporate"].map((tag) => (
              <button
                key={tag}
                onClick={() => setKeywords(prev => prev ? `${prev}, ${tag}` : tag)}
                className="px-2 py-0.5 text-[10px] rounded-full transition-colors bg-muted text-muted-foreground border border-border hover:bg-accent hover:text-accent-foreground"
              >
                + {tag}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Transform Mode */}
      {activeMode === "transform" && (
        <div className="space-y-1.5">
          {/* Step 1: Upload prompt */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => fileInputRef.current?.click()}
              className={cn(
              "h-7 px-2.5 rounded-md text-xs font-medium flex items-center gap-1 transition-all border flex-shrink-0",
                uploadedPhoto 
                  ? "bg-primary/10 border-primary text-foreground" 
                  : "bg-muted border-border text-muted-foreground hover:border-primary/50"
              )}
            >
              <Upload className="w-3 h-3 flex-shrink-0" />
              {uploadedPhoto ? "Uploaded" : "1. Upload photo"}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="hidden"
            />
            <span className="text-[11px] text-muted-foreground">then pick a style:</span>
          </div>

          {/* Step 2: Style Selection - wrapping grid */}
          <div className="flex flex-wrap gap-1">
            {TRANSFORM_STYLES.map((style) => (
              <button
                key={style.id}
                onClick={() => setSelectedTransformStyle(style.id)}
                className={cn(
                  "h-7 px-2.5 rounded-md text-[11px] font-medium transition-all border whitespace-nowrap",
                  selectedTransformStyle === style.id
                    ? "bg-primary/10 border-primary text-foreground"
                    : "bg-muted border-border text-muted-foreground hover:border-primary/50"
                )}
              >
                {style.label}
              </button>
            ))}
          </div>
          
          <Button
            onClick={handleTransform}
            disabled={isGenerating || !uploadedPhoto}
            className="w-full h-7 text-xs text-white font-medium gap-1.5"
            style={{ background: darkAccent }}
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-3 h-3 animate-spin" />
                Transforming...
              </>
            ) : (
              <>
                <ImagePlus className="w-3 h-3" />
                Transform Photo
              </>
            )}
          </Button>
        </div>
      )}

      {/* Loading State */}
      {isGenerating && (
        <div className="flex items-center justify-center py-3">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            Creating your avatar...
          </div>
        </div>
      )}

      {/* Generated Avatar Preview */}
      {generatedAvatar && !isGenerating && (
        <div className="flex items-center gap-3 p-2 rounded-lg bg-card border border-primary/30">
          <img 
            src={generatedAvatar} 
            alt="Generated avatar" 
            className="w-14 h-14 rounded-lg object-cover ring-2 ring-primary shadow-md"
          />
          <div className="flex-1 space-y-1.5">
            <p className="text-xs font-medium text-foreground">Avatar ready!</p>
            <div className="flex gap-1.5">
              <Button
                size="sm"
                onClick={handleUseAvatar}
                className="h-7 text-xs text-white font-medium px-3"
                style={{ background: darkAccent }}
              >
                ✓ Use This
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => generateAvatar(activeMode, selectedTransformStyle, uploadedPhoto || undefined)}
                className="h-7 text-xs px-2"
              >
                <RefreshCw className="w-3 h-3 mr-1" />
                Redo
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AvatarGenerator;
