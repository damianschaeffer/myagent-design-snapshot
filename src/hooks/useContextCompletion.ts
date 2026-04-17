import { useMemo, useCallback } from 'react';
import { isMultiPhaseAgent, calculateROI, generateROIPitch, getCurrentPhase } from '@/types/contextPhases';

// v6.0 EXPERIENCE-FIRST: Only 5 fields, 3 required
export const REQUIRED_CONTEXT_FIELDS = [
  // Phase 1: Experience - Get name + business type, then role-play
  'full_name',
  'business_type',
  // Phase 2: Realize - One pain-point question
  'missed_calls_estimate',
  // Phase 3: Close - Trial signup
  'email',
  'phone',
] as const;

export type RequiredContextField = typeof REQUIRED_CONTEXT_FIELDS[number];

export interface ContextCompletionStatus {
  totalRequired: number;
  completedCount: number;
  completionPercentage: number;
  completedFields: RequiredContextField[];
  missingFields: RequiredContextField[];
  isComplete: boolean;
  canEndCall: boolean;
  statusText: string;
  /** Current phase in the 3-phase flow */
  currentPhase: 'intro' | 'value' | 'close';
  /** ROI calculation result */
  roiData: ReturnType<typeof calculateROI>;
  /** Ready-to-use ROI pitch script */
  roiPitch: string | null;
}

export interface UseContextCompletionProps {
  agentName?: string;
  currentContext: Record<string, string | null>;
  contextKeys?: string[];
  templateRequiredFields?: string[];
}

export const useContextCompletion = ({
  agentName = '',
  currentContext,
  contextKeys = [],
  templateRequiredFields,
}: UseContextCompletionProps) => {
  const isMultiPhase = useMemo(() => isMultiPhaseAgent(agentName), [agentName]);

  const requiredFields = useMemo((): RequiredContextField[] => {
    // Template-driven: use the fields provided by the template driver
    if (templateRequiredFields && templateRequiredFields.length > 0) {
      return templateRequiredFields as RequiredContextField[];
    }
    if (!isMultiPhase) return [];

    return REQUIRED_CONTEXT_FIELDS.filter(field => {
      const normalizedField = field.toLowerCase().replace(/_/g, '');
      return contextKeys.some(key => {
        const normalizedKey = key.toLowerCase().replace(/_/g, '');
        return normalizedKey === normalizedField ||
               normalizedKey.includes(normalizedField) ||
               normalizedField.includes(normalizedKey);
      });
    });
  }, [isMultiPhase, contextKeys]);

  const getCompletedFields = useCallback((): RequiredContextField[] => {
    return requiredFields.filter(field => {
      const value = currentContext[field];
      return value && value.trim().length > 0 && value !== '--';
    });
  }, [requiredFields, currentContext]);

  const getMissingFields = useCallback((): RequiredContextField[] => {
    return requiredFields.filter(field => {
      const value = currentContext[field];
      return !value || value.trim().length === 0 || value === '--';
    });
  }, [requiredFields, currentContext]);

  const completionStatus = useMemo((): ContextCompletionStatus => {
    if (!isMultiPhase || requiredFields.length === 0) {
      return {
        totalRequired: 0,
        completedCount: 0,
        completionPercentage: 100,
        completedFields: [],
        missingFields: [],
        isComplete: true,
        canEndCall: true,
        statusText: '',
        currentPhase: 'close',
        roiData: null,
        roiPitch: null,
      };
    }

    const completed = getCompletedFields();
    const missing = getMissingFields();
    const total = requiredFields.length;
    const percentage = total > 0 ? Math.round((completed.length / total) * 100) : 0;

    const currentPhase = getCurrentPhase(currentContext);
    const roiData = calculateROI(currentContext);
    const roiPitch = generateROIPitch(currentContext);

    return {
      totalRequired: total,
      completedCount: completed.length,
      completionPercentage: percentage,
      completedFields: completed,
      missingFields: missing,
      isComplete: missing.length === 0,
      canEndCall: true,
      statusText: `${completed.length}/${total} captured`,
      currentPhase,
      roiData,
      roiPitch,
    };
  }, [isMultiPhase, requiredFields, getCompletedFields, getMissingFields, currentContext]);

  const getMissingFieldsHint = useCallback((): string => {
    const { missingFields, completionPercentage, currentPhase } = completionStatus;

    if (missingFields.length === 0) {
      return '[CONTEXT STATUS: All required fields collected. Ready to complete onboarding!]';
    }

    const fieldLabels: Record<string, string> = {
      full_name: 'name',
      business_type: 'business type',
      missed_calls_estimate: 'missed calls estimate',
      email: 'email',
      phone: 'phone number',
    };

    const missingLabels = missingFields.map(f => fieldLabels[f] || f);

    return `[CONTEXT STATUS: Phase ${currentPhase.toUpperCase()}, ${completionPercentage}% complete. Missing: ${missingLabels.join(', ')}.]`;
  }, [completionStatus]);

  const getGoalDrivenInstructions = useCallback((): string => {
    if (!isMultiPhase) return '';

    return `
## EXPERIENCE-FIRST DEMO FLOW

### PHASE 1: EXPERIENCE
Get name + business type, then ROLE-PLAY being their AI receptionist.
The demo IS the pitch. Show, don't sell.

### PHASE 2: REALIZE
One question: "How many calls do you miss per week?"
Quick value statement based on their answer.

### PHASE 3: CLOSE
Offer trial: "Just need your email and I'll send you the login."
Phone is optional.

## TOOL USAGE
- update_context(key, value) - Save each answer immediately
- complete_onboarding() - After collecting email
`;
  }, [isMultiPhase]);

  return {
    isMultiPhaseAgent: isMultiPhase,
    completionStatus,
    getCompletedFields,
    getMissingFields,
    getMissingFieldsHint,
    getGoalDrivenInstructions,
    requiredFields,
  };
};
