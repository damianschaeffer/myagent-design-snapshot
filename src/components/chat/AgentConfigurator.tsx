import { useState, useRef, useCallback, useEffect } from 'react';
import { Minimize2, Lock, Sparkles, User, Palette, Mic, Phone, Settings2, FileText, Database, Code, BarChart3, Shield, Save, Info } from 'lucide-react';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { AvatarLibrary } from '@/components/admin/AvatarLibrary';
import { AvatarGenerator } from '@/components/admin/AvatarGenerator';
import VoiceLibrary from '@/components/admin/VoiceLibrary';
import ColorSpectrumSlider from '@/components/admin/ColorSpectrumSlider';
import PersonalityTraitsSelector from '@/components/admin/PersonalityTraitsSelector';
import { generateColorVariants, cn } from '@/lib/utils';

interface AgentConfiguratorProps {
  agent: {
    id?: string;
    name: string;
    role: string;
    avatar_url?: string;
    description?: string;
    primary_color?: string;
    secondary_color?: string;
    glow_color?: string;
    voice_name?: string;
    personality_traits?: string[];
  };
  isOpen: boolean;
  onClose: () => void;
  onSave?: (config: any, accountInfo: {
    name: string;
    email: string;
  }) => void;
  onConfigChange?: (config: {
    primary_color?: string;
    secondary_color?: string;
    glow_color?: string;
    name?: string;
    avatar_url?: string;
    personality_traits?: string[];
  }) => void;
  initialTab?: string | null;
}

// Tabs that require account creation
const LOCKED_TABS = ['prompt', 'context', 'knowledge', 'tools', 'outputs', 'analysis', 'advanced'];

