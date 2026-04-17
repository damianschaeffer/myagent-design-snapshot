import React, { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from 'next-themes';
import { X, Lightbulb, BookOpen, Calculator, Play, FileText, DollarSign, Calendar, TrendingUp, Building2, Clock, CheckCircle2, ExternalLink, PanelRightClose, Loader2, Zap, RefreshCw, GitBranch, Users, BarChart3, Target, MessageSquare, Timer, Star, ClipboardCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { InsightItem, InsightType, BusinessInsightContent, CaseStudyContent, ROICalculatorContent, MediaContent, DocumentContent, PricingContent, CalendarContent, InsightInteraction, SpeedToLeadContent, LeadReactivationContent, FollowupGapContent, LeadCapacityContent, ResponseHeatmapContent, LeadSourceROIContent, FollowupFatigueContent, LeadAgingContent, ReviewImpactContent, ColdLeadRevivalContent } from '@/types/insightPanel';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { supabase } from '@/integrations/supabase/client';
import { SpeedToLeadCard, LeadReactivationCard, FollowupGapCard, LeadCapacityCard, ResponseHeatmapCard, LeadSourceROICard, FollowupFatigueCard, LeadAgingCard, ReviewImpactCard, ColdLeadRevivalCard } from '@/components/insights';
import { UnifiedCard, UnifiedCardTitle, UnifiedCardSubtitle, UnifiedCardFooter } from '@/components/ui/UnifiedCard';
import {
  CARDS_UNIFIED_LAYOUT,
  CARDS_UNIFIED_TYPOGRAPHY,
  CARDS_UNIFIED_SHADOWS,
  CARDS_UNIFIED_BACKGROUNDS,
  CARDS_UNIFIED_ICONS,
  getThemeAwareColor,
  getContrastTextColor,
  buildHeaderClasses,
  buildFooterClasses,
  buildFieldItemClasses,
} from '@/config/cardsUnified';

interface InsightPanelInlineProps {
  insights: InsightItem[];
  onClose: () => void;
  onRemoveInsight: (id: string) => void;
  onInteraction?: (interaction: InsightInteraction) => void;
  agentColor?: string;
  secondaryColor?: string;
  glowColor?: string;
  /** Callback to collapse/hide the panel */
  onCollapse?: () => void;
}

// Cards Unified: Removed gradient functions - now using bg-muted/30 with inner shadows

// Helper to get icon for insight type
const getInsightIcon = (type: InsightType) => {
  switch (type) {
    case 'business_insight':
      return Lightbulb;
    case 'case_study':
      return BookOpen;
    case 'roi_calculator':
      return Calculator;
    case 'media':
      return Play;
    case 'document':
      return FileText;
    case 'pricing':
      return DollarSign;
    case 'calendar':
      return Calendar;
    // NEW: 10 Interactive Metrics-Driven Insights
    case 'speed_to_lead':
      return Zap;
    case 'lead_reactivation':
      return RefreshCw;
    case 'followup_gap':
      return GitBranch;
    case 'lead_capacity':
      return Users;
    case 'response_heatmap':
      return BarChart3;
    case 'lead_source_roi':
      return Target;
    case 'followup_fatigue':
      return MessageSquare;
    case 'lead_aging':
      return Timer;
    case 'review_impact':
      return Star;
    case 'cold_lead_revival':
      return ClipboardCheck;
    default:
      return Lightbulb;
  }
};

// Insight type configurations for preview - NEW: 10 Interactive Metrics-Driven Insights
const INSIGHT_TYPES: {
  type: InsightType;
  label: string;
  description: string;
}[] = [{
  type: 'speed_to_lead',
  label: 'Speed-to-Lead',
  description: 'Response time vs conversion'
}, {
  type: 'lead_reactivation',
  label: 'Lead Reactivation',
  description: 'Cold lead campaign ROI'
}, {
  type: 'followup_gap',
  label: 'Follow-Up Gaps',
  description: '7-day sequence analyzer'
}, {
  type: 'lead_capacity',
  label: 'Lead Capacity',
  description: 'Team efficiency calculator'
}, {
  type: 'response_heatmap',
  label: 'Response Heatmap',
  description: '24-hour conversion rates'
}, {
  type: 'lead_source_roi',
  label: 'Source ROI Ranker',
  description: 'CPA vs LTV analysis'
}, {
  type: 'followup_fatigue',
  label: 'Fatigue Detector',
  description: 'Contact frequency optimizer'
}, {
  type: 'lead_aging',
  label: 'Lead Aging Cost',
  description: 'Value depreciation timer'
}, {
  type: 'review_impact',
  label: 'Review Impact',
  description: 'Star rating multiplier'
}, {
  type: 'cold_lead_revival',
  label: 'Revival Scorecard',
  description: 'Quick lead assessment'
}];

// Business Insight Card
const BusinessInsightCard = ({
  content,
  color
}: {
  content: BusinessInsightContent;
  color: string;
}) => <div className="space-y-3">
    <p className="text-sm text-muted-foreground leading-relaxed">{content.description}</p>
    {content.highlights && content.highlights.length > 0 && <div className="space-y-2">
        {content.highlights.map((highlight, idx) => <div key={idx} className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" style={{
        color
      }} />
            <span className="text-sm">{highlight}</span>
          </div>)}
      </div>}
  </div>;

