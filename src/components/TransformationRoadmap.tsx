import React, { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Sparkles, Trophy, ChevronRight, ChevronLeft, MessageSquareQuote, X } from 'lucide-react';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerClose } from '@/components/ui/drawer';

const roadmapSteps = [
  {
    stage: "Week 1",
    title: "Learning Me",
    icon: (
      <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
      </svg>
    ),
    bullets: ["Handles basic conversations", "Reads my business documents", "Understands my tone and style"],
    example: "\"I noticed you always say 'no problem.' Want me to use that phrase too?\"",
    color: "blue",
    hsl: "210 100% 55%",
  },
  {
    stage: "Month 1",
    title: "Anticipating Needs",
    icon: (
      <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
      </svg>
    ),
    bullets: ["Recognizes patterns in questions", "Proactively suggests improvements", "Handles complex multi-step tasks"],
    example: "\"Three customers asked about pricing. Want me to draft an FAQ?\"",
    color: "violet",
    hsl: "270 90% 60%",
  },
  {
    stage: "Month 3",
    title: "Running Operations",
    icon: (
      <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
    bullets: ["Self-directed workflows", "Coordinates with my tools", "Generates reports and summaries"],
    example: "\"Inventory is low. I drafted a reorder request—want me to send it?\"",
    color: "orange",
    hsl: "30 100% 55%",
  },
  {
    stage: "Month 6+",
    title: "Strategic Partner",
    icon: (
      <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    ),
    bullets: ["Predicts business needs", "Suggests growth opportunities", "Keeps me motivated"],
    example: "\"You're 20% ahead of last quarter. Want to celebrate with the team?\"",
    color: "emerald",
    hsl: "155 80% 45%",
  },
];

const TransformationRoadmap: React.FC = () => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [mobileActiveIndex, setMobileActiveIndex] = useState<number>(0);
  const [quoteDrawerOpen, setQuoteDrawerOpen] = useState<boolean>(false);
  const isFinalHovered = hoveredIndex === 3;
  const isMobileFinal = mobileActiveIndex === 3;
  
  // Touch handling for mobile swipe
  const touchStartX = useRef<number>(0);
  const touchEndX = useRef<number>(0);
  
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  }, []);
  
  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    touchEndX.current = e.touches[0].clientX;
  }, []);
  
  const handleTouchEnd = useCallback(() => {
    const diff = touchStartX.current - touchEndX.current;
    const threshold = 50;
    
    if (Math.abs(diff) > threshold) {
      if (diff > 0 && mobileActiveIndex < 3) {
        // Swipe left - go to next
        setMobileActiveIndex(prev => prev + 1);
      } else if (diff < 0 && mobileActiveIndex > 0) {
        // Swipe right - go to previous
        setMobileActiveIndex(prev => prev - 1);
      }
    }
  }, [mobileActiveIndex]);
  
  const activeStep = roadmapSteps[mobileActiveIndex];

  return (
    <div className="relative">

      {/* Mobile swipe navigation */}
      <div 
        className="md:hidden relative overflow-hidden"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Mobile navigation header - ABOVE the card */}
        <div className="flex items-center justify-between px-4 mb-4">
          <motion.button
            onClick={() => mobileActiveIndex > 0 && setMobileActiveIndex(prev => prev - 1)}
            className="flex items-center gap-1 text-sm font-medium"
            style={{ color: mobileActiveIndex > 0 ? `hsl(${roadmapSteps[mobileActiveIndex - 1]?.hsl || activeStep.hsl})` : undefined }}
            animate={{ opacity: mobileActiveIndex > 0 ? 1 : 0.3 }}
            whileTap={{ scale: 0.95 }}
            disabled={mobileActiveIndex === 0}
          >
            <ChevronLeft className="w-5 h-5" />
          </motion.button>
          
          {/* Step indicator */}
          <div className="flex flex-col items-center">
            <span 
              className="text-sm font-semibold"
              style={{ color: `hsl(${activeStep.hsl})` }}
            >
              Step {mobileActiveIndex + 1} of {roadmapSteps.length}
            </span>
            <span className="text-xs text-muted-foreground">{activeStep.stage} • {activeStep.title}</span>
          </div>
          
          <motion.button
            onClick={() => mobileActiveIndex < 3 && setMobileActiveIndex(prev => prev + 1)}
            className="flex items-center gap-1 text-sm font-medium"
            style={{ color: mobileActiveIndex < 3 ? `hsl(${roadmapSteps[mobileActiveIndex + 1]?.hsl || activeStep.hsl})` : undefined }}
            animate={{ opacity: mobileActiveIndex < 3 ? 1 : 0.3 }}
            whileTap={{ scale: 0.95 }}
            disabled={mobileActiveIndex === 3}
          >
            <ChevronRight className="w-5 h-5" />
          </motion.button>
        </div>

        {/* Progress dots */}
        <div className="flex justify-center gap-2 mb-4">
          {roadmapSteps.map((step, index) => (
            <motion.button
              key={step.stage}
              onClick={() => setMobileActiveIndex(index)}
              className="w-2.5 h-2.5 rounded-full"
              style={{
                background: index <= mobileActiveIndex ? `hsl(${step.hsl})` : 'hsl(var(--border))',
              }}
              animate={{
                scale: index === mobileActiveIndex ? 1.4 : 1,
                boxShadow: index === mobileActiveIndex ? `0 0 8px hsl(${step.hsl})` : 'none',
              }}
              transition={{ duration: 0.3 }}
            />
          ))}
        </div>

        {/* Mobile card carousel */}
        <motion.div
          className="flex w-full"
          animate={{ x: `-${mobileActiveIndex * 100}%` }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        >
          {roadmapSteps.map((item, index) => {
            const isActive = index === mobileActiveIndex;
            const isFinal = index === 3;

            return (
              <div
                key={item.stage}
                className="min-w-full w-full flex-shrink-0 px-4"
              >
                <motion.div
                  animate={{
                    scale: isActive ? 1 : 0.9,
                    opacity: isActive ? 1 : 0.5,
                  }}
                  transition={{ duration: 0.3 }}
                >
                  {/* Final destination celebration for mobile */}
                  <div className="relative">
                    <AnimatePresence>
                      {isFinal && isActive && (
                        <>
                          {[...Array(8)].map((_, i) => (
                            <motion.div
                              key={i}
                              className="absolute top-1/2 left-1/2 w-2 h-2 rounded-full"
                              style={{ background: `hsl(${item.hsl})` }}
                              initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
                              animate={{
                                x: Math.cos((i / 8) * Math.PI * 2) * 60,
                                y: Math.sin((i / 8) * Math.PI * 2) * 60,
                                scale: [0, 1.5, 0],
                                opacity: [1, 1, 0],
                              }}
                              transition={{
                                duration: 1,
                                repeat: Infinity,
                                delay: i * 0.1,
                                ease: 'easeOut',
                              }}
                            />
                          ))}
                          <motion.div
                            className="absolute -top-2 right-4 z-20"
                            initial={{ scale: 0, rotate: -20 }}
                            animate={{ scale: 1, rotate: 0 }}
                            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                          >
                            <div 
                              className="w-10 h-10 rounded-full flex items-center justify-center shadow-lg"
                              style={{ 
                                background: `linear-gradient(135deg, hsl(${item.hsl}), hsl(155 80% 35%))`,
                                boxShadow: `0 0 25px hsl(${item.hsl} / 0.6)`,
                              }}
                            >
                              <Trophy className="w-5 h-5 text-white" />
                            </div>
                          </motion.div>
                        </>
                      )}
                    </AnimatePresence>

                    <Card 
                      className="p-5 relative overflow-hidden"
                      style={{
                        borderColor: isActive ? `hsl(${item.hsl} / 0.5)` : 'hsl(var(--border) / 0.5)',
                        background: isActive 
                          ? `linear-gradient(135deg, hsl(var(--card)), hsl(${item.hsl} / 0.15))`
                          : undefined,
                        boxShadow: isActive 
                          ? `0 20px 40px -15px hsl(${item.hsl} / 0.3)`
                          : undefined,
                      }}
                    >
                      <motion.div
                        className="absolute top-0 left-0 w-full h-1 origin-left"
                        style={{ background: `linear-gradient(90deg, hsl(${item.hsl}), hsl(${item.hsl} / 0.5))` }}
                        animate={{ scaleX: isActive ? 1 : 0 }}
                        transition={{ duration: 0.5 }}
                      />

                      <div className="relative z-10">
                        <div className="text-center mb-4">
                          <motion.div
                            className="w-12 h-12 mx-auto mb-3 rounded-xl flex items-center justify-center shadow-lg"
                            style={{ 
                              background: `linear-gradient(135deg, hsl(${item.hsl}), hsl(${item.hsl} / 0.7))`,
                            }}
                            animate={{
                              boxShadow: isActive
                                ? `0 0 30px hsl(${item.hsl} / 0.6)`
                                : `0 4px 6px hsl(${item.hsl} / 0.2)`,
                              scale: isFinal && isActive ? [1, 1.1, 1] : 1,
                            }}
                            transition={{
                              boxShadow: { duration: 0.3 },
                              scale: { duration: 0.6, repeat: isFinal && isActive ? Infinity : 0 },
                            }}
                          >
                            {item.icon}
                          </motion.div>
                          <h3 className="text-lg font-bold text-foreground">{item.title}</h3>
                        </div>
                        
                        <ul className="space-y-2 mb-4">
                          {item.bullets.map((bullet, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                              <span style={{ color: `hsl(${item.hsl})` }} className="mt-1">•</span>
                              <span>{bullet}</span>
                            </li>
                          ))}
                        </ul>
                        
                        {/* Tap to see quote button */}
                        <motion.button
                          onClick={() => setQuoteDrawerOpen(true)}
                          className="w-full flex items-center justify-center gap-2 py-2 rounded-lg border text-xs font-medium"
                          style={{ 
                            borderColor: `hsl(${item.hsl} / 0.3)`,
                            color: `hsl(${item.hsl})`,
                          }}
                          whileTap={{ scale: 0.98 }}
                        >
                          <MessageSquareQuote className="w-4 h-4" />
                          Tap to see example
                        </motion.button>
                      </div>
                    </Card>
                  </div>
                </motion.div>
              </div>
            );
          })}
        </motion.div>
        
        {/* Swipe hint */}
        <p className="text-center text-xs text-muted-foreground mt-3">
          Swipe or tap arrows to navigate
        </p>
      </div>
      
      {/* Quote Drawer for mobile */}
      <Drawer open={quoteDrawerOpen} onOpenChange={setQuoteDrawerOpen}>
        <DrawerContent>
          <DrawerHeader className="relative">
            <DrawerClose className="absolute right-4 top-4">
              <X className="w-5 h-5 text-muted-foreground" />
            </DrawerClose>
            <div 
              className="w-12 h-12 mx-auto mb-3 rounded-xl flex items-center justify-center"
              style={{ 
                background: `linear-gradient(135deg, hsl(${activeStep.hsl}), hsl(${activeStep.hsl} / 0.7))`,
              }}
            >
              {activeStep.icon}
            </div>
            <DrawerTitle className="text-center">
              <span style={{ color: `hsl(${activeStep.hsl})` }}>{activeStep.stage}</span>
              <span className="mx-2 text-muted-foreground">•</span>
              {activeStep.title}
            </DrawerTitle>
          </DrawerHeader>
          <div className="p-6 pt-0">
            <blockquote 
              className="text-lg italic border-l-4 pl-4 py-2"
              style={{ 
                borderColor: `hsl(${activeStep.hsl})`,
                color: `hsl(${activeStep.hsl})`,
              }}
            >
              {activeStep.example}
            </blockquote>
            <p className="text-sm text-muted-foreground mt-4 text-center">
              This is how your My Agent might communicate at this stage.
            </p>
          </div>
        </DrawerContent>
      </Drawer>

      {/* Desktop Cards grid */}
      <div className="hidden md:grid md:grid-cols-4 gap-6 relative">
        {/* Elegant connecting line between cards */}
        <div
          className="absolute top-4 h-px z-0"
          style={{
            left: 'calc((100% - 72px) / 8)',
            right: 'calc((100% - 72px) / 8)',
          }}
        >
          {/* Base path */}
          <div className="absolute inset-0 rounded-full bg-border/30" />

          {/* Progress fill */}
          <motion.div
            className="absolute inset-y-0 left-0 rounded-full"
            initial={{ width: '0%' }}
            animate={{
              width: hoveredIndex !== null ? `${(hoveredIndex / 3) * 100}%` : '0%',
            }}
            style={{
              background:
                hoveredIndex !== null
                  ? `linear-gradient(90deg, hsl(${roadmapSteps[0].hsl}), hsl(${roadmapSteps[hoveredIndex].hsl}))`
                  : 'transparent',
            }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
          />

          {/* Traveling glow to the next node */}
          <AnimatePresence>
            {hoveredIndex !== null && hoveredIndex < 3 && (
              <motion.div
                key={`glow-pulse-${hoveredIndex}`}
                className="absolute top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full pointer-events-none"
                style={{
                  background: `hsl(${roadmapSteps[hoveredIndex + 1].hsl})`,
                  boxShadow: `0 0 16px 6px hsl(${roadmapSteps[hoveredIndex + 1].hsl} / 0.45)`,
                }}
                initial={{
                  left: `${(hoveredIndex / 3) * 100}%`,
                  opacity: 0,
                  scale: 0.8,
                }}
                animate={{
                  // Animate forward only; fade out at the end so the repeat reset isn't visible.
                  left: [`${(hoveredIndex / 3) * 100}%`, `${((hoveredIndex + 1) / 3) * 100}%`],
                  opacity: [0, 1, 0],
                  scale: [0.8, 1.25, 0.9],
                }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{
                  duration: 1.1,
                  repeat: Infinity,
                  repeatDelay: 0.2,
                  ease: 'easeInOut',
                  times: [0, 0.65, 1],
                }}
              />
            )}
          </AnimatePresence>
        </div>

        {/* Node circles on the line */}
        {roadmapSteps.map((step, index) => {
          const isCompleted = hoveredIndex !== null && index <= hoveredIndex;
          const isNext = hoveredIndex !== null && index === hoveredIndex + 1;
          const left = `calc(((100% - 72px) / 8) * ${2 * index + 1} + ${index * 24}px)`;

          return (
            <motion.div
              key={`node-${step.stage}`}
              className="absolute top-3 -translate-x-1/2 z-10"
              style={{ left }}
            >
              {/* Outer glow for next step */}
              <AnimatePresence>
                {isNext && (
                  <motion.div
                    className="absolute inset-0 rounded-full"
                    style={{ background: `hsl(${step.hsl})` }}
                    initial={{ scale: 1, opacity: 0.25 }}
                    animate={{ scale: 2.6, opacity: 0 }}
                    transition={{ duration: 1.3, repeat: Infinity, ease: 'easeOut' }}
                  />
                )}
              </AnimatePresence>

              {/* Node circle */}
              <motion.div
                className="w-2.5 h-2.5 rounded-full border-2 relative z-10"
                style={{
                  borderColor: `hsl(${step.hsl})`,
                  background: isCompleted ? `hsl(${step.hsl})` : 'hsl(var(--background))',
                }}
                animate={{
                  scale: isCompleted || isNext ? 1.2 : 1,
                  boxShadow: isCompleted ? `0 0 10px hsl(${step.hsl} / 0.45)` : 'none',
                }}
                transition={{ duration: 0.25 }}
              />
            </motion.div>
          );
        })}

        {roadmapSteps.map((item, index) => {
          const isHovered = hoveredIndex === index;
          const isNext = hoveredIndex !== null && index === hoveredIndex + 1;
          const isFinal = index === 3;

          return (
            <motion.div
              key={item.stage}
              initial={{ y: 30, opacity: 0 }}
              whileInView={{ y: 0, opacity: 1 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1, duration: 0.5 }}
              onMouseEnter={() => setHoveredIndex(index)}
              onMouseLeave={() => setHoveredIndex(null)}
              className="group relative pt-16"
            >
              {/* Final destination celebration effect */}
              <AnimatePresence>
                {isFinal && isHovered && (
                  <>
                    {/* Subtle sparkle particles */}
                    {[...Array(6)].map((_, i) => (
                      <motion.div
                        key={i}
                        className="absolute w-1.5 h-1.5 rounded-full pointer-events-none"
                        style={{ 
                          background: `hsl(${item.hsl})`,
                          top: '50%',
                          left: '50%',
                        }}
                        initial={{ x: 0, y: 0, scale: 0, opacity: 0.8 }}
                        animate={{
                          x: Math.cos((i / 6) * Math.PI * 2) * 50,
                          y: Math.sin((i / 6) * Math.PI * 2) * 50,
                          scale: [0, 1, 0],
                          opacity: [0.8, 0.6, 0],
                        }}
                        transition={{
                          duration: 1.2,
                          repeat: Infinity,
                          delay: i * 0.15,
                          ease: 'easeOut',
                        }}
                      />
                    ))}
                    
                    {/* Trophy badge */}
                    <motion.div
                      className="absolute -top-1 right-2 z-20"
                      initial={{ scale: 0, rotate: -15 }}
                      animate={{ scale: 1, rotate: 0 }}
                      exit={{ scale: 0, rotate: 15 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                    >
                      <div 
                        className="w-8 h-8 rounded-full flex items-center justify-center"
                        style={{ 
                          background: `linear-gradient(135deg, hsl(${item.hsl}), hsl(155 80% 35%))`,
                          boxShadow: `0 0 20px hsl(${item.hsl} / 0.5)`,
                        }}
                      >
                        <Trophy className="w-4 h-4 text-white" />
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>

              {/* "Next step" indicator - elegant floating badge */}
              <AnimatePresence>
                {isNext && (
                  <motion.div
                    className="absolute top-10 left-1/2 -translate-x-1/2 z-20 pointer-events-none"
                    initial={{ y: 5, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 5, opacity: 0 }}
                    transition={{ duration: 0.25 }}
                  >
                    <div 
                      className="px-2.5 py-1 rounded-full text-[10px] font-semibold text-white flex items-center gap-1 whitespace-nowrap"
                      style={{ 
                        background: `linear-gradient(135deg, hsl(${item.hsl}), hsl(${item.hsl} / 0.8))`,
                        boxShadow: `0 4px 12px hsl(${item.hsl} / 0.4)`,
                      }}
                    >
                      <Sparkles className="w-2.5 h-2.5" />
                      Next Step
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Card */}
              <motion.div
                animate={{
                  y: isHovered ? -6 : isNext ? -3 : 0,
                  scale: isHovered ? 1.02 : 1,
                }}
                transition={{ duration: 0.25 }}
              >
                <Card 
                  className="h-full p-5 relative overflow-hidden transition-all duration-300"
                  style={{
                    borderColor: isHovered 
                      ? `hsl(${item.hsl} / 0.6)` 
                      : isNext
                      ? `hsl(${item.hsl} / 0.4)`
                      : 'hsl(var(--border) / 0.5)',
                    background: isHovered 
                      ? `linear-gradient(135deg, hsl(var(--card)), hsl(${item.hsl} / 0.12))`
                      : isNext
                      ? `linear-gradient(135deg, hsl(var(--card)), hsl(${item.hsl} / 0.06))`
                      : undefined,
                    boxShadow: isHovered 
                      ? `0 16px 32px -8px hsl(${item.hsl} / 0.25)`
                      : isNext
                      ? `0 8px 20px -6px hsl(${item.hsl} / 0.15)`
                      : undefined,
                  }}
                >
                  {/* Top accent line */}
                  <motion.div
                    className="absolute top-0 left-0 w-full h-0.5 origin-left"
                    style={{ background: `hsl(${item.hsl})` }}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: isHovered || isNext ? 1 : 0 }}
                    transition={{ duration: 0.3 }}
                  />

                  <div className="relative z-10">
                    <div className="text-center mb-4">
                      <motion.div
                        className="w-12 h-12 mx-auto mb-3 rounded-xl flex items-center justify-center"
                        style={{ 
                          background: `linear-gradient(135deg, hsl(${item.hsl}), hsl(${item.hsl} / 0.7))`,
                        }}
                        animate={{
                          boxShadow: isHovered
                            ? `0 0 24px hsl(${item.hsl} / 0.5)`
                            : `0 4px 8px hsl(${item.hsl} / 0.2)`,
                          scale: isFinal && isHovered ? [1, 1.08, 1] : 1,
                        }}
                        transition={{
                          boxShadow: { duration: 0.3 },
                          scale: { duration: 0.5, repeat: isFinal && isHovered ? Infinity : 0 },
                        }}
                      >
                        {item.icon}
                      </motion.div>
                      <p 
                        className="text-sm font-medium"
                        style={{ color: `hsl(${item.hsl})` }}
                      >
                        {item.stage}
                      </p>
                      <h3 className="text-lg font-bold text-foreground">{item.title}</h3>
                    </div>
                    
                    <ul className="space-y-2 mb-4">
                      {item.bullets.map((bullet, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                          <span style={{ color: `hsl(${item.hsl})` }} className="mt-1">•</span>
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                    
                    <p className="text-xs italic text-muted-foreground/80 border-t border-border/50 pt-3 mt-auto">
                      {item.example}
                    </p>
                  </div>
                </Card>
              </motion.div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

export default TransformationRoadmap;
