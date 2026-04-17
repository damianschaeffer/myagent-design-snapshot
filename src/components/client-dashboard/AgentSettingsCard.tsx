import { useState, useEffect } from 'react';
import { Settings, ChevronUp, ArrowRight, Check, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { VCardStatusBadge } from '@/components/client-dashboard/VCardStatusBadge';
import { useVCardDeliveryStatus } from '@/hooks/useVCardDeliveryStatus';
import { AnimatePresence, motion } from 'framer-motion';
import { UnifiedCard } from '@/components/ui/UnifiedCard';
import { cn } from '@/lib/utils';
import {
  CARDS_UNIFIED_ICONS,
  CARDS_UNIFIED_TYPOGRAPHY,
  CARDS_UNIFIED_BACKGROUNDS,
  CARDS_UNIFIED_SHADOWS,
  CARDS_UNIFIED_LAYOUT,
} from '@/config/cardsUnified';

const CONFIG_TABS = [
  { id: 'basics', label: 'Basics', color: '#2563EB', emoji: '✏️' },
  { id: 'avatar', label: 'Avatar', color: '#16A34A', emoji: '🖼️' },
  { id: 'voice', label: 'Voice', color: '#DC2626', emoji: '🎙️' },
  { id: 'colors', label: 'Colors', color: 'rainbow', emoji: '🎨' },
];

interface AgentSettingsCardProps {
  agentColor?: string;
  renderConfigurator?: (subTab: string) => React.ReactNode;
  onClose?: () => void;
  guidedMode?: boolean;
  saveStatus?: 'idle' | 'saving' | 'saved' | 'error';
}

export function AgentSettingsCard({
  agentColor = 'hsl(var(--primary))',
  renderConfigurator,
  onClose,
  guidedMode = false,
  saveStatus = 'idle',
}: AgentSettingsCardProps) {
  const vcardStatus = useVCardDeliveryStatus();
  const [configTab, setConfigTab] = useState('basics');
  const currentIndex = CONFIG_TABS.findIndex(t => t.id === configTab);
  const isLastTab = currentIndex === CONFIG_TABS.length - 1;
  const nextTab = !isLastTab ? CONFIG_TABS[currentIndex + 1] : null;

  const nextColor = nextTab
    ? (nextTab.color === 'rainbow' ? agentColor : nextTab.color)
    : agentColor;
  const currentColor = CONFIG_TABS[currentIndex]?.color === 'rainbow'
    ? agentColor
    : (CONFIG_TABS[currentIndex]?.color || agentColor);

  const handleNext = () => {
    if (isLastTab) {
      onClose?.();
    } else if (nextTab) {
      setConfigTab(nextTab.id);
    }
  };

  useEffect(() => {
    if (guidedMode) setConfigTab('basics');
  }, [guidedMode]);

  const renderSaveIndicator = () => {
    if (saveStatus === 'saving') {
      return (
        <motion.div
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex items-center gap-2 bg-muted/60 px-3 py-1.5 rounded-full"
        >
          <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
          <span className="text-xs font-semibold text-primary">Saving…</span>
        </motion.div>
      );
    }
    if (saveStatus === 'saved') {
      return (
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex items-center gap-2 bg-emerald-50 dark:bg-emerald-950/30 px-3 py-1.5 rounded-full border border-emerald-200 dark:border-emerald-800"
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">Saved ✓</span>
        </motion.div>
      );
    }
    if (saveStatus === 'error') {
      return (
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex items-center gap-2 bg-destructive/10 px-3 py-1.5 rounded-full border border-destructive/30"
        >
          <AlertCircle className="w-3.5 h-3.5 text-destructive" />
          <span className="text-xs font-bold text-destructive">Save failed</span>
        </motion.div>
      );
    }
    return (
      <div className="flex items-center gap-2 px-3 py-1.5">
        <div className="w-2 h-2 rounded-full bg-muted-foreground/40" />
        <span className="text-[10px] text-muted-foreground">Changes auto-save</span>
      </div>
    );
  };

  return (
    <UnifiedCard animated animationDelay={0.2} hoverable={false} topBorderColor="hsl(var(--muted-foreground))" className="flex flex-col overflow-hidden p-0">
      {/* Header */}
      <div className={`${CARDS_UNIFIED_LAYOUT.headerHeight} px-3 ${CARDS_UNIFIED_BACKGROUNDS.headerFooter} ${CARDS_UNIFIED_SHADOWS.header} flex items-center justify-between`}>
        <div className="flex items-center gap-2">
          <div className={CARDS_UNIFIED_ICONS.header.containerClass} style={{ backgroundColor: 'hsl(var(--muted-foreground))' }}>
            <Settings className={CARDS_UNIFIED_ICONS.header.iconClass} strokeWidth={CARDS_UNIFIED_ICONS.header.iconStrokeWidth} />
          </div>
          <div>
            <h3 className={`${CARDS_UNIFIED_TYPOGRAPHY.title} text-foreground whitespace-nowrap`}>Agent Settings</h3>
            <p className={`${CARDS_UNIFIED_TYPOGRAPHY.subtitle} text-muted-foreground whitespace-nowrap`}>
              {guidedMode
                ? `Step ${currentIndex + 1} of ${CONFIG_TABS.length}: ${CONFIG_TABS[currentIndex]?.label}`
                : 'Name, avatar, voice & colors'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <VCardStatusBadge status={vcardStatus} />
          {renderSaveIndicator()}
          {!guidedMode && onClose && (
            <button onClick={onClose} className="p-1 hover:bg-muted/50 rounded-md transition-colors" aria-label="Minimize">
              <ChevronUp className="w-4 h-4 text-muted-foreground" />
            </button>
          )}
        </div>
      </div>

      {/* Config tabs */}
      <div className={`rounded-lg ${CARDS_UNIFIED_BACKGROUNDS.fieldItem} border border-border/30 overflow-hidden mx-3 mt-3 mb-0`}>
        <div className="flex border-b border-border/20">
          {CONFIG_TABS.map((tab, idx) => {
            const isActive = configTab === tab.id;
            const isRainbow = tab.color === 'rainbow';
            const tabColor = isRainbow ? agentColor : tab.color;
            const isPast = guidedMode && idx < currentIndex;
            const isFuture = guidedMode && idx > currentIndex;

            return (
              <button
                key={tab.id}
                onClick={() => {
                  if (!guidedMode || isPast) setConfigTab(tab.id);
                }}
                disabled={guidedMode && isFuture}
                className={cn(
                  'flex-1 py-2 text-[10px] font-semibold transition-all border-b-2 uppercase tracking-wider relative',
                  isActive
                    ? 'border-current text-foreground'
                    : isPast
                      ? 'border-transparent text-muted-foreground/70'
                      : isFuture
                        ? 'border-transparent text-muted-foreground/30 cursor-not-allowed'
                        : 'border-transparent text-muted-foreground hover:text-foreground',
                )}
                style={isActive
                  ? { borderColor: tabColor, color: tabColor }
                  : isPast
                    ? { color: tabColor }
                    : undefined
                }
              >
                <span className="flex items-center justify-center gap-1">
                  {isPast && <Check className="w-3 h-3" />}
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
        <div className="px-3 py-2">
          <AnimatePresence mode="wait">
            <motion.div
              key={configTab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
            >
              {renderConfigurator?.(configTab)}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Footer */}
      <div className={`mt-auto px-3 py-2 ${CARDS_UNIFIED_BACKGROUNDS.headerFooter} ${CARDS_UNIFIED_SHADOWS.footer} flex items-center justify-between`}>
        {guidedMode ? (
          <>
            <div className="flex items-center gap-1.5">
              {CONFIG_TABS.map((tab, idx) => (
                <div
                  key={tab.id}
                  className="w-2 h-2 rounded-full transition-all"
                  style={{
                    backgroundColor: idx <= currentIndex
                      ? (tab.color === 'rainbow' ? agentColor : tab.color)
                      : 'hsl(var(--muted))',
                  }}
                />
              ))}
            </div>
            <motion.button
              onClick={handleNext}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold text-white transition-transform active:scale-95"
              style={{ backgroundColor: isLastTab ? currentColor : nextColor }}
              animate={{
                boxShadow: [
                  `0 0 0 0 ${isLastTab ? currentColor : nextColor}66`,
                  `0 0 0 8px ${isLastTab ? currentColor : nextColor}00`,
                  `0 0 0 0 ${isLastTab ? currentColor : nextColor}00`,
                ],
              }}
              transition={{ duration: 2, repeat: Infinity, ease: 'easeOut' }}
            >
              {isLastTab ? (
                <>
                  Done
                  <Check className="w-3.5 h-3.5" />
                </>
              ) : (
                <>
                  Next: {nextTab?.label}
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </motion.button>
          </>
        ) : (
          renderSaveIndicator()
        )}
      </div>
    </UnifiedCard>
  );
}
