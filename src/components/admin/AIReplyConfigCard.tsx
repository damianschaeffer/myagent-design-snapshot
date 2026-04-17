import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Bot, Loader2, Save } from "lucide-react";

interface ReplyConfig {
  id: string;
  enabled: boolean;
  provider: string;
  model: string;
  system_prompt: string;
  max_history_messages: number;
}

const PROVIDER_MODELS: Record<string, { label: string; models: { value: string; label: string }[] }> = {
  gemini: {
    label: "Google Gemini",
    models: [
      { value: "gemini-2.5-flash", label: "Gemini 2.5 Flash (Balanced)" },
      { value: "gemini-3-flash-preview", label: "Gemini 3 Flash (Fast)" },
      { value: "gemini-2.5-pro", label: "Gemini 2.5 Pro (Best)" },
    ],
  },
  openai: {
    label: "OpenAI",
    models: [
      { value: "gpt-4o", label: "GPT-4o" },
      { value: "gpt-4o-mini", label: "GPT-4o Mini" },
      { value: "gpt-4-turbo", label: "GPT-4 Turbo" },
    ],
  },
  anthropic: {
    label: "Anthropic (Claude)",
    models: [
      { value: "claude-sonnet-4-20250514", label: "Claude Sonnet 4" },
      { value: "claude-3-5-sonnet-20241022", label: "Claude 3.5 Sonnet" },
      { value: "claude-3-haiku-20240307", label: "Claude 3 Haiku (Fast)" },
    ],
  },
};

export default function AIReplyConfigCard() {
  const [config, setConfig] = useState<ReplyConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadConfig();
  }, []);

  async function loadConfig() {
    const { data, error } = await supabase
      .from("bb_reply_config")
      .select("*")
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error("Failed to load reply config:", error);
      toast.error("Failed to load AI reply config");
    }
    setConfig(data);
    setLoading(false);
  }

  async function handleSave() {
    if (!config) return;
    setSaving(true);

    const { error } = await supabase
      .from("bb_reply_config")
      .update({
        enabled: config.enabled,
        provider: config.provider,
        model: config.model,
        system_prompt: config.system_prompt,
        max_history_messages: config.max_history_messages,
      })
      .eq("id", config.id);

    if (error) {
      toast.error("Failed to save config");
      console.error(error);
    } else {
      toast.success("AI reply config saved");
    }
    setSaving(false);
  }

  if (loading) {
    return (
      <Card className="overflow-hidden border-border/50 shadow-[var(--shadow-card)]">
        <div className="h-1 bg-gradient-to-r from-blue-500 to-cyan-500" />
        <div className="p-6 flex items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading AI config…
        </div>
      </Card>
    );
  }

  if (!config) {
    return (
      <Card className="overflow-hidden border-border/50 shadow-[var(--shadow-card)]">
        <div className="h-1 bg-gradient-to-r from-blue-500 to-cyan-500" />
        <div className="p-6 text-center">
          <Bot className="h-10 w-10 mx-auto mb-3 text-muted-foreground/40" />
          <h3 className="font-semibold mb-1">No AI Reply Config</h3>
          <p className="text-sm text-muted-foreground">
            Insert a row into <code>bb_reply_config</code> to get started.
          </p>
        </div>
      </Card>
    );
  }

  const providerModels = PROVIDER_MODELS[config.provider]?.models || [];

  return (
    <Card className="overflow-hidden border-border/50 shadow-[var(--shadow-card)]">
      <div className="h-1 bg-gradient-to-r from-blue-500 to-cyan-500" />
      <div className="p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold flex items-center gap-2">
              <Bot className="h-4 w-4" /> AI Text Reply (BlueBubbles)
            </h3>
            <p className="text-sm text-muted-foreground mt-0.5">
              Configure the LLM that powers Ava's iMessage responses
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="ai-enabled" className="text-sm">Enabled</Label>
            <Switch
              id="ai-enabled"
              checked={config.enabled}
              onCheckedChange={(v) => setConfig({ ...config, enabled: v })}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Provider</Label>
            <Select
              value={config.provider}
              onValueChange={(v) => {
                const firstModel = PROVIDER_MODELS[v]?.models[0]?.value || "";
                setConfig({ ...config, provider: v, model: firstModel });
              }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(PROVIDER_MODELS).map(([key, p]) => (
                  <SelectItem key={key} value={key}>{p.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Model</Label>
            <Select
              value={config.model}
              onValueChange={(v) => setConfig({ ...config, model: v })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {providerModels.map((m) => (
                  <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Or type a custom model name below
            </p>
            <Input
              value={config.model}
              onChange={(e) => setConfig({ ...config, model: e.target.value })}
              placeholder="custom-model-id"
              className="text-xs"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label>System Prompt</Label>
          <Textarea
            value={config.system_prompt}
            onChange={(e) => setConfig({ ...config, system_prompt: e.target.value })}
            rows={5}
            className="text-sm"
          />
        </div>

        <div className="space-y-2 max-w-[200px]">
          <Label>Max History Messages</Label>
          <Input
            type="number"
            min={1}
            max={100}
            value={config.max_history_messages}
            onChange={(e) => setConfig({ ...config, max_history_messages: parseInt(e.target.value) || 20 })}
          />
        </div>

        <Button onClick={handleSave} disabled={saving} className="w-full sm:w-auto">
          {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
          Save Config
        </Button>
      </div>
    </Card>
  );
}
