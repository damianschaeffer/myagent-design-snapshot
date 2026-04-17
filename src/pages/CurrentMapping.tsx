import { useState, useCallback } from 'react';
import { Database, ChevronDown, ChevronRight, ClipboardCopy, Download, ArrowLeft, Check, Pencil, Lock, CircleCheck, Clock, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import { DemoActiveDashboard } from '@/components/client-panel/DemoActiveDashboard';
import { HeaderUserProfile } from '@/components/client-panel/HeaderUserProfile';

// ─── The authoritative mapping of how fields appear in the client panel ───────
interface MappedField {
  table: string;
  column: string;
  editable: boolean;
  active: boolean; // true = component currently renders this field; false = planned/not yet wired
  notes?: string;
}

interface UISection {
  id: string;
  name: string;
  component: string;
  description: string;
  color: string;
  sectionActive: boolean; // true = component exists and renders
  fields: MappedField[];
}

const CURRENT_MAPPING: UISection[] = [
  {
    id: 'header-identity',
    name: 'Header — Agent Identity',
    component: 'AgentIdentityCard.tsx',
    description: 'The main agent header with living Intelligence/Soul cards, avatar, name, and action buttons.',
    color: '#2563EB',
    sectionActive: true,
    fields: [
      { table: 'client_agents', column: 'agent_name', editable: true, active: true, notes: 'Displayed as header title + center column' },
      { table: 'client_agents', column: 'agent_role', editable: true, active: true, notes: 'Subtitle under agent name' },
      { table: 'client_agents', column: 'agent_emoji', editable: false, active: true, notes: 'Avatar fallback character' },
      { table: 'client_agents', column: 'agent_personality', editable: true, active: true, notes: 'Soul tab personality traits' },
      { table: 'client_agents', column: 'last_interaction', editable: false, active: true, notes: 'Footer "Active X ago" timestamp' },
      { table: 'client_agents', column: 'relationship_started', editable: false, active: true, notes: 'Footer "Together Xd"' },
      { table: 'client_agents', column: 'total_conversations', editable: false, active: true, notes: 'Conversations metric button' },
      { table: 'client_agents', column: 'total_tasks_completed', editable: false, active: true, notes: 'Tasks metric in section buttons' },
      { table: 'client_agents', column: 'promises_made', editable: false, active: true, notes: 'Trust score calculation' },
      { table: 'client_agents', column: 'promises_kept', editable: false, active: true, notes: 'Trust score calculation' },
      { table: 'client_agents', column: 'client_goals', editable: true, active: false, notes: 'JSON goals object for agent context' },
      { table: 'client_agents', column: 'client_preferences', editable: true, active: false, notes: 'JSON preferences object for agent context' },
    ],
  },
  {
    id: 'header-soul',
    name: 'Agent Hub — Soul Tab',
    component: 'AgentIdentityCard.tsx (Soul section)',
    description: 'The living soul data: personality traits, tone, essence, promises, style, voice, and heartbeat.',
    color: '#DC2626',
    sectionActive: true,
    fields: [
      { table: 'client_soul_documents', column: 'soul_essence', editable: false, active: true, notes: 'Soul essence display text' },
      { table: 'client_soul_documents', column: 'core_promises', editable: false, active: true, notes: 'Core promises JSON array' },
      { table: 'client_soul_documents', column: 'personality_snapshot', editable: false, active: true, notes: 'Personality snapshot JSON' },
      { table: 'client_soul_documents', column: 'communication_style', editable: false, active: true, notes: 'Communication style JSON' },
      { table: 'client_soul_documents', column: 'learning_patterns', editable: false, active: false, notes: 'Learning patterns JSON' },
      { table: 'client_soul_documents', column: 'relationship_phase', editable: false, active: true, notes: 'Relationship phase label' },
      { table: 'client_soul_documents', column: 'completion_score', editable: false, active: true, notes: 'Soul completion score ring' },
      { table: 'client_soul_documents', column: 'version', editable: false, active: true, notes: 'Version tracking for evolution' },
      { table: 'client_soul_documents', column: 'next_best_action', editable: false, active: false, notes: 'Proactive suggestion text' },
      { table: 'client_soul_documents', column: 'interaction_count', editable: false, active: false, notes: 'Total interactions count' },
      { table: 'client_soul_documents', column: 'proactive_actions_completed', editable: false, active: false, notes: 'Proactive actions counter' },
      { table: 'client_soul_documents', column: 'relationship_stage', editable: false, active: false, notes: 'Stage label (emerging → established)' },
      { table: 'client_soul_documents', column: 'created_at', editable: false, active: true, notes: 'Document creation timestamp' },
      { table: 'client_soul_documents', column: 'updated_at', editable: false, active: true, notes: 'Last modification timestamp' },
    ],
  },
  {
    id: 'header-intelligence',
    name: 'Intelligence Card',
    component: 'IntelligenceCard.tsx',
    description: 'Knowledge score, topics word cloud, recent learnings, and call analysis stats.',
    color: '#F59E0B',
    sectionActive: true,
    fields: [
      { table: 'knowledge_docs', column: 'title', editable: false, active: true, notes: 'Learning item titles' },
      { table: 'knowledge_docs', column: 'content', editable: false, active: true, notes: 'Knowledge content' },
      { table: 'knowledge_docs', column: 'category', editable: false, active: true, notes: 'Category badges (Product, Policy, etc.)' },
      { table: 'knowledge_docs', column: 'source_type', editable: false, active: true, notes: 'Source type (document, url, conversation)' },
      { table: 'knowledge_docs', column: 'source_url', editable: false, active: false, notes: 'Original source URL' },
      { table: 'knowledge_docs', column: 'status', editable: false, active: true, notes: 'Document status (approved, pending)' },
      { table: 'knowledge_docs', column: 'confidence_score', editable: false, active: true, notes: 'AI confidence in the knowledge' },
      { table: 'knowledge_scores', column: 'total_score', editable: false, active: true, notes: 'Knowledge score gauge' },
      { table: 'knowledge_scores', column: 'current_level', editable: false, active: true, notes: 'Level indicator (1-5)' },
      { table: 'knowledge_scores', column: 'level_name', editable: false, active: true, notes: 'Level name (Getting Started → AI Genius)' },
      { table: 'knowledge_scores', column: 'documents_count', editable: false, active: true, notes: 'Count of learned documents' },
      { table: 'knowledge_scores', column: 'urls_count', editable: false, active: true, notes: 'Count of scraped URLs' },
      { table: 'knowledge_scores', column: 'conversations_count', editable: false, active: true, notes: 'Count of learned conversations' },
      { table: 'knowledge_scores', column: 'manual_entries_count', editable: false, active: true, notes: 'Count of manual entries' },
      { table: 'knowledge_scores', column: 'voice_notes_count', editable: false, active: true, notes: 'Count of voice notes' },
      { table: 'knowledge_suggestions', column: 'suggested_text', editable: false, active: true, notes: 'Suggested knowledge text' },
      { table: 'knowledge_suggestions', column: 'category', editable: false, active: true, notes: 'Suggestion category' },
      { table: 'knowledge_suggestions', column: 'confidence', editable: false, active: true, notes: 'Suggestion confidence' },
      { table: 'knowledge_suggestions', column: 'status', editable: false, active: true, notes: 'Pending approval count' },
      { table: 'knowledge_suggestions', column: 'source_conversation_id', editable: false, active: false, notes: 'Conversation that triggered suggestion' },
      { table: 'knowledge_suggestions', column: 'reviewed_at', editable: false, active: false, notes: 'When suggestion was reviewed' },
      { table: 'call_analysis', column: 'topics_discussed', editable: false, active: true, notes: 'Topics word cloud data' },
      { table: 'call_analysis', column: 'sentiment', editable: false, active: true, notes: 'Sentiment gauge' },
      { table: 'call_analysis', column: 'outcome', editable: false, active: true, notes: 'Call outcomes chart' },
      { table: 'call_analysis', column: 'key_questions', editable: false, active: true, notes: 'Questions raised by callers (Call Insights tab)' },
      { table: 'call_analysis', column: 'objections', editable: false, active: true, notes: 'Objections encountered (Call Insights tab)' },
      { table: 'call_analysis', column: 'successful_patterns', editable: false, active: true, notes: 'Patterns that led to success (Call Insights tab)' },
      { table: 'call_analysis', column: 'customer_type', editable: false, active: true, notes: 'Customer classification (Call Insights tab)' },
      { table: 'call_analysis', column: 'pain_points', editable: false, active: true, notes: 'Pain points with progress bars (Call Insights tab)' },
      { table: 'call_analysis', column: 'buying_signals', editable: false, active: true, notes: 'Buying signals with progress bars (Call Insights tab)' },
    ],
  },
  {
    id: 'header-profile',
    name: 'Agent Hub — Profile Tab',
    component: 'AgentIdentityCard.tsx (Profile configurator)',
    description: 'Structural agent settings: name, role, avatar, voice selection, color theme, and system prompt.',
    color: '#9333EA',
    sectionActive: true,
    fields: [
      { table: 'agents', column: 'name', editable: true, active: true, notes: 'Basics step — agent name input' },
      { table: 'agents', column: 'role', editable: true, active: true, notes: 'Basics step — role input' },
      { table: 'agents', column: 'avatar_url', editable: true, active: true, notes: 'Avatar step — library + generator' },
      { table: 'agents', column: 'voice_name', editable: true, active: true, notes: 'Voice step — voice library selector' },
      { table: 'agents', column: 'primary_color', editable: true, active: true, notes: 'Colors step — spectrum slider' },
      { table: 'agents', column: 'secondary_color', editable: true, active: false, notes: 'Colors step — derived' },
      { table: 'agents', column: 'glow_color', editable: true, active: false, notes: 'Colors step — derived' },
      { table: 'agents', column: 'personality_traits', editable: true, active: true, notes: 'Personality traits selector' },
      { table: 'agents', column: 'personality_description', editable: true, active: false, notes: 'Personality description text' },
      { table: 'agents', column: 'phone_routing_config', editable: true, active: true, notes: 'Phone settings — routing rules JSON' },
      { table: 'agents', column: 'system_prompt', editable: true, active: false, notes: 'Core AI system prompt' },
      { table: 'agents', column: 'description', editable: true, active: false, notes: 'Agent description for listings' },
    ],
  },
  {
    id: 'conversations',
    name: 'Conversations Card',
    component: 'MemoryCard.tsx (V6)',
    description: 'Chronological conversation history with extracted memories, tasks, decisions, and insights.',
    color: '#0891B2',
    sectionActive: true,
    fields: [
      { table: 'client_conversations', column: 'conversation_date', editable: false, active: true, notes: 'Date label (Today, Yesterday, etc.)' },
      { table: 'client_conversations', column: 'summary', editable: false, active: true, notes: 'Conversation summary text' },
      { table: 'client_conversations', column: 'topics_discussed', editable: false, active: true, notes: 'Topic pills on each row' },
      { table: 'client_conversations', column: 'key_decisions', editable: false, active: false, notes: 'Expanded detail — decisions list' },
      { table: 'client_conversations', column: 'action_items', editable: false, active: false, notes: 'Expanded detail — action items' },
      { table: 'client_conversations', column: 'message_count', editable: false, active: true, notes: 'Message count indicator' },
      { table: 'client_conversations', column: 'channel', editable: false, active: true, notes: 'Channel badge (Chat, Phone, Email)' },
      { table: 'client_conversations', column: 'messages', editable: false, active: false, notes: 'Full message JSON for detail view' },
      { table: 'client_conversations', column: 'started_at', editable: false, active: true, notes: 'Conversation start timestamp' },
      { table: 'client_conversations', column: 'ended_at', editable: false, active: false, notes: 'Conversation end timestamp' },
      { table: 'client_memory', column: 'title', editable: false, active: true, notes: '"Learned About You" section in expanded view' },
      { table: 'client_memory', column: 'memory_type', editable: false, active: true, notes: 'Memory type badge (preference, identity, etc.)' },
      { table: 'client_memory', column: 'content', editable: false, active: true, notes: 'Full memory content' },
      { table: 'client_memory', column: 'importance', editable: false, active: true, notes: 'Memory importance score (1-10)' },
      { table: 'client_memory', column: 'tags', editable: false, active: true, notes: 'Memory tags array' },
      { table: 'client_memory', column: 'last_referenced', editable: false, active: false, notes: 'When memory was last used' },
      { table: 'client_memory', column: 'learned_from_conversation_id', editable: false, active: false, notes: 'Links memory to source conversation' },
      { table: 'client_memory', column: 'created_at', editable: false, active: true, notes: 'When memory was created' },
    ],
  },
  {
    id: 'tasks',
    name: 'Tasks Card',
    component: 'TasksCard.tsx',
    description: 'Kanban board with queue, in-progress, waiting-on, and done columns. Supports task types and ownership.',
    color: '#EA580C',
    sectionActive: true,
    fields: [
      { table: 'client_tasks', column: 'title', editable: true, active: true, notes: 'Task title in kanban card' },
      { table: 'client_tasks', column: 'description', editable: true, active: true, notes: 'Task description' },
      { table: 'client_tasks', column: 'status', editable: true, active: true, notes: 'Kanban column placement (queue/in_progress/waiting_on/done)' },
      { table: 'client_tasks', column: 'priority', editable: true, active: true, notes: 'Sort order within column' },
      { table: 'client_tasks', column: 'completed_at', editable: false, active: true, notes: 'Completion timestamp' },
      { table: 'client_tasks', column: 'created_at', editable: false, active: true, notes: 'Task creation timestamp' },
      { table: 'client_tasks', column: 'task_type', editable: false, active: true, notes: 'Type badge (standard/goal/commitment/calendar/follow_up)' },
      { table: 'client_tasks', column: 'owner', editable: false, active: true, notes: 'Owner badge with icon (agent/user/external)' },
      { table: 'client_tasks', column: 'source', editable: false, active: true, notes: 'How task was created (conversation/email/voice_memo/manual/calendar/agent_proactive)' },
      { table: 'client_tasks', column: 'category', editable: true, active: true, notes: 'Task category badge + dropdown in add form' },
      { table: 'client_tasks', column: 'waiting_on', editable: true, active: true, notes: 'Waiting-on label in expanded task detail' },
      { table: 'client_tasks', column: 'outcome', editable: false, active: true, notes: 'Outcome text in expanded task detail' },
      { table: 'client_tasks', column: 'deliverables', editable: false, active: false, notes: 'Deliverables array' },
      { table: 'client_tasks', column: 'source_reference', editable: false, active: false, notes: 'Reference ID from source' },
      { table: 'client_tasks', column: 'goal_id', editable: false, active: false, notes: 'Link to parent goal' },
      { table: 'client_tasks', column: 'sort_order', editable: true, active: true, notes: 'Display order within column' },
      { table: 'client_tasks', column: 'started_at', editable: false, active: false, notes: 'When task was started' },
      { table: 'client_tasks', column: 'conversation_id', editable: false, active: false, notes: 'Source conversation reference' },
    ],
  },
  {
    id: 'phone-hub',
    name: 'Phone Hub Card',
    component: 'PhoneHubCard.tsx',
    description: 'Call history list with detail drill-down and phone routing settings.',
    color: '#16A34A',
    sectionActive: true,
    fields: [
      { table: 'calls', column: 'caller_name', editable: false, active: true, notes: 'Caller name in list + detail header' },
      { table: 'calls', column: 'caller_phone', editable: false, active: true, notes: 'Phone number display' },
      { table: 'calls', column: 'caller_email', editable: false, active: true, notes: 'Caller email in call detail view' },
      { table: 'calls', column: 'caller_reason', editable: false, active: true, notes: 'Caller reason in call detail view' },
      { table: 'calls', column: 'status', editable: false, active: true, notes: 'Status icon (completed/no-answer/failed)' },
      { table: 'calls', column: 'direction', editable: false, active: true, notes: 'Inbound/outbound direction indicator' },
      { table: 'calls', column: 'disposition', editable: false, active: true, notes: 'Disposition label (Appointment Booked, Inquiry, etc.)' },
      { table: 'calls', column: 'duration_seconds', editable: false, active: true, notes: 'Duration display (m:ss format)' },
      { table: 'calls', column: 'ai_summary', editable: false, active: true, notes: 'AI-generated call summary in detail view' },
      { table: 'calls', column: 'captured_data', editable: false, active: true, notes: 'Structured data captured during call (detail view)' },
      { table: 'calls', column: 'transcript', editable: false, active: true, notes: 'Full call transcript with chat-bubble styling' },
      { table: 'calls', column: 'recording_url', editable: false, active: true, notes: 'Call recording audio player placeholder' },
      { table: 'calls', column: 'started_at', editable: false, active: true, notes: 'Call start time' },
      { table: 'calls', column: 'ended_at', editable: false, active: true, notes: 'Call end time in detail view' },
    ],
  },
  {
    id: 'user-profile',
    name: 'User Profile (Header Dropdown)',
    component: 'HeaderUserProfile.tsx',
    description: 'User identity dropdown with 3 tabs: Profile (contact info), Preferences (engagement DNA), Goals.',
    color: '#2563EB',
    sectionActive: true,
    fields: [
      { table: 'client_identity_profile', column: 'display_name', editable: true, active: true, notes: 'First/Last name fields' },
      { table: 'client_identity_profile', column: 'company', editable: true, active: true, notes: 'Company field' },
      { table: 'client_identity_profile', column: 'role', editable: true, active: true, notes: 'Role field' },
      { table: 'client_identity_profile', column: 'industry', editable: true, active: true, notes: 'Industry field' },
      { table: 'client_identity_profile', column: 'location', editable: true, active: true, notes: 'Location field' },
      { table: 'client_identity_profile', column: 'photo_url', editable: true, active: true, notes: 'User avatar image' },
      { table: 'client_identity_profile', column: 'photo_source', editable: false, active: false, notes: 'How photo was obtained (upload, gravatar, etc.)' },
      { table: 'client_identity_profile', column: 'favorite_color', editable: true, active: true, notes: 'User favorite color preference' },
      { table: 'client_identity_profile', column: 'biggest_pain_point', editable: true, active: true, notes: 'Pain Point field' },
      { table: 'client_identity_profile', column: 'success_definition_90d', editable: true, active: true, notes: 'Success (90d) field' },
      { table: 'client_identity_profile', column: 'personal_context', editable: true, active: true, notes: 'Personal Context field' },
      { table: 'client_identity_profile', column: 'communication_style_notes', editable: true, active: true, notes: 'Comm. Notes field' },
      { table: 'client_identity_entries', column: 'field_key', editable: true, active: true, notes: 'Goals tab — goal text entries' },
      { table: 'client_identity_entries', column: 'field_value', editable: true, active: true, notes: 'Goals tab — goal values' },
      { table: 'client_identity_entries', column: 'section', editable: false, active: true, notes: 'Groups entries by section (goals, context)' },
      { table: 'client_identity_entries', column: 'source', editable: false, active: true, notes: 'Who created the entry (research/agent/user)' },
      { table: 'client_engagement_dna', column: 'preferred_channel', editable: true, active: true, notes: 'Channel Priority preference' },
      { table: 'client_engagement_dna', column: 'channel_priority', editable: true, active: true, notes: 'Ordered channel list' },
      { table: 'client_engagement_dna', column: 'communication_tone', editable: true, active: true, notes: 'Tone / Style preference' },
      { table: 'client_engagement_dna', column: 'contact_frequency', editable: true, active: true, notes: 'Frequency preference' },
      { table: 'client_engagement_dna', column: 'contact_days', editable: true, active: true, notes: 'Contact Days preference' },
      { table: 'client_engagement_dna', column: 'contact_time_start', editable: true, active: true, notes: 'Contact window start' },
      { table: 'client_engagement_dna', column: 'contact_time_end', editable: true, active: true, notes: 'Contact window end' },
      { table: 'client_engagement_dna', column: 'timezone', editable: true, active: true, notes: 'Timezone preference' },
      { table: 'client_engagement_dna', column: 'agent_autonomy', editable: true, active: true, notes: 'Agent autonomy level' },
      { table: 'client_engagement_dna', column: 'ai_comfort_level', editable: true, active: true, notes: 'AI comfort level' },
      { table: 'client_engagement_dna', column: 'work_schedule', editable: true, active: true, notes: 'Work rhythm' },
      { table: 'client_engagement_dna', column: 'personality_type', editable: true, active: true, notes: 'MBTI / personality type dropdown' },
      { table: 'client_engagement_dna', column: 'information_style', editable: true, active: true, notes: 'Info consumption style dropdown' },
      { table: 'client_engagement_dna', column: 'decision_style', editable: true, active: true, notes: 'Decision making style dropdown' },
      { table: 'client_engagement_dna', column: 'energy_peak', editable: true, active: true, notes: 'Energy peak time dropdown' },
      { table: 'client_engagement_dna', column: 'focus_blocks', editable: true, active: true, notes: 'Focus block times dropdown' },
      { table: 'client_engagement_dna', column: 'meeting_load', editable: true, active: true, notes: 'Meeting load tolerance dropdown' },
      { table: 'client_engagement_dna', column: 'weekend_available', editable: true, active: true, notes: 'Weekend availability dropdown' },
      { table: 'client_engagement_dna', column: 'family_context', editable: true, active: true, notes: 'Family context dropdown' },
      { table: 'client_engagement_dna', column: 'rapport_hooks', editable: true, active: true, notes: 'Rapport hooks tags' },
    ],
  },
  {
    id: 'commitments',
    name: 'Commitments (Trust System)',
    component: 'AgentIdentityCard.tsx (Trust metrics)',
    description: 'Agent promises with delivery tracking. Powers trust score in header.',
    color: '#059669',
    sectionActive: true,
    fields: [
      { table: 'client_commitments', column: 'commitment_text', editable: false, active: true, notes: 'Promise description' },
      { table: 'client_commitments', column: 'status', editable: false, active: true, notes: 'Status tracking (active/completed/overdue)' },
      { table: 'client_commitments', column: 'due_by', editable: false, active: false, notes: 'Due date' },
      { table: 'client_commitments', column: 'delivered_at', editable: false, active: false, notes: 'Delivery timestamp' },
      { table: 'client_commitments', column: 'proof_text', editable: false, active: false, notes: 'Proof of delivery' },
      { table: 'client_commitments', column: 'proof_links', editable: false, active: false, notes: 'Proof links array' },
      { table: 'client_commitments', column: 'made_at', editable: false, active: false, notes: 'When commitment was made' },
      { table: 'client_commitments', column: 'made_in_conversation_id', editable: false, active: false, notes: 'Source conversation for this commitment' },
    ],
  },
  {
    id: 'history',
    name: 'Identity Change History',
    component: 'HeaderUserProfile.tsx (audit trail)',
    description: 'Tracks every change to user identity fields with source attribution.',
    color: '#6366F1',
    sectionActive: false,
    fields: [
      { table: 'client_identity_history', column: 'field_key', editable: false, active: false, notes: 'Which field changed' },
      { table: 'client_identity_history', column: 'old_value', editable: false, active: false, notes: 'Previous value' },
      { table: 'client_identity_history', column: 'new_value', editable: false, active: false, notes: 'New value' },
      { table: 'client_identity_history', column: 'source', editable: false, active: false, notes: 'Who made the change (research/agent/user)' },
    ],
  },
  {
    id: 'client-profile',
    name: 'Client Profile (Business CRM)',
    component: 'ClientProfileEditor.tsx (Admin only)',
    description: 'Business profile with contact info, trial status, onboarding state, and service preferences.',
    color: '#0D9488',
    sectionActive: false,
    fields: [
      { table: 'client_profiles', column: 'business_name', editable: true, active: false, notes: 'Business name field' },
      { table: 'client_profiles', column: 'contact_name', editable: true, active: false, notes: 'Primary contact name' },
      { table: 'client_profiles', column: 'contact_email', editable: true, active: false, notes: 'Primary contact email' },
      { table: 'client_profiles', column: 'contact_phone', editable: true, active: false, notes: 'Primary contact phone' },
      { table: 'client_profiles', column: 'industry', editable: true, active: false, notes: 'Business industry' },
      { table: 'client_profiles', column: 'website_url', editable: true, active: false, notes: 'Business website' },
      { table: 'client_profiles', column: 'primary_goal', editable: true, active: false, notes: 'Primary business goal' },
      { table: 'client_profiles', column: 'secondary_goals', editable: true, active: false, notes: 'Secondary goals JSON' },
      { table: 'client_profiles', column: 'pain_points', editable: true, active: false, notes: 'Business pain points' },
      { table: 'client_profiles', column: 'services_offered', editable: true, active: false, notes: 'Services the business offers' },
      { table: 'client_profiles', column: 'preferred_tone', editable: true, active: false, notes: 'Preferred communication tone' },
      { table: 'client_profiles', column: 'preferred_greeting', editable: true, active: false, notes: 'Preferred greeting style' },
      { table: 'client_profiles', column: 'key_facts', editable: true, active: false, notes: 'Key business facts JSON' },
      { table: 'client_profiles', column: 'preferences', editable: true, active: false, notes: 'Business preferences JSON' },
      { table: 'client_profiles', column: 'trial_status', editable: false, active: false, notes: 'Trial status (active/expired/converted)' },
      { table: 'client_profiles', column: 'current_tier', editable: false, active: false, notes: 'Current product tier' },
      { table: 'client_profiles', column: 'onboarding_phase', editable: false, active: false, notes: 'Current onboarding phase' },
      { table: 'client_profiles', column: 'completion_percentage', editable: false, active: false, notes: 'Onboarding completion %' },
      { table: 'client_profiles', column: 'package_tier', editable: false, active: false, notes: 'Package tier (starter/pro/enterprise)' },
      { table: 'client_profiles', column: 'subscription_status', editable: false, active: false, notes: 'Subscription status (trial/active/canceled)' },
    ],
  },
  {
    id: 'appointments',
    name: 'Appointments',
    component: 'PhoneHubCard.tsx (Calendar tab)',
    description: 'Scheduled meetings with type, location, status, and no-show tracking.',
    color: '#65A30D',
    sectionActive: false,
    fields: [
      { table: 'appointments', column: 'title', editable: true, active: false, notes: 'Appointment title' },
      { table: 'appointments', column: 'appointment_type', editable: true, active: false, notes: 'Type (consultation, follow-up, etc.)' },
      { table: 'appointments', column: 'start_time', editable: true, active: false, notes: 'Start time' },
      { table: 'appointments', column: 'end_time', editable: true, active: false, notes: 'End time' },
      { table: 'appointments', column: 'location', editable: true, active: false, notes: 'Physical or virtual location' },
      { table: 'appointments', column: 'meeting_url', editable: true, active: false, notes: 'Video meeting URL' },
      { table: 'appointments', column: 'status', editable: false, active: false, notes: 'Status (scheduled/confirmed/canceled)' },
      { table: 'appointments', column: 'notes', editable: true, active: false, notes: 'Appointment notes' },
      { table: 'appointments', column: 'no_show', editable: false, active: false, notes: 'No-show flag' },
    ],
  },
  {
    id: 'leads',
    name: 'Leads Pipeline',
    component: 'CRM Pipeline (planned)',
    description: 'Lead records with scoring, source attribution, and assignment.',
    color: '#7C3AED',
    sectionActive: false,
    fields: [
      { table: 'leads', column: 'name', editable: true, active: false, notes: 'Lead name' },
      { table: 'leads', column: 'email', editable: true, active: false, notes: 'Lead email' },
      { table: 'leads', column: 'phone', editable: true, active: false, notes: 'Lead phone' },
      { table: 'leads', column: 'source', editable: false, active: false, notes: 'Lead source (website, referral, etc.)' },
      { table: 'leads', column: 'status', editable: true, active: false, notes: 'Lead status (new/contacted/qualified/lost)' },
      { table: 'leads', column: 'score', editable: false, active: false, notes: 'Lead score (0-100)' },
      { table: 'leads', column: 'assigned_to', editable: true, active: false, notes: 'Assigned team member' },
      { table: 'leads', column: 'notes', editable: true, active: false, notes: 'Lead notes' },
      { table: 'leads', column: 'tags', editable: true, active: false, notes: 'Lead tags array' },
    ],
  },
  {
    id: 'deals',
    name: 'Deals Pipeline',
    component: 'CRM Pipeline (planned)',
    description: 'Sales pipeline deals with value, stage, probability, and close date.',
    color: '#DC2626',
    sectionActive: false,
    fields: [
      { table: 'deals', column: 'title', editable: true, active: false, notes: 'Deal title' },
      { table: 'deals', column: 'value', editable: true, active: false, notes: 'Deal monetary value' },
      { table: 'deals', column: 'stage', editable: true, active: false, notes: 'Pipeline stage' },
      { table: 'deals', column: 'probability', editable: true, active: false, notes: 'Close probability %' },
      { table: 'deals', column: 'expected_close', editable: true, active: false, notes: 'Expected close date' },
      { table: 'deals', column: 'notes', editable: true, active: false, notes: 'Deal notes' },
      { table: 'deals', column: 'tags', editable: true, active: false, notes: 'Deal tags array' },
    ],
  },
  {
    id: 'activities',
    name: 'Activity Log',
    component: 'CRM Activity Feed (planned)',
    description: 'Activity log for calls, emails, meetings across all channels.',
    color: '#737373',
    sectionActive: false,
    fields: [
      { table: 'activities', column: 'activity_type', editable: false, active: false, notes: 'Type (call, email, meeting, note)' },
      { table: 'activities', column: 'channel', editable: false, active: false, notes: 'Communication channel' },
      { table: 'activities', column: 'direction', editable: false, active: false, notes: 'Inbound/outbound' },
      { table: 'activities', column: 'subject', editable: false, active: false, notes: 'Activity subject line' },
      { table: 'activities', column: 'body', editable: false, active: false, notes: 'Activity body content' },
      { table: 'activities', column: 'performed_by', editable: false, active: false, notes: 'Who performed the activity' },
    ],
  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
function generatePrompt(showPlanned: boolean): string {
  const sections = showPlanned ? CURRENT_MAPPING : CURRENT_MAPPING.filter(s => s.sectionActive);
  const lines: string[] = [];
  lines.push('# CURRENT CLIENT PANEL FIELD MAPPING — MyAgent.ai');
  lines.push(`Generated: ${new Date().toISOString().slice(0, 10)}`);
  lines.push('');
  lines.push('## CONTEXT');
  lines.push('- All tables ALREADY EXIST in Supabase (project: mpbiwfisywymkdjlwivg)');
  lines.push('- RLS policies are enabled on all tables');
  lines.push('- ✏️ = user-editable in UI | 🔒 = read-only display');
  lines.push('- ✅ = actively rendered | ⏳ = planned / not yet wired');
  lines.push('');

  const allFields = sections.flatMap(s => s.fields);
  const filtered = showPlanned ? allFields : allFields.filter(f => f.active);
  const editableCount = filtered.filter(f => f.editable).length;
  const activeCount = filtered.filter(f => f.active).length;
  lines.push(`Total fields: ${filtered.length} (${activeCount} active, ${filtered.length - activeCount} planned) (${editableCount} editable, ${filtered.length - editableCount} read-only)`);
  lines.push('');

  const tableMap = new Map<string, number>();
  filtered.forEach(f => tableMap.set(f.table, (tableMap.get(f.table) || 0) + 1));
  lines.push('## SUPABASE TABLES USED');
  for (const [table, count] of Array.from(tableMap.entries()).sort()) {
    lines.push(`- \`${table}\`: ${count} fields`);
  }
  lines.push('');

  for (const section of sections) {
    const sectionFields = showPlanned ? section.fields : section.fields.filter(f => f.active);
    if (sectionFields.length === 0) continue;
    const statusLabel = section.sectionActive ? '✅ ACTIVE' : '⏳ PLANNED';
    lines.push(`## ${section.name} [${statusLabel}]`);
    lines.push(`Component: \`${section.component}\``);
    lines.push(section.description);
    lines.push('');
    for (const f of sectionFields) {
      const editFlag = f.editable ? '✏️' : '🔒';
      const activeFlag = f.active ? '✅' : '⏳';
      lines.push(`- ${activeFlag} ${editFlag} \`${f.table}.${f.column}\` — ${f.notes || ''}`);
    }
    lines.push('');
  }

  lines.push('## IMPLEMENTATION NOTES');
  lines.push('1. Access via: `import { supabase } from "@/integrations/supabase/client"`');
  lines.push('2. RLS handles user scoping — no manual filtering needed');
  lines.push('3. `client_identity_entries` is a KV store — use `section` column to group');
  lines.push('4. `client_engagement_dna` is 1:1 with `client_profiles` — upsert on save');
  lines.push('5. `client_soul_documents` supports versioning via version field');
  lines.push('6. Trust score = (promises_kept / promises_made) × 100');
  lines.push('7. Knowledge score is computed by DB function `update_knowledge_score()`');
  lines.push('8. `client_profiles` is the master business record — trial/tier/onboarding status tracked here');
  lines.push('9. `leads`, `deals`, `activities` tables power the CRM pipeline (planned UI)');
  lines.push('10. `appointments` table integrates with Google Calendar via `google_event_id`');

  return lines.join('\n');
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function CurrentMapping() {
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(CURRENT_MAPPING.map(s => s.id)));
  const [copied, setCopied] = useState(false);
  const [showPreview, setShowPreview] = useState(true);
  const [showPlanned, setShowPlanned] = useState(true);

  const toggleSection = (id: string) => {
    setExpandedSections(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const expandAll = () => setExpandedSections(new Set(CURRENT_MAPPING.map(s => s.id)));
  const collapseAll = () => setExpandedSections(new Set());

  const copyPrompt = useCallback(() => {
    const text = generatePrompt(showPlanned);
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      toast.success('Full mapping prompt copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    });
  }, [showPlanned]);

  const downloadJSON = useCallback(() => {
    const data = JSON.stringify(CURRENT_MAPPING, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `current-mapping-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('JSON mapping downloaded');
  }, []);

  const visibleSections = showPlanned ? CURRENT_MAPPING : CURRENT_MAPPING.filter(s => s.sectionActive);
  const allVisibleFields = visibleSections.flatMap(s => showPlanned ? s.fields : s.fields.filter(f => f.active));
  const totalFields = allVisibleFields.length;
  const activeCount = allVisibleFields.filter(f => f.active).length;
  const editableCount = allVisibleFields.filter(f => f.editable).length;
  const tableCount = new Set(allVisibleFields.map(f => f.table)).size;

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Live Panel Preview */}
      {showPreview && (
        <div className="border-b border-border">
          <div className="bg-muted/30">
            <HeaderUserProfile />
            <div className="px-0 py-0">
              <DemoActiveDashboard
                agentName="Sophia"
                avatarUrl="https://mpbiwfisywymkdjlwivg.supabase.co/storage/v1/object/public/agent-avatars/74c3e155-e8c1-41c3-a24c-510eef441199-1764686044177.png"
                primaryColor="#2563EB"
                onboardingPhase="dashboard"
              />
            </div>
          </div>
        </div>
      )}

      {/* Mapping Reference */}
      <div className="p-4 md:p-8 max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <Link to="/field-mapper">
            <Button variant="ghost" size="sm"><ArrowLeft className="w-4 h-4 mr-1" /> Field Mapper</Button>
          </Link>
          <div className="flex-1">
            <h1 className="text-xl font-bold flex items-center gap-2">
              <Database className="w-5 h-5" />
              Current Panel Mapping
            </h1>
            <p className="text-sm text-muted-foreground">
              {totalFields} fields across {tableCount} tables in {visibleSections.length} sections
              <span className="ml-2 text-chart-2">({activeCount} active)</span>
              <span className="ml-1 text-muted-foreground">({totalFields - activeCount} planned)</span>
              <span className="ml-2">({editableCount} editable, {totalFields - editableCount} read-only)</span>
            </p>
          </div>
        </div>

        {/* Controls row */}
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <Button
            variant={showPreview ? 'default' : 'outline'}
            size="sm"
            onClick={() => setShowPreview(v => !v)}
          >
            {showPreview ? <EyeOff className="w-4 h-4 mr-1" /> : <Eye className="w-4 h-4 mr-1" />}
            {showPreview ? 'Hide Preview' : 'Show Preview'}
          </Button>
          <Button
            variant={showPlanned ? 'default' : 'outline'}
            size="sm"
            onClick={() => setShowPlanned(v => !v)}
          >
            {showPlanned ? <><Clock className="w-4 h-4 mr-1" /> All Fields</> : <><CircleCheck className="w-4 h-4 mr-1" /> Active Only</>}
          </Button>
          <div className="flex-1" />
          <Button variant="outline" size="sm" onClick={expandAll}>Expand All</Button>
          <Button variant="outline" size="sm" onClick={collapseAll}>Collapse All</Button>
          <Button variant="outline" size="sm" onClick={downloadJSON}>
            <Download className="w-4 h-4 mr-1" /> JSON
          </Button>
          <Button size="sm" onClick={copyPrompt} className="bg-primary text-primary-foreground">
            {copied ? <><Check className="w-4 h-4 mr-1" /> Copied!</> : <><ClipboardCopy className="w-4 h-4 mr-1" /> Copy as Prompt</>}
          </Button>
        </div>

        {/* Sections */}
        <div className="space-y-3">
          {visibleSections.map(section => {
            const isOpen = expandedSections.has(section.id);
            const sectionFields = showPlanned ? section.fields : section.fields.filter(f => f.active);
            if (sectionFields.length === 0) return null;
            const sectionActiveCount = sectionFields.filter(f => f.active).length;
            const sectionEditableCount = sectionFields.filter(f => f.editable).length;
            return (
              <div key={section.id} className="rounded-lg border border-border overflow-hidden">
                <button
                  onClick={() => toggleSection(section.id)}
                  className="w-full flex items-center gap-3 p-3 hover:bg-muted/50 transition-colors text-left"
                >
                  {isOpen ? <ChevronDown className="w-4 h-4 shrink-0" /> : <ChevronRight className="w-4 h-4 shrink-0" />}
                  <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: section.color }} />
                  <span className="font-semibold text-sm flex-1">{section.name}</span>
                  {section.sectionActive ? (
                    <Badge className="text-[10px] bg-chart-2/15 text-chart-2 border-chart-2/30">Active</Badge>
                  ) : (
                    <Badge variant="outline" className="text-[10px] text-muted-foreground">Planned</Badge>
                  )}
                  <Badge variant="secondary" className="text-xs">{sectionFields.length} fields</Badge>
                  <span className="text-xs text-muted-foreground hidden sm:inline">
                    {sectionActiveCount} <CircleCheck className="w-3 h-3 inline text-chart-2" /> {sectionEditableCount} <Pencil className="w-3 h-3 inline" /> {sectionFields.length - sectionEditableCount} <Lock className="w-3 h-3 inline" />
                  </span>
                </button>

                {isOpen && (
                  <div className="border-t border-border">
                    <div className="px-4 py-2 bg-muted/30">
                      <p className="text-xs text-muted-foreground">
                        <span className="font-medium">Component:</span> {section.component}
                      </p>
                      <p className="text-xs text-muted-foreground">{section.description}</p>
                    </div>
                    <div className="divide-y divide-border">
                      {sectionFields.map((field, i) => (
                        <div key={i} className={`flex items-center gap-3 px-4 py-2 text-sm hover:bg-muted/20 ${!field.active ? 'opacity-60' : ''}`}>
                          {/* Active indicator */}
                          <span className="w-4 text-center">
                            {field.active
                              ? <CircleCheck className="w-3.5 h-3.5 text-chart-2 inline" />
                              : <Clock className="w-3.5 h-3.5 text-muted-foreground inline" />}
                          </span>
                          {/* Editable indicator */}
                          <span className="w-4 text-center">
                            {field.editable
                              ? <Pencil className="w-3.5 h-3.5 text-blue-500 inline" />
                              : <Lock className="w-3.5 h-3.5 text-muted-foreground inline" />}
                          </span>
                          <code className="text-xs bg-muted px-1.5 py-0.5 rounded font-mono min-w-[200px]">
                            {field.table}.{field.column}
                          </code>
                          <span className="text-xs text-muted-foreground flex-1">{field.notes}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
