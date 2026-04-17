import { memo, useState, useEffect, useCallback, useMemo, Component, ReactNode, ErrorInfo } from 'react';
import { InsightItem } from '@/types/insightPanel';
import InsightPanelInline from './InsightPanelInline';
import { UnifiedCard } from '@/components/ui/UnifiedCard';
import { AlertCircle } from 'lucide-react';

interface MobileInsightPanelWrapperProps {
  insights: InsightItem[];
  onClose: () => void;
  onRemoveInsight: (id: string) => void;
  agentColor?: string;
  secondaryColor?: string;
  glowColor?: string;
}

// Error boundary to prevent crashes from malformed insight content
class InsightErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode; fallback: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(_: Error) {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[InsightErrorBoundary] Caught error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

// Fallback UI when insight panel crashes - USES UnifiedCard for consistency
const InsightPanelFallback = ({ agentColor = '#22c55e' }: { agentColor?: string }) => (
  <UnifiedCard topBorderColor={agentColor} hoverable={false} className="h-full flex flex-col overflow-hidden p-0">
    <div className="flex-1 flex items-center justify-center p-6">
      <div className="text-center space-y-2">
        <AlertCircle className="w-8 h-8 mx-auto text-muted-foreground/50" />
        <p className="text-muted-foreground text-sm">Unable to display insights</p>
        <p className="text-xs text-muted-foreground/70">Content format error - try refreshing</p>
      </div>
    </div>
  </UnifiedCard>
);

/**
 * Wrapper component that debounces insight updates to prevent
 * iOS scroll-snap freezing during rapid state changes.
 * Uses memo to prevent unnecessary re-renders of the parent pager.
 */
export const MobileInsightPanelWrapper = memo(function MobileInsightPanelWrapper({
  insights,
  onClose,
  onRemoveInsight,
  agentColor,
  secondaryColor,
  glowColor,
}: MobileInsightPanelWrapperProps) {
  // Buffer insights to debounce rapid updates
  const [bufferedInsights, setBufferedInsights] = useState<InsightItem[]>(insights);
  
  // Debounce insight updates to avoid re-render during scroll
  useEffect(() => {
    // Immediately sync if we have fewer items (removal is instant)
    if (insights.length < bufferedInsights.length) {
      setBufferedInsights(insights);
      return;
    }
    
    // Delay new insight additions to avoid scroll interruption
    const timeout = setTimeout(() => {
      setBufferedInsights(insights);
    }, 150); // Small delay to let scroll settle
    
    return () => clearTimeout(timeout);
  }, [insights, bufferedInsights.length]);

  // Memoize handlers to prevent re-render propagation
  const handleClose = useCallback(() => onClose(), [onClose]);
  const handleRemove = useCallback((id: string) => onRemoveInsight(id), [onRemoveInsight]);

  // Memoize the color props object
  const colorProps = useMemo(() => ({
    agentColor,
    secondaryColor,
    glowColor,
  }), [agentColor, secondaryColor, glowColor]);

  return (
    <InsightErrorBoundary fallback={<InsightPanelFallback agentColor={agentColor} />}>
      <InsightPanelInline
        insights={bufferedInsights}
        onClose={handleClose}
        onRemoveInsight={handleRemove}
        {...colorProps}
      />
    </InsightErrorBoundary>
  );
});

export default MobileInsightPanelWrapper;