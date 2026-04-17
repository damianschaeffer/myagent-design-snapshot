import { useState, useRef, useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Search, Play, Volume2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { useNavigate } from "react-router-dom";
import BrandText from "@/components/BrandText";
import { RELATIONSHIP_TIERS } from "@/config/pricing";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";

// Rotating headline phrases (same as SolutionsShowcaseSection)
const HEADLINE_PHRASES = [
  "Speak with MyAgent reps already working in the field!",
  "Pick one you like best and customize more if needed!",
];
// Track keys for metadata
type TrackKey = 'business' | 'passion' | 'life';

// Solution metadata mapping by industry/role keywords
const solutionMetadata: Record<string, {
  track: TrackKey;
  tierKey: keyof typeof RELATIONSHIP_TIERS;
  services: string[];
  hash: string;
}> = {
  // Business track solutions
  "real estate": { track: "business", tierKey: "goingSteady", services: ["Smart call triage & routing", "Lead capture & CRM sync", "Appointment scheduling automation"], hash: "real-estate" },
  "home services": { track: "business", tierKey: "goingSteady", services: ["24/7 call answering", "Service booking & dispatch", "Follow-up campaigns"], hash: "home-services" },
  "automotive": { track: "business", tierKey: "movingIn", services: ["Service appointment booking", "Parts inquiry handling", "Customer follow-up automation"], hash: "automotive" },
  "healthcare": { track: "business", tierKey: "movingIn", services: ["Patient intake & triage", "Appointment reminders", "HIPAA-compliant messaging"], hash: "healthcare" },
  "legal": { track: "business", tierKey: "engagement", services: ["Client intake screening", "Consultation scheduling", "Case status updates"], hash: "legal" },
  "finance": { track: "business", tierKey: "engagement", services: ["Lead qualification", "Appointment booking", "Compliance-ready responses"], hash: "finance" },
  "retail": { track: "business", tierKey: "goingSteady", services: ["Product inquiry handling", "Order status updates", "Customer support automation"], hash: "retail" },
  "technology": { track: "business", tierKey: "movingIn", services: ["Technical support triage", "Demo scheduling", "Lead nurturing workflows"], hash: "technology" },
  
  // Passion project track solutions
  "creative": { track: "passion", tierKey: "coffeeDate", services: ["Booking & inquiry handling", "Portfolio showcase support", "Client follow-ups"], hash: "creative" },
  "education": { track: "passion", tierKey: "goingSteady", services: ["Student inquiry handling", "Class scheduling", "Progress update reminders"], hash: "education" },
  "events": { track: "passion", tierKey: "goingSteady", services: ["Event booking management", "RSVP tracking", "Vendor coordination"], hash: "events" },
  "travel": { track: "passion", tierKey: "goingSteady", services: ["Trip inquiry handling", "Booking confirmations", "Itinerary reminders"], hash: "travel" },
  
  // Life track solutions
  "wellness": { track: "life", tierKey: "coffeeDate", services: ["Appointment scheduling", "Session reminders", "Personal goal tracking"], hash: "wellness" },
  "coaching": { track: "life", tierKey: "goingSteady", services: ["Session booking", "Progress check-ins", "Goal milestone tracking"], hash: "coaching" },
  "personal": { track: "life", tierKey: "coffeeDate", services: ["Daily task reminders", "Calendar coordination", "Life admin automation"], hash: "personal" },
};

// Helper to find metadata for an agent based on role
const findSolutionMetadata = (role: string) => {
  const roleLower = role.toLowerCase();
  for (const [keyword, metadata] of Object.entries(solutionMetadata)) {
    if (roleLower.includes(keyword)) {
      return metadata;
    }
  }
  // Default fallback
  return { track: "business" as const, tierKey: "goingSteady" as const, services: ["Smart call handling", "Lead capture", "Follow-up automation"], hash: "general" };
};

// Category keywords to match against agent roles
const CATEGORY_KEYWORDS: Record<string, string[]> = {
  "Automotive": ["automotive", "car", "vehicle", "auto"],
  "Business": ["business", "corporate", "office", "consultant"],
  "Creative Arts": ["creative", "art", "music", "design", "photo", "video", "media"],
  "Education": ["education", "tutor", "teacher", "school", "learning", "coach"],
  "Events": ["event", "wedding", "party", "entertainment"],
  "Finance": ["finance", "financial", "accounting", "tax", "insurance", "bank"],
  "Healthcare": ["health", "medical", "dental", "doctor", "clinic", "therapy", "wellness", "fitness"],
  "Home Services": ["home", "plumber", "plumbing", "electric", "hvac", "cleaning", "contractor", "repair"],
  "Legal": ["legal", "law", "attorney", "lawyer"],
  "Real Estate": ["real estate", "realtor", "property", "realty"],
  "Retail": ["retail", "shop", "store", "sales", "e-commerce"],
  "Technology": ["tech", "software", "it ", "developer", "saas"],
  "Travel": ["travel", "tourism", "hotel", "vacation", "booking"],
};

// Helper to determine which category an agent belongs to
const getAgentCategory = (role: string): string | null => {
  const roleLower = role.toLowerCase();
  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.some(keyword => roleLower.includes(keyword))) {
      return category;
    }
  }
  return null;
};

