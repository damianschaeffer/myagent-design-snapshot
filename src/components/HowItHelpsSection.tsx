import { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowRight, Heart } from "lucide-react";
import { useTheme } from "next-themes";
import BrandText from "@/components/BrandText";
const HowItHelpsSection = () => {
  const {
    resolvedTheme
  } = useTheme();
  const sectionRef = useRef<HTMLElement>(null);
  const wasInViewRef = useRef(false);
  const [resetTrigger, setResetTrigger] = useState(0);

  // Viewport-driven reset: always start at primary blue when entering section
  useEffect(() => {
    if (!sectionRef.current) return;
    const observer = new IntersectionObserver(entries => {
      const [entry] = entries;
      const isCurrentlyInView = entry.isIntersecting;

      // If section just entered the viewport (was out, now in), trigger reset
      if (isCurrentlyInView && !wasInViewRef.current) {
        setResetTrigger(prev => prev + 1);
      }
      wasInViewRef.current = isCurrentlyInView;
    }, {
      threshold: 0.2
    });
    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);
  const tracks = [{
    titlePrefix: "Run",
    titleHighlight: "My",
    titleSuffix: "Business",
    desc: "I'm a business owner who needs help with getting my calls answered, appointments booked and pipeline moving!",
    color: "#10B981",
    trackId: "business" as const,
    tier: "going-steady" as const,
    icon: <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
        </svg>
  }, {
    titlePrefix: "Run",
    titleHighlight: "My",
    titleSuffix: "Project",
    desc: "I'm a creator who needs help with my side hustle, hobby, community endeavor or any passion project that deserves more attention!",
    color: "#EF4444",
    trackId: "passion" as const,
    tier: "coffee-date" as const,
    icon: <Heart className="w-6 h-6 text-white" />
  }, {
    titlePrefix: "Run",
    titleHighlight: "My",
    titleSuffix: "Life",
    desc: "I'm a busy person who needs help with my hectic work schedule, personal commitments and daily life in general!",
    color: "#3B82F6",
    trackId: "life" as const,
    tier: "coffee-date" as const,
    icon: <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
  }];
  return <section ref={sectionRef} id="how-it-helps" className="px-4 py-16 md:py-24 bg-background scroll-mt-16">
      <div className="max-w-5xl mx-auto">
        <motion.div initial={{
        y: 20,
        opacity: 0
      }} whileInView={{
        y: 0,
        opacity: 1
      }} viewport={{
        once: true
      }} transition={{
        duration: 0.6
      }} className="text-center mb-12">
          <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold leading-relaxed">
            <BrandText className="text-[1em]" colors={["#3B82F6", "#3B82F6", "#10B981", "#3B82F6", "#3B82F6", "#EF4444"]} intervalMs={3500} resetTrigger={resetTrigger} />{" "}
            <span className="text-foreground">is Built for Business Owners</span>
          </h2>
          <p className="text-2xl md:text-3xl lg:text-4xl font-bold text-foreground mt-4">
            ...and Anyone Who Runs their Own Show!
          </p>
          <motion.p initial={{
          y: 20,
          opacity: 0
        }} whileInView={{
          y: 0,
          opacity: 1
        }} viewport={{
          once: true
        }} transition={{
          duration: 0.5,
          delay: 0.2
        }} className="text-lg md:text-xl text-muted-foreground max-w-3xl mx-auto mt-4 italic">
            Whether you run a business, a passion project, or just your packed calendar — let's start with what matters most to you.
          </motion.p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          {tracks.map((track, index) => <motion.div key={index} initial={{
          y: 30,
          opacity: 0
        }} whileInView={{
          y: 0,
          opacity: 1
        }} viewport={{
          once: true
        }} transition={{
          delay: index * 0.1,
          duration: 0.5
        }} whileHover={{
          y: -4,
          transition: {
            duration: 0.3
          }
        }} className="group cursor-pointer" onClick={() => {
          document.getElementById('agents')?.scrollIntoView({
            behavior: 'smooth'
          });
          setTimeout(() => window.dispatchEvent(new CustomEvent('highlight-agents', {
            detail: {
              track: track.trackId,
              tier: track.tier
            }
          })), 400);
        }}>
              <div className="h-full bg-card border border-border rounded-xl shadow-md p-6 hover:shadow-xl transition-shadow duration-300" style={{
            borderTop: `4px solid ${track.color}`
          }}>
                <div className="w-12 h-12 mb-4 rounded-lg flex items-center justify-center mx-auto" style={{
              backgroundColor: track.color
            }}>
                  {track.icon}
                </div>
                <h3 className="text-2xl font-bold mb-2 text-center text-foreground">
                  {track.titlePrefix}{' '}
                  <span className="relative inline-block">
                    <span style={{
                  color: track.color
                }}>{track.titleHighlight}</span>
                    <span>{track.titleSuffix}</span>
                  </span>
                </h3>
                <p className="text-base text-muted-foreground mb-4 text-center leading-relaxed">
                  {track.desc}
                </p>
                <div className="flex flex-col items-center gap-3 mt-4">
                  <Button className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-base font-semibold text-white hover:opacity-90 hover:shadow-lg transition-all" style={{
                backgroundColor: track.color
              }} onClick={e => {
                e.stopPropagation();
                document.getElementById('agents')?.scrollIntoView({
                  behavior: 'smooth'
                });
                setTimeout(() => window.dispatchEvent(new CustomEvent('highlight-agents', {
                  detail: {
                    track: track.trackId,
                    tier: track.tier
                  }
                })), 400);
              }}>
                    Start Here
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </motion.div>)}
        </div>
      </div>
    </section>;
};
export { HowItHelpsSection };