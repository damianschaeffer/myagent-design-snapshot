import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Plus, Trash2, Upload, Save, Settings, Mic, Code as CodeIcon, BarChart3, Shield, ArrowLeft, Phone, Sparkles, Moon, Sun, Copy, Maximize2, Link2, MessageSquare, Clock, Zap, Download, FileJson, FileText, FileSpreadsheet, Import, Search, X, AlertTriangle, Users, Bot, Brain, Activity, Eye, EyeOff } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useTheme } from "next-themes";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { AvatarLibrary } from "@/components/admin/AvatarLibrary";
import { AvatarGenerator } from "@/components/admin/AvatarGenerator";
import VoiceLibrary from "@/components/admin/VoiceLibrary";
import PhoneConfigurationTab, { PhoneRoutingConfig, getDefaultPhoneConfig, migratePhoneConfig } from "@/components/admin/PhoneConfigurationTab";
import { generateColorVariants, getContrastTextColor } from "@/lib/utils";
import AgentConfiguratorPreview from "@/components/admin/AgentConfiguratorPreview";
import PersonalityTraitsSelector from "@/components/admin/PersonalityTraitsSelector";
import ColorSpectrumSlider from "@/components/admin/ColorSpectrumSlider";
import { Button as ThemeButton } from "@/components/ui/button";
import { CONTEXT_FIELD_TEMPLATES, CONTEXT_FIELD_CATEGORIES, getTemplatesByCategory, COMMON_CONTEXT_FIELDS, ContextFieldTemplate } from "@/constants/contextFieldTemplates";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ChevronDown } from "lucide-react";
import KnowledgeUrlScraper from "@/components/admin/KnowledgeUrlScraper";
import KnowledgeFileUpload from "@/components/admin/KnowledgeFileUpload";
import FirstMessageSettings, { FirstMessageConfig } from "@/components/admin/FirstMessageSettings";
import ClientProfileEditor from "@/components/admin/ClientProfileEditor";
import { useAllBehaviorProfiles } from "@/hooks/useAgentBehaviorProfile";
import { useAuth } from "@/hooks/useAuth";
import { AgentIntelligenceDashboard } from "@/components/intelligence";
import { ClientRelationshipDashboard } from "@/components/client-dashboard/ClientRelationshipDashboard";
import { ViewMode } from "@/config/adminTabs";
import { cn } from "@/lib/utils";

