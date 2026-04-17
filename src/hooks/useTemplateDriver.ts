// src/hooks/useTemplateDriver.ts
import { useState, useCallback, useMemo } from 'react';
import { useCallTemplate, CallTemplate } from './useCallTemplate';
import {
  assembleSystemPrompt,
  buildContextToolEnum,
} from '@/lib/templateAssembler';
import { FIELD_ICON_MAP } from '@/types/productContext';
import * as LucideIcons from 'lucide-react';
import { LucideIcon } from 'lucide-react';

export interface TemplateFieldDisplay {
  key: string;
  label: string;
  value: string | null;
  icon?: LucideIcon;
  required: boolean;
}

interface UseTemplateDriverProps {
  templateSlug: string | null | undefined;
  agentName: string;
  ownerName?: string;
}

export interface TemplateDriverOutput {
  // State
  isTemplateActive: boolean;
  isLoading: boolean;

  // Panel display
  fields: TemplateFieldDisplay[];
  capturedCount: number;
  totalCount: number;
  updateField: (key: string, value: string) => void;
  getCapturedSummary: () => Record<string, string | null>;

  // Gemini connection config
  systemPrompt: string;
  contextKeys: string[];
  requiredFields: string[];

  // Completion tracking
  isComplete: boolean;
  missingFields: string[];
  completionPercentage: number;
  getMissingFieldsHint: () => string;

  // Raw data
  template: CallTemplate | null;
}

function getIconForFieldKey(fieldKey: string): LucideIcon | undefined {
  // Direct match
  const directIconName = FIELD_ICON_MAP[fieldKey.toLowerCase()];
  if (directIconName && directIconName in LucideIcons) {
    return (LucideIcons as any)[directIconName] as LucideIcon;
  }
  // Partial match
  for (const [pattern, iconName] of Object.entries(FIELD_ICON_MAP)) {
    if (fieldKey.toLowerCase().includes(pattern)) {
      if (iconName in LucideIcons) {
        return (LucideIcons as any)[iconName] as LucideIcon;
      }
    }
  }
  return undefined;
}

function formatPhoneNumber(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) {
    return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  return phone;
}

export function useTemplateDriver({
  templateSlug,
  agentName,
  ownerName,
}: UseTemplateDriverProps): TemplateDriverOutput {
  const { template, loading } = useCallTemplate(templateSlug);
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});

  // Assembled system prompt (from template + cues)
  const systemPrompt = useMemo(() => {
    if (!template) return '';
    return assembleSystemPrompt(template, agentName, ownerName);
  }, [template, agentName, ownerName]);

  // Context keys for Gemini tool enum
  const contextKeys = useMemo(() => {
    if (!template) return [];
    return buildContextToolEnum(template.fields, false);
  }, [template]);

  // Required field keys (derived from is_required flag)
  const requiredFields = useMemo(() => {
    if (!template) return [];
    return template.fields.filter(f => f.is_required).map(f => f.field_key);
  }, [template]);

  // Panel display fields with icons and values
  const fields: TemplateFieldDisplay[] = useMemo(() => {
    if (!template) return [];
    return template.fields.map(f => ({
      key: f.field_key,
      label: f.field_label,
      value: fieldValues[f.field_key] || null,
      icon: getIconForFieldKey(f.field_key),
      required: f.is_required,
    }));
  }, [template, fieldValues]);

  // Update a field value
  const updateField = useCallback((key: string, value: string) => {
    const normalizedInput = key.toLowerCase().replace(/_/g, '');

    // Find matching field (fuzzy match on normalized key)
    const matchingField = template?.fields.find(f =>
      f.field_key.toLowerCase().replace(/_/g, '') === normalizedInput
    );

    if (!matchingField) {
      console.warn('[TemplateDriver] No matching field for key:', key);
      return;
    }

    let formattedValue = value;
    if (matchingField.field_key.toLowerCase().includes('phone')) {
      formattedValue = formatPhoneNumber(value);
    }

    setFieldValues(prev => ({
      ...prev,
      [matchingField.field_key]: formattedValue,
    }));
  }, [template]);

  // Get captured summary
  const getCapturedSummary = useCallback((): Record<string, string | null> => {
    const summary: Record<string, string | null> = {};
    for (const field of fields) {
      summary[field.key] = field.value;
    }
    return summary;
  }, [fields]);

  // Completion tracking
  const capturedCount = useMemo(
    () => fields.filter(f => f.value !== null && f.value !== '').length,
    [fields],
  );

  const totalCount = fields.length;

  const missingFields = useMemo(
    () => requiredFields.filter(key => !fieldValues[key] || fieldValues[key].trim() === ''),
    [requiredFields, fieldValues],
  );

  const isComplete = missingFields.length === 0 && requiredFields.length > 0;

  const completionPercentage = useMemo(() => {
    if (requiredFields.length === 0) return 100;
    const completed = requiredFields.filter(key => fieldValues[key] && fieldValues[key].trim() !== '').length;
    return Math.round((completed / requiredFields.length) * 100);
  }, [requiredFields, fieldValues]);

  const getMissingFieldsHint = useCallback((): string => {
    if (missingFields.length === 0) {
      return '[CONTEXT STATUS: All required fields collected. Ready to complete onboarding!]';
    }
    // Map keys to labels
    const fieldLabelMap = new Map(template?.fields.map(f => [f.field_key, f.field_label]) || []);
    const missingLabels = missingFields.map(key => fieldLabelMap.get(key) || key);
    return `[CONTEXT STATUS: ${completionPercentage}% complete. Missing: ${missingLabels.join(', ')}.]`;
  }, [missingFields, completionPercentage, template]);

  return {
    isTemplateActive: !!template,
    isLoading: loading,
    fields,
    capturedCount,
    totalCount,
    updateField,
    getCapturedSummary,
    systemPrompt,
    contextKeys,
    requiredFields,
    isComplete,
    missingFields,
    completionPercentage,
    getMissingFieldsHint,
    template,
  };
}
