import { useState, useCallback } from 'react';

// Highlightable UI elements during the guided tour
export type HighlightableElement = 
  | 'paperclip'           // Attachment button in chat footer
  | 'swipe_left'          // Navigation hint to swipe left (to context)
  | 'swipe_right'         // Navigation hint to swipe right (to insights)
  | 'context_panel'       // The entire context panel
  | 'insights_panel'      // The entire insights panel
  | 'chat_panel'          // The main chat area
  | 'voice_button'        // The microphone/call button
  | 'message_input'       // The text input area
  | 'none';               // Clear all highlights

export interface HighlightState {
  element: HighlightableElement;
  isActive: boolean;
  pulseColor?: string;
}

export const useGuidedTourHighlights = () => {
  const [activeHighlight, setActiveHighlight] = useState<HighlightableElement>('none');
  const [highlightColor, setHighlightColor] = useState<string>('#00D4FF');
  
  // Highlight a specific element with optional color
  const highlightElement = useCallback((element: HighlightableElement, color?: string) => {
    console.log('[GuidedTour] 🔦 Highlighting:', element, 'color:', color);
    setActiveHighlight(element);
    if (color) {
      setHighlightColor(color);
    }
  }, []);
  
  // Clear all highlights
  const clearHighlights = useCallback(() => {
    console.log('[GuidedTour] 🔦 Clearing highlights');
    setActiveHighlight('none');
  }, []);
  
  // Check if a specific element should be highlighted
  const isHighlighted = useCallback((element: HighlightableElement): boolean => {
    return activeHighlight === element;
  }, [activeHighlight]);
  
  return {
    activeHighlight,
    highlightColor,
    highlightElement,
    clearHighlights,
    isHighlighted,
  };
};
