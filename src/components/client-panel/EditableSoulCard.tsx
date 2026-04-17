import { useState } from 'react';
import { motion } from 'framer-motion';
import { Brain, Heart, Sparkles, Zap, X, Edit2, Check, ChevronDown, ChevronUp, Shield, Star } from 'lucide-react';
import { UnifiedCard } from '@/components/ui/UnifiedCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import {
  CARDS_UNIFIED_TYPOGRAPHY,
  CARDS_UNIFIED_BACKGROUNDS,
  CARDS_UNIFIED_SHADOWS,
} from '@/config/cardsUnified';

interface SoulData {
  soul_essence: string;
  relationship_stage: string;
  core_promises: string[];
  personality_snapshot: Record<string, string>;
  communication_style: Record<string, string>;
  proactive_actions_completed: number;
  next_best_action: string | null;
}

interface EditableSoulCardProps {
  agentColor?: string;
  onClose?: () => void;
  onSave?: (data: SoulData) => void;
}

const DEMO_SOUL: SoulData = {
  soul_essence: "I am a warm, proactive business partner who treats every caller like family. I remember details, follow through on promises, and always put the owner's reputation first. I'm learning to anticipate needs before they're spoken.",
  relationship_stage: 'Growing',
  core_promises: [
    'Never miss a call during business hours',
    'Follow up with every lead within 5 minutes',
    'Learn and remember every repeat caller by name',
    'Send weekly performance reports every Friday',
  ],
  personality_snapshot: {
    'Primary Trait': 'Warm & Professional',
    'Communication': 'Direct but caring',
    'Learning Style': 'Pattern recognition from calls',
    'Conflict Approach': 'De-escalate with empathy',
  },
  communication_style: {
    'Tone': 'Friendly and confident',
    'Greeting': 'Uses caller name when known',
    'Closing': 'Always confirms next steps',
    'Humor': 'Light, appropriate for context',
  },
  proactive_actions_completed: 12,
  next_best_action: 'Send follow-up to 3 leads from yesterday\'s calls',
};

const STAGE_OPTIONS = ['Emerging', 'Learning', 'Growing', 'Partnering', 'Thriving'];

