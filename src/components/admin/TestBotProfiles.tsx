// src/components/admin/TestBotProfiles.tsx
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Bot, Target, Activity, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";

interface BotProfile {
  id: string;
  name: string;
  base_persona: string;
  behavior_modifiers: Record<string, number>;
  difficulty_range: number[];
  weakness_targets: string[];
  model: string;
  effectiveness_score: number;
  test_run_count: number;
  parent_id: string | null;
  version: number;
  is_active: boolean;
}

export function TestBotProfiles() {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { data: profiles, isLoading } = useQuery({
    queryKey: ["test-bot-profiles"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("test_bot_profiles")
        .select("*")
        .eq("is_active", true)
        .order("effectiveness_score", { ascending: false });
      if (error) throw error;
      return data as BotProfile[];
    },
  });

  if (isLoading) return <div className="text-sm text-muted-foreground">Loading bot profiles...</div>;

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold flex items-center gap-2">
        <Bot className="h-5 w-5" />
        Test Bot Profiles
        <Badge variant="secondary">{profiles?.length || 0} active</Badge>
      </h3>

      <div className="grid gap-3">
        {profiles?.map(bot => (
          <Card key={bot.id} className="p-4 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="font-medium">{bot.name}</span>
                <Badge variant="outline" className="text-xs">{bot.model}</Badge>
                {bot.version > 1 && (
                  <Badge variant="outline" className="text-xs">v{bot.version}</Badge>
                )}
              </div>
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Activity className="h-3 w-3" />
                  {bot.effectiveness_score.toFixed(1)} eff
                </span>
                <span>{bot.test_run_count} runs</span>
                <span>Difficulty: {bot.difficulty_range[0]}-{bot.difficulty_range[1]}</span>
              </div>
            </div>

            {/* Weakness targets */}
            {bot.weakness_targets.length > 0 && (
              <div className="flex items-center gap-1.5">
                <Target className="h-3 w-3 text-muted-foreground" />
                {bot.weakness_targets.map(t => (
                  <Badge key={t} variant="outline" className="text-xs bg-red-500/5 text-red-400 border-red-500/20">
                    {t}
                  </Badge>
                ))}
              </div>
            )}

            {/* Expand/collapse persona */}
            <button
              onClick={() => setExpandedId(expandedId === bot.id ? null : bot.id)}
              className="text-xs text-muted-foreground flex items-center gap-1 hover:text-foreground"
            >
              {expandedId === bot.id ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
              Persona & behavior
            </button>

            {expandedId === bot.id && (
              <div className="space-y-2 text-sm">
                <p className="text-muted-foreground bg-muted/50 rounded p-3 text-xs leading-relaxed">
                  {bot.base_persona}
                </p>
                {Object.keys(bot.behavior_modifiers).length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(bot.behavior_modifiers).map(([key, val]) => (
                      <Badge key={key} variant="outline" className="text-xs">
                        {key}: {typeof val === 'number' ? val.toFixed(2) : val}
                      </Badge>
                    ))}
                  </div>
                )}
                {bot.parent_id && (
                  <p className="text-xs text-muted-foreground">Evolved from parent profile</p>
                )}
              </div>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
