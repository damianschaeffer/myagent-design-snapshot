import { useMemo } from 'react';
import { CheckCircle, Circle, User, Phone, Mail, Building2, Target, Megaphone, Clock, Flag, Heart, Calendar, MapPin, Briefcase, DollarSign, MessageSquare, HelpCircle, ClipboardList, LucideIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from 'next-themes';
import { ContextField } from '@/types/agent';
import { ScrollArea } from '@/components/ui/scroll-area';
import { UnifiedCard, UnifiedCardTitle, UnifiedCardSubtitle, UnifiedCardContent, UnifiedCardFooter } from '@/components/ui/UnifiedCard';
import {
  CARDS_UNIFIED_LAYOUT,
  CARDS_UNIFIED_TYPOGRAPHY,
  CARDS_UNIFIED_SHADOWS,
  CARDS_UNIFIED_BACKGROUNDS,
  CARDS_UNIFIED_ICONS,
  getThemeAwareColor,
  buildHeaderClasses,
  buildFooterClasses,
  buildFieldItemClasses,
} from '@/config/cardsUnified';

interface LiveContextPanelProps {
  fields: ContextField[];
  agentName?: string;
  agentColor?: string;
  secondaryColor?: string;
  glowColor?: string;
}

// Map common field labels to icons
const getIconForField = (label: string): LucideIcon => {
  const lowerLabel = label.toLowerCase();
  if (lowerLabel.includes('name') && !lowerLabel.includes('business')) return User;
  if (lowerLabel.includes('phone') || lowerLabel.includes('mobile') || lowerLabel.includes('cell')) return Phone;
  if (lowerLabel.includes('email') || lowerLabel.includes('e-mail')) return Mail;
  if (lowerLabel.includes('business') || lowerLabel.includes('company') || lowerLabel.includes('industry')) return Building2;
  if (lowerLabel.includes('challenge') || lowerLabel.includes('goal') || lowerLabel.includes('objective')) return Target;
  if (lowerLabel.includes('heard') || lowerLabel.includes('referral') || lowerLabel.includes('source')) return Megaphone;
  if (lowerLabel.includes('time') || lowerLabel.includes('connect') || lowerLabel.includes('schedule')) return Clock;
  if (lowerLabel.includes('priorit') || lowerLabel.includes('urgent')) return Flag;
  if (lowerLabel.includes('sentiment') || lowerLabel.includes('feeling') || lowerLabel.includes('mood')) return Heart;
  if (lowerLabel.includes('date') || lowerLabel.includes('appointment')) return Calendar;
  if (lowerLabel.includes('location') || lowerLabel.includes('address') || lowerLabel.includes('city')) return MapPin;
  if (lowerLabel.includes('job') || lowerLabel.includes('role') || lowerLabel.includes('position')) return Briefcase;
  if (lowerLabel.includes('budget') || lowerLabel.includes('price') || lowerLabel.includes('cost')) return DollarSign;
  if (lowerLabel.includes('message') || lowerLabel.includes('note') || lowerLabel.includes('comment')) return MessageSquare;
  return HelpCircle;
};

const LiveContextPanel = ({
  fields,
  agentName = 'Information Recording',
  agentColor: primaryColor = '#22c55e',
  secondaryColor,
  glowColor
}: LiveContextPanelProps) => {
  const { resolvedTheme } = useTheme();

  // Use theme-aware color for consistency (from centralized config)
  const agentColor = getThemeAwareColor(primaryColor, secondaryColor, glowColor, resolvedTheme);
  const capturedCount = fields.filter(f => f.value).length;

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
            <UnifiedCardTitle className={`${CARDS_UNIFIED_TYPOGRAPHY.title} mb-0 whitespace-nowrap`}>Information Recording</UnifiedCardTitle>
            <UnifiedCardSubtitle className={`mb-0 ${CARDS_UNIFIED_TYPOGRAPHY.subtitle} whitespace-nowrap`}>AI-Captured Goal Information</UnifiedCardSubtitle>
          </div>
        </div>
      </div>
      
      {/* Content */}
      <ScrollArea className="flex-1">
        <UnifiedCardContent className="p-3 space-y-2">
          {fields.length === 0 ? (
            <div className="text-center text-muted-foreground py-8">
              <Circle className="w-8 h-8 mx-auto mb-2 text-muted-foreground/50" />
              <p className="text-sm">No context fields configured</p>
            </div>
          ) : (
            fields.map(field => {
              const IconComponent = getIconForField(field.label);
              return (
                <div 
                  key={field.key}
                  className={buildFieldItemClasses()}
                >
                  {/* Minimal icon style - using centralized field icon config */}
                  <div className={CARDS_UNIFIED_ICONS.field.containerClass}>
                    <IconComponent className={CARDS_UNIFIED_ICONS.field.iconClass} style={{ color: agentColor }} strokeWidth={CARDS_UNIFIED_ICONS.field.iconStrokeWidth} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>{field.label}</p>
                    {field.value ? (
                      <p className={`${CARDS_UNIFIED_TYPOGRAPHY.value} text-foreground truncate`}>{field.value}</p>
                    ) : (
                      <p className={`${CARDS_UNIFIED_TYPOGRAPHY.subtitle} italic text-muted-foreground/50`}>--</p>
                    )}
                  </div>
                  {field.value && <CheckCircle className="w-4 h-4 text-green-500 shrink-0" />}
                </div>
              );
            })
          )}
        </UnifiedCardContent>
      </ScrollArea>

      {/* Footer - Using centralized layout constants */}
      <UnifiedCardFooter className={`mt-0 ${buildFooterClasses()}`}>
        <div className={`flex justify-between ${CARDS_UNIFIED_TYPOGRAPHY.footerStatus} mb-1`}>
          <span className="text-muted-foreground">{capturedCount}/{fields.length} captured</span>
          <span className="font-semibold" style={{ color: agentColor }}>Goal Progress</span>
        </div>
        <div className="h-1 bg-muted rounded-full overflow-hidden">
          <motion.div 
            className="h-full rounded-full transition-all" 
            style={{ backgroundColor: agentColor }}
            initial={{ width: 0 }}
            animate={{ width: fields.length > 0 ? `${(capturedCount / fields.length) * 100}%` : '0%' }}
            transition={{ duration: 0.5 }}
          />
        </div>
      </UnifiedCardFooter>
    </UnifiedCard>
  );
};

export default LiveContextPanel;