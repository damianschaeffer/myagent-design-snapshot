import { useState, useCallback, useMemo } from 'react';
import { 
  ContextFieldValue,
  UNIFIED_CONTEXT_CONFIG,
  DEMO_PHASE_CONFIG,
  CLIENT_PHASE_CONFIG,
  ASSESSMENT_PHASE_CONFIG,
  ACTIVATION_PHASE_CONFIG,
  getAllContextKeys,
  getMultiPhaseContextKeys,
  isFeaturedAgent,
  isMultiPhaseAgent
} from '@/types/contextPhases';

interface UseDynamicContextProps {
  agentName: string;
  onContextCaptured?: (key: string, value: string) => void;
}

export type ConversationPhase = 'demo' | 'client' | 'unified' | 'assessment' | 'activation';

export const useDynamicContext = ({ agentName, onContextCaptured }: UseDynamicContextProps) => {
  // Check if this is a featured agent (uses unified single-panel system)
  const isFeatured = useMemo(() => isFeaturedAgent(agentName), [agentName]);
  
  // Check if this agent uses multi-phase flow (Assessment -> Activation)
  const isMultiPhase = useMemo(() => isMultiPhaseAgent(agentName), [agentName]);
  
  // Track current phase - multi-phase agents start in 'assessment'
  const [currentPhase, setCurrentPhase] = useState<ConversationPhase>(
    isMultiPhase ? 'assessment' : (isFeatured ? 'unified' : 'demo')
  );
  
  // Initialize unified fields for featured agents (with icons)
  const [unifiedFields, setUnifiedFields] = useState<ContextFieldValue[]>(
    UNIFIED_CONTEXT_CONFIG.fields.map(f => ({
      key: f.key,
      label: f.label,
      value: null,
      icon: f.icon,
    }))
  );

  // Initialize assessment fields for multi-phase agents (Phase 1)
  const [assessmentFields, setAssessmentFields] = useState<ContextFieldValue[]>(
    ASSESSMENT_PHASE_CONFIG.fields.map(f => ({
      key: f.key,
      label: f.label,
      value: null,
      icon: f.icon,
    }))
  );

  // Initialize activation fields for multi-phase agents (Phase 2)
  const [activationFields, setActivationFields] = useState<ContextFieldValue[]>(
    ACTIVATION_PHASE_CONFIG.fields.map(f => ({
      key: f.key,
      label: f.label,
      value: null,
      icon: f.icon,
    }))
  );

  // Initialize demo fields (legacy for non-featured)
  const [demoFields, setDemoFields] = useState<ContextFieldValue[]>(
    DEMO_PHASE_CONFIG.fields.map(f => ({
      key: f.key,
      label: f.label,
      value: null,
    }))
  );

  // Initialize client fields (legacy for non-featured)
  const [clientFields, setClientFields] = useState<ContextFieldValue[]>(
    CLIENT_PHASE_CONFIG.fields.map(f => ({
      key: f.key,
      label: f.label,
      value: null,
    }))
  );

  // Get all context keys for Gemini function tool
  const allContextKeys = useMemo(() => {
    if (isMultiPhase) {
      return getMultiPhaseContextKeys();
    }
    return getAllContextKeys(isFeatured);
  }, [isFeatured, isMultiPhase]);

  // Normalize key for comparison (handle underscores/no underscores, case)
  const normalizeKey = useCallback((key: string) => {
    return key.toLowerCase().replace(/_/g, '');
  }, []);

  // Format phone number with hyphens
  const formatPhoneNumber = useCallback((phone: string): string => {
    const digits = phone.replace(/\D/g, '');
    if (digits.length === 10) {
      return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
    } else if (digits.length === 7) {
      return `${digits.slice(0, 3)}-${digits.slice(3)}`;
    } else if (digits.length > 10) {
      return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
    }
    return phone;
  }, []);

  // Transition to activation phase (Phase 2) - called when agent triggers start_activation
  const transitionToActivation = useCallback(() => {
    if (isMultiPhase && currentPhase === 'assessment') {
      console.log('[DynamicContext] 🚀 PHASE TRANSITION: assessment -> activation');
      setCurrentPhase('activation');
    }
  }, [isMultiPhase, currentPhase]);

  // Update a context field value
  const updateContextField = useCallback((key: string, value: string) => {
    console.log('[DynamicContext] =============================================');
    console.log('[DynamicContext] 🎯 updateContextField called');
    console.log('[DynamicContext] 🎯 Input key:', key);
    console.log('[DynamicContext] 🎯 Input value:', value);
    console.log('[DynamicContext] 🎯 Is featured agent:', isFeatured);
    console.log('[DynamicContext] 🎯 Is multi-phase agent:', isMultiPhase);
    console.log('[DynamicContext] 🎯 Current phase:', currentPhase);
    
    const normalizedInputKey = normalizeKey(key);
    console.log('[DynamicContext] 🎯 Normalized input key:', normalizedInputKey);
    
    // Format phone numbers with hyphens
    let formattedValue = value;
    if (normalizedInputKey.includes('phone')) {
      formattedValue = formatPhoneNumber(value);
      console.log('[DynamicContext] 📞 Formatted phone:', formattedValue);
    }
    
    if (isMultiPhase) {
      // v3.6 FIX: MULTI-PHASE AGENTS NOW USE SOLUTIONS AGENT BYPASS PATTERN
      // Accept ANY context key that Gemini sends without validating against hardcoded fields
      // This eliminates "NO MATCHING FIELD" errors and allows natural context capture
      console.log('[DynamicContext] 📋 Multi-Phase Agent context update (bypass mode):', key, '=', formattedValue);
      
      // Still try to update the assessment/activation fields if they match (for UI display)
      const assessmentFieldIndex = ASSESSMENT_PHASE_CONFIG.fields.findIndex(
        f => normalizeKey(f.key) === normalizedInputKey
      );
      if (assessmentFieldIndex !== -1) {
        setAssessmentFields(prev => prev.map((field, idx) => 
          idx === assessmentFieldIndex ? { ...field, value: formattedValue } : field
        ));
      }
      
      const activationFieldIndex = ACTIVATION_PHASE_CONFIG.fields.findIndex(
        f => normalizeKey(f.key) === normalizedInputKey
      );
      if (activationFieldIndex !== -1) {
        setActivationFields(prev => prev.map((field, idx) => 
          idx === activationFieldIndex ? { ...field, value: formattedValue } : field
        ));
      }
      
      // Always notify parent regardless of whether it matched a hardcoded field
      onContextCaptured?.(key, formattedValue);
      console.log('[DynamicContext] =============================================');
      return;
    }
    
    if (isFeatured) {
      // FEATURED AGENTS: Use unified single-panel system
      const fieldIndex = UNIFIED_CONTEXT_CONFIG.fields.findIndex(
        f => normalizeKey(f.key) === normalizedInputKey
      );
      
      if (fieldIndex !== -1) {
        console.log('[DynamicContext] 📝 UPDATING UNIFIED FIELD at index:', fieldIndex);
        setUnifiedFields(prev => {
          const updated = prev.map((field, idx) => {
            if (idx === fieldIndex) {
              console.log('[DynamicContext] 📝 Setting field', field.key, 'to value:', formattedValue);
              return { ...field, value: formattedValue };
            }
            return field;
          });
          return updated;
        });
        // Notify parent that context was captured
        onContextCaptured?.(key, formattedValue);
      } else {
        console.log('[DynamicContext] ⚠️ NO MATCHING UNIFIED FIELD for key:', key);
      }
    } else {
      // NON-FEATURED AGENTS
      
      // Check if this is a Solutions Agent (has custom context_keys from database)
      // Solutions Agents don't use the legacy two-phase system - they use their own DB keys
      const isSolutionsAgent = !isFeatured && !isMultiPhase;
      
      if (isSolutionsAgent) {
        // Solutions Agents: Accept the context update and notify parent
        // The actual field display is handled by liveContextFields in useVoiceChat
        // Gemini's update_context tool was configured with the agent's actual context_keys
        console.log('[DynamicContext] 📋 Solutions Agent context update:', key, '=', formattedValue);
        onContextCaptured?.(key, formattedValue);
        console.log('[DynamicContext] =============================================');
        return;
      }
      
      // LEGACY TWO-PHASE SYSTEM (kept for backward compatibility with any remaining agents)
      
      // Special key to trigger phase transition
      if (normalizedInputKey === 'transitiontoclient') {
        console.log('[DynamicContext] 🔄 Transitioning to client phase');
        setCurrentPhase('client');
        return;
      }

      // Check demo fields
      const demoFieldIndex = DEMO_PHASE_CONFIG.fields.findIndex(
        f => normalizeKey(f.key) === normalizedInputKey
      );
      
      if (demoFieldIndex !== -1) {
        console.log('[DynamicContext] 📝 UPDATING DEMO FIELD at index:', demoFieldIndex);
        setDemoFields(prev => prev.map((field, idx) => 
          idx === demoFieldIndex ? { ...field, value: formattedValue } : field
        ));
        onContextCaptured?.(key, formattedValue);
      } else {
        // Check client fields
        const clientFieldIndex = CLIENT_PHASE_CONFIG.fields.findIndex(
          f => normalizeKey(f.key) === normalizedInputKey
        );
        
        if (clientFieldIndex !== -1) {
          console.log('[DynamicContext] 📝 UPDATING CLIENT FIELD at index:', clientFieldIndex);
          setClientFields(prev => prev.map((field, idx) => 
            idx === clientFieldIndex ? { ...field, value: formattedValue } : field
          ));
          onContextCaptured?.(key, formattedValue);
          // Auto-transition to client phase
          if (currentPhase === 'demo') {
            setCurrentPhase('client');
          }
        } else {
          console.log('[DynamicContext] ⚠️ NO MATCHING FIELD for key:', key);
        }
      }
    }
    console.log('[DynamicContext] =============================================');
  }, [isFeatured, isMultiPhase, currentPhase, normalizeKey, formatPhoneNumber, onContextCaptured]);

  // Get current captured values as a summary for Gemini to "see"
  const getCapturedSummary = useCallback(() => {
    const captured: Record<string, string | null> = {};
    
    if (isMultiPhase) {
      // Multi-phase: include both assessment and activation fields
      assessmentFields.forEach(f => {
        captured[f.label] = f.value;
      });
      activationFields.forEach(f => {
        captured[f.label] = f.value;
      });
    } else if (isFeatured) {
      unifiedFields.forEach(f => {
        captured[f.label] = f.value;
      });
    } else {
      demoFields.forEach(f => {
        captured[f.label] = f.value;
      });
      clientFields.forEach(f => {
        captured[f.label] = f.value;
      });
    }
    return captured;
  }, [isMultiPhase, isFeatured, assessmentFields, activationFields, unifiedFields, demoFields, clientFields]);

  // Manually transition to client phase (legacy - not used for featured agents)
  const transitionToClientPhase = useCallback(() => {
    if (!isFeatured && !isMultiPhase) {
      setCurrentPhase('client');
    }
  }, [isFeatured, isMultiPhase]);

  // Reset all context
  const resetContext = useCallback(() => {
    setCurrentPhase(isMultiPhase ? 'assessment' : (isFeatured ? 'unified' : 'demo'));
    setUnifiedFields(
      UNIFIED_CONTEXT_CONFIG.fields.map(f => ({
        key: f.key,
        label: f.label,
        value: null,
        icon: f.icon,
      }))
    );
    setAssessmentFields(
      ASSESSMENT_PHASE_CONFIG.fields.map(f => ({
        key: f.key,
        label: f.label,
        value: null,
        icon: f.icon,
      }))
    );
    setActivationFields(
      ACTIVATION_PHASE_CONFIG.fields.map(f => ({
        key: f.key,
        label: f.label,
        value: null,
        icon: f.icon,
      }))
    );
    setDemoFields(
      DEMO_PHASE_CONFIG.fields.map(f => ({
        key: f.key,
        label: f.label,
        value: null,
      }))
    );
    setClientFields(
      CLIENT_PHASE_CONFIG.fields.map(f => ({
        key: f.key,
        label: f.label,
        value: null,
      }))
    );
  }, [isFeatured, isMultiPhase]);

  // Get current fields based on phase
  const currentFields = useMemo(() => {
    if (isMultiPhase) {
      return currentPhase === 'activation' ? activationFields : assessmentFields;
    }
    if (isFeatured) {
      return unifiedFields;
    }
    return currentPhase === 'client' ? clientFields : demoFields;
  }, [isMultiPhase, isFeatured, currentPhase, assessmentFields, activationFields, unifiedFields, demoFields, clientFields]);

  // Get current phase config
  const currentPhaseConfig = useMemo(() => {
    if (isMultiPhase) {
      return currentPhase === 'activation' ? ACTIVATION_PHASE_CONFIG : ASSESSMENT_PHASE_CONFIG;
    }
    if (isFeatured) {
      return UNIFIED_CONTEXT_CONFIG;
    }
    return currentPhase === 'client' ? CLIENT_PHASE_CONFIG : DEMO_PHASE_CONFIG;
  }, [isMultiPhase, isFeatured, currentPhase]);

  return {
    // Current phase state
    currentPhase,
    currentPhaseConfig,
    currentFields,
    
    // Multi-phase specific
    isMultiPhaseAgent: isMultiPhase,
    assessmentFields,
    activationFields,
    transitionToActivation,
    
    // Legacy compatibility - for featured agents, return unified fields
    demoFields: isFeatured ? unifiedFields : demoFields,
    clientFields: isFeatured ? [] : clientFields,
    unifiedFields,
    
    // Common
    allContextKeys,
    isFeaturedAgent: isFeatured,
    updateContextField,
    transitionToClientPhase,
    resetContext,
    getCapturedSummary,
  };
};
