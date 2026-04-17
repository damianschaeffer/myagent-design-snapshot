import { useState, useCallback, useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import useEmblaCarousel from "embla-carousel-react";
import { motion, AnimatePresence } from "framer-motion";
import { FullAgentShowcaseCard } from "@/components/FullAgentShowcaseCard";
import BrandName from "./BrandName";

interface Agent {
  id: string;
  name: string;
  role: string;
  description: string | null;
  avatar_url: string | null;
  primary_color: string | null;
  secondary_color?: string | null;
  glow_color: string | null;
  personality_traits?: string[] | null;
  personality_description?: string | null;
  voice_intro_url?: string | null;
}

interface AgentCarouselProps {
  agents: Agent[];
  onOpenVideo?: () => void;
}

// Typewriter phrases that cycle
const TYPEWRITER_PHRASES = [
  "AI that listens. Responds. Remembers.",
  "Tap the call button. Experience the magic.",
  "Real-time insights. Zero learning curve.",
];

export const AgentCarousel = ({ agents, onOpenVideo }: AgentCarouselProps) => {
  // Single slide per view for full 3-panel showcase
  const [emblaRef, emblaApi] = useEmblaCarousel(
    { 
      loop: true, 
      align: "center",
      slidesToScroll: 1,
    }
  );
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isHighlighted, setIsHighlighted] = useState(false);
  const [phraseIndex, setPhraseIndex] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);
  const wasInViewRef = useRef(false);

  // Cycle through typewriter phrases
  useEffect(() => {
    const interval = setInterval(() => {
      setPhraseIndex((prev) => (prev + 1) % TYPEWRITER_PHRASES.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  // Find Sophia's index (she's the default agent to scroll to)
  const sophiaIndex = agents.findIndex(
    agent => agent.name.toLowerCase() === 'sophia'
  );

  // Reset to Sophia whenever section comes into view
  useEffect(() => {
    if (!sectionRef.current) return;
    
    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        const isCurrentlyInView = entry.isIntersecting;
        
        // If section just entered the viewport (was out, now in), reset to Sophia
        if (isCurrentlyInView && !wasInViewRef.current) {
          if (emblaApi && sophiaIndex >= 0) {
            emblaApi.scrollTo(sophiaIndex, true); // true = instant jump, no animation
          }
        }
        
        wasInViewRef.current = isCurrentlyInView;
      },
      { threshold: 0.3 } // Trigger when 30% of section is visible
    );
    
    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, [emblaApi, sophiaIndex]);

  // Listen for scroll-to-agents events to trigger highlight animation and scroll to Sophia
  useEffect(() => {
    const handleHighlight = (event: Event) => {
      const customEvent = event as CustomEvent;
      
      // Scroll to Sophia if she exists
      if (emblaApi && sophiaIndex >= 0) {
        emblaApi.scrollTo(sophiaIndex);
      }
      
      // Store context if provided
      if (customEvent.detail) {
        sessionStorage.setItem('agentContext', JSON.stringify(customEvent.detail));
      }
      
      setIsHighlighted(true);
      setTimeout(() => setIsHighlighted(false), 1500);
    };

    window.addEventListener('highlight-agents', handleHighlight);
    return () => window.removeEventListener('highlight-agents', handleHighlight);
  }, [emblaApi, sophiaIndex]);

  // Check for stored context on mount (for cross-page navigation)
  useEffect(() => {
    const stored = sessionStorage.getItem('agentContext');
    if (stored && emblaApi && sophiaIndex >= 0) {
      emblaApi.scrollTo(sophiaIndex);
      setIsHighlighted(true);
      setTimeout(() => setIsHighlighted(false), 1500);
      // Clear after using
      sessionStorage.removeItem('agentContext');
    }
  }, [emblaApi, sophiaIndex]);

  const scrollPrev = useCallback(() => {
    if (emblaApi) emblaApi.scrollPrev();
  }, [emblaApi]);

  const scrollNext = useCallback(() => {
    if (emblaApi) emblaApi.scrollNext();
  }, [emblaApi]);

  const scrollTo = useCallback(
    (index: number) => {
      if (emblaApi) emblaApi.scrollTo(index);
    },
    [emblaApi]
  );

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on("select", onSelect);
    return () => {
      emblaApi.off("select", onSelect);
    };
  }, [emblaApi, onSelect]);

  // Auto-rotate carousel every 5 seconds (to the left), pause on hover
  const [isPaused, setIsPaused] = useState(false);
  
  useEffect(() => {
    if (!emblaApi || isPaused) return;
    
    const autoRotate = setInterval(() => {
      emblaApi.scrollPrev();
    }, 5000);

    return () => clearInterval(autoRotate);
  }, [emblaApi, isPaused]);

  if (!agents || agents.length === 0) {
    return null;
  }

  // Get current agent for dynamic styling
  const currentAgent = agents[selectedIndex];
  const currentColor = currentAgent?.primary_color || "hsl(var(--primary))";

  return (
    <section 
      ref={sectionRef}
      className={`py-6 md:py-8 bg-background overflow-visible transition-all duration-700 ${
        isHighlighted ? 'ring-2 ring-primary/50 ring-offset-4 ring-offset-background rounded-3xl' : ''
      }`}
      style={{
        boxShadow: isHighlighted ? '0 0 60px hsl(var(--primary) / 0.3), inset 0 0 60px hsl(var(--primary) / 0.05)' : 'none',
      }}
      id="agents"
    >
      <div className="max-w-[1600px] mx-auto px-0 overflow-visible">
        {/* Compact Header with Typewriter */}
        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          whileInView={{ y: 0, opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-3"
        >
          <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold text-foreground leading-tight">
            Experience The{' '}
            <span className="transition-colors duration-500">
              <BrandName className="text-[1em]" myColor={currentColor} />
            </span>{' '}
            Magic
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
                {TYPEWRITER_PHRASES[phraseIndex]}
              </motion.p>
            </AnimatePresence>
          </div>
        </motion.div>

        {/* Carousel - Full 3-panel showcase */}
        <div 
          className="relative overflow-visible"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          {/* Main carousel container - overflow-visible to prevent badge clipping */}
          <div className="overflow-visible rounded-3xl" ref={emblaRef}>
            <div className="flex overflow-visible">
              {agents.map((agent) => (
                <div
                  key={agent.id}
                  className="flex-[0_0_100%] min-w-0 px-0 overflow-visible"
                >
                  {/* Compact height container for 3-panel layout */}
                  <div className="w-full h-[420px] md:h-[500px] lg:h-[560px] overflow-visible">
                    <FullAgentShowcaseCard agent={agent} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Navigation Arrows - positioned outside the carousel */}
          <Button
            variant="outline"
            size="icon"
            className="absolute left-0 md:-left-4 top-1/2 -translate-y-1/2 rounded-full bg-background/95 backdrop-blur-sm hover:bg-background z-20 border-2 shadow-lg h-12 w-12"
            style={{ borderColor: `${currentColor}50` }}
            onClick={scrollPrev}
          >
            <ChevronLeft className="h-6 w-6" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="absolute right-0 md:-right-4 top-1/2 -translate-y-1/2 rounded-full bg-background/95 backdrop-blur-sm hover:bg-background z-20 border-2 shadow-lg h-12 w-12"
            style={{ borderColor: `${currentColor}50` }}
            onClick={scrollNext}
          >
            <ChevronRight className="h-6 w-6" />
          </Button>
        </div>

        {/* Pagination Dots */}
        <div className="flex justify-center gap-3 mt-4">
          {agents.map((agent, index) => (
            <button
              key={index}
              className="h-3 rounded-full transition-all duration-300"
              style={{
                backgroundColor: index === selectedIndex 
                  ? (agent.primary_color || "hsl(var(--primary))") 
                  : "hsl(var(--muted-foreground) / 0.3)",
                width: index === selectedIndex ? "2.5rem" : "0.75rem",
                boxShadow: index === selectedIndex 
                  ? `0 0 12px ${agent.primary_color || "hsl(var(--primary))"}` 
                  : "none",
              }}
              onClick={() => scrollTo(index)}
              aria-label={`Go to ${agent.name}`}
            />
          ))}
        </div>


        {/* Video Demo Link - Hidden until video is ready */}
        {false && onOpenVideo && (
          <div className="flex justify-center mt-8">
            <button
              onClick={onOpenVideo}
              className="flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors group"
            >
              <span className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                <Play className="w-5 h-5 text-primary" />
              </span>
              <span className="text-sm underline underline-offset-2">
                Watch a 90-second example conversation
              </span>
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
