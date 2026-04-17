import { useState, useRef, useEffect, useCallback } from 'react';
import { ChevronDown, ChevronUp, Moon, Sun, Pencil, Check, X, Plus, User, Phone, Mail, Building2, MapPin, Briefcase, Globe, Linkedin, MessageSquare, Target, Clock, Heart, Flag, Calendar, HelpCircle, Zap, Brain, Activity, CheckSquare, Coffee, Menu as MenuIcon, CreditCard, Shield, Bell, LifeBuoy, ArrowUpCircle, PauseCircle, XCircle, LogOut, KeyRound, FileText, ExternalLink, ChevronRight, MessageCircle, Eye, EyeOff, Loader2, Sparkles, Facebook, Instagram, Twitter, Video, Star, Map } from 'lucide-react';
import { useTheme } from 'next-themes';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AnimatePresence, motion } from 'framer-motion';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import BrandLogo from '@/components/BrandLogo';
import {
  CARDS_UNIFIED_TYPOGRAPHY,
  CARDS_UNIFIED_BACKGROUNDS,
  CARDS_UNIFIED_ICONS,
} from '@/config/cardsUnified';
import type { LucideIcon } from 'lucide-react';
import type { DashboardSection } from '@/components/client-dashboard/AgentIdentityCard';
import { SECTION_COLORS } from '@/components/client-dashboard/AgentIdentityCard';

// ── Types ─────────────────────────────────────────────────────────────────────
type ProfileTab = 'profile' | 'preferences' | 'goals' | 'account';

interface ContactData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  linkedin: string;
  facebook: string;
  instagram: string;
  twitter: string;
  tiktok: string;
  youtube: string;
  yelp: string;
  googleBusiness: string;
  website: string;
  preferredContact: string;
  company: string;
  role: string;
  industry: string;
  location: string;
  personalContext: string;
  communicationNotes: string;
  biggestPainPoint: string;
  successDefinition90d: string;
}

