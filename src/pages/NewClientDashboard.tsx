import { useNewDashboard, type MemoryEntry, type DashboardProduct, type ProactiveAction } from '@/hooks/useNewDashboard';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import {
  User, Building2, Calendar, Star, Brain, MessageSquare,
  Clock, Target, Sparkles, Package, ArrowRight,
  Phone, Mail, Megaphone, CheckCircle2, AlertCircle,
  Zap, Heart, Bell, ListChecks
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

// ── Phase helpers ──
const PHASES = ['new', 'onboarding', 'building', 'established', 'deep'] as const;
const phaseIndex = (p: string) => Math.max(0, PHASES.indexOf(p as typeof PHASES[number]));
const phasePercent = (p: string) => ((phaseIndex(p) + 1) / PHASES.length) * 100;

const CATEGORY_STYLES: Record<string, { color: string; icon: typeof Star }> = {
  fact: { color: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20', icon: Star },
  preference: { color: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20', icon: Heart },
  milestone: { color: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20', icon: Sparkles },
  interaction: { color: 'bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20', icon: MessageSquare },
  task: { color: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20', icon: ListChecks },
  general: { color: 'bg-muted text-muted-foreground border-border', icon: Brain },
};

const STATUS_STYLES: Record<string, string> = {
  active: 'bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20',
  pending: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  setting_up: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
  paused: 'bg-muted text-muted-foreground border-border',
  completed: 'bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20',
  cancelled: 'bg-destructive/10 text-destructive border-destructive/20',
};

const ACTION_ICONS: Record<string, typeof Zap> = {
  voice_memo: Phone,
  sms: MessageSquare,
  email: Mail,
  call_schedule: Phone,
  task_create: ListChecks,
  product_introduce: Package,
  check_in: Heart,
  escalate_to_damian: AlertCircle,
  celebration: Sparkles,
  reminder: Bell,
};

function NewClientDashboard() {
  const { data, isLoading, error } = useNewDashboard();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background p-4 md:p-8 space-y-6">
        <Skeleton className="h-32 w-full rounded-xl" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
        <Skeleton className="h-48 rounded-xl" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center space-y-4">
            <AlertCircle className="w-12 h-12 mx-auto text-muted-foreground" />
            <h2 className="text-xl font-bold text-foreground">Dashboard Not Ready</h2>
            <p className="text-muted-foreground text-sm">
              {(error as Error)?.message || 'Your client profile has not been initialized yet.'}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { profile, soul_document, memories, products, sequence, relationship, recent_actions } = data;
  const initials = (profile.contact_name || 'U').split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto p-4 md:p-8 space-y-6">
        {/* Section 1: Header / Identity Bar */}
        <HeaderSection profile={profile} relationship={relationship} initials={initials} />

        {/* Section 2: Soul / Relationship Panel */}
        <SoulSection relationship={relationship} soulDocument={soul_document} />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Section 3: Memory Timeline */}
          <MemorySection memories={memories} />

          {/* Section 4: Products */}
          <ProductsSection products={products} />
        </div>

        {/* Section 5: Sequence Progress */}
        {sequence && <SequenceSection sequence={sequence} />}

        {/* Section 6: Recent Actions */}
        {recent_actions.length > 0 && <ActionsSection actions={recent_actions} />}
      </div>
    </div>
  );
}

// ── Section 1: Header ──
function HeaderSection({ profile, relationship, initials }: {
  profile: ReturnType<typeof useNewDashboard>['data'] extends infer D ? D extends { profile: infer P } ? P : never : never;
  relationship: ReturnType<typeof useNewDashboard>['data'] extends infer D ? D extends { relationship: infer R } ? R : never : never;
  initials: string;
}) {
  return (
    <Card className="border-border/50">
      <CardContent className="p-6">
        <div className="flex items-center gap-4 flex-wrap">
          <Avatar className="h-14 w-14 ring-2 ring-primary/20">
            <AvatarImage src={profile.avatar_url || undefined} />
            <AvatarFallback className="bg-primary/10 text-primary font-bold">{initials}</AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold text-foreground truncate">
              {profile.contact_name || 'Client'}
            </h1>
            {profile.business_name && (
              <p className="text-sm text-muted-foreground flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5" />
                {profile.business_name}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="outline" className="capitalize border-primary/30 text-primary">
              {profile.package_tier || 'starter'}
            </Badge>
            <Badge
              variant="outline"
              className={
                profile.subscription_status === 'active'
                  ? 'border-green-500/30 text-green-600 dark:text-green-400'
                  : profile.subscription_status === 'trial'
                  ? 'border-amber-500/30 text-amber-600 dark:text-amber-400'
                  : 'border-border text-muted-foreground'
              }
            >
              {profile.subscription_status || 'trial'}
            </Badge>
            {relationship.trial_day > 0 && relationship.trial_day <= 14 && (
              <Badge variant="secondary" className="bg-accent/10 text-accent-foreground">
                <Calendar className="w-3 h-3 mr-1" />
                Day {relationship.trial_day} of 14
              </Badge>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Section 2: Soul / Relationship ──
function SoulSection({ relationship, soulDocument }: {
  relationship: ReturnType<typeof useNewDashboard>['data'] extends infer D ? D extends { relationship: infer R } ? R : never : never;
  soulDocument: ReturnType<typeof useNewDashboard>['data'] extends infer D ? D extends { soul_document: infer S } ? S : never : never;
}) {
  const scorePercent = Math.round((relationship.completion_score || 0) * 100);

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Brain className="w-4 h-4 text-primary" />
          Relationship
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Phase progress */}
        <div>
          <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
            {PHASES.map(p => (
              <span key={p} className={`capitalize ${relationship.phase === p ? 'text-primary font-semibold' : ''}`}>
                {p}
              </span>
            ))}
          </div>
          <Progress value={phasePercent(relationship.phase)} className="h-2" />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {/* Completion score */}
          <div className="text-center">
            <div className="relative w-16 h-16 mx-auto mb-1">
              <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                <path d="M18 2.5a15.5 15.5 0 1 1 0 31 15.5 15.5 0 0 1 0-31" fill="none" stroke="hsl(var(--muted))" strokeWidth="3" />
                <path d="M18 2.5a15.5 15.5 0 1 1 0 31 15.5 15.5 0 0 1 0-31" fill="none" stroke="hsl(var(--primary))" strokeWidth="3"
                  strokeDasharray={`${scorePercent} ${100 - scorePercent}`} strokeLinecap="round" />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-foreground">
                {scorePercent}%
              </span>
            </div>
            <p className="text-xs text-muted-foreground">Completion</p>
          </div>

          <div className="text-center space-y-1">
            <p className="text-2xl font-bold text-foreground">{relationship.interaction_count}</p>
            <p className="text-xs text-muted-foreground">Interactions</p>
          </div>

          <div className="text-center space-y-1">
            <p className="text-2xl font-bold text-foreground">{relationship.memory_count}</p>
            <p className="text-xs text-muted-foreground">Memories</p>
          </div>

          <div className="text-center space-y-1">
            <p className="text-xs text-muted-foreground">Last seen</p>
            <p className="text-sm font-medium text-foreground">
              {relationship.last_interaction_at
                ? formatDistanceToNow(new Date(relationship.last_interaction_at), { addSuffix: true })
                : 'Never'}
            </p>
          </div>
        </div>

        {/* Next best action */}
        {relationship.next_best_action && (
          <div className="flex items-start gap-2 p-3 rounded-lg bg-primary/5 border border-primary/10">
            <Target className="w-4 h-4 text-primary mt-0.5 shrink-0" />
            <div>
              <p className="text-xs font-medium text-primary mb-0.5">Next Best Action</p>
              <p className="text-sm text-foreground">{relationship.next_best_action}</p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ── Section 3: Memory Timeline ──
function MemorySection({ memories }: { memories: MemoryEntry[] }) {
  return (
    <Card className="border-border/50">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Brain className="w-4 h-4 text-purple-500" />
          Memory Timeline
          <Badge variant="secondary" className="ml-auto text-xs">{memories.length}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="all">
          <TabsList className="w-full mb-3 h-8">
            <TabsTrigger value="all" className="text-xs">All</TabsTrigger>
            <TabsTrigger value="fact" className="text-xs">Facts</TabsTrigger>
            <TabsTrigger value="preference" className="text-xs">Prefs</TabsTrigger>
            <TabsTrigger value="milestone" className="text-xs">Milestones</TabsTrigger>
          </TabsList>
          {['all', 'fact', 'preference', 'milestone'].map(tab => (
            <TabsContent key={tab} value={tab} className="mt-0">
              <ScrollArea className="h-[280px]">
                <div className="space-y-2 pr-2">
                  {(tab === 'all' ? memories : memories.filter(m => m.category === tab))
                    .map(memory => <MemoryItem key={memory.id} memory={memory} />)}
                  {(tab !== 'all' && memories.filter(m => m.category === tab).length === 0) && (
                    <p className="text-sm text-muted-foreground text-center py-8">No {tab} memories yet</p>
                  )}
                </div>
              </ScrollArea>
            </TabsContent>
          ))}
        </Tabs>
      </CardContent>
    </Card>
  );
}

function MemoryItem({ memory }: { memory: MemoryEntry }) {
  const style = CATEGORY_STYLES[memory.category] || CATEGORY_STYLES.general;
  const Icon = style.icon;
  return (
    <div className="flex items-start gap-2.5 p-2.5 rounded-lg hover:bg-muted/50 transition-colors">
      <div className={`p-1.5 rounded-md ${style.color} shrink-0`}>
        <Icon className="w-3.5 h-3.5" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-foreground leading-snug">{memory.content}</p>
        <div className="flex items-center gap-2 mt-1">
          <Badge variant="outline" className={`text-[10px] py-0 px-1.5 capitalize ${style.color}`}>
            {memory.category}
          </Badge>
          {memory.source && (
            <span className="text-[10px] text-muted-foreground">{memory.source}</span>
          )}
          <span className="text-[10px] text-muted-foreground ml-auto">
            {formatDistanceToNow(new Date(memory.created_at), { addSuffix: true })}
          </span>
        </div>
      </div>
    </div>
  );
}

// ── Section 4: Products ──
function ProductsSection({ products }: { products: DashboardProduct[] }) {
  const grouped = products.reduce((acc, p) => {
    const cat = p.product?.role_category || 'Other';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(p);
    return acc;
  }, {} as Record<string, DashboardProduct[]>);

  const activeCount = products.filter(p => p.status === 'active').length;

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Package className="w-4 h-4 text-green-500" />
          Products & Services
          <Badge variant="secondary" className="ml-auto text-xs">
            {activeCount}/{products.length} active
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[280px]">
          <div className="space-y-4 pr-2">
            {Object.entries(grouped).map(([category, items]) => (
              <div key={category}>
                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                  {category}
                </h4>
                <div className="space-y-1.5">
                  {items.map(item => (
                    <div key={item.id} className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/50 transition-colors">
                      <span className="text-sm text-foreground">{item.product?.name || 'Unknown Product'}</span>
                      <Badge variant="outline" className={`text-[10px] capitalize ${STATUS_STYLES[item.status] || ''}`}>
                        {item.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            {products.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-8">No products assigned yet</p>
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}

// ── Section 5: Sequence Progress ──
function SequenceSection({ sequence }: { sequence: NonNullable<ReturnType<typeof useNewDashboard>['data']>['sequence'] }) {
  if (!sequence) return null;
  const progress = sequence.total_steps > 0 ? (sequence.current_step / sequence.total_steps) * 100 : 0;

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Megaphone className="w-4 h-4 text-blue-500" />
          Sequence Progress
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-foreground">{sequence.sequence_name || 'Active Sequence'}</span>
          <Badge variant="outline" className={`text-xs capitalize ${STATUS_STYLES[sequence.status] || ''}`}>
            {sequence.status}
          </Badge>
        </div>
        <Progress value={progress} className="h-2 mb-2" />
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>Step {sequence.current_step} of {sequence.total_steps}</span>
          {sequence.next_message_at && (
            <span>Next: {formatDistanceToNow(new Date(sequence.next_message_at), { addSuffix: true })}</span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

// ── Section 6: Recent Actions ──
function ActionsSection({ actions }: { actions: ProactiveAction[] }) {
  return (
    <Card className="border-border/50">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Zap className="w-4 h-4 text-amber-500" />
          Recent Actions
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {actions.map(action => {
            const Icon = ACTION_ICONS[action.action_type] || Zap;
            return (
              <div key={action.id} className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-muted/50 transition-colors">
                <div className="p-1.5 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 shrink-0">
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-foreground capitalize">{action.action_type.replace(/_/g, ' ')}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {formatDistanceToNow(new Date(action.created_at), { addSuffix: true })}
                  </p>
                </div>
                <Badge variant="outline" className={`text-[10px] capitalize ${STATUS_STYLES[action.status] || ''}`}>
                  {action.status}
                </Badge>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

export default NewClientDashboard;
