/**
 * useOperatorWebRTC — Browser-side WebRTC for operator listen-in and takeover
 *
 * NEW FLOW (server-side conference join — browser never needs call_control_id):
 * 1. Browser calls join-conference → creates pending_operator_joins record
 * 2. Browser calls bridge number via TelnyxRTC
 * 3. webrtc-call-control auto-answers, finds pending record, joins conference
 * 4. Server broadcasts confirmation via Supabase Realtime
 * 5. Browser hears the call
 *
 * OPTIMIZATION: TelnyxRTC client is pre-connected on mount for instant listen-in.
 * SIP registration happens in the background (~800ms) so clicks are near-instant.
 */

import { useState, useRef, useCallback, useEffect } from "react";
import { TelnyxRTC } from "@telnyx/webrtc";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { isIOSBrowser } from "@/lib/pwa";

const BRIDGE_NUMBER = "+12394480705";
const SIP_USERNAME = "gencredLBKFvJDg8OkNNlMAibrsFurSPtgLuJYnnzoh9GeukW";
const SIP_PASSWORD = "13c47389292f43fb8f0e0d7cd96aca1e";

/** Log to server for debugging */
async function debugLog(step: string, message: string, callId?: string, extra?: Record<string, unknown>) {
  console.log(`[WebRTC] ${step}: ${message}`, extra || "");
  try {
    await supabase.from("webrtc_debug_logs").insert({
      step, message,
      call_id: callId || null,
      user_agent: navigator.userAgent,
      extra: extra ? JSON.stringify(extra) : null,
    });
  } catch {}
}

export type OperatorWebRTCState =
  | "disconnected"
  | "ready"       // SIP registered, waiting for user action
  | "connecting"
  | "calling"
  | "joining"
  | "monitoring"
  | "taking-over"
  | "live"
  | "error";

interface UseOperatorWebRTCReturn {
  state: OperatorWebRTCState;
  error: string | null;
  startListening: (callId: string) => Promise<void>;
  takeOver: (callId: string) => Promise<void>;
  directTakeover: (callId: string) => Promise<void>;
  disconnect: () => void;
  isMuted: boolean;
  toggleMute: () => void;
  isSpeaker: boolean;
  toggleSpeaker: () => void;
}

// ── AI Audio Playback via Web Audio API ──
// MOBILE-OPTIMIZED: Adapted from AudioStreamer patterns (proven on mobile web calls).
// Defaults to earpiece via MediaStreamDestination → <audio> element.
// Toggle to speaker mode routes through AudioContext.destination (loudspeaker).
// Matches iPhone in-call UX: earpiece default, tap speaker icon to switch.
//
// Key mobile features (borrowed from AudioStreamer):
// - Pre-buffering: waits for MIN_CHUNKS_BEFORE_PLAY before starting playback
// - iOS keep-alive: silent oscillator every 1s prevents AudioContext suspension
// - Sample rate handling: detects native rate, resamples 16kHz source if needed
// - Safari "interrupted" state: handles third AudioContext state on tab switch/screen lock
// - MediaSession API: lock screen controls for background audio survival
// - Active source tracking: clean stop without orphaned audio nodes

const SOURCE_SAMPLE_RATE = 16000;
const MIN_CHUNKS_BEFORE_PLAY = 3;
const INITIAL_BUFFER_TIME = 0.35; // seconds of buffer before first playback (needs headroom for network jitter)
const SCHEDULE_AHEAD_TIME = 0.5;  // seconds to schedule ahead (larger than AudioStreamer — network chunks are bursty)
const BUFFER_CHECK_INTERVAL = 30;  // ms between queue drain checks (fast response when new data arrives)
const UNDERRUN_REBUFFER_TIME = 0.15; // seconds to re-buffer after an underrun gap