const AgentConfigurator = ({
  agent,
  isOpen,
  onClose,
  onSave,
  onConfigChange,
  initialTab
}: AgentConfiguratorProps) => {
  const { resolvedTheme } = useTheme();
  const [activeTab, setActiveTab] = useState(initialTab || 'colors');
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [accountName, setAccountName] = useState('');
  const [accountEmail, setAccountEmail] = useState('');

  // Sync activeTab when initialTab changes (from URL params)
  useEffect(() => {
    if (initialTab && !LOCKED_TABS.includes(initialTab)) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  // Draggable panel state
  const [panelTopPercent, setPanelTopPercent] = useState(40);
  const isDraggingRef = useRef(false);
  const startYRef = useRef(0);
  const startTopRef = useRef(52);

  // Drag handlers
  const handleDragStart = useCallback((clientY: number) => {
    isDraggingRef.current = true;
    startYRef.current = clientY;
    startTopRef.current = panelTopPercent;
    document.body.style.cursor = 'grabbing';
    document.body.style.userSelect = 'none';
  }, [panelTopPercent]);

  const handleDragMove = useCallback((clientY: number) => {
    if (!isDraggingRef.current) return;
    const deltaY = clientY - startYRef.current;
    const deltaPercent = deltaY / window.innerHeight * 100;
    const newTop = Math.min(85, Math.max(20, startTopRef.current + deltaPercent));
    setPanelTopPercent(newTop);
  }, []);

  const handleDragEnd = useCallback(() => {
    isDraggingRef.current = false;
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
  }, []);

  // Mouse events
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    handleDragStart(e.clientY);
    const onMouseMove = (e: MouseEvent) => handleDragMove(e.clientY);
    const onMouseUp = () => {
      handleDragEnd();
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  // Touch events
  const handleTouchStart = (e: React.TouchEvent) => {
    handleDragStart(e.touches[0].clientY);
  };
  const handleTouchMove = (e: React.TouchEvent) => {
    handleDragMove(e.touches[0].clientY);
  };
  const handleTouchEnd = () => {
    handleDragEnd();
  };

  // Avatar upload state
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  // Editable agent config
  const [config, setConfig] = useState({
    name: agent.name || '',
    role: agent.role || '',
    avatar_url: agent.avatar_url || '',
    description: agent.description || '',
    primary_color: agent.primary_color || '#8B5CF6',
    secondary_color: agent.secondary_color || '#3B82F6',
    glow_color: agent.glow_color || '#C084FC',
    voice_name: agent.voice_name || 'Puck',
    personality_traits: agent.personality_traits || [],
  });

  // Always use primary color for UI elements (buttons, icons) for consistency
  const agentColor = config.primary_color || '#22c55e';
  // Theme-based text color: white in light mode, black in dark mode
  const textOnColor = resolvedTheme === 'dark' ? '#000000' : '#ffffff';

  const handleColorChange = (color: string, variants: {
    primary: string;
    secondary: string;
    glow: string;
  }) => {
    const newConfig = {
      ...config,
      primary_color: variants.primary,
      secondary_color: variants.secondary,
      glow_color: variants.glow
    };
    setConfig(newConfig);
    // Notify parent for real-time preview
    onConfigChange?.({
      primary_color: variants.primary,
      secondary_color: variants.secondary,
      glow_color: variants.glow
    });
  };

  const handleTabClick = (tabId: string) => {
    if (LOCKED_TABS.includes(tabId)) {
      toast.info('Create an account to unlock advanced customization features');
      return;
    }
    setActiveTab(tabId);
  };

  const handleSaveClick = () => {
    setShowAccountModal(true);
  };

  const handleAccountSubmit = () => {
    if (!accountName.trim() || !accountEmail.trim()) {
      toast.error('Please enter your name and email');
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(accountEmail)) {
      toast.error('Please enter a valid email address');
      return;
    }
    onSave?.(config, {
      name: accountName,
      email: accountEmail
    });
    setShowAccountModal(false);
    toast.success('Your custom agent configuration has been saved!');
    onClose();
  };

  // Handle avatar file upload - converts to data URL for preview
  const handleAvatarUpload = async (file: File, gender: 'male' | 'female') => {
    setIsUploadingAvatar(true);
    try {
      // Convert file to data URL for immediate preview
      const reader = new FileReader();
      reader.onloadend = () => {
        const dataUrl = reader.result as string;
        setConfig({
          ...config,
          avatar_url: dataUrl
        });
        toast.success('Avatar uploaded successfully!');
        setIsUploadingAvatar(false);
      };
      reader.onerror = () => {
        toast.error('Failed to read avatar file');
        setIsUploadingAvatar(false);
      };
      reader.readAsDataURL(file);
    } catch (error) {
      toast.error('Failed to upload avatar');
      setIsUploadingAvatar(false);
    }
  };

  const tabs = [{
    id: 'colors',
    label: 'Colors',
    icon: Palette,
    locked: false
  }, {
    id: 'avatar',
    label: 'Avatar',
    icon: User,
    locked: false
  }, {
    id: 'info',
    label: 'Info',
    icon: User,
    locked: false
  }, {
    id: 'personality',
    label: 'Personality',
    icon: Sparkles,
    locked: false
  }, {
    id: 'voice',
    label: 'Voice',
    icon: Mic,
    locked: false
  }, {
    id: 'phone',
    label: 'Phone',
    icon: Phone,
    locked: false
  }, {
    id: 'prompt',
    label: 'Prompt',
    icon: FileText,
    locked: true
  }, {
    id: 'context',
    label: 'Context',
    icon: Database,
    locked: true
  }, {
    id: 'knowledge',
    label: 'Knowledge',
    icon: FileText,
    locked: true
  }, {
    id: 'tools',
    label: 'Tools',
    icon: Code,
    locked: true
  }, {
    id: 'outputs',
    label: 'Outputs',
    icon: Settings2,
    locked: true
  }, {
    id: 'analysis',
    label: 'Analysis',
    icon: BarChart3,
    locked: true
  }, {
    id: 'advanced',
    label: 'Advanced',
    icon: Shield,
    locked: true
  }];

  if (!isOpen) return null;

  return (
    <>
      {/* Configurator panel that floats up from bottom */}
      <div
        className={cn(
          "fixed inset-x-0 bottom-0 z-50 flex flex-col bg-card border-t-2 border-l border-r border-border",
          panelTopPercent === 52 && 'configurator-magical-entrance'
        )}
        style={{
          top: `${panelTopPercent}%`,
          borderTopLeftRadius: '20px',
          borderTopRightRadius: '20px',
          transformOrigin: 'bottom center',
          boxShadow: `0 -10px 30px ${agentColor}20, 0 -4px 15px ${agentColor}15`
        }}
      >
        {/* Drag handle visual + Header */}
        <div
          className="flex-col pt-3 pb-3 cursor-grab active:cursor-grabbing select-none relative flex items-center justify-center py-[6px] border-b border-border"
          style={{ background: `linear-gradient(180deg, ${agentColor}15 0%, transparent 100%)` }}
          onMouseDown={handleMouseDown}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          {/* Header row with drag handle and save button on same line */}
          <div className="w-full flex items-center justify-between px-5">
            {/* Left spacer for balance */}
            <div className="w-20" />
            
            {/* Center - Drag handle indicator */}
            <div
              className="w-16 h-1.5 rounded-full transition-all hover:w-20 bg-muted-foreground/30"
            />
            
            {/* Right - Save and close buttons */}
            <div className="flex items-center gap-3">
              <Button
                size="sm"
                onClick={handleSaveClick}
                style={{
                  background: 'linear-gradient(90deg, #F97316, #EAB308, #22C55E, #3B82F6, #8B5CF6, #EC4899)',
                  boxShadow: '0 4px 12px rgba(139, 92, 246, 0.4)',
                  border: 'none'
                }}
                className="gap-1.5 text-xs h-9 px-5 font-semibold transition-all hover:scale-105 text-white"
              >
                <Save className="w-3.5 h-3.5" />
                Save
              </Button>
              <button
                onClick={onClose}
                className="p-2 rounded-xl transition-all hover:scale-105 bg-muted border border-border"
              >
                <Minimize2 className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>
          </div>
        </div>

        {/* Tabs and Content */}
        <Tabs value={activeTab} className="flex flex-col flex-1 min-h-0">
          {/* Tab Navigation */}
          <div className="px-4 py-2 overflow-x-auto flex-shrink-0 bg-muted/50 border-b border-border">
            <TabsList className="h-auto bg-transparent gap-1.5 flex-nowrap inline-flex w-max p-1">
              {tabs.map(tab => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => handleTabClick(tab.id)}
                    className={cn(
                      "px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all whitespace-nowrap border",
                      tab.locked ? 'cursor-pointer opacity-50' : 'hover:scale-105',
                      isActive
                        ? "text-white border-transparent"
                        : "bg-muted text-muted-foreground border-border hover:text-foreground"
                    )}
                    style={isActive ? {
                      background: 'linear-gradient(90deg, #F97316, #EAB308, #22C55E, #3B82F6, #8B5CF6, #EC4899)',
                      boxShadow: '0 4px 12px rgba(139, 92, 246, 0.4)',
                      transform: 'translateY(-1px)'
                    } : {}}
                  >
                    <tab.icon className="w-3.5 h-3.5" />
                    {tab.label}
                    {tab.locked && <Lock className="w-2.5 h-2.5 ml-0.5" />}
                  </button>
                );
              })}
            </TabsList>
          </div>

          {/* Tab Content - Scrollable */}
          <div className="flex-1 overflow-y-auto p-5 bg-background">
            {/* Info Tab */}
            <TabsContent value="info" className="mt-0">
              <div className="p-4 rounded-xl space-y-4 bg-card border border-border">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="name" className="text-xs font-semibold text-muted-foreground">Name</Label>
                    <Input
                      id="name"
                      value={config.name}
                      onChange={e => setConfig({ ...config, name: e.target.value })}
                      placeholder="e.g., Ava"
                      className="mt-1.5 h-9 text-sm"
                    />
                  </div>
                  <div>
                    <Label htmlFor="role" className="text-xs font-semibold text-muted-foreground">Role</Label>
                    <Input
                      id="role"
                      value={config.role}
                      onChange={e => setConfig({ ...config, role: e.target.value })}
                      placeholder="e.g., Executive Assistant"
                      className="mt-1.5 h-9 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="description" className="text-xs font-semibold text-muted-foreground">Description</Label>
                  <textarea
                    id="description"
                    value={config.description}
                    onChange={e => setConfig({ ...config, description: e.target.value })}
                    placeholder="What your agent says to greet visitors..."
                    className="mt-1.5 w-full h-20 rounded-lg px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/20 bg-background border border-border text-foreground"
                  />
                </div>
              </div>
            </TabsContent>

            {/* Avatar Tab */}
            <TabsContent value="avatar" className="mt-0 space-y-3">
              {/* AI Avatar Generator Section */}
              <div className="p-4 rounded-xl bg-card border border-primary/20">
                <AvatarGenerator
                  onAvatarGenerated={url => {
                    setConfig({ ...config, avatar_url: url });
                    onConfigChange?.({ avatar_url: url });
                  }}
                />
              </div>
              
              {/* Divider */}
              <div className="flex items-center gap-3 px-2">
                <div className="flex-1 h-px bg-border" />
                <span className="text-xs font-medium text-muted-foreground">or choose from library</span>
                <div className="flex-1 h-px bg-border" />
              </div>
              
              {/* Avatar Library Section */}
              <div className="p-4 rounded-xl bg-card border border-border">
                <AvatarLibrary
                  selectedAvatar={config.avatar_url || null}
                  onSelectAvatar={url => {
                    setConfig({ ...config, avatar_url: url });
                    onConfigChange?.({ avatar_url: url });
                  }}
                  onUploadFile={handleAvatarUpload}
                  isUploading={isUploadingAvatar}
                />
              </div>
            </TabsContent>

            {/* Colors Tab */}
            <TabsContent value="colors" className="mt-0">
              <div className="p-5 rounded-xl bg-card border border-border">
                <Label className="text-sm font-bold mb-1 block text-foreground">Brand Color</Label>
                <p className="text-xs mb-4 text-muted-foreground">
                  Choose your primary brand color - we'll auto-generate optimized variants.
                </p>
                <ColorSpectrumSlider
                  value={config.primary_color}
                  onChange={handleColorChange}
                />
              </div>
            </TabsContent>

            {/* Personality Tab */}
            <TabsContent value="personality" className="mt-0">
              <div className="p-4 rounded-xl bg-card border border-border">
                <PersonalityTraitsSelector
                  selectedTraits={config.personality_traits}
                  onTraitsChange={traits => setConfig({ ...config, personality_traits: traits })}
                  agentColor={agentColor}
                />
              </div>
            </TabsContent>

            {/* Voice Tab */}
            <TabsContent value="voice" className="mt-0">
              <div className="p-4 rounded-xl bg-card border border-border">
                <VoiceLibrary
                  selectedVoiceId={config.voice_name || null}
                  onSelectVoice={voiceName => setConfig({ ...config, voice_name: voiceName })}
                />
              </div>
            </TabsContent>

            {/* Phone Tab */}
            <TabsContent value="phone" className="mt-0">
              <div className="p-5 rounded-xl text-center bg-card border border-border">
                <div
                  className="w-12 h-12 mx-auto rounded-xl flex items-center justify-center mb-3"
                  style={{
                    background: `linear-gradient(135deg, ${agentColor}20, ${agentColor}10)`,
                    border: `1px solid ${agentColor}30`
                  }}
                >
                  <Phone className="w-6 h-6" style={{ color: agentColor }} />
                </div>
                <h3 className="text-sm font-bold mb-1 text-foreground">Phone Configuration</h3>
                <p className="text-xs max-w-sm mx-auto mb-3 text-muted-foreground">
                  Set up your AI answering service after saving.
                </p>
                <Button
                  size="sm"
                  className="h-8 text-xs font-semibold transition-all hover:scale-105"
                  onClick={() => toast.info('Phone setup will be available after saving your agent')}
                  style={{
                    background: `linear-gradient(135deg, ${agentColor}, ${agentColor}DD)`,
                    color: textOnColor,
                    boxShadow: `0 4px 12px ${agentColor}30`
                  }}
                >
                  Configure After Save
                </Button>
              </div>
            </TabsContent>

            {/* Locked Tabs */}
            {LOCKED_TABS.map(tabId => (
              <TabsContent key={tabId} value={tabId} className="mt-0">
                <div className="p-6 rounded-xl text-center bg-card border border-border">
                  <div className="w-12 h-12 mx-auto rounded-xl flex items-center justify-center mb-3 bg-muted border border-border">
                    <Lock className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <h3 className="text-sm font-bold mb-1 text-foreground">
                    Advanced Configuration
                  </h3>
                  <p className="text-xs max-w-sm mx-auto mb-4 text-muted-foreground">
                    Further customization available after account created.
                  </p>
                  <Button
                    size="sm"
                    className="h-9 text-xs font-semibold transition-all hover:scale-105"
                    onClick={handleSaveClick}
                    style={{
                      background: `linear-gradient(135deg, ${agentColor}, ${agentColor}DD)`,
                      color: textOnColor,
                      boxShadow: `0 4px 12px ${agentColor}30`
                    }}
                  >
                    Create Account to Unlock
                  </Button>
                </div>
              </TabsContent>
            ))}
          </div>
        </Tabs>
      </div>

      {/* Account Creation Modal */}
      <Dialog open={showAccountModal} onOpenChange={setShowAccountModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="w-5 h-5" style={{ color: agentColor }} />
              Save Your Agent
            </DialogTitle>
            <DialogDescription>
              Create an account to save your custom agent and unlock all features.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="account-name">Your Name</Label>
              <Input
                id="account-name"
                value={accountName}
                onChange={e => setAccountName(e.target.value)}
                placeholder="John Smith"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="account-email">Email Address</Label>
              <Input
                id="account-email"
                type="email"
                value={accountEmail}
                onChange={e => setAccountEmail(e.target.value)}
                placeholder="john@company.com"
                className="mt-1"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setShowAccountModal(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleAccountSubmit}
              style={{ backgroundColor: agentColor, color: textOnColor }}
            >
              Create Account & Save
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default AgentConfigurator;
