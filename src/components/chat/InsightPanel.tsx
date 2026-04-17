import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, Lightbulb, BookOpen, Calculator, Play, FileText, 
  DollarSign, Calendar, ChevronRight, TrendingUp, Star,
  Building2, Target, Clock, CheckCircle2, ExternalLink
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { 
  InsightItem, 
  BusinessInsightContent, 
  CaseStudyContent, 
  ROICalculatorContent,
  MediaContent,
  DocumentContent,
  PricingContent,
  CalendarContent
} from '@/types/insightPanel';
import { useTheme } from 'next-themes';
import {
  CARDS_UNIFIED_TYPOGRAPHY,
  CARDS_UNIFIED_ICONS,
  INSIGHT_CARD_SPACING,
} from '@/config/cardsUnified';

interface InsightPanelProps {
  insights: InsightItem[];
  isOpen: boolean;
  onClose: () => void;
  onRemoveInsight: (id: string) => void;
  agentColor?: string;
  glowColor?: string;
}

// Helper to get icon for insight type
const getInsightIcon = (type: InsightItem['type']) => {
  switch (type) {
    case 'business_insight': return Lightbulb;
    case 'case_study': return BookOpen;
    case 'roi_calculator': return Calculator;
    case 'media': return Play;
    case 'document': return FileText;
    case 'pricing': return DollarSign;
    case 'calendar': return Calendar;
    default: return Lightbulb;
  }
};

// Business Insight Card - Using Cards Unified compact typography
const BusinessInsightCard = ({ content, color }: { content: BusinessInsightContent; color: string }) => (
  <div className={INSIGHT_CARD_SPACING.section}>
    <p className={`${CARDS_UNIFIED_TYPOGRAPHY.insightBody} text-muted-foreground leading-relaxed`}>{content.description}</p>
    {content.highlights && content.highlights.length > 0 && (
      <div className={INSIGHT_CARD_SPACING.tightStack}>
        {content.highlights.map((highlight, idx) => (
          <div key={idx} className="flex items-start gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color }} />
            <span className={CARDS_UNIFIED_TYPOGRAPHY.insightBody}>{highlight}</span>
          </div>
        ))}
      </div>
    )}
  </div>
);

