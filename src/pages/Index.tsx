import { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles, Shield, Check, Heart, TrendingUp, Star, Clock, Gift, CreditCard, Phone } from "lucide-react";
import { motion, useScroll, useTransform } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { AgentCarousel } from "@/components/AgentCarousel";
import { VideoModal } from "@/components/VideoModal";
import { TrialCTASection } from "@/components/TrialCTASection";
import BrandName from "@/components/BrandName";
import BrandText from "@/components/BrandText";
import HeroAvatar from "@/components/HeroAvatar";
import { useTheme } from "next-themes";
import { HeroVideoPlayer } from "@/components/HeroVideoPlayer";

import { RelationshipJourney } from "@/components/RelationshipJourney";
import { HowItHelpsSection } from "@/components/HowItHelpsSection";
import { SolutionsShowcaseSection } from "@/components/SolutionsShowcaseSection";
import { SectionDivider } from "@/components/SectionDivider";

// Testimonial avatars
import testimonialJessica from "@/assets/testimonial-jessica.jpg";
import testimonialSarah from "@/assets/testimonial-sarah.jpg";
import testimonialMarcus from "@/assets/testimonial-marcus.jpg";
import testimonialEmily from "@/assets/testimonial-emily.jpg";

// Typewriter effect component for dramatic text reveal
const TypewriterLine = ({ text, className, delay = 0 }: { text: string; className?: string; delay?: number }) => {
  const [displayedText, setDisplayedText] = useState("");
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const startTimer = setTimeout(() => setStarted(true), delay * 1000);
    return () => clearTimeout(startTimer);
  }, [delay]);

  useEffect(() => {
    if (!started) return;
    let index = 0;
    const interval = setInterval(() => {
      if (index <= text.length) {
        setDisplayedText(text.slice(0, index));
        index++;
      } else {
        clearInterval(interval);
      }
    }, 50);
    return () => clearInterval(interval);
  }, [started, text]);

  return <span className={className}>{displayedText}</span>;
};

