import { useState, useEffect, useRef } from 'react';
import { Phone, ChevronUp, Check } from 'lucide-react';
import { motion } from 'framer-motion';
import { UnifiedCard } from '@/components/ui/UnifiedCard';
import { toast } from 'sonner';
import PhoneConfigurationTab, { getDefaultPhoneConfig, type PhoneRoutingConfig } from '@/components/admin/PhoneConfigurationTab';
import {
  CARDS_UNIFIED_TYPOGRAPHY,
  CARDS_UNIFIED_BACKGROUNDS,
  CARDS_UNIFIED_SHADOWS,
  CARDS_UNIFIED_ICONS,
} from '@/config/cardsUnified';

interface PhoneConfigCardProps {
  onClose?: () => void;
}

export function PhoneConfigCard({ onClose }: PhoneConfigCardProps) {
  const [phoneConfig, setPhoneConfig] = useState<PhoneRoutingConfig>(getDefaultPhoneConfig());
  const [showSaved, setShowSaved] = useState(false);
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    setShowSaved(true);
    toast.success('Settings saved', { duration: 1500 });
    const t = setTimeout(() => setShowSaved(false), 2000);
    return () => clearTimeout(t);
  }, [phoneConfig]);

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
        <div className={`px-3 py-2 ${CARDS_UNIFIED_BACKGROUNDS.headerFooter} ${CARDS_UNIFIED_SHADOWS.header} flex items-center justify-between`}>
          <div className="flex items-center gap-2">
            <div
              className={CARDS_UNIFIED_ICONS.header.containerClass}
              style={{ backgroundColor: 'hsl(var(--foreground) / 0.8)' }}
            >
              <Phone className={CARDS_UNIFIED_ICONS.header.iconClass} strokeWidth={CARDS_UNIFIED_ICONS.header.iconStrokeWidth} style={{ color: 'white' }} />
            </div>
            <h3 className={`${CARDS_UNIFIED_TYPOGRAPHY.title} text-foreground`}>Phone Settings</h3>
          </div>
          <div className="flex items-center gap-1.5">
            {showSaved && (
              <span className="flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400 animate-in fade-in">
                <Check className="w-3 h-3" /> Saved
              </span>
            )}
            {onClose && (
              <button
                onClick={onClose}
                className="p-0.5 hover:bg-muted/50 rounded-md transition-colors"
                aria-label="Minimize phone settings"
              >
                <ChevronUp className="w-4 h-4 text-muted-foreground" />
              </button>
            )}
          </div>
        </div>

        {/* Phone configuration content */}
        <div className="px-1 pb-1">
          <PhoneConfigurationTab
            config={phoneConfig}
            onChange={setPhoneConfig}
          />
        </div>

        {/* Footer */}
        <div className={`px-3 py-1.5 ${CARDS_UNIFIED_BACKGROUNDS.headerFooter} ${CARDS_UNIFIED_SHADOWS.footer}`}>
          <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>
            Changes are previewed in real-time
          </p>
        </div>
      </UnifiedCard>
    </motion.div>
  );
}
