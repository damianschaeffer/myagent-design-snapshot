import { useState, useCallback } from 'react';
import { CheckSquare, Lightbulb, Plus, CheckCircle2, User, Bot, ExternalLink, ChevronUp, AlertCircle, Clock, Calendar as CalendarIcon, Edit3, MessageSquare, ArrowRight, ChevronDown, Loader2 } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { UnifiedCard } from '@/components/ui/UnifiedCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  CARDS_UNIFIED_TYPOGRAPHY,
  CARDS_UNIFIED_BACKGROUNDS,
  CARDS_UNIFIED_SHADOWS,
} from '@/config/cardsUnified';

// ═══════════════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════════════

type KanbanColumn = 'queue' | 'in_progress' | 'waiting_on' | 'done';
type TaskType = 'standard' | 'goal' | 'commitment' | 'calendar' | 'follow_up';
type TaskOwner = 'agent' | 'user' | 'external';
type TaskSource = 'conversation' | 'email' | 'voice_memo' | 'manual' | 'calendar' | 'agent_proactive';

interface TaskItem {
  id: string;
  title: string;
  description?: string;
  status: KanbanColumn;
  taskType: TaskType;
  owner: TaskOwner;
  source: TaskSource;
  priority: number;
  dueDate?: string;
  category?: string;
  waitingOn?: string;
  outcome?: string;
  notes?: string[];
  completedAt?: string;
}

interface TasksCardProps {
  agentColor?: string;
  tasks?: TaskItem[];
  onClose?: () => void;
}

// ═══════════════════════════════════════════════════════════════════════════
// CONFIG
// ═══════════════════════════════════════════════════════════════════════════

const COLUMN_CONFIG: Record<KanbanColumn, { label: string; shortLabel: string; color: string }> = {
  queue: { label: 'Queue', shortLabel: 'Queue', color: 'hsl(var(--muted-foreground))' },
  in_progress: { label: 'In Progress', shortLabel: 'Active', color: 'hsl(var(--chart-4))' },
  waiting_on: { label: 'Waiting On', shortLabel: 'Waiting', color: 'hsl(var(--chart-1))' },
  done: { label: 'Done', shortLabel: 'Done', color: 'hsl(var(--chart-2))' },
};

const OWNER_CONFIG: Record<TaskOwner, { icon: typeof Bot; label: string; actionLabel: string }> = {
  agent: { icon: Bot, label: 'Agent', actionLabel: 'Agent handling' },
  user: { icon: User, label: 'You', actionLabel: 'Needs your action' },
  external: { icon: ExternalLink, label: 'External', actionLabel: 'Waiting on external' },
};

const TYPE_COLORS: Record<TaskType, string> = {
  standard: 'hsl(var(--muted-foreground))',
  goal: '#9333EA',
  commitment: '#16A34A',
  calendar: '#2563EB',
  follow_up: '#EA580C',
};

const CATEGORY_OPTIONS = ['Marketing', 'Sales', 'Operations', 'Support', 'Product', 'Admin', 'Finance', 'Content', 'Outreach'];
const TYPE_OPTIONS: { value: TaskType; label: string }[] = [
  { value: 'standard', label: 'Standard' },
  { value: 'goal', label: 'Goal' },
  { value: 'commitment', label: 'Commitment' },
  { value: 'calendar', label: 'Calendar' },
  { value: 'follow_up', label: 'Follow-up' },
];
const OWNER_OPTIONS: { value: TaskOwner; label: string }[] = [
  { value: 'agent', label: 'Agent' },
  { value: 'user', label: 'Me' },
  { value: 'external', label: 'External' },
];
const PRIORITY_OPTIONS = [
  { value: 5, label: '🔴 Urgent', short: '🔴' },
  { value: 4, label: '🟠 High', short: '🟠' },
  { value: 3, label: '🟡 Medium', short: '🟡' },
  { value: 2, label: '🟢 Low', short: '🟢' },
  { value: 1, label: '⚪ Someday', short: '⚪' },
];

const STATUS_TABS: KanbanColumn[] = ['queue', 'in_progress', 'waiting_on', 'done'];

// Time slots in 15-minute increments
const TIME_SLOTS = Array.from({ length: 96 }, (_, i) => {
  const h = Math.floor(i / 4);
  const m = (i % 4) * 15;
  const value = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
  const label = `${h12}:${String(m).padStart(2, '0')} ${period}`;
  return { value, label };
});

