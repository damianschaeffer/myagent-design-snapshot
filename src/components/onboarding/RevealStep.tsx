import { useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { UnifiedCard } from '@/components/ui/UnifiedCard';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Sparkles, Rocket, CheckCircle2, Globe, MessageSquare, Palette } from 'lucide-react';
import BrandLogo from '@/components/BrandLogo';

interface RevealStepProps {
  agentName: string;
  avatarUrl: string;
  primaryColor: string;
  voiceName: string;
  personalityTraits: string[];
  businessName: string;
  enrichmentResult: {
    services: string[];
    brandVoice: string;
    faqs: string[];
    description: string;
  } | null;
  onLaunch: () => void;
  onBack: () => void;
}

export function RevealStep({
  agentName,
  avatarUrl,
  primaryColor,
  voiceName,
  personalityTraits,
  businessName,
  enrichmentResult,
  onLaunch,
  onBack,
}: RevealStepProps) {
  return (
    <div className="min-h-screen bg-muted/30">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border/50 bg-background/80 backdrop-blur-lg">
        <div className="max-w-2xl mx-auto flex items-center justify-between px-4 h-14">
          <BrandLogo height={28} />
          <span className="text-xs text-muted-foreground">Final Review</span>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        {/* Agent Reveal */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="text-center space-y-4"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
          >
            <Avatar
              className="h-24 w-24 mx-auto ring-4 ring-offset-4 ring-offset-background"
              style={{ boxShadow: `0 0 30px ${primaryColor}40, 0 0 0 4px ${primaryColor}` }}
            >
              {avatarUrl && <AvatarImage src={avatarUrl} alt={agentName} />}
              <AvatarFallback className="text-2xl font-bold" style={{ backgroundColor: primaryColor, color: 'white' }}>
                {agentName[0]}
              </AvatarFallback>
            </Avatar>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <h1 className="text-2xl font-bold text-foreground">Meet {agentName}</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Your AI agent for <span className="font-medium text-foreground">{businessName || 'your business'}</span>
            </p>
          </motion.div>
        </motion.div>

        {/* Agent Config Summary */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <UnifiedCard animated className="p-5">
            <div className="flex items-center gap-2 mb-4">
              <Palette className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-semibold text-foreground">Agent Identity</h3>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-xs text-muted-foreground">Voice</span>
                <p className="font-medium text-foreground">{voiceName || 'Default'}</p>
              </div>
              <div>
                <span className="text-xs text-muted-foreground">Brand Color</span>
                <div className="flex items-center gap-2 mt-0.5">
                  <div className="w-4 h-4 rounded-full border border-border" style={{ backgroundColor: primaryColor }} />
                  <span className="font-medium text-foreground text-xs">{primaryColor}</span>
                </div>
              </div>
              {personalityTraits.length > 0 && (
                <div className="col-span-2">
                  <span className="text-xs text-muted-foreground">Personality</span>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {personalityTraits.map(t => (
                      <Badge key={t} variant="secondary" className="text-[10px]">{t}</Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </UnifiedCard>
        </motion.div>

        {/* Enrichment Results — "What I already know" */}
        {enrichmentResult && (enrichmentResult.services.length > 0 || enrichmentResult.faqs.length > 0 || enrichmentResult.description) && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
          >
            <UnifiedCard animated className="p-5">
              <div className="flex items-center gap-2 mb-4">
                <Sparkles className="w-4 h-4 text-primary" />
                <h3 className="text-sm font-semibold text-foreground">
                  Here's what I already know about {businessName}
                </h3>
              </div>

              <div className="space-y-4">
                {enrichmentResult.description && (
                  <div>
                    <span className="text-xs text-muted-foreground flex items-center gap-1 mb-1">
                      <Globe className="w-3 h-3" /> About
                    </span>
                    <p className="text-sm text-foreground leading-relaxed">{enrichmentResult.description}</p>
                  </div>
                )}

                {enrichmentResult.services.length > 0 && (
                  <div>
                    <span className="text-xs text-muted-foreground mb-1 block">Services I Found</span>
                    <div className="flex flex-wrap gap-1.5">
                      {enrichmentResult.services.map((s, i) => (
                        <Badge key={i} variant="outline" className="text-[10px] gap-1">
                          <CheckCircle2 className="w-2.5 h-2.5 text-primary" />
                          {s}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {enrichmentResult.faqs.length > 0 && (
                  <div>
                    <span className="text-xs text-muted-foreground flex items-center gap-1 mb-1">
                      <MessageSquare className="w-3 h-3" /> Common Questions I Can Answer
                    </span>
                    <ul className="space-y-1">
                      {enrichmentResult.faqs.map((q, i) => (
                        <li key={i} className="text-xs text-foreground/80 pl-3 border-l-2 border-primary/30">
                          {q}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </UnifiedCard>
          </motion.div>
        )}

        {/* Actions */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.9 }}
          className="flex justify-between pt-2"
        >
          <Button variant="outline" onClick={onBack}>
            Back to Configure
          </Button>
          <Button
            onClick={onLaunch}
            className="gap-2 shadow-lg"
            style={{ backgroundColor: primaryColor }}
            size="lg"
          >
            <Rocket className="w-4 h-4" />
            Launch My Agent
          </Button>
        </motion.div>
      </main>
    </div>
  );
}
