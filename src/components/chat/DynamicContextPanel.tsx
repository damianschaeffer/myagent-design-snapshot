import { CheckCircle, Circle, Sparkles, ClipboardList, AlertCircle, Target } from 'lucide-react';
import { motion } from 'framer-motion';
import { useTheme } from 'next-themes';
import { 
  ContextPhaseConfig, 
  ContextFieldValue, 
  DEMO_PHASE_CONFIG, 
  CLIENT_PHASE_CONFIG, 
  UNIFIED_CONTEXT_CONFIG,
  ASSESSMENT_PHASE_CONFIG,
  ACTIVATION_PHASE_CONFIG,
  isMultiPhaseAgent
} from '@/types/contextPhases';
import { ConversationPhase } from '@/hooks/useDynamicContext';
import { ScrollArea } from '@/components/ui/scroll-area';
import { UnifiedCard, UnifiedCardTitle, UnifiedCardSubtitle, UnifiedCardContent, UnifiedCardFooter } from '@/components/ui/UnifiedCard';
import { Badge } from '@/components/ui/badge';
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
import { REQUIRED_CONTEXT_FIELDS } from '@/hooks/useContextCompletion';

interface DynamicContextPanelProps {
  currentPhase: ConversationPhase;
  demoFields: ContextFieldValue[];
  clientFields: ContextFieldValue[];
  /** Optional: enforce a specific ordered field list (renders placeholders even before capture) */
  expectedFields?: ContextFieldValue[];
  agentName?: string;
  agentColor?: string;
  secondaryColor?: string;
  glowColor?: string;
  hideScroll?: boolean;
  /** Mobile compact mode - reduces header height and shows inline fields */
  mobileCompact?: boolean;
  /** Callback to collapse/hide the panel */
  onCollapse?: () => void;
  // Playback/readonly mode props
  readonlyMode?: boolean;
  prePopulatedValues?: Record<string, string>;
  captureTiming?: Record<string, number>; // field_key → turn number
  visibleUpToTurn?: number; // only show fields captured up to this turn
}

