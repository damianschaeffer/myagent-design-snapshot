import { useState } from 'react';
import { Bot, Brain, Sliders, Activity, Heart, Sparkles, Zap, Shield, Star, ChevronUp } from 'lucide-react';
import { UnifiedCard } from '@/components/ui/UnifiedCard';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import {
  CARDS_UNIFIED_TYPOGRAPHY,
  CARDS_UNIFIED_BACKGROUNDS,
  CARDS_UNIFIED_SHADOWS,
  getAvatarBorderStyle,
} from '@/config/cardsUnified';

type Tab = 'profile' | 'soul' | 'style' | 'heartbeat';

interface AgentProfileCardProps {
  agentName: string;
  agentRole: string;
  agentColor?: string;
  avatarUrl?: string;
  agentEmoji?: string;
  personalityTraits?: string[];
  onClose?: () => void;
}

const DEMO_SOUL = {
  essence: "I am a warm, proactive business partner who treats every caller like family. I remember details, follow through on promises, and always put the owner's reputation first.",
  corePromises: [
    'Never miss a call during business hours',
    'Follow up with every lead within 5 minutes',
    'Learn and remember every repeat caller by name',
    'Send weekly performance reports every Friday',
  ],
  personality: {
    'Primary Trait': 'Warm & Professional',
    'Communication': 'Direct but caring',
    'Learning Style': 'Pattern recognition from calls',
    'Conflict Approach': 'De-escalate with empathy',
  },
  communicationStyle: {
    'Tone': 'Friendly and confident',
    'Greeting': 'Uses caller name when known',
    'Closing': 'Always confirms next steps',
    'Humor': 'Light, appropriate for context',
  },
};

const DEMO_HEARTBEAT = {
  cadence: '30-min heartbeat',
  mode: 'Launch-first focus',
  proactiveActions: 12,
  nextAction: "Send follow-up to 3 leads from yesterday's calls",
  relationshipStage: 'Growing',
};