function createAudioPlayer() {
  let audioCtx: AudioContext | null = null;
  let earpieceDest: MediaStreamAudioDestinationNode | null = null;
  let gainNode: GainNode | null = null;
  let audioEl: HTMLAudioElement | null = null;
  let useSpeaker = false;

  // Playback state (AudioStreamer pattern)
  let scheduledTime = 0;
  let isPlaying = false;
  let chunksReceived = 0;
  const audioQueue: Float32Array[] = [];
  const activeSources = new Set<AudioBufferSourceNode>();
  let checkInterval: number | null = null;
  let iosKeepAliveInterval: number | null = null;
  let resampleRatio = 1; // 1 = no resampling needed (native rate matches source)
  let lastResampleSample = 0; // For smooth resampling across chunk boundaries

  const ensureContext = () => {
    if (audioCtx) return;
    // Don't force sampleRate — let browser use native rate (usually 48kHz on mobile).
    // We resample 16kHz source → native rate in play() instead.
    audioCtx = new AudioContext();
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }

    // Calculate resample ratio: if native is 48kHz and source is 16kHz, ratio = 3
    const nativeRate = audioCtx.sampleRate;
    resampleRatio = nativeRate / SOURCE_SAMPLE_RATE;
    if (resampleRatio !== 1) {
      console.log(`[ListenLive] Resampling ${SOURCE_SAMPLE_RATE}Hz → ${nativeRate}Hz (${resampleRatio}x)`);
    }

    // Earpiece path: MediaStreamDestination → <audio> element
    earpieceDest = audioCtx.createMediaStreamDestination();
    gainNode = audioCtx.createGain();
    gainNode.connect(useSpeaker ? audioCtx.destination : earpieceDest);

    audioEl = document.getElementById("operator-ai-audio") as HTMLAudioElement;
    if (!audioEl) {
      audioEl = document.createElement("audio");
      audioEl.id = "operator-ai-audio";
      audioEl.autoplay = true;
      audioEl.setAttribute("playsinline", "true");
      document.body.appendChild(audioEl);
    }
    audioEl.srcObject = earpieceDest.stream;

    // EARPIECE ROUTING: Mobile browsers play <audio> through the loudspeaker by default
    // (media playback mode). To route to earpiece, we need "communication mode" which
    // requires either an active getUserMedia stream or setSinkId('earpiece').
    if (!useSpeaker) {
      activateEarpieceRouting(audioEl);
    }

    // Safari "interrupted" state handler (third state beyond suspended/running).
    // TypeScript AudioContextState doesn't include 'interrupted' — it's Safari-only.
    audioCtx.addEventListener('statechange', () => {
      const state = audioCtx?.state as string;
      if (state === 'interrupted') {
        console.log('[ListenLive] AudioContext interrupted by OS (tab switch/screen lock)');
      }
      if (state === 'suspended') {
        audioCtx?.resume().catch(() => {});
      }
    });

    // Recover audio on tab return
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && audioCtx && audioCtx.state !== 'running') {
        console.log('[ListenLive] Tab visible — resuming AudioContext');
        audioCtx.resume().catch(() => {});
      }
    });

    // iOS keep-alive: prevent aggressive AudioContext suspension between chunks
    if (isIOSBrowser()) {
      startIOSKeepAlive();
    }

    // MediaSession API for lock screen controls
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: 'Live Call',
        artist: 'MyAgent',
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        if (gainNode) gainNode.gain.setValueAtTime(0, audioCtx!.currentTime);
      });
      navigator.mediaSession.setActionHandler('play', () => {
        if (gainNode) gainNode.gain.setValueAtTime(1, audioCtx!.currentTime);
        audioCtx?.resume().catch(() => {});
      });
    }

    // Warm up: play silent buffer to prime the audio pipeline (prevents first-chunk stutter)
    const silentBuffer = audioCtx.createBuffer(1, 1024, audioCtx.sampleRate);
    const warmupSource = audioCtx.createBufferSource();
    warmupSource.buffer = silentBuffer;
    warmupSource.connect(gainNode);
    warmupSource.start();

    scheduledTime = audioCtx.currentTime;
  };

  // Dummy mic stream to flip OS audio routing to "communication mode" (earpiece).
  // Mobile OSes only route to earpiece when getUserMedia is active.
  let dummyMicStream: MediaStream | null = null;

  async function activateEarpieceRouting(el: HTMLAudioElement) {
    // Method 1: setSinkId('earpiece') — Chrome Android 110+, not on iOS Safari
    if ('setSinkId' in el) {
      try {
        await (el as any).setSinkId('earpiece');
        console.log('[ListenLive] setSinkId("earpiece") succeeded');
        return;
      } catch (e) {
        console.log('[ListenLive] setSinkId("earpiece") not supported, falling back to getUserMedia');
      }
    }

    // Method 2: Request mic access to flip OS into communication/earpiece mode.
    // We don't use the mic — we just need the OS to switch audio routing.
    // The stream is kept alive (but muted) for the duration of listening.
    try {
      dummyMicStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // Immediately mute all tracks — we don't want to record anything
      dummyMicStream.getAudioTracks().forEach(t => t.enabled = false);
      console.log('[ListenLive] getUserMedia activated — OS should route to earpiece');
    } catch (e) {
      console.log('[ListenLive] getUserMedia denied — audio will play on speaker');
    }
  }

  function deactivateEarpieceRouting() {
    if (dummyMicStream) {
      dummyMicStream.getTracks().forEach(t => t.stop());
      dummyMicStream = null;
    }
    if (audioEl && 'setSinkId' in audioEl) {
      try { (audioEl as any).setSinkId(''); } catch {}
    }
  }

  function startIOSKeepAlive() {
    if (iosKeepAliveInterval) return;
    iosKeepAliveInterval = window.setInterval(async () => {
      if (audioCtx && audioCtx.state === 'suspended') {
        console.log('[ListenLive] iOS: Resuming suspended AudioContext');
        try { await audioCtx.resume(); } catch {}
      }
    }, 1000);
  }

  // Resample 16kHz Float32Array → native sample rate using linear interpolation.
  // Maintains lastResampleSample across calls so chunk boundaries blend smoothly
  // (no clicks/pops where one chunk ends and the next begins).
  function resample(input: Float32Array): Float32Array {
    if (resampleRatio === 1) return input;
    const outputLength = Math.floor(input.length * resampleRatio);
    const output = new Float32Array(outputLength);
    for (let i = 0; i < outputLength; i++) {
      const srcPos = i / resampleRatio;
      const srcIndex = Math.floor(srcPos);
      const frac = srcPos - srcIndex;
      // Use lastResampleSample for interpolation at the start of this chunk
      const s0 = srcIndex < 0 ? lastResampleSample : (input[srcIndex] ?? 0);
      const s1 = input[Math.min(srcIndex + 1, input.length - 1)] ?? 0;
      output[i] = s0 + frac * (s1 - s0);
    }
    // Save last sample for next chunk's boundary interpolation
    if (input.length > 0) lastResampleSample = input[input.length - 1];
    return output;
  }

  function scheduleNextBuffer() {
    if (!audioCtx || !gainNode) return;
    // Resume if suspended during playback
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }

    // Detect underrun: if scheduledTime fell behind currentTime, the queue ran dry
    // and there was a silence gap. Re-buffer slightly to rebuild cushion instead
    // of starting instantly (which causes a jarring "catch-up" effect).
    if (scheduledTime < audioCtx.currentTime) {
      scheduledTime = audioCtx.currentTime + UNDERRUN_REBUFFER_TIME;
    }

    while (audioQueue.length > 0 && scheduledTime < audioCtx.currentTime + SCHEDULE_AHEAD_TIME) {
      const audioData = audioQueue.shift()!;
      const audioBuffer = audioCtx.createBuffer(1, audioData.length, audioCtx.sampleRate);
      audioBuffer.getChannelData(0).set(audioData);
      const source = audioCtx.createBufferSource();

      activeSources.add(source);
      source.onended = () => { activeSources.delete(source); };

      source.buffer = audioBuffer;
      source.connect(gainNode);
      source.start(scheduledTime);
      scheduledTime += audioBuffer.duration;
    }

    if (audioQueue.length === 0) {
      // Queue drained — poll for more (fast interval to minimize gap)
      if (!checkInterval) {
        checkInterval = window.setInterval(() => {
          if (audioQueue.length > 0) scheduleNextBuffer();
        }, BUFFER_CHECK_INTERVAL);
      }
    } else {
      // More data — schedule next drain
      const nextCheckTime = (scheduledTime - audioCtx.currentTime) * 1000;
      setTimeout(() => scheduleNextBuffer(), Math.max(0, nextCheckTime - 50));
    }
  }

  // Decode base64 PCM16 → Float32Array (normalized ±1.0)
  function decodeBase64PCM(base64Pcm: string): Float32Array {
    const binaryStr = atob(base64Pcm);
    const bytes = new Uint8Array(binaryStr.length);
    for (let i = 0; i < binaryStr.length; i++) bytes[i] = binaryStr.charCodeAt(i);
    const int16 = new Int16Array(bytes.buffer);
    const float32 = new Float32Array(int16.length);
    for (let i = 0; i < int16.length; i++) float32[i] = int16[i] / 32768;
    return float32;
  }

  // Mix caller + agent audio together (additive mix with clamp).
  // Both streams represent simultaneous audio — they must overlap, not play sequentially.
  function mixStreams(caller: Float32Array | null, agent: Float32Array | null): Float32Array {
    if (!caller && !agent) return new Float32Array(0);
    if (!caller) return agent!;
    if (!agent) return caller;
    const len = Math.max(caller.length, agent.length);
    const mixed = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      const c = i < caller.length ? caller[i] : 0;
      const a = i < agent.length ? agent[i] : 0;
      // Additive mix, clamped to prevent clipping
      mixed[i] = Math.max(-1, Math.min(1, c + a));
    }
    return mixed;
  }

  // Play a single pre-mixed audio chunk (called from playMixed, or legacy single-stream)
  function enqueueAudio(float32: Float32Array) {
    ensureContext();
    if (audioCtx!.state !== 'running') audioCtx!.resume().catch(() => {});

    const resampled = resample(float32);
    audioQueue.push(resampled);
    chunksReceived++;

    if (!isPlaying && chunksReceived >= MIN_CHUNKS_BEFORE_PLAY) {
      isPlaying = true;
      scheduledTime = audioCtx!.currentTime + INITIAL_BUFFER_TIME;
      scheduleNextBuffer();
    }
  }

  // Play mixed caller+agent audio (primary path — both streams overlaid simultaneously)
  const playMixed = (callerBase64: string | null, agentBase64: string | null) => {
    const callerPcm = callerBase64 ? decodeBase64PCM(callerBase64) : null;
    const agentPcm = agentBase64 ? decodeBase64PCM(agentBase64) : null;
    const mixed = mixStreams(callerPcm, agentPcm);
    if (mixed.length > 0) enqueueAudio(mixed);
  };

  // Legacy single-stream play (backward compat)
  const play = (base64Pcm: string) => {
    enqueueAudio(decodeBase64PCM(base64Pcm));
  };

  const setSpeaker = (speaker: boolean) => {
    useSpeaker = speaker;
    if (gainNode && audioCtx && earpieceDest) {
      gainNode.disconnect();
      gainNode.connect(speaker ? audioCtx.destination : earpieceDest);
    }
    // Toggle OS audio routing: earpiece (communication mode) ↔ speaker (media mode)
    if (speaker) {
      deactivateEarpieceRouting();
      if (audioEl && 'setSinkId' in audioEl) {
        try { (audioEl as any).setSinkId(''); } catch {} // default = speaker
      }
    } else if (audioEl) {
      activateEarpieceRouting(audioEl);
    }
  };

  const stop = () => {
    // Stop all scheduled/playing sources immediately
    activeSources.forEach((source) => {
      try { source.stop(0); source.disconnect(); } catch {}
    });
    activeSources.clear();

    if (checkInterval) { clearInterval(checkInterval); checkInterval = null; }
    if (iosKeepAliveInterval) { clearInterval(iosKeepAliveInterval); iosKeepAliveInterval = null; }
    deactivateEarpieceRouting();

    // Clear queue and state
    audioQueue.length = 0;
    isPlaying = false;
    chunksReceived = 0;
    scheduledTime = 0;
    lastResampleSample = 0;

    if (audioEl) {
      audioEl.srcObject = null;
      audioEl.remove();
      audioEl = null;
    }
    if (gainNode) {
      try { gainNode.disconnect(); } catch {}
      gainNode = null;
    }
    if (audioCtx) {
      audioCtx.close().catch(() => {});
      audioCtx = null;
    }
    earpieceDest = null;
  };

  // Eagerly initialize AudioContext — must be called in user gesture context (tap handler)
  const init = () => { ensureContext(); };

  return { play, playMixed, stop, setSpeaker, init };
}

