import { useState } from 'react';
import { User, Target, Dna, History, Edit2, Plus, MapPin, Building2, Briefcase, Heart, Crosshair, Pencil, Check, X, Globe, Users, Clock, Calendar, Zap, Brain, MessageCircle, Shield } from 'lucide-react';
import damianAvatar from '@/assets/damian-profile-avatar.png';
import { UnifiedCard } from '@/components/ui/UnifiedCard';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  CARDS_UNIFIED_TYPOGRAPHY,
  CARDS_UNIFIED_BACKGROUNDS,
  CARDS_UNIFIED_SHADOWS,
  getAvatarBorderStyle,
} from '@/config/cardsUnified';

type Tab = 'profile' | 'goals' | 'preferences' | 'history';

interface UserGoal {
  id: string;
  text: string;
  linkedTaskCount: number;
}

interface UserProfileData {
  displayName: string;
  photoUrl?: string;
  company?: string;
  role?: string;
  industry?: string;
  location?: string;
  personalContext?: string;
  communicationNotes?: string;
  biggestPainPoint?: string;
  successDefinition90d?: string;
  favoriteColor?: string;
}

interface PreferencesData {
  channelPriority: string[];
  contactWindow: string;
  contactDays: string;
  timezone: string;
  frequency: string;
  tone: string;
  autonomy: string;
  aiComfort: string;
  workRhythm: string;
  personalityType: string;
  informationStyle: string;
  decisionStyle: string;
  energyPeak: string;
  focusBlocks: string;
  meetingLoad: string;
  weekendAvailable: string;
  familyContext: string;
  rapportHooks: string[];
}

interface HistoryEntry {
  id: string;
  field: string;
  value: string;
  source: 'research' | 'agent' | 'user';
  date: string;
}

interface UserProfileCardProps {
  userColor?: string;
  data?: UserProfileData;
  goals?: UserGoal[];
  preferences?: PreferencesData;
  history?: HistoryEntry[];
  onCreateTask?: (goalId: string) => void;
}

const SOURCE_COLORS: Record<string, string> = {
  research: 'hsl(var(--chart-1))',
  agent: 'hsl(var(--chart-4))',
  user: 'hsl(var(--chart-2))',
};

const DEMO_PROFILE: UserProfileData = {
  displayName: 'Damian',
  photoUrl: damianAvatar,
  company: 'Natyv.AI',
  role: 'Founder & CEO',
  industry: 'AI / SaaS',
  location: 'Austin, TX',
  personalContext: 'Family-oriented, values work-life balance',
  communicationNotes: 'Prefers text over email, checks texts immediately',
  biggestPainPoint: 'Launch speed + growth',
  successDefinition90d: 'Ship + acquire first cohort',
  favoriteColor: '#2563EB',
};

const DEMO_GOALS: UserGoal[] = [
  { id: '1', text: 'Grow monthly revenue by 20%', linkedTaskCount: 3 },
  { id: '2', text: 'Reduce response time to under 2 minutes', linkedTaskCount: 1 },
  { id: '3', text: 'Launch premium service tier', linkedTaskCount: 0 },
];

const DEMO_PREFERENCES: PreferencesData = {
  channelPriority: ['Text', 'Phone', 'Email'],
  contactWindow: '10am - 6pm, Mon-Fri',
  contactDays: 'Mon, Tue, Wed, Thu, Fri',
  timezone: 'CST (UTC-6)',
  frequency: 'As needed',
  tone: 'Direct but warm',
  autonomy: 'Proactive — take action, notify after',
  aiComfort: 'Very comfortable',
  workRhythm: 'Deep work mornings, meetings afternoons',
  personalityType: 'ENTJ — Commander',
  informationStyle: 'Bottom-line first, details on request',
  decisionStyle: 'Data-driven, fast',
  energyPeak: 'Morning (6am–12pm)',
  focusBlocks: '6am–10am daily',
  meetingLoad: 'Light — max 3/day',
  weekendAvailable: 'Emergency only',
  familyContext: '2 kids, coaches soccer Saturdays',
  rapportHooks: ['Austin foodie', 'Marathon runner', 'AI enthusiast'],
};

