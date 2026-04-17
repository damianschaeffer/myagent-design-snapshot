import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Loader2, Globe } from 'lucide-react';
import { ClientPanelConfigurator } from '@/components/client-panel/ClientPanelConfigurator';
import BrandLogo from '@/components/BrandLogo';

interface AgentConfig {
  primaryColor: string;
  secondaryColor: string;
  glowColor: string;
  avatarUrl: string;
  voiceName: string;
  personalityTraits: string[];
  agentName: string;
}

interface ConfigureStepProps {
  config: AgentConfig;
  onConfigChange: (config: AgentConfig) => void;
  onComplete: () => void;
  isEnriching: boolean;
  enrichmentComplete: boolean;
  businessName?: string | null;
}

export function ConfigureStep({
  config,
  onConfigChange,
  onComplete,
  isEnriching,
  enrichmentComplete,
  businessName,
}: ConfigureStepProps) {
  return (
    <div className="min-h-screen bg-muted/30">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border/50 bg-background/80 backdrop-blur-lg">
        <div className="max-w-2xl mx-auto flex items-center justify-between px-4 h-14">
          <BrandLogo height={28} />
          {/* Enrichment indicator */}
          <AnimatePresence>
            {isEnriching && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/50 px-3 py-1.5 rounded-full border border-border/50"
              >
                <Loader2 className="w-3 h-3 animate-spin text-primary" />
                <span>Learning about {businessName || 'your business'}...</span>
              </motion.div>
            )}
            {!isEnriching && enrichmentComplete && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex items-center gap-2 text-xs text-primary bg-primary/10 px-3 py-1.5 rounded-full border border-primary/20"
              >
                <Sparkles className="w-3 h-3" />
                <span>Business data ready!</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* Configurator */}
      <main className="max-w-2xl mx-auto px-4 py-8">
        <ClientPanelConfigurator
          config={config}
          onConfigChange={onConfigChange}
          onComplete={onComplete}
        />
      </main>
    </div>
  );
}
