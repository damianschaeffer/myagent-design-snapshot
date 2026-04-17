import { createContext, useContext, useState, useCallback, ReactNode, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RELATIONSHIP_TIERS, TRACKS } from '@/config/pricing';

// Track and tier type definitions
export type TrackType = 'business' | 'passion' | 'life';
export type TierType = 'coffee-date' | 'going-steady' | 'moving-in' | 'engagement' | 'marriage' | 'power-couple';

export interface AgentContextData {
  track: TrackType | null;
  tier: TierType | null;
  solution: string | null;
}

// Display labels for tracks
export const trackLabels: Record<TrackType, string> = {
  business: 'business owner',
  passion: 'creator with a passion project',
  life: 'busy person managing life',
};

// Display labels for tiers (derived from centralized config)
export const tierLabels: Record<TierType, { journey: string; plan: string }> = {
  'coffee-date': { journey: RELATIONSHIP_TIERS.coffeeDate.label, plan: RELATIONSHIP_TIERS.coffeeDate.planName },
  'going-steady': { journey: RELATIONSHIP_TIERS.goingSteady.label, plan: RELATIONSHIP_TIERS.goingSteady.planName },
  'moving-in': { journey: RELATIONSHIP_TIERS.movingIn.label, plan: RELATIONSHIP_TIERS.movingIn.planName },
  'engagement': { journey: RELATIONSHIP_TIERS.engagement.label, plan: RELATIONSHIP_TIERS.engagement.planName },
  'marriage': { journey: RELATIONSHIP_TIERS.marriage.label, plan: RELATIONSHIP_TIERS.marriage.planName },
  'power-couple': { journey: RELATIONSHIP_TIERS.powerCouple.label, plan: RELATIONSHIP_TIERS.powerCouple.planName },
};

interface AgentContextValue {
  context: AgentContextData;
  setContext: (data: Partial<AgentContextData>) => void;
  clearContext: () => void;
  getGreetingContext: () => string;
}

const AgentContext = createContext<AgentContextValue | null>(null);

export const AgentContextProvider = ({ children }: { children: ReactNode }) => {
  const [searchParams] = useSearchParams();
  const [context, setContextState] = useState<AgentContextData>({
    track: null,
    tier: null,
    solution: null,
  });

  // Initialize from URL params on mount
  useEffect(() => {
    const track = searchParams.get('track') as TrackType | null;
    const tier = searchParams.get('tier') as TierType | null;
    const solution = searchParams.get('solution');

    if (track || tier || solution) {
      setContextState(prev => ({
        track: track || prev.track,
        tier: tier || prev.tier,
        solution: solution || prev.solution,
      }));
    }
  }, [searchParams]);

  const setContext = useCallback((data: Partial<AgentContextData>) => {
    setContextState(prev => ({ ...prev, ...data }));
  }, []);

  const clearContext = useCallback(() => {
    setContextState({ track: null, tier: null, solution: null });
  }, []);

  // Generate greeting context for Sophia
  const getGreetingContext = useCallback(() => {
    const parts: string[] = [];
    
    if (context.track) {
      parts.push(`a ${trackLabels[context.track]}`);
    }
    
    if (context.tier) {
      parts.push(`starting at the ${tierLabels[context.tier].journey} level`);
    }
    
    if (context.solution) {
      parts.push(`interested in ${context.solution.replace(/-/g, ' ')} solutions`);
    }
    
    return parts.length > 0 ? parts.join(', ') : '';
  }, [context]);

  return (
    <AgentContext.Provider value={{ context, setContext, clearContext, getGreetingContext }}>
      {children}
    </AgentContext.Provider>
  );
};

export const useAgentContext = () => {
  const ctx = useContext(AgentContext);
  if (!ctx) {
    throw new Error('useAgentContext must be used within AgentContextProvider');
  }
  return ctx;
};

// Utility function to build URL with context params
export const buildAgentUrl = (
  basePath: string = '/',
  options?: { track?: TrackType; tier?: TierType; solution?: string }
): string => {
  const params = new URLSearchParams();
  
  if (options?.track) params.set('track', options.track);
  if (options?.tier) params.set('tier', options.tier);
  if (options?.solution) params.set('solution', options.solution);
  
  const queryString = params.toString();
  const hash = '#agents';
  
  return `${basePath}${queryString ? '?' + queryString : ''}${hash}`;
};

// Utility function to scroll to agents with context
export const scrollToAgentsWithContext = (
  options?: { track?: TrackType; tier?: TierType; solution?: string }
) => {
  // Store context in sessionStorage for cross-page navigation
  if (options) {
    sessionStorage.setItem('agentContext', JSON.stringify(options));
  }
  
  // Scroll to agents section
  const agentsSection = document.getElementById('agents');
  if (agentsSection) {
    agentsSection.scrollIntoView({ behavior: 'smooth' });
    // Dispatch highlight event
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('highlight-agents', { detail: options }));
    }, 400);
  }
};

export default AgentContextProvider;
