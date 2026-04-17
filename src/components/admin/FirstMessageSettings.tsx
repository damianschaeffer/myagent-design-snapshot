import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { MessageSquare, Mic, Clock, Hand } from "lucide-react";

export interface FirstMessageConfig {
  first_message_mode: 'assistant_speaks_first' | 'user_speaks_first';
  first_message: string | null;
  greeting_delay_ms: number;
  barge_in_enabled: boolean;
  barge_in_grace_ms: number;
}

interface FirstMessageSettingsProps {
  config: FirstMessageConfig;
  onChange: (config: FirstMessageConfig) => void;
  agentName?: string;
}

const FirstMessageSettings = ({ config, onChange, agentName = 'Assistant' }: FirstMessageSettingsProps) => {
  const updateConfig = (updates: Partial<FirstMessageConfig>) => {
    onChange({ ...config, ...updates });
  };

  return (
    <Card className="glass-card p-6">
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            First Message Settings
          </h3>
          <p className="text-sm text-muted-foreground">
            Configure how your agent starts conversations (applies to both web and phone calls)
          </p>
        </div>

        {/* First Message Mode */}
        <div className="space-y-3">
          <Label className="text-base font-medium flex items-center gap-2">
            <Mic className="h-4 w-4" />
            First Message Mode
          </Label>
          <Select
            value={config.first_message_mode}
            onValueChange={(v) => updateConfig({ first_message_mode: v as FirstMessageConfig['first_message_mode'] })}
          >
            <SelectTrigger className="glass-input max-w-md">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="assistant_speaks_first">
                <div className="flex items-center gap-2">
                  <span className="font-medium">Assistant speaks first</span>
                </div>
              </SelectItem>
              <SelectItem value="user_speaks_first">
                <div className="flex items-center gap-2">
                  <span className="font-medium">User speaks first</span>
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            {config.first_message_mode === 'assistant_speaks_first' 
              ? 'The agent will immediately greet the user when they connect'
              : 'The agent will wait silently for the user to speak first'}
          </p>
        </div>

        {/* First Message Text */}
        {config.first_message_mode === 'assistant_speaks_first' && (
          <div className="space-y-3">
            <Label className="text-base font-medium">First Message</Label>
            <Textarea
              value={config.first_message || ''}
              onChange={(e) => updateConfig({ first_message: e.target.value || null })}
              placeholder={`Hi, I'm ${agentName}! How can I help you today?`}
              className="glass-input min-h-[80px]"
            />
            <p className="text-xs text-muted-foreground">
              The exact greeting your agent will say. Leave empty for AI-generated greeting based on system prompt.
            </p>
          </div>
        )}

        {/* Greeting Delay */}
        {config.first_message_mode === 'assistant_speaks_first' && (
          <div className="space-y-3 border-t border-border pt-4">
            <Label className="text-base font-medium flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Greeting Delay
            </Label>
            <div className="flex items-center gap-3">
              <Input
                type="number"
                min={0}
                max={5000}
                step={100}
                value={config.greeting_delay_ms}
                onChange={(e) => updateConfig({ greeting_delay_ms: parseInt(e.target.value) || 0 })}
                className="glass-input w-24"
              />
              <span className="text-sm text-muted-foreground">milliseconds</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Wait before starting the greeting (0 = immediate). Useful if you need audio setup time.
            </p>
          </div>
        )}

        {/* Barge-in Settings */}
        <div className="space-y-4 border-t border-border pt-4">
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-base font-medium flex items-center gap-2">
                <Hand className="h-4 w-4" />
                Allow Interruptions (Barge-in)
              </Label>
              <p className="text-sm text-muted-foreground mt-1">
                Let users interrupt the agent while it's speaking
              </p>
            </div>
            <Switch
              checked={config.barge_in_enabled}
              onCheckedChange={(checked) => updateConfig({ barge_in_enabled: checked })}
            />
          </div>

          {config.barge_in_enabled && (
            <div className="space-y-2 pl-6 border-l-2 border-primary/20">
              <Label className="text-sm">Grace Period</Label>
              <div className="flex items-center gap-3">
                <Input
                  type="number"
                  min={0}
                  max={5000}
                  step={100}
                  value={config.barge_in_grace_ms}
                  onChange={(e) => updateConfig({ barge_in_grace_ms: parseInt(e.target.value) || 0 })}
                  className="glass-input w-24"
                />
                <span className="text-sm text-muted-foreground">ms</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Ignore interruptions during this window after agent starts speaking. Helps prevent echo pickup.
              </p>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
};

export default FirstMessageSettings;
