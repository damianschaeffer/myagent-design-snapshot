import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Volume2, Play, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import BrandName from '@/components/BrandName';
import BrandText from '@/components/BrandText';

import { supabase } from '@/integrations/supabase/client';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';

// Animation variants matching RelationshipJourney
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.1,
    },
  },
};

const cardVariants = {
  hidden: { opacity: 0, x: 20, scale: 0.98 },
  visible: { 
    opacity: 1, 
    x: 0, 
    scale: 1,
    transition: {
      type: "spring" as const,
      stiffness: 120,
      damping: 18,
    },
  },
};

// Generate cache key for voice preview
const generateCacheKey = async (voiceId: string, text: string): Promise<string> => {
  const encoder = new TextEncoder();
  const data = encoder.encode(`${voiceId}:${text}`);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  return `${hashHex}.mp3`;
};

// Colors for rotation (matching header/footer pattern)
const ROTATING_COLORS = [
  "#3B82F6", // blue
  "#10B981", // green
  "#3B82F6", // blue
  "#EF4444", // red
  "#3B82F6", // blue
  "#8B5CF6", // purple
  "#3B82F6", // blue
  "#F97316", // orange
  "#3B82F6", // blue
  "#06B6D4", // cyan
];

const ROTATION_SEQUENCE = [8000, 4000, 8000, 4000, 8000, 4000, 8000, 4000, 8000, 4000];

