import { useState, useCallback, useEffect, useMemo } from 'react';
import { motion, AnimatePresence, Reorder } from 'framer-motion';
import { 
  Plus, X, Save, Download, Upload, GripVertical, Database, 
  ChevronDown, ChevronRight, Trash2, Edit2, Check, RotateCcw,
  Copy, Layers, Target, Brain, Heart, MessageSquare, Shield, Clock,
  Settings, Phone, LayoutDashboard, ClipboardCopy
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { UnifiedCard } from '@/components/ui/UnifiedCard';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import SmartCallButton from '@/components/ui/SmartCallButton';
import {
  CARDS_UNIFIED_TYPOGRAPHY,
  CARDS_UNIFIED_BACKGROUNDS,
  CARDS_UNIFIED_SHADOWS,
  CARDS_UNIFIED_LAYOUT,
  getAvatarBorderStyle,
} from '@/config/cardsUnified';

// ─── Types ───────────────────────────────────────────────────────
interface FieldItem {
  id: string;
  table: string;
  column: string;
  dataType: string;
  editable?: boolean; // whether the user can edit this field in the panel
}

interface Category {
  id: string;
  name: string;
  color: string;
  fields: FieldItem[];
}

interface SavedVersion {
  name: string;
  timestamp: number;
  categories: Category[];
  unassigned: FieldItem[];
}

// ─── Color palette for categories ─────────────────────────────
const CATEGORY_COLORS = [
  'hsl(210, 80%, 55%)',  // blue
  'hsl(150, 60%, 45%)',  // green
  'hsl(280, 60%, 55%)',  // purple
  'hsl(30, 80%, 55%)',   // orange
  'hsl(350, 70%, 55%)',  // red
  'hsl(180, 60%, 45%)',  // teal
  'hsl(45, 80%, 50%)',   // gold
  'hsl(320, 60%, 55%)',  // pink
  'hsl(200, 70%, 50%)',  // sky
  'hsl(100, 50%, 45%)',  // lime
  'hsl(260, 50%, 60%)',  // lavender
  'hsl(15, 70%, 50%)',   // rust
];

// ─── Initial data from real Supabase tables ───────────────────
const TABLE_FIELDS: Record<string, { columns: string[]; color: string; description?: string }> = {
  client_agents: {
    color: 'hsl(210, 80%, 55%)',
    description: 'Core agent-user relationship record. Tracks identity, stats, and goals.',
    columns: [
      'agent_name', 'agent_role', 'agent_personality', 'agent_emoji',
      'relationship_started', 'last_interaction', 'total_conversations',
      'total_tasks_completed', 'promises_made', 'promises_kept',
      'client_goals', 'client_preferences',
    ],
  },
  client_tasks: {
    color: 'hsl(150, 60%, 45%)',
    description: 'Kanban tasks with type (standard/goal/commitment), owner (agent/user/external), and source tracking.',
    columns: [
      'title', 'description', 'status', 'priority', 'due_date',
      'completed_at', 'created_at', 'task_type', 'owner', 'source',
    ],
  },
  client_memory: {
    color: 'hsl(280, 60%, 55%)',
    description: 'Facts, preferences, and context the agent has learned from conversations.',
    columns: [
      'title', 'content', 'memory_type', 'importance', 'tags',
      'last_referenced', 'learned_from_conversation_id', 'created_at',
    ],
  },
  client_conversations: {
    color: 'hsl(30, 80%, 55%)',
    description: 'Conversation history with summaries, decisions, and extracted action items.',
    columns: [
      'conversation_date', 'summary', 'topics_discussed',
      'key_decisions', 'action_items', 'message_count',
      'messages', 'started_at', 'ended_at',
    ],
  },
  client_commitments: {
    color: 'hsl(350, 70%, 55%)',
    description: 'Promises made by the agent with delivery tracking and proof.',
    columns: [
      'commitment_text', 'status', 'due_by', 'delivered_at',
      'proof_text', 'proof_links', 'made_at', 'made_in_conversation_id',
    ],
  },
  client_soul_documents: {
    color: 'hsl(320, 60%, 55%)',
    description: 'Versioned soul documents that define agent personality and evolve over time.',
    columns: [
      'document_type', 'title', 'content', 'version',
      'is_active', 'evolved_from_id', 'created_at', 'updated_at',
    ],
  },
  client_identity_profile: {
    color: 'hsl(270, 65%, 55%)',
    description: 'User demographics, photo, role, pain points, and 90-day success definition.',
    columns: [
      'display_name', 'company', 'role', 'industry', 'location',
      'photo_url', 'photo_source', 'favorite_color',
      'biggest_pain_point', 'success_definition_90d',
      'personal_context', 'communication_style_notes',
    ],
  },
  client_identity_entries: {
    color: 'hsl(190, 70%, 45%)',
    description: 'Flexible key-value store for goals, context, and custom fields organized by section.',
    columns: [
      'field_key', 'field_value', 'section', 'source',
    ],
  },
  client_identity_history: {
    color: 'hsl(220, 50%, 55%)',
    description: 'Audit trail tracking every change to identity fields with old/new values.',
    columns: [
      'field_key', 'old_value', 'new_value', 'source',
    ],
  },
  client_engagement_dna: {
    color: 'hsl(340, 65%, 50%)',
    description: 'Communication preferences, schedule, channel priority, and autonomy settings.',
    columns: [
      'preferred_channel', 'channel_priority', 'communication_tone',
      'contact_frequency', 'contact_days', 'contact_time_start', 'contact_time_end',
      'timezone', 'work_schedule', 'energy_peak', 'focus_blocks',
      'meeting_load', 'weekend_available', 'personality_type',
      'decision_style', 'information_style', 'ai_comfort_level',
      'agent_autonomy', 'family_context', 'rapport_hooks',
    ],
  },
  client_profiles: {
    color: 'hsl(180, 60%, 45%)',
    description: 'Business profile with contact info, goals, trial status, and onboarding state.',
    columns: [
      'business_name', 'contact_name', 'contact_email', 'contact_phone',
      'industry', 'website_url', 'primary_goal', 'secondary_goals',
      'pain_points', 'services_offered', 'preferred_tone', 'preferred_greeting',
      'key_facts', 'preferences', 'trial_status', 'current_tier',
      'onboarding_phase', 'completion_percentage',
    ],
  },
  calls: {
    color: 'hsl(45, 80%, 50%)',
    description: 'Phone call records with transcripts, summaries, and captured data.',
    columns: [
      'caller_phone', 'caller_name', 'caller_email', 'caller_reason',
      'status', 'direction', 'duration_seconds', 'ai_summary',
      'captured_data', 'disposition', 'transcript',
    ],
  },
  call_analysis: {
    color: 'hsl(200, 70%, 50%)',
    description: 'AI-analyzed call outcomes, sentiment, objections, and buying signals.',
    columns: [
      'outcome', 'sentiment', 'topics_discussed', 'key_questions',
      'objections', 'successful_patterns', 'customer_type',
      'pain_points', 'buying_signals',
    ],
  },
  appointments: {
    color: 'hsl(100, 50%, 45%)',
    description: 'Scheduled meetings with type, location, status, and no-show tracking.',
    columns: [
      'title', 'appointment_type', 'start_time', 'end_time',
      'location', 'meeting_url', 'status', 'notes', 'no_show',
    ],
  },
  leads: {
    color: 'hsl(260, 50%, 60%)',
    description: 'Lead records with scoring, source attribution, and assignment.',
    columns: [
      'name', 'email', 'phone', 'source', 'status', 'score',
      'assigned_to', 'notes', 'tags',
    ],
  },
  deals: {
    color: 'hsl(15, 70%, 50%)',
    description: 'Sales pipeline deals with value, stage, probability, and close date.',
    columns: [
      'title', 'value', 'stage', 'probability', 'expected_close',
      'notes', 'tags',
    ],
  },
  activities: {
    color: 'hsl(0, 0%, 50%)',
    description: 'Activity log for calls, emails, meetings across all channels.',
    columns: [
      'activity_type', 'channel', 'direction', 'subject', 'body',
      'performed_by',
    ],
  },
  agents: {
    color: 'hsl(240, 60%, 55%)',
    description: 'Structural agent configuration: name, role, avatar, voice, colors, system prompt.',
    columns: [
      'name', 'role', 'avatar_url', 'voice_name', 'primary_color',
      'secondary_color', 'glow_color', 'personality_traits',
      'personality_description', 'phone_routing_config', 'system_prompt',
      'description',
    ],
  },
  knowledge_docs: {
    color: 'hsl(55, 70%, 45%)',
    description: 'Knowledge base documents with category, source, and approval status.',
    columns: [
      'title', 'content', 'category', 'source_type', 'source_url',
      'status', 'confidence_score',
    ],
  },
  knowledge_scores: {
    color: 'hsl(80, 55%, 45%)',
    description: 'Computed knowledge score, level, and source breakdown per agent.',
    columns: [
      'total_score', 'current_level', 'level_name',
      'documents_count', 'urls_count', 'conversations_count',
      'manual_entries_count', 'voice_notes_count',
    ],
  },
  knowledge_suggestions: {
    color: 'hsl(170, 55%, 45%)',
    description: 'AI-suggested knowledge items awaiting human review.',
    columns: [
      'suggested_text', 'category', 'confidence', 'status',
      'source_conversation_id', 'reviewed_at',
    ],
  },
};

// Default categories matching client panel
const DEFAULT_CATEGORIES: Category[] = [
  { id: 'tasks', name: 'Tasks', color: CATEGORY_COLORS[0], fields: [] },
  { id: 'memories', name: 'Memories', color: CATEGORY_COLORS[1], fields: [] },
  { id: 'goals', name: 'Goals', color: CATEGORY_COLORS[2], fields: [] },
  { id: 'preferences', name: 'Preferences', color: CATEGORY_COLORS[3], fields: [] },
  { id: 'conversations', name: 'Conversations', color: CATEGORY_COLORS[4], fields: [] },
  { id: 'trust', name: 'Trust Items', color: CATEGORY_COLORS[5], fields: [] },
  { id: 'soul', name: 'Soul', color: CATEGORY_COLORS[6], fields: [] },
  { id: 'heartbeat', name: 'Heartbeat', color: CATEGORY_COLORS[7], fields: [] },
  { id: 'identity', name: 'Identity', color: CATEGORY_COLORS[8], fields: [] },
];

function buildAllFields(): FieldItem[] {
  const fields: FieldItem[] = [];
  for (const [table, info] of Object.entries(TABLE_FIELDS)) {
    for (const col of info.columns) {
      fields.push({
        id: `${table}.${col}`,
        table,
        column: col,
        dataType: 'text',
      });
    }
  }
  return fields;
}

const STORAGE_KEY = 'field-mapper-versions';
const CURRENT_KEY = 'field-mapper-current';

// ─── Components ──────────────────────────────────────────────────

function FieldChip({ 
  field, 
  tableColor, 
  onRemove, 
  isDragging 
}: { 
  field: FieldItem; 
  tableColor?: string; 
  onRemove?: () => void;
  isDragging?: boolean;
}) {
  const color = tableColor || TABLE_FIELDS[field.table]?.color || 'hsl(0,0%,50%)';
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      className={`
        inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium
        border cursor-grab active:cursor-grabbing select-none
        ${isDragging ? 'shadow-lg ring-2 ring-white/50' : 'hover:shadow-md'}
        transition-shadow
      `}
      style={{
        borderColor: color,
        backgroundColor: `${color}15`,
        color: color,
      }}
    >
      <GripVertical className="w-3 h-3 opacity-40" />
      <span className="opacity-50 text-[10px]">{field.table.replace('client_', '').replace(/_/g, ' ')}</span>
      <span className="font-semibold">{field.column.replace(/_/g, ' ')}</span>
      {onRemove && (
        <button 
          onClick={(e) => { e.stopPropagation(); onRemove(); }}
          className="ml-1 opacity-40 hover:opacity-100 transition-opacity"
        >
          <X className="w-3 h-3" />
        </button>
      )}
    </motion.div>
  );
}

