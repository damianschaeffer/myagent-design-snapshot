import { useState, useEffect } from 'react';
import { Settings, Palette, User, Sparkles, Mic, ChevronUp, Save, FileText, Check, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { UnifiedCard } from '@/components/ui/UnifiedCard';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import {
  CARDS_UNIFIED_TYPOGRAPHY,
  CARDS_UNIFIED_BACKGROUNDS,
  CARDS_UNIFIED_SHADOWS,
  CARDS_UNIFIED_ICONS,
} from '@/config/cardsUnified';

interface AgentConfigCardProps {
  agentName: string;
  avatarUrl: string;
  primaryColor: string;
  voiceName: string;
  personalityTraits: string[];
  renderConfigurator: (subTab: string) => React.ReactNode;
  onClose?: () => void;
  onSave?: () => void;
  /** Guided setup step (0-4). null = setup complete / normal mode */
  guidedStep?: number | null;
  /** Called when user clicks "Next" to advance to next guided step */
  onStepComplete?: (completedStep: number) => void;
}

const CONFIG_TABS = [
  { id: 'basics', label: 'Basics', icon: FileText, color: '#2563EB' }, // Blue
  { id: 'avatar', label: 'Avatar', icon: User, color: '#16A34A' }, // Green
  { id: 'personality', label: 'Personality', icon: Sparkles, color: '#9333EA' }, // Purple
  { id: 'voice', label: 'Voice', icon: Mic, color: '#DC2626' }, // Red
  { id: 'colors', label: 'Colors', icon: Palette, color: 'rainbow' }, // Rainbow gradient
];

const STEP_HINTS = [
  "Give your agent a name and role to get started",
  "Pick a face your callers will recognize",
  "Choose traits that match your brand's tone",
  "Select how your agent sounds on calls",
  "Now pick a color that fits the personality you've built",
];

export function AgentConfigCard({
  primaryColor,
  renderConfigurator,
  onClose,
  onSave,
  guidedStep,
  onStepComplete,
}: AgentConfigCardProps) {
  const isGuided = guidedStep !== undefined && guidedStep !== null;
  const [activeSubTab, setActiveSubTab] = useState(isGuided ? CONFIG_TABS[guidedStep ?? 0].id : 'basics');

  // Sync internal tab to guided step whenever it advances
  const currentGuidedTabId = isGuided ? CONFIG_TABS[guidedStep!].id : null;
  useEffect(() => {
    if (currentGuidedTabId) {
      setActiveSubTab(currentGuidedTabId);
    }
  }, [currentGuidedTabId]);

  const handleSave = () => {
    onSave?.();
    toast.success('Settings saved successfully');
  };

  const handleTabClick = (tabId: string, tabIndex: number) => {
    if (isGuided) {
      // Only allow clicking completed (past) tabs
      if (tabIndex <= guidedStep!) {
        setActiveSubTab(tabId);
      }
    } else {
      setActiveSubTab(tabId);
    }
  };

  const displayTabId = activeSubTab;

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
      className="overflow-hidden"
    >
      <UnifiedCard animated animationDelay={0} hoverable={false} topBorderColor="hsl(var(--muted-foreground))" className="overflow-hidden p-0">
         {/* Header */}
         <div className={`px-4 py-2.5 ${CARDS_UNIFIED_BACKGROUNDS.headerFooter} ${CARDS_UNIFIED_SHADOWS.header} flex items-center justify-between`}>
           <div className="flex items-center gap-3">
              <div
                className={CARDS_UNIFIED_ICONS.header.containerClass}
                style={{ backgroundColor: 'hsl(var(--foreground) / 0.8)' }}
              >
                <Settings className={CARDS_UNIFIED_ICONS.header.iconClass} strokeWidth={CARDS_UNIFIED_ICONS.header.iconStrokeWidth} style={{ color: 'white' }} />
             </div>
            <div>
              <h3 className={`${CARDS_UNIFIED_TYPOGRAPHY.title} text-foreground`}>Agent Settings</h3>
              {isGuided && (
                <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>
                  Step {guidedStep! + 1} of 5
                </p>
              )}
            </div>
           </div>
           <div className="flex items-center gap-2">
             {!isGuided && (
               <Button
                 size="sm"
                 onClick={handleSave}
                 className="text-xs gap-1.5 text-white h-7 px-3"
                 style={{ backgroundColor: 'hsl(var(--foreground) / 0.8)' }}
               >
                 <Save className="w-3 h-3" />
                 Save
               </Button>
             )}
             {onClose && !isGuided && (
               <button
                 onClick={onClose}
                 className="p-1 hover:bg-muted/50 rounded-md transition-colors"
                 aria-label="Minimize settings"
               >
                 <ChevronUp className="w-4 h-4 text-muted-foreground" />
               </button>
             )}
           </div>
         </div>

        {/* Progress bar during guided setup */}
        {isGuided && (
          <div className="px-4 pt-2">
            <Progress value={((guidedStep! + 1) / 5) * 100} className="h-1.5" />
          </div>
        )}

        {/* Tab navigation */}
        <div className="px-2.5 py-1.5 flex gap-1">
           {CONFIG_TABS.map((tab, index) => {
             const isActive = displayTabId === tab.id;
             const isCompleted = isGuided && index < guidedStep!;
             const isFuture = isGuided && index > guidedStep!;
             
              // Determine background color for the tab
              const isRainbowTab = tab.color === 'rainbow';
              const rainbowGradient = 'linear-gradient(90deg, #2563EB, #16A34A, #9333EA, #DC2626, #EA580C)';
              let tabBg: string;
              if (isRainbowTab) {
                tabBg = isActive ? rainbowGradient : rainbowGradient;
              } else if (isActive) {
                tabBg = tab.color;
              } else {
                tabBg = tab.color + '66'; // Semi-transparent when inactive
              }
             
             return (
               <button
                 key={tab.id}
                 onClick={() => handleTabClick(tab.id, index)}
                 disabled={isFuture}
                 className={cn(
                   "flex items-center gap-1 px-2 py-1 rounded-md transition-all text-white text-[11px] font-medium flex-1 justify-center whitespace-nowrap relative",
                   isActive ? "shadow-sm" : "hover:opacity-90",
                   isFuture && "opacity-30 cursor-not-allowed"
                 )}
                 style={{ background: tabBg, opacity: isRainbowTab && !isActive ? 0.4 : undefined }}
               >
                 {isCompleted ? (
                   <Check className="w-3 h-3 flex-shrink-0" strokeWidth={3} />
                 ) : (
                   <tab.icon className="w-3 h-3 flex-shrink-0" strokeWidth={2} />
                 )}
                 {tab.label}
               </button>
             );
           })}
        </div>

        {/* Hint badge during guided setup */}
        {isGuided && displayTabId === currentGuidedTabId && (
          <motion.div
            key={`hint-${guidedStep}`}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            className="mx-4 mt-1 px-3 py-2 rounded-lg bg-primary/10 border border-primary/20"
          >
            <p className="text-xs text-primary font-medium">
              💡 {STEP_HINTS[guidedStep!]}
            </p>
          </motion.div>
        )}

        {/* Content area */}
        <div className="px-4 pb-2">
          <AnimatePresence mode="wait">
            <motion.div
              key={displayTabId}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              {renderConfigurator(displayTabId)}
            </motion.div>
          </AnimatePresence>
        </div>

         {/* Next button during guided setup */}
         {isGuided && (
           <div className="px-4 pb-3">
              {(() => {
                // Use the NEXT tab's color for the button (or current if on last step)
                const nextTab = guidedStep! < 4 ? CONFIG_TABS[guidedStep! + 1] : CONFIG_TABS[guidedStep!];
                const nextColor = nextTab.color;
                const isRainbow = nextColor === 'rainbow';
                const rainbowGradient = 'linear-gradient(90deg, #2563EB, #16A34A, #9333EA, #DC2626, #EA580C)';
                return (
                  <Button
                    onClick={() => onStepComplete?.(guidedStep!)}
                    className="w-full gap-2 text-white"
                    style={{ 
                      background: isRainbow ? rainbowGradient : nextColor
                    }}
                  >
                   {guidedStep! < 4 ? (
                     <>
                       Next: {CONFIG_TABS[guidedStep! + 1].label}
                       <ArrowRight className="w-4 h-4" />
                     </>
                   ) : (
                     <>
                       Complete Setup ✨
                     </>
                   )}
                 </Button>
               );
             })()}
           </div>
         )}

        {/* Footer */}
        <div className={`px-4 py-2.5 ${CARDS_UNIFIED_BACKGROUNDS.headerFooter} ${CARDS_UNIFIED_SHADOWS.footer}`}>
          <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>
            {isGuided ? `${guidedStep! + 1} of 5 steps complete` : 'Changes are previewed in real-time'}
          </p>
        </div>
      </UnifiedCard>
    </motion.div>
  );
}