const SolutionsShowcase = () => {
  const navigate = useNavigate();
  const [isPaused, setIsPaused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [loadingVoiceId, setLoadingVoiceId] = useState<string | null>(null);
  const [currentAudio, setCurrentAudio] = useState<HTMLAudioElement | null>(null);
  const [colorIndex, setColorIndex] = useState(0);

  // Rotate color for CTA button
  useEffect(() => {
    const duration = ROTATION_SEQUENCE[colorIndex];
    const timeout = setTimeout(() => {
      setColorIndex((prev) => (prev + 1) % ROTATING_COLORS.length);
    }, duration);
    return () => clearTimeout(timeout);
  }, [colorIndex]);

  // Fetch solutions showcase agents from database (top 6 by solutions_priority)
  // These are SEPARATE from Featured Agents - they're demo agents for specific use cases
  const { data: featuredAgents, isLoading } = useQuery({
    queryKey: ['solutions-showcase-agents'],
    queryFn: async () => {
      const { data: agents, error } = await supabase
        .from('agents')
        .select(`
          id,
          name,
          role,
          description,
          avatar_url,
          primary_color,
          voice_name,
          is_solutions_showcase,
          solutions_priority,
          agent_advanced_settings (first_message)
        `)
        .eq('is_active', true)
        .eq('is_solutions_showcase', true)
        .order('solutions_priority', { ascending: true, nullsFirst: false })
        .order('name')
        .limit(6);

      if (error) throw error;
      return agents || [];
    },
  });

  // Auto-rotate every 4 seconds
  useEffect(() => {
    if (isPaused || !featuredAgents?.length) return;
    const interval = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % featuredAgents.length);
    }, 4000);
    return () => clearInterval(interval);
  }, [isPaused, featuredAgents?.length]);

  // Handle voice preview playback
  const handleVoicePreview = async (agent: typeof featuredAgents[0]) => {
    // Stop current audio if playing
    if (currentAudio) {
      currentAudio.pause();
      currentAudio.currentTime = 0;
      setCurrentAudio(null);
      setPlayingId(null);
    }

    // If clicking the same agent, just stop
    if (playingId === agent.id) return;

    // Handle both array and object formats from Supabase join
    const advSettings = Array.isArray(agent.agent_advanced_settings) 
      ? agent.agent_advanced_settings[0] 
      : agent.agent_advanced_settings;
    const firstMessage = advSettings?.first_message;
    if (!agent.voice_name || !firstMessage) return;

    setLoadingVoiceId(agent.id);

    try {
      const cacheKey = await generateCacheKey(agent.voice_name, firstMessage);
      const { data: signedUrlData, error } = await supabase.storage
        .from('voice-previews')
        .createSignedUrl(cacheKey, 3600);

      if (error || !signedUrlData?.signedUrl) {
        console.error('Voice preview not available:', error);
        setLoadingVoiceId(null);
        return;
      }

      const audio = new Audio(signedUrlData.signedUrl);
      audio.onended = () => {
        setPlayingId(null);
        setCurrentAudio(null);
      };
      audio.onerror = () => {
        setPlayingId(null);
        setCurrentAudio(null);
      };

      await audio.play();
      setCurrentAudio(audio);
      setPlayingId(agent.id);
    } catch (err) {
      console.error('Error playing voice preview:', err);
    } finally {
      setLoadingVoiceId(null);
    }
  };

  const handleTryAgent = (agentId: string) => {
    navigate(`/chat/${agentId}`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="py-16 md:py-24 px-4">
          <div className="container mx-auto max-w-6xl">
            <div className="text-center mb-12">
              <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-4">
                <BrandText className="text-3xl md:text-4xl lg:text-5xl" /> for Every Industry
              </h1>
              <p className="text-lg md:text-xl text-muted-foreground max-w-3xl mx-auto">
                Speak with <BrandText className="text-lg md:text-xl" useHeaderFooterPattern /> reps already working in the field!
              </p>
            </div>

            {/* Agent Cards - Matching Promise/Superpower style */}
            <div 
              className="relative"
              onMouseEnter={() => setIsPaused(true)}
              onMouseLeave={() => setIsPaused(false)}
            >
              {isLoading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
                </div>
              ) : featuredAgents && featuredAgents.length > 0 ? (
                <>
                  {/* Horizontal Scroll Container - matches RelationshipJourney */}
                  <motion.div 
                    className="flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory scrollbar-thin scrollbar-thumb-muted scrollbar-track-transparent lg:overflow-visible lg:justify-center"
                    variants={containerVariants}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, margin: "-50px" }}
                    style={{ scrollbarWidth: 'thin' }}
                  >
                    {featuredAgents.map((agent, index) => {
                      const agentColor = agent.primary_color || 'hsl(var(--primary))';
                      // Handle both array and object formats from Supabase join
                      const advSettings = Array.isArray(agent.agent_advanced_settings) 
                        ? agent.agent_advanced_settings[0] 
                        : agent.agent_advanced_settings;
                      const hasVoiceConfig = Boolean(agent.voice_name && advSettings?.first_message);
                      const isPlaying = playingId === agent.id;
                      const isLoadingVoice = loadingVoiceId === agent.id;

                      return (
                        <motion.div
                          key={agent.id}
                          variants={cardVariants}
                          className="group flex-shrink-0 snap-center w-[260px] lg:w-[180px] xl:w-[200px]"
                        >
                          {/* Card matching Promise/Superpower style */}
                          <div
                            className="bg-card border border-border rounded-xl shadow-md hover:shadow-xl transition-shadow duration-300 px-2 py-5 h-[320px] flex flex-col relative cursor-pointer"
                            style={{ borderTopWidth: '4px', borderTopColor: agentColor }}
                            onClick={() => handleTryAgent(agent.id)}
                          >
                            {/* Avatar with colored ring */}
                            <div className="relative w-14 h-14 mx-auto mb-3 flex-shrink-0">
                              {/* Avatar */}
                              <Avatar 
                                className="relative w-14 h-14"
                                style={{ boxShadow: `0 0 0 2px ${agentColor}` }}
                              >
                                <AvatarImage src={agent.avatar_url || ''} alt={agent.name} />
                                <AvatarFallback style={{ backgroundColor: agentColor, color: 'white' }}>
                                  {agent.name?.charAt(0) || 'A'}
                                </AvatarFallback>
                              </Avatar>
                            </div>
                            
                            {/* Name - colored */}
                            <h3 
                              className="text-xl font-bold mb-0.5 text-center leading-tight flex-shrink-0"
                              style={{ color: agentColor }}
                            >
                              {agent.name}
                            </h3>
                            
                            {/* Role - bold to separate from description */}
                            <p className="text-sm font-bold mb-2 text-center text-foreground flex-shrink-0">
                              {agent.role}
                            </p>
                            
                            {/* Description - flex-1 to fill space */}
                            <div className="flex-1 flex items-start justify-center min-h-[4rem]">
                              <p className="text-sm text-muted-foreground leading-snug text-center">
                                {agent.description}
                              </p>
                            </div>

                            {/* Voice Preview Button - pinned above CTA */}
                            {hasVoiceConfig && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="w-full mb-2 flex-shrink-0 gap-1"
                                style={{ borderColor: agentColor, color: agentColor }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleVoicePreview(agent);
                                }}
                                disabled={isLoadingVoice}
                              >
                                {isLoadingVoice ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <Volume2 className="w-4 h-4" style={{ color: isPlaying ? agentColor : undefined }} />
                                )}
                                {isLoadingVoice ? 'Loading...' : isPlaying ? 'Playing...' : `Hear ${agent.name}'s Voice`}
                              </Button>
                            )}

                            {/* CTA Button - pinned to bottom */}
                            <button
                              className="w-full py-2 px-4 rounded-lg text-sm font-semibold text-white transition-all duration-200 hover:opacity-90 hover:shadow-lg flex-shrink-0"
                              style={{ backgroundColor: agentColor }}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleTryAgent(agent.id);
                              }}
                            >
                              Speak with {agent.name}
                            </button>
                          </div>
                        </motion.div>
                      );
                    })}
                  </motion.div>

                  {/* Pagination Dots */}
                  <div className="flex justify-center gap-2 mt-6 lg:hidden">
                    {featuredAgents.map((agent, index) => (
                      <button
                        key={agent.id}
                        onClick={() => setActiveIndex(index)}
                        className={`w-3 h-3 rounded-full transition-all duration-300 ${
                          index === activeIndex ? 'w-8' : 'opacity-50 hover:opacity-75'
                        }`}
                        style={{ 
                          backgroundColor: index === activeIndex 
                            ? (agent.primary_color || 'hsl(var(--primary))') 
                            : 'currentColor' 
                        }}
                        aria-label={`Go to ${agent.name}`}
                      />
                    ))}
                  </div>

                  {/* Scroll hint - Mobile only */}
                  <motion.p
                    initial={{ opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.3 }}
                    className="text-center text-sm text-muted-foreground mt-4 lg:hidden"
                  >
                    ← Swipe to explore →
                  </motion.p>
                </>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  No solutions showcase agents available. Toggle "Solutions Showcase" and set priority (1-6) in the admin panel.
                </div>
              )}
            </div>

            {/* CTA */}
            <div className="text-center mt-12">
              <Link 
                to="/solutions" 
                className="inline-flex items-center gap-2 text-lg font-semibold px-6 py-3 rounded-lg text-white transition-all duration-300 hover:opacity-90 hover:shadow-lg group"
                style={{ backgroundColor: ROTATING_COLORS[colorIndex] }}
              >
                Browse All Agents in Various Industry Applications
                <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </div>
        </section>

        {/* Placeholder for more content */}
        <section className="py-16 px-4 bg-muted/30">
          <div className="container mx-auto max-w-4xl text-center">
            <h2 className="text-2xl font-bold mb-4">More Solutions Coming Soon</h2>
            <p className="text-muted-foreground">
              This page is under development. We're building out showcases for each industry with interactive demos and detailed capability breakdowns.
            </p>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default SolutionsShowcase;