function CategoryBucket({
  category,
  onDrop,
  onRemoveField,
  onRename,
  onDelete,
  onColorChange,
  onToggleEditable,
}: {
  category: Category;
  onDrop: (fieldId: string) => void;
  onRemoveField: (fieldId: string) => void;
  onRename: (newName: string) => void;
  onDelete: () => void;
  onColorChange: (color: string) => void;
  onToggleEditable: (fieldId: string) => void;
}) {
  const [isOver, setIsOver] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(category.name);
  const [showColors, setShowColors] = useState(false);

  return (
    <motion.div
      layout
      className={`
        rounded-xl border-2 p-3 transition-all min-h-[80px]
        ${isOver ? 'ring-2 ring-offset-2 ring-offset-background scale-[1.02]' : ''}
      `}
      style={{
        borderColor: isOver ? category.color : `${category.color}40`,
        backgroundColor: `${category.color}08`,
      }}
      onDragOver={(e) => { e.preventDefault(); setIsOver(true); }}
      onDragLeave={() => setIsOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsOver(false);
        const fieldId = e.dataTransfer.getData('fieldId');
        if (fieldId) onDrop(fieldId);
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: category.color }} />
          {isEditing ? (
            <div className="flex items-center gap-1">
              <Input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="h-6 text-sm w-32 px-1"
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === 'Enter') { onRename(editName); setIsEditing(false); }
                  if (e.key === 'Escape') setIsEditing(false);
                }}
              />
              <button onClick={() => { onRename(editName); setIsEditing(false); }}>
                <Check className="w-3.5 h-3.5 text-green-500" />
              </button>
            </div>
          ) : (
            <span className="text-sm font-bold" style={{ color: category.color }}>
              {category.name}
            </span>
          )}
          <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
            {category.fields.length}
          </Badge>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={() => setShowColors(!showColors)} className="opacity-40 hover:opacity-100 p-0.5">
            <Layers className="w-3.5 h-3.5" />
          </button>
          <button onClick={() => setIsEditing(true)} className="opacity-40 hover:opacity-100 p-0.5">
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button onClick={onDelete} className="opacity-40 hover:opacity-100 text-destructive p-0.5">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Color picker */}
      <AnimatePresence>
        {showColors && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="flex flex-wrap gap-1 mb-2"
          >
            {CATEGORY_COLORS.map((c) => (
              <button
                key={c}
                className={`w-5 h-5 rounded-full border-2 transition-transform ${c === category.color ? 'scale-125 border-white' : 'border-transparent hover:scale-110'}`}
                style={{ backgroundColor: c }}
                onClick={() => { onColorChange(c); setShowColors(false); }}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Fields */}
      <div className="flex flex-wrap gap-1.5">
        <AnimatePresence>
          {category.fields.map((f) => (
            <div
              key={f.id}
              draggable
              onDragStart={(e) => e.dataTransfer.setData('fieldId', f.id)}
              className="flex items-center gap-0.5"
            >
              <FieldChip field={f} tableColor={category.color} onRemove={() => onRemoveField(f.id)} />
              <button
                onClick={() => onToggleEditable(f.id)}
                title={f.editable ? 'User can edit (click to make read-only)' : 'Read-only (click to make editable)'}
                className={`w-4 h-4 rounded flex items-center justify-center transition-all ${f.editable ? 'opacity-100' : 'opacity-30 hover:opacity-60'}`}
                style={f.editable ? { backgroundColor: `${category.color}30`, color: category.color } : undefined}
              >
                <Edit2 className="w-2.5 h-2.5" />
              </button>
            </div>
          ))}
        </AnimatePresence>
        {category.fields.length === 0 && (
          <p className="text-xs text-muted-foreground/50 italic py-2 w-full text-center">
            Drop fields here
          </p>
        )}
      </div>
    </motion.div>
  );
}

// ─── Main Page ───────────────────────────────────────────────────
export default function FieldMapper() {
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [unassigned, setUnassigned] = useState<FieldItem[]>(buildAllFields());
  const [savedVersions, setSavedVersions] = useState<SavedVersion[]>([]);
  const [versionName, setVersionName] = useState('');
  const [newCatName, setNewCatName] = useState('');
  const [collapsedTables, setCollapsedTables] = useState<Set<string>>(new Set());
  const [searchFilter, setSearchFilter] = useState('');

  // Load saved state
  useEffect(() => {
    try {
      const saved = localStorage.getItem(CURRENT_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        setCategories(parsed.categories);
        setUnassigned(parsed.unassigned);
      }
      const versions = localStorage.getItem(STORAGE_KEY);
      if (versions) setSavedVersions(JSON.parse(versions));
    } catch {}
  }, []);

  // Auto-save current state
  useEffect(() => {
    localStorage.setItem(CURRENT_KEY, JSON.stringify({ categories, unassigned }));
  }, [categories, unassigned]);

  // Find a field anywhere
  const findField = useCallback((fieldId: string): FieldItem | undefined => {
    const inUnassigned = unassigned.find(f => f.id === fieldId);
    if (inUnassigned) return inUnassigned;
    for (const cat of categories) {
      const found = cat.fields.find(f => f.id === fieldId);
      if (found) return found;
    }
    return undefined;
  }, [unassigned, categories]);

  // Remove field from wherever it is
  const removeFieldFromAll = useCallback((fieldId: string) => {
    setUnassigned(prev => prev.filter(f => f.id !== fieldId));
    setCategories(prev => prev.map(cat => ({
      ...cat,
      fields: cat.fields.filter(f => f.id !== fieldId),
    })));
  }, []);

  // Drop field into a category
  const handleDrop = useCallback((categoryId: string, fieldId: string) => {
    const field = findField(fieldId);
    if (!field) return;
    removeFieldFromAll(fieldId);
    setCategories(prev => prev.map(cat =>
      cat.id === categoryId
        ? { ...cat, fields: [...cat.fields, field] }
        : cat
    ));
  }, [findField, removeFieldFromAll]);

  // Send field back to unassigned
  const handleRemoveFromCategory = useCallback((fieldId: string) => {
    const field = findField(fieldId);
    if (!field) return;
    removeFieldFromAll(fieldId);
    setUnassigned(prev => [...prev, field]);
  }, [findField, removeFieldFromAll]);

  // Add new category
  const addCategory = useCallback(() => {
    if (!newCatName.trim()) return;
    const colorIdx = categories.length % CATEGORY_COLORS.length;
    setCategories(prev => [...prev, {
      id: `cat-${Date.now()}`,
      name: newCatName.trim(),
      color: CATEGORY_COLORS[colorIdx],
      fields: [],
    }]);
    setNewCatName('');
  }, [newCatName, categories.length]);

  // Delete category (fields go back to unassigned)
  const deleteCategory = useCallback((catId: string) => {
    setCategories(prev => {
      const cat = prev.find(c => c.id === catId);
      if (cat) setUnassigned(u => [...u, ...cat.fields]);
      return prev.filter(c => c.id !== catId);
    });
  }, []);

  // Rename category
  const renameCategory = useCallback((catId: string, newName: string) => {
    setCategories(prev => prev.map(c => c.id === catId ? { ...c, name: newName } : c));
  }, []);

  // Change color
  const changeCategoryColor = useCallback((catId: string, color: string) => {
    setCategories(prev => prev.map(c => c.id === catId ? { ...c, color } : c));
  }, []);

  // Save version
  const saveVersion = useCallback(() => {
    const name = versionName.trim() || `Version ${savedVersions.length + 1}`;
    const version: SavedVersion = {
      name,
      timestamp: Date.now(),
      categories,
      unassigned,
    };
    const updated = [...savedVersions, version];
    setSavedVersions(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    setVersionName('');
    toast.success(`Saved "${name}"`);
  }, [versionName, savedVersions, categories, unassigned]);

  // Load version
  const loadVersion = useCallback((version: SavedVersion) => {
    setCategories(version.categories);
    setUnassigned(version.unassigned);
    toast.success(`Loaded "${version.name}"`);
  }, []);

  // Delete version
  const deleteVersion = useCallback((idx: number) => {
    setSavedVersions(prev => {
      const updated = prev.filter((_, i) => i !== idx);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  }, []);

  // Reset all
  const resetAll = useCallback(() => {
    setCategories(DEFAULT_CATEGORIES);
    setUnassigned(buildAllFields());
    toast.info('Reset to defaults');
  }, []);

  // Export as JSON file
  const exportJSON = useCallback(() => {
    const data = JSON.stringify({ categories, unassigned }, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `field-mapping-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Exported mapping file!');
  }, [categories, unassigned]);

  // Import from JSON file
  const importJSON = useCallback(() => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const parsed = JSON.parse(ev.target?.result as string);
          if (parsed.categories && parsed.unassigned) {
            setCategories(parsed.categories);
            setUnassigned(parsed.unassigned);
            toast.success(`Imported mapping from "${file.name}"`);
          } else {
            toast.error('Invalid mapping file format');
          }
        } catch {
          toast.error('Failed to parse file');
        }
      };
      reader.readAsText(file);
    };
    input.click();
  }, []);

  // Copy shareable link
  const copyLink = useCallback(() => {
    const url = `${window.location.origin}/field-mapper`;
    navigator.clipboard.writeText(url).then(() => {
      toast.success('Link copied to clipboard!');
    }).catch(() => {
      // Fallback
      const textarea = document.createElement('textarea');
      textarea.value = url;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      toast.success('Link copied!');
    });
  }, []);

  // Copy as Claude-ready prompt
  const copyAsPrompt = useCallback(() => {
    const lines: string[] = [];
    lines.push('# SUPABASE FIELD MAPPING — MyAgent.ai Platform');
    lines.push(`Generated: ${new Date().toISOString().slice(0, 10)}`);
    const allFields = buildAllFields();
    const totalF = allFields.length;
    const assignedC = categories.reduce((sum, c) => sum + c.fields.length, 0);
    lines.push(`Total fields: ${totalF} | Assigned: ${assignedC}`);
    lines.push('');
    lines.push('## IMPORTANT CONTEXT');
    lines.push('- All tables below ALREADY EXIST in Supabase (project: mpbiwfisywymkdjlwivg)');
    lines.push('- RLS policies are enabled on all tables');
    lines.push('- No new migrations are needed for these tables');
    lines.push('- The "editable" flag indicates whether the end-user can modify that field in the UI');
    lines.push('');
    
    // Source tables with descriptions
    lines.push('## SOURCE TABLES (Supabase Schema)');
    lines.push('');
    for (const [table, info] of Object.entries(TABLE_FIELDS)) {
      lines.push(`### \`${table}\``);
      if (info.description) lines.push(info.description);
      lines.push(`Columns: ${info.columns.join(', ')}`);
      lines.push('');
    }
    
    // Category mappings
    lines.push('## UI CATEGORY MAPPINGS');
    lines.push('These define how fields are organized in the client-facing dashboard.');
    lines.push('');
    for (const cat of categories) {
      lines.push(`### ${cat.name} (${cat.fields.length} fields)`);
      if (cat.fields.length === 0) {
        lines.push('_No fields assigned yet_');
      } else {
        for (const f of cat.fields) {
          const editFlag = f.editable ? ' ✏️ [user-editable]' : ' 🔒 [read-only]';
          lines.push(`- \`${f.table}.${f.column}\`${editFlag}`);
        }
      }
      lines.push('');
    }
    
    // Unassigned
    if (unassigned.length > 0) {
      lines.push('## UNASSIGNED FIELDS');
      lines.push('These fields exist in Supabase but are not yet mapped to a UI category.');
      lines.push('');
      const grouped = unassigned.reduce<Record<string, string[]>>((acc, f) => {
        if (!acc[f.table]) acc[f.table] = [];
        acc[f.table].push(f.column);
        return acc;
      }, {});
      for (const [table, cols] of Object.entries(grouped)) {
        lines.push(`- \`${table}\`: ${cols.join(', ')}`);
      }
      lines.push('');
    }
    
    // Instructions for the receiving AI
    lines.push('## INSTRUCTIONS FOR IMPLEMENTATION');
    lines.push('1. Use these category mappings to organize the admin/client dashboard UI');
    lines.push('2. Fields marked ✏️ [user-editable] should have input controls in the UI');
    lines.push('3. Fields marked 🔒 [read-only] should be display-only');
    lines.push('4. All data is accessed via the Supabase JS client: `import { supabase } from "@/integrations/supabase/client"`');
    lines.push('5. RLS ensures users only see their own data — no additional filtering needed in queries');
    lines.push('6. The `client_identity_entries` table is a flexible KV store — use `section` to group entries');
    lines.push('7. The `client_engagement_dna` table is 1:1 with `client_profiles` — upsert on save');
    
    const text = lines.join('\n');
    navigator.clipboard.writeText(text).then(() => {
      toast.success('Copied full prompt to clipboard! Paste it into Claude or your bot.');
    }).catch(() => {
      // Fallback
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      toast.success('Copied prompt to clipboard!');
    });
  }, [categories, unassigned]);

  const groupedUnassigned = unassigned.reduce<Record<string, FieldItem[]>>((acc, f) => {
    if (!acc[f.table]) acc[f.table] = [];
    acc[f.table].push(f);
    return acc;
  }, {});

  // Filter
  const filteredTables = Object.entries(groupedUnassigned).filter(([table, fields]) => {
    if (!searchFilter) return true;
    const q = searchFilter.toLowerCase();
    return table.includes(q) || fields.some(f => f.column.includes(q));
  });

  // Stats
  const totalFields = buildAllFields().length;
  const assignedCount = categories.reduce((sum, c) => sum + c.fields.length, 0);

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <div className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-[1800px] mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Database className="w-5 h-5 text-primary" />
            <h1 className="text-lg font-bold">Field → Category Mapper</h1>
            <Badge variant="outline" className="text-xs">
              {assignedCount}/{totalFields} assigned
            </Badge>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Button variant="default" size="sm" onClick={copyAsPrompt} className="bg-primary text-primary-foreground">
              <ClipboardCopy className="w-4 h-4 mr-1" /> Copy as Prompt
            </Button>
            <Button variant="ghost" size="sm" onClick={copyLink}>
              <Copy className="w-4 h-4 mr-1" /> Share Link
            </Button>
            <Button variant="ghost" size="sm" onClick={importJSON}>
              <Upload className="w-4 h-4 mr-1" /> Import
            </Button>
            <Button variant="ghost" size="sm" onClick={exportJSON}>
              <Download className="w-4 h-4 mr-1" /> Export
            </Button>
            <Button variant="ghost" size="sm" onClick={resetAll}>
              <RotateCcw className="w-4 h-4 mr-1" /> Reset
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-[1800px] mx-auto p-4 flex gap-4" style={{ minHeight: 'calc(100vh - 57px)' }}>
        {/* LEFT: Source tables */}
        <div className="w-[340px] shrink-0 space-y-3">
          <div className="sticky top-[70px]">
            <h2 className="text-sm font-bold text-muted-foreground mb-2 flex items-center gap-2">
              <Database className="w-4 h-4" /> SOURCE TABLES
              <Badge variant="secondary" className="text-[10px]">{unassigned.length} remaining</Badge>
            </h2>
            <Input
              placeholder="Search fields..."
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              className="mb-3 h-8 text-sm"
            />
            <div className="space-y-2 max-h-[calc(100vh-180px)] overflow-y-auto pr-1">
              {filteredTables.map(([table, fields]) => {
                const collapsed = collapsedTables.has(table);
                const tColor = TABLE_FIELDS[table]?.color || 'hsl(0,0%,50%)';
                return (
                  <div key={table} className="rounded-lg border" style={{ borderColor: `${tColor}30` }}>
                    <button
                      className="w-full flex items-center gap-2 p-2 text-left text-sm font-medium hover:bg-muted/30 rounded-t-lg transition-colors"
                      onClick={() => setCollapsedTables(prev => {
                        const next = new Set(prev);
                        collapsed ? next.delete(table) : next.add(table);
                        return next;
                      })}
                    >
                      {collapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: tColor }} />
                      <span style={{ color: tColor }}>{table.replace(/_/g, ' ')}</span>
                      <Badge variant="secondary" className="text-[10px] ml-auto">{fields.length}</Badge>
                    </button>
                    {!collapsed && (
                      <div className="p-2 pt-0 flex flex-wrap gap-1.5">
                        {fields.map(f => (
                          <div
                            key={f.id}
                            draggable
                            onDragStart={(e) => e.dataTransfer.setData('fieldId', f.id)}
                          >
                            <FieldChip field={f} />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
              {filteredTables.length === 0 && (
                <p className="text-sm text-muted-foreground/50 text-center py-8">
                  {searchFilter ? 'No matching fields' : 'All fields assigned! 🎉'}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT: Categories */}
        <div className="flex-1 space-y-3">
          {/* ── Live Agent Panel Preview ── */}
          <UnifiedCard animated hoverable={false} topBorderColor="#2563EB" className="overflow-hidden p-0">
            <div className={`px-4 py-3 ${CARDS_UNIFIED_BACKGROUNDS.headerFooter} ${CARDS_UNIFIED_SHADOWS.header}`}>
              <div className="flex items-center gap-3">
                <Avatar className={CARDS_UNIFIED_LAYOUT.avatarSize} style={getAvatarBorderStyle('#2563EB')}>
                  <AvatarImage src="https://mpbiwfisywymkdjlwivg.supabase.co/storage/v1/object/public/agent-avatars/74c3e155-e8c1-41c3-a24c-510eef441199-1764686044177.png" alt="Sophia" />
                  <AvatarFallback className="text-xl">S</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <h2 className="text-lg font-bold text-foreground leading-tight">Sophia</h2>
                  <p className={`${CARDS_UNIFIED_TYPOGRAPHY.subtitle} text-muted-foreground`}>AI Business Assistant</p>
                </div>
                <Badge variant="outline" className="text-[10px] text-muted-foreground border-border/60">
                  Live Preview
                </Badge>
              </div>
            </div>
            {/* Action row */}
            <div className="px-3 py-2.5 flex items-center gap-2 flex-wrap">
              <SmartCallButton size="md" agentColor="#2563EB" showCallToAction={false} />
              <button className="h-10 w-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: 'hsl(var(--foreground) / 0.75)' }}>
                <Settings className="w-5 h-5 text-white" strokeWidth={2} />
              </button>
              <button className="h-10 w-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: 'hsl(var(--foreground) / 0.75)' }}>
                <Phone className="w-5 h-5 text-white" strokeWidth={2} />
              </button>
              <button className="h-10 w-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: 'hsl(var(--foreground) / 0.75)' }}>
                <LayoutDashboard className="w-5 h-5 text-white" strokeWidth={2} />
              </button>
              <Badge variant="outline" className="ml-auto flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-muted-foreground border-border/60 bg-muted/20">
                <Clock className="w-3 h-3" strokeWidth={1.5} />
                <span className={CARDS_UNIFIED_TYPOGRAPHY.label}>Together 14d · Active just now</span>
              </Badge>
            </div>
            {/* Category buttons row - synced with mapper categories */}
            <div className="px-3 py-3 flex flex-wrap gap-2 border-t border-border/30">
              {categories.map(cat => {
                const ICON_MAP: Record<string, typeof Target> = {
                  tasks: Target, memories: Brain, goals: Target, preferences: Heart,
                  conversations: MessageSquare, 'trust items': Shield, trust: Shield,
                  soul: Brain, heartbeat: Heart, identity: Shield,
                };
                const Icon = ICON_MAP[cat.name.toLowerCase()] || Target;
                return (
                  <button
                    key={cat.id}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg border border-border/50 bg-muted/30 hover:bg-muted/60 transition-all text-left"
                  >
                    <div
                      className="w-7 h-7 rounded-md flex items-center justify-center flex-shrink-0"
                      style={{ backgroundColor: `${cat.color}26` }}
                    >
                      <Icon className="w-3.5 h-3.5" strokeWidth={1.5} style={{ color: cat.color }} />
                    </div>
                    <div className="min-w-0">
                      <span className={`${CARDS_UNIFIED_TYPOGRAPHY.value} text-foreground block leading-tight`}>{cat.name}</span>
                      <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground block leading-tight`}>{cat.fields.length} fields</span>
                    </div>
                    <ChevronRight className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                  </button>
                );
              })}
            </div>
          </UnifiedCard>

          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-muted-foreground flex items-center gap-2">
              <Layers className="w-4 h-4" /> UI CATEGORIES
              <Badge variant="secondary" className="text-[10px]">{categories.length}</Badge>
            </h2>
            <div className="flex items-center gap-2">
              <Input
                placeholder="New category name..."
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                className="h-8 text-sm w-48"
                onKeyDown={(e) => e.key === 'Enter' && addCategory()}
              />
              <Button size="sm" variant="outline" onClick={addCategory} disabled={!newCatName.trim()}>
                <Plus className="w-4 h-4 mr-1" /> Add
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-3">
            {categories.map(cat => (
              <CategoryBucket
                key={cat.id}
                category={cat}
                onDrop={(fieldId) => handleDrop(cat.id, fieldId)}
                onRemoveField={handleRemoveFromCategory}
                onRename={(name) => renameCategory(cat.id, name)}
                onDelete={() => deleteCategory(cat.id)}
                onColorChange={(color) => changeCategoryColor(cat.id, color)}
                onToggleEditable={(fieldId) => {
                  setCategories(prev => prev.map(c => ({
                    ...c,
                    fields: c.fields.map(f => f.id === fieldId ? { ...f, editable: !f.editable } : f),
                  })));
                }}
              />
            ))}
          </div>

          {/* Save / Load */}
          <div className="border-t pt-4 mt-6">
            <h3 className="text-sm font-bold text-muted-foreground mb-3 flex items-center gap-2">
              <Save className="w-4 h-4" /> SAVED VERSIONS
            </h3>
            <div className="flex items-center gap-2 mb-3">
              <Input
                placeholder="Version name (optional)"
                value={versionName}
                onChange={(e) => setVersionName(e.target.value)}
                className="h-8 text-sm w-64"
                onKeyDown={(e) => e.key === 'Enter' && saveVersion()}
              />
              <Button size="sm" onClick={saveVersion}>
                <Save className="w-4 h-4 mr-1" /> Save Current
              </Button>
            </div>
            {savedVersions.length > 0 ? (
              <div className="space-y-2">
                {savedVersions.map((v, i) => (
                  <div key={i} className="flex items-center gap-3 p-2 rounded-lg border bg-card/50 text-sm">
                    <span className="font-medium">{v.name}</span>
                    <span className="text-muted-foreground text-xs">
                      {new Date(v.timestamp).toLocaleString()} · {v.categories.reduce((s, c) => s + c.fields.length, 0)} assigned
                    </span>
                    <div className="ml-auto flex gap-1">
                      <Button size="sm" variant="ghost" onClick={() => loadVersion(v)}>
                        <Upload className="w-3.5 h-3.5 mr-1" /> Load
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => deleteVersion(i)}>
                        <Trash2 className="w-3.5 h-3.5 text-destructive" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground/50">No saved versions yet</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
