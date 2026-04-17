export type VoiceStartupModeChange = { active: boolean };

const VOICE_STARTUP_EVENT = 'myagent:voice-startup-mode';

let active = false;
let ttlTimer: number | null = null;

const canUseDom = () => typeof window !== 'undefined' && typeof document !== 'undefined';

export function getVoiceStartupMode(): boolean {
  return active;
}

export function setVoiceStartupMode(next: boolean): void {
  active = next;
  if (!canUseDom()) return;

  try {
    if (next) {
      document.documentElement.dataset.voiceStartup = 'true';
    } else {
      delete document.documentElement.dataset.voiceStartup;
    }
  } catch {
    // ignore
  }

  window.dispatchEvent(
    new CustomEvent<VoiceStartupModeChange>(VOICE_STARTUP_EVENT, {
      detail: { active: next },
    })
  );
}

/**
 * Marks the UI as being in the "voice startup" window (first few seconds of a call)
 * so motion/animations can be throttled to protect audio buffering + WS stability.
 */
export function activateVoiceStartupMode(ttlMs: number = 5000): void {
  if (!canUseDom()) {
    active = true;
    return;
  }

  setVoiceStartupMode(true);

  if (ttlTimer) {
    window.clearTimeout(ttlTimer);
    ttlTimer = null;
  }
  ttlTimer = window.setTimeout(() => {
    ttlTimer = null;
    setVoiceStartupMode(false);
  }, ttlMs);
}

export function deactivateVoiceStartupMode(): void {
  if (!canUseDom()) {
    active = false;
    return;
  }
  if (ttlTimer) {
    window.clearTimeout(ttlTimer);
    ttlTimer = null;
  }
  setVoiceStartupMode(false);
}

export function subscribeVoiceStartupMode(
  listener: (active: boolean) => void
): () => void {
  if (!canUseDom()) return () => {};

  const handler = (e: Event) => {
    const ce = e as CustomEvent<VoiceStartupModeChange>;
    listener(Boolean(ce.detail?.active));
  };

  window.addEventListener(VOICE_STARTUP_EVENT, handler);
  return () => window.removeEventListener(VOICE_STARTUP_EVENT, handler);
}