// Case Study Card - with defensive null checks to prevent crashes
const CaseStudyCard = ({
  content,
  color
}: {
  content: CaseStudyContent;
  color: string;
}) => {
  // CRITICAL: Ensure results is always an array to prevent .map() crash
  const safeResults = Array.isArray(content?.results) ? content.results : [];
  
  return (
    <div className="space-y-4">
      {content?.imageUrl && <div className="relative h-28 rounded-lg overflow-hidden">
          <img src={content.imageUrl} alt={content?.company || 'Case Study'} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
          <div className="absolute bottom-2 left-3 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-white" />
            <span className="text-white font-medium text-sm">{content?.company || 'Company'}</span>
          </div>
        </div>}
      
      <div className="space-y-3">
        {content?.challenge && (
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground mb-1">Challenge</p>
            <p className="text-sm">{content.challenge}</p>
          </div>
        )}
        
        {content?.solution && (
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground mb-1">Solution</p>
            <p className="text-sm">{content.solution}</p>
          </div>
        )}
        
        {safeResults.length > 0 && (
          <div className="grid grid-cols-2 gap-2">
            {safeResults.map((result, idx) => <div key={idx} className="p-2 rounded-lg bg-muted/50" style={{
              borderLeft: `3px solid ${color}`
            }}>
                <p className="text-lg font-bold" style={{ color }}>{result?.value || '-'}</p>
                <p className="text-xs text-muted-foreground">{result?.metric || 'Metric'}</p>
                {result?.improvement && <div className="flex items-center gap-1 mt-1">
                    <TrendingUp className="w-3 h-3 text-green-500" />
                    <span className="text-xs text-green-500">{result.improvement}</span>
                  </div>}
              </div>)}
          </div>
        )}
        
        {content?.testimonial && <blockquote className="border-l-2 pl-3 italic text-sm text-muted-foreground">
            "{content.testimonial}"
          </blockquote>}
      </div>
    </div>
  );
};