const AgentEdit = () => {
  const { agentId: id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { theme, setTheme } = useTheme();
  const { hasRole, isLoading: isAuthLoading, user } = useAuth();
  const isAdmin = hasRole('admin');
  // Roles are fetched async after session load; wait until they settle before rendering tabs
  const rolesSettled = !isAuthLoading && (user === null || hasRole('admin') || hasRole('user') || hasRole('moderator'));
  const isNewAgent = id === "new";
  const agentId = !isNewAgent && id ? id : null;
  const promptDraftStorageKey = agentId ? `agent_prompt_draft:${agentId}` : null;

  // View mode: client sees simplified tabs, admin sees all
  const [viewMode, setViewMode] = useState<ViewMode>('admin');
  // IMPORTANT: Tabs must be controlled (not defaultValue) because viewMode can change after mount
  // (e.g. role resolution / admin toggle). Uncontrolled tabs can get stuck on a non-existent tab value
  // which appears like the editor loaded the “wrong screen” until you navigate away and back.
  const [activeTab, setActiveTab] = useState<string>('colors');
  const [myAgentSubTab, setMyAgentSubTab] = useState<string>('colors');

  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isPromptFullscreen, setIsPromptFullscreen] = useState(false);
  const [isKnowledgeFullscreen, setIsKnowledgeFullscreen] = useState(false);
  const [knowledgeSearchQuery, setKnowledgeSearchQuery] = useState("");
  const [fieldSearchQuery, setFieldSearchQuery] = useState("");
  const [showDuplicateDialog, setShowDuplicateDialog] = useState(false);
  const [duplicateIncludeKnowledge, setDuplicateIncludeKnowledge] = useState(true);
  const [promptDraft, setPromptDraft] = useState<{ value: string; savedAt: string } | null>(null);
  const [promptDraftLoaded, setPromptDraftLoaded] = useState(false);
  const [isRegeneratingVoicePreview, setIsRegeneratingVoicePreview] = useState(false);
  
  const [agent, setAgent] = useState({
    name: "",
    role: "",
    avatar_url: "",
    description: "",
    primary_color: "#8B5CF6",
    secondary_color: "#3B82F6",
    glow_color: "#C084FC",
    system_prompt: "You are a helpful AI agent. Be friendly, professional, and helpful.",
    voice_name: "Puck",
    is_active: true,
    is_public: false,
    phone_routing_config: getDefaultPhoneConfig() as PhoneRoutingConfig,
    personality_traits: [] as string[],
    behavior_profile_id: null as string | null,
  });

  const [contextFields, setContextFields] = useState<any[]>([]);
  const [knowledgeDocs, setKnowledgeDocs] = useState<any[]>([]);
  
  // Voice configuration state
  const [voiceConfig, setVoiceConfig] = useState({
    tts_provider: "native_gemini",
    tts_model: "eleven_turbo_v2_5",
    tts_voice_id: "",
    stability: 0.5,
    similarity_boost: 0.75,
    speaking_rate: 1.0,
    stt_provider: "native_gemini",
    stt_language: "en",
    filler_words_enabled: true,
    background_audio_enabled: false,
    background_audio_url: "",
  });

  // Agent functions state
  const [agentFunctions, setAgentFunctions] = useState<any[]>([]);

  // Structured outputs state
  const [structuredOutputs, setStructuredOutputs] = useState<any[]>([]);

  // Analysis config state
  const [analysisConfig, setAnalysisConfig] = useState({
    summary_enabled: true,
    summary_prompt: "Summarize this conversation in 2-3 sentences.",
    success_eval_enabled: true,
    success_criteria: "",
    sentiment_tracking: true,
  });

// Advanced settings state (includes First Message settings + Latency controls)
  const [advancedSettings, setAdvancedSettings] = useState({
    temperature: 0.7,
    max_tokens: 250,
    hipaa_compliant: false,
    audio_recording_enabled: true,
    transcript_logging_enabled: true,
    video_recording_enabled: false,
    max_call_duration_seconds: 1800,
    silence_timeout_seconds: 30,
    voicemail_detection_enabled: true,
    voicemail_message: "",
    sms_enabled: false,
    sms_follow_up_template: "",
    first_message_mode: "assistant_speaks_first" as "assistant_speaks_first" | "user_speaks_first",
    first_message: null as string | null,
    greeting_delay_ms: 0,
    barge_in_enabled: true,
    barge_in_grace_ms: 1000,
    audio_format: "wav",
    // VAPI-style Latency Controls (PROTECTED DEFAULT: 700ms)
    vad_silence_threshold_ms: 700,
    auto_latency_mode: false,
  });

  // Fetch all available behavior profiles for dropdown
  const { data: behaviorProfiles = [] } = useAllBehaviorProfiles();

  // Keep active tab in sync with view mode (prevents blank/incorrect tab content)
  useEffect(() => {
    setActiveTab(viewMode === 'client' ? 'dashboard' : 'colors');
  }, [viewMode, id]);

  // Fetch agent data
  const { data: agentData, isLoading, isError: isAgentError, error: agentError, refetch: refetchAgent } = useQuery({
    queryKey: ["agent", id],
    queryFn: async () => {
      if (isNewAgent) return null;
      const { data, error } = await supabase
        .from("agents")
        .select("*")
        .eq("id", id)
        .single();
      
      if (error) throw error;
      return data;
    },
    enabled: !isNewAgent && !!id,
  });

  // Fetch context fields
  const { data: fieldsData } = useQuery({
    queryKey: ["context_fields", id],
    queryFn: async () => {
      if (isNewAgent) return [];
      const { data, error } = await supabase
        .from("context_fields")
        .select("*")
        .eq("agent_id", id)
        .order("display_order");
      
      if (error) throw error;
      return data;
    },
    enabled: !isNewAgent,
  });

  // Fetch knowledge docs
  const { data: docsData } = useQuery({
    queryKey: ["knowledge_docs", id],
    queryFn: async () => {
      if (isNewAgent) return [];
      const { data, error } = await supabase
        .from("knowledge_docs")
        .select("*")
        .eq("agent_id", id);
      
      if (error) throw error;
      return data;
    },
    enabled: !isNewAgent,
  });

  // Fetch voice config (table may not exist yet – return null gracefully)
  const { data: voiceConfigData } = useQuery({
    queryKey: ["voice_config", id],
    queryFn: async () => {
      if (isNewAgent) return null;
      try {
        const { data, error } = await supabase
          .from("voice_configs" as any)
          .select("*")
          .eq("agent_id", id)
          .single();
        if (error && error.code !== "PGRST116") {
          console.warn("[AgentEdit] voice_configs query failed (table may not exist):", error.message);
          return null;
        }
        return data;
      } catch (e) {
        console.warn("[AgentEdit] voice_configs exception:", e);
        return null;
      }
    },
    enabled: !isNewAgent,
    retry: false,
  });

  // Fetch agent functions (table may not exist yet – return empty gracefully)
  const { data: functionsData } = useQuery({
    queryKey: ["agent_functions", id],
    queryFn: async () => {
      if (isNewAgent) return [];
      try {
        const { data, error } = await supabase
          .from("agent_functions" as any)
          .select("*")
          .eq("agent_id", id);
        if (error) {
          console.warn("[AgentEdit] agent_functions query failed (table may not exist):", error.message);
          return [];
        }
        return data || [];
      } catch (e) {
        console.warn("[AgentEdit] agent_functions exception:", e);
        return [];
      }
    },
    enabled: !isNewAgent,
    retry: false,
  });

  // Fetch structured outputs (table may not exist yet – return empty gracefully)
  const { data: structuredOutputsData } = useQuery({
    queryKey: ["structured_outputs", id],
    queryFn: async () => {
      if (isNewAgent) return [];
      try {
        const { data, error } = await supabase
          .from("structured_outputs" as any)
          .select("*")
          .eq("agent_id", id);
        if (error) {
          console.warn("[AgentEdit] structured_outputs query failed (table may not exist):", error.message);
          return [];
        }
        return data || [];
      } catch (e) {
        console.warn("[AgentEdit] structured_outputs exception:", e);
        return [];
      }
    },
    enabled: !isNewAgent,
    retry: false,
  });

  // Fetch analysis config (table may not exist yet – return null gracefully)
  const { data: analysisConfigData } = useQuery({
    queryKey: ["analysis_config", id],
    queryFn: async () => {
      if (isNewAgent) return null;
      try {
        const { data, error } = await supabase
          .from("analysis_config" as any)
          .select("*")
          .eq("agent_id", id)
          .single();
        if (error && error.code !== "PGRST116") {
          console.warn("[AgentEdit] analysis_config query failed (table may not exist):", error.message);
          return null;
        }
        return data;
      } catch (e) {
        console.warn("[AgentEdit] analysis_config exception:", e);
        return null;
      }
    },
    enabled: !isNewAgent,
    retry: false,
  });

  // Fetch advanced settings
  const { data: advancedSettingsData } = useQuery({
    queryKey: ["agent_advanced_settings", id],
    queryFn: async () => {
      if (isNewAgent) return null;
      const { data, error } = await supabase
        .from("agent_advanced_settings")
        .select("*")
        .eq("agent_id", id)
        .single();
      
      if (error && error.code !== "PGRST116") throw error;
      return data;
    },
    enabled: !isNewAgent,
  });

  useEffect(() => {
    if (agentData) {
      console.log("[AgentEdit] Agent data loaded:", agentData.name, agentData.id);
      // Cast to include behavior_profile_id (may not be in generated types yet)
      const data = agentData as typeof agentData & { behavior_profile_id?: string | null };
      setAgent({
        ...agentData,
        phone_routing_config: migratePhoneConfig(agentData.phone_routing_config),
        personality_traits: agentData.personality_traits || [],
        behavior_profile_id: data.behavior_profile_id || null,
      });
    } else if (!isLoading && !isNewAgent) {
      console.warn("[AgentEdit] Agent data is null/undefined after loading. id:", id);
    }
  }, [agentData, isLoading, isNewAgent, id]);

  // Load any locally autosaved draft prompt (prevents losing work if a save fails).
  useEffect(() => {
    if (!promptDraftStorageKey) return;

    try {
      const raw = localStorage.getItem(promptDraftStorageKey);
      if (!raw) return;

      const parsed = JSON.parse(raw) as { value?: string; savedAt?: string };
      const value = typeof parsed?.value === "string" ? parsed.value : "";
      const savedAt = typeof parsed?.savedAt === "string" ? parsed.savedAt : "";

      const serverValue = typeof agentData?.system_prompt === "string" ? agentData.system_prompt : agent.system_prompt;
      if (value && value !== serverValue) {
        setPromptDraft({ value, savedAt: savedAt || new Date().toISOString() });
      }
    } catch {
      // ignore localStorage/JSON failures
    } finally {
      setPromptDraftLoaded(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [promptDraftStorageKey, agentData?.system_prompt]);

  // Debounced autosave of the system prompt into localStorage.
  useEffect(() => {
    if (!promptDraftStorageKey || !promptDraftLoaded) return;

    // Don't overwrite a pending draft prompt until user chooses to restore/discard.
    if (promptDraft && promptDraft.value !== agent.system_prompt) return;

    const handle = window.setTimeout(() => {
      try {
        localStorage.setItem(
          promptDraftStorageKey,
          JSON.stringify({ value: agent.system_prompt, savedAt: new Date().toISOString() })
        );
      } catch {
        // ignore localStorage failures
      }
    }, 600);

    return () => window.clearTimeout(handle);
  }, [promptDraftStorageKey, promptDraftLoaded, promptDraft, agent.system_prompt]);

  useEffect(() => {
    if (fieldsData) {
      setContextFields(fieldsData);
    }
  }, [fieldsData]);

  useEffect(() => {
    if (docsData) {
      setKnowledgeDocs(docsData);
    }
  }, [docsData]);

  useEffect(() => {
    if (voiceConfigData) {
      setVoiceConfig(voiceConfigData);
    }
  }, [voiceConfigData]);

  useEffect(() => {
    if (functionsData) {
      setAgentFunctions(functionsData);
    }
  }, [functionsData]);

  useEffect(() => {
    if (structuredOutputsData) {
      setStructuredOutputs(structuredOutputsData);
    }
  }, [structuredOutputsData]);

  useEffect(() => {
    if (analysisConfigData) {
      setAnalysisConfig(analysisConfigData);
    }
  }, [analysisConfigData]);

  useEffect(() => {
    if (advancedSettingsData) {
      // Cast to include new latency fields (may not be in generated types yet)
      const data = advancedSettingsData as typeof advancedSettingsData & {
        vad_silence_threshold_ms?: number;
        auto_latency_mode?: boolean;
      };
      setAdvancedSettings({
        ...advancedSettingsData,
        first_message_mode: (advancedSettingsData.first_message_mode as "assistant_speaks_first" | "user_speaks_first") || "assistant_speaks_first",
        // PROTECTED DEFAULT: 700ms if not set in DB
        vad_silence_threshold_ms: data.vad_silence_threshold_ms ?? 700,
        auto_latency_mode: data.auto_latency_mode ?? false,
      });
    }
  }, [advancedSettingsData]);

  // Save agent mutation
  const saveAgentMutation = useMutation({
    mutationFn: async () => {
      // Create a plain object for Supabase - phone_routing_config is already JSON-compatible
      const saveData = {
        name: agent.name,
        role: agent.role,
        avatar_url: agent.avatar_url,
        description: agent.description,
        primary_color: agent.primary_color,
        secondary_color: agent.secondary_color,
        glow_color: agent.glow_color,
        system_prompt: agent.system_prompt,
        voice_name: agent.voice_name,
        is_active: agent.is_active,
        is_public: agent.is_public,
        phone_routing_config: JSON.parse(JSON.stringify(agent.phone_routing_config)),
        personality_traits: agent.personality_traits,
        // Data-driven behavior profile reference
        behavior_profile_id: agent.behavior_profile_id,
        // Ensure timestamps reflect the last successful save (no DB trigger currently).
        updated_at: new Date().toISOString(),
      };
      
      if (isNewAgent) {
        const { data, error } = await supabase
          .from("agents")
          .insert([saveData])
          .select()
          .single();
        
        if (error) throw error;
        return data;
      } else {
        if (!id) throw new Error("Missing agent id");

        const { data, error } = await supabase
          .from("agents")
          .update(saveData)
          .eq("id", id)
          .select("id")
          .maybeSingle();

        if (error) throw error;
        if (!data) throw new Error("Nothing was saved (no rows updated). Please refresh and sign in as an admin again.");

        return data;
      }
    },
    onSuccess: (data) => {
      if (!isNewAgent && promptDraftStorageKey) {
        try {
          localStorage.removeItem(promptDraftStorageKey);
        } catch {
          // ignore
        }
        setPromptDraft(null);
      }

      queryClient.invalidateQueries({ queryKey: ["agents"] });
      queryClient.invalidateQueries({ queryKey: ["agent", id] });
      toast({
        title: isNewAgent ? "Agent Created" : "Agent Updated",
        description: "Your changes have been saved successfully.",
      });
      if (isNewAgent && data) {
        navigate(`/admin/agents/${data.id}`);
      }
    },
    onError: (error) => {
      const anyErr = error as any;
      let message = typeof anyErr?.message === "string" ? anyErr.message : "Failed to save agent.";

      // Common when RLS blocks updates or the session is no longer authorized.
      if (anyErr?.code === "PGRST116") {
        message =
          "Nothing was saved (no rows updated). This usually means your admin session expired or you no longer have permission—please refresh and sign in again.";
      }

      console.error("[AgentEdit] Failed to save agent:", error);
      toast({
        title: "Save failed",
        description: message,
        variant: "destructive",
      });
    },
  });

  // Duplicate agent mutation
  const duplicateAgentMutation = useMutation({
    mutationFn: async (includeKnowledge: boolean) => {
      if (!agentData) throw new Error("No agent data to duplicate");
      
      // 1. Create duplicate agent
      const { id: _id, created_at: _ca, updated_at: _ua, ...agentCopy } = agentData;
      const { data: newAgent, error: agentError } = await supabase
        .from("agents")
        .insert([{ ...agentCopy, name: `${agentCopy.name} (Copy)` }])
        .select()
        .single();
      
      if (agentError) throw agentError;
      const newAgentId = newAgent.id;

      // 2. Copy context fields
      if (fieldsData && fieldsData.length > 0) {
        const fieldsCopy = fieldsData.map(({ id, agent_id, created_at, ...field }) => ({
          ...field,
          agent_id: newAgentId,
        }));
        await supabase.from("context_fields").insert(fieldsCopy);
      }

      // 3. Copy knowledge docs (only if user chose to include them)
      if (includeKnowledge && docsData && docsData.length > 0) {
        const docsCopy = docsData.map(({ id, agent_id, created_at, ...doc }) => ({
          ...doc,
          agent_id: newAgentId,
        }));
        await supabase.from("knowledge_docs").insert(docsCopy);
      }

      // 4. Copy voice config (table may not exist)
      if (voiceConfigData) {
        try {
          const { id, agent_id, created_at, updated_at, ...vcCopy } = voiceConfigData;
          await supabase.from("voice_configs" as any).insert([{ ...vcCopy, agent_id: newAgentId }]);
        } catch (e) { console.warn("voice_configs copy skipped:", e); }
      }

      // 5. Copy agent functions (table may not exist)
      if (functionsData && functionsData.length > 0) {
        try {
          const funcsCopy = functionsData.map(({ id, agent_id, created_at, updated_at, ...func }: any) => ({
            ...func,
            agent_id: newAgentId,
          }));
          await supabase.from("agent_functions" as any).insert(funcsCopy);
        } catch (e) { console.warn("agent_functions copy skipped:", e); }
      }

      // 6. Copy structured outputs (table may not exist)
      if (structuredOutputsData && structuredOutputsData.length > 0) {
        try {
          const outputsCopy = structuredOutputsData.map(({ id, agent_id, created_at, updated_at, ...output }: any) => ({
            ...output,
            agent_id: newAgentId,
          }));
          await supabase.from("structured_outputs" as any).insert(outputsCopy);
        } catch (e) { console.warn("structured_outputs copy skipped:", e); }
      }

      // 7. Copy analysis config (table may not exist)
      if (analysisConfigData) {
        try {
          const { id, agent_id, created_at, updated_at, ...acCopy } = analysisConfigData as any;
          await supabase.from("analysis_config" as any).insert([{ ...acCopy, agent_id: newAgentId }]);
        } catch (e) { console.warn("analysis_config copy skipped:", e); }
      }

      // 8. Copy advanced settings
      if (advancedSettingsData) {
        const { id, agent_id, created_at, updated_at, ...asCopy } = advancedSettingsData;
        await supabase.from("agent_advanced_settings").insert([{ ...asCopy, agent_id: newAgentId }]);
      }

      return { newAgent, includeKnowledge };
    },
    onSuccess: ({ newAgent, includeKnowledge }) => {
      queryClient.invalidateQueries({ queryKey: ["agents"] });
      setShowDuplicateDialog(false);
      toast({
        title: "Agent Duplicated",
        description: `Created "${newAgent.name}"${includeKnowledge ? " with knowledge base" : " with blank knowledge base"}.`,
      });
      navigate(`/admin/agents/${newAgent.id}`);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to duplicate agent.",
        variant: "destructive",
      });
    },
  });

  const handleDuplicateClick = () => {
    setDuplicateIncludeKnowledge(true);
    setShowDuplicateDialog(true);
  };

  const handleDuplicateConfirm = () => {
    duplicateAgentMutation.mutate(duplicateIncludeKnowledge);
  };

  const handleSave = () => {
    saveAgentMutation.mutate();
  };

  // Context field mutations
  const saveFieldMutation = useMutation({
    mutationFn: async (field: any) => {
      if (field.id && !field.id.toString().startsWith("temp")) {
        const { error } = await supabase
          .from("context_fields")
          .update({
            field_key: field.field_key,
            field_label: field.field_label,
            field_type: field.field_type,
            is_required: field.is_required,
            display_order: field.display_order,
          })
          .eq("id", field.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("context_fields")
          .insert([{
            agent_id: id,
            field_key: field.field_key,
            field_label: field.field_label,
            field_type: field.field_type || "text",
            is_required: field.is_required || false,
            display_order: field.display_order || 0,
          }]);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["context_fields", id] });
      toast({ title: "Field Saved", description: "Context field has been saved." });
    },
  });

  const deleteFieldMutation = useMutation({
    mutationFn: async (fieldId: string) => {
      const { error } = await supabase
        .from("context_fields")
        .delete()
        .eq("id", fieldId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["context_fields", id] });
      toast({ title: "Field Deleted", description: "Context field has been removed." });
    },
  });

  const addContextField = () => {
    setContextFields([...contextFields, { 
      id: `temp-${Date.now()}`, 
      field_key: "", 
      field_label: "",
      field_type: "text",
      is_required: false,
      display_order: contextFields.length,
    }]);
  };

  const addContextFieldFromTemplate = (template: ContextFieldTemplate) => {
    // Check if field already exists
    const exists = contextFields.some(f => f.field_key === template.key);
    if (exists) {
      toast({
        title: "Field Already Exists",
        description: `The field "${template.label}" is already added.`,
        variant: "destructive",
      });
      return;
    }
    
    const newField = { 
      id: `temp-${Date.now()}`, 
      field_key: template.key, 
      field_label: template.label,
      field_type: "text",
      is_required: false,
      display_order: contextFields.length,
    };
    
    setContextFields([...contextFields, newField]);
    
    // Auto-save if not a new agent
    if (!isNewAgent) {
      saveFieldMutation.mutate(newField);
    }
  };

  const removeContextField = (fieldId: string) => {
    if (fieldId.startsWith("temp")) {
      setContextFields(contextFields.filter(field => field.id !== fieldId));
    } else {
      deleteFieldMutation.mutate(fieldId);
    }
  };

  const updateContextField = (fieldId: string, updates: any) => {
    setContextFields(contextFields.map(f => 
      f.id === fieldId ? { ...f, ...updates } : f
    ));
  };

  const saveContextField = (field: any) => {
    if (!isNewAgent) {
      saveFieldMutation.mutate(field);
    }
  };

  // Knowledge doc mutations
  const saveDocMutation = useMutation({
    mutationFn: async (doc: any) => {
      if (doc.id && !doc.id.toString().startsWith("temp")) {
        const { error } = await supabase
          .from("knowledge_docs")
          .update({
            title: doc.title,
            content: doc.content,
            file_url: doc.file_url,
            file_type: doc.file_type,
            is_active: doc.is_active,
          })
          .eq("id", doc.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("knowledge_docs")
          .insert([{
            agent_id: id,
            title: doc.title,
            content: doc.content,
            file_url: doc.file_url,
            file_type: doc.file_type,
            is_active: doc.is_active !== false,
          }]);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["knowledge_docs", id] });
      toast({ title: "Document Saved", description: "Knowledge document has been saved." });
    },
  });

  const deleteDocMutation = useMutation({
    mutationFn: async (docId: string) => {
      const { error } = await supabase
        .from("knowledge_docs")
        .delete()
        .eq("id", docId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["knowledge_docs", id] });
      toast({ title: "Document Deleted", description: "Knowledge document has been removed." });
    },
  });

  const addKnowledgeDoc = () => {
    setKnowledgeDocs([...knowledgeDocs, { 
      id: `temp-${Date.now()}`, 
      title: "", 
      content: "",
      is_active: true,
    }]);
  };

  const removeKnowledgeDoc = (docId: string) => {
    if (docId.startsWith("temp")) {
      setKnowledgeDocs(knowledgeDocs.filter(doc => doc.id !== docId));
    } else {
      deleteDocMutation.mutate(docId);
    }
  };

  const updateKnowledgeDoc = (docId: string, updates: any) => {
    setKnowledgeDocs(knowledgeDocs.map(d => 
      d.id === docId ? { ...d, ...updates } : d
    ));
  };

  const saveKnowledgeDoc = (doc: any) => {
    if (!isNewAgent) {
      saveDocMutation.mutate(doc);
    }
  };

  const exportKnowledgeDocs = (format: 'json' | 'csv' | 'txt') => {
    if (knowledgeDocs.length === 0) {
      toast({
        title: "No Knowledge Docs",
        description: "There are no knowledge documents to export.",
        variant: "destructive",
      });
      return;
    }

    const exportData = knowledgeDocs.map(doc => ({
      title: doc.title,
      content: doc.content,
      category: doc.category || 'general',
      source_url: doc.source_url || null,
      word_count: doc.word_count || null,
    }));

    let blob: Blob;
    let extension: string;
    let mimeType: string;

    switch (format) {
      case 'csv': {
        const headers = ['Title', 'Content', 'Category', 'Source URL', 'Word Count'];
        const csvRows = [
          headers.join(','),
          ...exportData.map(doc => [
            `"${(doc.title || '').replace(/"/g, '""')}"`,
            `"${(doc.content || '').replace(/"/g, '""').replace(/\n/g, ' ')}"`,
            `"${doc.category}"`,
            `"${doc.source_url || ''}"`,
            doc.word_count || ''
          ].join(','))
        ];
        blob = new Blob([csvRows.join('\n')], { type: 'text/csv' });
        extension = 'csv';
        mimeType = 'text/csv';
        break;
      }
      case 'txt': {
        const txtContent = exportData.map(doc => 
          `# ${doc.title}\n` +
          `Category: ${doc.category}\n` +
          (doc.source_url ? `Source: ${doc.source_url}\n` : '') +
          (doc.word_count ? `Word Count: ${doc.word_count}\n` : '') +
          `\n${doc.content || ''}\n` +
          `\n${'─'.repeat(50)}\n`
        ).join('\n');
        blob = new Blob([txtContent], { type: 'text/plain' });
        extension = 'txt';
        mimeType = 'text/plain';
        break;
      }
      default: {
        blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
        extension = 'json';
        mimeType = 'application/json';
      }
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${agent.name || 'agent'}-knowledge-${new Date().toISOString().split('T')[0]}.${extension}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    toast({
      title: "Export Complete",
      description: `Exported ${knowledgeDocs.length} documents as ${extension.toUpperCase()}.`,
    });
  };

  const importKnowledgeDocs = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Reset the input so the same file can be selected again
    event.target.value = '';

    if (!file.name.endsWith('.json')) {
      toast({
        title: "Invalid File",
        description: "Please upload a JSON file exported from the Knowledge Base.",
        variant: "destructive",
      });
      return;
    }

    try {
      const text = await file.text();
      const importedDocs = JSON.parse(text);

      if (!Array.isArray(importedDocs)) {
        throw new Error("Invalid format: expected an array of documents");
      }

      // Validate structure
      const validDocs = importedDocs.filter(doc => 
        doc && typeof doc.title === 'string' && typeof doc.content === 'string'
      );

      if (validDocs.length === 0) {
        toast({
          title: "No Valid Documents",
          description: "The file doesn't contain any valid knowledge documents.",
          variant: "destructive",
        });
        return;
      }

      if (isNewAgent) {
        // For new agents, just add to local state
        const newDocs = validDocs.map((doc, index) => ({
          id: `temp-import-${Date.now()}-${index}`,
          title: doc.title,
          content: doc.content,
          category: doc.category || 'general',
          source_url: doc.source_url || null,
          is_active: true,
        }));
        setKnowledgeDocs([...knowledgeDocs, ...newDocs]);
        toast({
          title: "Import Complete",
          description: `Added ${validDocs.length} documents. Save the agent to persist them.`,
        });
      } else {
        // For existing agents, insert directly to database
        const docsToInsert = validDocs.map(doc => ({
          agent_id: id,
          title: doc.title,
          content: doc.content,
          category: doc.category || 'general',
          source_url: doc.source_url || null,
          source_type: 'import',
          is_active: true,
          word_count: doc.content ? doc.content.split(/\s+/).length : 0,
        }));

        const { error } = await supabase
          .from('knowledge_docs')
          .insert(docsToInsert);

        if (error) throw error;

        queryClient.invalidateQueries({ queryKey: ["knowledge_docs", id] });
        toast({
          title: "Import Complete",
          description: `Successfully imported ${validDocs.length} documents.`,
        });
      }
    } catch (error) {
      console.error('[Import Error]', error);
      toast({
        title: "Import Failed",
        description: error instanceof Error ? error.message : "Failed to parse the JSON file.",
        variant: "destructive",
      });
    }
  };

  // Clear all knowledge docs
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  
  const clearAllKnowledgeDocs = async () => {
    if (isNewAgent) {
      setKnowledgeDocs([]);
      setShowClearConfirm(false);
      toast({
        title: "Knowledge Base Cleared",
        description: "All documents have been removed.",
      });
      return;
    }

    try {
      const { error } = await supabase
        .from('knowledge_docs')
        .delete()
        .eq('agent_id', id);

      if (error) throw error;

      queryClient.invalidateQueries({ queryKey: ["knowledge_docs", id] });
      setShowClearConfirm(false);
      toast({
        title: "Knowledge Base Cleared",
        description: "All documents have been permanently deleted.",
      });
    } catch (error) {
      console.error('[Clear All Error]', error);
      toast({
        title: "Error",
        description: "Failed to clear knowledge base.",
        variant: "destructive",
      });
    }
  };

  // Voice config mutations (table may not exist yet)
  const saveVoiceConfigMutation = useMutation({
    mutationFn: async () => {
      try {
        const { data: existing } = await supabase
          .from("voice_configs" as any)
          .select("id")
          .eq("agent_id", id)
          .single();

        if (existing) {
          const { error } = await supabase
            .from("voice_configs" as any)
            .update(voiceConfig)
            .eq("agent_id", id);
          if (error) throw error;
        } else {
          const { error } = await supabase
            .from("voice_configs" as any)
            .insert([{ ...voiceConfig, agent_id: id }]);
          if (error) throw error;
        }
      } catch (e) {
        console.warn("[AgentEdit] voice_configs save failed (table may not exist):", e);
        throw e;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["voice_config", id] });
      toast({ title: "Voice Config Saved", description: "Voice settings have been updated." });
    },
  });

  // Agent function mutations (table may not exist yet)
  const saveFunctionMutation = useMutation({
    mutationFn: async (func: any) => {
      if (func.id && !func.id.toString().startsWith("temp")) {
        const { error } = await supabase
          .from("agent_functions" as any)
          .update(func)
          .eq("id", func.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("agent_functions" as any)
          .insert([{ ...func, agent_id: id }]);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["agent_functions", id] });
      toast({ title: "Function Saved", description: "Agent function has been saved." });
    },
  });

  const deleteFunctionMutation = useMutation({
    mutationFn: async (funcId: string) => {
      const { error } = await supabase
        .from("agent_functions" as any)
        .delete()
        .eq("id", funcId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["agent_functions", id] });
      toast({ title: "Function Deleted", description: "Agent function has been removed." });
    },
  });

  const addAgentFunction = () => {
    setAgentFunctions([...agentFunctions, {
      id: `temp-${Date.now()}`,
      name: "",
      display_name: "",
      description: "",
      function_type: "webhook",
      webhook_url: "",
      webhook_method: "POST",
      is_active: true,
    }]);
  };

  const removeAgentFunction = (funcId: string) => {
    if (funcId.startsWith("temp")) {
      setAgentFunctions(agentFunctions.filter(f => f.id !== funcId));
    } else {
      deleteFunctionMutation.mutate(funcId);
    }
  };

  const updateAgentFunction = (funcId: string, updates: any) => {
    setAgentFunctions(agentFunctions.map(f =>
      f.id === funcId ? { ...f, ...updates } : f
    ));
  };

  const saveAgentFunction = (func: any) => {
    if (!isNewAgent) {
      saveFunctionMutation.mutate(func);
    }
  };

  // Structured output mutations (table may not exist yet)
  const saveStructuredOutputMutation = useMutation({
    mutationFn: async (output: any) => {
      if (output.id && !output.id.toString().startsWith("temp")) {
        const { error } = await supabase
          .from("structured_outputs" as any)
          .update(output)
          .eq("id", output.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("structured_outputs" as any)
          .insert([{ ...output, agent_id: id }]);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["structured_outputs", id] });
      toast({ title: "Output Saved", description: "Structured output has been saved." });
    },
  });

  const deleteStructuredOutputMutation = useMutation({
    mutationFn: async (outputId: string) => {
      const { error } = await supabase
        .from("structured_outputs" as any)
        .delete()
        .eq("id", outputId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["structured_outputs", id] });
      toast({ title: "Output Deleted", description: "Structured output has been removed." });
    },
  });

  const addStructuredOutput = () => {
    setStructuredOutputs([...structuredOutputs, {
      id: `temp-${Date.now()}`,
      name: "",
      display_name: "",
      description: "",
      output_schema: {},
      extract_on: "call_end",
      webhook_enabled: false,
      webhook_url: "",
      is_active: true,
    }]);
  };

  const removeStructuredOutput = (outputId: string) => {
    if (outputId.startsWith("temp")) {
      setStructuredOutputs(structuredOutputs.filter(o => o.id !== outputId));
    } else {
      deleteStructuredOutputMutation.mutate(outputId);
    }
  };

  const updateStructuredOutput = (outputId: string, updates: any) => {
    setStructuredOutputs(structuredOutputs.map(o =>
      o.id === outputId ? { ...o, ...updates } : o
    ));
  };

  const saveStructuredOutput = (output: any) => {
    if (!isNewAgent) {
      saveStructuredOutputMutation.mutate(output);
    }
  };

  // Analysis config mutations (table may not exist yet)
  const saveAnalysisConfigMutation = useMutation({
    mutationFn: async () => {
      const { data: existing } = await supabase
        .from("analysis_config" as any)
        .select("id")
        .eq("agent_id", id)
        .single();

      if (existing) {
        const { error } = await supabase
          .from("analysis_config" as any)
          .update(analysisConfig)
          .eq("agent_id", id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("analysis_config" as any)
          .insert([{ ...analysisConfig, agent_id: id }]);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["analysis_config", id] });
      toast({ title: "Analysis Config Saved", description: "Analysis settings have been updated." });
    },
  });

  // Advanced settings mutations
  const saveAdvancedSettingsMutation = useMutation({
    mutationFn: async () => {
      const { data: existing } = await supabase
        .from("agent_advanced_settings")
        .select("id")
        .eq("agent_id", id)
        .single();

      if (existing) {
        const { error } = await supabase
          .from("agent_advanced_settings")
          .update(advancedSettings)
          .eq("agent_id", id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("agent_advanced_settings")
          .insert([{ ...advancedSettings, agent_id: id }]);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["agent_advanced_settings", id] });
      toast({ title: "Advanced Settings Saved", description: "Advanced settings have been updated." });
    },
  });

  if (!isNewAgent && isAgentError) {
    return (
      <div className="p-8 flex flex-col items-center justify-center gap-3">
        <p className="text-muted-foreground text-sm text-center">
          Couldn’t load this agent. {agentError instanceof Error ? agentError.message : ""}
        </p>
        <div className="flex items-center gap-2">
          <Button onClick={() => refetchAgent()} size="sm">Retry</Button>
          <Button variant="ghost" size="sm" onClick={() => navigate("/admin/agents")}>Back to Agents</Button>
        </div>
      </div>
    );
  }

  // Wait for agent data OR for auth roles to settle (prevents blank-shell first render)
  if ((isLoading && !isNewAgent) || !rolesSettled) {
    return (
      <div className="p-8 flex items-center justify-center">
        <p className="text-muted-foreground">Loading agent...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Sticky Live Preview Section - Compact */}
      <div className="sticky top-0 z-40 bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="max-w-6xl mx-auto px-3 md:px-2 py-2">
          {/* Header Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={() => navigate("/admin/agents")}>
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <div className="min-w-0">
                <h1 className="text-sm font-bold truncate">{isNewAgent ? "Create Agent" : `Edit ${agent.name || "Agent"}`}</h1>
                <p className="text-[10px] text-muted-foreground hidden sm:block">Live preview updates as you configure</p>
              </div>
            </div>
            <div className="flex gap-1 items-center flex-wrap justify-end">
              {/* Theme Toggle */}
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              >
                <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
              </Button>
              {!isNewAgent && (
                <>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="h-7 text-xs px-2 border-[#22C55E]/40 hover:border-[#22C55E] hover:bg-[#22C55E]/10 hover:text-[#22C55E]" 
                    onClick={() => navigate(`/admin/agents/${id}/analytics`)}
                  >
                    <BarChart3 className="h-3 w-3 sm:mr-1" /><span className="hidden sm:inline">Analytics</span>
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="h-7 text-xs px-2 border-[#9933FF]/40 hover:border-[#9933FF] hover:bg-[#9933FF]/10 hover:text-[#CC33FF]" 
                    onClick={handleDuplicateClick}
                    disabled={duplicateAgentMutation.isPending}
                  >
                    <Copy className="h-3 w-3 sm:mr-1" /><span className="hidden sm:inline">{duplicateAgentMutation.isPending ? "..." : "Duplicate"}</span>
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="h-7 text-xs px-2 border-[#00BFFF]/40 hover:border-[#00BFFF] hover:bg-[#00BFFF]/10 hover:text-[#00BFFF]" 
                    onClick={() => navigate(`/admin/agents/${id}/embed`)}
                  >
                    <CodeIcon className="h-3 w-3 sm:mr-1" /><span className="hidden sm:inline">Embed</span>
                  </Button>
                </>
              )}
              <Button 
                onClick={handleSave} 
                size="sm" 
                className="h-7 text-xs px-3 text-white font-medium"
                style={{
                  background: 'linear-gradient(90deg, #F97316, #EAB308, #22C55E, #3B82F6, #8B5CF6, #EC4899)',
                  boxShadow: '0 4px 15px rgba(139, 92, 246, 0.4)',
                }}
                disabled={saveAgentMutation.isPending}
              >
                <Save className="h-3 w-3 sm:mr-1" /><span className="hidden sm:inline">{saveAgentMutation.isPending ? "..." : "Save"}</span>
              </Button>
            </div>
          </div>
          
          {/* Live Preview */}
          <AgentConfiguratorPreview 
            agent={agent} 
            contextFields={contextFields} 
          />
        </div>
      </div>

      {/* Configuration Controls Section - With Client/Admin View Toggle */}
      <div className="max-w-6xl mx-auto px-3 md:px-2 py-2">
        {/* View Mode Toggle for Admins */}
        {isAdmin && (
          <div className="flex items-center justify-end mb-3">
            <div className="flex items-center gap-3 px-3 py-2 rounded-lg glass-card">
              <div className="flex items-center gap-2">
                {viewMode === 'client' ? (
                  <Eye className="w-4 h-4 text-primary" />
                ) : (
                  <EyeOff className="w-4 h-4 text-muted-foreground" />
                )}
                <span className="text-sm font-medium">
                  {viewMode === 'client' ? 'Client View' : 'Admin View'}
                </span>
              </div>
              <Switch
                checked={viewMode === 'admin'}
                onCheckedChange={(checked) => setViewMode(checked ? 'admin' : 'client')}
              />
            </div>
          </div>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <div className="overflow-x-auto -mx-3 px-3 md:mx-0 md:px-0">
          <TabsList className="glass-card mb-2 p-0.5 flex w-max md:w-full md:flex-wrap h-auto gap-0.5">
            {/* Client View - single dashboard tab */}
            {viewMode === 'client' ? (
              <>
                <TabsTrigger value="dashboard" className="text-xs px-3 py-1.5 h-8 data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-accent data-[state=active]:text-primary-foreground">
                  <Bot className="mr-1.5 h-3.5 w-3.5" />Dashboard
                </TabsTrigger>
                <TabsTrigger value="intelligence" className="text-xs px-3 py-1.5 h-8 data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-accent data-[state=active]:text-primary-foreground">
                  <Brain className="mr-1.5 h-3.5 w-3.5" />Intelligence
                </TabsTrigger>
              </>
            ) : (
              <>
                {/* Admin View - All tabs */}
                <TabsTrigger value="colors" className="text-xs px-2 py-1 h-7 data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-accent data-[state=active]:text-primary-foreground">Colors</TabsTrigger>
                <TabsTrigger value="avatar" className="text-xs px-2 py-1 h-7 data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-accent data-[state=active]:text-primary-foreground">Avatar</TabsTrigger>
                <TabsTrigger value="info" className="text-xs px-2 py-1 h-7 data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-accent data-[state=active]:text-primary-foreground">Info</TabsTrigger>
                <TabsTrigger value="personality" className="text-xs px-2 py-1 h-7 data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-accent data-[state=active]:text-primary-foreground"><Sparkles className="mr-1 h-3 w-3 hidden sm:inline" />Personality</TabsTrigger>
                <TabsTrigger value="voice" className="text-xs px-2 py-1 h-7 data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-accent data-[state=active]:text-primary-foreground"><Mic className="mr-1 h-3 w-3 hidden sm:inline" />Voice</TabsTrigger>
                <TabsTrigger value="phone" className="text-xs px-2 py-1 h-7 data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-accent data-[state=active]:text-primary-foreground"><Phone className="mr-1 h-3 w-3 hidden sm:inline" />Phone</TabsTrigger>
                <TabsTrigger value="prompt" className="text-xs px-2 py-1 h-7 data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-accent data-[state=active]:text-primary-foreground">Prompt</TabsTrigger>
                <TabsTrigger value="context" className="text-xs px-2 py-1 h-7 data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-accent data-[state=active]:text-primary-foreground">Context</TabsTrigger>
                <TabsTrigger value="intelligence" className="text-xs px-2 py-1 h-7 data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-accent data-[state=active]:text-primary-foreground"><Brain className="mr-1 h-3 w-3 hidden sm:inline" />Intelligence</TabsTrigger>
                <TabsTrigger value="knowledge" className="text-xs px-2 py-1 h-7 data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-accent data-[state=active]:text-primary-foreground">Knowledge</TabsTrigger>
                <TabsTrigger value="tools" className="text-xs px-2 py-1 h-7 data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-accent data-[state=active]:text-primary-foreground"><CodeIcon className="mr-1 h-3 w-3 hidden sm:inline" />Tools</TabsTrigger>
                <TabsTrigger value="outputs" className="text-xs px-2 py-1 h-7 data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-accent data-[state=active]:text-primary-foreground"><BarChart3 className="mr-1 h-3 w-3 hidden sm:inline" />Outputs</TabsTrigger>
                <TabsTrigger value="analysis" className="text-xs px-2 py-1 h-7 data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-accent data-[state=active]:text-primary-foreground"><BarChart3 className="mr-1 h-3 w-3 hidden sm:inline" />Analysis</TabsTrigger>
                <TabsTrigger value="advanced" className="text-xs px-2 py-1 h-7 data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-accent data-[state=active]:text-primary-foreground"><Shield className="mr-1 h-3 w-3 hidden sm:inline" />Advanced</TabsTrigger>
                <TabsTrigger value="client" className="text-xs px-2 py-1 h-7 data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-accent data-[state=active]:text-primary-foreground"><Users className="mr-1 h-3 w-3 hidden sm:inline" />Client</TabsTrigger>
                <TabsTrigger value="ghl" className="text-xs px-2 py-1 h-7 data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-accent data-[state=active]:text-primary-foreground"><Link2 className="mr-1 h-3 w-3 hidden sm:inline" />GHL</TabsTrigger>
              </>
            )}
          </TabsList>
        </div>

        {/* ===== CLIENT VIEW TAB CONTENTS ===== */}
        
        {/* Client Relationship Dashboard */}
        <TabsContent value="dashboard" className="mt-2">
          <ClientRelationshipDashboard
            agentId={agentId || undefined}
            agentName={agent.name || 'Your Agent'}
            avatarUrl={agent.avatar_url}
            primaryColor={agent.primary_color}
            voiceName={agent.voice_name}
            personalityTraits={agent.personality_traits}
            renderConfigurator={(subTab) => {
              if (subTab === 'colors') return (
                <div className="glass-card p-3 space-y-3">
                  <Label className="text-xs text-muted-foreground">Agent Color</Label>
                  <ColorSpectrumSlider value={agent.primary_color} onChange={(color) => { const variants = generateColorVariants(color); setAgent({ ...agent, primary_color: color, secondary_color: variants.secondary, glow_color: variants.glow }); }} />
                </div>
              );
              if (subTab === 'avatar') return (
                <div className="glass-card p-3 space-y-3">
                  <AvatarLibrary selectedAvatar={agent.avatar_url} onSelectAvatar={(url) => setAgent({ ...agent, avatar_url: url })} />
                </div>
              );
              if (subTab === 'personality') return (
                <div className="glass-card p-3">
                  <PersonalityTraitsSelector selectedTraits={agent.personality_traits} onTraitsChange={(traits) => setAgent({ ...agent, personality_traits: traits })} maxTraits={5} />
                </div>
              );
              if (subTab === 'voice') return (
                <div className="glass-card p-3">
                  <VoiceLibrary selectedVoiceId={agent.voice_name} onSelectVoice={(voice) => setAgent({ ...agent, voice_name: voice })} />
                </div>
              );
              return null;
            }}
          />
        </TabsContent>

        {/* ===== ADMIN VIEW TAB CONTENTS (existing) ===== */}

        {/* Info Tab - Compact Inline Layout */}
        <TabsContent value="info" className="mt-2">
          <div className="glass-card p-3 space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <Label htmlFor="name" className="text-xs text-muted-foreground">Name</Label>
                <Input
                  id="name"
                  value={agent.name}
                  onChange={(e) => setAgent({ ...agent, name: e.target.value })}
                  className="glass-input h-8 text-sm mt-0.5"
                />
              </div>
              <div>
                <Label htmlFor="role" className="text-xs text-muted-foreground">Role</Label>
                <Input
                  id="role"
                  value={agent.role}
                  onChange={(e) => setAgent({ ...agent, role: e.target.value })}
                  className="glass-input h-8 text-sm mt-0.5"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="description" className="text-xs text-muted-foreground">Description</Label>
              <Textarea
                id="description"
                value={agent.description}
                onChange={(e) => setAgent({ ...agent, description: e.target.value })}
                className="glass-input text-sm mt-0.5 min-h-[60px]"
              />
            </div>
          </div>
        </TabsContent>

        {/* Avatar Tab - with AI Generator */}
        <TabsContent value="avatar" className="mt-2">
          <div className="glass-card p-3">
            <div className="flex flex-col sm:flex-row items-center gap-3 mb-3">
              <Avatar className="h-16 w-16 border-2 shrink-0" style={{ borderColor: agent.primary_color }}>
                <AvatarImage src={agent.avatar_url} alt={agent.name} />
                <AvatarFallback className="text-sm">{agent.name?.[0] || "A"}</AvatarFallback>
              </Avatar>
              <div className="flex-1 w-full">
                <Label htmlFor="avatar-url" className="text-xs text-muted-foreground">Avatar URL</Label>
                <Input
                  id="avatar-url"
                  value={agent.avatar_url}
                  onChange={(e) => setAgent({ ...agent, avatar_url: e.target.value })}
                  className="glass-input h-8 text-sm mt-0.5"
                  placeholder="URL or generate below"
                />
              </div>
            </div>
            
            {/* AI Avatar Generator */}
            <AvatarGenerator
              onAvatarGenerated={(url) => setAgent({ ...agent, avatar_url: url })}
            />
            
            {/* Divider */}
            <div className="flex items-center gap-3 my-3">
              <div className="flex-1 h-px bg-border" />
              <span className="text-xs text-muted-foreground">or choose from library</span>
              <div className="flex-1 h-px bg-border" />
            </div>
            
            <AvatarLibrary
              selectedAvatar={agent.avatar_url}
              onSelectAvatar={(url) => setAgent({ ...agent, avatar_url: url })}
              isUploading={isUploadingAvatar}
              onUploadFile={async (file) => {
                if (file.size > 5 * 1024 * 1024) {
                  toast({ title: "File too large", description: "Max 5MB.", variant: "destructive" });
                  return;
                }
                setIsUploadingAvatar(true);
                try {
                  const fileExt = file.name.split('.').pop();
                  const fileName = `${id || 'new'}-${Date.now()}.${fileExt}`;
                  const { data, error } = await supabase.storage.from('agent-avatars').upload(fileName, file, { cacheControl: '3600', upsert: true });
                  if (error) throw error;
                  const { data: urlData } = supabase.storage.from('agent-avatars').getPublicUrl(data.path);
                  setAgent({ ...agent, avatar_url: urlData.publicUrl });
                  toast({ title: "Avatar uploaded", description: "Success!" });
                } catch (error: any) {
                  toast({ title: "Upload failed", description: error.message, variant: "destructive" });
                } finally {
                  setIsUploadingAvatar(false);
                }
              }}
            />
          </div>
        </TabsContent>

        {/* Colors Tab - Beautiful Spectrum Slider */}
        <TabsContent value="colors" className="mt-2">
          <div className="glass-card p-4">
            <div className="mb-3">
              <h3 className="text-sm font-medium mb-1">Brand Color</h3>
              <p className="text-xs text-muted-foreground">Slide to select — automatically optimized for light and dark modes</p>
            </div>
            <ColorSpectrumSlider
              value={agent.primary_color}
              onChange={(color, variants) => {
                setAgent({ 
                  ...agent, 
                  primary_color: variants.primary, 
                  secondary_color: variants.secondary, 
                  glow_color: variants.glow 
                });
              }}
            />
          </div>
        </TabsContent>

        {/* Personality Tab */}
        <TabsContent value="personality" className="mt-2">
          <div className="glass-card p-3">
            <PersonalityTraitsSelector
              selectedTraits={agent.personality_traits}
              onTraitsChange={(traits) => setAgent({ ...agent, personality_traits: traits })}
              agentColor={agent.primary_color}
              maxTraits={6}
            />
          </div>
          
          {/* Behavior Profile Selector */}
          <div className="glass-card p-3 mt-3">
            <div className="flex items-center gap-2 mb-2">
              <Brain className="h-4 w-4 text-muted-foreground" />
              <h4 className="text-sm font-medium">Behavior Profile</h4>
            </div>
            <p className="text-xs text-muted-foreground mb-3">
              Behavior profiles control how the agent uses tools (like update_context) during conversations. 
              This replaces hard-coded behavior with data-driven instructions.
            </p>
            <Select
              value={agent.behavior_profile_id || "none"}
              onValueChange={(value) => setAgent({ 
                ...agent, 
                behavior_profile_id: value === "none" ? null : value 
              })}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select a behavior profile..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">
                  <span className="text-muted-foreground">No behavior profile (minimal fallback)</span>
                </SelectItem>
                {behaviorProfiles.map((profile) => (
                  <SelectItem key={profile.id} value={profile.id}>
                    <div className="flex flex-col">
                      <span>{profile.name}</span>
                      {profile.description && (
                        <span className="text-xs text-muted-foreground">{profile.description}</span>
                      )}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {agent.behavior_profile_id && (
              <p className="text-xs text-emerald-500 mt-2">
                ✓ Agent will use data-driven tool behavior from this profile
              </p>
            )}
          </div>
        </TabsContent>

        {/* System Prompt Tab - Compact */}
        <TabsContent value="prompt" className="mt-2">
          <div className="glass-card p-2">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground">System Prompt</span>
              <Button
                variant="outline"
                size="sm"
                className="h-6 text-xs px-2 gap-1"
                onClick={() => setIsPromptFullscreen(true)}
              >
                <Maximize2 className="h-3 w-3" />
                Expand
              </Button>
            </div>

            {promptDraft && promptDraft.value !== agent.system_prompt && (
              <div className="mb-2 rounded-md border border-border/60 bg-muted/20 p-2">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="text-xs">
                    <div className="font-medium">Unsaved local draft found</div>
                    <div className="text-muted-foreground">
                      Saved locally {promptDraft.savedAt ? new Date(promptDraft.savedAt).toLocaleString() : "recently"}. Restore it to avoid losing edits.
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        setAgent({ ...agent, system_prompt: promptDraft.value });
                        setPromptDraft(null);
                      }}
                    >
                      Restore draft
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (promptDraftStorageKey) {
                          try {
                            localStorage.removeItem(promptDraftStorageKey);
                          } catch {
                            // ignore
                          }
                        }
                        setPromptDraft(null);
                      }}
                    >
                      Discard
                    </Button>
                  </div>
                </div>
              </div>
            )}

            <Textarea
              id="system-prompt"
              value={agent.system_prompt}
              onChange={(e) => setAgent({ ...agent, system_prompt: e.target.value })}
              className="glass-input min-h-[150px] font-mono text-xs"
              placeholder="Define agent behavior..."
            />
          </div>

          {/* Fullscreen System Prompt Editor */}
          <Dialog open={isPromptFullscreen} onOpenChange={setIsPromptFullscreen}>
            <DialogContent className="max-w-[95vw] w-[95vw] h-[90vh] flex flex-col">
              <DialogHeader>
                <DialogTitle>System Prompt - {agent.name || "New Agent"}</DialogTitle>
              </DialogHeader>
              <Textarea
                value={agent.system_prompt}
                onChange={(e) => setAgent({ ...agent, system_prompt: e.target.value })}
                className="flex-1 font-mono text-sm resize-none"
                placeholder="Define agent behavior..."
              />
            </DialogContent>
          </Dialog>
        </TabsContent>

        {/* Context Fields Tab - With Template Selector */}
        <TabsContent value="context" className="mt-2">
          <div className="glass-card p-2">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground">Context Fields</span>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className="h-6 text-xs px-2 gap-1">
                    <Plus className="h-3 w-3" />
                    Add Field
                    <ChevronDown className="h-3 w-3" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-80 p-0 max-h-[400px] overflow-hidden flex flex-col" align="end">
                  <div className="p-2 border-b sticky top-0 bg-background z-10">
                    <Input
                      placeholder="Search fields..."
                      value={fieldSearchQuery}
                      onChange={(e) => setFieldSearchQuery(e.target.value)}
                      className="h-7 text-xs"
                    />
                  </div>
                  <div className="overflow-y-auto flex-1">
                    {(() => {
                      const query = fieldSearchQuery.toLowerCase();
                      const filteredCommon = COMMON_CONTEXT_FIELDS.filter(t => 
                        t.label.toLowerCase().includes(query) || t.key.toLowerCase().includes(query)
                      );
                      const filteredCategories = CONTEXT_FIELD_CATEGORIES
                        .filter(c => c !== 'System')
                        .map(category => ({
                          category,
                          templates: getTemplatesByCategory(category).filter(t =>
                            t.label.toLowerCase().includes(query) || t.key.toLowerCase().includes(query)
                          )
                        }))
                        .filter(c => c.templates.length > 0);

                      if (filteredCommon.length === 0 && filteredCategories.length === 0) {
                        return (
                          <div className="p-4 text-center text-xs text-muted-foreground">
                            No fields match "{fieldSearchQuery}"
                          </div>
                        );
                      }

                      return (
                        <>
                          {filteredCommon.length > 0 && (
                            <>
                              <div className="p-2 border-b bg-muted/50">
                                <p className="text-xs font-medium">Common Fields</p>
                              </div>
                              <div className="p-1">
                                {filteredCommon.map((template) => (
                                  <button
                                    key={template.key}
                                    onClick={() => addContextFieldFromTemplate(template)}
                                    className="w-full text-left px-2 py-1.5 text-xs rounded hover:bg-primary/10 flex justify-between items-center"
                                  >
                                    <span>{template.label}</span>
                                    <span className="text-muted-foreground text-[10px]">{template.key}</span>
                                  </button>
                                ))}
                              </div>
                            </>
                          )}
                          
                          {filteredCategories.map(({ category, templates }) => (
                            <div key={category}>
                              <div className="p-2 border-t bg-muted/50">
                                <p className="text-xs font-medium">{category}</p>
                              </div>
                              <div className="p-1">
                                {templates.map((template) => (
                                  <button
                                    key={template.key}
                                    onClick={() => addContextFieldFromTemplate(template)}
                                    className="w-full text-left px-2 py-1.5 text-xs rounded hover:bg-primary/10 flex justify-between items-center"
                                  >
                                    <span>{template.label}</span>
                                    <span className="text-muted-foreground text-[10px]">{template.key}</span>
                                  </button>
                                ))}
                              </div>
                            </div>
                          ))}
                        </>
                      );
                    })()}
                  </div>
                  
                  <div className="p-2 border-t sticky bottom-0 bg-background">
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="w-full h-7 text-xs"
                      onClick={() => addContextField()}
                    >
                      <Plus className="h-3 w-3 mr-1" />
                      Add Custom Field
                    </Button>
                  </div>
                </PopoverContent>
              </Popover>
            </div>
            
            <div className="space-y-1 max-h-[140px] overflow-y-auto">
              {contextFields.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-4">
                  No context fields. Click "Add Field" to select from templates.
                </p>
              ) : (
                contextFields.map((field) => (
                  <div key={field.id} className="flex items-center gap-1 p-1 rounded bg-muted/30">
                    <Input
                      placeholder="key"
                      value={field.field_key}
                      onChange={(e) => updateContextField(field.id, { field_key: e.target.value })}
                      onBlur={() => saveContextField(field)}
                      className="glass-input h-6 text-xs flex-1"
                    />
                    <Input
                      placeholder="label"
                      value={field.field_label}
                      onChange={(e) => updateContextField(field.id, { field_label: e.target.value })}
                      onBlur={() => saveContextField(field)}
                      className="glass-input h-6 text-xs flex-1"
                    />
                    <Button variant="ghost" size="icon" onClick={() => removeContextField(field.id)} className="h-6 w-6 text-destructive">
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                ))
              )}
            </div>
          </div>
        </TabsContent>

        {/* Knowledge Base Tab - Enhanced */}
        <TabsContent value="knowledge" className="mt-2">
          <div className="glass-card p-2">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Knowledge Docs</span>
                <span className="text-[10px] text-muted-foreground/70">({knowledgeDocs.length} items)</span>
              </div>
              <div className="flex gap-1">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-6 text-xs px-2 gap-1"
                  onClick={() => setIsKnowledgeFullscreen(true)}
                >
                  <Maximize2 className="h-3 w-3" />
                  Expand
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-6 text-xs px-2 gap-1"
                      disabled={knowledgeDocs.length === 0}
                    >
                      <Download className="h-3 w-3" />
                      Export
                      <ChevronDown className="h-3 w-3" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => exportKnowledgeDocs('json')} className="gap-2 text-xs">
                      <FileJson className="h-3.5 w-3.5" />
                      Export as JSON
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => exportKnowledgeDocs('csv')} className="gap-2 text-xs">
                      <FileSpreadsheet className="h-3.5 w-3.5" />
                      Export as CSV
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => exportKnowledgeDocs('txt')} className="gap-2 text-xs">
                      <FileText className="h-3.5 w-3.5" />
                      Export as Text
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                <label className="cursor-pointer">
                  <input
                    type="file"
                    accept=".json"
                    onChange={importKnowledgeDocs}
                    className="hidden"
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-6 text-xs px-2 gap-1 pointer-events-none"
                    asChild
                  >
                    <span>
                      <Import className="h-3 w-3" />
                      Import
                    </span>
                  </Button>
                </label>
                {!isNewAgent && id && (
                  <>
                    <KnowledgeUrlScraper agentId={id} onSuccess={() => queryClient.invalidateQueries({ queryKey: ["knowledge_docs", id] })} />
                    <KnowledgeFileUpload agentId={id} onSuccess={() => queryClient.invalidateQueries({ queryKey: ["knowledge_docs", id] })} />
                  </>
                )}
                <Button onClick={addKnowledgeDoc} variant="outline" size="sm" className="h-6 text-xs px-2">
                  <Plus className="mr-1 h-3 w-3" />Manual
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="h-6 text-xs px-2 border-purple-500/50 hover:border-purple-500" 
                  onClick={() => navigate("/admin/knowledge-review")}
                >
                  <Brain className="mr-1 h-3 w-3 text-purple-500" />AI Review
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-6 text-xs px-2 gap-1 text-destructive border-destructive/50 hover:border-destructive hover:bg-destructive/10"
                  onClick={() => setShowClearConfirm(true)}
                  disabled={knowledgeDocs.length === 0}
                >
                  <Trash2 className="h-3 w-3" />
                  Clear All
                </Button>
              </div>
            </div>
            
            {/* Clear All Confirmation */}
            {showClearConfirm && (
              <div className="mb-2 p-3 rounded-lg border border-destructive/50 bg-destructive/10">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-destructive flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-xs font-medium text-destructive">Clear all knowledge docs?</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      This will permanently delete {knowledgeDocs.length} document{knowledgeDocs.length !== 1 ? 's' : ''}. This action cannot be undone.
                    </p>
                    <div className="flex gap-2 mt-2">
                      <Button
                        variant="destructive"
                        size="sm"
                        className="h-6 text-xs px-3"
                        onClick={clearAllKnowledgeDocs}
                      >
                        Yes, Clear All
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-6 text-xs px-3"
                        onClick={() => setShowClearConfirm(false)}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            )}
            <div className="space-y-1 max-h-[140px] overflow-y-auto">
              {knowledgeDocs.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-4">
                  No knowledge docs. Add via URL scraping, file upload, or manually.
                </p>
              ) : (
                knowledgeDocs.map((doc) => (
                  <div key={doc.id} className="p-1 rounded bg-muted/30">
                    <div className="flex items-center gap-1 mb-1">
                      <Input
                        placeholder="Title"
                        value={doc.title}
                        onChange={(e) => updateKnowledgeDoc(doc.id, { title: e.target.value })}
                        onBlur={() => saveKnowledgeDoc(doc)}
                        className="glass-input h-6 text-xs flex-1"
                      />
                      {doc.source_url && (
                        <span className="text-[10px] text-blue-500 px-1">URL</span>
                      )}
                      {doc.file_url && (
                        <span className="text-[10px] text-green-500 px-1">File</span>
                      )}
                      <Button variant="ghost" size="icon" onClick={() => removeKnowledgeDoc(doc.id)} className="h-6 w-6 text-destructive">
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                    <Textarea
                      placeholder="Content..."
                      value={doc.content || ""}
                      onChange={(e) => updateKnowledgeDoc(doc.id, { content: e.target.value })}
                      onBlur={() => saveKnowledgeDoc(doc)}
                      className="glass-input text-xs min-h-[50px]"
                    />
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Fullscreen Knowledge Docs Viewer */}
          <Dialog open={isKnowledgeFullscreen} onOpenChange={setIsKnowledgeFullscreen}>
            <DialogContent className="max-w-[95vw] w-[95vw] h-[90vh] flex flex-col">
              <DialogHeader>
                <DialogTitle className="flex items-center justify-between">
                  <span>Knowledge Base - {agent.name || "New Agent"} ({knowledgeDocs.length} items)</span>
                  <div className="flex gap-2">
                    {!isNewAgent && id && (
                      <>
                        <KnowledgeUrlScraper agentId={id} onSuccess={() => queryClient.invalidateQueries({ queryKey: ["knowledge_docs", id] })} />
                        <KnowledgeFileUpload agentId={id} onSuccess={() => queryClient.invalidateQueries({ queryKey: ["knowledge_docs", id] })} />
                      </>
                    )}
                    <Button onClick={addKnowledgeDoc} variant="outline" size="sm" className="h-7 text-xs px-2">
                      <Plus className="mr-1 h-3 w-3" />Manual
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 text-xs px-2 gap-1"
                          disabled={knowledgeDocs.length === 0}
                        >
                          <Download className="h-3 w-3" />
                          Export
                          <ChevronDown className="h-3 w-3" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => exportKnowledgeDocs('json')} className="gap-2 text-xs">
                          <FileJson className="h-3.5 w-3.5" />
                          Export as JSON
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => exportKnowledgeDocs('csv')} className="gap-2 text-xs">
                          <FileSpreadsheet className="h-3.5 w-3.5" />
                          Export as CSV
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => exportKnowledgeDocs('txt')} className="gap-2 text-xs">
                          <FileText className="h-3.5 w-3.5" />
                          Export as Text
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                    <label className="cursor-pointer">
                      <input
                        type="file"
                        accept=".json"
                        onChange={importKnowledgeDocs}
                        className="hidden"
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-xs px-2 gap-1 pointer-events-none"
                        asChild
                      >
                        <span>
                          <Import className="h-3 w-3" />
                          Import
                        </span>
                      </Button>
                    </label>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs px-2 gap-1 text-destructive border-destructive/50 hover:border-destructive hover:bg-destructive/10"
                      onClick={() => setShowClearConfirm(true)}
                      disabled={knowledgeDocs.length === 0}
                    >
                      <Trash2 className="h-3 w-3" />
                      Clear All
                    </Button>
                  </div>
                </DialogTitle>
              </DialogHeader>
              
              {/* Clear All Confirmation in Fullscreen */}
              {showClearConfirm && (
                <div className="p-3 rounded-lg border border-destructive/50 bg-destructive/10">
                  <div className="flex items-center gap-3">
                    <AlertTriangle className="h-5 w-5 text-destructive flex-shrink-0" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-destructive">Clear all knowledge docs?</p>
                      <p className="text-xs text-muted-foreground">
                        This will permanently delete {knowledgeDocs.length} document{knowledgeDocs.length !== 1 ? 's' : ''}. This action cannot be undone.
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="destructive"
                        size="sm"
                        className="h-7 text-xs px-3"
                        onClick={clearAllKnowledgeDocs}
                      >
                        Yes, Clear All
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-xs px-3"
                        onClick={() => setShowClearConfirm(false)}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                </div>
              )}
              {/* Search Bar */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by title or content..."
                  value={knowledgeSearchQuery}
                  onChange={(e) => setKnowledgeSearchQuery(e.target.value)}
                  className="pl-9 h-9 text-sm"
                />
                {knowledgeSearchQuery && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7"
                    onClick={() => setKnowledgeSearchQuery("")}
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
              <div className="flex-1 overflow-y-auto space-y-3 pr-2">
                {(() => {
                  const filteredDocs = knowledgeDocs.filter(doc => {
                    if (!knowledgeSearchQuery.trim()) return true;
                    const query = knowledgeSearchQuery.toLowerCase();
                    return (
                      doc.title?.toLowerCase().includes(query) ||
                      doc.content?.toLowerCase().includes(query)
                    );
                  });
                  
                  if (knowledgeDocs.length === 0) {
                    return (
                      <div className="flex items-center justify-center h-full">
                        <p className="text-sm text-muted-foreground">
                          No knowledge docs. Add via URL scraping, file upload, or manually.
                        </p>
                      </div>
                    );
                  }
                  
                  if (filteredDocs.length === 0) {
                    return (
                      <div className="flex items-center justify-center h-full">
                        <p className="text-sm text-muted-foreground">
                          No results found for "{knowledgeSearchQuery}"
                        </p>
                      </div>
                    );
                  }
                  
                  return filteredDocs.map((doc) => (
                    <div key={doc.id} className="p-3 rounded-lg border bg-card">
                      <div className="flex items-center gap-2 mb-2">
                        <Input
                          placeholder="Title"
                          value={doc.title}
                          onChange={(e) => updateKnowledgeDoc(doc.id, { title: e.target.value })}
                          onBlur={() => saveKnowledgeDoc(doc)}
                          className="h-8 text-sm font-medium flex-1"
                        />
                        {doc.source_url && (
                          <a 
                            href={doc.source_url} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-xs text-blue-500 hover:underline flex items-center gap-1"
                          >
                            <Link2 className="h-3 w-3" />
                            Source
                          </a>
                        )}
                        {doc.file_url && (
                          <span className="text-xs text-green-500 px-2 py-0.5 bg-green-500/10 rounded">File</span>
                        )}
                        <span className="text-xs text-muted-foreground">
                          {doc.word_count ? `${doc.word_count} words` : ''}
                        </span>
                        <Button variant="ghost" size="icon" onClick={() => removeKnowledgeDoc(doc.id)} className="h-7 w-7 text-destructive">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <Textarea
                        placeholder="Content..."
                        value={doc.content || ""}
                        onChange={(e) => updateKnowledgeDoc(doc.id, { content: e.target.value })}
                        onBlur={() => saveKnowledgeDoc(doc)}
                        className="text-sm min-h-[120px] resize-y"
                      />
                    </div>
                  ));
                })()}
              </div>
            </DialogContent>
          </Dialog>
        </TabsContent>

        {/* Voice Tab - With First Message Settings */}
        <TabsContent value="voice" className="mt-2 space-y-4">
          {/* First Message Settings - VAPI-style */}
          <div className="glass-card p-3">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-primary" />
                <span className="text-sm font-medium">First Message</span>
              </div>
              <Button onClick={() => saveAdvancedSettingsMutation.mutate()} size="sm" className="h-6 text-xs px-2">
                <Save className="mr-1 h-3 w-3" />Save
              </Button>
            </div>
            
            <div className="space-y-3">
              {/* First Message Mode */}
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">First Message Mode</Label>
                <Select
                  value={advancedSettings.first_message_mode}
                  onValueChange={(v) => setAdvancedSettings({ ...advancedSettings, first_message_mode: v as "assistant_speaks_first" | "user_speaks_first" })}
                >
                  <SelectTrigger className="glass-input h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="assistant_speaks_first">Assistant speaks first</SelectItem>
                    <SelectItem value="user_speaks_first">User speaks first</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              {/* First Message Text */}
              {advancedSettings.first_message_mode === "assistant_speaks_first" && (
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">First Message</Label>
                  <Textarea
                    value={advancedSettings.first_message || ""}
                    onChange={(e) => setAdvancedSettings({ ...advancedSettings, first_message: e.target.value || null })}
                    placeholder={`Hi, I'm ${agent.name}! How can I help you today?`}
                    className="glass-input min-h-[60px] text-xs"
                  />
                  <p className="text-[10px] text-muted-foreground">
                    Leave empty for AI-generated greeting based on system prompt.
                  </p>
                </div>
              )}
              
              {/* Barge-in Settings */}
              <div className="flex items-center justify-between pt-2 border-t border-border">
                <div className="flex items-center gap-2">
                  <Switch
                    checked={advancedSettings.barge_in_enabled}
                    onCheckedChange={(c) => setAdvancedSettings({ ...advancedSettings, barge_in_enabled: c })}
                    className="scale-75"
                  />
                  <span className="text-xs">Allow Interruptions</span>
                </div>
                {advancedSettings.barge_in_enabled && (
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-muted-foreground">Grace:</span>
                    <Input
                      type="number"
                      value={advancedSettings.barge_in_grace_ms}
                      onChange={(e) => setAdvancedSettings({ ...advancedSettings, barge_in_grace_ms: parseInt(e.target.value) || 0 })}
                      className="glass-input h-6 w-16 text-xs"
                    />
                    <span className="text-[10px] text-muted-foreground">ms</span>
                  </div>
                )}
              </div>
            </div>
          </div>
          
          {/* Voice Config */}
          <div className="glass-card p-2">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground">Voice Config</span>
              <div className="flex items-center gap-2">
                <Button 
                  variant="outline"
                  size="sm" 
                  className="h-6 text-xs px-2"
                  disabled={isRegeneratingVoicePreview || !agent.voice_name || !advancedSettings.first_message}
                  onClick={async () => {
                    if (!agentId) return;
                    setIsRegeneratingVoicePreview(true);
                    try {
                      const { data, error } = await supabase.functions.invoke('batch-generate-voice-previews', {
                        body: { agentId }
                      });
                      if (error) throw error;
                      const result = data?.results?.[0];
                      if (result?.status === 'generated') {
                        toast({ title: "Voice Preview Generated", description: "Preview is now available on /solutions" });
                      } else if (result?.status === 'error') {
                        throw new Error(result.message || 'Generation failed');
                      }
                    } catch (err) {
                      toast({ 
                        title: "Generation Failed", 
                        description: err instanceof Error ? err.message : "Failed to generate voice preview",
                        variant: "destructive"
                      });
                    } finally {
                      setIsRegeneratingVoicePreview(false);
                    }
                  }}
                >
                  {isRegeneratingVoicePreview ? (
                    <>
                      <Mic className="mr-1 h-3 w-3 animate-pulse" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Mic className="mr-1 h-3 w-3" />
                      Regenerate Preview
                    </>
                  )}
                </Button>
                <Button onClick={() => saveVoiceConfigMutation.mutate()} size="sm" className="h-6 text-xs px-2">
                  <Save className="mr-1 h-3 w-3" />Save
                </Button>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-2">
              <Select value={voiceConfig.tts_provider} onValueChange={(v) => setVoiceConfig({ ...voiceConfig, tts_provider: v })}>
                <SelectTrigger className="glass-input h-7 text-xs"><SelectValue placeholder="TTS Provider" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="native_gemini">Native Gemini</SelectItem>
                  <SelectItem value="11labs">ElevenLabs</SelectItem>
                  <SelectItem value="deepgram">Deepgram</SelectItem>
                </SelectContent>
              </Select>
              <Select value={voiceConfig.tts_model} onValueChange={(v) => setVoiceConfig({ ...voiceConfig, tts_model: v })}>
                <SelectTrigger className="glass-input h-7 text-xs"><SelectValue placeholder="Model" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="eleven_turbo_v2_5">Turbo v2.5</SelectItem>
                  <SelectItem value="eleven_multilingual_v2">Multilingual v2</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {voiceConfig.tts_provider === "native_gemini" && (
              <VoiceLibrary selectedVoiceId={agent.voice_name || null} onSelectVoice={(voiceId) => setAgent({ ...agent, voice_name: voiceId })} />
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-2">
              <div>
                <span className="text-[10px] text-muted-foreground">Stability: {voiceConfig.stability.toFixed(1)}</span>
                <Slider value={[voiceConfig.stability]} onValueChange={([v]) => setVoiceConfig({ ...voiceConfig, stability: v })} min={0} max={1} step={0.1} className="mt-0.5" />
              </div>
              <div>
                <span className="text-[10px] text-muted-foreground">Similarity: {voiceConfig.similarity_boost.toFixed(1)}</span>
                <Slider value={[voiceConfig.similarity_boost]} onValueChange={([v]) => setVoiceConfig({ ...voiceConfig, similarity_boost: v })} min={0} max={1} step={0.1} className="mt-0.5" />
              </div>
              <div>
                <span className="text-[10px] text-muted-foreground">Rate: {voiceConfig.speaking_rate.toFixed(1)}</span>
                <Slider value={[voiceConfig.speaking_rate]} onValueChange={([v]) => setVoiceConfig({ ...voiceConfig, speaking_rate: v })} min={0.5} max={2} step={0.1} className="mt-0.5" />
              </div>
            </div>
            <div className="flex items-center gap-4 mt-2">
              <div className="flex items-center gap-1">
                <Switch checked={voiceConfig.filler_words_enabled} onCheckedChange={(checked) => setVoiceConfig({ ...voiceConfig, filler_words_enabled: checked })} className="scale-75" />
                <span className="text-[10px] text-muted-foreground">Fillers</span>
              </div>
              <div className="flex items-center gap-1">
                <Switch checked={voiceConfig.background_audio_enabled} onCheckedChange={(checked) => setVoiceConfig({ ...voiceConfig, background_audio_enabled: checked })} className="scale-75" />
                <span className="text-[10px] text-muted-foreground">BG Audio</span>
              </div>
            </div>
            {(!agent.voice_name || !advancedSettings.first_message) && (
              <p className="text-[10px] text-amber-500 mt-2">
                Set a voice and first message above to enable voice preview generation.
              </p>
            )}
          </div>
          
          {/* Response Latency Controls - VAPI-style */}
          <div className="glass-card p-3">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-primary" />
                <span className="text-sm font-medium">Response Latency</span>
              </div>
              <Button onClick={() => saveAdvancedSettingsMutation.mutate()} size="sm" className="h-6 text-xs px-2">
                <Save className="mr-1 h-3 w-3" />Save
              </Button>
            </div>
            
            <p className="text-xs text-muted-foreground mb-3">
              Time the agent waits after you stop speaking before responding
            </p>
            
            <div className="space-y-3">
              {/* VAD Silence Threshold Slider */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <Label className="text-xs">VAD Silence Threshold</Label>
                  <span className="text-xs font-mono bg-muted px-2 py-0.5 rounded">
                    {advancedSettings.vad_silence_threshold_ms}ms
                  </span>
                </div>
                
                <Slider
                  value={[advancedSettings.vad_silence_threshold_ms]}
                  onValueChange={([value]) => setAdvancedSettings({ ...advancedSettings, vad_silence_threshold_ms: value })}
                  min={400}
                  max={1000}
                  step={50}
                  className="w-full"
                />
                
                <div className="flex justify-between text-[10px] text-muted-foreground">
                  <span>400ms (Fast)</span>
                  <span className="text-primary font-medium">700ms (Default)</span>
                  <span>1000ms (Patient)</span>
                </div>
              </div>
              
              {/* Auto Mode Toggle */}
              <div className="flex items-center justify-between pt-2 border-t border-border">
                <div className="flex items-center gap-2">
                  <Switch
                    checked={advancedSettings.auto_latency_mode}
                    onCheckedChange={(c) => setAdvancedSettings({ ...advancedSettings, auto_latency_mode: c })}
                    className="scale-75"
                  />
                  <div className="flex items-center gap-1">
                    <Zap className="h-3 w-3 text-yellow-500" />
                    <span className="text-xs">Auto Mode</span>
                  </div>
                </div>
                <span className="text-[10px] text-muted-foreground max-w-[180px] text-right">
                  Faster response for complete sentences
                </span>
              </div>
              
              {/* Helper Alert */}
              <Alert className="bg-muted/50 border-muted">
                <AlertDescription className="text-[10px] text-muted-foreground">
                  <strong>Lower</strong> = faster but may cut off mid-sentence. <strong>Higher</strong> = more patient but slower.
                </AlertDescription>
              </Alert>
            </div>
          </div>
        </TabsContent>

        {/* Tools Tab - Compact with expandable items */}
        <TabsContent value="tools" className="mt-2">
          <div className="glass-card p-2">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground">Functions</span>
              <Button onClick={addAgentFunction} variant="outline" size="sm" className="h-6 text-xs px-2">
                <Plus className="mr-1 h-3 w-3" />Add
              </Button>
            </div>
            <div className="space-y-1 max-h-[150px] overflow-y-auto">
              {agentFunctions.map((func) => (
                <Accordion key={func.id} type="single" collapsible>
                  <AccordionItem value="item-1" className="border rounded bg-muted/30">
                    <AccordionTrigger className="px-2 py-1 text-xs hover:no-underline">
                      <div className="flex items-center gap-1">
                        <CodeIcon className="h-3 w-3" />
                        <span>{func.display_name || "New Function"}</span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="px-2 pb-2 text-xs">
                      <div className="space-y-1">
                        <div className="grid grid-cols-2 gap-1">
                          <Input value={func.name} onChange={(e) => updateAgentFunction(func.id, { name: e.target.value })} onBlur={() => saveAgentFunction(func)} className="glass-input h-6 text-xs" placeholder="name" />
                          <Input value={func.display_name} onChange={(e) => updateAgentFunction(func.id, { display_name: e.target.value })} onBlur={() => saveAgentFunction(func)} className="glass-input h-6 text-xs" placeholder="Display" />
                        </div>
                        <Textarea value={func.description} onChange={(e) => updateAgentFunction(func.id, { description: e.target.value })} onBlur={() => saveAgentFunction(func)} className="glass-input text-xs min-h-[40px]" placeholder="Description" />
                        <div className="flex items-center gap-2">
                          <Select value={func.function_type || "webhook"} onValueChange={(v) => { updateAgentFunction(func.id, { function_type: v }); saveAgentFunction({ ...func, function_type: v }); }}>
                            <SelectTrigger className="glass-input h-6 text-xs w-24"><SelectValue /></SelectTrigger>
                            <SelectContent><SelectItem value="webhook">Webhook</SelectItem><SelectItem value="ghl">GHL</SelectItem></SelectContent>
                          </Select>
                          {func.function_type === "webhook" && <Input value={func.webhook_url || ""} onChange={(e) => updateAgentFunction(func.id, { webhook_url: e.target.value })} onBlur={() => saveAgentFunction(func)} className="glass-input h-6 text-xs flex-1" placeholder="URL" />}
                          <Button variant="destructive" size="icon" onClick={() => removeAgentFunction(func.id)} className="h-6 w-6"><Trash2 className="h-3 w-3" /></Button>
                        </div>
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              ))}
            </div>
          </div>
        </TabsContent>

        {/* Structured Outputs Tab - Compact */}
        <TabsContent value="outputs" className="mt-2">
          <div className="glass-card p-2">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground">Outputs</span>
              <Button onClick={addStructuredOutput} variant="outline" size="sm" className="h-6 text-xs px-2">
                <Plus className="mr-1 h-3 w-3" />Add
              </Button>
            </div>
            <div className="space-y-1 max-h-[150px] overflow-y-auto">
              {structuredOutputs.map((output) => (
                <Accordion key={output.id} type="single" collapsible>
                  <AccordionItem value="item-1" className="border rounded bg-muted/30">
                    <AccordionTrigger className="px-2 py-1 text-xs hover:no-underline">
                      <div className="flex items-center gap-1">
                        <BarChart3 className="h-3 w-3" />
                        <span>{output.display_name || "New Output"}</span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="px-2 pb-2 text-xs">
                      <div className="space-y-1">
                        <div className="grid grid-cols-2 gap-1">
                          <Input value={output.name} onChange={(e) => updateStructuredOutput(output.id, { name: e.target.value })} onBlur={() => saveStructuredOutput(output)} className="glass-input h-6 text-xs" placeholder="name" />
                          <Input value={output.display_name} onChange={(e) => updateStructuredOutput(output.id, { display_name: e.target.value })} onBlur={() => saveStructuredOutput(output)} className="glass-input h-6 text-xs" placeholder="Display" />
                        </div>
                        <Textarea value={JSON.stringify(output.output_schema, null, 2)} onChange={(e) => { try { updateStructuredOutput(output.id, { output_schema: JSON.parse(e.target.value) }); } catch {} }} onBlur={() => saveStructuredOutput(output)} className="glass-input text-xs min-h-[50px] font-mono" placeholder='{"field":"type"}' />
                        <div className="flex items-center gap-2">
                          <Switch checked={output.is_active} onCheckedChange={(checked) => { updateStructuredOutput(output.id, { is_active: checked }); saveStructuredOutput({ ...output, is_active: checked }); }} className="scale-75" />
                          <span className="text-[10px]">Active</span>
                          <Button variant="destructive" size="icon" onClick={() => removeStructuredOutput(output.id)} className="h-6 w-6 ml-auto"><Trash2 className="h-3 w-3" /></Button>
                        </div>
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              ))}
            </div>
          </div>
        </TabsContent>

        {/* Analysis Tab - Compact */}
        <TabsContent value="analysis" className="mt-2">
          <div className="glass-card p-2">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground">Analysis</span>
              <Button onClick={() => saveAnalysisConfigMutation.mutate()} size="sm" className="h-6 text-xs px-2">
                <Save className="mr-1 h-3 w-3" />Save
              </Button>
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1">
                  <Switch checked={analysisConfig.summary_enabled} onCheckedChange={(checked) => setAnalysisConfig({ ...analysisConfig, summary_enabled: checked })} className="scale-75" />
                  <span className="text-[10px]">Summary</span>
                </div>
                <div className="flex items-center gap-1">
                  <Switch checked={analysisConfig.success_eval_enabled} onCheckedChange={(checked) => setAnalysisConfig({ ...analysisConfig, success_eval_enabled: checked })} className="scale-75" />
                  <span className="text-[10px]">Success Eval</span>
                </div>
                <div className="flex items-center gap-1">
                  <Switch checked={analysisConfig.sentiment_tracking} onCheckedChange={(checked) => setAnalysisConfig({ ...analysisConfig, sentiment_tracking: checked })} className="scale-75" />
                  <span className="text-[10px]">Sentiment</span>
                </div>
              </div>
              {analysisConfig.summary_enabled && (
                <Textarea value={analysisConfig.summary_prompt} onChange={(e) => setAnalysisConfig({ ...analysisConfig, summary_prompt: e.target.value })} className="glass-input text-xs min-h-[40px]" placeholder="Summary prompt..." />
              )}
              {analysisConfig.success_eval_enabled && (
                <Textarea value={analysisConfig.success_criteria || ""} onChange={(e) => setAnalysisConfig({ ...analysisConfig, success_criteria: e.target.value })} className="glass-input text-xs min-h-[40px]" placeholder="Success criteria..." />
              )}
            </div>
          </div>
        </TabsContent>

        {/* Advanced Tab - Compact */}
        <TabsContent value="advanced" className="mt-2">
          <div className="glass-card p-2">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground">Advanced</span>
              <Button onClick={() => saveAdvancedSettingsMutation.mutate()} size="sm" className="h-6 text-xs px-2">
                <Save className="mr-1 h-3 w-3" />Save
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-2 mb-2">
              <div>
                <span className="text-[10px] text-muted-foreground">Temp: {advancedSettings.temperature}</span>
                <Slider value={[advancedSettings.temperature]} onValueChange={([v]) => setAdvancedSettings({ ...advancedSettings, temperature: v })} min={0} max={2} step={0.1} className="mt-0.5" />
              </div>
              <div>
                <span className="text-[10px] text-muted-foreground">Max Tokens</span>
                <Input type="number" value={advancedSettings.max_tokens} onChange={(e) => setAdvancedSettings({ ...advancedSettings, max_tokens: parseInt(e.target.value) })} className="glass-input h-6 text-xs mt-0.5" />
              </div>
            </div>
            <div className="flex flex-wrap gap-3 mb-2">
              <div className="flex items-center gap-1"><Switch checked={advancedSettings.hipaa_compliant} onCheckedChange={(c) => setAdvancedSettings({ ...advancedSettings, hipaa_compliant: c })} className="scale-75" /><span className="text-[10px]">HIPAA</span></div>
              <div className="flex items-center gap-1"><Switch checked={advancedSettings.audio_recording_enabled} onCheckedChange={(c) => setAdvancedSettings({ ...advancedSettings, audio_recording_enabled: c })} className="scale-75" /><span className="text-[10px]">Audio</span></div>
              <div className="flex items-center gap-1"><Switch checked={advancedSettings.transcript_logging_enabled} onCheckedChange={(c) => setAdvancedSettings({ ...advancedSettings, transcript_logging_enabled: c })} className="scale-75" /><span className="text-[10px]">Transcript</span></div>
              <div className="flex items-center gap-1"><Switch checked={advancedSettings.voicemail_detection_enabled} onCheckedChange={(c) => setAdvancedSettings({ ...advancedSettings, voicemail_detection_enabled: c })} className="scale-75" /><span className="text-[10px]">Voicemail</span></div>
              <div className="flex items-center gap-1"><Switch checked={advancedSettings.sms_enabled} onCheckedChange={(c) => setAdvancedSettings({ ...advancedSettings, sms_enabled: c })} className="scale-75" /><span className="text-[10px]">SMS</span></div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="text-[10px] text-muted-foreground">Max Duration (s)</span>
                <Input type="number" value={advancedSettings.max_call_duration_seconds} onChange={(e) => setAdvancedSettings({ ...advancedSettings, max_call_duration_seconds: parseInt(e.target.value) })} className="glass-input h-6 text-xs mt-0.5" />
              </div>
              <div>
                <span className="text-[10px] text-muted-foreground">Silence (s)</span>
                <Input type="number" value={advancedSettings.silence_timeout_seconds} onChange={(e) => setAdvancedSettings({ ...advancedSettings, silence_timeout_seconds: parseInt(e.target.value) })} className="glass-input h-6 text-xs mt-0.5" />
              </div>
            </div>
          </div>
        </TabsContent>

        {/* Phone Tab */}
        <TabsContent value="phone">
          <PhoneConfigurationTab
            config={agent.phone_routing_config}
            onChange={(config) => setAgent({ ...agent, phone_routing_config: config })}
          />
        </TabsContent>

        {/* GHL Integration Tab */}
        {/* Client Profile Tab */}
        <TabsContent value="client" className="mt-2">
          <div className="glass-card p-4">
            {agentId ? (
              <ClientProfileEditor agentId={agentId} />
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                Save the agent first to manage client profile.
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="ghl" className="mt-2">
          <div className="glass-card p-4">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-medium">GoHighLevel Integration</h3>
                <p className="text-xs text-muted-foreground">Sync call data and contacts with GoHighLevel CRM</p>
              </div>
              <Button 
                variant="outline" 
                size="sm" 
                className="h-7 text-xs"
                onClick={() => navigate(`/admin/agents/${id}/integrations/ghl`)}
              >
                <Link2 className="mr-1 h-3 w-3" />
                Configure Integration
              </Button>
            </div>
            <div className="text-xs text-muted-foreground">
              Configure API credentials, field mappings, pipeline rules, and auto-tagging to automatically sync call data to GoHighLevel.
            </div>
          </div>
        </TabsContent>
      </Tabs>
      </div>

      {/* Duplicate Agent Dialog */}
      <Dialog open={showDuplicateDialog} onOpenChange={setShowDuplicateDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Copy className="h-5 w-5" />
              Duplicate Agent
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <p className="text-sm text-muted-foreground">
              Create a copy of <strong>{agent.name}</strong> with all settings, context fields, and configurations.
            </p>
            <div className="flex items-center justify-between p-3 rounded-lg border bg-muted/30">
              <div className="space-y-0.5">
                <Label htmlFor="include-knowledge" className="text-sm font-medium">
                  Include Knowledge Base
                </Label>
                <p className="text-xs text-muted-foreground">
                  {knowledgeDocs.length > 0 
                    ? `Copy ${knowledgeDocs.length} knowledge doc${knowledgeDocs.length !== 1 ? 's' : ''} to the new agent`
                    : 'No knowledge docs to copy'}
                </p>
              </div>
              <Switch
                id="include-knowledge"
                checked={duplicateIncludeKnowledge}
                onCheckedChange={setDuplicateIncludeKnowledge}
                disabled={knowledgeDocs.length === 0}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowDuplicateDialog(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleDuplicateConfirm}
              disabled={duplicateAgentMutation.isPending}
              className="bg-gradient-to-r from-[#9933FF] to-[#CC33FF] hover:from-[#AA44FF] hover:to-[#DD44FF]"
            >
              {duplicateAgentMutation.isPending ? "Duplicating..." : "Duplicate Agent"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AgentEdit;