export function AgentProfileCard({
  agentName,
  agentRole,
  agentColor = '#2563EB',
  avatarUrl,
  agentEmoji,
  personalityTraits = ['Friendly', 'Professional', 'Warm'],
  onClose,
}: AgentProfileCardProps) {
  const [activeTab, setActiveTab] = useState<Tab>('profile');

  const tabs: { key: Tab; label: string }[] = [
    { key: 'profile', label: 'Profile' },
    { key: 'soul', label: 'Soul' },
    { key: 'style', label: 'Operating Style' },
    { key: 'heartbeat', label: 'Heartbeat' },
  ];

  return (
    <UnifiedCard animated hoverable topBorderColor={agentColor} className="p-0 overflow-hidden h-full flex flex-col">
      {/* Header */}
      <div className={`px-3 py-3 ${CARDS_UNIFIED_BACKGROUNDS.headerFooter} ${CARDS_UNIFIED_SHADOWS.header}`}>
        <div className="flex items-center gap-2.5">
          <Avatar className="w-9 h-9" style={getAvatarBorderStyle(agentColor)}>
            {avatarUrl && <AvatarImage src={avatarUrl} alt={agentName} />}
            <AvatarFallback className="text-sm">{agentEmoji || agentName?.[0]}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <h3 className={`${CARDS_UNIFIED_TYPOGRAPHY.title} text-foreground`}>{agentName} Profile</h3>
            <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>Mirrors user card structure</p>
          </div>
          {onClose ? (
            <button onClick={onClose} className="p-1 hover:bg-muted/50 rounded-md transition-colors" aria-label="Minimize">
              <ChevronUp className="w-4 h-4 text-muted-foreground" />
            </button>
          ) : (
            <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: agentColor }} />
          )}
        </div>
      </div>

      {/* Tab row */}
      <div className="flex border-b border-border/30 px-2">
        {tabs.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`px-2.5 py-2 text-[11px] font-medium border-b-2 transition-colors whitespace-nowrap ${
              activeTab === key
                ? 'border-current text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
            style={activeTab === key ? { borderColor: agentColor, color: agentColor } : undefined}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 p-3 overflow-y-auto">
        {activeTab === 'profile' && (
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: 'Agent Role', value: agentRole, source: 'System' },
              { label: 'Tone', value: 'Direct, concise, proactive', source: 'Agent' },
              { label: 'Mode', value: DEMO_HEARTBEAT.mode, source: 'User directive' },
              { label: 'Cadence', value: DEMO_HEARTBEAT.cadence, source: 'System' },
            ].map(({ label, value, source }) => (
              <div key={label} className={`p-2.5 rounded-lg ${CARDS_UNIFIED_BACKGROUNDS.fieldItem} border border-border/30`}>
                <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground uppercase tracking-wider block mb-1`}>{label}</span>
                <p className={`${CARDS_UNIFIED_TYPOGRAPHY.value} text-foreground`}>{value}</p>
                <Badge variant="outline" className="mt-1.5 text-[9px] px-1.5 py-0 h-4" style={{ color: agentColor, borderColor: `${agentColor}40` }}>
                  {source}
                </Badge>
              </div>
            ))}
            {personalityTraits.length > 0 && (
              <div className={`col-span-2 p-2.5 rounded-lg ${CARDS_UNIFIED_BACKGROUNDS.fieldItem} border border-border/30`}>
                <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground uppercase tracking-wider block mb-1.5`}>Personality</span>
                <div className="flex flex-wrap gap-1.5">
                  {personalityTraits.map(trait => (
                    <Badge key={trait} variant="secondary" className="text-[10px] px-2 py-0.5">{trait}</Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'soul' && (
          <div className="space-y-3">
            <div className={`p-3 rounded-lg ${CARDS_UNIFIED_BACKGROUNDS.fieldItem} border border-border/30`}>
              <div className="flex items-center gap-1.5 mb-2">
                <Heart className="w-3 h-3" style={{ color: agentColor }} />
                <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground uppercase tracking-wider font-medium`}>Soul Essence</span>
              </div>
              <p className="text-xs text-foreground leading-relaxed">{DEMO_SOUL.essence}</p>
            </div>
            <div className={`p-3 rounded-lg ${CARDS_UNIFIED_BACKGROUNDS.fieldItem} border border-border/30`}>
              <div className="flex items-center gap-1.5 mb-2">
                <Shield className="w-3 h-3" style={{ color: agentColor }} />
                <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground uppercase tracking-wider font-medium`}>Core Promises</span>
              </div>
              <div className="space-y-1.5">
                {DEMO_SOUL.corePromises.map((p, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0" style={{ backgroundColor: agentColor }} />
                    <span className="text-xs text-foreground">{p}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'style' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className={`p-3 rounded-lg ${CARDS_UNIFIED_BACKGROUNDS.fieldItem} border border-border/30`}>
              <div className="flex items-center gap-1.5 mb-2">
                <Star className="w-3 h-3" style={{ color: agentColor }} />
                <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground uppercase tracking-wider font-medium`}>Personality</span>
              </div>
              <div className="space-y-2">
                {Object.entries(DEMO_SOUL.personality).map(([k, v]) => (
                  <div key={k}>
                    <span className="text-[10px] text-muted-foreground">{k}</span>
                    <p className="text-xs text-foreground">{v}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className={`p-3 rounded-lg ${CARDS_UNIFIED_BACKGROUNDS.fieldItem} border border-border/30`}>
              <div className="flex items-center gap-1.5 mb-2">
                <Sparkles className="w-3 h-3" style={{ color: agentColor }} />
                <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground uppercase tracking-wider font-medium`}>Communication</span>
              </div>
              <div className="space-y-2">
                {Object.entries(DEMO_SOUL.communicationStyle).map(([k, v]) => (
                  <div key={k}>
                    <span className="text-[10px] text-muted-foreground">{k}</span>
                    <p className="text-xs text-foreground">{v}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'heartbeat' && (
          <div className="space-y-2">
            {[
              { label: 'Relationship Stage', value: DEMO_HEARTBEAT.relationshipStage, icon: Heart },
              { label: 'Current Mode', value: DEMO_HEARTBEAT.mode, icon: Sliders },
              { label: 'Cadence', value: DEMO_HEARTBEAT.cadence, icon: Activity },
              { label: 'Proactive Actions', value: `${DEMO_HEARTBEAT.proactiveActions} completed`, icon: Zap },
            ].map(({ label, value, icon: Icon }) => (
              <div key={label} className={`flex items-center gap-2.5 p-2.5 rounded-lg ${CARDS_UNIFIED_BACKGROUNDS.fieldItem} border border-border/30`}>
                <Icon className="w-4 h-4 flex-shrink-0" style={{ color: agentColor }} />
                <div className="flex-1 min-w-0">
                  <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>{label}</span>
                  <p className={`${CARDS_UNIFIED_TYPOGRAPHY.value} text-foreground`}>{value}</p>
                </div>
              </div>
            ))}
            {DEMO_HEARTBEAT.nextAction && (
              <div className={`p-3 rounded-lg border border-border/30`} style={{ backgroundColor: `${agentColor}0D` }}>
                <div className="flex items-center gap-1.5 mb-1">
                  <Zap className="w-3 h-3" style={{ color: agentColor }} />
                  <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground uppercase tracking-wider font-medium`}>Next Action</span>
                </div>
                <p className="text-xs text-foreground">{DEMO_HEARTBEAT.nextAction}</p>
              </div>
            )}
          </div>
        )}
      </div>
    </UnifiedCard>
  );
}