// ROI Calculator Card - INTERACTIVE with editable inputs
const ROICalculatorCard = ({
  content,
  color,
  insightId,
  onInteraction
}: {
  content: ROICalculatorContent;
  color: string;
  insightId: string;
  onInteraction?: (interaction: InsightInteraction) => void;
}) => {
  // CRITICAL: Ensure inputs and outputs are always arrays to prevent .map() crash
  const safeInputs = Array.isArray(content?.inputs) ? content.inputs : [];
  const safeOutputs = Array.isArray(content?.outputs) ? content.outputs : [];
  
  // Local state for editable input values
  const [inputValues, setInputValues] = React.useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    safeInputs.forEach((input, idx) => {
      const key = input.key || `input_${idx}`;
      initial[key] = input.value ?? 0;
    });
    return initial;
  });

  // Calculate outputs based on current input values
  const calculateOutputs = React.useCallback(() => {
    return safeOutputs.map((output) => {
      // Simple calculation: for now, use basic formulas
      // Hours saved = (calls * duration) / 60
      // Monthly savings = hours saved * hourly rate * 20 (work days)
      const calls = inputValues['calls_per_day'] ?? inputValues['input_0'] ?? 0;
      const duration = inputValues['avg_duration'] ?? inputValues['input_1'] ?? 0;
      const hourlyRate = inputValues['hourly_rate'] ?? inputValues['input_2'] ?? 0;
      
      if (output.label?.toLowerCase().includes('hours') || output.label?.toLowerCase().includes('time')) {
        return { ...output, value: Math.round((calls * duration / 60) * 20) }; // monthly hours
      }
      if (output.label?.toLowerCase().includes('saving') || output.label?.toLowerCase().includes('cost')) {
        const hoursSaved = (calls * duration / 60) * 20;
        return { ...output, value: Math.round(hoursSaved * hourlyRate) };
      }
      return output;
    });
  }, [inputValues, safeOutputs]);

  const calculatedOutputs = calculateOutputs();

  const handleInputChange = (key: string, value: number) => {
    const newValues = { ...inputValues, [key]: value };
    setInputValues(newValues);
    
    // Notify parent of the interaction
    onInteraction?.({
      type: 'roi_input_change',
      insightId,
      data: { inputValues: newValues }
    });
  };
  
  return (
    <div className="space-y-2">
      {safeInputs.length > 0 && (
        <div className="space-y-2">
          <p className="text-[10px] uppercase tracking-wide text-muted-foreground font-medium">Your Inputs</p>
          {safeInputs.map((input, idx) => {
            const key = input.key || `input_${idx}`;
            const value = inputValues[key] ?? input.value ?? 0;
            const min = input.min ?? 0;
            const max = input.max ?? (input.unit === '$' ? 200 : 100);
            const step = input.step ?? (input.unit === '$' ? 5 : 1);
            
            return (
              <div key={idx} className="space-y-1">
                <div className="grid grid-cols-[1fr_auto] gap-2 items-center">
                  <span className="text-xs text-muted-foreground truncate">{input?.label || 'Input'}</span>
                  <span className="text-xs font-bold tabular-nums shrink-0" style={{ color }}>
                    {input?.unit === '$' ? `$${value.toLocaleString()}` : `${value.toLocaleString()}${input?.unit || ''}`}
                  </span>
                </div>
                <Slider
                  value={[value]}
                  onValueChange={(vals) => handleInputChange(key, vals[0])}
                  min={min}
                  max={max}
                  step={step}
                  className="w-full"
                  style={{ '--slider-color': color } as React.CSSProperties}
                />
              </div>
            );
          })}
        </div>
      )}
      
      {safeInputs.length > 0 && calculatedOutputs.length > 0 && <div className="h-px bg-border" />}
      
      {calculatedOutputs.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[10px] uppercase tracking-wide text-muted-foreground font-medium">Projected Results</p>
          {calculatedOutputs.map((output, idx) => (
            <motion.div 
              key={idx} 
              className={`grid grid-cols-[1fr_auto] gap-2 items-center ${output?.highlight ? 'p-1.5 rounded-lg' : ''}`} 
              style={output?.highlight ? { backgroundColor: `${color}15` } : undefined}
              animate={{ scale: [1, 1.01, 1] }}
              transition={{ duration: 0.3 }}
            >
              <span className={`text-xs ${output?.highlight ? 'font-medium text-foreground' : 'text-muted-foreground'} truncate`}>
                {output?.label || 'Output'}
              </span>
              <span 
                className={`tabular-nums shrink-0 ${output?.highlight ? 'text-lg font-bold' : 'text-xs font-semibold'}`} 
                style={output?.highlight ? { color } : undefined}
              >
                {output?.unit === '$' ? `$${(output?.value ?? 0).toLocaleString()}` : `${(output?.value ?? 0).toLocaleString()}${output?.unit || ''}`}
              </span>
            </motion.div>
          ))}
        </div>
      )}
      
      {safeInputs.length === 0 && calculatedOutputs.length === 0 && (
        <p className="text-xs text-muted-foreground">ROI data loading...</p>
      )}
    </div>
  );
};

// Media Card
const MediaCard = ({
  content,
  color
}: {
  content: MediaContent;
  color: string;
}) => <div className="space-y-2">
    <div className="relative rounded-lg overflow-hidden bg-muted aspect-video">
      {content.thumbnail ? <img src={content.thumbnail} alt={content.title} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center">
          <Play className="w-10 h-10 text-muted-foreground" />
        </div>}
      <div className="absolute inset-0 flex items-center justify-center">
        <button className="w-12 h-12 rounded-full flex items-center justify-center backdrop-blur-sm transition-transform hover:scale-110" style={{
        backgroundColor: `${color}cc`
      }}>
          <Play className="w-5 h-5 text-white ml-0.5" />
        </button>
      </div>
      {content.duration && <div className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/70 text-white text-xs">
          {content.duration}
        </div>}
    </div>
    {content.description && <p className="text-sm text-muted-foreground">{content.description}</p>}
  </div>;

