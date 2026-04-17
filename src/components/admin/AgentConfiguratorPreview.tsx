import { Phone, Sparkles, Lightbulb, Minimize2, Circle, ClipboardList, CheckCircle } from 'lucide-react';
import { useTheme } from 'next-themes';
import { Badge } from '@/components/ui/badge';
import { UnifiedCard, UnifiedCardTitle, UnifiedCardSubtitle, UnifiedCardContent, UnifiedCardFooter } from '@/components/ui/UnifiedCard';
import {
  CARDS_UNIFIED_LAYOUT,
  CARDS_UNIFIED_TYPOGRAPHY,
  CARDS_UNIFIED_ICONS,
  CARDS_UNIFIED_BUBBLES,
  getThemeAwareColor,
  getContrastTextColor,
  buildHeaderClasses,
  buildFooterClasses,
  buildFieldItemClasses,
  getAgentBubbleStyle,
} from '@/config/cardsUnified';
import SmartCallButton from '@/components/ui/SmartCallButton';

interface ContextField {
  field_key: string;
  field_label: string;
  field_type: string;
  is_required: boolean;
}

interface AgentConfiguratorPreviewProps {
  agent: {
    name: string;
    role: string;
    avatar_url: string;
    description: string;
    primary_color: string;
    secondary_color: string;
    glow_color: string;
    personality_traits?: string[];
  };
  contextFields: ContextField[];
}

