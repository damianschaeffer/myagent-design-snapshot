import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, X, Loader2, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface GHLTagRulesProps {
  agentId: string;
  integration: any;
}

const AUTO_TAG_OPTIONS = [
  { id: 'outcome', label: 'Call Outcome Tags', description: 'e.g., "Outcome: Booked"' },
  { id: 'sentiment', label: 'Sentiment Tags', description: 'e.g., "Sentiment: Positive"' },
  { id: 'topics', label: 'Topic Tags', description: 'e.g., "Topic: Pricing"' },
  { id: 'objections', label: 'Objection Tags', description: 'e.g., "Objection: Price"' },
];

export default function GHLTagRules({ agentId, integration }: GHLTagRulesProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [defaultTags, setDefaultTags] = useState<string[]>(
    integration?.default_tags || []
  );
  const [newTag, setNewTag] = useState("");
  const [autoTagRules, setAutoTagRules] = useState<Record<string, boolean>>(
    (integration?.auto_tag_rules || []).reduce((acc: Record<string, boolean>, rule: any) => {
      acc[rule.type] = rule.enabled;
      return acc;
    }, {})
  );

  const saveTagsMutation = useMutation({
    mutationFn: async () => {
      if (!integration?.id) throw new Error("Integration not configured");
      
      const autoTagRulesArray = Object.entries(autoTagRules).map(([type, enabled]) => ({
        type,
        enabled,
      }));
      
      const { error } = await supabase
        .from("ghl_integrations")
        .update({ 
          default_tags: defaultTags,
          auto_tag_rules: autoTagRulesArray,
        })
        .eq("id", integration.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ghl-integration", agentId] });
      toast({
        title: "Tags Saved",
        description: "Tag settings have been updated",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error Saving",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const addDefaultTag = () => {
    if (!newTag.trim()) return;
    if (defaultTags.includes(newTag.trim())) {
      toast({
        title: "Tag Exists",
        description: "This tag already exists",
        variant: "destructive",
      });
      return;
    }
    setDefaultTags([...defaultTags, newTag.trim()]);
    setNewTag("");
  };

  const removeDefaultTag = (tag: string) => {
    setDefaultTags(defaultTags.filter(t => t !== tag));
  };

  const toggleAutoTag = (type: string) => {
    setAutoTagRules(prev => ({
      ...prev,
      [type]: !prev[type],
    }));
  };

  if (!integration?.api_key) {
    return (
      <Card className="p-6">
        <div className="text-center py-8 text-muted-foreground">
          Please configure your GHL connection first
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-6 space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Tag Automation</h2>
        <p className="text-sm text-muted-foreground">
          Automatically apply tags to contacts based on call insights
        </p>
      </div>

      {/* Auto-Generated Tags */}
      <div className="space-y-4">
        <Label className="text-base font-medium">Auto-Generated Tags</Label>
        <p className="text-sm text-muted-foreground">
          Enable automatic tag generation from AI call analysis
        </p>
        
        <div className="space-y-3">
          {AUTO_TAG_OPTIONS.map((option) => (
            <div 
              key={option.id}
              className="flex items-center justify-between p-3 rounded-lg bg-muted/30"
            >
              <div>
                <Label htmlFor={option.id}>{option.label}</Label>
                <p className="text-xs text-muted-foreground">{option.description}</p>
              </div>
              <Switch
                id={option.id}
                checked={autoTagRules[option.id] || false}
                onCheckedChange={() => toggleAutoTag(option.id)}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Default Tags */}
      <div className="space-y-4 pt-4 border-t">
        <Label className="text-base font-medium">Default Tags</Label>
        <p className="text-sm text-muted-foreground">
          These tags will be applied to all contacts synced from this agent
        </p>
        
        <div className="flex gap-2">
          <Input
            value={newTag}
            onChange={(e) => setNewTag(e.target.value)}
            placeholder="Enter a tag name"
            onKeyDown={(e) => e.key === 'Enter' && addDefaultTag()}
          />
          <Button onClick={addDefaultTag} variant="outline">
            <Plus className="h-4 w-4" />
          </Button>
        </div>

        {defaultTags.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {defaultTags.map((tag) => (
              <Badge key={tag} variant="secondary" className="px-3 py-1">
                <Tag className="h-3 w-3 mr-1" />
                {tag}
                <button
                  onClick={() => removeDefaultTag(tag)}
                  className="ml-2 hover:text-destructive"
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
        ) : (
          <div className="text-sm text-muted-foreground p-4 border border-dashed rounded-lg text-center">
            No default tags configured
          </div>
        )}
      </div>

      <div className="flex justify-end gap-3 pt-4 border-t">
        <Button
          onClick={() => saveTagsMutation.mutate()}
          disabled={saveTagsMutation.isPending}
        >
          {saveTagsMutation.isPending ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Saving...
            </>
          ) : (
            "Save Tag Settings"
          )}
        </Button>
      </div>
    </Card>
  );
}
