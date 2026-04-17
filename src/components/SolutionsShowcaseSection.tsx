import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Volume2, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import BrandText from '@/components/BrandText';
import { supabase } from '@/integrations/supabase/client';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
// Animation variants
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
// Rotating headline phrases (alternating H2 effect)
const HEADLINE_PHRASES = [
  "Speak with MyAgent reps already working in the field!",
  "Pick one you like best and customize more if needed!",
];

export const SolutionsShowcaseSection = () => {
  const navigate = useNavigate();
  const sectionRef = useRef<HTMLElement>(null);
  const wasInViewRef = useRef(false);
  const [isPaused, setIsPaused] = useState(false);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [loadingVoiceId, setLoadingVoiceId] = useState<string | null>(null);
  const [currentAudio, setCurrentAudio] = useState<HTMLAudioElement | null>(null);
  const [currentLogoColor, setCurrentLogoColor] = useState("#3B82F6");
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [resetTrigger, setResetTrigger] = useState(0);

  // Viewport-driven reset: always start fresh when entering section
  useEffect(() => {
    if (!sectionRef.current) return;
    const observer = new IntersectionObserver(entries => {
      const [entry] = entries;
      const isCurrentlyInView = entry.isIntersecting;

      // If section just entered the viewport (was out, now in), trigger reset
      if (isCurrentlyInView && !wasInViewRef.current) {
        setResetTrigger(prev => prev + 1);
        setPhraseIndex(0); // Reset headline phrase too
      }
      wasInViewRef.current = isCurrentlyInView;
    }, {
      threshold: 0.2
    });
    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  // Rotate headline phrases
  useEffect(() => {
    const interval = setInterval(() => {
      setPhraseIndex((prev) => (prev + 1) % HEADLINE_PHRASES.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  // Fetch solutions showcase agents from database (top 6 by solutions_priority)
  const { data: solutionsAgents, isLoading } = useQuery({
    queryKey: ['solutions-showcase-agents-section'],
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

  // Handle voice preview playback
  const handleVoicePreview = async (agent: NonNullable<typeof solutionsAgents>[0]) => {
    if (currentAudio) {
      currentAudio.pause();
      currentAudio.currentTime = 0;
      setCurrentAudio(null);
      setPlayingId(null);
    }

    if (playingId === agent.id) return;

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

  // Don't render if no solutions agents
  if (isLoading || !solutionsAgents || solutionsAgents.length === 0) {
    return null;
  }

  return (
    <section ref={sectionRef} className="py-12 md:py-16 px-4 bg-muted/20 dark:bg-primary/5">
      <div className="container mx-auto max-w-6xl">
        {/* Header with rotating headlines */}
        <motion.div 
          className="text-center mb-8"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold text-foreground mb-3">
            <BrandText 
              className="text-[1em]" 
              useHeaderFooterPattern 
              onColorChange={setCurrentLogoColor}
              resetTrigger={resetTrigger}
            /> for Every Industry
          </h2>
          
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
        </motion.div>

        {/* Agent Cards */}
        <div 
          className="relative"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          <motion.div 
            className="flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory scrollbar-thin scrollbar-thumb-muted scrollbar-track-transparent lg:overflow-visible lg:justify-center"
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-50px" }}
            style={{ scrollbarWidth: 'thin' }}
          >
            {solutionsAgents.map((agent, index) => {
              const agentColor = agent.primary_color || 'hsl(var(--primary))';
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
                  <div
                    className="bg-card border border-border rounded-xl shadow-md hover:shadow-xl transition-shadow duration-300 px-2 py-5 h-[320px] flex flex-col relative cursor-pointer"
                    style={{ borderTopWidth: '4px', borderTopColor: agentColor }}
                    onClick={() => navigate('/solutions')}
                  >
                    {/* Avatar with colored ring */}
                    <div className="relative w-14 h-14 mx-auto mb-3 flex-shrink-0">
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
                    
                    {/* Name */}
                    <h3 
                      className="text-xl font-bold mb-0.5 text-center leading-tight flex-shrink-0"
                      style={{ color: agentColor }}
                    >
                      {agent.name}
                    </h3>
                    
                    {/* Role */}
                    <p className="text-sm font-bold mb-2 text-center text-foreground flex-shrink-0">
                      {agent.role}
                    </p>
                    
                    {/* Description */}
                    <div className="flex-1 flex items-start justify-center min-h-[4rem]">
                      <p className="text-sm text-muted-foreground leading-snug text-center">
                        {agent.description}
                      </p>
                    </div>

                    {/* Voice Preview Button */}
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

                    {/* CTA Button */}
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
        </div>

        {/* CTA */}
        <div className="text-center mt-8">
          <Link 
            to="/solutions"
            className="inline-flex items-center gap-2 text-lg font-semibold px-3 py-1.5 rounded-lg text-white transition-all duration-300 hover:opacity-90 hover:shadow-lg group"
            style={{ backgroundColor: currentLogoColor }}
          >
            Explore More Real Life Solutions
            <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </div>
    </section>
  );
};

export default SolutionsShowcaseSection;