// Document Card
const DocumentCard = ({
  content,
  color
}: {
  content: DocumentContent;
  color: string;
}) => {
  const getDocIcon = () => {
    switch (content.type) {
      case 'pdf':
        return '📄';
      case 'spreadsheet':
        return '📊';
      case 'presentation':
        return '📽️';
      default:
        return '📝';
    }
  };
  return <div className="space-y-2">
      <div className="flex items-start gap-2 p-2 rounded-lg bg-muted/50 border border-border">
        <span className="text-xl">{getDocIcon()}</span>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm truncate">{content.name}</p>
          <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
            {content.pageCount && <span>{content.pageCount}p</span>}
            {content.fileSize && <span>• {content.fileSize}</span>}
          </div>
        </div>
        <Button variant="ghost" size="sm" className="h-7 w-7 p-0" style={{
        color
      }}>
          <ExternalLink className="w-3 h-3" />
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">{content.summary}</p>
    </div>;
};

// Pricing Card - with defensive null checks to prevent crashes
const PricingCard = ({
  content,
  color
}: {
  content: PricingContent;
  color: string;
}) => {
  // CRITICAL: Ensure options is always an array to prevent .map() crash
  const safeOptions = Array.isArray(content?.options) ? content.options : [];
  
  if (safeOptions.length === 0) {
    return <p className="text-sm text-muted-foreground">Pricing options loading...</p>;
  }
  
  return (
    <div className="space-y-2">
      {safeOptions.map((option, idx) => {
        const safeFeatures = Array.isArray(option?.features) ? option.features : [];
        return (
          <div key={idx} className={`p-2 rounded-lg border transition-all ${option?.highlighted ? 'border-2 shadow-sm' : 'border-border bg-muted/30'}`} style={option?.highlighted ? {
            borderColor: color,
            backgroundColor: `${color}08`
          } : undefined}>
            <div className="flex justify-between items-start mb-1">
              <div className="flex items-center gap-1.5">
                <h4 className="font-semibold text-sm">{option?.name || 'Plan'}</h4>
                {option?.highlighted && <Badge variant="secondary" className="text-[10px] h-4" style={{
                  backgroundColor: `${color}20`,
                  color
                }}>
                    Popular
                  </Badge>}
              </div>
              <span className="text-sm font-bold" style={option?.highlighted ? { color } : undefined}>
                {option?.price || '-'}
              </span>
            </div>
            {safeFeatures.length > 0 && (
              <div className="space-y-0.5">
                {safeFeatures.slice(0, 3).map((feature, fidx) => <div key={fidx} className="flex items-center gap-1.5 text-xs">
                    <CheckCircle2 className="w-3 h-3" style={{ color }} />
                    <span className="truncate">{feature}</span>
                  </div>)}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

// Calendar Card - INTERACTIVE with slot selection and real Google Calendar integration
const CalendarCard = ({
  content,
  color,
  insightId,
  onInteraction
}: {
  content: CalendarContent;
  color: string;
  insightId?: string;
  onInteraction?: (interaction: InsightInteraction) => void;
}) => {
  const [selectedSlot, setSelectedSlot] = useState<{ day: string; date: string; time: string } | null>(null);
  const [liveAvailability, setLiveAvailability] = useState<CalendarContent['availability'] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [timezone, setTimezone] = useState<string | null>(content?.timezone || null);

  // Fetch real availability from Google Calendar edge function
  useEffect(() => {
    const fetchAvailability = async () => {
      // Use calendarId from content or default to the configured calendar
      const calendarId = content?.calendarId || 'damian@get-myagent.com';
      
      setIsLoading(true);
      setError(null);
      
      try {
        const { data, error: fnError } = await supabase.functions.invoke('fetch-calendar-availability', {
          body: { calendarId, daysAhead: 5 }
        });
        
        if (fnError) {
          console.error('Error fetching calendar:', fnError);
          setError('Failed to load availability');
          return;
        }
        
        if (data?.availability) {
          setLiveAvailability(data.availability);
          if (data.timezone) {
            setTimezone(data.timezone);
          }
        }
      } catch (err) {
        console.error('Calendar fetch error:', err);
        setError('Failed to load availability');
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchAvailability();
  }, [content?.calendarId]);

  // Use live availability if fetched, otherwise fall back to content availability
  const displayAvailability = liveAvailability || (Array.isArray(content?.availability) ? content.availability : []);
  
  const handleSlotClick = (day: string, date: string, time: string, available: boolean) => {
    if (!available) return;
    
    const newSelection = { day, date, time };
    setSelectedSlot(newSelection);
    
    // Notify parent of the selection
    onInteraction?.({
      type: 'calendar_slot_selected',
      insightId: insightId || '',
      data: { selectedSlot: newSelection }
    });
  };
  
  return (
    <div className="space-y-2">
      {timezone && (
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Clock className="w-3 h-3" />
          <span>{timezone}</span>
        </div>
      )}
      
      {selectedSlot && (
        <motion.div 
          initial={{ opacity: 0, y: -5 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-2 rounded-lg text-xs font-medium flex items-center gap-2"
          style={{ backgroundColor: `${color}20`, color }}
        >
          <CheckCircle2 className="w-3 h-3" />
          Selected: {selectedSlot.day}, {selectedSlot.date} at {selectedSlot.time}
        </motion.div>
      )}
      
      {isLoading ? (
        <div className="flex items-center gap-2 py-4 justify-center text-muted-foreground">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span className="text-sm">Loading availability...</span>
        </div>
      ) : error ? (
        <p className="text-sm text-destructive">{error}</p>
      ) : displayAvailability.length > 0 ? (
        <div className="space-y-2">
          {displayAvailability.slice(0, 3).map((day, idx) => {
            const safeSlots = Array.isArray(day?.slots) ? day.slots : [];
            return (
              <div key={idx} className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">{day?.day || 'Day'}</span>
                  <span className="text-xs text-muted-foreground">{day?.date || ''}</span>
                </div>
                {safeSlots.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {safeSlots.slice(0, 6).map((slot, sidx) => {
                      const isSelected = selectedSlot?.day === day.day && 
                                        selectedSlot?.date === day.date && 
                                        selectedSlot?.time === slot.time;
                      return (
                        <motion.button 
                          key={sidx} 
                          disabled={!slot?.available}
                          onClick={() => handleSlotClick(day.day, day.date, slot.time, slot.available)}
                          whileHover={slot?.available ? { scale: 1.05 } : undefined}
                          whileTap={slot?.available ? { scale: 0.95 } : undefined}
                          className={`px-2 py-1 rounded text-xs font-medium transition-all ${
                            slot?.available 
                              ? 'cursor-pointer' 
                              : 'opacity-40 cursor-not-allowed line-through'
                          } ${isSelected ? 'ring-2 ring-offset-1' : ''}`} 
                          style={slot?.available ? {
                            backgroundColor: isSelected ? color : `${color}15`,
                            color: isSelected ? '#fff' : color,
                            border: `1px solid ${color}40`,
                            ['--tw-ring-color' as any]: color
                          } : {
                            backgroundColor: 'hsl(var(--muted))'
                          }}
                        >
                          {slot?.time || '-'}
                        </motion.button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">No availability found</p>
      )}
    </div>
  );
};

// Main Insight Card wrapper - with error boundary to prevent full-screen crashes
const InsightCard = ({
  insight,
  onRemove,
  color,
  onInteraction
}: {
  insight: InsightItem;
  onRemove: () => void;
  color: string;
  onInteraction?: (interaction: InsightInteraction) => void;
}) => {
  const Icon = getInsightIcon(insight.type);
  
  const renderContent = () => {
    // CRITICAL: Wrap in try-catch to prevent crashes from malformed AI data
    try {
      // Validate that content exists
      if (!insight?.content) {
        console.warn('[InsightCard] Missing content for insight:', insight?.type);
        return <p className="text-sm text-muted-foreground">Content loading...</p>;
      }
      
      switch (insight.type) {
        case 'business_insight':
          return <BusinessInsightCard content={insight.content as BusinessInsightContent} color={color} />;
        case 'case_study':
          return <CaseStudyCard content={insight.content as CaseStudyContent} color={color} />;
        case 'roi_calculator':
          return <ROICalculatorCard content={insight.content as ROICalculatorContent} color={color} insightId={insight.id} onInteraction={onInteraction} />;
        case 'media':
          return <MediaCard content={insight.content as MediaContent} color={color} />;
        case 'document':
          return <DocumentCard content={insight.content as DocumentContent} color={color} />;
        case 'pricing':
          return <PricingCard content={insight.content as PricingContent} color={color} />;
        case 'calendar':
          return <CalendarCard content={insight.content as CalendarContent} color={color} insightId={insight.id} onInteraction={onInteraction} />;
        // NEW: 10 Interactive Metrics-Driven Insights
        case 'speed_to_lead':
          return <SpeedToLeadCard content={insight.content as SpeedToLeadContent} color={color} insightId={insight.id} onInteraction={onInteraction} />;
        case 'lead_reactivation':
          return <LeadReactivationCard content={insight.content as LeadReactivationContent} color={color} insightId={insight.id} onInteraction={onInteraction} />;
        case 'followup_gap':
          return <FollowupGapCard content={insight.content as FollowupGapContent} color={color} insightId={insight.id} onInteraction={onInteraction} />;
        case 'lead_capacity':
          return <LeadCapacityCard content={insight.content as LeadCapacityContent} color={color} insightId={insight.id} onInteraction={onInteraction} />;
        case 'response_heatmap':
          return <ResponseHeatmapCard content={insight.content as ResponseHeatmapContent} color={color} insightId={insight.id} onInteraction={onInteraction} />;
        case 'lead_source_roi':
          return <LeadSourceROICard content={insight.content as LeadSourceROIContent} color={color} insightId={insight.id} onInteraction={onInteraction} />;
        case 'followup_fatigue':
          return <FollowupFatigueCard content={insight.content as FollowupFatigueContent} color={color} insightId={insight.id} onInteraction={onInteraction} />;
        case 'lead_aging':
          return <LeadAgingCard content={insight.content as LeadAgingContent} color={color} insightId={insight.id} onInteraction={onInteraction} />;
        case 'review_impact':
          return <ReviewImpactCard content={insight.content as ReviewImpactContent} color={color} insightId={insight.id} onInteraction={onInteraction} />;
        case 'cold_lead_revival':
          return <ColdLeadRevivalCard content={insight.content as ColdLeadRevivalContent} color={color} insightId={insight.id} onInteraction={onInteraction} />;
        default:
          console.warn('[InsightCard] Unknown insight type:', insight.type);
          return <p className="text-sm text-muted-foreground">Unknown insight type</p>;
      }
    } catch (error) {
      console.error('[InsightCard] Error rendering content:', error, 'insight:', insight);
      return (
        <div className="text-sm text-muted-foreground p-2 bg-destructive/10 rounded">
          Unable to display insight content
        </div>
      );
    }
  };
  
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20, scale: 0.95 }} 
      animate={{ opacity: 1, y: 0, scale: 1 }} 
      exit={{ opacity: 0, y: -10, scale: 0.95 }} 
      transition={{ type: 'spring', stiffness: 400, damping: 25 }} 
      className={`${CARDS_UNIFIED_BACKGROUNDS.fieldItem} rounded-xl border border-border/50 overflow-hidden`}
      style={{ boxShadow: CARDS_UNIFIED_SHADOWS.innerHighlight }}
    >
      {/* Header row - using unified field styling */}
      <div className={`${buildFieldItemClasses()} border-b border-border/30`}>
        {/* Minimal icon style - using centralized field icon config */}
        <div className={CARDS_UNIFIED_ICONS.field.containerClass}>
          <Icon className={CARDS_UNIFIED_ICONS.field.iconClass} style={{ color }} strokeWidth={CARDS_UNIFIED_ICONS.field.iconStrokeWidth} />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className={`${CARDS_UNIFIED_TYPOGRAPHY.title} truncate`}>{insight?.title || 'Insight'}</h3>
          <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground capitalize`}>{(insight?.type || 'insight').replace('_', ' ')}</p>
        </div>
        <Button variant="ghost" size="icon" className="h-6 w-6 shrink-0" onClick={onRemove}>
          <X className="w-3 h-3" />
        </Button>
      </div>
      
      <div className="p-3 pt-2">
        {renderContent()}
      </div>
    </motion.div>
  );
};

// Preview placeholder card for empty state - USES CARDS UNIFIED field styling
const InsightPreviewCard = ({
  type,
  label,
  description,
  color
}: {
  type: InsightType;
  label: string;
  description: string;
  color: string;
}) => {
  const Icon = getInsightIcon(type);
  return (
    <div className={buildFieldItemClasses()}>
      {/* Minimal icon style - using centralized field icon config */}
      <div className={CARDS_UNIFIED_ICONS.field.containerClass}>
        <Icon className={CARDS_UNIFIED_ICONS.field.iconClass} style={{ color }} strokeWidth={CARDS_UNIFIED_ICONS.field.iconStrokeWidth} />
      </div>
      <div className="flex-1 min-w-0">
        <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>{label}</p>
        <p className={`${CARDS_UNIFIED_TYPOGRAPHY.subtitle} text-muted-foreground/70`}>{description}</p>
      </div>
    </div>
  );
};

// Main InsightPanelInline component
export const InsightPanelInline = ({
  insights,
  onClose,
  onRemoveInsight,
  onInteraction,
  agentColor: primaryColor = '#22c55e',
  secondaryColor,
  glowColor,
  onCollapse
}: InsightPanelInlineProps) => {
  const {
    resolvedTheme
  } = useTheme();
  const [demoIndex, setDemoIndex] = React.useState<number | null>(null);
  const agentColor = getThemeAwareColor(primaryColor, secondaryColor, glowColor, resolvedTheme);
  const effectiveGlowColor = glowColor || agentColor;
  // Cards Unified: Use raw primary color for icon container
  const iconBgColor = primaryColor || '#22c55e';

  // Demo insights data for testing all 10 calculators
  const demoInsights: InsightItem[] = React.useMemo(() => {
    const now = new Date();
    return [
      { id: 'demo-speed', type: 'speed_to_lead' as InsightType, title: 'Speed-to-Lead Calculator', timestamp: now, content: { responseTimeMinutes: 30, monthlyLeads: 500, averageDealValue: 2500, baseConversionRate: 0.35 } as SpeedToLeadContent },
      { id: 'demo-reactivation', type: 'lead_reactivation' as InsightType, title: 'Lead Reactivation ROI', timestamp: now, content: { totalColdLeads: 500, leadAgeDays: 90, averageDealValue: 3000, expectedReactivationRate: 0.08, reactivationCost: 2 } as LeadReactivationContent },
      { id: 'demo-gap', type: 'followup_gap' as InsightType, title: 'Follow-Up Gap Finder', timestamp: now, content: { touchpoints: [{ day: 0, completed: true, type: 'call' }, { day: 1, completed: true, type: 'email' }, { day: 2, completed: false, type: 'call' }, { day: 3, completed: false, type: 'text' }, { day: 5, completed: false, type: 'email' }, { day: 7, completed: false, type: 'call' }], avgDealValue: 2500, monthlyLeads: 200 } as FollowupGapContent },
      { id: 'demo-capacity', type: 'lead_capacity' as InsightType, title: 'Lead Capacity vs Reality', timestamp: now, content: { incomingLeadsPerDay: 50, teamCapacity: 30, avgTimePerLead: 15, hourlyRate: 50 } as LeadCapacityContent },
      { id: 'demo-heatmap', type: 'response_heatmap' as InsightType, title: 'Response Time Heatmap', timestamp: now, content: { hourlyData: Array.from({ length: 24 }, (_, i) => ({ hour: i, conversionRate: Math.max(5, 35 - Math.abs(i - 10) * 2 + Math.random() * 5), leadCount: Math.floor(Math.random() * 50) + 10 })), bestHour: 10, worstHour: 3 } as ResponseHeatmapContent },
      { id: 'demo-source', type: 'lead_source_roi' as InsightType, title: 'Lead Source ROI Ranker', timestamp: now, content: { sources: [{ name: 'Google Ads', costPerAcquisition: 120, lifetimeValue: 4500, leadCount: 150, conversionRate: 0.12 }, { name: 'Facebook', costPerAcquisition: 80, lifetimeValue: 2800, leadCount: 200, conversionRate: 0.08 }, { name: 'Referrals', costPerAcquisition: 25, lifetimeValue: 6000, leadCount: 50, conversionRate: 0.25 }, { name: 'Website', costPerAcquisition: 50, lifetimeValue: 3500, leadCount: 300, conversionRate: 0.10 }, { name: 'Cold Email', costPerAcquisition: 150, lifetimeValue: 2000, leadCount: 100, conversionRate: 0.05 }] } as LeadSourceROIContent },
      { id: 'demo-fatigue', type: 'followup_fatigue' as InsightType, title: 'Follow-Up Fatigue Detector', timestamp: now, content: { contactsPerWeek: 8, currentEngagementRate: 0.15, optimalFrequency: 4, engagementByFrequency: Array.from({ length: 10 }, (_, i) => ({ frequency: i + 1, engagement: Math.max(0.05, 0.45 - Math.pow((i + 1 - 4) / 3, 2) * 0.15) })) } as FollowupFatigueContent },
      { id: 'demo-aging', type: 'lead_aging' as InsightType, title: 'Lead Aging Cost Calculator', timestamp: now, content: { leadValue: 5000, depreciationRatePerDay: 0.03, currentAgeDays: 14, maxAgeDays: 60 } as LeadAgingContent },
      { id: 'demo-review', type: 'review_impact' as InsightType, title: '5-Star Review Impact', timestamp: now, content: { currentRating: 3.5, currentReviewCount: 45, monthlyLeads: 100, avgDealValue: 2500 } as ReviewImpactContent },
      { id: 'demo-revival', type: 'cold_lead_revival' as InsightType, title: 'Cold Lead Revival Scorecard', timestamp: now, content: { questions: [{ question: 'Contacted in last 90 days?', weight: 30 }, { question: 'Engaged with 2+ touchpoints?', weight: 40 }, { question: 'Opened recent email?', weight: 30 }], potentialValue: 1500 } as ColdLeadRevivalContent },
    ];
  }, []);

  // Cycle to next demo insight
  const cycleDemo = React.useCallback(() => {
    setDemoIndex(prev => prev === null ? 0 : (prev + 1) % demoInsights.length);
  }, [demoInsights.length]);

  // Get current display insights (demo or real)
  const displayInsights = demoIndex !== null ? [demoInsights[demoIndex]] : insights;
  const isDemoMode = demoIndex !== null;

  return (
    <UnifiedCard 
      topBorderColor={iconBgColor} 
      hoverable={false} 
      className="h-full flex flex-col overflow-hidden p-0"
    >
      {/* Cards Unified Header - Using centralized config */}
      <div className={buildHeaderClasses()}>
        <div className="flex items-center gap-2">
          {/* Solid colored icon container - using centralized icon config */}
          <div 
            className={CARDS_UNIFIED_ICONS.header.containerClass}
            style={{ backgroundColor: iconBgColor }}
          >
            <Lightbulb className={CARDS_UNIFIED_ICONS.header.iconClass} strokeWidth={CARDS_UNIFIED_ICONS.header.iconStrokeWidth} />
          </div>
          <div>
            <h2 className={`${CARDS_UNIFIED_TYPOGRAPHY.title} text-foreground whitespace-nowrap`}>Visual Insights</h2>
            <p className={`${CARDS_UNIFIED_TYPOGRAPHY.subtitle} text-muted-foreground whitespace-nowrap`}>AI-Generated Analysis</p>
          </div>
        </div>
        
        {/* Collapse Button - using centralized config */}
        {onCollapse && (
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={onCollapse} 
            className={CARDS_UNIFIED_ICONS.collapseButton.containerClass}
            title="Collapse panel"
          >
            <PanelRightClose className={CARDS_UNIFIED_ICONS.collapseButton.iconClass} />
          </Button>
        )}
      </div>

      {/* Content Area - using same spacing as context panel (p-3 space-y-2) */}
      <ScrollArea className="flex-1 bg-muted/30">
        <div className="p-3 space-y-2">
          <AnimatePresence mode="popLayout">
            {displayInsights.length > 0 ? (
              displayInsights.map(insight => (
                <InsightCard 
                  key={insight.id} 
                  insight={insight} 
                  onRemove={() => isDemoMode ? cycleDemo() : onRemoveInsight(insight.id)} 
                  color={agentColor} 
                  onInteraction={onInteraction} 
                />
              ))
            ) : (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2">
                {INSIGHT_TYPES.map(item => (
                  <InsightPreviewCard 
                    key={item.type} 
                    type={item.type} 
                    label={item.label} 
                    description={item.description} 
                    color={agentColor} 
                  />
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </ScrollArea>

      {/* Cards Unified Footer - Using centralized config */}
      <div className={buildFooterClasses()}>
        {/* Demo Mode Controls */}
        <div className={`flex items-center justify-between ${CARDS_UNIFIED_TYPOGRAPHY.footerStatus} mb-1`}>
          {isDemoMode ? (
            <>
              <span className="flex items-center gap-1 text-muted-foreground">
                <span className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: agentColor }} />
                Demo {(demoIndex ?? 0) + 1}/{demoInsights.length}
              </span>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-5 px-2 text-xs"
                  onClick={cycleDemo}
                >
                  Next →
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-5 px-2 text-xs"
                  onClick={() => setDemoIndex(null)}
                >
                  Exit
                </Button>
              </div>
            </>
          ) : (
            <>
              <span className="text-muted-foreground">
                {insights.length} item{insights.length !== 1 ? 's' : ''} shown
              </span>
              <Button
                variant="ghost"
                size="sm"
                className="h-5 px-2 text-xs font-medium"
                style={{ color: agentColor }}
                onClick={cycleDemo}
              >
                🧪 Demo
              </Button>
            </>
          )}
        </div>
        <div className="h-1 bg-muted rounded-full overflow-hidden">
          <motion.div 
            className="h-full rounded-full" 
            style={{ backgroundColor: agentColor }}
            initial={{ width: 0 }}
            animate={{ 
              width: isDemoMode 
                ? `${((demoIndex ?? 0) + 1) / demoInsights.length * 100}%` 
                : (insights.length > 0 ? '100%' : '0%')
            }}
            transition={{ duration: 0.5 }}
          />
        </div>
      </div>
    </UnifiedCard>
  );
};

export default InsightPanelInline;