function formatTime12(time: string): string {
  const [hStr, mStr] = time.split(':');
  const h = parseInt(hStr, 10);
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return `${h12}:${mStr} ${period}`;
}



const DEMO_TASKS: TaskItem[] = [
  { id: '1', title: 'Research competitor pricing benchmark', description: 'Analyze top 5 competitor pricing structures and positioning', status: 'queue', taskType: 'goal', owner: 'agent', source: 'conversation', priority: 3, category: 'Sales', dueDate: '2026-02-26', notes: ['Started gathering data from public pricing pages'] },
  { id: '7', title: 'Review blog draft before publishing', status: 'queue', taskType: 'standard', owner: 'user', source: 'email', priority: 4, category: 'Content', dueDate: '2026-02-24' },
  { id: '2', title: 'Draft follow-ups for 3 leads', description: 'Personalized follow-up messages based on last conversation', status: 'in_progress', taskType: 'commitment', owner: 'agent', source: 'agent_proactive', priority: 5, category: 'Outreach', dueDate: '2026-02-24', notes: ['2 of 3 drafted, waiting on CRM data for Marcus'] },
  { id: '3', title: 'Complete settings configuration', status: 'in_progress', taskType: 'goal', owner: 'user', source: 'manual', priority: 4, category: 'Admin' },
  { id: '4', title: 'Legal team contract review', description: 'Waiting on legal to finalize service agreement', status: 'waiting_on', taskType: 'standard', owner: 'external', source: 'email', priority: 3, waitingOn: 'Legal team — Sarah M.', category: 'Operations', dueDate: '2026-02-28' },
  { id: '8', title: 'Client approval on new design mockups', status: 'waiting_on', taskType: 'standard', owner: 'external', source: 'conversation', priority: 4, waitingOn: 'Jessica (client)', category: 'Product' },
  { id: '5', title: 'Onboarding call completed', status: 'done', taskType: 'standard', owner: 'agent', source: 'conversation', priority: 4, outcome: 'Successfully onboarded — all preferences captured', completedAt: new Date().toISOString() },
  { id: '6', title: '5 outreach messages sent', status: 'done', taskType: 'commitment', owner: 'agent', source: 'agent_proactive', priority: 3, outcome: '3 replies received, 1 meeting booked', completedAt: new Date(Date.now() - 86400000 * 2).toISOString() },
  { id: '9', title: 'Set up email automation sequence', status: 'done', taskType: 'goal', owner: 'agent', source: 'manual', priority: 3, outcome: '4-email welcome sequence activated', completedAt: new Date(Date.now() - 86400000 * 8).toISOString() },
];

// ═══════════════════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════════════════

function isOverdue(dueDate?: string): boolean {
  if (!dueDate) return false;
  return new Date(dueDate) < new Date(new Date().toDateString());
}

function isDueToday(dueDate?: string): boolean {
  if (!dueDate) return false;
  const today = new Date().toDateString();
  return new Date(dueDate).toDateString() === today;
}