export function EditableSoulCard({ agentColor = '#9333EA', onClose, onSave }: EditableSoulCardProps) {
  const [soul, setSoul] = useState<SoulData>(DEMO_SOUL);
  const [editingField, setEditingField] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [newPromise, setNewPromise] = useState('');

  const startEdit = (field: string, value: string) => {
    setEditingField(field);
    setEditValue(value);
  };

  const saveEdit = (field: string) => {
    setSoul(prev => ({ ...prev, [field]: editValue }));
    setEditingField(null);
    setEditValue('');
    onSave?.({ ...soul, [field]: editValue });
  };

  const cancelEdit = () => {
    setEditingField(null);
    setEditValue('');
  };

  const addPromise = () => {
    if (!newPromise.trim()) return;
    const updated = [...soul.core_promises, newPromise.trim()];
    setSoul(prev => ({ ...prev, core_promises: updated }));
    setNewPromise('');
    onSave?.({ ...soul, core_promises: updated });
  };

  const removePromise = (idx: number) => {
    const updated = soul.core_promises.filter((_, i) => i !== idx);
    setSoul(prev => ({ ...prev, core_promises: updated }));
    onSave?.({ ...soul, core_promises: updated });
  };

  const updateSnapshotValue = (section: 'personality_snapshot' | 'communication_style', key: string, value: string) => {
    setSoul(prev => ({
      ...prev,
      [section]: { ...prev[section], [key]: value },
    }));
  };

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
    >
      <UnifiedCard animated topBorderColor={agentColor} className="p-0 overflow-hidden">
        {/* Header */}
        <div className={`px-4 py-3 ${CARDS_UNIFIED_BACKGROUNDS.headerFooter} ${CARDS_UNIFIED_SHADOWS.header} flex items-center justify-between`}>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: agentColor }}>
              <Brain className="w-4 h-4 text-white" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-foreground">Agent Soul</h3>
              <p className="text-[10px] text-muted-foreground">Click any section to edit</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge
              className="cursor-pointer text-[10px] px-2 py-0.5"
              variant="outline"
              style={{ borderColor: agentColor, color: agentColor }}
            >
              {soul.relationship_stage}
              <ChevronDown className="w-2.5 h-2.5 ml-1" />
            </Badge>
            {onClose && (
              <button onClick={onClose} className="p-1 hover:bg-muted/50 rounded-md transition-colors" aria-label="Minimize">
                <ChevronUp className="w-4 h-4 text-muted-foreground" />
              </button>
            )}
          </div>
        </div>

        <div className="p-4 space-y-4">
          {/* Relationship Stage Selector */}
          <div className="flex flex-wrap gap-1.5">
            {STAGE_OPTIONS.map(stage => (
              <button
                key={stage}
                onClick={() => setSoul(prev => ({ ...prev, relationship_stage: stage }))}
                className={cn(
                  'px-2.5 py-1 rounded-full text-[10px] font-medium border transition-all',
                  soul.relationship_stage === stage
                    ? 'text-white border-transparent'
                    : 'text-muted-foreground border-border/50 bg-muted/20 hover:bg-muted/40'
                )}
                style={soul.relationship_stage === stage ? { backgroundColor: agentColor } : undefined}
              >
                {stage}
              </button>
            ))}
          </div>

          {/* Soul Essence - editable */}
          <div className="rounded-lg bg-muted/40 border border-border/30 p-3 group relative">
            <div className="flex items-center gap-1.5 mb-1.5">
              <Heart className="w-3 h-3" style={{ color: agentColor }} />
              <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Soul Essence</span>
              {editingField !== 'soul_essence' && (
                <button
                  onClick={() => startEdit('soul_essence', soul.soul_essence)}
                  className="ml-auto opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Edit2 className="w-3 h-3 text-muted-foreground hover:text-foreground" />
                </button>
              )}
            </div>
            {editingField === 'soul_essence' ? (
              <div className="space-y-2">
                <Textarea
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  className="text-xs min-h-[80px] bg-background"
                  autoFocus
                />
                <div className="flex gap-1.5 justify-end">
                  <Button variant="ghost" size="sm" className="h-6 text-[10px]" onClick={cancelEdit}>Cancel</Button>
                  <Button size="sm" className="h-6 text-[10px]" onClick={() => saveEdit('soul_essence')} style={{ backgroundColor: agentColor }}>
                    <Check className="w-3 h-3 mr-1" /> Save
                  </Button>
                </div>
              </div>
            ) : (
              <p className="text-xs text-foreground leading-relaxed cursor-pointer hover:text-foreground/80" onClick={() => startEdit('soul_essence', soul.soul_essence)}>
                {soul.soul_essence}
              </p>
            )}
          </div>

          {/* Core Promises - editable list */}
          <div className="rounded-lg bg-muted/40 border border-border/30 p-3">
            <div className="flex items-center gap-1.5 mb-2">
              <Shield className="w-3 h-3" style={{ color: agentColor }} />
              <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Core Promises</span>
              <Badge variant="secondary" className="text-[9px] h-4 px-1.5 ml-auto">{soul.core_promises.length}</Badge>
            </div>
            <div className="space-y-1.5">
              {soul.core_promises.map((promise, i) => (
                <div key={i} className="flex items-start gap-2 group/item">
                  <div className="w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0" style={{ backgroundColor: agentColor }} />
                  <span className="text-xs text-foreground flex-1">{promise}</span>
                  <button
                    onClick={() => removePromise(i)}
                    className="opacity-0 group-hover/item:opacity-100 transition-opacity flex-shrink-0"
                  >
                    <X className="w-3 h-3 text-muted-foreground hover:text-destructive" />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex gap-1.5 mt-2">
              <Input
                value={newPromise}
                onChange={(e) => setNewPromise(e.target.value)}
                placeholder="Add a promise..."
                className="h-7 text-xs flex-1"
                onKeyDown={(e) => e.key === 'Enter' && addPromise()}
              />
              <Button size="sm" variant="outline" className="h-7 text-[10px]" onClick={addPromise} disabled={!newPromise.trim()}>
                Add
              </Button>
            </div>
          </div>

          {/* Two-column: Personality + Communication */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Personality Snapshot */}
            <div className="rounded-lg bg-muted/40 border border-border/30 p-3">
              <div className="flex items-center gap-1.5 mb-2">
                <Star className="w-3 h-3" style={{ color: agentColor }} />
                <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Personality</span>
              </div>
              <div className="space-y-2">
                {Object.entries(soul.personality_snapshot).map(([key, val]) => (
                  <div key={key} className="group/field">
                    <span className="text-[10px] text-muted-foreground">{key}</span>
                    <input
                      type="text"
                      value={val}
                      onChange={(e) => updateSnapshotValue('personality_snapshot', key, e.target.value)}
                      className="block w-full text-xs text-foreground bg-transparent border-b border-transparent hover:border-border/50 focus:border-primary focus:outline-none py-0.5 transition-colors"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Communication Style */}
            <div className="rounded-lg bg-muted/40 border border-border/30 p-3">
              <div className="flex items-center gap-1.5 mb-2">
                <Sparkles className="w-3 h-3" style={{ color: agentColor }} />
                <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Communication</span>
              </div>
              <div className="space-y-2">
                {Object.entries(soul.communication_style).map(([key, val]) => (
                  <div key={key} className="group/field">
                    <span className="text-[10px] text-muted-foreground">{key}</span>
                    <input
                      type="text"
                      value={val}
                      onChange={(e) => updateSnapshotValue('communication_style', key, e.target.value)}
                      className="block w-full text-xs text-foreground bg-transparent border-b border-transparent hover:border-border/50 focus:border-primary focus:outline-none py-0.5 transition-colors"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Next Best Action + Stats footer */}
          <div className="flex items-center gap-4 pt-3 border-t border-border/30">
            <div className="flex items-center gap-1.5 flex-1 min-w-0">
              <Zap className="w-3 h-3 flex-shrink-0" style={{ color: agentColor }} />
              <span className="text-[10px] text-muted-foreground truncate">
                Next: {soul.next_best_action || 'Awaiting insights...'}
              </span>
            </div>
            <div className="flex items-center gap-1.5 flex-shrink-0">
              <Sparkles className="w-3 h-3" style={{ color: agentColor }} />
              <span className="text-[10px] text-muted-foreground">
                {soul.proactive_actions_completed} actions done
              </span>
            </div>
          </div>
        </div>
      </UnifiedCard>
    </motion.div>
  );
}
