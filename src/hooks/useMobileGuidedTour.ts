import { useState, useCallback, useRef, useEffect } from 'react';

export interface TourStep {
  panel: 'context' | 'chat' | 'insights';
  duration: number; // ms to stay on this panel
  description: string; // For debugging
}

// The tour sequence: show context (left), back to chat, show insights (right), back to chat
const TOUR_SEQUENCE: TourStep[] = [
  { panel: 'chat', duration: 2000, description: 'Initial greeting' },
  { panel: 'context', duration: 3500, description: 'Show context panel' },
  { panel: 'chat', duration: 1500, description: 'Back to chat briefly' },
  { panel: 'insights', duration: 3500, description: 'Show insights panel' },
  { panel: 'chat', duration: 0, description: 'Return to chat (final)' },
];

interface UseMobileGuidedTourProps {
  isMobile: boolean;
  isConnected: boolean;
  goToMobilePanel: (panel: 'context' | 'chat' | 'insights', behavior?: ScrollBehavior) => void;
}

export const useMobileGuidedTour = ({
  isMobile,
  isConnected,
  goToMobilePanel,
}: UseMobileGuidedTourProps) => {
  const [isTourActive, setIsTourActive] = useState(false);
  const [isTourComplete, setIsTourComplete] = useState(false);
  const [currentTourStep, setCurrentTourStep] = useState(0);
  const tourTimeoutsRef = useRef<NodeJS.Timeout[]>([]);
  const hasStartedTourRef = useRef(false);

  // Clean up all tour timeouts
  const clearTourTimeouts = useCallback(() => {
    tourTimeoutsRef.current.forEach(t => clearTimeout(t));
    tourTimeoutsRef.current = [];
  }, []);

  // Start the guided tour
  const startTour = useCallback(() => {
    if (!isMobile || isTourComplete || hasStartedTourRef.current) {
      console.log('[GuidedTour] Skipping tour:', { isMobile, isTourComplete, hasStarted: hasStartedTourRef.current });
      return;
    }

    console.log('[GuidedTour] 🎬 Starting mobile guided tour');
    hasStartedTourRef.current = true;
    setIsTourActive(true);
    setCurrentTourStep(0);

    // Schedule all panel transitions
    let cumulativeDelay = 0;
    
    TOUR_SEQUENCE.forEach((step, index) => {
      const timeout = setTimeout(() => {
        console.log(`[GuidedTour] Step ${index + 1}/${TOUR_SEQUENCE.length}: ${step.description} → ${step.panel}`);
        setCurrentTourStep(index);
        goToMobilePanel(step.panel, 'smooth');

        // Mark tour complete on last step
        if (index === TOUR_SEQUENCE.length - 1) {
          setIsTourActive(false);
          setIsTourComplete(true);
          console.log('[GuidedTour] ✅ Tour complete');
        }
      }, cumulativeDelay);

      tourTimeoutsRef.current.push(timeout);
      cumulativeDelay += step.duration;
    });
  }, [isMobile, isTourComplete, goToMobilePanel]);

  // Skip the tour (user taps/swipes during tour)
  const skipTour = useCallback(() => {
    if (!isTourActive) return;
    
    console.log('[GuidedTour] ⏭️ Tour skipped by user');
    clearTourTimeouts();
    setIsTourActive(false);
    setIsTourComplete(true);
    goToMobilePanel('chat', 'smooth');
  }, [isTourActive, clearTourTimeouts, goToMobilePanel]);

  // NOTE: Tour is now agent-driven via voice tool calls (show_panel),
  // so we do not auto-start a timed tour on connect.
  // The user can still start it manually by calling startTour() if needed.
  useEffect(() => {
    // intentionally no-op
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => clearTourTimeouts();
  }, [clearTourTimeouts]);

  // Reset tour state when disconnected (so it can run again next connection)
  useEffect(() => {
    if (!isConnected) {
      hasStartedTourRef.current = false;
      // Don't reset isTourComplete - only reset on new mount
    }
  }, [isConnected]);

  return {
    isTourActive,
    isTourComplete,
    currentTourStep,
    startTour,
    skipTour,
  };
};
