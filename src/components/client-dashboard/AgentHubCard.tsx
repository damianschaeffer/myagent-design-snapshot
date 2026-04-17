import { useState } from 'react';
import { Heart, Shield, Star, Sparkles, Sliders, Activity, Zap, Pencil, Plus, X, Check, ChevronUp } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { UnifiedCard } from '@/components/ui/UnifiedCard';
import {
  CARDS_UNIFIED_ICONS,
  CARDS_UNIFIED_TYPOGRAPHY,
  CARDS_UNIFIED_BACKGROUNDS,
  CARDS_UNIFIED_SHADOWS,
  CARDS_UNIFIED_LAYOUT,
} from '@/config/cardsUnified';

const DEMO_SOUL = {
  essence: "I am a warm, proactive business partner who treats every caller like family. I remember details, follow through on promises, and always put the owner's reputation first.",
  corePromises: [
    'Never miss a call during business hours',
    'Follow up with every lead within 5 minutes',
    'Learn and remember every repeat caller by name',
    'Send weekly performance reports every Friday',
  ],
  style: {
    'Primary Trait': 'Warm & Professional',
    Communication: 'Direct but caring',
    'Learning Style': 'Pattern recognition from calls',
    'Conflict Approach': 'De-escalate with empathy',
  },
  voice: {
    Tone: 'Friendly and confident',
    Greeting: 'Uses caller name when known',
    Closing: 'Always confirms next steps',
    Humor: 'Light, appropriate for context',
  },
};

const DEMO_HEARTBEAT = {
  cadence: '30-min heartbeat',
  mode: 'Launch-first focus',
  nextAction: "Send follow-up to 3 leads from yesterday's calls",
  relationshipStage: 'Growing',
};

interface AgentHubCardProps {
  agentColor?: string;
  agentName?: string;
  personalityTraits?: string[];
  onClose?: () => void;
}

