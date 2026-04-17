import { useState } from 'react';
import { Palette, User, Sparkles, Mic, Check, ArrowRight, Rocket, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { UnifiedCard } from '@/components/ui/UnifiedCard';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import ColorSpectrumSlider from '@/components/admin/ColorSpectrumSlider';
import { AvatarLibrary } from '@/components/admin/AvatarLibrary';
import PersonalityTraitsSelector from '@/components/admin/PersonalityTraitsSelector';
import VoiceLibrary from '@/components/admin/VoiceLibrary';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';


interface AgentConfig {
  primaryColor: string;
  secondaryColor: string;
  glowColor: string;
  avatarUrl: string;
  voiceName: string;
  personalityTraits: string[];
  agentName: string;
  agentRole?: string;
}

interface ClientPanelConfiguratorProps {
  config: AgentConfig;
  onConfigChange: (config: AgentConfig) => void;
  onComplete?: () => void;
}

const CONFIG_TABS = [
  { id: 'basics', label: 'Basics', icon: FileText, description: 'Name & role' },
  { id: 'avatar', label: 'Avatar', icon: User, description: 'Agent face' },
  { id: 'personality', label: 'Personality', icon: Sparkles, description: 'Character traits' },
  { id: 'voice', label: 'Voice', icon: Mic, description: 'How they sound' },
  { id: 'colors', label: 'Colors', icon: Palette, description: 'Brand identity' },
];

export function ClientPanelConfigurator({ config, onConfigChange, onComplete }: ClientPanelConfiguratorProps) {
  const [activeTab, setActiveTab] = useState('basics');

  // Track which tabs have been "completed" (visited and changed)
  const [completedTabs, setCompletedTabs] = useState<Set<string>>(new Set());

  const markComplete = (tab: string) => {
    setCompletedTabs(prev => new Set([...prev, tab]));
  };

  const handleColorChange = (color: string, variants: { primary: string; secondary: string; glow: string }) => {
    onConfigChange({ ...config, primaryColor: color, secondaryColor: variants.secondary, glowColor: variants.glow });
    markComplete('colors');
  };

  const handleAvatarSelect = (url: string) => {
    onConfigChange({ ...config, avatarUrl: url });
    markComplete('avatar');
  };

  const handleTraitsChange = (traits: string[]) => {
    onConfigChange({ ...config, personalityTraits: traits });
    markComplete('personality');
  };

  const handleVoiceSelect = (voiceId: string) => {
    onConfigChange({ ...config, voiceName: voiceId });
    markComplete('voice');
  };

  const progress = (completedTabs.size / CONFIG_TABS.length) * 100;

  return (
    <div className="space-y-6">
      {/* Welcome header with progress */}
      <div className="text-center space-y-3">
        <div className="flex items-center justify-center gap-3">
          <Avatar className="h-14 w-14 ring-2 ring-offset-2 ring-offset-background" style={{ boxShadow: `0 0 0 2px ${config.primaryColor}` }}>
            {config.avatarUrl && <AvatarImage src={config.avatarUrl} alt={config.agentName} />}
            <AvatarFallback className="text-lg font-bold">{config.agentName?.[0] || 'A'}</AvatarFallback>
          </Avatar>
        </div>
        <div>
          <h1 className="text-xl font-bold text-foreground">Let's set up {config.agentName}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Customize your agent's appearance, personality, and capabilities
          </p>
        </div>

        {/* Progress bar */}
        <div className="max-w-xs mx-auto">
          <div className="flex items-center justify-between text-[10px] text-muted-foreground mb-1">
            <span>{completedTabs.size} of {CONFIG_TABS.length} complete</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div className="h-1.5 bg-muted rounded-full overflow-hidden">
            <motion.div
              className="h-full rounded-full"
              style={{ backgroundColor: config.primaryColor }}
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
            />
          </div>
        </div>
      </div>

      {/* Tab Navigation with Launch Button */}
      <div className="flex gap-1.5 items-center">
        <div className="flex gap-1.5 p-1.5 rounded-xl bg-muted/40 border border-border/50 overflow-x-auto flex-1">
          {CONFIG_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            const isCompleted = completedTabs.has(tab.id);

            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex items-center gap-2 px-3 py-2.5 rounded-lg text-xs font-medium transition-all flex-1 min-w-0 justify-center relative",
                  isActive
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                )}
              >
                <div className="relative">
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  {isCompleted && !isActive && (
                    <div className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-primary flex items-center justify-center">
                      <Check className="w-1.5 h-1.5 text-primary-foreground" />
                    </div>
                  )}
                </div>
                <span className="hidden sm:inline truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Launch Button */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ 
            opacity: completedTabs.size >= 3 ? 1 : 0.4,
            scale: completedTabs.size >= CONFIG_TABS.length ? [1, 1.05, 1] : 1,
          }}
          transition={{ duration: 0.3 }}
        >
          <Button
            onClick={onComplete}
            disabled={completedTabs.size < 1}
            className={cn(
              "h-[52px] px-5 rounded-xl font-semibold text-sm gap-2 transition-all shadow-lg",
              completedTabs.size >= CONFIG_TABS.length
                ? "bg-primary hover:bg-primary/90 shadow-primary/30 animate-pulse"
                : ""
            )}
            style={completedTabs.size >= CONFIG_TABS.length ? { backgroundColor: config.primaryColor } : undefined}
          >
            <Rocket className="w-4 h-4" />
            <span className="hidden sm:inline">Launch</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        </motion.div>
      </div>

      {/* Tab Content */}
      <UnifiedCard animated hoverable={false}>
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
          >
            {activeTab === 'basics' && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold text-foreground mb-1">Agent Basics</h3>
                  <p className="text-xs text-muted-foreground">Give your agent a name and define their role.</p>
                </div>
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="agent-name" className="text-sm">Agent Name</Label>
                    <Input
                      id="agent-name"
                      value={config.agentName}
                      onChange={(e) => {
                        onConfigChange({ ...config, agentName: e.target.value });
                        if (e.target.value.trim()) markComplete('basics');
                      }}
                      placeholder="e.g. Sophia, Alex, Luna..."
                      className="text-base"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="agent-role" className="text-sm">Role / Position</Label>
                    <Input
                      id="agent-role"
                      value={config.agentRole || ''}
                      onChange={(e) => {
                        onConfigChange({ ...config, agentRole: e.target.value });
                      }}
                      placeholder="e.g. AI Business Assistant, Front Desk Agent..."
                      className="text-base"
                    />
                    <p className="text-[10px] text-muted-foreground">This appears under your agent's name throughout the dashboard.</p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'colors' && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold text-foreground mb-1">Brand Colors</h3>
                  <p className="text-xs text-muted-foreground">Choose a color that represents your business. We'll generate matching variants automatically.</p>
                </div>
                <ColorSpectrumSlider
                  value={config.primaryColor}
                  onChange={handleColorChange}
                />
                {/* Live preview of the color in context */}
                <div className="mt-4 p-4 rounded-xl border border-border/50 bg-muted/20">
                  <p className="text-xs text-muted-foreground mb-3">Preview</p>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold"
                      style={{ backgroundColor: config.primaryColor }}>
                      {config.agentName[0]}
                    </div>
                    <div>
                      <div className="text-sm font-semibold" style={{ color: config.primaryColor }}>{config.agentName}</div>
                      <div className="text-xs text-muted-foreground">Your AI Assistant</div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'avatar' && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold text-foreground mb-1">Agent Avatar</h3>
                  <p className="text-xs text-muted-foreground">Choose a face for your AI agent. This appears in the chat widget and dashboard.</p>
                </div>
                <AvatarLibrary
                  selectedAvatar={config.avatarUrl}
                  onSelectAvatar={handleAvatarSelect}
                />
              </div>
            )}

            {activeTab === 'personality' && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold text-foreground mb-1">Personality</h3>
                  <p className="text-xs text-muted-foreground">Define how your agent communicates. These traits shape every conversation.</p>
                </div>
                <PersonalityTraitsSelector
                  selectedTraits={config.personalityTraits}
                  onTraitsChange={handleTraitsChange}
                  agentColor={config.primaryColor}
                />
              </div>
            )}

            {activeTab === 'voice' && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold text-foreground mb-1">Voice</h3>
                  <p className="text-xs text-muted-foreground">Select how your agent sounds on phone calls and voice interactions.</p>
                </div>
                <VoiceLibrary
                  selectedVoiceId={config.voiceName}
                  onSelectVoice={handleVoiceSelect}
                />
              </div>
            )}

          </motion.div>
        </AnimatePresence>
      </UnifiedCard>
    </div>
  );
}
