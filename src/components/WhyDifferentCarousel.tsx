import { useRef, useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Heart, TrendingUp, ChevronLeft, ChevronRight } from 'lucide-react';
import BrandText from '@/components/BrandText';
import useEmblaCarousel from 'embla-carousel-react';
import Autoplay from 'embla-carousel-autoplay';

// Helper to render description with InlineTextLogo where needed
const renderDescription = (text: string) => {
  if (!text.includes('MyAgent')) return text;
  const parts = text.split('MyAgent');
  return (
    <>
      {parts.map((part, i) => (
        <span key={i}>
          {part}
          {i < parts.length - 1 && <BrandText className="text-[1em]" />}
        </span>
      ))}
    </>
  );
};

const CARDS = [
  {
    icon: <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" /></svg>,
    title: "Understands ME",
    description: "Learns my business, goals, tone, and quirks—feels like someone who's worked with me for years.",
    color: "#3B82F6"
  },
  {
    icon: <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>,
    title: "Conversations",
    description: "Just talk naturally. MyAgent asks follow-ups and quietly does the work.",
    color: "#10B981"
  },
  {
    icon: <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>,
    title: "Live in minutes",
    description: "Just tell MyAgent about your business and it configures itself instantly.",
    color: "#8B5CF6"
  },
  {
    icon: <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>,
    title: "Proactive",
    description: "Notices patterns and drafts next steps for your approval.",
    color: "#FB923C"
  },
  {
    icon: <Heart className="w-6 h-6 text-white" />,
    title: "Feels human",
    description: "Sounds like my best employee, not a script-reading bot.",
    color: "#EF4444"
  },
  {
    icon: <TrendingUp className="w-6 h-6 text-white" />,
    title: "Keeps learning",
    description: "Every conversation makes MyAgent smarter and more irreplaceable.",
    color: "#06B6D4"
  }
];

export const WhyDifferentCarousel = () => {
  const autoplayPlugin = useRef(
    Autoplay({ delay: 3000, stopOnInteraction: false, stopOnMouseEnter: true })
  );

  const [emblaRef, emblaApi] = useEmblaCarousel(
    { 
      loop: true, 
      align: 'start',
      slidesToScroll: 1,
    },
    [autoplayPlugin.current]
  );

  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(true);

  const scrollPrev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi]);
  const scrollNext = useCallback(() => emblaApi?.scrollNext(), [emblaApi]);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setCanScrollPrev(emblaApi.canScrollPrev());
    setCanScrollNext(emblaApi.canScrollNext());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on('select', onSelect);
    emblaApi.on('reInit', onSelect);
  }, [emblaApi, onSelect]);

  return (
    <motion.div 
      className="relative"
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5 }}
    >
      {/* Carousel Container */}
      <div className="overflow-hidden" ref={emblaRef}>
        <div className="flex gap-4">
          {CARDS.map((item, index) => (
            <motion.div 
              key={item.title} 
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.08, duration: 0.4 }}
              whileHover={{ y: -4, transition: { duration: 0.3 } }}
              className="flex-shrink-0 w-[260px] lg:w-[180px] xl:w-[200px]"
            >
              <div 
                className="h-full bg-card border border-border rounded-xl shadow-md hover:shadow-xl transition-shadow duration-300 p-6 flex flex-col items-center"
                style={{ borderTop: `4px solid ${item.color}` }}
              >
                {/* Centered icon with colored bg and white icon - matches RelationshipJourney */}
                <div 
                  className="w-12 h-12 rounded-lg flex items-center justify-center mb-4"
                  style={{ backgroundColor: item.color }}
                >
                  {item.icon}
                </div>
                
                {/* Title - text-2xl font-bold matching RelationshipJourney */}
                <h3 className="text-2xl font-bold text-foreground mb-2 text-center leading-tight">
                  {item.title}
                </h3>
                
                {/* Description - text-sm matching RelationshipJourney subtitle */}
                <p className="text-sm text-muted-foreground text-center leading-relaxed flex-1 line-clamp-4">
                  {renderDescription(item.description)}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Navigation Arrows - Desktop only */}
      <button
        onClick={scrollPrev}
        className="hidden lg:flex absolute left-0 top-1/2 -translate-y-1/2 -translate-x-12 w-10 h-10 rounded-full bg-card border border-border shadow-md items-center justify-center hover:bg-muted transition-colors"
        aria-label="Previous"
      >
        <ChevronLeft className="w-5 h-5 text-muted-foreground" />
      </button>
      <button
        onClick={scrollNext}
        className="hidden lg:flex absolute right-0 top-1/2 -translate-y-1/2 translate-x-12 w-10 h-10 rounded-full bg-card border border-border shadow-md items-center justify-center hover:bg-muted transition-colors"
        aria-label="Next"
      >
        <ChevronRight className="w-5 h-5 text-muted-foreground" />
      </button>

      {/* Mobile scroll hint */}
      <p className="text-center text-sm text-muted-foreground mt-4 lg:hidden">
        ← Swipe to explore →
      </p>
    </motion.div>
  );
};

export default WhyDifferentCarousel;