// Neural network background component
const NeuralBackground = () => {
  return <div className="absolute inset-0 overflow-hidden">
      {/* Warm gradient base */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/3 via-background to-orange-500/3 dark:from-primary/5 dark:via-background dark:to-amber-500/5" />
      
      {/* Organic breathing orbs */}
      <motion.div className="absolute top-1/4 left-1/4 w-[600px] h-[600px] rounded-full bg-gradient-radial from-primary/10 via-primary/3 to-transparent blur-3xl" animate={{
      scale: [1, 1.2, 1],
      opacity: [0.15, 0.25, 0.15]
    }} transition={{
      duration: 8,
      repeat: Infinity,
      ease: "easeInOut"
    }} />
      <motion.div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] rounded-full bg-gradient-radial from-orange-500/8 via-amber-500/3 to-transparent blur-3xl" animate={{
      scale: [1.2, 1, 1.2],
      opacity: [0.2, 0.1, 0.2]
    }} transition={{
      duration: 10,
      repeat: Infinity,
      ease: "easeInOut"
    }} />
      <motion.div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full bg-gradient-radial from-violet-500/5 via-transparent to-transparent blur-3xl" animate={{
      scale: [1, 1.1, 1],
      rotate: [0, 180, 360]
    }} transition={{
      duration: 20,
      repeat: Infinity,
      ease: "linear"
    }} />
      
      {/* Floating connection particles - multi-colored to match orbs */}
      {[...Array(12)].map((_, i) => <motion.div key={`blue-${i}`} className="absolute w-1.5 h-1.5 rounded-full bg-primary/25" style={{
      left: `${Math.random() * 100}%`,
      top: `${Math.random() * 100}%`
    }} animate={{
      y: [0, -30, 0],
      x: [0, Math.random() * 20 - 10, 0],
      opacity: [0.15, 0.4, 0.15]
    }} transition={{
      duration: 4 + Math.random() * 4,
      repeat: Infinity,
      delay: Math.random() * 2,
      ease: "easeInOut"
    }} />)}
      {[...Array(8)].map((_, i) => <motion.div key={`orange-${i}`} className="absolute w-1.5 h-1.5 rounded-full bg-orange-500/25" style={{
      left: `${Math.random() * 100}%`,
      top: `${Math.random() * 100}%`
    }} animate={{
      y: [0, -25, 0],
      x: [0, Math.random() * 15 - 7, 0],
      opacity: [0.12, 0.35, 0.12]
    }} transition={{
      duration: 5 + Math.random() * 3,
      repeat: Infinity,
      delay: Math.random() * 3,
      ease: "easeInOut"
    }} />)}
      {[...Array(8)].map((_, i) => <motion.div key={`violet-${i}`} className="absolute w-1.5 h-1.5 rounded-full bg-violet-500/25" style={{
      left: `${Math.random() * 100}%`,
      top: `${Math.random() * 100}%`
    }} animate={{
      y: [0, -35, 0],
      x: [0, Math.random() * 18 - 9, 0],
      opacity: [0.1, 0.32, 0.1]
    }} transition={{
      duration: 6 + Math.random() * 4,
      repeat: Infinity,
      delay: Math.random() * 2.5,
      ease: "easeInOut"
    }} />)}
      
      {/* Subtle grid overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(var(--primary-rgb),0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(var(--primary-rgb),0.02)_1px,transparent_1px)] bg-[size:60px_60px] [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)]" />
    </div>;
};
const Index = () => {
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const navigate = useNavigate();

  const { resolvedTheme } = useTheme();
  const heroRef = useRef<HTMLElement>(null);
  const {
    scrollYProgress
  } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"]
  });
  const heroOpacity = useTransform(scrollYProgress, [0, 0.5], [1, 0]);
  const heroScale = useTransform(scrollYProgress, [0, 0.5], [1, 0.95]);
  const {
    data: agents,
    isLoading
  } = useQuery({
    queryKey: ["featured-agents"],
    queryFn: async () => {
      const {
        data,
        error
      } = await supabase.from("agents").select("*").eq("is_featured", true).order("feature_priority", {
        ascending: true,
        nullsFirst: false
      });
      if (error) throw error;
      return data;
    }
  });
  return <div className="min-h-screen bg-background flex flex-col scroll-snap-container">
      <Header />
      
      {/* 1. Hero Section - Cinematic & Immersive */}
      <motion.section ref={heroRef} id="hero" className="relative min-h-[85vh] md:min-h-[90vh] flex items-center justify-center px-2 sm:px-4 pt-2 pb-16 md:pt-4 md:pb-20 overflow-hidden scroll-mt-16 scroll-snap-section" style={{
      opacity: heroOpacity,
      scale: heroScale
    }}>
        {/* NeuralBackground removed — clean black/white */}
        
        <div className="max-w-6xl mx-auto relative z-10">
          {/* Main Headline with letter-by-letter reveal */}
          <motion.div 
            initial={{ y: 40, opacity: 0 }} 
            animate={{ y: 0, opacity: 1 }} 
            transition={{ delay: 0.2, duration: 0.8 }} 
            className="text-center mb-4"
          >
            <h1 className="font-poppins font-bold text-2xl sm:text-3xl md:text-4xl lg:text-5xl xl:text-6xl leading-tight">
              {/* Line 1: "Finally, AI that feels..." with gradient, AI in white */}
              <span className="block gradient-text">
                {"Finally, AI that feels...".split("").map((letter, index) => {
                  // "AI" is at indices 9 and 10 in "Finally, AI that feels..."
                  const isAI = index === 9 || index === 10;
                  return (
                    <motion.span
                      key={index}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        delay: 0.5 + index * 0.03,
                        duration: 0.1,
                        ease: "easeOut"
                      }}
                      className={`inline-block ${isAI ? 'text-foreground' : ''}`}
                      style={{ 
                        whiteSpace: letter === " " ? "pre" : "normal",
                        ...(isAI ? { backgroundImage: 'none', WebkitBackgroundClip: 'unset', WebkitTextFillColor: 'inherit' } : {})
                      }}
                    >
                      {letter}
                    </motion.span>
                  );
                })}
              </span>
              {/* Line 2: "human" centered with sparkle - same font as line 1 */}
              <span className="block mt-2">
                <span className="relative inline-block">
                  <span className="text-foreground human-rainbow-glow inline-block">
                    {"human".split("").map((letter, index) => (
                      <motion.span
                        key={index}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          delay: 0.5 + (24 + index) * 0.03,
                          duration: 0.1,
                          ease: "easeOut"
                        }}
                        className="inline-block"
                      >
                        {letter}
                      </motion.span>
                    ))}
                  </span>
                  <img
                  />
                </span>
              </span>
            </h1>
          </motion.div>

          {/* Featured Agent - Sophia with magical effects */}
          <motion.div initial={{
          scale: 0.8,
          opacity: 0
        }} animate={{
          scale: 1,
          opacity: 1
        }} transition={{
          delay: 0.4,
          duration: 1,
          ease: "easeOut"
        }} className="flex justify-center mb-6">
            <HeroVideoPlayer className="w-full max-w-xl mx-auto" />
          </motion.div>

          {/* Sub-headline */}
          <div className="text-center max-w-2xl mx-auto mb-4 space-y-3">
            {/* Opening hook */}
            <motion.p 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.6, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="text-2xl md:text-3xl lg:text-4xl font-medium text-muted-foreground"
            >
              <span className="font-bold text-primary">Ever feel like AI is too complicated?</span>
            </motion.p>

            {/* Superpower explanation */}
            <div className="py-2.5 md:py-3 lg:py-4">
              <motion.p 
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.9, duration: 0.7, ease: "easeOut" }}
                className="text-lg md:text-xl lg:text-2xl font-medium text-foreground/90 leading-relaxed"
              >
                My <span className="font-bold text-primary">superpower</span> is making AI easy by using <span className="font-bold text-primary">conversations</span> to access powerful AI tools for you.
              </motion.p>
            </div>

            {/* 24/7 assistant value */}
            <motion.p 
              initial={{ opacity: 0, y: 20, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ delay: 1.2, duration: 0.8, ease: [0.25, 0.46, 0.45, 0.94] }}
              className="text-lg md:text-xl lg:text-2xl font-medium text-foreground/90 leading-relaxed"
            >
              I'm your 24/7 personal assistant that will start with <span className="font-bold text-primary">answering your calls</span>, and progress at your pace as we build your empire!
            </motion.p>

          </div>

          {/* CTA */}
          <motion.div initial={{
          y: 30,
          opacity: 0
        }} animate={{
          y: 0,
          opacity: 1
        }} transition={{
          delay: 1.1,
          duration: 0.8
        }} className="flex flex-col items-center gap-3 mb-6">
            <p className="text-base md:text-lg italic text-foreground/90 text-center pt-2.5 md:pt-3 lg:pt-4">No learning curve, no painful implementation, no new software. You just tell me what you need!</p>
          </motion.div>

          {/* Trust indicators */}
          <motion.div initial={{
          y: 20,
          opacity: 0
        }} animate={{
          y: 0,
          opacity: 1
        }} transition={{
          delay: 1.4,
          duration: 0.8
        }} className="flex flex-wrap justify-center gap-x-6 gap-y-3 text-sm text-muted-foreground mt-4">
            <div className="flex items-center gap-2">
              <Gift className="w-4 h-4 text-primary shrink-0" />
              <span>No Setup Fees</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-primary shrink-0" />
              <span>14-Day Free Trial</span>
            </div>
            <div className="flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-primary shrink-0" />
              <span>No Credit Card Required</span>
            </div>
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-primary shrink-0" />
              <span>Cancel Anytime</span>
            </div>
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-primary shrink-0" />
              <span>Your Data Stays Yours</span>
            </div>
          </motion.div>
        </div>

        {/* Scroll indicator */}
        <motion.div initial={{
        opacity: 0
      }} animate={{
        opacity: 1
      }} transition={{
        delay: 2,
        duration: 1
      }} className="absolute bottom-8 left-1/2 -translate-x-1/2">
          <motion.div animate={{
          y: [0, 10, 0]
        }} transition={{
          duration: 2,
          repeat: Infinity,
          ease: "easeInOut"
        }} className="flex flex-col items-center gap-2 text-muted-foreground/50">
            <span className="text-xs uppercase tracking-widest">Discover</span>
            <ArrowRight className="w-4 h-4 rotate-90" />
          </motion.div>
        </motion.div>
      </motion.section>

      {/* Section divider with fade */}
      <SectionDivider direction="down" size="lg" />

      {/* 3. Feel confident your customers are taken care of - HIDDEN (consolidated into Why This Is Different) */}
      {false && (
      <section id="confidence" className="px-4 py-16 md:py-24 bg-background scroll-mt-16">
        <div className="max-w-7xl mx-auto">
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
            <motion.h2 initial={{
            y: 20,
            opacity: 0
          }} whileInView={{
            y: 0,
            opacity: 1
          }} viewport={{
            once: true
          }} transition={{
            duration: 0.5,
            delay: 0.1
          }} className="text-3xl md:text-4xl lg:text-5xl font-bold gradient-text leading-relaxed">Feel confident your customers are taken care of</motion.h2>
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
          }} className="text-xl text-muted-foreground max-w-2xl mx-auto mt-4"><BrandName className="text-[1em]" />works around the clock so I can focus on what I do best</motion.p>
          </motion.div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[{
            icon: Sparkles,
            title: "Live in Minutes",
            description: <><BrandName />sets up through a simple conversation. I just describe my business and I'm ready to go.</>,
            colorClass: "blue-500",
            gradientFrom: "from-blue-500",
            gradientTo: "to-blue-600"
          }, {
            icon: Heart,
            title: "Sounds Like Me",
            description: <><BrandName />learns my business, my tone, and my preferred way of helping my customers.</>,
            colorClass: "emerald-500",
            gradientFrom: "from-emerald-500",
            gradientTo: "to-green-400"
          }, {
            icon: TrendingUp,
            title: "Insights That Matter",
            description: <><BrandName />shows me what my customers ask most so I can serve them even better.</>,
            colorClass: "orange-500",
            gradientFrom: "from-orange-500",
            gradientTo: "to-amber-400"
          }].map((feature, index) => <motion.div key={feature.title} initial={{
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
            y: -8,
            transition: {
              duration: 0.3
            }
          }} className="group">
                <Card className={`h-full border-border/50 bg-gradient-to-br from-card via-card to-${feature.colorClass}/5 dark:to-${feature.colorClass}/10 p-6 hover:border-${feature.colorClass}/50 transition-all duration-500 relative overflow-hidden`}>
                  <div className={`absolute top-0 left-0 w-full h-1 bg-gradient-to-r ${feature.gradientFrom} ${feature.gradientTo} transform origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-500`} />
                  <div className="relative z-10">
                    <div className={`w-14 h-14 mb-4 rounded-xl bg-gradient-to-br ${feature.gradientFrom} ${feature.gradientTo} flex items-center justify-center shadow-lg mx-auto`}><feature.icon className="w-7 h-7 text-white" /></div>
                    <h3 className="text-lg font-semibold mb-3 text-foreground text-center">{feature.title}</h3>
                    <p className="text-muted-foreground text-sm text-center leading-relaxed">{feature.description}</p>
                  </div>
                </Card>
              </motion.div>)}
          </div>
        </div>
      </section>
      )}

      {/* Section divider */}
      <SectionDivider direction="up" size="md" />

      {/* 5. Choose how MyAgent helps you best */}
      <div className="scroll-snap-section">
        <HowItHelpsSection />
      </div>

      {/* Section divider */}
      <SectionDivider direction="down" size="md" showDots />

      {/* v2.8: Assessment section hidden - returns null, kept for future re-enablement */}
      <div className="scroll-snap-section">
        <TrialCTASection />
      </div>

      {/* 7. Featured Agent Carousel (Experience MyAgent Intelligence) */}
      {!isLoading && agents && agents.length > 0 && (
        <div id="agents" className="scroll-mt-16 scroll-snap-section">
          <AgentCarousel agents={agents} onOpenVideo={() => setVideoModalOpen(true)} />
        </div>
      )}

      {/* Section divider */}
      <SectionDivider direction="down" size="sm" />

      {/* 7b. Solutions Showcase - Industry-specific agents */}
      <div className="scroll-snap-section">
        <SolutionsShowcaseSection />
      </div>

      {/* Section divider */}
      <SectionDivider direction="down" size="md" showDots />

      {/* MyAgent Superpower Packages */}
      <div className="scroll-snap-section">
        <RelationshipJourney />
      </div>

      {/* Section divider */}
      <SectionDivider direction="down" size="md" />

      {/* Testimonials - Business owners just like me */}
      <section id="testimonials" className="px-4 py-16 md:py-24 bg-muted/30 dark:bg-primary/5 scroll-mt-16 scroll-snap-section">
        <div className="max-w-7xl mx-auto">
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
            <motion.h2 initial={{
            y: 20,
            opacity: 0
          }} whileInView={{
            y: 0,
            opacity: 1
          }} viewport={{
            once: true
          }} transition={{
            duration: 0.5,
            delay: 0.1
          }} className="text-2xl md:text-3xl lg:text-4xl font-bold text-foreground leading-relaxed">
              <BrandText /> is Helping People
              <br />
              <TypewriterLine text="...Just Like Me" className="text-foreground" delay={0.5} />
            </motion.h2>
          </motion.div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[{
              quote: "MyAgent paid for itself in just 3 days. Now they're saving me over 40 hours every single month. I wish I had found this sooner.",
              name: "Jessica M.",
              title: "Marketing Agency Owner",
              color: '#0EA5E9', // sky
              icon: TrendingUp,
              avatar: testimonialJessica
            }, {
              quote: "I used to miss calls all the time when I was with a client. Now my agent handles everything perfectly and I actually sleep through the night.",
              name: "Sarah Chen",
              title: "Wellness Studio Owner",
              color: '#3B82F6', // blue
              icon: Phone,
              avatar: testimonialSarah
            }, {
              quote: "I was nervous about AI—thought it would be complicated. Turns out I just talked to my agent for 10 minutes and it was completely ready to go.",
              name: "Marcus Rodriguez",
              title: "HVAC Business Owner",
              color: '#8B5CF6', // violet
              icon: Sparkles,
              avatar: testimonialMarcus
            }, {
              quote: "My customers actually compliment how helpful my 'assistant' is. They have no idea it's AI. That's when I knew this was truly different.",
              name: "Emily Watson",
              title: "Real Estate Agent",
              color: '#F59E0B', // amber
              icon: Heart,
              avatar: testimonialEmily
            }].map((testimonial, index) => {
              const IconComponent = testimonial.icon;
              return (
                <motion.div 
                  key={index} 
                  initial={{ y: 30, opacity: 0 }} 
                  whileInView={{ y: 0, opacity: 1 }} 
                  viewport={{ once: true }} 
                  transition={{ delay: index * 0.1, duration: 0.5 }} 
                  whileHover={{ y: -4, transition: { duration: 0.3 } }}
                >
                  <div 
                    className="group flex flex-col h-[320px] bg-card border border-border/50 rounded-xl shadow-md p-6 hover:shadow-xl transition-all duration-300 relative overflow-hidden"
                    style={{ 
                      borderTopWidth: '4px', 
                      borderTopColor: testimonial.color 
                    }}
                  >
                    {/* Subtle gradient overlay */}
                    <div 
                      className="absolute inset-0 pointer-events-none opacity-[0.03]"
                      style={{ background: `linear-gradient(to bottom, ${testimonial.color}, transparent)` }}
                    />
                    
                    {/* Icon badge - fixed height */}
                    <div className="flex items-center justify-between mb-4 flex-shrink-0">
                      <span 
                        className="flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center shadow-md transition-transform duration-200 group-hover:scale-110"
                        style={{ backgroundColor: testimonial.color }}
                      >
                        <IconComponent className="w-5 h-5 text-white" />
                      </span>
                      <div className="flex gap-0.5">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5 text-yellow-500 fill-yellow-500" />
                        ))}
                      </div>
                    </div>
                    
                    {/* Quote - fills remaining space above footer */}
                    <div className="flex-1 min-h-0 overflow-hidden">
                      <p className="relative text-sm text-foreground/80 italic leading-relaxed">&quot;{testimonial.quote}&quot;</p>
                    </div>
                    
                    {/* Footer - pinned to bottom with fixed height */}
                    <div className="relative pt-4 border-t border-border/50 flex items-center gap-3 flex-shrink-0 h-[72px]">
                      <img
                        src={testimonial.avatar}
                        alt={testimonial.name}
                        loading="lazy"
                        className="w-10 h-10 rounded-full object-cover ring-2 ring-offset-2 ring-offset-card flex-shrink-0"
                        style={{ '--tw-ring-color': testimonial.color } as React.CSSProperties}
                      />
                      <div className="min-w-0">
                        <p className="font-bold text-foreground truncate">{testimonial.name}</p>
                        <p className="text-sm truncate" style={{ color: testimonial.color }}>{testimonial.title}</p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section divider */}
      <SectionDivider direction="up" size="md" />

      {/* Powered by Gemini - HIDDEN (consolidated into Why This Is Different) */}
      {false && (
      <section className="px-4 py-16 md:py-24 bg-gradient-to-b from-background to-primary/5">
        <div className="max-w-7xl mx-auto">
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
        }} className="text-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-card mb-6"><Sparkles className="w-5 h-5 text-primary" /><span className="text-sm font-semibold">Voice that feels human</span></div>
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold gradient-text leading-relaxed">Conversations, not commands</h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto mt-4">Your customers won't know they're talking to AI. Natural voice conversations that feel like your best employee picked up the phone.</p>
          </motion.div>
        </div>
      </section>
      )}

      {/* CTA Section - HIDDEN (consolidated into Why This Is Different) */}
      {false && (
      <section className="px-4 py-16 md:py-24">
        <motion.div initial={{
        y: 50,
        opacity: 0
      }} whileInView={{
        y: 0,
        opacity: 1
      }} viewport={{
        once: true
      }} transition={{
        duration: 0.8
      }} className="max-w-4xl mx-auto text-center">
          <Card className="glass-card border-primary/30 p-12 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-secondary/10" />
            <div className="relative z-10">
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold gradient-text leading-relaxed">Ready to stop missing calls?</h2>
              <p className="text-xl text-muted-foreground mt-4 mb-8 max-w-2xl mx-auto">All I need to do is start talking to <BrandName className="text-[1em]" />. They'll guide me through the rest when it makes sense.</p>
              <Button size="lg" className="btn-gradient text-base font-medium px-8 py-3 h-12 hover:opacity-90 hover:shadow-lg transition-all" asChild><Link to="#agents">Talk to My Agent Now<Sparkles className="ml-2 h-4 w-4" /></Link></Button>
            </div>
          </Card>
        </motion.div>
      </section>
      )}

      <Footer />
      <VideoModal isOpen={videoModalOpen} onClose={() => setVideoModalOpen(false)} />
    </div>;
};
export default Index;