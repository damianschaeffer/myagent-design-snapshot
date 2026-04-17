// src/lib/liveListenAudio.ts
//
// Live Listen: Subscribe to call audio broadcast and play via Web Audio API.
// Handles: Realtime subscription, presence, base64 decode, jitter buffer, playback.
// Does NOT handle UI state — that's the component's job.

import { supabase } from '@/integrations/supabase/client';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { isIOSBrowser } from './pwa';

export interface LiveListenHandle {
  /** Stop listening and clean up all resources */
  stop: () => void;
}

/**
 * Start listening to a call's audio broadcast.
 * Must be called from a user gesture handler (click) for AudioContext to work.
 *
 * @param sessionId - The call's session ID (from call.session_id)
 * @param onError - Called if something goes wrong (channel error, audio failure)
 * @returns A handle with a stop() method for cleanup
 */
export function startLiveListen(
  sessionId: string,
  onError?: (msg: string) => void
): LiveListenHandle {
  let stopped = false;

  // ── AudioContext ────────────────────────────────────────────
  let audioCtx: AudioContext | null = null;
  try {
    audioCtx = new AudioContext({ sampleRate: 16000 });
  } catch {
    onError?.('Unable to play audio');
    return { stop: () => {} };
  }

  // Safari may ignore the requested sample rate — detect and resample if needed
  const actualRate = audioCtx.sampleRate;
  const needsResample = actualRate !== 16000;

  // iOS WebKit: resume suspended AudioContext immediately (user gesture is active)
  // and keep it alive with periodic checks
  let iosKeepAlive: ReturnType<typeof setInterval> | null = null;
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  if (isIOSBrowser()) {
    iosKeepAlive = setInterval(async () => {
      if (audioCtx && audioCtx.state === 'suspended') {
        try { await audioCtx.resume(); } catch {}
      }
    }, 1000);
  }

  // Schedule audio slightly ahead to avoid gaps
  let nextPlayTime = audioCtx.currentTime + 0.2; // 200ms jitter buffer

  // ── Step 1: Call start-live-listen to fork audio via Telnyx API ──
  // This tells Telnyx to fork the call audio to a separate edge function
  // (telnyx-listen-stream) which broadcasts via Supabase Realtime.
  // The forking happens at Telnyx infrastructure level — the main media
  // stream is completely untouched (no event loop contention).
  let channel: RealtimeChannel | null = null;

  // Look up the call ID from the session
  (async () => {
    try {
      // Find the call record to get the call_id
      const { data: callRow } = await supabase
        .from('calls')
        .select('id')
        .eq('session_id', sessionId)
        .eq('status', 'in-progress')
        .maybeSingle();

      if (!callRow) {
        onError?.('Call not found or not in progress');
        stop();
        return;
      }

      // Start the audio fork via the edge function
      const { data, error } = await supabase.functions.invoke('start-live-listen', {
        body: { call_id: callRow.id },
      });

      if (stopped) return; // User cancelled while we were starting

      if (error || !data?.success) {
        const errMsg = data?.error || error?.message || 'Failed to start listen';
        console.error('[LiveListen] start-live-listen failed:', errMsg);
        onError?.(errMsg);
        stop();
        return;
      }

      console.log('[LiveListen] Audio fork started:', data);

      // ── Step 2: Subscribe to the listen channel for audio ──
      // The forked audio goes to telnyx-listen-stream which broadcasts
      // on call-listen:{sessionId} (NOT call-audio:{sessionId}).
      const listenChannel = data.channel || `call-listen:${sessionId}`;
      channel = supabase.channel(listenChannel, {
        config: { broadcast: { self: false } },
      });

      channel.on('broadcast', { event: 'audio' }, ({ payload }) => {
        if (stopped || !audioCtx || audioCtx.state === 'closed') return;

        if (audioCtx.state === 'suspended') {
          audioCtx.resume().catch(() => {});
          return;
        }

        const sources = [payload.caller, payload.agent].filter(Boolean) as string[];
        for (const base64 of sources) {
          const pcm16k = base64ToInt16Array(base64);
          let float32 = int16ToFloat32(pcm16k);

          if (needsResample) {
            float32 = resample(float32, 16000, actualRate);
          }

          const buffer = audioCtx.createBuffer(1, float32.length, actualRate);
          buffer.getChannelData(0).set(float32);

          const source = audioCtx.createBufferSource();
          source.buffer = buffer;
          source.connect(audioCtx.destination);

          const now = audioCtx.currentTime;
          if (nextPlayTime < now) nextPlayTime = now + 0.05;
          source.start(nextPlayTime);
          nextPlayTime += buffer.duration;
        }
      });

      // Also listen for stream end
      channel.on('broadcast', { event: 'listen_ended' }, () => {
        console.log('[LiveListen] Stream ended');
        stop();
      });

      channel.subscribe((status) => {
        if (status === 'CHANNEL_ERROR') {
          onError?.('Audio channel disconnected');
          stop();
        }
      });
    } catch (err) {
      console.error('[LiveListen] Error:', err);
      onError?.('Failed to start listening');
      stop();
    }
  })();

  // ── Cleanup ────────────────────────────────────────────────
  function stop() {
    if (stopped) return;
    stopped = true;
    if (iosKeepAlive) { clearInterval(iosKeepAlive); iosKeepAlive = null; }
    if (channel) supabase.removeChannel(channel);
    if (audioCtx && audioCtx.state !== 'closed') {
      audioCtx.close().catch(() => {});
    }
    audioCtx = null;
  }

  return { stop };
}

// ── Helpers ────────────────────────────────────────────────────

function base64ToInt16Array(base64: string): Int16Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Int16Array(bytes.buffer);
}

function int16ToFloat32(pcm: Int16Array): Float32Array {
  const float = new Float32Array(pcm.length);
  for (let i = 0; i < pcm.length; i++) {
    float[i] = pcm[i] / 32768;
  }
  return float;
}

/** Linear interpolation resampler (16kHz → target rate) */
function resample(input: Float32Array, fromRate: number, toRate: number): Float32Array {
  const ratio = fromRate / toRate;
  const outputLen = Math.round(input.length / ratio);
  const output = new Float32Array(outputLen);
  for (let i = 0; i < outputLen; i++) {
    const srcIdx = i * ratio;
    const low = Math.floor(srcIdx);
    const high = Math.min(low + 1, input.length - 1);
    const frac = srcIdx - low;
    output[i] = input[low] * (1 - frac) + input[high] * frac;
  }
  return output;
}
