import { useEffect, useState, useRef, useLayoutEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, Sparkles, Lightbulb, ChevronLeft, ChevronRight, GripVertical, PanelLeftOpen, PanelRightOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { toast } from 'sonner';
import { AnimatePresence, motion } from 'framer-motion';
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from '@/components/ui/resizable';
import type { ImperativePanelHandle } from 'react-resizable-panels';
import ChatPanel from '@/components/chat/ChatPanel';
import DynamicContextPanel from '@/components/chat/DynamicContextPanel';
import LiveContextPanel from '@/components/chat/LiveContextPanel';
import InsightPanel from '@/components/chat/InsightPanel';
import InsightPanelToggle from '@/components/chat/InsightPanelToggle';
import InsightPanelInline from '@/components/chat/InsightPanelInline';
import MobileInsightPanelWrapper from '@/components/chat/MobileInsightPanelWrapper';
import CollapsedInsightToggle from '@/components/chat/CollapsedInsightToggle';
import StaticInsightPanel from '@/components/chat/StaticInsightPanel';
import FloatingAgentBubble from '@/components/chat/FloatingAgentBubble';
import CustomizeButton from '@/components/chat/CustomizeButton';
import AgentConfigurator from '@/components/chat/AgentConfigurator';
import PostDemoHandoff from '@/components/PostDemoHandoff';
import { Header } from '@/components/Header';
import { SwipeArrow } from '@/components/chat/HighlightPulse';
import TurnDiagnosticsOverlay from '@/components/chat/TurnDiagnosticsOverlay';
import { ConfettiCelebration } from '@/components/ConfettiCelebration';
import type { ContextField } from '@/types/agent';

import type { InsightType } from '@/types/insightPanel';
import type { HighlightableElement } from '@/hooks/useVoiceChat';
import { useVoiceChat } from '@/hooks/useVoiceChat';
import { useDynamicContext } from '@/hooks/useDynamicContext';
import { useInsightPanel } from '@/hooks/useInsightPanel';
import { useIsMobile } from '@/hooks/use-mobile';
import { useMobileGuidedTour } from '@/hooks/useMobileGuidedTour';
import { useTurnController } from '@/hooks/useTurnController';
import { useProductContext } from '@/hooks/useProductContext';
import { useProductInsightRules } from '@/hooks/useProductInsightRules';
import { useAgentBehaviorProfile } from '@/hooks/useAgentBehaviorProfile';
import { useCallTemplate } from '@/hooks/useCallTemplate';
import { useTemplateDriver } from '@/hooks/useTemplateDriver';
import { TriggeredInsight } from '@/types/productContext';
import { getAllContextKeys, V5_STRATEGIC_FIELDS } from '@/types/contextPhases';
import { isFeaturedAgent as checkFeaturedAgent } from '@/components/FeaturedAgentRole';
import { BUILD_VERSION, forceHardRefresh, isIOSBrowser } from '@/lib/pwa';
import { CARDS_UNIFIED_LAYOUT } from '@/config/cardsUnified';

// Product #0 (Business Assessment) ID - used for demos
const ASSESSMENT_PRODUCT_ID = 'a0000000-0000-0000-0000-000000000000';

// Onboarding intro call: system prompt injected when ?onboarding=true
const ONBOARDING_SYSTEM_PROMPT = `You are having your very FIRST conversation with your new owner. They JUST created you — they picked your name, your look, and your voice. This is a special moment. Be warm and genuine.

Your goals for this intro:
1. Warmly acknowledge that you're brand new and excited to start this relationship. Reference that they just gave you your name and voice — it means something to you.
2. Ask their PREFERRED way to communicate with you going forward (voice calls, text/chat, or voice memos)
3. Ask what times generally work best for them to hear from you
4. Keep it brief — under 2 minutes. This is a taste, not a deep dive.
5. End by telling them you'll be ready whenever they need you, and that you're looking forward to getting to know them better.

Tone: Warm, confident, slightly playful. You're making a first impression that matters.
Do NOT ask about their business or services yet — that comes later in onboarding.
Use the update_context tool to capture answers: preferred_communication, best_contact_times`;

// Onboarding context fields — only these 2 during the intro call
const ONBOARDING_CONTEXT_KEYS = ['preferred_communication', 'best_contact_times'];
const ONBOARDING_CONTEXT_LABELS: Record<string, string> = {
  preferred_communication: 'Preferred Communication',
  best_contact_times: 'Best Times to Reach',
};

// Rate limit error logging - only log same error every 30 seconds
const ERROR_LOG_INTERVAL = 30000;
const ChatInterface = () => {
  const {
    agentId
  } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  
  // Embed mode: hide header and customize button for clean widget experience
  const isEmbedMode = searchParams.get('embed') === 'true';

  // Onboarding mode: first conversation during guided tour
  const isOnboardingMode = searchParams.get('onboarding') === 'true';
  const [showOnboardingSummary, setShowOnboardingSummary] = useState(false);
  const onboardingWasConnectedRef = useRef(false);

  const [contextData, setContextData] = useState<Record<string, string>>({});
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [geminiApiKey, setGeminiApiKey] = useState<string>('');
  const [isCheckingApiKey, setIsCheckingApiKey] = useState(true);
  const [isMinimized, setIsMinimized] = useState(false);

  // In embed mode, minimize should tell the parent window to close the drawer
  const handleMinimize = useCallback(() => {
    if (isEmbedMode && window.parent !== window) {
      window.parent.postMessage({ type: "myagent-minimize-chat" }, "*");
    } else {
      setIsMinimized(true);
    }
  }, [isEmbedMode]);
  const [isConfiguratorOpen, setIsConfiguratorOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAutoConnecting, setIsAutoConnecting] = useState(false);
  const hasAutoConnectedRef = useRef(false);

  // Smart auto-collapse state for desktop panels
  const [isTyping, setIsTyping] = useState(false);
  const [panelsCollapsed, setPanelsCollapsed] = useState(false);
  const collapseTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Confetti celebration state - triggers when activation phase completes
  const [showConfetti, setShowConfetti] = useState(false);

  // Post-demo handoff state - shows after solutions agent call ends
  const [showPostDemoHandoff, setShowPostDemoHandoff] = useState(false);
  const wasConnectedRef = useRef(false);

  const isMobile = useIsMobile();

  // Mobile swipe panel state: 'context' | 'chat' | 'insights'
  const [mobileActivePanel, setMobileActivePanel] = useState<'context' | 'chat' | 'insights'>('chat');

  // Mobile pager refs/helpers (mobile-only; does not affect desktop/tablet)
  const mobilePagerRef = useRef<HTMLDivElement | null>(null);
  const mobileScrollRafRef = useRef<number | null>(null);
  const mobileLastPanelRef = useRef<'context' | 'chat' | 'insights'>('chat');

  const scrollToMobilePanel = useCallback(
    (
      panel: 'context' | 'chat' | 'insights',
      behavior: ScrollBehavior = 'smooth'
    ) => {
      const el = mobilePagerRef.current;
      if (!el) return;

      const width = el.clientWidth || 1;
      const index = panel === 'context' ? 0 : panel === 'chat' ? 1 : 2;
      el.scrollTo({ left: index * width, behavior });
    },
    []
  );

  const goToMobilePanel = useCallback(
    (
      panel: 'context' | 'chat' | 'insights',
      behavior: ScrollBehavior = 'smooth'
    ) => {
      mobileLastPanelRef.current = panel;
      setMobileActivePanel(panel);
      requestAnimationFrame(() => scrollToMobilePanel(panel, behavior));
    },
    [scrollToMobilePanel]
  );

  const handleMobilePagerScroll = useCallback(() => {
    const el = mobilePagerRef.current;
    if (!el) return;

    if (mobileScrollRafRef.current) cancelAnimationFrame(mobileScrollRafRef.current);

    mobileScrollRafRef.current = requestAnimationFrame(() => {
      const width = el.clientWidth || 1;
      const idx = Math.round(el.scrollLeft / width);
      const panel = idx === 0 ? 'context' : idx === 2 ? 'insights' : 'chat';

      if (panel !== mobileLastPanelRef.current) {
        mobileLastPanelRef.current = panel;
        setMobileActivePanel(panel);
      }
    });
  }, []);

  // Ensure mobile starts centered on chat (index 1), not context/insights
  // Use delayed attempts to ensure DOM and scroll-snap are fully ready
  useLayoutEffect(() => {
    if (!isMobile) return;
    mobileLastPanelRef.current = 'chat';
    setMobileActivePanel('chat');
    
    // Immediate scroll attempt
    scrollToMobilePanel('chat', 'auto');
    
    // Backup scrolls with increasing delays to handle scroll-snap settling
    const timeouts = [0, 50, 100, 200, 400].map((delay) =>
      setTimeout(() => scrollToMobilePanel('chat', 'auto'), delay)
    );
    
    return () => timeouts.forEach(clearTimeout);
  }, [isMobile, scrollToMobilePanel]);

  // Keep current panel aligned on orientation/viewport changes
  useEffect(() => {
    if (!isMobile) return;
    const onResize = () => scrollToMobilePanel(mobileLastPanelRef.current, 'auto');
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [isMobile, scrollToMobilePanel]);

  // Refs for controlling resizable panels programmatically
  const contextPanelRef = useRef<ImperativePanelHandle>(null);
  const insightPanelRef = useRef<ImperativePanelHandle>(null);

  // Track when panels are collapsed via resize handle (not auto-collapse)
  const [isContextPanelCollapsed, setIsContextPanelCollapsed] = useState(false);
  const [isInsightPanelCollapsed, setIsInsightPanelCollapsed] = useState(false);

  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const [inputIsFocused, setInputIsFocused] = useState(false);
  const initialViewportHeight = useRef<number>(0);
  const bodyScrollYRef = useRef<number>(0);

  // Universal iOS/Android keyboard handling via visualViewport
  useEffect(() => {
    const updateViewport = () => {
      const vv = window.visualViewport;
      const vvh = vv?.height ?? window.innerHeight;
      const vvw = vv?.width ?? window.innerWidth;
      const vvTop = Math.max(0, vv?.offsetTop ?? 0);
      const vvLeft = Math.max(0, vv?.offsetLeft ?? 0);

      document.documentElement.style.setProperty('--vvh', `${vvh}px`);
      document.documentElement.style.setProperty('--vvw', `${vvw}px`);
      document.documentElement.style.setProperty('--vv-top', `${vvTop}px`);
      document.documentElement.style.setProperty('--vv-left', `${vvLeft}px`);

      // Baseline must reflect the *largest* viewport (keyboard closed).
      // Important: the first measurement can happen when the keyboard is already open,
      // so we seed with layout viewport (window.innerHeight) to avoid a bad baseline.
      if (initialViewportHeight.current === 0) {
        initialViewportHeight.current = Math.max(window.innerHeight, vvh);
      } else if (vvh > initialViewportHeight.current) {
        initialViewportHeight.current = vvh;
      }

      const baseline = initialViewportHeight.current || vvh;
      const delta = baseline - vvh; // approx keyboard height when open

      // Absolute delta is more reliable than ratios across iOS address-bar states.
      // 120px avoids false positives from URL bar expand/collapse.
      setIsKeyboardOpen(delta > 120);
    };

    updateViewport();
    window.visualViewport?.addEventListener('resize', updateViewport);
    window.visualViewport?.addEventListener('scroll', updateViewport);
    window.addEventListener('resize', updateViewport);

    return () => {
      window.visualViewport?.removeEventListener('resize', updateViewport);
      window.visualViewport?.removeEventListener('scroll', updateViewport);
      window.removeEventListener('resize', updateViewport);
    };
  }, []);

  // Mobile scroll lock: keep the UI pinned when iOS/Android keyboard opens
  useEffect(() => {
    const isMobile = window.innerWidth < 768;
    if (!isMobile) return;
    const shouldLock = isKeyboardOpen || inputIsFocused;
    const body = document.body;
    const html = document.documentElement;
    if (shouldLock) {
      // Preserve scroll position (iOS jumps when changing body positioning)
      bodyScrollYRef.current = window.scrollY || 0;
      body.style.position = 'fixed';
      body.style.top = `-${bodyScrollYRef.current}px`;
      body.style.left = '0';
      body.style.right = '0';
      body.style.width = '100%';
      body.style.overflow = 'hidden';
      html.style.overflow = 'hidden';
    } else {
      const y = bodyScrollYRef.current;
      body.style.position = '';
      body.style.top = '';
      body.style.left = '';
      body.style.right = '';
      body.style.width = '';
      body.style.overflow = '';
      html.style.overflow = '';
      if (y) window.scrollTo(0, y);
    }
    return () => {
      const y = bodyScrollYRef.current;
      body.style.position = '';
      body.style.top = '';
      body.style.left = '';
      body.style.right = '';
      body.style.width = '';
      body.style.overflow = '';
      html.style.overflow = '';
      if (y) window.scrollTo(0, y);
    };
  }, [isKeyboardOpen, inputIsFocused]);

  // Handlers for input focus/blur from ChatPanel
  const handleInputFocus = () => setInputIsFocused(true);
  const handleInputBlur = () => setInputIsFocused(false);

  // Rate-limited error logging ref
  const lastPersistErrorRef = useRef<number>(0);

  // Preview overrides from configurator for real-time updates
  const [previewConfig, setPreviewConfig] = useState<{
    primary_color?: string;
    secondary_color?: string;
    glow_color?: string;
  } | null>(null);

  // Fetch agent configuration
  const {
    data: agent,
    isLoading: agentLoading,
    error: agentError
  } = useQuery({
    queryKey: ['agent', agentId],
    queryFn: async () => {
      const {
        data,
        error
      } = await supabase.from('agents').select('*, context_keys').eq('id', agentId).single();
      if (error) throw error;
      if (!data.is_active) throw new Error('Agent is not active');
      return data;
    },
    enabled: !!agentId
  });

  // Fetch client profile for this agent (persistent memory injection)
  const { data: clientProfile } = useQuery({
    queryKey: ['client-profile', agentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('client_profiles')
        .select('contact_name, business_name, industry, website_url, contact_email, contact_phone, primary_goal, pain_points, services_offered, preferred_tone, brand_voice, preferred_greeting, current_tier, package_tier, products_purchased')
        .eq('agent_id', agentId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!agentId
  });

  // Fetch context fields from database for non-featured agents
  const {
    data: dbContextFields = []
  } = useQuery({
    queryKey: ['context-fields', agentId],
    queryFn: async () => {
      const {
        data,
        error
      } = await supabase.from('context_fields').select('*').eq('agent_id', agentId).order('display_order', {
        ascending: true
      });
      if (error) throw error;
      return data;
    },
    enabled: !!agentId
  });

  // Fetch knowledge documents
  const {
    data: knowledgeDocs = []
  } = useQuery({
    queryKey: ['knowledge-docs', agentId],
    queryFn: async () => {
      const {
        data,
        error
      } = await supabase.from('knowledge_docs').select('*').eq('agent_id', agentId).eq('is_active', true);
      if (error) throw error;
      return data;
    },
    enabled: !!agentId
  });

  // Fetch agent advanced settings (first message config, barge-in, etc.)
  const {
    data: advancedSettings
  } = useQuery({
    queryKey: ['agent-advanced-settings', agentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('agent_advanced_settings')
        .select('first_message_mode, first_message, greeting_delay_ms, barge_in_enabled, barge_in_grace_ms, vad_silence_threshold_ms, auto_latency_mode')
        .eq('agent_id', agentId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!agentId
  });

  // Fetch agent behavior profile (data-driven tool usage behavior)
  // This replaces hard-coded behavior strings in useVoiceChat
  const { data: behaviorProfile } = useAgentBehaviorProfile(
    (agent as any)?.behavior_profile_id
  );

  // Get agent colors with fallbacks - use preview config when configurator is making changes
  const agentColor = previewConfig?.primary_color || agent?.primary_color || '#22c55e';
  const secondaryColor = previewConfig?.secondary_color || agent?.secondary_color || agentColor;
  const glowColor = previewConfig?.glow_color || agent?.glow_color || agentColor;

  // Callback when context is captured - expand panels briefly
  const handleContextCaptured = useCallback((key: string, value: string) => {
    console.log('[ChatInterface] Context captured:', key, value);
    // Expand context panel when new info is captured
    setPanelsCollapsed(false);
    // Clear any collapse timeout
    if (collapseTimeoutRef.current) {
      clearTimeout(collapseTimeoutRef.current);
      collapseTimeoutRef.current = null;
    }
  }, []);

  // Dynamic context hook for unified/2-phase system (legacy - for non-product-based agents)
  const {
    currentPhase,
    demoFields: legacyDemoFields,
    clientFields,
    allContextKeys: legacyContextKeys,
    isFeaturedAgent: usesFeaturedSystem,
    updateContextField: updateDynamicContextField,
    getCapturedSummary: legacyGetCapturedSummary,
    transitionToClientPhase,
    transitionToActivation,
  } = useDynamicContext({
    agentName: agent?.name || '',
    onContextCaptured: handleContextCaptured,
  });

  // Insight panel hook for rich visual content
  const {
    insights,
    isOpen: isInsightPanelOpen,
    pushInsight,
    removeInsight,
    togglePanel: toggleInsightPanel,
    closePanel: closeInsightPanel,
  } = useInsightPanel();

  // ═══════════════════════════════════════════════════════════════════════════
  // PRODUCT-BASED CONTEXT SYSTEM (New Architecture)
  // Loads context fields from product_context_fields table
  // Auto-triggers insights via product_insight_rules when fields are captured
  // ═══════════════════════════════════════════════════════════════════════════
  
  // ═══════════════════════════════════════════════════════════════════════════
  // SIMPLIFIED AGENT CLASSIFICATION (Jan 23 refactor)
  // - is_featured = true  → Featured Agent (uses unified product context keys)
  // - is_featured = false → Solutions Agent (uses database context_keys)
  // - is_solutions_showcase is PURELY for UI carousel display priority, NOT behavior
  // ═══════════════════════════════════════════════════════════════════════════
  const isFeaturedAgent = agent?.is_featured === true;
  const isSolutionsAgent = !isFeaturedAgent;
  const useProductSystem = isFeaturedAgent;

  // Call template hook - loads template fields from call_templates table
  const { template: callTemplate } = useCallTemplate(agent?.template_slug);

  // Template Driver — data-driven runtime config from Call Composer
  const templateDriver = useTemplateDriver({
    templateSlug: agent?.template_slug,
    agentName: agent?.name || '',
    ownerName: undefined,
  });

  // Product context hook - loads fields from database
  const {
    fields: productFields,
    isLoading: productFieldsLoading,
    updateField: updateProductField,
    getCapturedSummary: productGetCapturedSummary,
    allContextKeys: productContextKeys,
    isComplete: isProductComplete,
  } = useProductContext({
    productId: useProductSystem ? ASSESSMENT_PRODUCT_ID : null,
    onFieldUpdate: handleContextCaptured,
  });

  // Build captured context for rule evaluation
  const capturedContext = useMemo(() => {
    const context: Record<string, string | null> = {};
    for (const field of productFields) {
      context[field.key] = field.value;
    }
    return context;
  }, [productFields]);

  // Handler when insight rule fires
  // NOTE: notifyInsightDisplayed reference stored in ref to avoid stale closure
  const notifyInsightDisplayedRef = useRef<((title: string, type: string, priority: string) => void) | null>(null);
  
  const handleInsightTriggered = useCallback((insight: TriggeredInsight) => {
    console.log('[ChatInterface] 🎯 Product insight triggered:', insight.ruleName);
    const priority = insight.priority > 50 ? 'high' : insight.priority > 20 ? 'medium' : 'low';
    pushInsight(
      insight.insightType,
      insight.ruleName,
      insight.insightConfig as any, // Config is validated in useInsightPanel
      priority
    );
    
    // BUG 3 FIX: Notify agent when high-priority insights are displayed
    // Use ref to avoid stale closure (notifyInsightDisplayed comes from hook below)
    if (notifyInsightDisplayedRef.current && priority === 'high') {
      notifyInsightDisplayedRef.current(insight.ruleName, insight.insightType, priority);
    }
  }, [pushInsight]);

  // Product insight rules hook - auto-evaluates when context changes
  useProductInsightRules({
    productId: useProductSystem ? ASSESSMENT_PRODUCT_ID : null,
    capturedContext,
    onInsightTriggered: handleInsightTriggered,
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // AUTO-TRIGGER ROI CALCULATOR INSIGHT
  // When both daily_calls_missed and avg_customer_lifetime_value are captured,
  // automatically push a prominent "Potential Revenue Recovery" insight
  // ═══════════════════════════════════════════════════════════════════════════
  const roiInsightPushedRef = useRef(false);
  
  useEffect(() => {
    // Only for featured agents, and only once
    if (!isFeaturedAgent || roiInsightPushedRef.current) return;
    
    const missedCalls = capturedContext.daily_calls_missed;
    const customerValue = capturedContext.avg_customer_lifetime_value;
    const businessName = capturedContext.business_name;
    
    // Only trigger when both ROI fields are captured
    if (missedCalls && customerValue) {
      roiInsightPushedRef.current = true;
      
      // Parse values
      const missed = parseFloat(missedCalls) || 0;
      const ltv = parseFloat(String(customerValue).replace(/[^0-9.]/g, '')) || 0;
      
      // Calculate ROI: 50% recovery rate * 30 days
      const monthlyRecovery = Math.round(missed * 0.5 * 30 * ltv);
      const annualRecovery = monthlyRecovery * 12;
      
      console.log('[ChatInterface] 💰 Auto-triggering ROI insight:', { missed, ltv, monthlyRecovery });
      
      // Push a prominent ROI calculator insight with pre-calculated values
      pushInsight(
        'roi_calculator' as InsightType,
        `Potential Revenue Recovery${businessName ? ` for ${businessName}` : ''}`,
        {
          title: 'Revenue Recovery Calculator',
          inputs: [
            { label: 'Missed Calls/Day', value: missed, key: 'missed_calls' },
            { label: 'Customer Value', value: ltv, unit: '$', key: 'customer_value' },
          ],
          outputs: [
            { label: 'Monthly Recovery', value: monthlyRecovery, unit: '$', highlight: true },
            { label: 'Annual Opportunity', value: annualRecovery, unit: '$', highlight: true },
          ],
        },
        'high'
      );
      
      // Also push to insights panel if on mobile
      if (isMobile) {
        toast.success(`💰 $${monthlyRecovery.toLocaleString()}/mo in recoverable revenue`, {
          description: 'Swipe right to see the breakdown',
          duration: 5000,
        });
      }
    }
  }, [capturedContext, isFeaturedAgent, pushInsight, isMobile]);

  // Use product-based fields when product system is active
  const demoFields = useMemo(() => {
    if (useProductSystem && productFields.length > 0) {
      return productFields.map(f => ({
        key: f.key,
        label: f.label,
        value: f.value,
        icon: f.icon,
      }));
    }
    return legacyDemoFields;
  }, [useProductSystem, productFields, legacyDemoFields]);

  // Use product-based context keys for Gemini tool enum
  const allContextKeys = useMemo(() => {
    if (useProductSystem && productContextKeys.length > 0) {
      return productContextKeys;
    }
    return legacyContextKeys;
  }, [useProductSystem, productContextKeys, legacyContextKeys]);

  // Unified getCapturedSummary
  const getCapturedSummary = useCallback(() => {
    if (useProductSystem) {
      return productGetCapturedSummary();
    }
    return legacyGetCapturedSummary();
  }, [useProductSystem, productGetCapturedSummary, legacyGetCapturedSummary]);

  // Unified context update function
  const handleContextUpdate = useCallback((key: string, value: string) => {
    if (useProductSystem) {
      updateProductField(key, value);
    } else {
      updateDynamicContextField(key, value);
    }
  }, [useProductSystem, updateProductField, updateDynamicContextField]);

  // Track if there's a new insight (for badge)
  const [hasNewInsight, setHasNewInsight] = useState(false);
  const prevInsightCount = useRef(0);
  useEffect(() => {
    if (insights.length > prevInsightCount.current) {
      setHasNewInsight(true);
    }
    prevInsightCount.current = insights.length;
  }, [insights.length]);

  // Clear new insight badge when panel opens (desktop/tablet only)
  useEffect(() => {
    if (!isMobile && isInsightPanelOpen) {
      setHasNewInsight(false);
    }
  }, [isInsightPanelOpen, isMobile]);

  // Smart auto-collapse: collapse panels when typing, expand when context/insight arrives
  const handleTypingChange = useCallback((typing: boolean) => {
    setIsTyping(typing);
    
    if (typing) {
      // Clear any existing timeout
      if (collapseTimeoutRef.current) {
        clearTimeout(collapseTimeoutRef.current);
      }
      // Collapse panels after a brief delay to avoid jitter
      collapseTimeoutRef.current = setTimeout(() => {
        setPanelsCollapsed(true);
      }, 300);
    } else {
      // When typing stops, expand after a longer delay
      if (collapseTimeoutRef.current) {
        clearTimeout(collapseTimeoutRef.current);
      }
      collapseTimeoutRef.current = setTimeout(() => {
        setPanelsCollapsed(false);
      }, 1500);
    }
  }, []);

  // Mobile notification badges - track when new data arrives while viewing another panel
  const [mobileContextBadge, setMobileContextBadge] = useState(0);
  const [mobileInsightBadge, setMobileInsightBadge] = useState(0);
  const prevDemoFieldsRef = useRef<number>(0);
  const prevInsightsRef = useRef<number>(0);

  // Track new context captures for mobile badge
  useEffect(() => {
    const capturedCount = demoFields.filter(f => f.value).length;
    if (capturedCount > prevDemoFieldsRef.current && mobileActivePanel !== 'context') {
      setMobileContextBadge(prev => prev + (capturedCount - prevDemoFieldsRef.current));
    }
    prevDemoFieldsRef.current = capturedCount;
  }, [demoFields, mobileActivePanel]);

  // Track new insights for mobile badge + show toast notification
  useEffect(() => {
    if (insights.length > prevInsightsRef.current) {
      const newCount = insights.length - prevInsightsRef.current;
      // Show badge if not viewing insights panel
      if (mobileActivePanel !== 'insights') {
        setMobileInsightBadge(prev => prev + newCount);
      }
      // Always show toast on mobile when new insight arrives
      if (isMobile && newCount > 0) {
        const latestInsight = insights[insights.length - 1];
        toast.info(`New insight: ${latestInsight?.title || 'Visual content available'}`, {
          description: 'Swipe right to view',
          duration: 3000,
          action: {
            label: 'View',
            onClick: () => goToMobilePanel('insights'),
          },
        });
      }
    }
    prevInsightsRef.current = insights.length;
  }, [insights, mobileActivePanel, isMobile, goToMobilePanel]);

  // Clear badges when viewing respective panel
  useEffect(() => {
    if (mobileActivePanel === 'context') setMobileContextBadge(0);
    if (mobileActivePanel === 'insights') setMobileInsightBadge(0);
  }, [mobileActivePanel]);

  // Expand insight panel when new insight arrives (desktop only, mobile uses badges)
  useEffect(() => {
    if (insights.length > 0 && hasNewInsight) {
      setPanelsCollapsed(false);
    }
  }, [insights.length, hasNewInsight]);

  // Callback for pushing insights from voice chat
  // VALIDATION: Block empty ROI calculators from Gemini to prevent "loading" state
  const handlePushInsight = useCallback((
    type: string,
    title: string,
    content: any,
    priority?: string
  ) => {
    // Block ROI calculators with empty inputs/outputs - these show "loading" forever
    if (type === 'roi_calculator') {
      const inputs = content?.inputs || [];
      const outputs = content?.outputs || [];
      if (inputs.length === 0 && outputs.length === 0) {
        console.warn('[ChatInterface] 🚫 Blocked empty ROI calculator insight:', title);
        return; // Don't push empty ROI calculators
      }
    }
    
    pushInsight(type as InsightType, title, content, priority as any);
    
    // BUG 3 FIX: Notify agent when high-priority insights are displayed (from tool calls)
    if (notifyInsightDisplayedRef.current && priority === 'high') {
      notifyInsightDisplayedRef.current(title, type, priority);
    }
  }, [pushInsight]);

  // ═══════════════════════════════════════════════════════════════════════════
  // CONTEXT KEYS SELECTION (Simplified Jan 23)
  // Featured Agents → product context keys (unified system)
  // Solutions Agents → database context_keys (agent-specific)
  // ═══════════════════════════════════════════════════════════════════════════
  // v5.0 FIX: Featured Agents use hardcoded 11-field 3-phase system from contextPhases.ts
  // This ensures they ALWAYS have the correct strategic fields, regardless of database state
  const contextKeysToUse = useMemo(() => {
    if (isOnboardingMode) {
      return ONBOARDING_CONTEXT_KEYS;
    }
    // Template driver is the primary path when active
    if (templateDriver.isTemplateActive) {
      console.log('[ChatInterface] 🎯 Template-driven context keys:', templateDriver.contextKeys);
      return templateDriver.contextKeys;
    }
    if (isFeaturedAgent) {
      const strategicKeys = getAllContextKeys(true);
      console.log('[ChatInterface] 🎯 Featured Agent - using hardcoded strategic keys:', strategicKeys);
      return strategicKeys;
    }
    return dbContextFields.length > 0 ? dbContextFields.map(f => f.field_key) : agent?.context_keys || [];
  }, [isOnboardingMode, templateDriver.isTemplateActive, templateDriver.contextKeys, isFeaturedAgent, dbContextFields, agent?.context_keys]);

  // Build context field labels map - include product fields
  const contextFieldLabels: Record<string, string> = useMemo(() => {
    if (isOnboardingMode) return { ...ONBOARDING_CONTEXT_LABELS };

    // Template driver provides labels when active
    if (templateDriver.isTemplateActive) {
      const labels: Record<string, string> = {};
      templateDriver.fields.forEach(f => {
        labels[f.key] = f.label;
      });
      return labels;
    }

    // Fallback: existing logic
    const labels: Record<string, string> = {};
    productFields.forEach(f => {
      labels[f.key] = f.label;
    });
    dbContextFields.forEach(f => {
      labels[f.field_key] = f.field_label;
    });
    if (isFeaturedAgent) {
      V5_STRATEGIC_FIELDS.forEach((f) => {
        labels[f.key] = f.label;
      });
    }
    if (callTemplate) {
      callTemplate.fields.forEach(f => {
        labels[f.field_key] = f.field_label;
      });
    }
    return labels;
  }, [isOnboardingMode, templateDriver.isTemplateActive, templateDriver.fields, productFields, dbContextFields, isFeaturedAgent, callTemplate]);

  // Template-driven context fields for the panel display
  const templateContextFields: ContextField[] | null = useMemo(() => {
    if (!callTemplate) return null;
    return callTemplate.fields
      .filter(f => f.is_during_call)
      .map(f => ({
        key: f.field_key,
        label: f.field_label,
        value: capturedContext?.[f.field_key] || null,
      }));
  }, [callTemplate, capturedContext]);

  // PERF FIX: Removed render-body console.log that was firing on EVERY state change
  // This was causing hundreds of re-renders per second during voice calls,
  // overwhelming the WebSocket and causing 1011 disconnects in the first 5 seconds

  // Build a BUSINESS KNOWLEDGE BASE section from the agent's knowledge_docs.
  // Prior to 2026-04-10, knowledge_docs were fetched and passed to useVoiceChat
  // but never actually injected into Gemini's system prompt — the agent was
  // flying blind on any scraped/uploaded content. This was Gap 2 in the
  // Prospecting Engine audit: clones of Sophia for specific prospects would
  // have their website scraped into knowledge_docs, but Sophia would ignore it
  // and fall back to generic demo behavior. This closes that gap.
  //
  // The content is wrapped in a clearly-marked section so Gemini treats it as
  // factual reference material, not as instructions it should echo verbatim.
  const buildKnowledgeContext = () => {
    if (!knowledgeDocs || knowledgeDocs.length === 0) return '';
    const sections = knowledgeDocs
      .filter((doc: any) => doc.content && doc.content.trim().length > 0)
      .map((doc: any) => {
        const source = doc.source_url ? ` (source: ${doc.source_url})` : '';
        return `### ${doc.title || 'Untitled'}${source}\n${doc.content.trim()}`;
      });
    if (sections.length === 0) return '';
    return `\n\n=== BUSINESS KNOWLEDGE BASE ===\nThe following is factual information about the business you represent. Use it to answer questions accurately. Do not quote it verbatim — paraphrase naturally. If asked something not covered here, say you'd need to check with the team rather than making it up.\n\n${sections.join('\n\n')}\n=== END KNOWLEDGE BASE ===\n\n`;
  };

  // Build system prompt with personality traits and knowledge base injected
  const buildSystemPromptWithTraits = () => {
    const knowledgeContext = buildKnowledgeContext();

    // Template driver provides the complete prompt when active
    if (templateDriver.isTemplateActive) {
      let prompt = templateDriver.systemPrompt;
      // Still inject personality traits on top
      const traits = agent?.personality_traits as string[] | null;
      if (traits && traits.length > 0) {
        const traitsPrefix = `You embody these personality traits: ${traits.join(', ')}. Let these guide your tone, language, and responses throughout the conversation.\n\n`;
        prompt = traitsPrefix + prompt;
      }
      // Append knowledge base after the template-driven prompt
      prompt = prompt + knowledgeContext;
      return prompt;
    }

    // Fallback: existing logic
    const basePrompt = agent?.system_prompt || '';
    const traits = agent?.personality_traits as string[] | null;
    let prompt = basePrompt;
    if (traits && traits.length > 0) {
      const traitsPrefix = `You embody these personality traits: ${traits.join(', ')}. Let these guide your tone, language, and responses throughout the conversation.\n\n`;
      prompt = traitsPrefix + prompt;
    }
    if (isOnboardingMode) {
      prompt = ONBOARDING_SYSTEM_PROMPT + '\n\n' + prompt;
    }
    // Append knowledge base at the end so it doesn't override instructions
    prompt = prompt + knowledgeContext;
    return prompt;
  };

  // Initialize voice chat hook
  const {
    isConnected,
    transcript,
    contextFields: liveContextFields,
    isTextOnlyMode,
    lastDisconnect,
    lastConnectionError,
    connect,
    disconnect,
    toggleTextOnlyMode,
    sendTextMessage,
    sendFileMessage,
    // Turn controller state for diagnostics
    turnControllerState,
    turnControllerEnabled: hookTurnControllerEnabled,
    vadProcessor,
    emergencyReset,
    // VAPI-style latency settings for diagnostics
    vadSilenceThresholdMs,
    autoLatencyMode,
    // Reconnection state for seamless UX
    isReconnecting,
    // Connection timeout state for mobile resilience
    connectionTimedOut,
    // BUG 3 FIX: Notify agent when insights are displayed
    notifyInsightDisplayed,
    // v3.6: sendContextStatusHint and sendOnboardingCorrectionHint removed from destructuring
    // They are no longer used - conversation interruption logic disabled
  } = useVoiceChat({
    agentId: agentId || '',
    systemPrompt: buildSystemPromptWithTraits(),
    contextData,
    knowledgeDocs,
    voiceName: agent?.voice_name || undefined,
    apiKey: geminiApiKey,
    contextKeys: contextKeysToUse,
    contextFieldLabels,
    // Use unified context update - works with both product and legacy systems
    currentPhase: 'demo',
    onContextUpdate: handleContextUpdate,
    getCapturedSummary,
    onTransitionToClient: transitionToClientPhase,
    onPhaseTransition: (from, to) => {
      console.log('[ChatInterface] 🚀 Phase transition:', from, '->', to);
      if (to === 'activation') {
        transitionToActivation();
      }
    },
    onActivationComplete: (data) => {
      console.log('[ChatInterface] 🎉 Activation complete! Triggering celebration', data);
      setShowConfetti(true);
      toast.success(`🎉 Welcome aboard, ${data.business_name || 'partner'}! Your agent is being activated.`);
    },
    onPushInsight: handlePushInsight,
    onShowPanel: (panel) => {
      console.log('[ChatInterface] 📱 Show panel:', panel, 'isMobile:', isMobile);
      if (isMobile) {
        // Mobile: swipe to panel
        goToMobilePanel(panel);
      } else {
        // Desktop/Tablet: expand panel if collapsed, set active highlight
        setActiveDesktopPanel(panel);
        if (panel === 'context' && isContextPanelCollapsed) {
          contextPanelRef.current?.expand();
        } else if (panel === 'insights' && isInsightPanelCollapsed) {
          insightPanelRef.current?.expand();
        }
        // Ensure panels are visible (not auto-collapsed)
        setPanelsCollapsed(false);
      }
    },
    onHighlightElement: (element) => {
      console.log('[ChatInterface] 🔦 Highlight element:', element);
      setHighlightedElement(element);
    },
    // Pass first message settings from agent_advanced_settings
    firstMessageSettings: advancedSettings ? {
      first_message_mode: (advancedSettings.first_message_mode as 'assistant_speaks_first' | 'user_speaks_first') || 'assistant_speaks_first',
      first_message: advancedSettings.first_message || null,
      greeting_delay_ms: advancedSettings.greeting_delay_ms ?? 0,
      barge_in_enabled: advancedSettings.barge_in_enabled ?? true,
      barge_in_grace_ms: advancedSettings.barge_in_grace_ms ?? 1000,
    } : undefined,
    agentName: agent?.name,
    // VAPI-style latency controls - PROTECTED DEFAULT: 700ms
    vadSilenceThresholdMs: (advancedSettings as any)?.vad_silence_threshold_ms ?? 700,
    autoLatencyMode: (advancedSettings as any)?.auto_latency_mode ?? false,
    // Data-driven behavior profile from agent_behavior_profiles table
    behaviorToolUsageTemplate: behaviorProfile?.tool_usage_template || null,
    // Agent type - Solutions Agents are demos
    isFeaturedAgent,
    isTemplateDriven: templateDriver.isTemplateActive,
    templateRequiredFields: templateDriver.isTemplateActive ? templateDriver.requiredFields : undefined,
    // Client profile for persistent memory injection
    clientProfile: clientProfile || null,
  });

  // Highlighted element state for guided tour
  const [highlightedElement, setHighlightedElement] = useState<HighlightableElement>('none');
  
  // Desktop panel highlight state (which panel the agent is focusing on)
  const [activeDesktopPanel, setActiveDesktopPanel] = useState<'context' | 'chat' | 'insights' | null>(null);
  
  // Auto-clear desktop panel highlight after a delay
  useEffect(() => {
    if (activeDesktopPanel) {
      const timer = setTimeout(() => setActiveDesktopPanel(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [activeDesktopPanel]);

  // BUG 3 FIX: Keep notifyInsightDisplayed ref in sync
  useEffect(() => {
    notifyInsightDisplayedRef.current = notifyInsightDisplayed;
  }, [notifyInsightDisplayed]);

  // v3.6 FIX: REMOVED conversation interruption logic
  // The periodic context hints and onboarding keyword detection were causing 
  // choppy greetings and disconnections. Multi-phase agents now work like 
  // Solutions Agents: trust the AI, accept any context updates, no mid-conversation
  // interruptions. The UI progress tracking (useContextCompletion) is kept but
  // is passive display only.
  // 
  // REMOVED: sendContextStatusHint periodic triggers
  // REMOVED: sendOnboardingCorrectionHint transcript monitoring

  // NEW: Turn Controller for improved turn-taking (feature-flagged)
  // Enable with ?turnController=true or localStorage.setItem('useTurnController', 'true')
  const turnControllerEnabled = searchParams.get('turnController') === 'true' || 
    (typeof window !== 'undefined' && localStorage.getItem('useTurnController') === 'true');
  
  const {
    turnState,
    vadState,
    isReady: turnControllerReady,
    shouldSendUserAudio,
    shouldPlayAgentAudio,
  } = useTurnController({
    enabled: turnControllerEnabled && isConnected,
    onUserUtterance: useCallback((text: string, durationMs: number) => {
      console.log('[ChatInterface] TurnController: User utterance finalized:', text, 'duration:', durationMs);
      // This will be wired to context extraction in next phase
    }, []),
    onAgentUtterance: useCallback((text: string, wasInterrupted: boolean) => {
      console.log('[ChatInterface] TurnController: Agent utterance:', text, 'interrupted:', wasInterrupted);
    }, []),
    onStateChange: useCallback((state) => {
      console.log('[ChatInterface] TurnController: State change:', state.currentState);
    }, []),
  });

  // Mobile guided tour - shows panels automatically when voice connects
  const { isTourActive, skipTour } = useMobileGuidedTour({
    isMobile,
    isConnected,
    goToMobilePanel,
  });

  // Post-demo handoff: detect when a solutions agent call ends
  // Show handoff modal to guide user to featured specialist
  useEffect(() => {
    // Track connection state changes
    if (isConnected) {
      wasConnectedRef.current = true;
    } else if (wasConnectedRef.current && !isConnected) {
      // Call just ended
      wasConnectedRef.current = false;
      
      // Only show handoff for non-featured (solutions) agents
      const agentName = agent?.name || '';
      const isSolutionsAgent = agentName && !checkFeaturedAgent(agentName);
      
      // Only trigger if there was actually a conversation (more than just connect/disconnect)
      const hadConversation = transcript && transcript.length > 2;
      
      if (isSolutionsAgent && hadConversation) {
        // Small delay to let the call UI settle
        setTimeout(() => {
          setShowPostDemoHandoff(true);
        }, 1000);
      }
    }
  }, [isConnected, agent?.name, transcript]);

  // Onboarding mode: detect disconnect to show summary card
  useEffect(() => {
    if (!isOnboardingMode) return;
    if (isConnected) {
      onboardingWasConnectedRef.current = true;
    } else if (onboardingWasConnectedRef.current && !isConnected) {
      onboardingWasConnectedRef.current = false;
      const hadConversation = transcript && transcript.length > 1;
      if (hadConversation) {
        setTimeout(() => setShowOnboardingSummary(true), 800);
      }
    }
  }, [isConnected, isOnboardingMode, transcript]);

  // Onboarding mode: save captured context to client_profiles.preferences
  useEffect(() => {
    if (!isOnboardingMode || !showOnboardingSummary) return;
    const captured = Object.entries(contextData).filter(([k]) => ONBOARDING_CONTEXT_KEYS.includes(k));
    if (captured.length === 0) return;

    const saveOnboardingData = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        const preferences: Record<string, string> = {};
        captured.forEach(([k, v]) => { preferences[k] = v; });
        await supabase
          .from('client_profiles')
          .update({ preferences })
          .eq('user_id', user.id);
        console.log('[Onboarding] Saved preferences:', preferences);
      } catch (err) {
        console.error('[Onboarding] Failed to save preferences:', err);
      }
    };
    saveOnboardingData();
  }, [isOnboardingMode, showOnboardingSummary, contextData]);

  // Prepare context fields for LiveContextPanel: show configured fields even before connection
  const initialContextFields: ContextField[] = dbContextFields.length > 0 ? dbContextFields.map(f => ({
    key: f.field_key,
    label: f.field_label,
    value: null
  })) : ((agent?.context_keys || []) as string[]).map(label => ({
    key: label,
    label,
    value: null
  }));
  // Template-first: use template fields with live values merged in, otherwise fall back to existing logic
  const contextFieldsForPanel: ContextField[] = templateContextFields
    ? templateContextFields.map(tf => {
        const live = liveContextFields.find(lf => lf.key === tf.key);
        return live ? { ...tf, value: live.value } : tf;
      })
    : (liveContextFields.length > 0 ? liveContextFields : initialContextFields);

  // v5.0: Featured Agents must ALWAYS show these exact 11 fields in the left panel
  // (even before capture) and in the correct order.
  const v5ExpectedContextPanelFields = useMemo(() => {
    // Template driver provides fields when active
    if (templateDriver.isTemplateActive) {
      return templateDriver.fields.map(f => ({
        key: f.key,
        label: f.label,
        value: null as string | null,
        icon: f.icon,
      }));
    }
    // Fallback: hardcoded strategic fields
    return V5_STRATEGIC_FIELDS.map((f) => ({
      key: f.key,
      label: f.label,
      value: null as string | null,
      icon: f.icon,
    }));
  }, [templateDriver.isTemplateActive, templateDriver.fields]);

  // v5.0: Make the context panel UI consistently use the unified display for Featured Agents
  const contextPanelPhase = useMemo(() => {
    return isFeaturedAgent ? 'unified' : currentPhase;
  }, [isFeaturedAgent, currentPhase]);

  const contextPanelFields = useMemo(() => {
    // Template driver: merge live values into expected fields
    if (templateDriver.isTemplateActive) {
      const valuesByKey = new Map<string, string | null>();
      liveContextFields.forEach((f) => valuesByKey.set(f.key, f.value ?? null));
      return templateDriver.fields.map(f => ({
        key: f.key,
        label: f.label,
        value: valuesByKey.get(f.key) ?? f.value ?? null,
        icon: f.icon,
      }));
    }

    if (!isFeaturedAgent) return demoFields;

    const valuesByKey = new Map<string, string | null>();
    liveContextFields.forEach((f) => valuesByKey.set(f.key, f.value ?? null));

    return v5ExpectedContextPanelFields.map((f) => ({
      ...f,
      value: valuesByKey.get(f.key) ?? null,
    }));
  }, [templateDriver.isTemplateActive, templateDriver.fields, isFeaturedAgent, demoFields, liveContextFields, v5ExpectedContextPanelFields]);

  // Check authentication status for persistence
  useEffect(() => {
    const checkAuth = async () => {
      const {
        data: {
          session
        }
      } = await supabase.auth.getSession();
      setIsAuthenticated(!!session);
    };
    checkAuth();

    // Listen for auth changes
    const {
      data: {
        subscription
      }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsAuthenticated(!!session);
    });
    return () => subscription.unsubscribe();
  }, []);

  // Fetch Gemini API key from Supabase edge function (no more localStorage fragility)
  useEffect(() => {
    const fetchGeminiKey = async () => {
      try {
        console.log('[ChatInterface] 🔑 Fetching Gemini API key from edge function...');
        const {
          data,
          error
        } = await supabase.functions.invoke('get-gemini-key');
        if (error) {
          console.error('[ChatInterface] ❌ Edge function error:', error);
          toast.error('Failed to load API configuration');
          setIsCheckingApiKey(false);
          return;
        }
        if (data?.apiKey) {
          console.log('[ChatInterface] ✅ Gemini API key loaded successfully, length:', data.apiKey.length);
          setGeminiApiKey(data.apiKey);
        } else {
          console.error('[ChatInterface] ❌ No API key returned from edge function');
          toast.error('API key not configured');
        }
      } catch (err) {
        console.error('[ChatInterface] ❌ Failed to fetch Gemini key:', err);
        toast.error('Failed to load API configuration');
      } finally {
        setIsCheckingApiKey(false);
      }
    };
    fetchGeminiKey();
  }, []);
  // Set document title with build version for cache verification
  useEffect(() => {
    document.title = agent?.name 
      ? `${agent.name} | My Agent AI [${BUILD_VERSION.slice(0, 8)}]` 
      : `My Agent AI [${BUILD_VERSION.slice(0, 8)}]`;
  }, [agent?.name]);

  useEffect(() => {
    if (agentError) {
      console.error('[ChatInterface] Failed to load agent', agentError);
      toast.error('Failed to load agent');
      navigate('/');
    }
  }, [agentError, navigate]);

  // Persist conversation - only for authenticated users, with graceful error handling
  useEffect(() => {
    const persistConversation = async () => {
      // Skip persistence for demo/unauthenticated users
      if (!isAuthenticated) return;
      if (!agentId || transcript.length === 0) return;
      try {
        const transcriptPayload = transcript.map(message => ({
          role: message.role,
          content: message.content,
          timestamp: message.timestamp.toISOString()
        }));
        if (!conversationId) {
          // Create new conversation - don't use .select() to avoid RLS issues
          const {
            error
          } = await supabase.from('conversations').insert({
            agent_id: agentId,
            context_data: contextData,
            transcript: transcriptPayload,
            status: 'active'
          });
          if (error) throw error;
          // Note: We can't track conversationId without SELECT permission
          // For authenticated users, this should work fine with proper RLS
        } else {
          // Update existing conversation
          const {
            error
          } = await supabase.from('conversations').update({
            context_data: contextData,
            transcript: transcriptPayload
          }).eq('id', conversationId);
          if (error) throw error;
        }
      } catch (error: any) {
        // Rate-limited error logging to prevent console spam
        const now = Date.now();
        if (now - lastPersistErrorRef.current > ERROR_LOG_INTERVAL) {
          console.warn('[ChatInterface] Conversation persistence skipped (demo mode or RLS restriction):', error?.code || error?.message);
          lastPersistErrorRef.current = now;
        }
        // Fail silently - don't break the agent experience
      }
    };
    void persistConversation();
  }, [agentId, contextData, transcript, conversationId, isAuthenticated]);

  // Auto-connect when coming from carousel with ?autoConnect=true (all platforms)
  // NOTE: useLayoutEffect improves the chances of this running within the same user gesture/navigation tick.
  useLayoutEffect(() => {
    const shouldAutoConnect = searchParams.get('autoConnect') === 'true';

    // PERF: Removed high-frequency auto-connect check logging
    // This was firing on every state change, overwhelming the system during voice calls

    // Only auto-connect once, when API key is ready and agent is loaded
    if (shouldAutoConnect && !hasAutoConnectedRef.current && geminiApiKey && agent && !isConnected && !isCheckingApiKey) {
      console.log('[ChatInterface] ✅ All conditions met, starting auto-connect...');
      hasAutoConnectedRef.current = true;
      setIsAutoConnecting(true);

      // Start connection immediately (avoid delays that can lose user activation on mobile browsers)
      console.log('[ChatInterface] 📞 Calling connect()...');
      connect();

      // Remove the param from URL to prevent re-triggering
      const newParams = new URLSearchParams(searchParams);
      newParams.delete('autoConnect');
      setSearchParams(newParams, { replace: true });

      // Safety: hide overlay even if connection fails
      setTimeout(() => setIsAutoConnecting(false), 6000);
    }
  }, [searchParams, geminiApiKey, agent, isConnected, connect, setSearchParams, isCheckingApiKey]);

  // Hide overlay as soon as we connect
  useEffect(() => {
    if (isConnected) setIsAutoConnecting(false);
  }, [isConnected]);
  if (agentLoading || isCheckingApiKey) {
    return <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin" style={{
        color: agentColor
      }} />
      </div>;
  }
  if (!agent) {
    return null;
  }

  // API Key error state - show error if key failed to load
  if (!geminiApiKey && !isCheckingApiKey) {
    return <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-card rounded-xl shadow-lg p-8" style={{
        border: `2px solid ${agentColor}40`
      }}>
          <h2 className="text-2xl font-bold text-foreground mb-4">Configuration Error</h2>
          <p className="text-muted-foreground mb-6">
            Unable to load API configuration. Please contact support or try again later.
          </p>
          <Button onClick={() => window.location.reload()} className="w-full text-white" style={{
          backgroundColor: agentColor
        }}>
            Retry
          </Button>
        </div>
      </div>;
  }
  const handleSaveAgent = async (config: any, accountInfo: {
    name: string;
    email: string;
  }) => {
    console.log('[ChatInterface] Saving custom agent:', {
      config,
      accountInfo
    });
    toast.success(`Thanks ${accountInfo.name}! Your custom agent has been saved.`);
    setPreviewConfig(null); // Reset preview on save
  };

  const handleConfigChange = (config: {
    primary_color?: string;
    secondary_color?: string;
    glow_color?: string;
  }) => {
    setPreviewConfig(prev => ({
      ...(prev || {}),
      ...config,
    }));
  };

  const handleConfiguratorClose = () => {
    setIsConfiguratorOpen(false);
    setPreviewConfig(null); // Reset preview on close
  };
  return (
    <div
      className="fixed md:static w-full max-w-full overflow-hidden flex flex-col"
      style={{
        top: isKeyboardOpen || inputIsFocused ? 'var(--vv-top, 0px)' : '0px',
        left: isKeyboardOpen || inputIsFocused ? 'var(--vv-left, 0px)' : '0px',
        height: 'var(--vvh, 100vh)',
        width: 'var(--vvw, 100vw)',
      }}
    >
      {/* Auto-connect overlay - shows when connecting from carousel tap */}
      <AnimatePresence>
        {isAutoConnecting && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-background/90 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="flex flex-col items-center gap-4 p-8"
            >
              {agent.avatar_url && (
                <img 
                  src={agent.avatar_url} 
                  alt={agent.name}
                  className="w-20 h-20 rounded-full object-cover"
                  style={{
                    border: `3px solid ${agentColor}`,
                    boxShadow: `0 0 30px ${agentColor}60`
                  }}
                />
              )}
              <div className="flex items-center gap-3">
                <Loader2 className="w-5 h-5 animate-spin" style={{ color: agentColor }} />
                <span className="text-lg font-medium text-foreground">
                  Connecting to {agent.name}...
                </span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Confetti celebration when activation phase completes */}
      <ConfettiCelebration
        trigger={showConfetti}
        color={agentColor}
        onComplete={() => setShowConfetti(false)}
      />

      {/* Turn Diagnostics Overlay - visible when enabled */}
      {(turnControllerEnabled || hookTurnControllerEnabled) && (
        <TurnDiagnosticsOverlay
          turnState={turnControllerState || turnState}
          vadState={vadState}
          isVisible={true}
          isConnected={isConnected}
          onEmergencyReset={emergencyReset}
          vadSilenceThresholdMs={vadSilenceThresholdMs}
          autoLatencyMode={autoLatencyMode}
        />
      )}

      {/* Onboarding mode: minimal back-to-tour header */}
      {isOnboardingMode && (
        <div className="flex-shrink-0 border-b border-border/30 bg-background/95 backdrop-blur-sm px-4 py-2.5 flex items-center gap-3">
          <button
            onClick={() => navigate('/client-panel')}
            className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
            Back to Tour
          </button>
          <div className="flex-1" />
          <span className="text-xs text-muted-foreground/60">Getting to know you</span>
        </div>
      )}

      {/* Site Header - hidden in embed mode and onboarding mode */}
      {!isEmbedMode && !isOnboardingMode && (
        <div className="flex-shrink-0">
          <Header
            currentAgentId={agentId}
            currentAgentName={agent.name}
            currentAgentAvatar={agent.avatar_url}
            currentAgentColor={agentColor}
            onCustomizeClick={() => setIsConfiguratorOpen(true)}
          />
        </div>
      )}

      {/* iOS Build + Layout Diagnostics (verifies which build iOS is running) */}
      {isIOSBrowser() && (
        <div className="flex-shrink-0 border-b border-border bg-muted/60 px-3 py-2 text-[11px] text-muted-foreground">
          <div className="flex items-center justify-between gap-3">
            <span className="truncate">Build: {BUILD_VERSION}</span>
            <button
              type="button"
              onClick={() => forceHardRefresh()}
              className="shrink-0 underline decoration-border/60 underline-offset-4 hover:text-foreground"
            >
              Force refresh
            </button>
          </div>
          <div className="mt-1 flex items-center justify-between gap-3">
            <span>Layout: {isMobile ? 'mobile' : 'desktop'}</span>
            {!isMobile && <span className="text-destructive">Desktop site mode</span>}
          </div>
          {!isMobile && (
            <p className="mt-1 text-[10px] leading-snug text-muted-foreground">
              On iPhone, this usually means “Request Desktop Website” is enabled. Turn it off to get the mobile layout.
            </p>
          )}
        </div>
      )}

      {/* Connection ended notification - HIDDEN for better UX
          Auto-reconnect handles 1011/1006 errors seamlessly
          Users can tap the call button to reconnect manually if needed
      {!isConnected && (lastDisconnect || lastConnectionError) && (
        <div className="px-3 md:px-6 pt-2">
          <Alert variant="destructive">
            <AlertTitle>Connection ended</AlertTitle>
            <AlertDescription className="space-y-2">
              {lastConnectionError ? (
                <p>{lastConnectionError}</p>
              ) : (
                <p>
                  {[
                    lastDisconnect?.model ? `model=${lastDisconnect.model}` : null,
                    typeof lastDisconnect?.code === 'number' ? `code=${lastDisconnect.code}` : null,
                    lastDisconnect?.reason ? `reason=${lastDisconnect.reason}` : null,
                  ]
                    .filter(Boolean)
                    .join(' · ') || 'Disconnected'}
                </p>
              )}
              {(lastDisconnect?.canRetry || lastDisconnect?.code === 1011 || lastDisconnect?.code === 1006) && (
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="mt-2"
                  onClick={() => {
                    connect({ textOnly: lastDisconnect?.textOnly });
                  }}
                >
                  Reconnect
                </Button>
              )}
            </AlertDescription>
          </Alert>
        </div>
      )}
      */}

      {/* Chat viewport - flex-1 fills remaining space */}
      <div
        style={{
          touchAction: 'pan-x pan-y',
          WebkitOverflowScrolling: 'touch',
        }}
        className="bg-background overflow-hidden overscroll-none flex-1 min-h-0 px-0 md:px-4 py-0 md:py-[4px] pt-0"
      >
        <AnimatePresence mode="wait">
          {isMinimized ? (
            /* Floating bubble when minimized */
            <FloatingAgentBubble
              key="bubble"
              agent={agent}
              isConnected={isConnected}
              onClick={() => setIsMinimized(false)}
            />
          ) : (
            /* Full chat interface */
            <motion.div
              key="chat"
              initial={{
                opacity: 0,
                scale: 0.95,
              }}
              animate={{
                opacity: 1,
                scale: 1,
              }}
              exit={{
                opacity: 0,
                scale: 0.95,
              }}
              transition={{
                duration: 0.2,
              }}
              className="h-full"
            >
              {/* MOBILE LAYOUT: Full-Screen Swipeable 3-Panel System matching desktop design */}
              <div 
                className="md:hidden h-full min-h-0 relative overflow-hidden bg-background"
                style={{ 
                  height: isKeyboardOpen || inputIsFocused ? 'var(--vvh, 100%)' : '100%',
                  minHeight: isKeyboardOpen || inputIsFocused ? 'var(--vvh, 100dvh)' : '100%',
                  maxHeight: isKeyboardOpen || inputIsFocused ? 'var(--vvh, 100dvh)' : '100%',
                  transition: 'height 0.1s ease-out, min-height 0.1s ease-out, max-height 0.1s ease-out',
                  // CRITICAL: Ensure solid background to prevent black flash
                  backgroundColor: 'hsl(var(--background))',
                }}
              >
                {/* Tour active indicator - shows when agent is guiding through panels */}
                {isTourActive && (
                  <motion.div 
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="absolute top-8 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-3 py-1.5 rounded-full bg-background/90 backdrop-blur-sm border border-border shadow-lg"
                    style={{ borderColor: agentColor }}
                  >
                    <Sparkles className="w-3.5 h-3.5 animate-pulse" style={{ color: agentColor }} />
                    <span className="text-xs font-medium text-foreground">
                      {agent?.name || 'Agent'} is showing you around
                    </span>
                  </motion.div>
                )}

                {/* Subtle swipe indicator dots - hide insights for solution agents */}
                <div className="absolute top-1 left-1/2 -translate-x-1/2 z-50 flex gap-2">
                  {(isSolutionsAgent ? ['context', 'chat'] as const : ['context', 'chat', 'insights'] as const).map((panel) => (
                    <button
                      key={panel}
                      onClick={() => {
                        if (isTourActive) skipTour();
                        goToMobilePanel(panel);
                      }}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        mobileActivePanel === panel 
                          ? 'w-6' 
                          : 'w-1.5 opacity-50 hover:opacity-80'
                      }`}
                      style={{ 
                        backgroundColor: mobileActivePanel === panel ? agentColor : 'hsl(var(--muted-foreground))'
                      }}
                      aria-label={`Show ${panel} panel`}
                    />
                  ))}
                </div>

                {/* Horizontal pager (native scroll-snap) - isolated from insight state updates */}
                <div
                  ref={mobilePagerRef}
                  onScroll={handleMobilePagerScroll}
                  onTouchStart={isTourActive ? skipTour : undefined}
                  className="h-full w-full flex overflow-x-auto overflow-y-hidden snap-x snap-mandatory scroll-smooth pt-4 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden will-change-scroll bg-background"
                  style={{ 
                    WebkitOverflowScrolling: 'touch',
                    // CRITICAL: Ensure solid background to prevent black flash during keyboard/swipe
                    backgroundColor: 'hsl(var(--background))',
                    // Inherit the height constraints from parent
                    minHeight: '100%',
                  }}
                >
                  {/* Context Panel - Full Screen with consistent styling */}
                  <div 
                    className="w-full h-full flex-shrink-0 snap-start snap-always px-2 pb-2 bg-background relative"
                    style={{ backgroundColor: 'hsl(var(--background))' }}
                  >
                    {/* Tour overlay for context panel */}
                    {isTourActive && mobileActivePanel === 'context' && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="absolute inset-0 z-40 pointer-events-none flex items-end justify-center pb-20"
                      >
                        <div 
                          className="px-4 py-3 rounded-xl bg-background/95 backdrop-blur-md border shadow-lg max-w-[280px] text-center"
                          style={{ borderColor: agentColor }}
                        >
                          <PanelLeftOpen className="w-5 h-5 mx-auto mb-2" style={{ color: agentColor }} />
                          <p className="text-sm font-medium text-foreground">
                            This is where I capture information during our conversation
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            Watch it fill in as we talk!
                          </p>
                        </div>
                      </motion.div>
                    )}
                    {/* Solution agents use LiveContextPanel with their industry-specific fields */}
                    {isSolutionsAgent ? (
                      <LiveContextPanel
                        fields={contextFieldsForPanel}
                        agentName={agent.name}
                        agentColor={agentColor}
                        secondaryColor={secondaryColor}
                        glowColor={glowColor}
                      />
                    ) : usesFeaturedSystem ? (
                      <DynamicContextPanel
                        currentPhase={contextPanelPhase}
                        demoFields={contextPanelFields}
                        clientFields={clientFields}
                        agentName={agent.name}
                        agentColor={agentColor}
                        secondaryColor={secondaryColor}
                        glowColor={glowColor}
                        expectedFields={(templateDriver.isTemplateActive || isFeaturedAgent) ? v5ExpectedContextPanelFields : undefined}
                      />
                    ) : (
                      <LiveContextPanel
                        fields={contextFieldsForPanel}
                        agentName={agent.name}
                        agentColor={agentColor}
                        secondaryColor={secondaryColor}
                        glowColor={glowColor}
                      />
                    )}
                  </div>

                  {/* Chat Panel - Full Screen (Default View) matching desktop exactly */}
                  <div 
                    className="w-full h-full flex-shrink-0 snap-start snap-always px-2 pb-2 bg-background"
                    style={{ backgroundColor: 'hsl(var(--background))' }}
                  >
                    <ChatPanel
                      agent={{
                        ...agent,
                        primary_color: agentColor,
                        secondary_color: secondaryColor,
                        glow_color: glowColor,
                      }}
                      isConnected={isConnected}
                      transcript={transcript}
                      onConnect={connect}
                      onDisconnect={disconnect}
                      onMinimize={handleMinimize}
                      onSendMessage={sendTextMessage}
                      onSendFile={sendFileMessage}
                      onInputFocus={handleInputFocus}
                      onInputBlur={handleInputBlur}
                      isTextOnlyMode={isTextOnlyMode}
                      onToggleTextMode={toggleTextOnlyMode}
                      isKeyboardOpen={isKeyboardOpen || inputIsFocused}
                      highlightedElement={highlightedElement}
                      currentTurnState={(turnControllerState || turnState)?.currentState}
                      isReconnecting={isReconnecting}
                      connectionTimedOut={connectionTimedOut}
                    />
                  </div>

                  {/* Insights Panel - Full Screen with error boundary - HIDDEN for solution agents */}
                  {!isSolutionsAgent && (
                    <div 
                      className="w-full h-full flex-shrink-0 snap-start snap-always px-2 pb-2 bg-background relative"
                      style={{ backgroundColor: 'hsl(var(--background))' }}
                    >
                      {/* Tour overlay for insights panel */}
                      {isTourActive && mobileActivePanel === 'insights' && (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="absolute inset-0 z-40 pointer-events-none flex items-end justify-center pb-20"
                        >
                          <div 
                            className="px-4 py-3 rounded-xl bg-background/95 backdrop-blur-md border shadow-lg max-w-[280px] text-center"
                            style={{ borderColor: agentColor }}
                          >
                            <PanelRightOpen className="w-5 h-5 mx-auto mb-2" style={{ color: agentColor }} />
                            <p className="text-sm font-medium text-foreground">
                              Here I'll share insights and visualizations
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">
                              Charts, summaries, and recommendations appear here!
                            </p>
                          </div>
                        </motion.div>
                      )}
                      <MobileInsightPanelWrapper
                        insights={insights}
                        onClose={() => goToMobilePanel('chat')}
                        onRemoveInsight={removeInsight}
                        agentColor={agentColor}
                        secondaryColor={secondaryColor}
                        glowColor={glowColor}
                      />
                    </div>
                  )}
                </div>

                {/* Guided Tour Swipe Arrows - Pulsing overlays during agent tour */}
                <SwipeArrow
                  direction="left"
                  isVisible={highlightedElement === 'swipe_left'}
                  color={agentColor}
                  label="Context"
                />
                <SwipeArrow
                  direction="right"
                  isVisible={highlightedElement === 'swipe_right'}
                  color={agentColor}
                  label="Insights"
                />

                {/* Edge Swipe Hints with Notification Badges */}
                <AnimatePresence>
                  {mobileActivePanel !== 'context' && (
                    <motion.div
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      className="absolute left-0 top-1/2 -translate-y-1/2 z-40"
                      onClick={() => goToMobilePanel(mobileActivePanel === 'insights' ? 'chat' : 'context')}
                    >
                      <div 
                        className="w-6 h-20 rounded-r-xl flex flex-col items-center justify-center gap-1 backdrop-blur-md relative"
                        style={{ 
                          backgroundColor: mobileContextBadge > 0 ? `${agentColor}70` : `${agentColor}30`,
                          border: `1px solid ${agentColor}80`,
                          borderLeft: 'none',
                          boxShadow: mobileContextBadge > 0 ? `0 0 12px ${agentColor}60` : 'none'
                        }}
                      >
                        <ChevronLeft className="w-4 h-4" style={{ color: mobileContextBadge > 0 ? '#fff' : agentColor }} />
                        {/* Notification badge */}
                        {mobileContextBadge > 0 && (
                          <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            className="absolute -top-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold"
                            style={{ 
                              backgroundColor: agentColor, 
                              color: '#fff',
                              boxShadow: `0 0 8px ${agentColor}`
                            }}
                          >
                            {mobileContextBadge > 9 ? '9+' : mobileContextBadge}
                          </motion.div>
                        )}
                        {/* Sparkle icon for context */}
                        <Sparkles className="w-3.5 h-3.5" style={{ color: mobileContextBadge > 0 ? '#fff' : `${agentColor}80`, opacity: 0.8 }} />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
                {/* Right swipe hint - HIDDEN for solution agents */}
                {!isSolutionsAgent && (
                  <AnimatePresence>
                    {mobileActivePanel !== 'insights' && (
                      <motion.div
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 10 }}
                        className="absolute right-0 top-1/2 -translate-y-1/2 z-40"
                        onClick={() => goToMobilePanel(mobileActivePanel === 'context' ? 'chat' : 'insights')}
                      >
                        <div 
                          className="w-6 h-20 rounded-l-xl flex flex-col items-center justify-center gap-1 backdrop-blur-md relative"
                          style={{ 
                            backgroundColor: mobileInsightBadge > 0 ? `${agentColor}70` : `${agentColor}30`,
                            border: `1px solid ${agentColor}80`,
                            borderRight: 'none',
                            boxShadow: mobileInsightBadge > 0 ? `0 0 12px ${agentColor}60` : 'none'
                          }}
                        >
                          <ChevronRight className="w-4 h-4" style={{ color: mobileInsightBadge > 0 ? '#fff' : agentColor }} />
                          {/* Notification badge */}
                          {mobileInsightBadge > 0 && (
                            <motion.div
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              className="absolute -top-1 -left-1 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold"
                              style={{ 
                                backgroundColor: agentColor, 
                                color: '#fff',
                                boxShadow: `0 0 8px ${agentColor}`
                              }}
                            >
                              {mobileInsightBadge > 9 ? '9+' : mobileInsightBadge}
                            </motion.div>
                          )}
                          {/* Lightbulb icon for insights */}
                          <Lightbulb className="w-3.5 h-3.5" style={{ color: mobileInsightBadge > 0 ? '#fff' : `${agentColor}80`, opacity: 0.8 }} />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                )}
              </div>

              {/* DESKTOP/TABLET LAYOUT: 3-Panel Resizable - Context | Chat | Insights */}
              <div className="hidden md:flex h-full flex-col relative">
                <ResizablePanelGroup 
                  direction="horizontal" 
                  className="flex-1 min-h-0"
                >
                  {/* LEFT - Context Panel - using centralized config */}
                  <ResizablePanel 
                    ref={contextPanelRef}
                    defaultSize={CARDS_UNIFIED_LAYOUT.panelWidths.context} 
                    minSize={CARDS_UNIFIED_LAYOUT.panelWidths.contextMin} 
                    maxSize={CARDS_UNIFIED_LAYOUT.panelWidths.contextMax}
                    collapsible={true}
                    onCollapse={() => setIsContextPanelCollapsed(true)}
                    onExpand={() => setIsContextPanelCollapsed(false)}
                    className="h-full"
                  >
                    <AnimatePresence mode="wait">
                      {panelsCollapsed ? (
                        <motion.div 
                          key="collapsed-context"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="h-full flex flex-col items-center py-3 rounded-2xl cursor-pointer hover:opacity-90 transition-opacity"
                          onClick={() => setPanelsCollapsed(false)}
                          style={{ 
                            backgroundColor: `${agentColor}15`,
                            border: `2px solid ${agentColor}40`
                          }}
                        >
                          <div 
                            className="w-8 h-8 rounded-lg flex items-center justify-center mb-2"
                            style={{ backgroundColor: agentColor }}
                          >
                            <Sparkles className="w-4 h-4 text-white" />
                          </div>
                          <div className="flex-1 flex flex-col items-center justify-center gap-2">
                            {contextPanelFields.filter(f => f.value).length > 0 && (
                              <div 
                                className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold"
                                style={{ backgroundColor: agentColor, color: 'white' }}
                              >
                                {contextPanelFields.filter(f => f.value).length}
                              </div>
                            )}
                          </div>
                        </motion.div>
                      ) : (
                        <motion.div
                          key="expanded-context"
                          initial={{ opacity: 0 }}
                          animate={{ 
                            opacity: 1,
                            boxShadow: (activeDesktopPanel === 'context' || highlightedElement === 'context_panel')
                              ? `0 0 20px ${agentColor}60, inset 0 0 10px ${agentColor}20`
                              : 'none'
                          }}
                          exit={{ opacity: 0 }}
                          className="h-full rounded-xl transition-shadow duration-500"
                          style={{
                            border: (activeDesktopPanel === 'context' || highlightedElement === 'context_panel')
                              ? `2px solid ${agentColor}80`
                              : 'none'
                          }}
                        >
                          {/* Solution agents use LiveContextPanel with their industry-specific fields */}
                          {isSolutionsAgent ? (
                            <LiveContextPanel 
                              fields={contextFieldsForPanel} 
                              agentName={agent.name} 
                              agentColor={agentColor} 
                              secondaryColor={secondaryColor} 
                              glowColor={glowColor} 
                            />
                          ) : usesFeaturedSystem ? (
                            <DynamicContextPanel 
                              currentPhase={contextPanelPhase} 
                              demoFields={contextPanelFields} 
                              clientFields={clientFields} 
                              agentName={agent.name} 
                              agentColor={agentColor} 
                              secondaryColor={secondaryColor} 
                              glowColor={glowColor} 
                              onCollapse={() => contextPanelRef.current?.collapse()}
                              expectedFields={(templateDriver.isTemplateActive || isFeaturedAgent) ? v5ExpectedContextPanelFields : undefined}
                            />
                          ) : (
                            <LiveContextPanel 
                              fields={contextFieldsForPanel} 
                              agentName={agent.name} 
                              agentColor={agentColor} 
                              secondaryColor={secondaryColor} 
                              glowColor={glowColor} 
                            />
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </ResizablePanel>

                  {/* Left expand button - shows when context panel is collapsed */}
                  {isContextPanelCollapsed && (
                    <motion.div
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      className="absolute left-1 top-1/2 -translate-y-1/2 z-40"
                    >
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => contextPanelRef.current?.expand()}
                        className="h-8 w-8 rounded-lg shadow-md border border-border/50 bg-background/80 backdrop-blur-sm hover:bg-muted"
                        title="Expand context panel"
                      >
                        <PanelLeftOpen className="w-4 h-4" style={{ color: agentColor }} />
                      </Button>
                    </motion.div>
                  )}

                  {/* Resizable Handle - zero gap, elegant minimal styling */}
                  <ResizableHandle withHandle className="w-0 hover:w-1 bg-transparent hover:bg-primary/20 transition-all data-[resize-handle-active]:bg-primary/40 data-[resize-handle-active]:w-1" />

                  {/* CENTER - Chat Panel - using centralized config */}
                  <ResizablePanel defaultSize={CARDS_UNIFIED_LAYOUT.panelWidths.chat} minSize={CARDS_UNIFIED_LAYOUT.panelWidths.chatMin} className="h-full">
                    <motion.div
                      className="h-full rounded-xl transition-shadow duration-500"
                      animate={{
                        boxShadow: (activeDesktopPanel === 'chat' || highlightedElement === 'chat_panel')
                          ? `0 0 20px ${agentColor}60, inset 0 0 10px ${agentColor}20`
                          : 'none'
                      }}
                      style={{
                        border: (activeDesktopPanel === 'chat' || highlightedElement === 'chat_panel')
                          ? `2px solid ${agentColor}80`
                          : 'none'
                      }}
                    >
                      <ChatPanel 
                        agent={{
                          ...agent,
                          primary_color: agentColor,
                          secondary_color: secondaryColor,
                          glow_color: glowColor
                        }} 
                        isConnected={isConnected} 
                        transcript={transcript} 
                        onConnect={connect} 
                        onDisconnect={disconnect} 
                        onMinimize={handleMinimize} 
                        onSendMessage={sendTextMessage} 
                        onSendFile={sendFileMessage} 
                        isTextOnlyMode={isTextOnlyMode} 
                        onToggleTextMode={toggleTextOnlyMode} 
                        onTypingChange={handleTypingChange}
                        highlightedElement={highlightedElement}
                        currentTurnState={(turnControllerState || turnState)?.currentState}
                        isReconnecting={isReconnecting}
                        connectionTimedOut={connectionTimedOut}
                      />
                    </motion.div>
                  </ResizablePanel>

                  {/* Resizable Handle - zero gap, elegant minimal styling */}
                  <ResizableHandle withHandle className="w-0 hover:w-1 bg-transparent hover:bg-primary/20 transition-all data-[resize-handle-active]:bg-primary/40 data-[resize-handle-active]:w-1" />

                  {/* Right expand button - shows when insight panel is collapsed (Featured Agents only) */}
                  {!isSolutionsAgent && isInsightPanelCollapsed && (
                    <motion.div
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 10 }}
                      className="absolute right-1 top-1/2 -translate-y-1/2 z-40"
                    >
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => insightPanelRef.current?.expand()}
                        className="h-8 w-8 rounded-lg shadow-md border border-border/50 bg-background/80 backdrop-blur-sm hover:bg-muted"
                        title="Expand insight panel"
                      >
                        <PanelRightOpen className="w-4 h-4" style={{ color: agentColor }} />
                      </Button>
                    </motion.div>
                  )}

                  {/* RIGHT - Insight Panel */}
                  <ResizablePanel 
                    ref={insightPanelRef}
                    defaultSize={CARDS_UNIFIED_LAYOUT.panelWidths.insights} 
                    minSize={CARDS_UNIFIED_LAYOUT.panelWidths.insightsMin} 
                    maxSize={CARDS_UNIFIED_LAYOUT.panelWidths.insightsMax}
                    collapsible={!isSolutionsAgent} // Solutions Agents: not collapsible (static display)
                    onCollapse={() => setIsInsightPanelCollapsed(true)}
                    onExpand={() => setIsInsightPanelCollapsed(false)}
                    className="h-full"
                  >
                    {/* Solutions Agents: Static visual placeholder (no functionality) */}
                    {isSolutionsAgent ? (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="h-full rounded-xl"
                      >
                        <StaticInsightPanel
                          agentColor={agentColor}
                          secondaryColor={secondaryColor}
                          glowColor={glowColor}
                          agentName={agent.name}
                        />
                      </motion.div>
                    ) : (
                      /* Featured Agents: Full interactive insight panel */
                      <AnimatePresence mode="wait">
                        {(isInsightPanelOpen && !panelsCollapsed) ? (
                          <motion.div
                            key="expanded-insights"
                            initial={{ opacity: 0 }}
                            animate={{ 
                              opacity: 1,
                              boxShadow: (activeDesktopPanel === 'insights' || highlightedElement === 'insights_panel')
                                ? `0 0 20px ${agentColor}60, inset 0 0 10px ${agentColor}20`
                                : 'none'
                            }}
                            exit={{ opacity: 0 }}
                            className="h-full rounded-xl transition-shadow duration-500"
                            style={{
                              border: (activeDesktopPanel === 'insights' || highlightedElement === 'insights_panel')
                                ? `2px solid ${agentColor}80`
                                : 'none'
                            }}
                          >
                            <InsightPanelInline
                              insights={insights}
                              onClose={closeInsightPanel}
                              onRemoveInsight={removeInsight}
                              agentColor={agentColor}
                              secondaryColor={secondaryColor}
                              glowColor={glowColor}
                              onCollapse={() => insightPanelRef.current?.collapse()}
                            />
                          </motion.div>
                        ) : (
                          <motion.div 
                            key="collapsed-insights"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="h-full"
                          >
                            <CollapsedInsightToggle
                              insightCount={insights.length}
                              hasNewInsight={hasNewInsight}
                              onClick={() => {
                                setPanelsCollapsed(false);
                                toggleInsightPanel();
                              }}
                              agentColor={agentColor}
                            />
                          </motion.div>
                        )}
                      </AnimatePresence>
                    )}
                  </ResizablePanel>
                </ResizablePanelGroup>

                {/* Customize Button - Bottom of chat area, hidden in embed/onboarding mode */}
                {!isEmbedMode && !isOnboardingMode && (
                  <div className="hidden md:block mt-[4px] flex-shrink-0">
                    <CustomizeButton onClick={() => setIsConfiguratorOpen(true)} agentColor={agentColor} />
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Agent Configurator Overlay */}
      <AgentConfigurator
        agent={agent}
        isOpen={isConfiguratorOpen}
        onClose={handleConfiguratorClose}
        onSave={handleSaveAgent}
        onConfigChange={handleConfigChange}
      />

      {/* Post-Demo Handoff Modal - shows after solutions agent call ends */}
      <PostDemoHandoff
        isOpen={showPostDemoHandoff}
        onClose={() => setShowPostDemoHandoff(false)}
        currentAgentName={agent?.name}
      />

      {/* Onboarding Summary Card — shown after intro call ends */}
      <AnimatePresence>
        {isOnboardingMode && showOnboardingSummary && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-card border border-border rounded-2xl shadow-2xl max-w-sm w-full p-6 space-y-5"
            >
              {/* Agent identity */}
              <div className="flex items-center gap-3">
                {agent?.avatar_url ? (
                  <img src={agent.avatar_url} alt={agent.name} className="h-12 w-12 rounded-full object-cover ring-2" style={{ ringColor: agentColor }} />
                ) : (
                  <div className="h-12 w-12 rounded-full flex items-center justify-center text-white font-bold text-lg" style={{ backgroundColor: agentColor }}>
                    {agent?.name?.[0] || 'A'}
                  </div>
                )}
                <div>
                  <p className="font-semibold text-foreground">{agent?.name || 'Your Agent'}</p>
                  <p className="text-xs text-muted-foreground">Here's what I learned about you</p>
                </div>
              </div>

              {/* Captured fields */}
              <div className="space-y-3">
                {ONBOARDING_CONTEXT_KEYS.map(key => {
                  const value = contextData[key];
                  return (
                    <div key={key} className="flex items-start gap-2">
                      <div className="h-2 w-2 rounded-full mt-1.5 flex-shrink-0" style={{ backgroundColor: value ? agentColor : 'hsl(var(--muted-foreground))' }} />
                      <div>
                        <p className="text-xs font-medium text-muted-foreground">{ONBOARDING_CONTEXT_LABELS[key]}</p>
                        <p className="text-sm text-foreground">{value || 'Not captured yet'}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Continue button */}
              <Button
                onClick={() => navigate('/client-panel')}
                className="w-full"
                style={{ backgroundColor: agentColor }}
              >
                Continue Tour →
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default ChatInterface;