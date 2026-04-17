import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useTheme } from "next-themes";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import ChatPanel from "@/components/chat/ChatPanel";
import DynamicContextPanel from "@/components/chat/DynamicContextPanel";
import AgentConfigurator from "@/components/chat/AgentConfigurator";
import { Sparkles, Wand2 } from "lucide-react";
import { ContextFieldValue } from "@/types/contextPhases";
import CustomizeButton from "@/components/chat/CustomizeButton";


// Featured agents to showcase
const FEATURED_AGENT_NAMES = ['Ava', 'Sophia', 'Anna', 'Michael', 'Marcus', 'Leo'];

interface Agent {
  id: string;
  name: string;
  role: string;
  avatar_url?: string;
  description?: string;
  system_prompt?: string;
  primary_color?: string;
  secondary_color?: string;
  glow_color?: string;
  voice_name?: string;
  personality_traits?: string[];
}

const Configurator = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { theme } = useTheme();
  const [featuredAgents, setFeaturedAgents] = useState<Agent[]>([]);
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
  const [isConfiguratorOpen, setIsConfiguratorOpen] = useState(true);
  const [initialTab, setInitialTab] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [transcript, setTranscript] = useState<any[]>([]);
  const [currentPhase, setCurrentPhase] = useState<'demo' | 'client'>('demo');
  
  // Live config for real-time preview updates from configurator
  const [liveConfig, setLiveConfig] = useState<{
    primary_color?: string;
    secondary_color?: string;
    glow_color?: string;
    name?: string;
    avatar_url?: string;
    personality_traits?: string[];
  }>({});

  // Demo context fields
  const [demoFields, setDemoFields] = useState<ContextFieldValue[]>([
    { key: 'customer_name_demo', label: 'Full Name', value: '' },
    { key: 'customer_phone_demo', label: 'Phone', value: '' },
    { key: 'customer_email_demo', label: 'Email', value: '' },
    { key: 'appointment_datetime_demo', label: 'Appointment', value: '' },
    { key: 'engagement_sentiment', label: 'Sentiment', value: '' },
  ]);

  // Client context fields
  const [clientFields, setClientFields] = useState<ContextFieldValue[]>([
    { key: 'client_name_real', label: 'Your Name', value: '' },
    { key: 'client_email_real', label: 'Your Email', value: '' },
    { key: 'client_business_type', label: 'Business Type', value: '' },
    { key: 'client_notes', label: 'Notes', value: '' },
  ]);

  // Fetch featured agents on mount and handle URL params (only once)
  useEffect(() => {
    const fetchFeaturedAgents = async () => {
      // Read URL params before clearing
      const agentParam = searchParams.get('agent');
      const tabParam = searchParams.get('tab');
      
      const { data, error } = await supabase
        .from('agents')
        .select('*')
        .eq('is_featured', true)
        .eq('is_active', true);

      if (error) {
        console.error('Error fetching featured agents:', error);
        return;
      }

      if (data && data.length > 0) {
        // Filter to only the 6 featured agent names and sort by feature_priority (1-6)
        const filtered = data.filter(a => FEATURED_AGENT_NAMES.includes(a.name));
        const sorted = filtered.sort((a, b) => 
          (a.feature_priority || 999) - (b.feature_priority || 999)
        );
        setFeaturedAgents(sorted);
        
        // Select agent based on URL param or default
        if (agentParam) {
          const preSelectedAgent = sorted.find(a => 
            a.name.toLowerCase() === agentParam.toLowerCase()
          );
          setSelectedAgent(preSelectedAgent || sorted.find(a => a.name === 'Sophia') || sorted[0]);
        } else {
          setSelectedAgent(sorted.find(a => a.name === 'Sophia') || sorted[0]);
        }
        
        // If tab param exists, open configurator immediately with that tab
        if (tabParam) {
          setInitialTab(tabParam);
          setIsConfiguratorOpen(true);
        }
      }
      
      // Clear URL params after consuming for clean URL (only if there were params)
      if (agentParam || tabParam) {
        setSearchParams({}, { replace: true });
      }
    };

    fetchFeaturedAgents();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Run only on mount

  // Get effective agent with live config overrides
  const effectiveAgent = selectedAgent ? {
    ...selectedAgent,
    primary_color: liveConfig.primary_color || selectedAgent.primary_color,
    secondary_color: liveConfig.secondary_color || selectedAgent.secondary_color,
    glow_color: liveConfig.glow_color || selectedAgent.glow_color,
    name: liveConfig.name || selectedAgent.name,
    avatar_url: liveConfig.avatar_url || selectedAgent.avatar_url,
    personality_traits: liveConfig.personality_traits || selectedAgent.personality_traits,
  } : null;

  const agentColor = effectiveAgent?.primary_color || '#22c55e';

  const handleConnect = () => {
    setIsConnected(true);
    // Add welcome message
    setTranscript([{
      role: 'assistant',
      content: `Hi! I'm ${effectiveAgent?.name || 'your agent'}. I'm here to show you exactly how I'll handle your customer calls. Let's do a quick demo - pretend you're a customer calling in. What can I help you with today?`,
      timestamp: new Date(),
    }]);
  };

  const handleDisconnect = () => {
    setIsConnected(false);
    setTranscript([]);
    setCurrentPhase('demo');
  };

  const handleMinimize = () => {
    // For now, just navigate back
    navigate('/');
  };

  const handleConfigChange = (config: any) => {
    setLiveConfig(prev => ({ ...prev, ...config }));
  };

  const handleSave = async (config: any, accountInfo: { name: string; email: string }) => {
    try {
      // Create new agent with custom configuration
      const { data: newAgent, error } = await supabase
        .from('agents')
        .insert({
          name: config.name || `${accountInfo.name}'s Agent`,
          role: config.role || effectiveAgent?.role || 'AI Assistant',
          description: config.description || effectiveAgent?.description,
          system_prompt: effectiveAgent?.system_prompt || 'You are a helpful AI assistant.',
          avatar_url: config.avatar_url,
          primary_color: config.primary_color,
          secondary_color: config.secondary_color,
          glow_color: config.glow_color,
          voice_name: config.voice_name,
          personality_traits: config.personality_traits,
          is_public: false,
          is_active: true,
        })
        .select()
        .single();

      if (error) throw error;

      toast.success('Your custom agent has been created!');
      navigate(`/chat/${newAgent.id}`);
    } catch (error) {
      console.error('Error creating agent:', error);
      toast.error('Failed to create agent. Please try again.');
    }
  };

  if (!effectiveAgent) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading agent configurator...</p>
        </div>
      </div>
    );
  }

  return (
    <div 
      className="min-h-screen bg-background relative overflow-hidden"
      style={{
        background: theme === 'dark' 
          ? `radial-gradient(ellipse at top, ${agentColor}08 0%, transparent 50%), linear-gradient(180deg, hsl(220 20% 8%) 0%, hsl(220 25% 6%) 100%)`
          : `radial-gradient(ellipse at top, ${agentColor}05 0%, transparent 50%), linear-gradient(180deg, hsl(220 30% 98%) 0%, hsl(220 25% 95%) 100%)`,
      }}
    >
      {/* Agent Selector Pills - All 6 Featured Agents */}
      <div className="fixed top-2 left-1/2 -translate-x-1/2 z-40 px-2 w-full sm:w-auto">
        <div 
          className="flex items-center justify-center gap-0.5 sm:gap-1 p-0.5 sm:p-1 rounded-full backdrop-blur-xl overflow-x-auto"
          style={{
            background: theme === 'dark' ? 'hsl(220 20% 12% / 0.9)' : 'hsl(0 0% 100% / 0.9)',
            border: theme === 'dark' ? '1px solid hsl(220 20% 20%)' : '1px solid hsl(220 20% 90%)',
            boxShadow: '0 4px 20px rgba(0,0,0,0.2)',
          }}
        >
          {featuredAgents.map((agent) => {
            const isSelected = selectedAgent?.id === agent.id;
            
            return (
              <button
                key={agent.id}
                onClick={() => {
                  setSelectedAgent(agent);
                  setLiveConfig({});
                  setTranscript([]);
                  setIsConnected(false);
                }}
                className={`px-2 sm:px-3 py-1 sm:py-1.5 rounded-full text-xs sm:text-sm font-medium transition-all whitespace-nowrap ${
                  isSelected 
                    ? 'text-white shadow-lg' 
                    : 'text-muted-foreground hover:text-foreground'
                }`}
                style={isSelected ? {
                  backgroundColor: agent.primary_color || '#22c55e',
                } : {}}
              >
                {agent.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content - Chat and Context Panels */}
      <div className="w-full sm:max-w-6xl sm:mx-auto sm:px-4 pt-20 pb-3">
        <div className="flex flex-col">
          <div className="flex flex-col md:flex-row gap-0 sm:gap-4 h-[calc(100vh-12rem)]">
            {/* Chat Panel - Flexible width on tablet/desktop */}
            <div className="w-full md:flex-1 md:min-w-0">
              <ChatPanel
                agent={effectiveAgent}
                isConnected={isConnected}
                transcript={transcript}
                onConnect={handleConnect}
                onDisconnect={handleDisconnect}
                onMinimize={handleMinimize}
                hideScrollContent={isConfiguratorOpen}
                onSendMessage={(text) => {
                  // Add user message to transcript
                  setTranscript(prev => [...prev, {
                    role: 'user',
                    content: text,
                    timestamp: new Date(),
                    type: 'text',
                  }]);
                  // Simulate agent response after a short delay
                  setTimeout(() => {
                    setTranscript(prev => [...prev, {
                      role: 'assistant',
                      content: `I understand. Let me help you with that. Could you tell me your name so I can better assist you?`,
                      timestamp: new Date(),
                    }]);
                  }, 1000);
                }}
              />
            </div>

            {/* Context Panel - Fixed width on tablet/desktop, hidden on mobile */}
            <div className="hidden md:block md:w-[340px] lg:w-[380px] md:flex-shrink-0">
              <DynamicContextPanel
                currentPhase={currentPhase}
                demoFields={demoFields}
                clientFields={clientFields}
                agentName={effectiveAgent.name}
                agentColor={effectiveAgent.primary_color}
                secondaryColor={effectiveAgent.secondary_color}
                glowColor={effectiveAgent.glow_color}
              />
            </div>
          </div>

          {/* Customize Button - Bottom of chat/context panels */}
          {!isConfiguratorOpen && (
            <div className="mt-[4px] flex-shrink-0">
              <CustomizeButton onClick={() => setIsConfiguratorOpen(true)} agentColor={agentColor} />
            </div>
          )}
        </div>
      </div>

      {/* Agent Configurator Overlay */}
      <AgentConfigurator
        agent={effectiveAgent}
        isOpen={isConfiguratorOpen}
        onClose={() => {
          setIsConfiguratorOpen(false);
          setInitialTab(null);
        }}
        onSave={handleSave}
        onConfigChange={handleConfigChange}
        initialTab={initialTab}
      />
    </div>
  );
};

export default Configurator;
