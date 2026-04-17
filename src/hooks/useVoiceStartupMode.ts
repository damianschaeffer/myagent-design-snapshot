import { useEffect, useState } from 'react';
import {
  getVoiceStartupMode,
  subscribeVoiceStartupMode,
} from '@/lib/voiceStartupMode';

/**
 * React hook for the global "voice startup" window (first few seconds after connect).
 * Used to throttle UI motion that can otherwise starve audio/WebSocket startup.
 */
export function useVoiceStartupMode(): boolean {
  const [active, setActive] = useState<boolean>(() => getVoiceStartupMode());

  useEffect(() => {
    setActive(getVoiceStartupMode());
    return subscribeVoiceStartupMode(setActive);
  }, []);

  return active;
}