const AgentConfiguratorPreview = ({ agent, contextFields }: AgentConfiguratorPreviewProps) => {
  const { resolvedTheme } = useTheme();
  
  // Get agent color based on theme (using centralized utility)
  const agentColor = getThemeAwareColor(
    agent.primary_color,
    agent.secondary_color,
    agent.glow_color,
    resolvedTheme
  );
  
  const textColor = getContrastTextColor(agentColor);
  
  // Use actual personality traits or defaults
  const traits = agent.personality_traits && agent.personality_traits.length > 0 
    ? agent.personality_traits 
    : ['Friendly', 'Professional', 'Helpful', 'Knowledgeable'];

  // Default context fields if none provided
  const displayFields = contextFields.length > 0 
    ? contextFields.slice(0, 3) 
    : [
        { field_key: 'full_name', field_label: 'Full Name', field_type: 'text', is_required: true },
        { field_key: 'phone', field_label: 'Phone', field_type: 'text', is_required: true },
        { field_key: 'email', field_label: 'Email', field_type: 'email', is_required: true },
      ];

  return (
    <div className="bg-muted/30 rounded-lg p-3 border border-border">
      <div className="flex gap-3">
        {/* Chat Panel Preview - Using Cards Unified */}
        <UnifiedCard 
          topBorderColor={agent.primary_color || agentColor} 
          hoverable={false} 
          className="flex-1 flex flex-col overflow-hidden p-0"
        >
          {/* Agent Header - Using centralized constants */}
          <div className={buildHeaderClasses()}>
            <div className="flex items-center gap-2 w-full">
              {/* Smart Call Button */}
              <div className="relative flex-shrink-0" style={{ transform: CARDS_UNIFIED_LAYOUT.smartCallButtonOffset }}>
                <SmartCallButton
                  agentColor={agent.primary_color || agentColor}
                  size="sm"
                  showCallToAction={false}
                />
              </div>
              
              {/* Avatar - using centralized size */}
              <div className="relative flex-shrink-0">
                {agent.avatar_url ? (
                  <img 
                    src={agent.avatar_url} 
                    alt={agent.name} 
                    className={`${CARDS_UNIFIED_LAYOUT.avatarSize} rounded-full object-cover`}
                  />
                ) : (
                  <div 
                    className={`${CARDS_UNIFIED_LAYOUT.avatarSize} rounded-full flex items-center justify-center`}
                    style={{ backgroundColor: agent.primary_color || agentColor }}
                  >
                    <span className="text-lg font-bold text-white">
                      {agent.name?.[0] || 'A'}
                    </span>
                  </div>
                )}
                {/* Status dot */}
                <div className="absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-background bg-green-500" />
              </div>
              
              {/* Agent info */}
              <div className="flex-1 min-w-0">
                <UnifiedCardTitle className={`${CARDS_UNIFIED_TYPOGRAPHY.title} mb-0 whitespace-nowrap`}>
                  {agent.name || 'Agent Name'}
                </UnifiedCardTitle>
                <UnifiedCardSubtitle className={`mb-0 ${CARDS_UNIFIED_TYPOGRAPHY.subtitle} whitespace-nowrap`}>
                  {agent.role || 'Role'}
                </UnifiedCardSubtitle>
              </div>

              {/* Minimize button */}
              <button
                type="button"
                className={CARDS_UNIFIED_ICONS.minimizeButton.containerClass}
                style={{ 
                  backgroundColor: agentColor,
                  ...CARDS_UNIFIED_ICONS.minimizeButton.shadowStyle(agentColor),
                }}
              >
                <Minimize2 className={CARDS_UNIFIED_ICONS.minimizeButton.iconClass} />
              </button>
            </div>
          </div>

          {/* Content */}
          <UnifiedCardContent className="flex-1 p-3 space-y-3 overflow-hidden">
            {/* Personality Traits */}
            <div className="rounded-lg p-2" style={{ backgroundColor: `${agentColor}15`, border: `1px solid ${agentColor}30` }}>
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="w-4 h-4" style={{ color: agentColor }} />
                <span className={CARDS_UNIFIED_TYPOGRAPHY.label}>Personality Traits</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {traits.slice(0, 4).map((trait, i) => (
                  <Badge 
                    key={i} 
                    className="text-[10px] px-2 py-0.5 border-0" 
                    style={{ backgroundColor: agentColor, color: textColor }}
                  >
                    {trait}
                  </Badge>
                ))}
              </div>
            </div>
            
            {/* Greeting message - agent bubble */}
            <div className="flex gap-2">
              <div 
                className="w-6 h-6 rounded-full flex-shrink-0 flex items-center justify-center" 
                style={{ backgroundColor: agent.primary_color || agentColor }}
              >
                <span className="text-xs text-white font-semibold">{agent.name?.[0] || 'A'}</span>
              </div>
              <div 
                className={`${CARDS_UNIFIED_BUBBLES.agent.baseClass} ${CARDS_UNIFIED_TYPOGRAPHY.message}`}
                style={getAgentBubbleStyle(agent.primary_color || agentColor)}
              >
                {agent.description?.slice(0, 60) || 'Hello! How can I help you today?'}...
              </div>
            </div>
            
            {/* Training Tip */}
            <div className="bg-card rounded-lg p-2 border border-border">
              <div className="flex items-center gap-2 mb-1">
                <Lightbulb className="w-3.5 h-3.5 text-yellow-500" />
                <span className={CARDS_UNIFIED_TYPOGRAPHY.label}>Training Tip</span>
              </div>
              <p className={`${CARDS_UNIFIED_TYPOGRAPHY.subtitle} text-muted-foreground`}>
                Speak naturally - I understand context.
              </p>
            </div>
          </UnifiedCardContent>
        </UnifiedCard>

        {/* Context Panel Preview - Using Cards Unified */}
        <UnifiedCard 
          topBorderColor={agent.primary_color || agentColor} 
          hoverable={false} 
          className="w-[280px] flex flex-col overflow-hidden p-0"
        >
          {/* Header - Using centralized layout constants */}
          <div className={buildHeaderClasses()}>
            <div className="flex items-center gap-2">
              {/* Solid colored icon container */}
              <div 
                className={CARDS_UNIFIED_ICONS.header.containerClass}
                style={{ backgroundColor: agent.primary_color || agentColor }}
              >
                <ClipboardList className={CARDS_UNIFIED_ICONS.header.iconClass} strokeWidth={CARDS_UNIFIED_ICONS.header.iconStrokeWidth} />
              </div>
              <div>
                <UnifiedCardTitle className={`${CARDS_UNIFIED_TYPOGRAPHY.title} mb-0 whitespace-nowrap`}>
                  Demo Booking
                </UnifiedCardTitle>
                <UnifiedCardSubtitle className={`mb-0 ${CARDS_UNIFIED_TYPOGRAPHY.subtitle} whitespace-nowrap`}>
                  Capturing details
                </UnifiedCardSubtitle>
              </div>
            </div>
          </div>
          
          {/* Content */}
          <UnifiedCardContent className="flex-1 p-2 space-y-1.5 overflow-hidden">
            {displayFields.map((field) => (
              <div 
                key={field.field_key} 
                className={buildFieldItemClasses()}
              >
                {/* Minimal icon style - using centralized field icon config */}
                <div className={CARDS_UNIFIED_ICONS.field.containerClass}>
                  <Circle 
                    className={CARDS_UNIFIED_ICONS.field.iconClass} 
                    style={{ color: agentColor }} 
                    strokeWidth={CARDS_UNIFIED_ICONS.field.iconStrokeWidth} 
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>
                    {field.field_label}
                  </p>
                  <p className={`${CARDS_UNIFIED_TYPOGRAPHY.subtitle} italic text-muted-foreground/50`}>
                    --
                  </p>
                </div>
              </div>
            ))}
          </UnifiedCardContent>

          {/* Footer */}
          <UnifiedCardFooter className={`mt-0 ${buildFooterClasses()}`}>
            <div className={`flex justify-between ${CARDS_UNIFIED_TYPOGRAPHY.footerStatus} mb-1`}>
              <span className="text-muted-foreground">0/{displayFields.length} captured</span>
              <span className="font-semibold" style={{ color: agentColor }}>Goal Progress</span>
            </div>
            <div className="h-1 bg-muted rounded-full overflow-hidden">
              <div className="h-full rounded-full" style={{ backgroundColor: agentColor, width: '0%' }} />
            </div>
          </UnifiedCardFooter>
        </UnifiedCard>
      </div>
    </div>
  );
};

export default AgentConfiguratorPreview;