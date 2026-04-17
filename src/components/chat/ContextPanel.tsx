import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ClipboardList, Circle } from 'lucide-react';
import { useTheme } from 'next-themes';
import { ScrollArea } from '@/components/ui/scroll-area';
import { UnifiedCard, UnifiedCardTitle, UnifiedCardSubtitle, UnifiedCardContent, UnifiedCardFooter } from '@/components/ui/UnifiedCard';
import {
  CARDS_UNIFIED_LAYOUT,
  CARDS_UNIFIED_TYPOGRAPHY,
  CARDS_UNIFIED_ICONS,
  getThemeAwareColor,
  buildHeaderClasses,
  buildFooterClasses,
  buildFieldItemClasses,
} from '@/config/cardsUnified';

interface ContextField {
  id: string;
  field_key: string;
  field_label: string;
  field_type: string;
  is_required: boolean;
}

interface ContextPanelProps {
  fields: ContextField[];
  contextData: Record<string, string>;
  onContextChange: (data: Record<string, string>) => void;
  agentColor?: string;
  secondaryColor?: string;
  glowColor?: string;
}

const ContextPanel = ({ 
  fields, 
  contextData, 
  onContextChange,
  agentColor: primaryColor = '#22c55e',
  secondaryColor,
  glowColor
}: ContextPanelProps) => {
  const { resolvedTheme } = useTheme();
  
  // Use theme-aware color for consistency (from centralized config)
  const agentColor = getThemeAwareColor(primaryColor, secondaryColor, glowColor, resolvedTheme);
  
  const handleFieldChange = (key: string, value: string) => {
    onContextChange({
      ...contextData,
      [key]: value,
    });
  };

  if (fields.length === 0) {
    return null;
  }

  const capturedCount = fields.filter(f => contextData[f.field_key]).length;

  // ═══════════════════════════════════════════════════════════════════════════
  // CARDS UNIFIED STYLE - Using centralized config constants
  // ═══════════════════════════════════════════════════════════════════════════
  return (
    <UnifiedCard topBorderColor={primaryColor || '#22c55e'} hoverable={false} className="h-full flex flex-col overflow-hidden p-0">
      {/* Header - Using centralized layout constants */}
      <div className={buildHeaderClasses()}>
        <div className="flex items-center gap-2">
          {/* Solid colored icon container - using centralized icon config */}
          <div 
            className={CARDS_UNIFIED_ICONS.header.containerClass}
            style={{ backgroundColor: primaryColor || '#22c55e' }}
          >
            <ClipboardList className={CARDS_UNIFIED_ICONS.header.iconClass} strokeWidth={CARDS_UNIFIED_ICONS.header.iconStrokeWidth} />
          </div>
          <div>
            <UnifiedCardTitle className={`${CARDS_UNIFIED_TYPOGRAPHY.title} mb-0 whitespace-nowrap`}>Context</UnifiedCardTitle>
            <UnifiedCardSubtitle className={`mb-0 ${CARDS_UNIFIED_TYPOGRAPHY.subtitle} whitespace-nowrap`}>Provide information to help</UnifiedCardSubtitle>
          </div>
        </div>
      </div>
      
      {/* Content */}
      <ScrollArea className="flex-1">
        <UnifiedCardContent className="p-2 space-y-1.5">
          {fields.map((field) => (
            <div 
              key={field.id} 
              className={buildFieldItemClasses()}
            >
              {/* Minimal icon style - using centralized field icon config */}
              <div className={CARDS_UNIFIED_ICONS.field.containerClass}>
                <Circle className={CARDS_UNIFIED_ICONS.field.iconClass} style={{ color: agentColor }} strokeWidth={CARDS_UNIFIED_ICONS.field.iconStrokeWidth} />
              </div>
              <div className="flex-1 min-w-0">
                <Label 
                  htmlFor={field.field_key} 
                  className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground block mb-1`}
                >
                  {field.field_label}
                  {field.is_required && <span className="text-destructive ml-1">*</span>}
                </Label>
                {field.field_type === 'textarea' ? (
                  <Textarea
                    id={field.field_key}
                    value={contextData[field.field_key] || ''}
                    onChange={(e) => handleFieldChange(field.field_key, e.target.value)}
                    placeholder={`Enter ${field.field_label.toLowerCase()}`}
                    required={field.is_required}
                    className={`${CARDS_UNIFIED_TYPOGRAPHY.value} bg-background/70 border-border/50 backdrop-blur-sm`}
                    rows={2}
                  />
                ) : (
                  <Input
                    id={field.field_key}
                    type={field.field_type}
                    inputMode={
                      field.field_type === 'email' ? 'email' :
                      field.field_type === 'tel' ? 'tel' :
                      field.field_type === 'number' ? 'numeric' :
                      field.field_key.includes('url') ? 'url' :
                      'text'
                    }
                    autoComplete={
                      field.field_type === 'email' ? 'email' :
                      field.field_type === 'tel' ? 'tel' :
                      field.field_key === 'name' ? 'name' :
                      field.field_key.includes('company') ? 'organization' :
                      'off'
                    }
                    autoCapitalize={
                      field.field_type === 'email' ? 'none' :
                      field.field_key === 'name' || field.field_key.includes('company') ? 'words' :
                      'sentences'
                    }
                    autoCorrect={field.field_type === 'email' || field.field_type === 'tel' ? 'off' : 'on'}
                    spellCheck={field.field_type === 'email' || field.field_type === 'tel' ? false : true}
                    value={contextData[field.field_key] || ''}
                    onChange={(e) => handleFieldChange(field.field_key, e.target.value)}
                    placeholder={`Enter ${field.field_label.toLowerCase()}`}
                    required={field.is_required}
                    className={`${CARDS_UNIFIED_TYPOGRAPHY.value} h-8 bg-background/70 border-border/50 backdrop-blur-sm`}
                  />
                )}
              </div>
            </div>
          ))}
        </UnifiedCardContent>
      </ScrollArea>

      {/* Footer - Using centralized layout constants */}
      <UnifiedCardFooter className={`mt-0 ${buildFooterClasses()}`}>
        <div className={`flex justify-between ${CARDS_UNIFIED_TYPOGRAPHY.footerStatus} mb-1`}>
          <span className="text-muted-foreground">{capturedCount}/{fields.length} filled</span>
          <span className="font-semibold" style={{ color: agentColor }}>Form Progress</span>
        </div>
        <div className="h-1 bg-muted rounded-full overflow-hidden">
          <div 
            className="h-full rounded-full transition-all" 
            style={{ 
              backgroundColor: agentColor,
              width: fields.length > 0 ? `${(capturedCount / fields.length) * 100}%` : '0%'
            }}
          />
        </div>
      </UnifiedCardFooter>
    </UnifiedCard>
  );
};

export default ContextPanel;