function formatDueDate(dueDate: string): string {
  const d = new Date(dueDate);
  const today = new Date();
  const diffDays = Math.round((d.getTime() - new Date(today.toDateString()).getTime()) / 86400000);
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  if (diffDays === -1) return 'Yesterday';
  if (diffDays < -1) return `${Math.abs(diffDays)}d overdue`;
  if (diffDays <= 7) return `In ${diffDays}d`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function groupDoneTasks(tasks: TaskItem[]): { label: string; tasks: TaskItem[] }[] {
  const now = new Date();
  const todayStart = new Date(now.toDateString()).getTime();
  const weekStart = todayStart - 6 * 86400000;

  const today: TaskItem[] = [];
  const thisWeek: TaskItem[] = [];
  const earlier: TaskItem[] = [];

  tasks.forEach(t => {
    const completedTime = t.completedAt ? new Date(t.completedAt).getTime() : 0;
    if (completedTime >= todayStart) today.push(t);
    else if (completedTime >= weekStart) thisWeek.push(t);
    else earlier.push(t);
  });

  const groups: { label: string; tasks: TaskItem[] }[] = [];
  if (today.length) groups.push({ label: 'Today', tasks: today });
  if (thisWeek.length) groups.push({ label: 'This Week', tasks: thisWeek });
  if (earlier.length) groups.push({ label: 'Earlier', tasks: earlier });
  return groups;
}

// ═══════════════════════════════════════════════════════════════════════════
// SUB-COMPONENTS
// ═══════════════════════════════════════════════════════════════════════════

function OwnerBadge({ owner, waitingOn, agentColor }: { owner: TaskOwner; waitingOn?: string; agentColor: string }) {
  const config = OWNER_CONFIG[owner];
  const Icon = config.icon;
  const isUser = owner === 'user';

  return (
    <div
      className="flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-semibold"
      style={{
        backgroundColor: isUser ? `${agentColor}18` : 'hsl(var(--muted) / 0.5)',
        color: isUser ? agentColor : 'hsl(var(--muted-foreground))',
      }}
    >
      <Icon className="w-2.5 h-2.5" />
      <span>{waitingOn ? `Waiting: ${waitingOn}` : config.actionLabel}</span>
    </div>
  );
}

function DueDateBadge({ dueDate }: { dueDate: string }) {
  const overdue = isOverdue(dueDate);
  const today = isDueToday(dueDate);
  return (
    <span
      className={`flex items-center gap-0.5 text-[9px] font-medium ${
        overdue ? 'text-destructive' : today ? 'text-amber-600 dark:text-amber-400' : 'text-muted-foreground'
      }`}
    >
      {overdue ? <AlertCircle className="w-2.5 h-2.5" /> : <CalendarIcon className="w-2.5 h-2.5" />}
      {formatDueDate(dueDate)}
    </span>
  );
}

interface TaskRowProps {
  task: TaskItem;
  agentColor: string;
  isExpanded: boolean;
  onToggle: () => void;
  onEditField: (taskId: string, field: string, value: string) => void;
  editingField: string | null;
  onStartEdit: (field: string) => void;
  onCancelEdit: () => void;
  newNote: string;
  onNewNoteChange: (v: string) => void;
  onAddNote: (taskId: string) => void;
}

function TaskRow({
  task, agentColor, isExpanded, onToggle, onEditField,
  editingField, onStartEdit, onCancelEdit, newNote, onNewNoteChange, onAddNote,
}: TaskRowProps) {
  const isDone = task.status === 'done';
  const overdue = isOverdue(task.dueDate);
  const priorityEmoji = PRIORITY_OPTIONS.find(p => p.value === task.priority)?.short || '';

  return (
    <div
      className={`rounded-lg ${CARDS_UNIFIED_BACKGROUNDS.fieldItem} border transition-colors ${
        overdue && !isDone ? 'border-destructive/30' : 'border-border/30'
      }`}
    >
      {/* Main row — always visible */}
      <div className="p-2.5 cursor-pointer" onClick={onToggle}>
        <div className="flex items-start gap-2">
          {isDone ? (
            <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: COLUMN_CONFIG.done.color }} />
          ) : (
            <span className="text-[11px] mt-0.5 flex-shrink-0 leading-none">{priorityEmoji}</span>
          )}
          <div className="flex-1 min-w-0">
            <p className={`${CARDS_UNIFIED_TYPOGRAPHY.value} text-foreground text-[11px] leading-snug ${isDone ? 'text-foreground/60' : ''}`}>
              {task.title}
            </p>
            <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
              <OwnerBadge owner={task.owner} waitingOn={task.waitingOn} agentColor={agentColor} />
              {task.dueDate && !isDone && <DueDateBadge dueDate={task.dueDate} />}
              {task.taskType !== 'standard' && (
                <Badge variant="outline" className="text-[8px] px-1 py-0 h-3.5 capitalize"
                  style={{ color: TYPE_COLORS[task.taskType], borderColor: `${TYPE_COLORS[task.taskType]}40` }}>
                  {task.taskType === 'follow_up' ? 'Follow-up' : task.taskType}
                </Badge>
              )}
              {task.category && (
                <Badge variant="secondary" className="text-[8px] px-1 py-0 h-3.5">{task.category}</Badge>
              )}
            </div>
          </div>
          <ChevronDown className={`w-3 h-3 text-muted-foreground flex-shrink-0 mt-1 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
        </div>
      </div>

      {/* Expanded detail panel */}
      {isExpanded && (
        <div className="px-2.5 pb-2.5 space-y-2 border-t border-border/30 pt-2" onClick={e => e.stopPropagation()}>
          {/* Description */}
          {task.description && (
            <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>{task.description}</p>
          )}

          {/* Outcome (done tasks) */}
          {task.outcome && (
            <div className="flex items-start gap-1.5 p-1.5 rounded-md bg-chart-2/10">
              <CheckCircle2 className="w-3 h-3 text-chart-2 mt-0.5 flex-shrink-0" />
              <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-foreground`}>{task.outcome}</span>
            </div>
          )}

          {/* Editable fields row */}
          <div className="space-y-1.5">
            {/* Status */}
            <EditableField
              label="Status"
              value={COLUMN_CONFIG[task.status].label}
              isEditing={editingField === `${task.id}-status`}
              onStartEdit={() => onStartEdit(`${task.id}-status`)}
              onCancel={onCancelEdit}
            >
              <select
                defaultValue={task.status}
                onChange={e => { onEditField(task.id, 'status', e.target.value); onCancelEdit(); }}
                className="w-full text-[11px] px-2 py-1 rounded border border-border/50 bg-background text-foreground"
                autoFocus
              >
                {STATUS_TABS.map(s => <option key={s} value={s}>{COLUMN_CONFIG[s].label}</option>)}
              </select>
            </EditableField>

            {/* Priority */}
            <EditableField
              label="Priority"
              value={PRIORITY_OPTIONS.find(p => p.value === task.priority)?.label || ''}
              isEditing={editingField === `${task.id}-priority`}
              onStartEdit={() => onStartEdit(`${task.id}-priority`)}
              onCancel={onCancelEdit}
            >
              <select
                defaultValue={task.priority}
                onChange={e => { onEditField(task.id, 'priority', e.target.value); onCancelEdit(); }}
                className="w-full text-[11px] px-2 py-1 rounded border border-border/50 bg-background text-foreground"
                autoFocus
              >
                {PRIORITY_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </EditableField>

            {/* Owner */}
            <EditableField
              label="Owner"
              value={OWNER_CONFIG[task.owner].actionLabel}
              isEditing={editingField === `${task.id}-owner`}
              onStartEdit={() => onStartEdit(`${task.id}-owner`)}
              onCancel={onCancelEdit}
            >
              <select
                defaultValue={task.owner}
                onChange={e => { onEditField(task.id, 'owner', e.target.value); onCancelEdit(); }}
                className="w-full text-[11px] px-2 py-1 rounded border border-border/50 bg-background text-foreground"
                autoFocus
              >
                {OWNER_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </EditableField>
          </div>

          {/* Metadata */}
          <div className="flex items-center gap-2 text-[9px] text-muted-foreground">
            <span className="capitalize">via {task.source.replace(/_/g, ' ')}</span>
            {task.completedAt && (
              <>
                <span>·</span>
                <span>Completed {new Date(task.completedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
              </>
            )}
          </div>

          {/* Notes */}
          {task.notes && task.notes.length > 0 && (
            <div className="space-y-1">
              <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground font-semibold`}>Notes</span>
              {task.notes.map((note, i) => (
                <div key={i} className="flex items-start gap-1.5 pl-1">
                  <MessageSquare className="w-2.5 h-2.5 text-muted-foreground mt-0.5 flex-shrink-0" />
                  <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-foreground`}>{note}</span>
                </div>
              ))}
            </div>
          )}

          {/* Add note inline */}
          <div className="flex items-center gap-1.5">
            <Input
              value={newNote}
              onChange={e => onNewNoteChange(e.target.value)}
              placeholder="Add a note…"
              className="h-7 text-[11px] flex-1"
              onKeyDown={e => { if (e.key === 'Enter' && newNote.trim()) onAddNote(task.id); }}
            />
            <Button
              size="sm"
              variant="ghost"
              className="h-7 px-2 text-[10px]"
              disabled={!newNote.trim()}
              onClick={() => onAddNote(task.id)}
            >
              <ArrowRight className="w-3 h-3" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function EditableField({
  label, value, isEditing, onStartEdit, onCancel, children,
}: {
  label: string; value: string; isEditing: boolean;
  onStartEdit: () => void; onCancel: () => void; children: React.ReactNode;
}) {
  if (isEditing) {
    return (
      <div className="space-y-0.5">
        <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>{label}</span>
        {children}
      </div>
    );
  }
  return (
    <button onClick={onStartEdit} className="w-full flex items-center justify-between py-0.5 group text-left">
      <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>{label}</span>
      <div className="flex items-center gap-1">
        <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-foreground`}>{value}</span>
        <Edit3 className="w-2.5 h-2.5 text-muted-foreground" />
      </div>
    </button>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// ADD TASK FORM
// ═══════════════════════════════════════════════════════════════════════════

function AddTaskForm({ agentColor, onTaskAdded }: { agentColor: string; onTaskAdded?: () => void }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<TaskType>('standard');
  const [owner, setOwner] = useState<TaskOwner>('agent');
  const [priority, setPriority] = useState(3);
  const [category, setCategory] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [dueTime, setDueTime] = useState('');
  const [notes, setNotes] = useState('');

  const handleSubmit = useCallback(async () => {
    if (!title.trim() || !user?.id) return;
    setSaving(true);
    try {
      // Get the user's client_agent id
      const { data: agent } = await supabase
        .from('client_agents')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();
      if (!agent) throw new Error('No agent found');

      const dueDateFull = dueDate
        ? (dueTime ? `${dueDate}T${dueTime}:00` : `${dueDate}T23:59:00`)
        : null;

      await supabase.from('client_tasks').insert({
        agent_id: agent.id,
        title: title.trim(),
        description: description.trim() || null,
        task_type: type,
        owner,
        source: 'manual',
        priority,
        category: category || null,
        due_date: dueDateFull,
        status: 'queue',
        notes: notes.trim() ? [notes.trim()] : [],
      });

      toast.success('Task created');
      // Reset
      setTitle(''); setDescription(''); setType('standard'); setOwner('agent');
      setPriority(3); setCategory(''); setDueDate(''); setDueTime(''); setNotes('');
      queryClient.invalidateQueries({ queryKey: ['client-dashboard'] });
      onTaskAdded?.();
    } catch (err) {
      console.error('[AddTaskForm]', err);
      toast.error('Failed to create task');
    } finally {
      setSaving(false);
    }
  }, [title, description, type, owner, priority, category, dueDate, dueTime, notes, user?.id, queryClient, onTaskAdded]);

  return (
    <div className="space-y-2.5 p-1">
      <Input
        value={title}
        onChange={e => setTitle(e.target.value)}
        placeholder="What needs to happen?"
        className="h-9 text-[12px] font-medium"
      />
      <Textarea
        value={description}
        onChange={e => setDescription(e.target.value)}
        placeholder="Description (optional)…"
        className="min-h-[60px] text-[11px]"
      />
      <div className="grid grid-cols-2 gap-1.5">
        <div>
          <span className="text-[9px] text-muted-foreground font-semibold uppercase tracking-wider">Due Date</span>
          <Popover>
            <PopoverTrigger asChild>
              <button
                className={cn(
                  "w-full h-8 mt-0.5 flex items-center justify-between rounded-md border border-input bg-background px-2 text-[11px]",
                  !dueDate && "text-muted-foreground"
                )}
              >
                {dueDate ? format(new Date(dueDate + 'T00:00:00'), 'MM/dd/yyyy') : 'Pick date'}
                <CalendarIcon className="w-3.5 h-3.5 text-muted-foreground" />
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={dueDate ? new Date(dueDate + 'T00:00:00') : undefined}
                onSelect={(d) => setDueDate(d ? format(d, 'yyyy-MM-dd') : '')}
                initialFocus
                className={cn("p-3 pointer-events-auto")}
              />
            </PopoverContent>
          </Popover>
        </div>
        <div>
          <span className="text-[9px] text-muted-foreground font-semibold uppercase tracking-wider">Due Time</span>
          <Popover>
            <PopoverTrigger asChild>
              <button
                className={cn(
                  "w-full h-8 mt-0.5 flex items-center justify-between rounded-md border border-input bg-background px-2 text-[11px]",
                  !dueTime && "text-muted-foreground"
                )}
              >
                {dueTime ? formatTime12(dueTime) : 'Pick time'}
                <Clock className="w-3.5 h-3.5 text-muted-foreground" />
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-[160px] p-0" align="start">
              <div className="max-h-[200px] overflow-y-auto py-1">
                {TIME_SLOTS.map((slot) => (
                  <button
                    key={slot.value}
                    onClick={() => setDueTime(slot.value)}
                    className={cn(
                      "w-full text-left px-3 py-1.5 text-[11px] hover:bg-accent transition-colors",
                      dueTime === slot.value && "bg-primary/10 text-primary font-medium"
                    )}
                  >
                    {slot.label}
                  </button>
                ))}
              </div>
            </PopoverContent>
          </Popover>
        </div>
      </div>
      <div className="space-y-1.5">
        <SelectField label="Type" value={type} onChange={v => setType(v as TaskType)} options={TYPE_OPTIONS.map(o => ({ value: o.value, label: o.label }))} />
        <SelectField label="Owner" value={owner} onChange={v => setOwner(v as TaskOwner)} options={OWNER_OPTIONS.map(o => ({ value: o.value, label: o.label }))} />
        <SelectField label="Priority" value={String(priority)} onChange={v => setPriority(Number(v))} options={PRIORITY_OPTIONS.map(o => ({ value: String(o.value), label: o.label }))} />
        <SelectField label="Category" value={category} onChange={setCategory} options={[{ value: '', label: 'None' }, ...CATEGORY_OPTIONS.map(c => ({ value: c, label: c }))]} />
      </div>
      <div>
        <span className="text-[9px] text-muted-foreground font-semibold uppercase tracking-wider">Notes</span>
        <Textarea
          value={notes}
          onChange={e => setNotes(e.target.value)}
          placeholder="Add a note…"
          className="min-h-[50px] text-[11px] mt-0.5"
        />
      </div>
      <Button
        size="sm"
        className="w-full h-9 text-[12px] font-semibold"
        style={{ backgroundColor: agentColor }}
        disabled={!title.trim() || saving}
        onClick={handleSubmit}
      >
        {saving ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <Plus className="w-3.5 h-3.5 mr-1" />}
        {saving ? 'Creating…' : 'Add Task'}
      </Button>
    </div>
  );
}

function SelectField({ label, value, onChange, options }: {
  label: string; value: string; onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div className="flex items-center justify-between">
      <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>{label}</span>
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        className="text-[11px] px-2 py-1 rounded border border-border/50 bg-background text-foreground outline-none max-w-[55%]"
      >
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════

export function TasksCard({ agentColor = '#2563EB', tasks = DEMO_TASKS, onClose }: TasksCardProps) {
  const [activeTab, setActiveTab] = useState<KanbanColumn | 'add'>('queue');
  const [expandedTask, setExpandedTask] = useState<string | null>(null);
  const [editingField, setEditingField] = useState<string | null>(null);
  const [newNote, setNewNote] = useState('');

  const counts: Record<KanbanColumn, number> = {
    queue: tasks.filter(t => t.status === 'queue').length,
    in_progress: tasks.filter(t => t.status === 'in_progress').length,
    waiting_on: tasks.filter(t => t.status === 'waiting_on').length,
    done: tasks.filter(t => t.status === 'done').length,
  };

  const filteredTasks = activeTab === 'add' || activeTab === 'done'
    ? []
    : tasks.filter(t => t.status === activeTab);

  const doneTasks = activeTab === 'done' ? tasks.filter(t => t.status === 'done') : [];
  const doneGroups = activeTab === 'done' ? groupDoneTasks(doneTasks) : [];

  const handleEditField = (taskId: string, field: string, value: string) => {
    // In a real implementation this would update state/DB
    console.log('Edit task', taskId, field, value);
  };

  const handleAddNote = (taskId: string) => {
    console.log('Add note to task', taskId, newNote);
    setNewNote('');
  };

  const renderTaskRow = (task: TaskItem) => (
    <TaskRow
      key={task.id}
      task={task}
      agentColor={agentColor}
      isExpanded={expandedTask === task.id}
      onToggle={() => setExpandedTask(expandedTask === task.id ? null : task.id)}
      onEditField={handleEditField}
      editingField={editingField}
      onStartEdit={setEditingField}
      onCancelEdit={() => setEditingField(null)}
      newNote={newNote}
      onNewNoteChange={setNewNote}
      onAddNote={handleAddNote}
    />
  );

  return (
    <UnifiedCard animated hoverable topBorderColor={agentColor} className="p-0 overflow-hidden">
      {/* Header */}
      <div className={`px-3 py-3 ${CARDS_UNIFIED_BACKGROUNDS.headerFooter} ${CARDS_UNIFIED_SHADOWS.header}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: agentColor }}>
              <CheckSquare className="w-4 h-4 text-white" />
            </div>
            <div>
              <h3 className={`${CARDS_UNIFIED_TYPOGRAPHY.title} text-foreground`}>Tasks</h3>
              <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>
                Forward email · Voice memo · Text me
              </p>
            </div>
          </div>
          {onClose && (
            <button onClick={onClose} className="p-1 hover:bg-muted/50 rounded-md transition-colors" aria-label="Minimize">
              <ChevronUp className="w-4 h-4 text-muted-foreground" />
            </button>
          )}
        </div>
      </div>

      {/* Demo data notice */}
      {tasks === DEMO_TASKS && tasks.length > 0 && (
        <div className="text-center py-1.5 text-[10px] text-muted-foreground/70 italic border-b border-border/20">
          ✨ Example tasks shown — real tasks will appear as your agent works for you
        </div>
      )}

      {/* Status tabs */}
      <div className="flex border-b border-border/30">
        {STATUS_TABS.map((col) => {
          const isActive = activeTab === col;
          return (
            <button
              key={col}
              onClick={() => { setActiveTab(col); setExpandedTask(null); }}
              className={`flex-1 py-2 text-center transition-colors border-b-2 ${
                isActive ? 'border-current' : 'border-transparent'
              }`}
              style={isActive ? { borderColor: COLUMN_CONFIG[col].color, color: COLUMN_CONFIG[col].color } : undefined}
            >
              <span className="text-sm font-bold block leading-none">{counts[col]}</span>
              <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} ${isActive ? '' : 'text-muted-foreground'}`}>
                {COLUMN_CONFIG[col].shortLabel}
              </span>
            </button>
          );
        })}
        <button
          onClick={() => { setActiveTab('add'); setExpandedTask(null); }}
          className={`px-3 py-2 text-center transition-colors border-b-2 ${
            activeTab === 'add' ? 'border-current' : 'border-transparent text-muted-foreground'
          }`}
          style={activeTab === 'add' ? { borderColor: agentColor, color: agentColor } : undefined}
        >
          <Plus className="w-4 h-4 mx-auto" />
          <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label}`}>Add</span>
        </button>
      </div>

      {/* Content */}
      <div className="p-2 space-y-1.5 max-h-[400px] overflow-y-auto">
        {/* Queue / Active / Waiting tabs */}
        {activeTab !== 'add' && activeTab !== 'done' && (
          <>
            {filteredTasks.length === 0 && (
              <div className="p-4 text-center">
                <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>No tasks here yet</span>
              </div>
            )}
            {filteredTasks.map(renderTaskRow)}
          </>
        )}

        {/* Done tab — grouped */}
        {activeTab === 'done' && (
          <>
            {doneGroups.length === 0 && (
              <div className="p-4 text-center">
                <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>No completed tasks yet</span>
              </div>
            )}
            {doneGroups.map(group => (
              <div key={group.label} className="space-y-1.5">
                <div className="flex items-center gap-2 pt-1">
                  <Clock className="w-3 h-3 text-muted-foreground" />
                  <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground font-semibold uppercase tracking-wide`}>
                    {group.label}
                  </span>
                  <div className="flex-1 border-t border-border/20" />
                </div>
                {group.tasks.map(renderTaskRow)}
              </div>
            ))}
          </>
        )}

        {/* Add tab */}
        {activeTab === 'add' && <AddTaskForm agentColor={agentColor} />}
      </div>

      {/* Intake note — bottom */}
      <div className="px-3 py-2 border-t border-border/30" style={{ backgroundColor: `${agentColor}08` }}>
        <div className="flex items-center gap-2">
          <Lightbulb className="w-3.5 h-3.5 flex-shrink-0" style={{ color: agentColor }} />
          <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>
            If you think of anything, send it to me and I'll load it into your queue.
          </span>
        </div>
      </div>
    </UnifiedCard>
  );
}