export function useOperatorWebRTC(): UseOperatorWebRTCReturn {
  const [state, setState] = useState<OperatorWebRTCState>("disconnected");
  const [error, setError] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaker, setIsSpeaker] = useState(false);

  const clientRef = useRef<TelnyxRTC | null>(null);
  const callRef = useRef<any>(null);
  const clientReadyRef = useRef(false);
  const audioChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const audioPlayerRef = useRef<ReturnType<typeof createAudioPlayer> | null>(null);

  // TelnyxRTC deferred to takeover only — Listen Live uses Realtime relay
  useEffect(() => {
    return () => { cleanupAll(); };
  }, []);

  /** Initialize or reuse the TelnyxRTC client */
  const initClient = useCallback(() => {
    // Already connected and ready — skip
    if (clientRef.current && clientReadyRef.current) return;
    // Clean up any stale client
    if (clientRef.current) {
      try { clientRef.current.disconnect(); } catch {}
      clientRef.current = null;
    }
    clientReadyRef.current = false;

    try {
      const client = new TelnyxRTC({
        login: SIP_USERNAME,
        password: SIP_PASSWORD,
      });

      // Set up audio element
      let audioEl = document.getElementById("operator-remote-audio") as HTMLAudioElement;
      if (!audioEl) {
        audioEl = document.createElement("audio");
        audioEl.id = "operator-remote-audio";
        audioEl.autoplay = true;
        audioEl.setAttribute("playsinline", "true");
        document.body.appendChild(audioEl);
      }
      (client as any).remoteElement = "operator-remote-audio";

      client.on("telnyx.socket.open", () => debugLog("preconnect_open", "WebSocket opened"));
      client.on("telnyx.socket.close", () => {
        debugLog("preconnect_close", "WebSocket closed");
        clientReadyRef.current = false;
        // Only reset to disconnected if we weren't in an active call
        if (!callRef.current) {
          setState("disconnected");
        }
      });
      client.on("telnyx.ready", () => {
        debugLog("preconnect_ready", "SIP registered — ready for instant listen-in");
        clientReadyRef.current = true;
        // Only transition to ready if we're still in the initial state
        setState((prev) => prev === "disconnected" ? "ready" : prev);
      });
      client.on("telnyx.error", (err: any) => {
        debugLog("preconnect_error", `Telnyx error: ${JSON.stringify(err)}`);
        clientReadyRef.current = false;
      });

      client.connect();
      clientRef.current = client;
    } catch (err) {
      debugLog("preconnect_fail", `Init failed: ${err}`);
    }
  }, []);

  const cleanupAll = () => {
    if (callRef.current) {
      try { callRef.current.hangup(); } catch {}
      callRef.current = null;
    }
    if (audioChannelRef.current) {
      supabase.removeChannel(audioChannelRef.current);
      audioChannelRef.current = null;
    }
    if (audioPlayerRef.current) {
      audioPlayerRef.current.stop();
      audioPlayerRef.current = null;
    }
    if (clientRef.current) {
      try { clientRef.current.disconnect(); } catch {}
      clientRef.current = null;
    }
    clientReadyRef.current = false;
  };

  /** Ensure client is ready, with a short fallback wait */
  const ensureClient = async (): Promise<TelnyxRTC> => {
    // Client already connected and ready
    if (clientRef.current && clientReadyRef.current) {
      return clientRef.current;
    }

    // Client exists but not ready yet — wait for it
    if (clientRef.current) {
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error("SIP registration timed out (10s)")), 10000);
        clientRef.current!.on("telnyx.ready", () => { clearTimeout(timeout); resolve(); });
      });
      return clientRef.current!;
    }

    // No client at all — create one and wait
    initClient();
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error("SIP registration timed out (15s)")), 15000);
      const check = () => {
        if (clientReadyRef.current) { clearTimeout(timeout); resolve(); }
        else setTimeout(check, 100);
      };
      check();
    });
    return clientRef.current!;
  };

  const startListening = useCallback(async (callId: string) => {
    try {
      setState("connecting");
      setError(null);

      // MOBILE CRITICAL: Create AudioContext BEFORE any await.
      // Mobile browsers (iOS Safari, Chrome) require AudioContext creation
      // to happen synchronously inside a user gesture handler. Once we hit
      // an await, we leave the gesture context and AudioContext will be
      // permanently suspended with no way to resume it.
      const player = createAudioPlayer();
      audioPlayerRef.current = player;
      player.init();  // Must happen before first await!

      await debugLog("listen_start", "Setting up relay audio stream", callId);
      toast({ title: "Connecting", description: "Setting up audio stream..." });

      const { data: callData } = await supabase
        .from("calls")
        .select("session_id")
        .eq("id", callId)
        .single();

      if (!callData?.session_id) {
        throw new Error("No session_id found — cannot listen to this call");
      }

      const aiChannel = supabase.channel(`call-audio:${callData.session_id}`, {
        config: { broadcast: { self: false } },
      });

      let audioChunkCount = 0;
      aiChannel
        .on("broadcast", { event: "audio" }, ({ payload }: any) => {
          audioChunkCount++;
          try {
            // Mix caller + agent into a single overlapping stream (not sequential)
            player.playMixed(payload?.caller || null, payload?.agent || null);
          } catch (e) {
            console.error(`[Listen Live] Audio play error on chunk #${audioChunkCount}:`, e);
            debugLog("listen_play_error", `Chunk #${audioChunkCount}: ${e}`, callId, {
              hasCallerData: !!payload?.caller,
              callerLen: payload?.caller?.length || 0,
              hasAgentData: !!payload?.agent,
              agentLen: payload?.agent?.length || 0,
            });
          }
          if (audioChunkCount === 1 || audioChunkCount % 10 === 0) {
            console.log(`[Listen Live] Audio chunk #${audioChunkCount} received`, {
              caller: payload?.caller ? `${payload.caller.length} chars` : 'none',
              agent: payload?.agent ? `${payload.agent.length} chars` : 'none',
            });
          }
        })
        .subscribe((status: string) => {
          if (status === "SUBSCRIBED") {
            // No presence tracking needed — media-stream always relays audio.
            // This eliminates the Realtime WebSocket inside the Gemini isolate.
            debugLog("listen_ok", "Subscribed to relay audio — no presence tracking (v3)", callId);
          } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
            console.error(`[Listen Live] Channel subscription failed: ${status}`);
            debugLog("listen_channel_error", `Channel status: ${status}`, callId);
          }
        });

      audioChannelRef.current = aiChannel;

      setState("monitoring");
      toast({ title: "Listening", description: "You are now monitoring the call" });

    } catch (err: any) {
      const msg = err.message || String(err);
      await debugLog("listen_FAILED", msg, callId);
      setError(msg);
      setState("error");
      toast({ title: "Listen Failed", description: msg, variant: "destructive" });
    }
  }, []);

  const takeOver = useCallback(async (callId: string) => {
    // In the Realtime-only Listen Live architecture, the operator is NOT in the
    // conference during listen mode. Take Over must do a full conference join
    // (same as directTakeover) plus kill the agent.
    try {
      setState("taking-over");
      setError(null);
      toast({ title: "Taking Over", description: "Connecting to call..." });

      // Stop Realtime audio stream (we're switching to live conference audio)
      if (audioChannelRef.current) {
        supabase.removeChannel(audioChannelRef.current);
        audioChannelRef.current = null;
      }
      if (audioPlayerRef.current) {
        audioPlayerRef.current.stop();
        audioPlayerRef.current = null;
      }

      // Set operator-active FIRST — permanent kill signal
      await supabase.from('calls').update({ status: 'operator-active' }).eq('id', callId);

      // Join conference as BARGE — same flow as directTakeover
      let joinResult: any = null;
      const MAX_JOIN_RETRIES = 6;
      let lastError = "";
      for (let attempt = 1; attempt <= MAX_JOIN_RETRIES; attempt++) {
        try {
          const resp = await supabase.functions.invoke("join-conference", {
            body: { call_id: callId, role: "barge" },
          });
          if (resp.error) {
            lastError = resp.error.message || String(resp.error);
          } else if (resp.data?.success) {
            joinResult = resp.data;
            break;
          } else {
            lastError = resp.data?.error || "Unknown join error";
          }
        } catch (e: any) {
          lastError = e.message || String(e);
        }
        if (attempt < MAX_JOIN_RETRIES) {
          toast({ title: "Connecting...", description: `Waiting for conference (${attempt}/${MAX_JOIN_RETRIES})` });
          await new Promise(r => setTimeout(r, 2000));
        }
      }

      if (!joinResult?.success) {
        throw new Error(lastError || "Failed to join conference");
      }

      // Connect WebRTC bridge
      const client = await ensureClient();
      setState("calling");

      const call = client.newCall({
        destinationNumber: BRIDGE_NUMBER,
        audio: true,
        video: false,
      });
      callRef.current = call;

      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error("Bridge call not answered (25s)")), 25000);
        client.on("telnyx.notification", (n: any) => {
          if (n.type !== "callUpdate") return;
          const c = n.call;
          if (c.state === "active") { clearTimeout(timeout); callRef.current = c; resolve(); }
          else if (c.state === "hangup" || c.state === "destroy") {
            clearTimeout(timeout); reject(new Error(`Bridge call failed: ${c.cause || "ended"}`));
          }
        });
      });

      setState("joining");

      // Wait for server join confirmation
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error("Conference join not confirmed (15s)")), 15000);
        const channel = supabase.channel(`operator-join:${callId}`);
        channel
          .on("broadcast", { event: "joined" }, () => {
            clearTimeout(timeout);
            supabase.removeChannel(channel);
            resolve();
          })
          .subscribe();
      });

      // Kill the AI
      await supabase.functions.invoke("takeover-call", {
        body: { call_id: callId },
      });

      setState("live");
      toast({ title: "You're Live", description: "You are now talking to the caller" });
    } catch (err: any) {
      const msg = err.message || String(err);
      setError(msg);
      setState("error");
      toast({ title: "Takeover Failed", description: msg, variant: "destructive" });
      if (callRef.current) {
        try { callRef.current.hangup(); } catch {}
        callRef.current = null;
      }
    }
  }, []);

  /** Direct takeover: join conference as barge + kill AI in one step. No listen-first required. */
  const directTakeover = useCallback(async (callId: string) => {
    try {
      setState("connecting");
      setError(null);

      // Step 1: Create pending join as BARGE (not monitor)
      // Retry up to 5 times with 2s delay — the conference may not exist yet
      // if the user tapped Take Call before the AI stream fully initialized.
      await debugLog("direct_step1", "Creating pending join as BARGE", callId);
      toast({ title: "Taking Over", description: "Connecting to call..." });

      let joinResult: any = null;
      const MAX_JOIN_RETRIES = 6;
      let lastError = "";
      for (let attempt = 1; attempt <= MAX_JOIN_RETRIES; attempt++) {
        try {
          const resp = await supabase.functions.invoke("join-conference", {
            body: { call_id: callId, role: "barge" },
          });
          // supabase.functions.invoke may return error in data or error field
          if (resp.error) {
            lastError = resp.error.message || String(resp.error);
          } else if (resp.data?.success) {
            joinResult = resp.data;
            break;
          } else {
            lastError = resp.data?.error || "Unknown join error";
          }
        } catch (e: any) {
          // supabase.functions.invoke throws on some non-2xx responses
          lastError = e.message || String(e);
        }

        // Retry — conference is created ~8s into the call
        if (attempt < MAX_JOIN_RETRIES) {
          await debugLog("direct_step1_retry", `Join attempt ${attempt} failed (${lastError}), retrying in 2s...`, callId);
          toast({ title: "Connecting...", description: `Waiting for call to connect (${attempt}/${MAX_JOIN_RETRIES})` });
          await new Promise(r => setTimeout(r, 2000));
        }
      }

      if (!joinResult?.success) {
        throw new Error(lastError || "Failed to join conference — try again after the agent answers");
      }

      // Step 2: Connect WebRTC and call bridge
      await debugLog("direct_step2", "Calling bridge as barge", callId);
      const client = await ensureClient();
      setState("calling");

      const call = client.newCall({
        destinationNumber: BRIDGE_NUMBER,
        audio: true,
        video: false,
      });
      callRef.current = call;

      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error("Bridge call not answered (25s)")), 25000);
        client.on("telnyx.notification", (n: any) => {
          if (n.type !== "callUpdate") return;
          const c = n.call;
          if (c.state === "active") { clearTimeout(timeout); callRef.current = c; resolve(); }
          else if (c.state === "hangup" || c.state === "destroy") {
            clearTimeout(timeout); reject(new Error(`Bridge call failed: ${c.cause || "ended"}`));
          }
        });
      });

      setState("joining");

      // Step 3: Wait for server join confirmation
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error("Conference join not confirmed (15s)")), 15000);
        const channel = supabase.channel(`operator-join:${callId}`);
        channel
          .on("broadcast", { event: "joined" }, () => {
            clearTimeout(timeout);
            supabase.removeChannel(channel);
            resolve();
          })
          .subscribe();
      });

      // Step 4: Kill the AI permanently — set operator-active FIRST, then send ai_stop
      await debugLog("direct_step4", "Setting operator-active + sending AI stop", callId);
      // Set operator-active in DB immediately — this is the permanent kill signal
      await supabase.from('calls').update({ status: 'operator-active' }).eq('id', callId);
      await supabase.functions.invoke("takeover-call", {
        body: { call_id: callId },
      });

      setState("live");
      toast({ title: "You're Live", description: "You are now talking to the caller" });

    } catch (err: any) {
      const msg = err.message || String(err);
      await debugLog("direct_FAILED", msg, callId);
      setError(msg);
      setState("error");
      toast({ title: "Takeover Failed", description: msg, variant: "destructive" });
      if (callRef.current) {
        try { callRef.current.hangup(); } catch {}
        callRef.current = null;
      }
    }
  }, []);

  const disconnect = useCallback(() => {
    // Hang up the active call but keep the client alive for next use
    if (callRef.current) {
      try { callRef.current.hangup(); } catch {}
      callRef.current = null;
    }
    // Clean up AI audio stream
    if (audioChannelRef.current) {
      supabase.removeChannel(audioChannelRef.current);
      audioChannelRef.current = null;
    }
    if (audioPlayerRef.current) {
      audioPlayerRef.current.stop();
      audioPlayerRef.current = null;
    }
    setIsMuted(false);
    setError(null);
    // Reset to ready if client is still connected, otherwise disconnected
    setState(clientReadyRef.current ? "ready" : "disconnected");
  }, []);

  const toggleMute = useCallback(() => {
    if (callRef.current) {
      if (isMuted) callRef.current.unmuteAudio();
      else callRef.current.muteAudio();
      setIsMuted(!isMuted);
    }
  }, [isMuted]);

  const toggleSpeaker = useCallback(() => {
    const newVal = !isSpeaker;
    setIsSpeaker(newVal);
    // Switch AI audio routing (earpiece ↔ speaker)
    if (audioPlayerRef.current) {
      audioPlayerRef.current.setSpeaker(newVal);
    }
  }, [isSpeaker]);

  return { state, error, startListening, takeOver, directTakeover, disconnect, isMuted, toggleMute, isSpeaker, toggleSpeaker };
}
