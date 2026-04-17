import { useState } from "react";
import { cn } from "@/lib/utils";
import { Sparkles, Search, Check, Plus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getContrastTextColor } from "@/lib/utils";

// Curated pool of personality traits organized by category
const TRAIT_CATEGORIES = {
  "Communication Style": [
    "Friendly", "Professional", "Warm", "Direct", "Conversational", 
    "Articulate", "Empathetic", "Concise", "Engaging", "Encouraging"
  ],
  "Work Ethic": [
    "Helpful", "Dedicated", "Reliable", "Efficient", "Thorough",
    "Proactive", "Resourceful", "Detail-Oriented", "Organized", "Responsive"
  ],
  "Personality": [
    "Patient", "Cheerful", "Calm", "Optimistic", "Enthusiastic",
    "Compassionate", "Supportive", "Genuine", "Approachable", "Positive"
  ],
  "Expertise": [
    "Knowledgeable", "Insightful", "Strategic", "Analytical", "Expert",
    "Skilled", "Experienced", "Technical", "Informed", "Specialized"
  ],
  "Character": [
    "Trustworthy", "Honest", "Respectful", "Diplomatic", "Thoughtful",
    "Attentive", "Understanding", "Flexible", "Adaptive", "Creative"
  ],
};

// Flatten all traits for search
const ALL_TRAITS = Object.values(TRAIT_CATEGORIES).flat();

interface PersonalityTraitsSelectorProps {
  selectedTraits: string[];
  onTraitsChange: (traits: string[]) => void;
  agentColor?: string;
  maxTraits?: number;
}

const PersonalityTraitsSelector = ({
  selectedTraits,
  onTraitsChange,
  agentColor = "#8B5CF6",
  maxTraits = 6
}: PersonalityTraitsSelectorProps) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [customTrait, setCustomTrait] = useState("");

  const toggleTrait = (trait: string) => {
    if (selectedTraits.includes(trait)) {
      onTraitsChange(selectedTraits.filter(t => t !== trait));
    } else if (selectedTraits.length < maxTraits) {
      onTraitsChange([...selectedTraits, trait]);
    }
  };

  const addCustomTrait = () => {
    const trimmed = customTrait.trim();
    if (!trimmed) return;
    
    // Capitalize first letter
    const formatted = trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
    
    // Check if already exists (in pool or selected)
    if (ALL_TRAITS.includes(formatted) || selectedTraits.includes(formatted)) {
      toggleTrait(formatted);
      setCustomTrait("");
      return;
    }
    
    // Add as custom trait if under limit
    if (selectedTraits.length < maxTraits) {
      onTraitsChange([...selectedTraits, formatted]);
      setCustomTrait("");
    }
  };

  const textColor = getContrastTextColor(agentColor);

  // Filter traits based on search
  const filteredCategories = Object.entries(TRAIT_CATEGORIES).reduce((acc, [category, traits]) => {
    const filtered = traits.filter(trait => 
      trait.toLowerCase().includes(searchQuery.toLowerCase())
    );
    if (filtered.length > 0) {
      acc[category] = filtered;
    }
    return acc;
  }, {} as Record<string, string[]>);

  const categoriesToShow = activeCategory 
    ? { [activeCategory]: TRAIT_CATEGORIES[activeCategory as keyof typeof TRAIT_CATEGORIES] }
    : filteredCategories;

  // Identify custom traits (not in the pool)
  const customTraits = selectedTraits.filter(t => !ALL_TRAITS.includes(t));

  return (
    <div className="space-y-3">
      {/* Header with selected count */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4" style={{ color: agentColor }} />
          <span className="text-sm font-semibold text-foreground">Personality Traits</span>
        </div>
        <span className="text-xs text-muted-foreground">
          {selectedTraits.length}/{maxTraits} selected
        </span>
      </div>

      {/* Selected Traits Preview */}
      {selectedTraits.length > 0 && (
        <div className="flex flex-wrap gap-1.5 p-2 rounded-lg bg-muted border border-border">
          {selectedTraits.map((trait) => {
            const isCustom = !ALL_TRAITS.includes(trait);
            return (
              <Badge
                key={trait}
                className="text-xs px-2.5 py-0.5 cursor-pointer transition-all hover:opacity-80"
                style={{ backgroundColor: agentColor, color: textColor }}
                onClick={() => toggleTrait(trait)}
              >
                {isCustom && "★ "}{trait} ✕
              </Badge>
            );
          })}
        </div>
      )}

      {/* Custom Trait Input */}
      <div className="flex gap-2">
        <Input
          placeholder="Add custom trait..."
          value={customTrait}
          onChange={(e) => setCustomTrait(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && addCustomTrait()}
          className="h-8 text-sm flex-1"
          disabled={selectedTraits.length >= maxTraits}
        />
        <Button
          size="sm"
          variant="outline"
          onClick={addCustomTrait}
          disabled={!customTrait.trim() || selectedTraits.length >= maxTraits}
          className="h-8 px-3"
        >
          <Plus className="w-3.5 h-3.5" />
        </Button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
        <Input
          placeholder="Search traits..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-8 h-8 text-sm"
        />
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap gap-1">
        <button
          onClick={() => setActiveCategory(null)}
          className={cn(
            "px-2.5 py-1 text-xs rounded-full transition-colors border",
            !activeCategory 
              ? "text-white border-transparent" 
              : "bg-muted text-muted-foreground border-border hover:text-foreground"
          )}
          style={!activeCategory ? { backgroundColor: agentColor, color: textColor } : {}}
        >
          All
        </button>
        {Object.keys(TRAIT_CATEGORIES).map((category) => (
          <button
            key={category}
            onClick={() => setActiveCategory(activeCategory === category ? null : category)}
            className={cn(
              "px-2.5 py-1 text-xs rounded-full transition-colors border",
              activeCategory === category 
                ? "text-white border-transparent" 
                : "bg-muted text-muted-foreground border-border hover:text-foreground"
            )}
            style={activeCategory === category ? { backgroundColor: agentColor, color: textColor } : {}}
          >
            {category}
          </button>
        ))}
      </div>

      {/* Traits Grid */}
      <div className="max-h-[200px] overflow-y-auto space-y-3 pr-1">
        {Object.entries(categoriesToShow).map(([category, traits]) => (
          <div key={category}>
            <h4 className="text-xs font-medium mb-1.5 text-muted-foreground">{category}</h4>
            <div className="flex flex-wrap gap-1.5">
              {traits.map((trait) => {
                const isSelected = selectedTraits.includes(trait);
                const isDisabled = !isSelected && selectedTraits.length >= maxTraits;
                
                return (
                  <button
                    key={trait}
                    onClick={() => !isDisabled && toggleTrait(trait)}
                    disabled={isDisabled}
                    className={cn(
                      "px-2.5 py-1 text-xs rounded-full transition-all flex items-center gap-1 border",
                      isSelected 
                        ? "border-transparent" 
                        : "bg-muted text-muted-foreground border-border",
                      isDisabled && "opacity-40 cursor-not-allowed",
                      !isDisabled && !isSelected && "hover:text-foreground"
                    )}
                    style={isSelected ? { backgroundColor: agentColor, color: textColor } : {}}
                  >
                    {isSelected && <Check className="w-3 h-3" />}
                    {trait}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Help Text */}
      <p className="text-xs text-muted-foreground">
        Select up to {maxTraits} traits or add your own. These traits are auto-injected into the system prompt to shape your agent's personality.
      </p>
    </div>
  );
};

export default PersonalityTraitsSelector;