// Case Study Card - Using Cards Unified compact typography
const CaseStudyCard = ({ content, color }: { content: CaseStudyContent; color: string }) => {
  // Safe defaults for potentially missing/malformed data
  const results = Array.isArray(content.results) ? content.results : [];
  
  return (
    <div className={INSIGHT_CARD_SPACING.container}>
      {content.imageUrl && (
        <div className="relative h-24 rounded-lg overflow-hidden">
          <img 
            src={content.imageUrl} 
            alt={content.company || 'Case study'}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
          <div className="absolute bottom-2 left-2 flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5 text-white" />
            <span className={`text-white font-medium ${CARDS_UNIFIED_TYPOGRAPHY.insightBody}`}>{content.company || 'Company'}</span>
          </div>
        </div>
      )}
      
      <div className={INSIGHT_CARD_SPACING.section}>
        {content.challenge && (
          <div>
            <p className={`${CARDS_UNIFIED_TYPOGRAPHY.insightLabel} uppercase tracking-wide mb-0.5`}>Challenge</p>
            <p className={CARDS_UNIFIED_TYPOGRAPHY.insightBody}>{content.challenge}</p>
          </div>
        )}
        
        {content.solution && (
          <div>
            <p className={`${CARDS_UNIFIED_TYPOGRAPHY.insightLabel} uppercase tracking-wide mb-0.5`}>Solution</p>
            <p className={CARDS_UNIFIED_TYPOGRAPHY.insightBody}>{content.solution}</p>
          </div>
        )}
        
        {results.length > 0 && (
          <div className={`grid grid-cols-2 ${INSIGHT_CARD_SPACING.gridGap}`}>
            {results.map((result, idx) => (
              <div 
                key={idx} 
                className={`${INSIGHT_CARD_SPACING.statPadding} rounded-lg bg-muted/50`}
                style={{ borderLeft: `3px solid ${color}` }}
              >
                <p className={CARDS_UNIFIED_TYPOGRAPHY.insightMetric} style={{ color }}>{result.value || '-'}</p>
                <p className={CARDS_UNIFIED_TYPOGRAPHY.insightLabel}>{result.metric || ''}</p>
                {result.improvement && (
                  <div className="flex items-center gap-1 mt-0.5">
                    <TrendingUp className="w-3 h-3 text-green-500" />
                    <span className={`${CARDS_UNIFIED_TYPOGRAPHY.insightLabel} text-green-500`}>{result.improvement}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
        
        {content.testimonial && (
          <blockquote className={`border-l-2 pl-2 italic ${CARDS_UNIFIED_TYPOGRAPHY.insightBody} text-muted-foreground`}>
            "{content.testimonial}"
          </blockquote>
        )}
      </div>
    </div>
  );
};

// ROI Calculator Card - Using Cards Unified compact typography
// v5.2.1: Fixed layout to prevent clipping with 2-column grid
const ROICalculatorCard = ({ content, color }: { content: ROICalculatorContent; color: string }) => {
  // Safe defaults for potentially missing/malformed data
  const inputs = Array.isArray(content.inputs) ? content.inputs : [];
  const outputs = Array.isArray(content.outputs) ? content.outputs : [];
  const chartValues = content.chartData?.values && Array.isArray(content.chartData.values) 
    ? content.chartData.values 
    : [];
  const chartLabels = content.chartData?.labels && Array.isArray(content.chartData.labels)
    ? content.chartData.labels
    : [];
  
  return (
    <div className="space-y-2">
      {inputs.length > 0 && (
        <div className="space-y-1">
          <p className="text-[10px] uppercase tracking-wide text-muted-foreground font-medium">Your Inputs</p>
          {inputs.map((input, idx) => (
            <div key={idx} className="grid grid-cols-[1fr_auto] gap-2 items-center">
              <span className="text-xs text-muted-foreground truncate">{input.label || 'Input'}</span>
              <span className="text-xs font-semibold tabular-nums shrink-0">
                {input.unit === '$' ? `$${(input.value || 0).toLocaleString()}` : `${(input.value || 0).toLocaleString()}${input.unit || ''}`}
              </span>
            </div>
          ))}
        </div>
      )}
      
      {(inputs.length > 0 && outputs.length > 0) && <div className="h-px bg-border" />}
      
      {outputs.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[10px] uppercase tracking-wide text-muted-foreground font-medium">Projected Results</p>
          {outputs.map((output, idx) => (
            <div 
              key={idx} 
              className={`grid grid-cols-[1fr_auto] gap-2 items-center ${output.highlight ? 'p-1.5 rounded-lg' : ''}`}
              style={output.highlight ? { backgroundColor: `${color}15` } : undefined}
            >
              <span className={`text-xs ${output.highlight ? 'font-medium text-foreground' : 'text-muted-foreground'} truncate`}>
                {output.label || 'Output'}
              </span>
              <span 
                className={`tabular-nums shrink-0 ${output.highlight ? 'text-lg font-bold' : 'text-xs font-semibold'}`}
                style={output.highlight ? { color } : undefined}
              >
                {output.unit === '$' ? `$${(output.value || 0).toLocaleString()}` : `${(output.value || 0).toLocaleString()}${output.unit || ''}`}
              </span>
            </div>
          ))}
        </div>
      )}

      {chartValues.length > 0 && (
        <div className="h-16 flex items-end gap-1">
          {chartValues.map((value, idx) => {
            const max = Math.max(...chartValues);
            const height = max > 0 ? (value / max) * 100 : 0;
            return (
              <div key={idx} className="flex-1 flex flex-col items-center gap-0.5">
                <div 
                  className="w-full rounded-t transition-all duration-500"
                  style={{ 
                    height: `${height}%`, 
                    backgroundColor: color,
                    opacity: 0.6 + (idx / chartValues.length) * 0.4
                  }}
                />
                <span className="text-[9px] text-muted-foreground">{chartLabels[idx] || ''}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// Media Card - Using Cards Unified compact typography
const MediaCard = ({ content, color }: { content: MediaContent; color: string }) => (
  <div className={INSIGHT_CARD_SPACING.section}>
    <div className="relative rounded-lg overflow-hidden bg-muted aspect-video">
      {content.thumbnail ? (
        <img src={content.thumbnail} alt={content.title} className="w-full h-full object-cover" />
      ) : (
        <div className="w-full h-full flex items-center justify-center">
          <Play className="w-10 h-10 text-muted-foreground" />
        </div>
      )}
      <div className="absolute inset-0 flex items-center justify-center">
        <button 
          className="w-12 h-12 rounded-full flex items-center justify-center backdrop-blur-sm transition-transform hover:scale-110"
          style={{ backgroundColor: `${color}cc` }}
        >
          <Play className="w-5 h-5 text-white ml-0.5" />
        </button>
      </div>
      {content.duration && (
        <div className={`absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/70 text-white ${CARDS_UNIFIED_TYPOGRAPHY.insightLabel}`}>
          {content.duration}
        </div>
      )}
    </div>
    {content.description && (
      <p className={`${CARDS_UNIFIED_TYPOGRAPHY.insightBody} text-muted-foreground`}>{content.description}</p>
    )}
  </div>
);

// Document Card - Using Cards Unified compact typography
const DocumentCard = ({ content, color }: { content: DocumentContent; color: string }) => {
  const getDocIcon = () => {
    switch (content.type) {
      case 'pdf': return '📄';
      case 'spreadsheet': return '📊';
      case 'presentation': return '📽️';
      default: return '📝';
    }
  };

  return (
    <div className={INSIGHT_CARD_SPACING.section}>
      <div className={`flex items-start gap-2 ${INSIGHT_CARD_SPACING.statPadding} rounded-lg bg-muted/50 border border-border`}>
        <span className="text-xl">{getDocIcon()}</span>
        <div className="flex-1 min-w-0">
          <p className={`${CARDS_UNIFIED_TYPOGRAPHY.insightHeader} truncate`}>{content.name}</p>
          <div className={`flex items-center gap-2 ${CARDS_UNIFIED_TYPOGRAPHY.insightLabel} mt-0.5`}>
            {content.pageCount && <span>{content.pageCount} pages</span>}
            {content.fileSize && <span>• {content.fileSize}</span>}
          </div>
        </div>
        <Button variant="ghost" size="sm" className="h-7 w-7 p-0" style={{ color }}>
          <ExternalLink className="w-3.5 h-3.5" />
        </Button>
      </div>
      <p className={`${CARDS_UNIFIED_TYPOGRAPHY.insightBody} text-muted-foreground`}>{content.summary}</p>
    </div>
  );
};

// Pricing Card - Using Cards Unified compact typography
const PricingCard = ({ content, color }: { content: PricingContent; color: string }) => {
  // Safe defaults for potentially missing/malformed data
  const options = Array.isArray(content.options) ? content.options : [];
  
  if (options.length === 0) {
    return <p className={`${CARDS_UNIFIED_TYPOGRAPHY.insightBody} text-muted-foreground`}>No pricing options available.</p>;
  }
  
  return (
    <div className={INSIGHT_CARD_SPACING.section}>
      {options.map((option, idx) => {
        const features = Array.isArray(option.features) ? option.features : [];
        return (
          <div 
            key={idx}
            className={`${INSIGHT_CARD_SPACING.statPadding} rounded-lg border transition-all ${
              option.highlighted 
                ? 'border-2 shadow-md' 
                : 'border-border bg-muted/30'
            }`}
            style={option.highlighted ? { borderColor: color, backgroundColor: `${color}08` } : undefined}
          >
            <div className="flex justify-between items-start mb-1.5">
              <div>
                <div className="flex items-center gap-1.5">
                  <h4 className={CARDS_UNIFIED_TYPOGRAPHY.insightHeader}>{option.name || 'Plan'}</h4>
                  {option.highlighted && (
                    <Badge variant="secondary" className={`${CARDS_UNIFIED_TYPOGRAPHY.insightLabel} px-1.5 py-0`} style={{ backgroundColor: `${color}20`, color }}>
                      Popular
                    </Badge>
                  )}
                </div>
                {option.description && (
                  <p className={`${CARDS_UNIFIED_TYPOGRAPHY.insightLabel} mt-0.5`}>{option.description}</p>
                )}
              </div>
              <div className="text-right">
                <span className={CARDS_UNIFIED_TYPOGRAPHY.insightMetric} style={option.highlighted ? { color } : undefined}>
                  {option.price || '-'}
                </span>
                {option.period && (
                  <span className={CARDS_UNIFIED_TYPOGRAPHY.insightLabel}>/{option.period}</span>
                )}
              </div>
            </div>
            {features.length > 0 && (
              <div className={INSIGHT_CARD_SPACING.tightStack}>
                {features.slice(0, 4).map((feature, fidx) => (
                  <div key={fidx} className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3 h-3" style={{ color }} />
                    <span className={CARDS_UNIFIED_TYPOGRAPHY.insightBody}>{feature}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

// Calendar Card - Using Cards Unified compact typography
const CalendarCard = ({ content, color }: { content: CalendarContent; color: string }) => {
  // Safe defaults for potentially missing/malformed data
  const availability = Array.isArray(content.availability) ? content.availability : [];
  
  if (availability.length === 0) {
    return <p className={`${CARDS_UNIFIED_TYPOGRAPHY.insightBody} text-muted-foreground`}>No availability data.</p>;
  }
  
  return (
    <div className={INSIGHT_CARD_SPACING.section}>
      {content.timezone && (
        <div className={`flex items-center gap-1.5 ${CARDS_UNIFIED_TYPOGRAPHY.insightLabel}`}>
          <Clock className="w-3 h-3" />
          <span>{content.timezone}</span>
        </div>
      )}
      <div className={INSIGHT_CARD_SPACING.sliderSection}>
        {availability.map((day, idx) => {
          const slots = Array.isArray(day.slots) ? day.slots : [];
          return (
            <div key={idx} className="space-y-1">
              <div className="flex items-center justify-between">
                <span className={CARDS_UNIFIED_TYPOGRAPHY.insightHeader}>{day.day || 'Day'}</span>
                <span className={CARDS_UNIFIED_TYPOGRAPHY.insightLabel}>{day.date || ''}</span>
              </div>
              {slots.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {slots.map((slot, sidx) => (
                    <button
                      key={sidx}
                      disabled={!slot.available}
                      className={`px-1.5 py-0.5 rounded font-medium transition-all ${CARDS_UNIFIED_TYPOGRAPHY.insightLabel} ${
                        slot.available 
                          ? 'hover:scale-105 cursor-pointer' 
                          : 'opacity-40 cursor-not-allowed line-through'
                      }`}
                      style={slot.available ? { 
                        backgroundColor: `${color}15`, 
                        color,
                        border: `1px solid ${color}40`
                      } : {
                        backgroundColor: 'hsl(var(--muted))'
                      }}
                    >
                      {slot.time || '-'}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

// Main Insight Card wrapper
const InsightCard = ({ 
  insight, 
  onRemove, 
  color 
}: { 
  insight: InsightItem; 
  onRemove: () => void;
  color: string;
}) => {
  const Icon = getInsightIcon(insight.type);
  
  const renderContent = () => {
    try {
      switch (insight.type) {
        case 'business_insight':
          return <BusinessInsightCard content={insight.content as BusinessInsightContent} color={color} />;
        case 'case_study':
          return <CaseStudyCard content={insight.content as CaseStudyContent} color={color} />;
        case 'roi_calculator':
          return <ROICalculatorCard content={insight.content as ROICalculatorContent} color={color} />;
        case 'media':
          return <MediaCard content={insight.content as MediaContent} color={color} />;
        case 'document':
          return <DocumentCard content={insight.content as DocumentContent} color={color} />;
        case 'pricing':
          return <PricingCard content={insight.content as PricingContent} color={color} />;
        case 'calendar':
          return <CalendarCard content={insight.content as CalendarContent} color={color} />;
        default:
          return null;
      }
    } catch (error) {
      console.error('[InsightPanel] Error rendering insight content:', error, insight);
      return (
        <div className="p-3 bg-destructive/10 rounded-lg text-sm text-destructive">
          Unable to display this insight. Content format error.
        </div>
      );
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 50, scale: 0.95 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 50, scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 300, damping: 25 }}
      className="bg-card/95 backdrop-blur-sm rounded-xl border border-border shadow-lg overflow-hidden"
    >
      {/* Header - Using Cards Unified */}
      <div 
        className="px-2.5 py-2 flex items-center justify-between"
        style={{ backgroundColor: `${color}10` }}
      >
        <div className="flex items-center gap-2">
          <div 
            className={CARDS_UNIFIED_ICONS.header.containerClass}
            style={{ backgroundColor: color }}
          >
            <Icon className={CARDS_UNIFIED_ICONS.header.iconClass} strokeWidth={CARDS_UNIFIED_ICONS.header.iconStrokeWidth} />
          </div>
          <div>
            <h3 className={CARDS_UNIFIED_TYPOGRAPHY.title}>{insight.title}</h3>
            <p className={`${CARDS_UNIFIED_TYPOGRAPHY.subtitle} capitalize`}>{insight.type.replace('_', ' ')}</p>
          </div>
        </div>
        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onRemove}>
          <X className="w-3.5 h-3.5" />
        </Button>
      </div>
      
      {/* Content - Using compact padding */}
      <div className={INSIGHT_CARD_SPACING.statPadding}>
        {renderContent()}
      </div>
    </motion.div>
  );
};

// Main InsightPanel component
export const InsightPanel = ({
  insights,
  isOpen,
  onClose,
  onRemoveInsight,
  agentColor = '#22c55e',
  glowColor,
}: InsightPanelProps) => {
  const { theme } = useTheme();
  const color = agentColor;
  const glow = glowColor || agentColor;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop for mobile */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 md:hidden"
            onClick={onClose}
          />
          
          {/* Panel */}
          <motion.div
            initial={{ x: '100%', opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-background/95 backdrop-blur-xl border-l border-border shadow-2xl z-50 flex flex-col"
            style={{ 
              boxShadow: `0 0 60px ${glow}30`
            }}
          >
            {/* Header - Using Cards Unified */}
            <div 
              className="px-3 py-2.5 border-b border-border flex items-center justify-between shrink-0"
              style={{ 
                background: `linear-gradient(135deg, ${color}15 0%, transparent 100%)`
              }}
            >
              <div className="flex items-center gap-2">
                <div 
                  className={CARDS_UNIFIED_ICONS.header.containerClass}
                  style={{ backgroundColor: color }}
                >
                  <Lightbulb className={CARDS_UNIFIED_ICONS.header.iconClass} strokeWidth={CARDS_UNIFIED_ICONS.header.iconStrokeWidth} />
                </div>
                <div>
                  <h2 className={CARDS_UNIFIED_TYPOGRAPHY.title}>Insights</h2>
                  <p className={CARDS_UNIFIED_TYPOGRAPHY.subtitle}>
                    {insights.length} item{insights.length !== 1 ? 's' : ''} • AI-powered
                  </p>
                </div>
              </div>
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onClose}>
                <X className="w-4 h-4" />
              </Button>
            </div>

            {/* Content - Using compact spacing */}
            <ScrollArea className="flex-1">
              <div className={`p-3 ${INSIGHT_CARD_SPACING.section}`}>
                <AnimatePresence mode="popLayout">
                  {insights.length > 0 ? (
                    insights.map((insight) => (
                      <InsightCard
                        key={insight.id}
                        insight={insight}
                        onRemove={() => onRemoveInsight(insight.id)}
                        color={color}
                      />
                    ))
                  ) : (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="text-center py-8"
                    >
                      <div 
                        className="w-12 h-12 rounded-xl mx-auto mb-3 flex items-center justify-center"
                        style={{ backgroundColor: `${color}15` }}
                      >
                        <Lightbulb className="w-6 h-6 text-muted-foreground" />
                      </div>
                      <h3 className={`${CARDS_UNIFIED_TYPOGRAPHY.title} mb-1.5`}>No Insights Yet</h3>
                      <p className={`${CARDS_UNIFIED_TYPOGRAPHY.insightBody} text-muted-foreground max-w-xs mx-auto`}>
                        As we learn more about your business, relevant insights will appear here.
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </ScrollArea>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default InsightPanel;