interface UserGoal {
  id: string;
  text: string;
  linkedTaskCount: number;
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

// ── Dropdown options for selector fields ──────────────────────────────────────
const FIELD_OPTIONS: Record<string, string[]> = {
  preferredContact: ['Text message', 'Phone call', 'Email', 'In-person', 'Video call'],
  industry: ['AI / SaaS', 'Healthcare', 'Real Estate', 'Legal', 'Finance', 'Retail', 'Beauty / Wellness', 'Construction', 'Education', 'Marketing', 'Hospitality', 'Automotive', 'Consulting', 'E-commerce', 'Non-profit'],
  tone: ['Direct but warm', 'Professional', 'Casual', 'Formal', 'Friendly', 'Empathetic', 'Concise'],
  autonomy: ['Conservative — always ask first', 'Balanced — ask for big decisions', 'Proactive — take action, notify after', 'Full auto — handle everything'],
  aiComfort: ['Very comfortable', 'Comfortable', 'Somewhat cautious', 'Prefer human oversight'],
  workRhythm: ['Deep work mornings, meetings afternoons', 'Meetings mornings, deep work afternoons', 'Flexible throughout day', 'Night owl — late start', 'Split shift'],
  personalityType: ['INTJ — Architect', 'INTP — Logician', 'ENTJ — Commander', 'ENTP — Debater', 'INFJ — Advocate', 'INFP — Mediator', 'ENFJ — Protagonist', 'ENFP — Campaigner', 'ISTJ — Logistician', 'ISFJ — Defender', 'ESTJ — Executive', 'ESFJ — Consul', 'ISTP — Virtuoso', 'ISFP — Adventurer', 'ESTP — Entrepreneur', 'ESFP — Entertainer'],
  informationStyle: ['Bottom-line first, details on request', 'Detailed and thorough', 'Visual / charts preferred', 'Bullet points / summaries', 'Story-based / narrative'],
  decisionStyle: ['Data-driven, fast', 'Collaborative, consensus', 'Intuitive, gut feeling', 'Deliberate, needs time', 'Delegator'],
  energyPeak: ['Early morning (5am–9am)', 'Morning (9am–12pm)', 'Afternoon (12pm–5pm)', 'Evening (5pm–9pm)', 'Night (9pm+)'],
  focusBlocks: ['6am–10am daily', '9am–12pm daily', '1pm–4pm daily', 'Varies by day', 'No set blocks'],
  meetingLoad: ['Minimal — max 1/day', 'Light — max 3/day', 'Moderate — 4-6/day', 'Heavy — 7+/day'],
  weekendAvailable: ['Yes — anytime', 'Saturday only', 'Sunday only', 'Emergency only', 'Not available'],
  frequency: ['As needed', 'Daily check-in', 'Every few days', 'Weekly summary', 'Bi-weekly', 'Monthly'],
  timezone: ['EST (UTC-5)', 'CST (UTC-6)', 'MST (UTC-7)', 'PST (UTC-8)', 'AKST (UTC-9)', 'HST (UTC-10)', 'GMT (UTC+0)', 'CET (UTC+1)', 'IST (UTC+5:30)', 'JST (UTC+9)', 'AEST (UTC+10)'],
  contactDays: ['Mon–Fri', 'Mon, Tue, Wed, Thu, Fri', 'Mon, Wed, Fri', 'Tue, Thu', 'Every day', 'Weekdays + Saturday'],
};

// ── Icon mapping ──────────────────────────────────────────────────────────────
const FIELD_ICONS: Record<string, LucideIcon> = {
  firstName: User, lastName: User, email: Mail, phone: Phone,
  address: MapPin, city: MapPin, state: MapPin, zip: MapPin,
  linkedin: Linkedin, facebook: Facebook, instagram: Instagram,
  twitter: Twitter, tiktok: Video, youtube: Video,
  yelp: Star, googleBusiness: Map,
  website: Globe, preferredContact: MessageSquare,
  company: Building2, role: Briefcase, industry: Building2, location: MapPin,
  personalContext: Heart, communicationNotes: MessageSquare,
  biggestPainPoint: Target, successDefinition90d: Flag,
};

const PREF_ICONS: Record<string, LucideIcon> = {
  channelPriority: MessageSquare, contactWindow: Clock, contactDays: Calendar,
  timezone: Globe, frequency: Clock, tone: Heart, autonomy: Zap,
  aiComfort: Brain, workRhythm: Activity, personalityType: User,
  informationStyle: HelpCircle, decisionStyle: Target, energyPeak: Zap,
  focusBlocks: Clock, meetingLoad: Calendar, weekendAvailable: Calendar,
  familyContext: Heart,
};

// ── Empty defaults (will be populated from DB) ───────────────────────────────
const EMPTY_CONTACT: ContactData = {
  firstName: '', lastName: '', email: '', phone: '', address: '', city: '',
  state: '', zip: '', linkedin: '', facebook: '', instagram: '', twitter: '',
  tiktok: '', youtube: '', yelp: '', googleBusiness: '',
  website: '', preferredContact: '',
  company: '', role: '', industry: '', location: '',
  personalContext: '', communicationNotes: '',
  biggestPainPoint: '', successDefinition90d: '',
};

const EMPTY_GOALS: UserGoal[] = [];

const EMPTY_PREFERENCES: PreferencesData = {
  channelPriority: [], contactWindow: '', contactDays: '',
  timezone: '', frequency: '', tone: '', autonomy: '', aiComfort: '',
  workRhythm: '', personalityType: '', informationStyle: '', decisionStyle: '',
  energyPeak: '', focusBlocks: '', meetingLoad: '', weekendAvailable: '',
  familyContext: '', rapportHooks: [],
};

// ── Source tracking for fields ────────────────────────────────────────────────
type FieldSource = 'google' | 'website' | 'manual' | 'enriched' | null;
const SOURCE_LABELS: Record<string, { label: string; color: string }> = {
  google: { label: 'Google', color: 'hsl(var(--chart-1))' },
  website: { label: 'Website', color: 'hsl(var(--chart-4))' },
  manual: { label: 'Manual', color: 'hsl(var(--chart-2))' },
  enriched: { label: 'Auto-discovered', color: 'hsl(var(--chart-3))' },
};

const SOURCE_COLORS: Record<string, string> = {
  research: 'hsl(var(--chart-1))', agent: 'hsl(var(--chart-4))', user: 'hsl(var(--chart-2))',
};

// ── Pill style constants ──────────────────────────────────────────────────────
const PILL_CLASS = 'inline-flex items-center flex-shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-semibold leading-none whitespace-nowrap';
const PILL_CLASS_GAP = 'inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] font-semibold leading-none whitespace-nowrap';
const SECTION_LABEL = 'text-[11px] font-bold text-foreground leading-tight';

const pillStyle = (color: string) => ({
  backgroundColor: color,
  color: '#fff',
  border: 'none',
  cursor: 'pointer',
});

// ── Unified field row with optional dropdown ──────────────────────────────────
function FieldRow({ icon: Icon, label, value, iconColor, onSave, options, fieldKey, source }: {
  icon: LucideIcon; label: string; value: string; iconColor: string;
  onSave: (v: string) => void; options?: string[]; fieldKey?: string; source?: FieldSource;
}) {
  const [editing, setEditing] = useState(false);
  const [tmp, setTmp] = useState(value);
  const save = (v?: string) => { onSave(v ?? tmp); setEditing(false); };

  const sourceInfo = source ? SOURCE_LABELS[source] : null;

  return (
    <div className="flex items-center gap-2.5 py-1.5 px-2 rounded-lg bg-muted/20 transition-colors group">
      <div className={CARDS_UNIFIED_ICONS.field.containerClass}>
        <Icon className={CARDS_UNIFIED_ICONS.field.iconClass} style={{ color: iconColor }} strokeWidth={CARDS_UNIFIED_ICONS.field.iconStrokeWidth} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>{label}</p>
          {sourceInfo && (
            <span
              className="inline-flex items-center rounded-full px-1 py-0 text-[7px] font-bold leading-tight"
              style={{ backgroundColor: `${sourceInfo.color}20`, color: sourceInfo.color }}
            >
              {sourceInfo.label}
            </span>
          )}
        </div>
        {editing ? (
          options && options.length > 0 ? (
            <div className="mt-0.5">
              <select
                value={tmp}
                onChange={e => { setTmp(e.target.value); save(e.target.value); }}
                autoFocus
                className="w-full text-xs px-1.5 py-1 rounded border border-border/50 bg-background text-foreground outline-none focus:border-primary appearance-none cursor-pointer"
                onBlur={() => setEditing(false)}
              >
                {!options.includes(value) && value && (
                  <option value={value}>{value}</option>
                )}
                {options.map(opt => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </div>
          ) : (
            <div className="flex items-center gap-1 mt-0.5">
              <input value={tmp} onChange={e => setTmp(e.target.value)} autoFocus
                className="text-xs px-1.5 py-0.5 rounded border border-border/50 bg-background outline-none focus:border-primary flex-1 min-w-0"
                onKeyDown={e => { if (e.key === 'Enter') save(); if (e.key === 'Escape') setEditing(false); }}
              />
              <button onClick={() => save()} className="text-primary hover:text-primary/80 flex-shrink-0"><Check className="w-3 h-3" /></button>
              <button onClick={() => setEditing(false)} className="text-muted-foreground hover:text-foreground flex-shrink-0"><X className="w-3 h-3" /></button>
            </div>
          )
        ) : (
          <p className={`${CARDS_UNIFIED_TYPOGRAPHY.value} text-foreground truncate ${!value ? 'text-muted-foreground/50 italic' : ''}`}>{value || '— tap to add'}</p>
        )}
      </div>
      {!editing && (
        <button onClick={() => { setTmp(value); setEditing(true); }}
          className="text-muted-foreground hover:text-foreground transition-colors flex-shrink-0">
          <Pencil className="w-3 h-3" />
        </button>
      )}
    </div>
  );
}

// ── Account Action Row ─────────────────────────────────────────────────────────
function AccountActionRow({ icon: Icon, label, detail, color, onClick, chevron }: {
  icon: LucideIcon; label: string; detail: string; color: string; onClick?: () => void; chevron?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-2.5 py-1.5 px-2 rounded-lg bg-muted/20 hover:bg-muted/40 transition-colors text-left"
    >
      <div className={CARDS_UNIFIED_ICONS.field.containerClass}>
        <Icon className={CARDS_UNIFIED_ICONS.field.iconClass} style={{ color }} strokeWidth={CARDS_UNIFIED_ICONS.field.iconStrokeWidth} />
      </div>
      <div className="flex-1 min-w-0">
        <p className={`${CARDS_UNIFIED_TYPOGRAPHY.value} text-foreground`}>{label}</p>
        <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>{detail}</p>
      </div>
      {chevron && <ChevronRight className="w-3 h-3 text-muted-foreground flex-shrink-0" />}
    </button>
  );
}

// ── Account Toggle Row ────────────────────────────────────────────────────────
function AccountToggleRow({ icon: Icon, label, detail, color, checked, onChange }: {
  icon: LucideIcon; label: string; detail: string; color: string; checked: boolean; onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center gap-2.5 py-1.5 px-2 rounded-lg bg-muted/20 transition-colors">
      <div className={CARDS_UNIFIED_ICONS.field.containerClass}>
        <Icon className={CARDS_UNIFIED_ICONS.field.iconClass} style={{ color }} strokeWidth={CARDS_UNIFIED_ICONS.field.iconStrokeWidth} />
      </div>
      <div className="flex-1 min-w-0">
        <p className={`${CARDS_UNIFIED_TYPOGRAPHY.value} text-foreground`}>{label}</p>
        <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>{detail}</p>
      </div>
      <button
        onClick={() => onChange(!checked)}
        className={`w-8 h-[18px] rounded-full flex-shrink-0 transition-colors relative ${checked ? 'bg-primary' : 'bg-muted-foreground/30'}`}
      >
        <span className={`absolute top-[2px] w-[14px] h-[14px] rounded-full bg-white shadow-sm transition-transform ${checked ? 'left-[16px]' : 'left-[2px]'}`} />
      </button>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────
interface HeaderUserProfileProps {
  onExpandSection?: (section: DashboardSection) => void;
  /** Hide the rotating status pills (used during guided onboarding) */
  hideRotatingPills?: boolean;
  /** Externally trigger the profile panel to open with a pulse animation */
  externalOpenProfile?: boolean;
  /** Current guided phase — dims the profile area until 'profile' phase */
  guidedPhase?: string;
  /** Callback to restart the guided tour */
  onRestartTour?: () => void;
  /** Signal that enrichment has completed — triggers a re-fetch of profile data */
  enrichmentComplete?: boolean;
  /** Callback when user opens their profile panel — used to complete guided tour profile step */
  onProfileOpen?: () => void;
}

export function HeaderUserProfile({ onExpandSection, hideRotatingPills = false, externalOpenProfile = false, guidedPhase, onRestartTour, enrichmentComplete = false, onProfileOpen }: HeaderUserProfileProps) {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const isDark = resolvedTheme === 'dark';
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<ProfileTab>('profile');
  const [contact, setContact] = useState(EMPTY_CONTACT);
  const [goals, setGoals] = useState(EMPTY_GOALS);
  const [preferences, setPreferences] = useState(EMPTY_PREFERENCES);
  const [fieldSources, setFieldSources] = useState<Record<string, FieldSource>>({});
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [discoveryCount, setDiscoveryCount] = useState(0);
  const [editingGoal, setEditingGoal] = useState<string | null>(null);
  const [tmpGoal, setTmpGoal] = useState('');
  const [newGoal, setNewGoal] = useState('');
  const panelRef = useRef<HTMLDivElement>(null);
  const [headerPillIndex, setHeaderPillIndex] = useState(0);
  const [avatarPulse, setAvatarPulse] = useState(false);
  const [showCancelFlow, setShowCancelFlow] = useState(false);
  const [cancelStep, setCancelStep] = useState<'survey' | 'pause' | 'confirm' | 'done'>('survey');
  const [cancelReason, setCancelReason] = useState('');
  useEffect(() => {
    if (!user) return;
    const fetchProfile = async () => {
      try {
        // Get Google OAuth metadata
        const meta = user.user_metadata || {};
        const googleAvatar = meta.avatar_url || meta.picture || null;
        const googleName = meta.full_name || meta.name || '';
        const googleEmail = user.email || '';
        
        // Save Google avatar if we have one
        if (googleAvatar) {
          setAvatarUrl(googleAvatar);
        }

        // Fetch client_profiles for the logged-in user
        const { data: profile } = await supabase
          .from('client_profiles')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle();
        
        // Also try by email if user_id match fails
        let resolvedProfile = profile;
        if (!resolvedProfile && googleEmail) {
          const { data: emailProfile } = await supabase
            .from('client_profiles')
            .select('*')
            .eq('contact_email', googleEmail)
            .maybeSingle();
          resolvedProfile = emailProfile;
        }

        // Build contact from real data
        const sources: Record<string, FieldSource> = {};
        const nameParts = (resolvedProfile?.contact_name || googleName || '').split(' ');
        const firstName = nameParts[0] || '';
        const lastName = nameParts.slice(1).join(' ') || '';
        
        const newContact: ContactData = { ...EMPTY_CONTACT };
        
        // Populate from Google OAuth
        if (firstName) { newContact.firstName = firstName; sources.firstName = 'google'; }
        if (lastName) { newContact.lastName = lastName; sources.lastName = 'google'; }
        if (googleEmail) { newContact.email = googleEmail; sources.email = 'google'; }
        
        // Populate from client_profiles (overrides Google where present)
        if (resolvedProfile) {
          console.log('[HeaderUserProfile] Profile data from DB:', JSON.stringify({
            role: resolvedProfile.role, location: resolvedProfile.location,
            city: resolvedProfile.city, state: resolvedProfile.state,
            business_name: resolvedProfile.business_name, industry: resolvedProfile.industry,
            enrichment_status: resolvedProfile.enrichment_status, avatar_url: resolvedProfile.avatar_url,
          }));
          const isEnriched = resolvedProfile.enrichment_status === 'completed';
          if (resolvedProfile.contact_phone) { newContact.phone = resolvedProfile.contact_phone; sources.phone = 'manual'; }
          if (resolvedProfile.business_name && resolvedProfile.business_name !== resolvedProfile.contact_name) { 
            newContact.company = resolvedProfile.business_name; sources.company = isEnriched ? 'enriched' : 'manual'; 
          }
          if (resolvedProfile.role) { newContact.role = resolvedProfile.role; sources.role = isEnriched ? 'enriched' : 'manual'; }
          if (resolvedProfile.industry) { newContact.industry = resolvedProfile.industry; sources.industry = isEnriched ? 'enriched' : 'website'; }
          if (resolvedProfile.website_url) { newContact.website = resolvedProfile.website_url; sources.website = isEnriched ? 'enriched' : 'manual'; }
          if (resolvedProfile.location) { newContact.location = resolvedProfile.location; sources.location = isEnriched ? 'enriched' : 'manual'; }
          if (resolvedProfile.address) { newContact.address = resolvedProfile.address; sources.address = isEnriched ? 'enriched' : 'manual'; }
          if (resolvedProfile.city) { newContact.city = resolvedProfile.city; sources.city = isEnriched ? 'enriched' : 'manual'; }
          if (resolvedProfile.state) { newContact.state = resolvedProfile.state; sources.state = isEnriched ? 'enriched' : 'manual'; }
          if (resolvedProfile.zip) { newContact.zip = resolvedProfile.zip; sources.zip = isEnriched ? 'enriched' : 'manual'; }
          if (resolvedProfile.brand_voice) { newContact.communicationNotes = resolvedProfile.brand_voice; sources.communicationNotes = 'website'; }
          if (resolvedProfile.services_offered?.length) { 
            newContact.biggestPainPoint = resolvedProfile.services_offered.join(', '); 
            sources.biggestPainPoint = 'website'; 
          }
          // Social media fields
          const socialFields: Array<{ db: string; local: keyof ContactData }> = [
            { db: 'linkedin_url', local: 'linkedin' },
            { db: 'facebook_url', local: 'facebook' },
            { db: 'instagram_url', local: 'instagram' },
            { db: 'twitter_url', local: 'twitter' },
            { db: 'tiktok_url', local: 'tiktok' },
            { db: 'youtube_url', local: 'youtube' },
            { db: 'yelp_url', local: 'yelp' },
            { db: 'google_business_url', local: 'googleBusiness' },
          ];
          for (const sf of socialFields) {
            const val = (resolvedProfile as any)[sf.db];
            if (val) { newContact[sf.local] = val; sources[sf.local] = 'enriched'; }
          }
          // Save Google avatar to client_profiles if not already saved
          if (googleAvatar && !resolvedProfile.avatar_url) {
            await supabase
              .from('client_profiles')
              .update({ avatar_url: googleAvatar })
              .eq('id', resolvedProfile.id);
          }
          // Use stored avatar if exists
          if (resolvedProfile.avatar_url) {
            setAvatarUrl(resolvedProfile.avatar_url);
          }
        }

        // Also fetch engagement DNA for preferences
        if (resolvedProfile?.id) {
          const { data: dna } = await supabase
            .from('client_engagement_dna')
            .select('*')
            .eq('client_profile_id', resolvedProfile.id)
            .maybeSingle();
          
          if (dna) {
            setPreferences(prev => ({
              ...prev,
              channelPriority: dna.channel_priority || prev.channelPriority,
              timezone: dna.timezone || prev.timezone,
              frequency: dna.contact_frequency || prev.frequency,
              tone: dna.communication_tone || prev.tone,
              autonomy: dna.agent_autonomy || prev.autonomy,
              aiComfort: dna.ai_comfort_level || prev.aiComfort,
              workRhythm: dna.work_schedule || prev.workRhythm,
              personalityType: dna.personality_type || prev.personalityType,
              informationStyle: dna.information_style || prev.informationStyle,
              decisionStyle: dna.decision_style || prev.decisionStyle,
              energyPeak: dna.energy_peak || prev.energyPeak,
              focusBlocks: dna.focus_blocks || prev.focusBlocks,
              meetingLoad: dna.meeting_load || prev.meetingLoad,
              weekendAvailable: dna.weekend_available ? 'Yes' : 'Not available',
              familyContext: dna.family_context || prev.familyContext,
              rapportHooks: dna.rapport_hooks || prev.rapportHooks,
            }));
          }
        }

        // Also fetch goals from client_identity_entries
        if (resolvedProfile?.id) {
          const { data: goalEntries } = await supabase
            .from('client_identity_entries')
            .select('id, field_value')
            .eq('client_profile_id', resolvedProfile.id)
            .eq('section', 'goals')
            .eq('field_key', 'goal');
          if (goalEntries && goalEntries.length > 0) {
            setGoals(goalEntries.map(g => ({ id: g.id, text: g.field_value || '', linkedTaskCount: 0 })));
          }
        }
        const autoCount = Object.values(sources).filter(s => s === 'google' || s === 'website' || s === 'enriched').length;
        setDiscoveryCount(autoCount);

        setContact(newContact);
        setFieldSources(sources);
        setProfileLoaded(true);
      } catch (err) {
        console.error('Profile fetch error:', err);
        setProfileLoaded(true);
      }
    };
    fetchProfile();
  }, [user?.id, enrichmentComplete]);
  // cancelReason already declared above
  const [notifEmail, setNotifEmail] = useState(true);
  const [notifSms, setNotifSms] = useState(false);
  // Security inline flows
  const [showPasswordFlow, setShowPasswordFlow] = useState(false);
  const [showEmailFlow, setShowEmailFlow] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [secLoading, setSecLoading] = useState(false);
  // Subscription state
  const [subscriptionTier, setSubscriptionTier] = useState<string | null>(null);
  const [subscriptionEnd, setSubscriptionEnd] = useState<string | null>(null);
  const [billingLoading, setBillingLoading] = useState(false);

  // Check subscription on mount
  useEffect(() => {
    const checkSub = async () => {
      try {
        const { data, error } = await supabase.functions.invoke('check-subscription');
        if (!error && data?.subscribed && data?.product_id) {
          // Map product_id to tier name
          const tierMap: Record<string, string> = {
            'prod_TnYQCqw3068vAR': 'Starter',
            'prod_TnYLWpuj8anZkg': 'Foundation',
            'prod_U5rK6lV4lxsW4W': 'Essential',
            'prod_U5rLxpDRLtacWP': 'Growth',
            'prod_U5rLmZaBcSImTj': 'Pro',
            'prod_U5rMRpyx8XIWLV': 'Enterprise',
          };
          setSubscriptionTier(tierMap[data.product_id] || data.product_id);
          setSubscriptionEnd(data.subscription_end);
        }
      } catch {}
    };
    checkSub();
  }, []);

  const handleUpgradePlan = () => {
    setOpen(false);
    navigate('/pricing');
  };

  const handleBillingPortal = async () => {
    setBillingLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('customer-portal');
      if (error) throw error;
      if (data?.url) {
        window.open(data.url, '_blank');
      } else if (data?.error) {
        toast({ title: 'Billing Portal', description: data.error, variant: 'destructive' });
      }
    } catch (err: any) {
      toast({ title: 'Error', description: 'Unable to open billing portal. Please try again.', variant: 'destructive' });
    } finally {
      setBillingLoading(false);
    }
  };

  const handleSignOut = async () => {
    setOpen(false);
    await signOut();
    navigate('/');
  };

  const handleChangePassword = async () => {
    if (newPassword.length < 8) {
      toast({ title: 'Password too short', description: 'Minimum 8 characters required.', variant: 'destructive' });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({ title: 'Passwords do not match', variant: 'destructive' });
      return;
    }
    setSecLoading(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setSecLoading(false);
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Password updated', description: 'Your password has been changed successfully.' });
      setShowPasswordFlow(false);
      setNewPassword('');
      setConfirmPassword('');
    }
  };

  const handleChangeEmail = async () => {
    if (!newEmail || !newEmail.includes('@')) {
      toast({ title: 'Invalid email', variant: 'destructive' });
      return;
    }
    setSecLoading(true);
    const { error } = await supabase.auth.updateUser({ email: newEmail });
    setSecLoading(false);
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Confirmation sent', description: 'Check your new email to confirm the change.' });
      setShowEmailFlow(false);
      setNewEmail('');
    }
  };
  useEffect(() => {
    if (externalOpenProfile && !open) {
      setAvatarPulse(true);
      // Brief pulse, then open
      setTimeout(() => {
        setOpen(true);
        setTimeout(() => setAvatarPulse(false), 1500);
      }, 800);
    }
  }, [externalOpenProfile]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  useEffect(() => {
    const interval = setInterval(() => setHeaderPillIndex(i => (i + 1) % 2), 3500);
    return () => clearInterval(interval);
  }, []);

  // ── Field-to-DB column mapping for client_profiles ──────────────────────────
  const PROFILE_FIELD_MAP: Partial<Record<keyof ContactData, string>> = {
    firstName: '_name_first', // special: combined into contact_name
    lastName: '_name_last',   // special: combined into contact_name
    phone: 'contact_phone',
    company: 'business_name',
    role: 'role',
    industry: 'industry',
    website: 'website_url',
    location: 'location',
    address: 'address',
    city: 'city',
    state: 'state',
    zip: 'zip',
    linkedin: 'linkedin_url',
    facebook: 'facebook_url',
    instagram: 'instagram_url',
    twitter: 'twitter_url',
    tiktok: 'tiktok_url',
    youtube: 'youtube_url',
    yelp: 'yelp_url',
    googleBusiness: 'google_business_url',
    personalContext: '_identity', // stored in client_identity_profile
    communicationNotes: '_identity',
    biggestPainPoint: '_identity',
    successDefinition90d: '_identity',
  };

  const PREF_FIELD_MAP: Partial<Record<keyof PreferencesData, string>> = {
    timezone: 'timezone',
    frequency: 'contact_frequency',
    tone: 'communication_tone',
    autonomy: 'agent_autonomy',
    aiComfort: 'ai_comfort_level',
    workRhythm: 'work_schedule',
    personalityType: 'personality_type',
    informationStyle: 'information_style',
    decisionStyle: 'decision_style',
    energyPeak: 'energy_peak',
    focusBlocks: 'focus_blocks',
    meetingLoad: 'meeting_load',
    weekendAvailable: 'weekend_available',
    familyContext: 'family_context',
  };

  // Debounced save ref to avoid spamming DB
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const profileIdRef = useRef<string | null>(null);

  // Store profile ID when loaded
  useEffect(() => {
    if (!user) return;
    supabase.from('client_profiles').select('id').eq('user_id', user.id).maybeSingle()
      .then(({ data }) => { if (data) profileIdRef.current = data.id; });
  }, [user?.id]);

  const persistProfileField = useCallback(async (field: keyof ContactData, value: string) => {
    if (!user?.id) return;
    const profileId = profileIdRef.current;
    if (!profileId) {
      console.warn('[HeaderUserProfile] No profile ID — cannot save');
      return;
    }

    const dbCol = PROFILE_FIELD_MAP[field];
    if (!dbCol) return; // email is read-only, preferredContact stored differently

    // Handle name fields — combine into contact_name
    if (field === 'firstName' || field === 'lastName') {
      const currentContact = field === 'firstName'
        ? { first: value, last: contact.lastName }
        : { first: contact.firstName, last: value };
      const fullName = `${currentContact.first} ${currentContact.last}`.trim();
      const { error } = await supabase.from('client_profiles')
        .update({ contact_name: fullName })
        .eq('id', profileId);
      if (error) console.error('[HeaderUserProfile] Save name error:', error);
      else console.log('[HeaderUserProfile] Saved contact_name:', fullName);
      return;
    }

    // Handle identity profile fields
    if (dbCol === '_identity') {
      const identityMap: Record<string, string> = {
        personalContext: 'personal_context',
        communicationNotes: 'communication_style_notes',
        biggestPainPoint: 'biggest_pain_point',
        successDefinition90d: 'success_definition_90d',
      };
      const col = identityMap[field];
      if (col) {
        const { error } = await supabase.from('client_identity_profile')
          .upsert({ client_profile_id: profileId, user_id: user.id, [col]: value }, { onConflict: 'client_profile_id' });
        if (error) console.error('[HeaderUserProfile] Save identity error:', error);
        else console.log(`[HeaderUserProfile] Saved ${col}:`, value);
      }
      return;
    }

    // Standard client_profiles column
    const { error } = await supabase.from('client_profiles')
      .update({ [dbCol]: value })
      .eq('id', profileId);
    if (error) console.error(`[HeaderUserProfile] Save ${dbCol} error:`, error);
    else console.log(`[HeaderUserProfile] Saved ${dbCol}:`, value);
  }, [user?.id, contact.firstName, contact.lastName]);

  const persistPrefField = useCallback(async (field: keyof PreferencesData, value: string) => {
    if (!user?.id) return;
    const profileId = profileIdRef.current;
    if (!profileId) return;

    const dbCol = PREF_FIELD_MAP[field];
    if (!dbCol) return;

    // Special handling for weekend_available (boolean in DB)
    const dbValue: any = field === 'weekendAvailable'
      ? (value === 'Yes — anytime' || value === 'Saturday only' || value === 'Sunday only')
      : value;

    const { error } = await supabase.from('client_engagement_dna')
      .upsert({ client_profile_id: profileId, [dbCol]: dbValue }, { onConflict: 'client_profile_id' });
    if (error) console.error(`[HeaderUserProfile] Save pref ${dbCol} error:`, error);
    else console.log(`[HeaderUserProfile] Saved pref ${dbCol}:`, value);
  }, [user?.id]);

  const updateContact = useCallback((field: keyof ContactData, value: string) => {
    setContact(prev => ({ ...prev, [field]: value }));
    setFieldSources(prev => ({ ...prev, [field]: 'manual' }));
    // Persist to DB
    persistProfileField(field, value);
  }, [persistProfileField]);

  const updatePref = useCallback((field: keyof PreferencesData, value: string) => {
    setPreferences(prev => ({ ...prev, [field]: value }));
    // Persist to DB
    persistPrefField(field, value);
  }, [persistPrefField]);

  // ── Goal CRUD with DB persistence ──────────────────────────────────────────
  const addGoal = useCallback(async (text: string) => {
    const profileId = profileIdRef.current;
    const tempId = String(Date.now());
    setGoals(prev => [...prev, { id: tempId, text, linkedTaskCount: 0 }]);
    setNewGoal('');
    if (profileId) {
      const { data, error } = await supabase.from('client_identity_entries')
        .insert({ client_profile_id: profileId, section: 'goals', field_key: 'goal', field_value: text, source: 'manual' })
        .select('id').single();
      if (!error && data) {
        // Replace temp ID with real DB ID
        setGoals(prev => prev.map(g => g.id === tempId ? { ...g, id: data.id } : g));
        console.log('[HeaderUserProfile] Goal saved:', data.id);
      } else {
        console.error('[HeaderUserProfile] Goal save error:', error);
      }
    }
  }, []);

  const updateGoal = useCallback(async (goalId: string, text: string) => {
    setGoals(prev => prev.map(g => g.id === goalId ? { ...g, text } : g));
    setEditingGoal(null);
    const { error } = await supabase.from('client_identity_entries')
      .update({ field_value: text }).eq('id', goalId);
    if (error) console.error('[HeaderUserProfile] Goal update error:', error);
    else console.log('[HeaderUserProfile] Goal updated:', goalId);
  }, []);

  const userColor = '#2563EB';

  const tabs: { key: ProfileTab; label: string }[] = [
    { key: 'profile', label: 'Profile' },
    { key: 'preferences', label: 'Preferences' },
    { key: 'goals', label: 'Goals' },
    { key: 'account', label: 'Account' },
  ];

  const profileFields: { label: string; field: keyof ContactData }[] = [
    { label: 'First Name', field: 'firstName' },
    { label: 'Last Name', field: 'lastName' },
    { label: 'Email', field: 'email' },
    { label: 'Phone', field: 'phone' },
    { label: 'Company', field: 'company' },
    { label: 'Role', field: 'role' },
    { label: 'Industry', field: 'industry' },
    { label: 'Website', field: 'website' },
    { label: 'Location', field: 'location' },
    { label: 'Address', field: 'address' },
    { label: 'City', field: 'city' },
    { label: 'State', field: 'state' },
    { label: 'Zip', field: 'zip' },
    { label: 'Preferred Contact', field: 'preferredContact' },
    { label: 'LinkedIn', field: 'linkedin' },
    { label: 'Facebook', field: 'facebook' },
    { label: 'Instagram', field: 'instagram' },
    { label: 'X / Twitter', field: 'twitter' },
    { label: 'TikTok', field: 'tiktok' },
    { label: 'YouTube', field: 'youtube' },
    { label: 'Yelp', field: 'yelp' },
    { label: 'Google Business', field: 'googleBusiness' },
    { label: 'Pain Point', field: 'biggestPainPoint' },
    { label: 'Success (90d)', field: 'successDefinition90d' },
  ];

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

  const taskColor = SECTION_COLORS.tasks;
  const calendarColor = '#9333EA';

  // All pills for rotation — no dummy data
  const headerPills: { icon: typeof Coffee; label: string; color: string; action?: DashboardSection }[] = [
    { icon: Coffee, label: 'Starter Package', color: '#0891B2' },
    { icon: Clock, label: 'Free Trial', color: '#0891B2' },
  ];

  const navLinks = [
    { to: '/contact', label: 'Contact Us' },
    { to: '/solutions', label: 'Showcase' },
    { to: '/services', label: 'Services' },
    { to: '/partners', label: 'Referrals' },
    { to: '/privacy', label: 'Privacy' },
  ];

  return (
    <header className="sticky top-0 z-40 px-0.5 pt-px">
      <div className="flex items-center justify-between gap-1">
        {/* ── Left: Logo + Hamburger + Theme toggle ── */}
        <div className="flex items-center gap-1">
          <Link to="/" className="flex-shrink-0">
            <BrandLogo height={28} animate />
          </Link>
          {/* Hamburger menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-7 w-7 flex-shrink-0">
                <MenuIcon className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-44">
              {navLinks.map(link => (
                <DropdownMenuItem key={link.to} asChild>
                  <Link to={link.to} className="w-full">{link.label}</Link>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          {/* Theme toggle */}
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 rounded-lg border border-border/40 bg-card/50 flex-shrink-0"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </Button>
        </div>

        {/* ── Right: Rotating pill + User avatar ── */}
        <div className="flex items-center gap-0.5">
          {/* Single rotating pill — or guided profile nudge pill */}
          <div className="flex-shrink-0">
            <AnimatePresence mode="wait">
              {guidedPhase === 'profile' ? (
                <motion.div
                  key="guided-profile-pill"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.3 }}
                  className="relative"
                >
                  <motion.div
                    className="absolute inset-0 rounded-full"
                    style={{ backgroundColor: userColor }}
                    animate={{
                      boxShadow: [
                        `0 0 0 0px ${userColor}99`,
                        `0 0 0 5px ${userColor}00`,
                        `0 0 0 0px ${userColor}00`,
                      ],
                    }}
                    transition={{ duration: 2.5, repeat: Infinity, ease: 'easeOut' }}
                  />
                  <span
                    className="relative flex items-center gap-1 rounded-full px-2 py-1 text-[9px] font-semibold leading-none whitespace-nowrap cursor-pointer"
                    style={pillStyle(userColor)}
                    onClick={() => setOpen(true)}
                  >
                    <User className="w-2.5 h-2.5" />
                    👤 Tap your avatar
                  </span>
                </motion.div>
              ) : !hideRotatingPills ? (
                (() => {
                  if (headerPills.length === 0) return null;
                  const safeIndex = headerPillIndex % headerPills.length;
                  const pill = headerPills[safeIndex];
                  const PillIcon = pill.icon;
                  const isClickable = !!pill.action;
                  const Tag = isClickable ? 'button' : 'span';
                  return (
                    <motion.div
                      key={safeIndex}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.3 }}
                    >
                      <Tag
                        {...(isClickable ? {
                          onClick: (e: React.MouseEvent) => {
                            e.stopPropagation();
                            onExpandSection?.(pill.action!);
                          }
                        } : {})}
                        className="flex items-center gap-1 rounded-full px-2 py-1 text-[9px] font-semibold leading-none whitespace-nowrap"
                        style={pillStyle(pill.color)}
                      >
                        <PillIcon className="w-2.5 h-2.5" />
                        {pill.label}
                      </Tag>
                    </motion.div>
                  );
                })()
              ) : null}
            </AnimatePresence>
          </div>

          {/* Avatar + chevron */}
          {(() => {
            const isGuidedButNotProfile = guidedPhase && guidedPhase !== 'profile' && guidedPhase !== 'unlocked';
            const isProfilePhase = guidedPhase === 'profile';
            return (
          <div ref={panelRef} className={`relative flex items-center flex-shrink-0 transition-all duration-500 ${isGuidedButNotProfile ? 'opacity-30 pointer-events-none' : ''}`}>
            <button
              onClick={() => { setOpen(!open); if (!open && onProfileOpen) onProfileOpen(); }}
              className="flex items-center gap-0.5 rounded-full hover:bg-muted/30 transition-colors relative"
            >
              <Avatar className={`w-9 h-9 border-2 ${isProfilePhase ? 'guided-target-pulse border-primary rounded-full' : 'border-foreground/30'}`}>
                <AvatarImage src={avatarUrl || ''} alt={contact.firstName || 'User'} />
                <AvatarFallback className="text-xs font-bold">{(contact.firstName?.[0] || user?.email?.[0] || 'U').toUpperCase()}</AvatarFallback>
              </Avatar>
              <ChevronDown className="w-3 h-3 text-muted-foreground flex-shrink-0" />
            </button>

              <AnimatePresence>
                {open && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.96 }}
                    transition={{ duration: 0.2 }}
                    className="fixed sm:absolute inset-x-0 sm:inset-x-auto sm:right-0 top-[57px] sm:top-full sm:mt-2 sm:w-[360px] max-h-[calc(100vh-57px)] sm:max-h-[70vh] bg-background border-t sm:border border-border sm:rounded-xl shadow-lg overflow-hidden flex flex-col z-50"
                  >
                    {/* Profile header */}
                    <div className="px-4 py-3 border-b border-border/30 flex items-start gap-3">
                      <div className="relative flex-shrink-0 mt-0.5 group/avatar">
                        <Avatar className="w-10 h-10 border-2 border-border">
                          <AvatarImage src={avatarUrl || ''} alt={contact.firstName || 'User'} />
                          <AvatarFallback className="text-sm font-bold">{(contact.firstName?.[0] || user?.email?.[0] || 'U').toUpperCase()}</AvatarFallback>
                        </Avatar>
                        <label className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50 opacity-0 group-hover/avatar:opacity-100 transition-opacity cursor-pointer">
                          <Pencil className="w-3.5 h-3.5 text-white" />
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file || !user) return;
                              try {
                                const ext = file.name.split('.').pop() || 'png';
                                const path = `${user.id}-avatar-${Date.now()}.${ext}`;
                                const { error: uploadErr } = await supabase.storage
                                  .from('agent-avatars')
                                  .upload(path, file, { upsert: true });
                                if (uploadErr) throw uploadErr;
                                const { data: urlData } = supabase.storage
                                  .from('agent-avatars')
                                  .getPublicUrl(path);
                                const newUrl = urlData.publicUrl;
                                setAvatarUrl(newUrl);
                                // Persist to client_profiles
                                const { data: cp } = await supabase
                                  .from('client_profiles')
                                  .select('id')
                                  .eq('user_id', user.id)
                                  .maybeSingle();
                                if (cp) {
                                  await supabase.from('client_profiles').update({ avatar_url: newUrl }).eq('id', cp.id);
                                }
                                toast({ title: 'Avatar updated', description: 'Your profile photo has been saved.' });
                              } catch (err: any) {
                                toast({ title: 'Upload failed', description: err.message || 'Could not upload avatar.', variant: 'destructive' });
                              }
                            }}
                          />
                        </label>
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-bold text-foreground">{contact.firstName} {contact.lastName}</h3>
                        <p className="text-xs text-muted-foreground truncate mt-0.5">{contact.email}</p>
                      </div>
                      <button
                        onClick={() => setOpen(false)}
                        className="w-6 h-6 rounded-full border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-foreground/50 transition-colors flex-shrink-0 mt-0.5"
                      >
                        <X className="w-3 h-3" />
                      </button>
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
                    <div className="flex-1 p-2 overflow-y-auto max-h-[50vh]">
                      {activeTab === 'profile' && (
                        <div className="space-y-0">
                          {/* Discovery banner */}
                          {discoveryCount > 0 && (
                            <motion.div
                              initial={{ opacity: 0, y: -8 }}
                              animate={{ opacity: 1, y: 0 }}
                              className="mx-1 mb-2 px-3 py-2 rounded-lg bg-primary/5 border border-primary/20"
                            >
                              <div className="flex items-center gap-2">
                                <Sparkles className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                                <div>
                                  <p className="text-[11px] font-semibold text-foreground">
                                    {discoveryCount} field{discoveryCount !== 1 ? 's' : ''} auto-discovered
                                  </p>
                                  <p className="text-[9px] text-muted-foreground">
                                    From your Google profile, social media & web presence — edit anything below
                                  </p>
                                </div>
                              </div>
                            </motion.div>
                          )}
                          {profileFields.map(({ label, field }) => (
                            <FieldRow
                              key={field}
                              icon={FIELD_ICONS[field] || HelpCircle}
                              label={label}
                              value={String(contact[field] || '')}
                              iconColor={userColor}
                              onSave={(v) => updateContact(field, v)}
                              options={FIELD_OPTIONS[field]}
                              fieldKey={field}
                              source={fieldSources[field] || null}
                            />
                          ))}
                          {contact.personalContext && (
                            <FieldRow icon={Heart} label="Personal Context" value={contact.personalContext} iconColor={userColor}
                              onSave={(v) => updateContact('personalContext', v)} source={fieldSources.personalContext} />
                          )}
                          {contact.communicationNotes && (
                            <FieldRow icon={MessageSquare} label="Comm. Notes" value={contact.communicationNotes} iconColor={userColor}
                              onSave={(v) => updateContact('communicationNotes', v)} source={fieldSources.communicationNotes} />
                          )}
                        </div>
                      )}

                      {activeTab === 'goals' && (
                        <div className="space-y-0">
                          {goals.map((goal) => (
                            <div key={goal.id} className="flex items-center gap-2.5 py-1.5 px-2 rounded-lg bg-muted/20 transition-colors group">
                              <div className={CARDS_UNIFIED_ICONS.field.containerClass}>
                                <Target className={CARDS_UNIFIED_ICONS.field.iconClass} style={{ color: userColor }} strokeWidth={CARDS_UNIFIED_ICONS.field.iconStrokeWidth} />
                              </div>
                              <div className="flex-1 min-w-0">
                                {editingGoal === goal.id ? (
                                  <div className="flex items-center gap-1">
                                    <input value={tmpGoal} onChange={e => setTmpGoal(e.target.value)} autoFocus
                                      className="flex-1 text-xs px-1.5 py-0.5 rounded border border-border/50 bg-background outline-none focus:border-primary min-w-0"
                                      onKeyDown={e => { if (e.key === 'Enter') { updateGoal(goal.id, tmpGoal); } if (e.key === 'Escape') setEditingGoal(null); }}
                                    />
                                    <button onClick={() => updateGoal(goal.id, tmpGoal)} className="text-primary flex-shrink-0"><Check className="w-3 h-3" /></button>
                                    <button onClick={() => setEditingGoal(null)} className="text-muted-foreground flex-shrink-0"><X className="w-3 h-3" /></button>
                                  </div>
                                ) : (
                                  <>
                                    <p className={`${CARDS_UNIFIED_TYPOGRAPHY.value} text-foreground truncate`}>{goal.text}</p>
                                    <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>
                                      {goal.linkedTaskCount > 0
                                        ? `${goal.linkedTaskCount} linked task${goal.linkedTaskCount !== 1 ? 's' : ''}`
                                        : 'No tasks yet'}
                                    </p>
                                  </>
                                )}
                              </div>
                              {editingGoal !== goal.id && (
                                <button onClick={() => { setTmpGoal(goal.text); setEditingGoal(goal.id); }}
                                  className="text-muted-foreground hover:text-foreground transition-colors flex-shrink-0">
                                  <Pencil className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          ))}
                          <div className="flex items-center gap-2.5 py-1.5 px-2 rounded-lg bg-muted/10">
                            <div className={CARDS_UNIFIED_ICONS.field.containerClass}>
                              <Plus className={CARDS_UNIFIED_ICONS.field.iconClass} style={{ color: userColor }} strokeWidth={CARDS_UNIFIED_ICONS.field.iconStrokeWidth} />
                            </div>
                            <input value={newGoal} onChange={e => setNewGoal(e.target.value)} placeholder="Add a new goal…"
                              className="flex-1 text-xs bg-transparent outline-none placeholder:text-muted-foreground/50 min-w-0"
                              onKeyDown={e => { if (e.key === 'Enter' && newGoal.trim()) { addGoal(newGoal.trim()); } }}
                            />
                            {newGoal.trim() && (
                              <button onClick={() => addGoal(newGoal.trim())}
                                className="text-primary flex-shrink-0"><Check className="w-3.5 h-3.5" /></button>
                            )}
                          </div>
                        </div>
                      )}

                      {activeTab === 'preferences' && (
                        <div className="space-y-0">
                          {prefFields.map(({ label, field }) => {
                            const raw = preferences[field];
                            const displayValue = Array.isArray(raw) ? raw.join(' → ') : String(raw);
                            return (
                              <FieldRow
                                key={field}
                                icon={PREF_ICONS[field] || HelpCircle}
                                label={label}
                                value={displayValue}
                                iconColor={userColor}
                                onSave={(v) => updatePref(field, v)}
                                options={FIELD_OPTIONS[field]}
                                fieldKey={field}
                              />
                            );
                          })}
                          <div className="px-2 py-2">
                            <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground mb-1.5`}>Rapport Hooks</p>
                            <div className="flex flex-wrap gap-1.5">
                              {preferences.rapportHooks.map((hook, i) => (
                                <Badge key={i} variant="secondary" className="text-[10px]">{hook}</Badge>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}

                      {activeTab === 'account' && (
                        <div className="space-y-1">
                          {/* Plan & Billing */}
                          <div className="px-2 pt-1">
                            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">Plan & Billing</p>
                          </div>
                          <AccountActionRow icon={Coffee} label="Current Plan" detail={subscriptionTier ? `${subscriptionTier} Package` : 'Free / Trial'} color="#0891B2" />
                          <AccountActionRow icon={ArrowUpCircle} label="Upgrade Plan" detail="View options" color="#16A34A" onClick={handleUpgradePlan} chevron />
                          <AccountActionRow icon={CreditCard} label="Billing & Invoices" detail={billingLoading ? 'Opening...' : 'Manage payment'} color={userColor} onClick={handleBillingPortal} chevron />

                          {/* Support */}
                          <div className="px-2 pt-2">
                            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">Support</p>
                          </div>
                          <AccountActionRow icon={LifeBuoy} label="Support Ticket" detail="Get help from our team" color="#8B5CF6" onClick={() => toast({ title: 'Coming soon', description: 'Support tickets will be available shortly.' })} chevron />
                          <AccountActionRow icon={MessageCircle} label="Service Request" detail="Special or custom request" color="#D97706" onClick={() => toast({ title: 'Coming soon', description: 'Service requests will be available shortly.' })} chevron />
                          <AccountActionRow icon={FileText} label="Help Center" detail="FAQs & documentation" color={userColor} onClick={() => window.open('https://get-myagent.com', '_blank')} chevron />
                          {onRestartTour && (
                            <AccountActionRow icon={HelpCircle} label="Restart Tour" detail="Walk through setup again" color="#8B5CF6" onClick={onRestartTour} chevron />
                          )}

                          {/* Notifications */}
                          <div className="px-2 pt-2">
                            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">Notifications</p>
                          </div>
                          <AccountToggleRow icon={Mail} label="Email Digest" detail="Weekly summary email" color={userColor} checked={notifEmail} onChange={setNotifEmail} />
                          <AccountToggleRow icon={Phone} label="SMS Alerts" detail="Urgent notifications" color={userColor} checked={notifSms} onChange={setNotifSms} />

                          {/* Security */}
                          <div className="px-2 pt-2">
                            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">Security</p>
                          </div>
                          {showPasswordFlow ? (
                            <div className="px-2 py-2 space-y-2 rounded-lg bg-muted/20">
                              <p className="text-[10px] font-bold text-foreground">Change Password</p>
                              <div className="relative">
                                <input type={showPw ? 'text' : 'password'} value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="New password (min 8 chars)" className="w-full text-xs px-2 py-1.5 rounded border border-border/50 bg-background outline-none focus:border-primary pr-7" />
                                <button onClick={() => setShowPw(!showPw)} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground">
                                  {showPw ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                                </button>
                              </div>
                              <input type={showPw ? 'text' : 'password'} value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Confirm password" className="w-full text-xs px-2 py-1.5 rounded border border-border/50 bg-background outline-none focus:border-primary" onKeyDown={e => { if (e.key === 'Enter') handleChangePassword(); }} />
                              <div className="flex gap-2">
                                <button onClick={handleChangePassword} disabled={secLoading} className="flex-1 text-xs font-medium py-1.5 rounded bg-primary text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-1">
                                  {secLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />} Save
                                </button>
                                <button onClick={() => { setShowPasswordFlow(false); setNewPassword(''); setConfirmPassword(''); }} className="text-xs text-muted-foreground hover:text-foreground px-2">Cancel</button>
                              </div>
                            </div>
                          ) : (
                            <AccountActionRow icon={KeyRound} label="Change Password" detail="Update your password" color={userColor} onClick={() => setShowPasswordFlow(true)} chevron />
                          )}
                          {showEmailFlow ? (
                            <div className="px-2 py-2 space-y-2 rounded-lg bg-muted/20">
                              <p className="text-[10px] font-bold text-foreground">Change Email</p>
                              <input type="email" value={newEmail} onChange={e => setNewEmail(e.target.value)} placeholder="New email address" className="w-full text-xs px-2 py-1.5 rounded border border-border/50 bg-background outline-none focus:border-primary" onKeyDown={e => { if (e.key === 'Enter') handleChangeEmail(); }} />
                              <div className="flex gap-2">
                                <button onClick={handleChangeEmail} disabled={secLoading} className="flex-1 text-xs font-medium py-1.5 rounded bg-primary text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-1">
                                  {secLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />} Update
                                </button>
                                <button onClick={() => { setShowEmailFlow(false); setNewEmail(''); }} className="text-xs text-muted-foreground hover:text-foreground px-2">Cancel</button>
                              </div>
                            </div>
                          ) : (
                            <AccountActionRow icon={Shield} label="Change Email" detail={contact.email} color={userColor} onClick={() => setShowEmailFlow(true)} chevron />
                          )}

                          {/* Account */}
                          <div className="px-2 pt-2">
                            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">Account</p>
                          </div>
                          <AccountActionRow icon={PauseCircle} label="Pause Account" detail="Take a break for 30 days" color="#D97706" onClick={() => toast({ title: 'Coming soon', description: 'Pause functionality will be available shortly.' })} chevron />
                          <AccountActionRow icon={XCircle} label="Cancel Account" detail="We'll miss you" color="#DC2626" onClick={() => { setShowCancelFlow(true); setCancelStep('survey'); setCancelReason(''); }} chevron />
                          
                          <div className="px-2 pt-3 pb-1">
                            <button
                              onClick={handleSignOut}
                              className="w-full flex items-center justify-center gap-2 rounded-lg border border-border py-2 text-xs font-medium text-muted-foreground hover:text-foreground hover:border-foreground/30 transition-colors"
                            >
                              <LogOut className="w-3.5 h-3.5" />
                              Sign Out
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Cancel flow overlay */}
                    <AnimatePresence>
                      {showCancelFlow && (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="absolute inset-0 bg-background z-10 flex flex-col"
                        >
                          <div className="px-4 py-3 border-b border-border/30 flex items-center justify-between">
                            <h3 className="text-sm font-bold text-foreground">
                              {cancelStep === 'survey' && 'Before you go…'}
                              {cancelStep === 'pause' && 'How about a break instead?'}
                              {cancelStep === 'confirm' && 'Confirm cancellation'}
                              {cancelStep === 'done' && 'Account cancelled'}
                            </h3>
                            <button onClick={() => setShowCancelFlow(false)} className="w-6 h-6 rounded-full border border-border flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors">
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                          <div className="flex-1 p-4 overflow-y-auto">
                            {cancelStep === 'survey' && (
                              <div className="space-y-3">
                                <p className="text-xs text-muted-foreground">We'd love to know why so we can improve. This is optional.</p>
                                {['Not using it enough', 'Too expensive', 'Missing features I need', 'Switching to another service', 'Just trying it out', 'Other'].map(reason => (
                                  <button
                                    key={reason}
                                    onClick={() => setCancelReason(reason)}
                                    className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition-colors ${
                                      cancelReason === reason
                                        ? 'border-primary bg-primary/5 text-foreground'
                                        : 'border-border/50 text-muted-foreground hover:border-border hover:text-foreground'
                                    }`}
                                  >
                                    {reason}
                                  </button>
                                ))}
                                <button
                                  onClick={() => setCancelStep('pause')}
                                  className="w-full mt-2 rounded-lg bg-destructive/10 text-destructive text-xs font-medium py-2.5 hover:bg-destructive/20 transition-colors"
                                >
                                  Continue with cancellation
                                </button>
                                <button
                                  onClick={() => setShowCancelFlow(false)}
                                  className="w-full text-xs text-muted-foreground hover:text-foreground transition-colors py-1"
                                >
                                  Never mind, I'll stay
                                </button>
                              </div>
                            )}
                            {cancelStep === 'pause' && (
                              <div className="space-y-3">
                                <div className="rounded-lg border border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 p-3">
                                  <div className="flex items-center gap-2 mb-1.5">
                                    <PauseCircle className="w-4 h-4 text-amber-600" />
                                    <p className="text-xs font-bold text-foreground">Pause for 30 days instead?</p>
                                  </div>
                                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                                    Your agent and all your data will be saved. You won't be charged during the pause. Pick up right where you left off.
                                  </p>
                                </div>
                                <button
                                  onClick={() => { setShowCancelFlow(false); /* TODO: pause account */ }}
                                  className="w-full rounded-lg bg-amber-500 text-white text-xs font-medium py-2.5 hover:bg-amber-600 transition-colors"
                                >
                                  Pause my account for 30 days
                                </button>
                                <button
                                  onClick={() => setCancelStep('confirm')}
                                  className="w-full rounded-lg bg-destructive/10 text-destructive text-xs font-medium py-2.5 hover:bg-destructive/20 transition-colors"
                                >
                                  No, I want to cancel
                                </button>
                                <button
                                  onClick={() => setShowCancelFlow(false)}
                                  className="w-full text-xs text-muted-foreground hover:text-foreground transition-colors py-1"
                                >
                                  Never mind, I'll stay
                                </button>
                              </div>
                            )}
                            {cancelStep === 'confirm' && (
                              <div className="space-y-3">
                                <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3">
                                  <p className="text-xs font-bold text-foreground mb-1">What happens when you cancel:</p>
                                  <ul className="space-y-1 text-[11px] text-muted-foreground">
                                    <li>• Your agent will stay active until your trial/billing period ends</li>
                                    <li>• All your data is kept for 30 days in case you change your mind</li>
                                    <li>• After 30 days, your data will be permanently deleted</li>
                                    <li>• You can reactivate anytime during those 30 days</li>
                                  </ul>
                                </div>
                                <button
                                  onClick={() => setCancelStep('done')}
                                  className="w-full rounded-lg bg-destructive text-white text-xs font-medium py-2.5 hover:bg-destructive/90 transition-colors"
                                >
                                  Confirm cancellation
                                </button>
                                <button
                                  onClick={() => setShowCancelFlow(false)}
                                  className="w-full text-xs text-muted-foreground hover:text-foreground transition-colors py-1"
                                >
                                  I changed my mind — keep my account
                                </button>
                              </div>
                            )}
                            {cancelStep === 'done' && (
                              <div className="text-center space-y-3 py-4">
                                <div className="w-12 h-12 rounded-full bg-muted mx-auto flex items-center justify-center">
                                  <Heart className="w-5 h-5 text-muted-foreground" />
                                </div>
                                <p className="text-sm font-medium text-foreground">We're sorry to see you go</p>
                                <p className="text-xs text-muted-foreground leading-relaxed">
                                  Your account access continues until the end of your current period. You can reactivate anytime within 30 days.
                                </p>
                                <button
                                  onClick={() => { setShowCancelFlow(false); setOpen(false); }}
                                  className="rounded-lg border border-border px-4 py-2 text-xs font-medium text-foreground hover:bg-muted transition-colors"
                                >
                                  Close
                                </button>
                              </div>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            );
          })()}
          </div>
        </div>
    </header>
  );
}