// Helper to generate cache key matching edge function logic
const generateCacheKey = async (voiceId: string, text: string): Promise<string> => {
  const encoder = new TextEncoder();
  const data = encoder.encode(`gemini-wav-v2-${voiceId}:${text}`);
  const hashBuffer = await window.crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  return `${voiceId}/${hashHex.substring(0, 32)}.wav`;
};

const Solutions = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [playingAgentId, setPlayingAgentId] = useState<string | null>(null);
  const [loadingVoiceId, setLoadingVoiceId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [phraseIndex, setPhraseIndex] = useState(0);

  // Rotate headline phrases
  useEffect(() => {
    const interval = setInterval(() => {
      setPhraseIndex((prev) => (prev + 1) % HEADLINE_PHRASES.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  // Fetch and play voice preview on-demand (checks cache first)
  const handleVoicePreview = async (agent: { id: string; name: string; voice_name: string | null; first_message: string | null }) => {
    // Stop current audio if playing
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = "";
      audioRef.current = null;
      setPlayingAgentId(null);
    }

    // If clicking the same agent, just stop
    if (playingAgentId === agent.id) {
      return;
    }

    if (!agent.voice_name || !agent.first_message) {
      toast.error("Voice not configured for this agent");
      return;
    }

    setLoadingVoiceId(agent.id);

    try {
      // Generate cache key and try to get signed URL
      const cacheKey = await generateCacheKey(agent.voice_name, agent.first_message);
      const { data: signedUrlData, error: signedUrlError } = await supabase.storage
        .from("voice-previews")
        .createSignedUrl(cacheKey, 3600);

      if (signedUrlError || !signedUrlData?.signedUrl) {
        toast.error("Voice preview not yet generated. Please try again later.");
        setLoadingVoiceId(null);
        return;
      }

      const audio = new Audio(signedUrlData.signedUrl);
      audio.preload = "auto";
      audioRef.current = audio;
      setPlayingAgentId(agent.id);
      setLoadingVoiceId(null);

      audio.onended = () => {
        setPlayingAgentId(null);
        audioRef.current = null;
      };

      audio.onerror = () => {
        toast.error("Voice preview unavailable");
        setPlayingAgentId(null);
        audioRef.current = null;
      };

      await audio.play();
    } catch (error) {
      console.error("Voice preview error:", error);
      toast.error("Voice preview unavailable");
      setPlayingAgentId(null);
      setLoadingVoiceId(null);
    }
  };

  // Fetch agents with their advanced settings - solutions showcase agents first (top 6), then others
  const { data: agents = [], isLoading, error: agentsQueryError } = useQuery({
    queryKey: ["solutions-agents-with-voice-urls"],
    queryFn: async () => {
      // Fetch solutions showcase agents first (top 6 by solutions_priority)
      // These are SEPARATE from Featured Agents - they're demo agents for specific use cases
      const { data: showcaseAgents, error: showcaseError } = await supabase
        .from("agents")
        .select("*")
        .eq("is_active", true)
        .eq("is_solutions_showcase", true)
        .order("solutions_priority", { ascending: true, nullsFirst: false })
        .limit(6);

      if (showcaseError) throw showcaseError;

      // Fetch remaining agents (not in solutions showcase top 6)
      const showcaseIds = (showcaseAgents || []).map(a => a.id);
      const { data: otherAgents, error: othersError } = await supabase
        .from("agents")
        .select("*")
        .eq("is_active", true)
        .order("name", { ascending: true });

      if (othersError) throw othersError;

      // Filter out the showcase agents we already have and combine
      const nonShowcaseAgents = (otherAgents || []).filter(a => !showcaseIds.includes(a.id));
      const allAgents = [...(showcaseAgents || []), ...nonShowcaseAgents];
      
      // Fetch advanced settings for first_message
      const agentIds = allAgents.map(a => a.id);
      const { data: advancedSettings } = await supabase
        .from("agent_advanced_settings")
        .select("agent_id, first_message")
        .in("agent_id", agentIds);
      
      // Create a map of agent_id -> first_message
      const firstMessageMap = new Map(
        (advancedSettings || []).map(s => [s.agent_id, s.first_message])
      );
      
      // Just check if agent has voice config - don't check storage for each one
      // Voice preview will be fetched on-demand when user clicks play
      const agentsWithVoiceConfig = allAgents.map((agent, index) => {
        const firstMessage = firstMessageMap.get(agent.id);
        const hasVoiceConfig = !!(agent.voice_name && firstMessage);
        
        return {
          ...agent,
          first_message: firstMessage || null,
          hasVoiceConfig,
          isSolutionsShowcaseTop6: index < (showcaseAgents?.length || 0),
          // Will be populated on-demand when play is clicked
          voicePreviewUrl: null as string | null
        };
      });
      
      return agentsWithVoiceConfig;
    },
  });

  // Compute available categories based on actual agents
  const availableCategories = useMemo(() => {
    const categories = new Set<string>();
    agents.forEach(agent => {
      const category = getAgentCategory(agent.role);
      if (category) {
        categories.add(category);
      }
    });
    // Sort alphabetically and add "All" at the start
    return ["All", ...Array.from(categories).sort()];
  }, [agents]);

  // Reset to "All" if selected category no longer has agents
  useEffect(() => {
    if (selectedCategory !== "All" && !availableCategories.includes(selectedCategory)) {
      setSelectedCategory("All");
    }
  }, [availableCategories, selectedCategory]);

  const filteredAgents = agents.filter((agent) => {
    const matchesSearch =
      agent.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      agent.role.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (agent.description?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false);

    const matchesCategory =
      selectedCategory === "All" ||
      getAgentCategory(agent.role) === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      
      <main className="flex-1">
        {/* Compact Header with Inline Search */}
        <section className="px-4 pt-6 pb-4 bg-background border-b border-border/50">
          <div className="max-w-7xl mx-auto">
            {/* Title Row - Centered */}
            <div className="text-center mb-4">
              <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-foreground">
                <BrandText 
                  className="text-[1em]" 
                  useHeaderFooterPattern 
                /> for Every Industry
              </h1>
              
              {/* Animated Typewriter Subheadline */}
              <div className="h-8 mt-2 flex items-center justify-center">
                <AnimatePresence mode="wait">
                  <motion.p
                    key={phraseIndex}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.4 }}
                    className="text-lg md:text-xl text-muted-foreground"
                  >
                    {HEADLINE_PHRASES[phraseIndex]}
                  </motion.p>
                </AnimatePresence>
              </div>
              
              {/* Inline Search */}
              <div className="relative w-full max-w-md mx-auto mt-4">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by Industry, Position, or Agent Name..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-9 text-sm bg-muted/50 border-border"
                />
              </div>
            </div>

            {/* Compact Category Pills */}
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {availableCategories.map((category) => (
                <button
                  key={category}
                  onClick={() => setSelectedCategory(category)}
                  className={`px-3 py-1 text-xs font-medium rounded-full transition-colors ${
                    selectedCategory === category
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  {category}
                </button>
              ))}
              <span className="ml-2 text-xs text-muted-foreground">
                {filteredAgents.length} agent{filteredAgents.length !== 1 ? "s" : ""}
              </span>
            </div>
          </div>
        </section>

        {/* Solutions Grid */}
        <section className="px-2 py-4 bg-background">
          <div className="max-w-7xl mx-auto">
            {isLoading ? (
              <p className="text-center text-muted-foreground">Loading solutions...</p>
            ) : filteredAgents.length === 0 ? (
              <p className="text-center text-muted-foreground py-12">
                No solutions found matching your criteria.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
                {filteredAgents.map((agent) => {
                  const typedAgent = agent as typeof agent & { hasVoiceConfig: boolean; first_message: string | null };
                  const hasVoiceConfig = typedAgent.hasVoiceConfig;
                  const isLoadingVoice = loadingVoiceId === agent.id;
                  const isPlaying = playingAgentId === agent.id;
                  const agentColor = agent.primary_color || 'hsl(var(--primary))';

                  return (
                    <div 
                      key={agent.id}
                      className="bg-card border border-border rounded-xl shadow-md hover:shadow-xl transition-shadow duration-300 px-2 py-4 h-[300px] flex flex-col cursor-pointer group"
                      style={{ borderTopWidth: '4px', borderTopColor: agentColor }}
                      onClick={() => navigate(`/chat/${agent.id}`)}
                    >
                      {/* Avatar with colored ring */}
                      <div className="relative w-12 h-12 mx-auto mb-2 flex-shrink-0">
                        <div 
                          className="w-12 h-12 rounded-full overflow-hidden"
                          style={{ boxShadow: `0 0 0 2px ${agentColor}` }}
                        >
                          {agent.avatar_url ? (
                            <img
                              src={agent.avatar_url}
                              alt={agent.name}
                              loading="lazy"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div 
                              className="w-full h-full flex items-center justify-center text-lg font-bold text-white"
                              style={{ backgroundColor: agentColor }}
                            >
                              {agent.name.charAt(0)}
                            </div>
                          )}
                        </div>
                      </div>
                      
                      {/* Name */}
                      <h3 
                        className="text-lg font-bold mb-0.5 text-center leading-tight flex-shrink-0"
                        style={{ color: agentColor }}
                      >
                        {agent.name}
                      </h3>
                      
                      {/* Role */}
                      <p className="text-sm font-bold mb-2 text-center text-foreground flex-shrink-0 line-clamp-2">
                        {agent.role}
                      </p>
                      
                      {/* Description */}
                      <div className="flex-1 flex items-start justify-center min-h-[3rem]">
                        <p className="text-sm text-muted-foreground leading-snug text-center line-clamp-3">
                          {agent.description}
                        </p>
                      </div>

                      {/* Action Buttons */}
                      <div className="mt-auto pt-2 space-y-1.5 flex-shrink-0">
                        {/* Voice Preview Button */}
                        {hasVoiceConfig && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="w-full text-xs py-1 h-7"
                            style={{ borderColor: agentColor, color: agentColor }}
                            disabled={isLoadingVoice}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleVoicePreview({
                                id: agent.id,
                                name: agent.name,
                                voice_name: agent.voice_name,
                                first_message: typedAgent.first_message
                              });
                            }}
                          >
                            <Volume2 className={`w-3 h-3 mr-1 ${isLoadingVoice || isPlaying ? 'animate-pulse' : ''}`} />
                            {isLoadingVoice ? 'Loading...' : isPlaying ? 'Playing...' : `Hear ${agent.name}`}
                          </Button>
                        )}
                        
                        {/* Try Agent Button */}
                        <Button
                          size="sm"
                          className="w-full text-xs py-1 h-7 text-white hover:opacity-90"
                          style={{ backgroundColor: agentColor }}
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/chat/${agent.id}`);
                          }}
                        >
                          <Play className="w-3 h-3 mr-1" />
                          Speak with {agent.name}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default Solutions;
