// src/hooks/useCallTemplate.ts
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface TemplateField {
  field_key: string;
  field_label: string;
  question_prompt: string | null;
  phase: string | null;
  display_order: number;
  priority_order: number | null;
  is_required: boolean;
  is_during_call: boolean;
  weight: number;
  icon_name: string | null;
  field_type: string;
}

export interface TemplateCue {
  id: string;
  phase: string;
  position: number;
  cue_type: string;
  label: string;
  content: string;
  is_active: boolean;
}

export interface CallTemplate {
  id: string;
  name: string;
  slug: string;
  version: number;
  system_prompt: string;
  tone_cues: Record<string, any>;
  pacing: Record<string, any>;
  fields: TemplateField[];
  cues: TemplateCue[];
}

async function fetchTemplate(slug: string): Promise<CallTemplate | null> {
  const { data: tmpl, error: tmplErr } = await supabase
    .from('call_templates')
    .select('*')
    .eq('slug', slug)
    .eq('status', 'active')
    .single();

  if (tmplErr || !tmpl) return null;

  const [fieldsResult, cuesResult] = await Promise.all([
    supabase
      .from('call_template_fields')
      .select('*')
      .eq('template_id', tmpl.id)
      .order('display_order', { ascending: true }),
    supabase
      .from('call_template_cues')
      .select('*')
      .eq('template_id', tmpl.id)
      .eq('is_active', true)
      .order('phase', { ascending: true })
      .order('position', { ascending: true }),
  ]);

  return {
    id: tmpl.id,
    name: tmpl.name,
    slug: tmpl.slug,
    version: tmpl.version,
    system_prompt: tmpl.system_prompt,
    tone_cues: tmpl.tone_cues || {},
    pacing: tmpl.pacing || {},
    fields: (fieldsResult.data || []).map((f: any) => ({
      field_key: f.field_key,
      field_label: f.field_label,
      question_prompt: f.question_prompt,
      phase: f.phase,
      display_order: f.display_order,
      priority_order: f.priority_order,
      is_required: f.is_required,
      is_during_call: f.is_during_call,
      weight: f.weight,
      icon_name: f.icon_name,
      field_type: f.field_type,
    })),
    cues: (cuesResult.data || []).map((c: any) => ({
      id: c.id,
      phase: c.phase,
      position: c.position,
      cue_type: c.cue_type,
      label: c.label,
      content: c.content,
      is_active: c.is_active,
    })),
  };
}

export function useCallTemplate(templateSlug: string | null | undefined) {
  const { data: template = null, isLoading: loading } = useQuery({
    queryKey: ['call-template', templateSlug],
    queryFn: () => fetchTemplate(templateSlug!),
    enabled: !!templateSlug,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  return { template, loading };
}