export function AgentHubCard({
  agentColor = 'hsl(var(--primary))',
  agentName = 'Your agent',
  personalityTraits = ['Friendly', 'Professional', 'Warm'],
  onClose,
}: AgentHubCardProps) {

  // Soul editable state
  const [soulTraits, setSoulTraits] = useState<string[]>(personalityTraits);
  const [soulTone, setSoulTone] = useState('Direct, concise, proactive');
  const [soulEssence, setSoulEssence] = useState(DEMO_SOUL.essence);
  const [soulPromises, setSoulPromises] = useState<string[]>(DEMO_SOUL.corePromises);
  const [soulStyle, setSoulStyle] = useState<Record<string, string>>(DEMO_SOUL.style);
  const [soulVoice, setSoulVoice] = useState<Record<string, string>>(DEMO_SOUL.voice);
  const [soulHeartbeat, setSoulHeartbeat] = useState({
    relationshipStage: DEMO_HEARTBEAT.relationshipStage,
    mode: DEMO_HEARTBEAT.mode,
    cadence: DEMO_HEARTBEAT.cadence,
    nextAction: DEMO_HEARTBEAT.nextAction,
  });

  const [editingSection, setEditingSection] = useState<string | null>(null);
  const [tmpTraits, setTmpTraits] = useState<string[]>([]);
  const [tmpTone, setTmpTone] = useState('');
  const [tmpEssence, setTmpEssence] = useState('');
  const [tmpPromises, setTmpPromises] = useState<string[]>([]);
  const [tmpStyle, setTmpStyle] = useState<Record<string, string>>({});
  const [tmpVoice, setTmpVoice] = useState<Record<string, string>>({});
  const [tmpHeartbeat, setTmpHeartbeat] = useState<Record<string, string>>({});
  const [newPromiseInput, setNewPromiseInput] = useState('');

  const startEdit = (section: string) => {
    setEditingSection(section);
    if (section === 'personality') setTmpTraits([...soulTraits]);
    if (section === 'tone') setTmpTone(soulTone);
    if (section === 'essence') setTmpEssence(soulEssence);
    if (section === 'promises') { setTmpPromises([...soulPromises]); setNewPromiseInput(''); }
    if (section === 'style') setTmpStyle({ ...soulStyle });
    if (section === 'voice') setTmpVoice({ ...soulVoice });
    if (section === 'heartbeat') setTmpHeartbeat({ ...soulHeartbeat });
  };

  const cancelEdit = () => setEditingSection(null);

  const saveEdit = (section: string) => {
    if (section === 'personality') setSoulTraits(tmpTraits.filter(t => t.trim()));
    if (section === 'tone') setSoulTone(tmpTone);
    if (section === 'essence') setSoulEssence(tmpEssence);
    if (section === 'promises') setSoulPromises(tmpPromises.filter(p => p.trim()));
    if (section === 'style') setSoulStyle(tmpStyle);
    if (section === 'voice') setSoulVoice(tmpVoice);
    if (section === 'heartbeat') setSoulHeartbeat(tmpHeartbeat as typeof soulHeartbeat);
    setEditingSection(null);
  };


  const EditHeader = ({ icon: Icon, label, section }: { icon: typeof Heart; label: string; section: string }) => (
    <div className="flex items-center justify-between mb-1.5">
      <div className="flex items-center gap-1.5">
        <Icon className="w-3 h-3" style={{ color: agentColor }} />
        <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground uppercase tracking-wider font-medium`}>{label}</span>
      </div>
      {editingSection !== section
        ? <button onClick={() => startEdit(section)} className="text-muted-foreground hover:text-foreground transition-colors"><Pencil className="w-3 h-3" /></button>
        : <div className="flex gap-1">
            <button onClick={() => saveEdit(section)} className="text-green-500 hover:text-green-600"><Check className="w-3.5 h-3.5" /></button>
            <button onClick={cancelEdit} className="text-muted-foreground hover:text-foreground"><X className="w-3.5 h-3.5" /></button>
          </div>
      }
    </div>
  );

  return (
    <UnifiedCard animated animationDelay={0.2} hoverable={false} topBorderColor={agentColor} className="flex flex-col overflow-hidden p-0">
      {/* Header — identical pattern to Intelligence/Memory/Tasks */}
      <div className={`${CARDS_UNIFIED_LAYOUT.headerHeight} px-3 ${CARDS_UNIFIED_BACKGROUNDS.headerFooter} ${CARDS_UNIFIED_SHADOWS.header} flex items-center justify-between`}>
        <div className="flex items-center gap-2">
          <div className={CARDS_UNIFIED_ICONS.header.containerClass} style={{ backgroundColor: agentColor }}>
            <Heart className={CARDS_UNIFIED_ICONS.header.iconClass} strokeWidth={CARDS_UNIFIED_ICONS.header.iconStrokeWidth} />
          </div>
          <div>
            <h3 className={`${CARDS_UNIFIED_TYPOGRAPHY.title} text-foreground whitespace-nowrap`}><span className="text-red-500">My</span>Soul</h3>
            <p className={`${CARDS_UNIFIED_TYPOGRAPHY.subtitle} text-muted-foreground whitespace-nowrap`}>
              Personality traits grow with every conversation
            </p>
          </div>
        </div>
        {onClose && (
          <button onClick={onClose} className="p-1 hover:bg-muted/50 rounded-md transition-colors" aria-label="Minimize">
            <ChevronUp className="w-4 h-4 text-muted-foreground" />
          </button>
        )}
      </div>


      {/* Content */}
      <div className="flex-1 overflow-y-auto max-h-[500px]">
        <div className="p-3 space-y-3">
                {/* Personality */}
                <div className={`p-2.5 rounded-lg ${CARDS_UNIFIED_BACKGROUNDS.fieldItem} border border-border/30`}>
                  <EditHeader icon={Sparkles} label="Personality" section="personality" />
                  {editingSection === 'personality' ? (
                    <div className="space-y-2">
                      <input value={tmpTraits.join(', ')} onChange={e => setTmpTraits(e.target.value.split(',').map(s => s.trim()).filter(Boolean))} placeholder="Friendly, Professional, Warm…" className="w-full text-xs px-2 py-1.5 rounded border border-border/50 bg-background outline-none focus:border-primary" />
                      <p className="text-[10px] text-muted-foreground">Separate traits with commas</p>
                    </div>
                  ) : (
                    <p className={`${CARDS_UNIFIED_TYPOGRAPHY.value} text-foreground`}>{soulTraits.join(', ')}</p>
                  )}
                </div>

                {/* Tone */}
                <div className={`p-2.5 rounded-lg ${CARDS_UNIFIED_BACKGROUNDS.fieldItem} border border-border/30`}>
                  <EditHeader icon={Sliders} label="Tone" section="tone" />
                  {editingSection === 'tone'
                    ? <input value={tmpTone} onChange={e => setTmpTone(e.target.value)} className="w-full text-xs px-2 py-1.5 rounded border border-border/50 bg-background outline-none focus:border-primary" />
                    : <p className={`${CARDS_UNIFIED_TYPOGRAPHY.value} text-foreground`}>{soulTone}</p>
                  }
                </div>

                {/* Soul Essence */}
                <div className={`p-3 rounded-lg ${CARDS_UNIFIED_BACKGROUNDS.fieldItem} border border-border/30`}>
                  <EditHeader icon={Heart} label="Soul Essence" section="essence" />
                  {editingSection === 'essence'
                    ? <textarea value={tmpEssence} onChange={e => setTmpEssence(e.target.value)} rows={4} className="w-full text-xs px-2 py-1.5 rounded border border-border/50 bg-background outline-none focus:border-primary resize-none leading-relaxed" />
                    : <p className="text-xs text-foreground leading-relaxed">{soulEssence}</p>
                  }
                </div>

                {/* Core Promises */}
                <div className={`p-3 rounded-lg ${CARDS_UNIFIED_BACKGROUNDS.fieldItem} border border-border/30`}>
                  <EditHeader icon={Shield} label="Core Promises" section="promises" />
                  {editingSection === 'promises' ? (
                    <div className="space-y-2">
                      {tmpPromises.map((p, i) => (
                        <div key={i} className="flex items-center gap-1.5">
                          <div className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: agentColor }} />
                          <input value={p} onChange={e => setTmpPromises(prev => prev.map((v, idx) => idx === i ? e.target.value : v))} className="flex-1 text-xs px-2 py-1 rounded border border-border/50 bg-background outline-none focus:border-primary" />
                          <button onClick={() => setTmpPromises(prev => prev.filter((_, idx) => idx !== i))}><X className="w-3 h-3 text-muted-foreground hover:text-destructive" /></button>
                        </div>
                      ))}
                      <div className="flex gap-1.5">
                        <input value={newPromiseInput} onChange={e => setNewPromiseInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && newPromiseInput.trim()) { setTmpPromises(prev => [...prev, newPromiseInput.trim()]); setNewPromiseInput(''); } }} placeholder="Add promise…" className="flex-1 text-xs px-2 py-1 rounded border border-border/50 bg-background outline-none focus:border-primary" />
                        <button onClick={() => { if (newPromiseInput.trim()) { setTmpPromises(prev => [...prev, newPromiseInput.trim()]); setNewPromiseInput(''); } }} className="px-2 py-1 rounded text-white text-xs" style={{ backgroundColor: agentColor }}><Plus className="w-3 h-3" /></button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {soulPromises.map((p, i) => (
                        <div key={i} className="flex items-start gap-2">
                          <div className="w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0" style={{ backgroundColor: agentColor }} />
                          <span className="text-xs text-foreground">{p}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Style + Voice */}
                <div className={`p-3 rounded-lg ${CARDS_UNIFIED_BACKGROUNDS.fieldItem} border border-border/30`}>
                  <EditHeader icon={Star} label="Style" section="style" />
                  <div className="space-y-2">
                    {Object.entries(editingSection === 'style' ? tmpStyle : soulStyle).map(([k, v]) => (
                      <div key={k}>
                        <span className="text-[10px] text-muted-foreground">{k}</span>
                        {editingSection === 'style'
                          ? <input value={v} onChange={e => setTmpStyle(prev => ({ ...prev, [k]: e.target.value }))} className="w-full text-xs px-1.5 py-0.5 rounded border border-border/50 bg-background outline-none focus:border-primary mt-0.5" />
                          : <p className="text-xs text-foreground">{v}</p>
                        }
                      </div>
                    ))}
                  </div>
                </div>
                <div className={`p-3 rounded-lg ${CARDS_UNIFIED_BACKGROUNDS.fieldItem} border border-border/30`}>
                  <EditHeader icon={Sparkles} label="Voice" section="voice" />
                  <div className="space-y-2">
                    {Object.entries(editingSection === 'voice' ? tmpVoice : soulVoice).map(([k, v]) => (
                      <div key={k}>
                        <span className="text-[10px] text-muted-foreground">{k}</span>
                        {editingSection === 'voice'
                          ? <input value={v} onChange={e => setTmpVoice(prev => ({ ...prev, [k]: e.target.value }))} className="w-full text-xs px-1.5 py-0.5 rounded border border-border/50 bg-background outline-none focus:border-primary mt-0.5" />
                          : <p className="text-xs text-foreground">{v}</p>
                        }
                      </div>
                    ))}
                  </div>
                </div>

                {/* Heartbeat */}
                <div className={`p-3 rounded-lg ${CARDS_UNIFIED_BACKGROUNDS.fieldItem} border border-border/30`}>
                  <EditHeader icon={Activity} label="Heartbeat" section="heartbeat" />
                <div className="space-y-2">
                    {([
                      { key: 'relationshipStage', label: 'Relationship Stage', icon: Heart },
                      { key: 'mode', label: 'Current Mode', icon: Sliders },
                      { key: 'cadence', label: 'Cadence', icon: Activity },
                    ] as const).map(({ key, label, icon: Icon }) => (
                      <div key={key} className="flex items-start gap-2">
                        <Icon className="w-3 h-3 flex-shrink-0 mt-0.5" style={{ color: agentColor }} />
                        <div className="flex-1 min-w-0">
                          <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>{label}</span>
                          {editingSection === 'heartbeat'
                            ? <input value={tmpHeartbeat[key] ?? soulHeartbeat[key]} onChange={e => setTmpHeartbeat(prev => ({ ...prev, [key]: e.target.value }))} className="w-full text-xs px-1.5 py-0.5 rounded border border-border/50 bg-background outline-none focus:border-primary mt-0.5" />
                            : <p className={`${CARDS_UNIFIED_TYPOGRAPHY.value} text-foreground`}>{soulHeartbeat[key]}</p>
                          }
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Next Action */}
                <div className="p-3 rounded-lg border border-border/30" style={{ backgroundColor: `${agentColor}0D` }}>
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-1.5">
                      <Zap className="w-3 h-3" style={{ color: agentColor }} />
                      <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground uppercase tracking-wider font-medium`}>Next Action</span>
                    </div>
                    {editingSection !== 'nextAction'
                      ? <button onClick={() => { setEditingSection('nextAction'); setTmpHeartbeat({ nextAction: soulHeartbeat.nextAction }); }} className="text-muted-foreground hover:text-foreground transition-colors"><Pencil className="w-3 h-3" /></button>
                      : <div className="flex gap-1">
                          <button onClick={() => { setSoulHeartbeat(prev => ({ ...prev, nextAction: tmpHeartbeat['nextAction'] ?? prev.nextAction })); setEditingSection(null); }} className="text-green-500 hover:text-green-600"><Check className="w-3.5 h-3.5" /></button>
                          <button onClick={cancelEdit} className="text-muted-foreground hover:text-foreground"><X className="w-3.5 h-3.5" /></button>
                        </div>
                    }
                  </div>
                  {editingSection === 'nextAction'
                    ? <textarea value={tmpHeartbeat['nextAction'] ?? soulHeartbeat.nextAction} onChange={e => setTmpHeartbeat(prev => ({ ...prev, nextAction: e.target.value }))} rows={2} className="w-full text-xs px-2 py-1.5 rounded border border-border/50 bg-background outline-none focus:border-primary resize-none" />
                    : <p className="text-xs text-foreground">{soulHeartbeat.nextAction}</p>
                  }
                </div>
        </div>
      </div>

      {/* Footer — identical pattern to other cards */}
      <div className={`mt-auto px-3 py-2 ${CARDS_UNIFIED_BACKGROUNDS.headerFooter} ${CARDS_UNIFIED_SHADOWS.footer} flex items-center justify-between`}>
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: agentColor }} />
          <span className={`${CARDS_UNIFIED_TYPOGRAPHY.footerStatus} text-foreground`}>
            {`${agentName}'s soul grows with every conversation`}
          </span>
        </div>
      </div>
    </UnifiedCard>
  );
}