const DynamicContextPanel = ({
  currentPhase,
  demoFields,
  clientFields,
  expectedFields,
  agentName = 'Demo Call',
  agentColor: primaryColor = '#22c55e',
  secondaryColor,
  glowColor,
  hideScroll = false,
  mobileCompact = false,
  onCollapse,
  readonlyMode = false,
  prePopulatedValues,
  captureTiming,
  visibleUpToTurn,
}: DynamicContextPanelProps) => {
  const { resolvedTheme } = useTheme();
  
  // Check if this is a multi-phase (selling) agent
  const isMultiPhase = isMultiPhaseAgent(agentName);

  // Get config based on current phase
  const getPhaseConfig = (): ContextPhaseConfig => {
    switch (currentPhase) {
      case 'assessment':
        return ASSESSMENT_PHASE_CONFIG;
      case 'activation':
        return ACTIVATION_PHASE_CONFIG;
      case 'unified':
        return UNIFIED_CONTEXT_CONFIG;
      case 'client':
        return CLIENT_PHASE_CONFIG;
      case 'demo':
      default:
        return DEMO_PHASE_CONFIG;
    }
  };

  const currentConfig = getPhaseConfig();

  // For unified/assessment/activation phases, demoFields contains the current phase fields (via useDynamicContext)
  const currentFields = ['unified', 'assessment', 'activation'].includes(currentPhase) 
    ? demoFields 
    : (currentPhase === 'demo' ? demoFields : clientFields);

  // If an explicit ordered list is provided, merge values into it for consistent rendering.
  const fieldsForDisplay = expectedFields && expectedFields.length > 0
    ? expectedFields.map((f) => {
        const match = currentFields.find((cf) => cf.key === f.key);
        return match
          ? { ...f, value: match.value ?? null, icon: match.icon ?? f.icon }
          : f;
      })
    : currentFields;

  // Use theme-aware color for consistency (from centralized config)
  const agentColor = getThemeAwareColor(primaryColor, secondaryColor, glowColor, resolvedTheme);

  // Calculate completion stats for multi-phase agents
  const getCompletionStats = () => {
    if (!isMultiPhase) {
      const captured = fieldsForDisplay.filter(f => f.value && f.value !== '--').length;
      return {
        capturedCount: captured,
        totalCount: fieldsForDisplay.length,
        percentage: fieldsForDisplay.length > 0 ? Math.round((captured / fieldsForDisplay.length) * 100) : 0,
        isComplete: captured === fieldsForDisplay.length,
        canProceed: true, // Non-multi-phase agents don't have this restriction
      };
    }

    // For multi-phase agents, track against REQUIRED_CONTEXT_FIELDS
    const capturedRequired = REQUIRED_CONTEXT_FIELDS.filter(key => {
      const field = fieldsForDisplay.find(f => f.key === key);
      return field?.value && field.value !== '--';
    }).length;
    
    const capturedTotal = fieldsForDisplay.filter(f => f.value && f.value !== '--').length;
    const percentage = REQUIRED_CONTEXT_FIELDS.length > 0 
      ? Math.round((capturedRequired / REQUIRED_CONTEXT_FIELDS.length) * 100) 
      : 0;

    return {
      capturedCount: capturedTotal,
      totalCount: fieldsForDisplay.length,
      requiredCaptured: capturedRequired,
      requiredTotal: REQUIRED_CONTEXT_FIELDS.length,
      percentage,
      isComplete: capturedRequired >= REQUIRED_CONTEXT_FIELDS.length,
      canProceed: true, // v3.7 FIX: Removed 70% threshold - always allow proceed
    };
  };

  const stats = getCompletionStats();

  // In readonly mode, compute an effective value for a field respecting visibleUpToTurn
  const getReadonlyValue = (fieldKey: string): string | null => {
    if (!readonlyMode || !prePopulatedValues) return null;
    const rawValue = prePopulatedValues[fieldKey] ?? null;
    if (!rawValue) return null;
    // If replay is limited to a certain turn, only show fields captured at or before that turn
    if (visibleUpToTurn !== undefined && captureTiming) {
      const turn = captureTiming[fieldKey];
      if (turn === undefined || turn > visibleUpToTurn) return null;
    }
    return rawValue;
  };

  // Readonly confidence percentage — based on prePopulatedValues vs total fields
  const readonlyPercentage = readonlyMode && prePopulatedValues && fieldsForDisplay.length > 0
    ? (() => {
        const visibleCaptured = fieldsForDisplay.filter(f => getReadonlyValue(f.key) !== null).length;
        return Math.round((visibleCaptured / fieldsForDisplay.length) * 100);
      })()
    : null;

  // Check if a field is required for multi-phase agents
  const isRequiredField = (key: string): boolean => {
    return isMultiPhase && (REQUIRED_CONTEXT_FIELDS as readonly string[]).includes(key);
  };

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
            <UnifiedCardTitle className={`${CARDS_UNIFIED_TYPOGRAPHY.title} mb-0 whitespace-nowrap`}>{currentConfig.title}</UnifiedCardTitle>
            <UnifiedCardSubtitle className={`mb-0 ${CARDS_UNIFIED_TYPOGRAPHY.subtitle} whitespace-nowrap`}>AI-Captured Goal Information</UnifiedCardSubtitle>
          </div>
        </div>
      </div>

      {/* Context Confidence Meter - Top Visual */}
      <div className="px-2 py-2 space-y-1.5 border-b border-border/50 bg-muted/20">
        <div className="flex items-center justify-between">
          <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} font-medium text-foreground`}>Context Confidence</span>
          <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} font-semibold`} style={{ color: agentColor }}>
            {readonlyPercentage !== null ? readonlyPercentage : stats.percentage}%
          </span>
        </div>
        <motion.div 
          className="h-2 bg-muted rounded-full overflow-hidden"
        >
          <motion.div 
            className="h-full rounded-full" 
            style={{ 
              backgroundColor: stats.canProceed ? agentColor : '#f59e0b',
            }}
            initial={{ width: 0 }}
            animate={{
              width: readonlyPercentage !== null
                ? `${readonlyPercentage}%`
                : isMultiPhase
                  ? `${stats.percentage}%`
                  : fieldsForDisplay.length > 0
                    ? `${(fieldsForDisplay.filter(f => f.value).length / fieldsForDisplay.length) * 100}%`
                    : '0%'
            }}
            transition={{ duration: 0.5 }}
          />
        </motion.div>
      </div>
      
      {/* Content */}
      <ScrollArea className="flex-1">
        <UnifiedCardContent className="p-2 space-y-1.5">
          {fieldsForDisplay.length === 0 ? (
            <div className="text-center text-muted-foreground py-8">
              <Sparkles className="w-8 h-8 mx-auto mb-2 text-muted-foreground/50" />
              <p className="text-sm">Waiting to capture information...</p>
            </div>
          ) : (
            fieldsForDisplay.map(field => {
              // In readonly mode, override the field value with pre-populated data
              const displayValue = readonlyMode
                ? getReadonlyValue(field.key)
                : (field.value ?? null);
              const isCaptured = displayValue && displayValue !== '--';

              return (
                <div
                  key={field.key}
                  className={buildFieldItemClasses()}
                >
                  {/* Minimal icon style - using centralized field icon config */}
                  <div className={CARDS_UNIFIED_ICONS.field.containerClass}>
                    {field.icon ? (
                      <field.icon
                        className={CARDS_UNIFIED_ICONS.field.iconClass}
                        style={{ color: agentColor }}
                        strokeWidth={CARDS_UNIFIED_ICONS.field.iconStrokeWidth}
                      />
                    ) : (
                      <Circle
                        className={CARDS_UNIFIED_ICONS.field.iconClass}
                        style={{ color: agentColor }}
                        strokeWidth={CARDS_UNIFIED_ICONS.field.iconStrokeWidth}
                      />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>{field.label}</p>
                    {isCaptured ? (
                      <p className={`${CARDS_UNIFIED_TYPOGRAPHY.value} text-foreground truncate`}>{displayValue}</p>
                    ) : (
                      <p className={`${CARDS_UNIFIED_TYPOGRAPHY.subtitle} italic text-muted-foreground/50`}>--</p>
                    )}
                  </div>
                  {isCaptured ? (
                    <div className="flex items-center gap-1 shrink-0">
                      <CheckCircle className="w-4 h-4 text-green-500" />
                      {readonlyMode && captureTiming?.[field.key] !== undefined && (
                        <span className="text-[10px] text-green-500 font-medium whitespace-nowrap ml-1">
                          ✓ T{captureTiming[field.key]}
                        </span>
                      )}
                    </div>
                  ) : null}
                </div>
              );
            })
          )}
        </UnifiedCardContent>
      </ScrollArea>

      {/* Footer */}
      <UnifiedCardFooter className={`mt-0 ${buildFooterClasses()}`}>
        <div className={`flex justify-between ${CARDS_UNIFIED_TYPOGRAPHY.footerStatus}`}>
          <span className="text-muted-foreground">
            {readonlyMode && prePopulatedValues ? (
              <>{fieldsForDisplay.filter(f => getReadonlyValue(f.key) !== null).length}/{fieldsForDisplay.length} captured</>
            ) : isMultiPhase ? (
              <>{stats.capturedCount}/{stats.totalCount} captured</>
            ) : (
              <>{fieldsForDisplay.filter(f => f.value).length}/{fieldsForDisplay.length} captured</>
            )}
          </span>
          <span 
            className="font-semibold" 
            style={{ color: stats.canProceed ? agentColor : '#f59e0b' }}
          >
            Information recording
          </span>
        </div>
      </UnifiedCardFooter>
    </UnifiedCard>
  );
};

export default DynamicContextPanel;