const DEMO_HISTORY: HistoryEntry[] = [
  { id: '1', field: 'Company', value: 'Natyv.AI', source: 'research', date: '2 weeks ago' },
  { id: '2', field: 'Pain point', value: 'Launch speed + growth', source: 'agent', date: '1 week ago' },
  { id: '3', field: 'Communication preference', value: 'Prefers text over email', source: 'agent', date: '5 days ago' },
  { id: '4', field: 'Success goal', value: 'Ship + acquire first cohort', source: 'user', date: '3 days ago' },
  { id: '5', field: 'Personality type', value: 'ENTJ — Commander', source: 'agent', date: '2 days ago' },
  { id: '6', field: 'Family context', value: '2 kids, coaches soccer Saturdays', source: 'agent', date: '1 day ago' },
];

// ── Inline Editable Field ─────────────────────────────────────────────────────
function EditableField({
  label,
  value,
  source,
  userColor,
  onSave,
  icon: Icon,
  fullWidth = false,
}: {
  label: string;
  value: string;
  source?: 'research' | 'agent' | 'user';
  userColor: string;
  onSave: (newValue: string) => void;
  icon?: typeof Building2;
  fullWidth?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [tmp, setTmp] = useState(value);

  const handleSave = () => {
    onSave(tmp);
    setEditing(false);
  };

  return (
    <div className={`p-2.5 rounded-lg ${CARDS_UNIFIED_BACKGROUNDS.fieldItem} border border-border/30 ${fullWidth ? 'col-span-2' : ''}`}>
      <div className="flex items-center justify-between mb-1">
        <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground uppercase tracking-wider`}>{label}</span>
        {!editing ? (
          <button onClick={() => { setTmp(value); setEditing(true); }} className="text-muted-foreground hover:text-foreground transition-colors">
            <Pencil className="w-3 h-3" />
          </button>
        ) : (
          <div className="flex gap-1">
            <button onClick={handleSave} className="text-green-500 hover:text-green-600"><Check className="w-3.5 h-3.5" /></button>
            <button onClick={() => setEditing(false)} className="text-muted-foreground hover:text-foreground"><X className="w-3.5 h-3.5" /></button>
          </div>
        )}
      </div>
      {editing ? (
        <input
          value={tmp}
          onChange={e => setTmp(e.target.value)}
          autoFocus
          className="w-full text-xs px-2 py-1.5 rounded border border-border/50 bg-background outline-none focus:border-primary"
          onKeyDown={e => { if (e.key === 'Enter') handleSave(); if (e.key === 'Escape') setEditing(false); }}
        />
      ) : (
        <p className={`${CARDS_UNIFIED_TYPOGRAPHY.value} text-foreground`}>{value}</p>
      )}
      {source && !editing && (
        <Badge
          variant="outline"
          className="mt-1.5 text-[9px] px-1.5 py-0 h-4 capitalize"
          style={{ color: SOURCE_COLORS[source], borderColor: `${SOURCE_COLORS[source]}40` }}
        >
          {source === 'agent' ? 'Agent learned' : source === 'research' ? 'Research' : 'You added'}
        </Badge>
      )}
    </div>
  );
}

// ── Editable Preference Row ───────────────────────────────────────────────────
function EditablePrefRow({
  label,
  value,
  onSave,
}: {
  label: string;
  value: string;
  onSave: (newValue: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [tmp, setTmp] = useState(value);

  const handleSave = () => {
    onSave(tmp);
    setEditing(false);
  };

  return (
    <div className={`flex items-center justify-between p-2.5 rounded-lg ${CARDS_UNIFIED_BACKGROUNDS.fieldItem} border border-border/30 gap-2`}>
      <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground flex-shrink-0`}>{label}</span>
      <div className="flex items-center gap-1.5 min-w-0">
        {editing ? (
          <>
            <input
              value={tmp}
              onChange={e => setTmp(e.target.value)}
              autoFocus
              className="text-xs px-2 py-1 rounded border border-border/50 bg-background outline-none focus:border-primary text-right min-w-0 flex-1"
              onKeyDown={e => { if (e.key === 'Enter') handleSave(); if (e.key === 'Escape') setEditing(false); }}
            />
            <button onClick={handleSave} className="text-green-500 hover:text-green-600 flex-shrink-0"><Check className="w-3.5 h-3.5" /></button>
            <button onClick={() => setEditing(false)} className="text-muted-foreground hover:text-foreground flex-shrink-0"><X className="w-3.5 h-3.5" /></button>
          </>
        ) : (
          <>
            <span className={`${CARDS_UNIFIED_TYPOGRAPHY.value} text-foreground text-right truncate`}>{value}</span>
            <button onClick={() => { setTmp(value); setEditing(true); }} className="text-muted-foreground hover:text-foreground transition-colors flex-shrink-0">
              <Pencil className="w-3 h-3" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────
export function UserProfileCard({
  userColor = '#2563EB',
  data: initialData = DEMO_PROFILE,
  goals: initialGoals = DEMO_GOALS,
  preferences: initialPrefs = DEMO_PREFERENCES,
  history = DEMO_HISTORY,
  onCreateTask,
}: UserProfileCardProps) {
  const [activeTab, setActiveTab] = useState<Tab>('profile');
  const [data, setData] = useState(initialData);
  const [goals, setGoals] = useState(initialGoals);
  const [preferences, setPreferences] = useState(initialPrefs);
  const [editingGoal, setEditingGoal] = useState<string | null>(null);
  const [tmpGoal, setTmpGoal] = useState('');
  const [newGoal, setNewGoal] = useState('');

  const tabs: { key: Tab; label: string }[] = [
    { key: 'profile', label: 'Profile' },
    { key: 'goals', label: 'Goals' },
    { key: 'preferences', label: 'Preferences/DNA' },
    { key: 'history', label: 'History' },
  ];

  const updateField = (field: keyof UserProfileData, value: string) => {
    setData(prev => ({ ...prev, [field]: value }));
  };

  const updatePref = (field: keyof PreferencesData, value: string) => {
    setPreferences(prev => ({ ...prev, [field]: value }));
  };

  // Profile fields — comprehensive from client_identity_profile schema
  const profileFields: { label: string; field: keyof UserProfileData; source: 'research' | 'agent' | 'user' }[] = [
    { label: 'Company', field: 'company', source: 'research' },
    { label: 'Role', field: 'role', source: 'research' },
    { label: 'Industry', field: 'industry', source: 'research' },
    { label: 'Location', field: 'location', source: 'research' },
    { label: 'Pain Point', field: 'biggestPainPoint', source: 'agent' },
    { label: 'Success (90d)', field: 'successDefinition90d', source: 'user' },
  ];

  // DNA/preferences fields — comprehensive from client_engagement_dna schema
  const prefFields: { label: string; field: keyof PreferencesData }[] = [
    { label: 'Channel Priority', field: 'channelPriority' },
    { label: 'Contact Window', field: 'contactWindow' },
    { label: 'Contact Days', field: 'contactDays' },
    { label: 'Timezone', field: 'timezone' },
    { label: 'Frequency', field: 'frequency' },
    { label: 'Tone / Style', field: 'tone' },
    { label: 'Agent Autonomy', field: 'autonomy' },
    { label: 'AI Comfort Level', field: 'aiComfort' },
    { label: 'Work Rhythm', field: 'workRhythm' },
    { label: 'Personality Type', field: 'personalityType' },
    { label: 'Info Style', field: 'informationStyle' },
    { label: 'Decision Style', field: 'decisionStyle' },
    { label: 'Energy Peak', field: 'energyPeak' },
    { label: 'Focus Blocks', field: 'focusBlocks' },
    { label: 'Meeting Load', field: 'meetingLoad' },
    { label: 'Weekends', field: 'weekendAvailable' },
    { label: 'Family Context', field: 'familyContext' },
  ];

  return (
    <UnifiedCard animated hoverable topBorderColor={userColor} className="p-0 overflow-hidden h-full flex flex-col">
      {/* Header */}
      <div className={`px-3 py-3 ${CARDS_UNIFIED_BACKGROUNDS.headerFooter} ${CARDS_UNIFIED_SHADOWS.header}`}>
        <div className="flex items-center gap-2.5">
          <Avatar className="w-9 h-9" style={getAvatarBorderStyle(userColor)}>
            {data.photoUrl && <AvatarImage src={data.photoUrl} alt={data.displayName} />}
            <AvatarFallback className="text-sm font-bold">{data.displayName?.[0]}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <h3 className={`${CARDS_UNIFIED_TYPOGRAPHY.title} text-foreground`}>{data.displayName}</h3>
            <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>Editable photo + color theme</p>
          </div>
          <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: userColor }} />
        </div>
      </div>

      {/* Tab row */}
      <div className="flex border-b border-border/30 px-2">
        {tabs.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`px-3 py-2 text-[11px] font-medium border-b-2 transition-colors ${
              activeTab === key
                ? 'border-current text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
            style={activeTab === key ? { borderColor: userColor, color: userColor } : undefined}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 p-3 overflow-y-auto">
        {activeTab === 'profile' && (
          <div className="grid grid-cols-2 gap-2">
            {profileFields.filter(f => data[f.field]).map(({ label, field, source }) => (
              <EditableField
                key={label}
                label={label}
                value={String(data[field] || '')}
                source={source}
                userColor={userColor}
                onSave={(v) => updateField(field, v)}
              />
            ))}
            {data.personalContext && (
              <EditableField
                label="Personal Context"
                value={data.personalContext}
                source="agent"
                userColor={userColor}
                onSave={(v) => updateField('personalContext', v)}
                fullWidth
              />
            )}
            {data.communicationNotes && (
              <EditableField
                label="Communication Notes"
                value={data.communicationNotes}
                source="agent"
                userColor={userColor}
                onSave={(v) => updateField('communicationNotes', v)}
                fullWidth
              />
            )}
          </div>
        )}

        {activeTab === 'goals' && (
          <div className="space-y-2">
            {goals.map((goal) => (
              <div key={goal.id} className={`p-2.5 rounded-lg ${CARDS_UNIFIED_BACKGROUNDS.fieldItem} border border-border/30`}>
                <div className="flex items-start justify-between gap-1.5">
                  {editingGoal === goal.id ? (
                    <div className="flex-1 flex items-center gap-1.5">
                      <input
                        value={tmpGoal}
                        onChange={e => setTmpGoal(e.target.value)}
                        autoFocus
                        className="flex-1 text-xs px-2 py-1.5 rounded border border-border/50 bg-background outline-none focus:border-primary"
                        onKeyDown={e => { if (e.key === 'Enter') { setGoals(prev => prev.map(g => g.id === goal.id ? { ...g, text: tmpGoal } : g)); setEditingGoal(null); } if (e.key === 'Escape') setEditingGoal(null); }}
                      />
                      <button onClick={() => { setGoals(prev => prev.map(g => g.id === goal.id ? { ...g, text: tmpGoal } : g)); setEditingGoal(null); }} className="text-green-500 hover:text-green-600"><Check className="w-3.5 h-3.5" /></button>
                      <button onClick={() => setEditingGoal(null)} className="text-muted-foreground hover:text-foreground"><X className="w-3.5 h-3.5" /></button>
                    </div>
                  ) : (
                    <>
                      <p className={`${CARDS_UNIFIED_TYPOGRAPHY.value} text-foreground flex-1`}>{goal.text}</p>
                      <button onClick={() => { setTmpGoal(goal.text); setEditingGoal(goal.id); }} className="text-muted-foreground hover:text-foreground transition-colors flex-shrink-0">
                        <Pencil className="w-3 h-3" />
                      </button>
                    </>
                  )}
                </div>
                {editingGoal !== goal.id && (
                  goal.linkedTaskCount > 0 ? (
                    <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground mt-1 block`}>
                      {goal.linkedTaskCount} linked task{goal.linkedTaskCount !== 1 ? 's' : ''}
                    </span>
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 text-[10px] mt-1 px-2 gap-1"
                      style={{ color: userColor }}
                      onClick={() => onCreateTask?.(goal.id)}
                    >
                      <Plus className="w-3 h-3" /> Create first task
                    </Button>
                  )
                )}
              </div>
            ))}
            {/* Add new goal */}
            <div className={`p-2.5 rounded-lg ${CARDS_UNIFIED_BACKGROUNDS.fieldItem} border border-dashed border-border/50`}>
              <div className="flex items-center gap-1.5">
                <input
                  value={newGoal}
                  onChange={e => setNewGoal(e.target.value)}
                  placeholder="Add a new goal…"
                  className="flex-1 text-xs px-2 py-1.5 rounded border border-border/50 bg-background outline-none focus:border-primary"
                  onKeyDown={e => {
                    if (e.key === 'Enter' && newGoal.trim()) {
                      setGoals(prev => [...prev, { id: String(Date.now()), text: newGoal.trim(), linkedTaskCount: 0 }]);
                      setNewGoal('');
                    }
                  }}
                />
                <button
                  onClick={() => {
                    if (newGoal.trim()) {
                      setGoals(prev => [...prev, { id: String(Date.now()), text: newGoal.trim(), linkedTaskCount: 0 }]);
                      setNewGoal('');
                    }
                  }}
                  className="px-2 py-1 rounded text-white text-xs"
                  style={{ backgroundColor: userColor }}
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            </div>
            <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground text-center pt-2`}>
              Want me to know you better? Add anything important to your profile.
            </p>
          </div>
        )}

        {activeTab === 'preferences' && (
          <div className="space-y-2">
            {prefFields.map(({ label, field }) => {
              const raw = preferences[field];
              const displayValue = Array.isArray(raw) ? raw.join(' → ') : String(raw);
              return (
                <EditablePrefRow
                  key={label}
                  label={label}
                  value={displayValue}
                  onSave={(v) => updatePref(field, v)}
                />
              );
            })}
            {/* Rapport hooks as tags */}
            <div className={`p-2.5 rounded-lg ${CARDS_UNIFIED_BACKGROUNDS.fieldItem} border border-border/30`}>
              <div className="flex items-center justify-between mb-1.5">
                <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground uppercase tracking-wider`}>Rapport Hooks</span>
                <button className="text-muted-foreground hover:text-foreground transition-colors">
                  <Pencil className="w-3 h-3" />
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {preferences.rapportHooks.map((hook, i) => (
                  <Badge key={i} variant="secondary" className="text-[10px]">{hook}</Badge>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="space-y-2">
            {history.map((entry) => (
              <div key={entry.id} className={`flex items-start gap-2.5 p-2.5 rounded-lg ${CARDS_UNIFIED_BACKGROUNDS.fieldItem} border border-border/30`}>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={`${CARDS_UNIFIED_TYPOGRAPHY.value} text-foreground`}>{entry.field}</span>
                    <Badge
                      variant="outline"
                      className="text-[9px] px-1.5 py-0 h-4 capitalize"
                      style={{ color: SOURCE_COLORS[entry.source], borderColor: `${SOURCE_COLORS[entry.source]}40` }}
                    >
                      {entry.source === 'agent' ? 'Agent learned' : entry.source === 'research' ? 'Research' : 'You added'}
                    </Badge>
                  </div>
                  <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground mt-0.5`}>{entry.value}</p>
                </div>
                <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground flex-shrink-0`}>{entry.date}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </UnifiedCard>
  );
}
