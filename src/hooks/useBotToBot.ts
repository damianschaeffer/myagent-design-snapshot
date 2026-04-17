/**
 * useBotToBot — Production hook for bot-to-bot voice testing
 *
 * Opens two Gemini Live WebSocket sessions (Agent + Caller), bridges audio
 * between them, records the mixed audio, streams transcripts to DB in
 * real-time, and triggers grading on completion.
 *
 * Architecture:
 *   Browser Tab
 *   ├── Gemini Live WS #1 (Agent) — uses template system prompt + voice
 *   ├── Gemini Live WS #2 (Caller) — uses scenario persona prompt + different voice
 *   ├── Audio Bridge — Agent output → Caller input, Caller output → Agent input
 *   ├── MediaRecorder — mixes both streams, records WebM/Opus
 *   ├── Transcript Logger — writes to test_call_transcripts in real-time
 *   └── Grading — calls naturalness judge after call ends
 */
import { useState, useRef, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { GoogleGenAI, Modality, Type } from '@google/genai';
import { AudioStreamer } from '@/lib/AudioStreamer';

// ─── Types ──────────────────────────────────────────────────────────────────

export type BotToBotPhase =
  | 'idle'
  | 'preparing'
  | 'connecting'
  | 'running'
  | 'grading'
  | 'complete'
  | 'error';

export interface BotToBotState {
  phase: BotToBotPhase;
  testRunId: string | null;
  agentConnected: boolean;
  callerConnected: boolean;
  audioChunksBridged: number;
  durationSeconds: number;
  agentTranscript: string;
  callerTranscript: string;
  error: string | null;
}

export interface BotToBotCallbacks {
  onTranscriptTurn?: (speaker: 'agent' | 'caller', text: string) => void;
  onPhaseChange?: (phase: BotToBotPhase) => void;
  onFieldCaptured?: (key: string, value: string) => void;
  onPushInsight?: (type: string, title: string, content: any, priority?: string) => void;
}

interface TemplateData {
  id: string;
  name: string;
  slug: string;
  version: number;
  system_prompt: string;
  pacing: any;
  tone_cues: any;
  fields: Array<{
    field_key: string;
    field_label: string;
    is_required: boolean;
    question_prompt: string | null;
  }>;
}

interface ScenarioData {
  id: string;
  name: string;
  persona_prompt: string;
  test_caller_config: any;
  expected_fields: string[] | null;
}

// ─── Audio helpers ──────────────────────────────────────────────────────────

// ─── Anti-aliasing FIR filter for 24kHz → 16kHz downsampling ─────────────
// Without this filter, frequencies above 8kHz (Nyquist for 16kHz) fold back
// as aliasing noise, making speech "barely intelligible" in the bridge.

/** Compute Hamming-windowed sinc low-pass FIR filter coefficients */
function computeAAFilter(numTaps: number, cutoffHz: number, sampleRateHz: number): Float64Array {
  const coeffs = new Float64Array(numTaps);
  const M = (numTaps - 1) / 2;
  const fc = cutoffHz / sampleRateHz;
  let sum = 0;
  for (let n = 0; n < numTaps; n++) {
    const k = n - M;
    const sinc = Math.abs(k) < 1e-10
      ? 2 * fc
      : Math.sin(2 * Math.PI * fc * k) / (Math.PI * k);
    const hamming = 0.54 - 0.46 * Math.cos(2 * Math.PI * n / (numTaps - 1));
    coeffs[n] = sinc * hamming;
    sum += coeffs[n];
  }
  // Normalize for unity DC gain
  for (let n = 0; n < numTaps; n++) coeffs[n] /= sum;
  return coeffs;
}

// 21-tap FIR low-pass at 7500Hz (just under 8kHz Nyquist) for 24kHz input
const AA_FILTER = computeAAFilter(21, 7500, 24000);
const AA_HALF = Math.floor(AA_FILTER.length / 2);

/** Anti-aliased downsample from 24kHz to 16kHz PCM16 */
function downsample24to16(pcm16Bytes: Uint8Array): Uint8Array {
  const inputSamples = pcm16Bytes.length / 2;
  const outputSamples = Math.floor(inputSamples * 2 / 3);
  const input = new Int16Array(pcm16Bytes.buffer, pcm16Bytes.byteOffset, inputSamples);
  const output = new Int16Array(outputSamples);
  for (let i = 0; i < outputSamples; i++) {
    const srcIdx = Math.round(i * 1.5);
    let sum = 0;
    for (let t = -AA_HALF; t <= AA_HALF; t++) {
      const idx = srcIdx + t;
      if (idx >= 0 && idx < inputSamples) {
        sum += input[idx] * AA_FILTER[t + AA_HALF];
      }
    }
    output[i] = Math.max(-32768, Math.min(32767, Math.round(sum)));
  }
  return new Uint8Array(output.buffer);
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToUint8(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/** Generate a silence buffer (16kHz PCM16 mono) */
function generateSilence(durationMs: number): string {
  const samples = Math.floor(16000 * durationMs / 1000);
  const buffer = new Int16Array(samples);
  return uint8ToBase64(new Uint8Array(buffer.buffer));
}

// ─── Constants ──────────────────────────────────────────────────────────────

const GEMINI_MODEL = 'gemini-3.1-flash-live-preview';
const AGENT_VOICE = 'Puck';
const CALLER_VOICE = 'Kore';
const SILENCE_AFTER_TURN_MS = 1200;  // Longer silence tail to reliably trigger VAD end-of-speech
const PAUSE_BEFORE_SEND_MS = 300;    // Longer pause so receiver's VAD fully resets before new audio
const CHUNK_DRIP_INTERVAL_MS = 40;   // Slightly slower drip — closer to real-time mic cadence
const MAX_CALL_DURATION_S = 180;     // Safety cutoff at 3 minutes

// ─── Hook ───────────────────────────────────────────────────────────────────

export function useBotToBot(callbacks?: BotToBotCallbacks) {
  const [state, setState] = useState<BotToBotState>({
    phase: 'idle',
    testRunId: null,
    agentConnected: false,
    callerConnected: false,
    audioChunksBridged: 0,
    durationSeconds: 0,
    agentTranscript: '',
    callerTranscript: '',
    error: null,
  });

  // Refs for mutable state that callbacks need
  const agentSessionRef = useRef<any>(null);
  const callerSessionRef = useRef<any>(null);
  const agentSetupRef = useRef(false);
  const callerSetupRef = useRef(false);
  const chunkCountRef = useRef(0);
  const callStartRef = useRef(0);
  const durationIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const safetyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const testRunIdRef = useRef<string | null>(null);
  const transcriptBufferRef = useRef<Array<{ speaker: string; text: string; timestamp_ms: number }>>([]);
  const flushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const agentTurnTextRef = useRef('');
  const callerTurnTextRef = useRef('');
  const callbacksRef = useRef(callbacks);
  callbacksRef.current = callbacks;

  // ─── Turn-taking gate: buffer audio during a turn, send on turnComplete ──
  // This prevents the listener from hearing partial speech and interrupting.
  const agentAudioBufferRef = useRef<string[]>([]);   // base64 chunks from agent, sent to caller on turnComplete
  const callerAudioBufferRef = useRef<string[]>([]);   // base64 chunks from caller, sent to agent on turnComplete
  const agentSpeakingRef = useRef(false);
  const callerSpeakingRef = useRef(false);

  // Audio recording + playback refs
  const audioContextRef = useRef<AudioContext | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const agentStreamerRef = useRef<AudioStreamer | null>(null);
  const callerStreamerRef = useRef<AudioStreamer | null>(null);

  const updateState = useCallback((partial: Partial<BotToBotState>) => {
    setState(prev => ({ ...prev, ...partial }));
  }, []);

  /** Drip-feed audio chunks to a session at paced intervals, then send silence tail */
  const dripAudioToSession = useCallback((
    session: any,
    chunks: string[],
    onComplete?: () => void
  ) => {
    if (!session || chunks.length === 0) {
      onComplete?.();
      return;
    }

    let idx = 0;
    const interval = setInterval(() => {
      if (idx < chunks.length) {
        session.sendRealtimeInput({
          audio: { data: chunks[idx], mimeType: 'audio/pcm;rate=16000' },
        });
        idx++;
      } else {
        clearInterval(interval);
        // Send silence tail after all audio is delivered
        const silence = generateSilence(SILENCE_AFTER_TURN_MS);
        session.sendRealtimeInput({
          audio: { data: silence, mimeType: 'audio/pcm;rate=16000' },
        });
        onComplete?.();
      }
    }, CHUNK_DRIP_INTERVAL_MS);
  }, []);

  // ─── Transcript buffering (batch inserts every 2s) ──────────────────────

  const flushTranscripts = useCallback(async () => {
    const buffer = transcriptBufferRef.current;
    if (buffer.length === 0 || !testRunIdRef.current) return;
    transcriptBufferRef.current = [];

    const entries = buffer.map(t => ({
      test_run_id: testRunIdRef.current!,
      speaker: t.speaker,
      text: t.text,
      timestamp_ms: t.timestamp_ms,
    }));

    await supabase.from('test_call_transcripts').insert(entries);
  }, []);

  const queueTranscript = useCallback((speaker: 'agent' | 'caller', text: string) => {
    const timestamp_ms = Date.now() - callStartRef.current;
    transcriptBufferRef.current.push({ speaker, text, timestamp_ms });

    // Schedule flush
    if (flushTimerRef.current) clearTimeout(flushTimerRef.current);
    flushTimerRef.current = setTimeout(flushTranscripts, 2000);
  }, [flushTranscripts]);

  // ─── Audio recording setup ──────────────────────────────────────────────

  const setupRecording = useCallback(() => {
    try {
      // Reuse the AudioContext created early in the click handler (avoids autoplay block)
      const ctx = audioContextRef.current || new AudioContext({ sampleRate: 24000 });
      audioContextRef.current = ctx;

      // Silent oscillator keeps AudioContext alive between turns
      const osc = ctx.createOscillator();
      const silentGain = ctx.createGain();
      silentGain.gain.value = 0;
      osc.connect(silentGain);
      silentGain.connect(ctx.destination);
      osc.start();

      // AudioStreamers provide buffered playback with prebuffering + scheduling
      // (replaces raw source.start() which caused clicks at chunk boundaries)
      const agentStreamer = new AudioStreamer(ctx);
      const callerStreamer = new AudioStreamer(ctx);
      agentStreamerRef.current = agentStreamer;
      callerStreamerRef.current = callerStreamer;

      // Recording: MediaStreamDestination captures mixed audio from both streamers
      const dest = ctx.createMediaStreamDestination();
      agentStreamer.gainNode.connect(dest);
      callerStreamer.gainNode.connect(dest);

      const recorder = new MediaRecorder(dest.stream, {
        mimeType: 'audio/webm;codecs=opus',
      });
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) recordedChunksRef.current.push(e.data);
      };
      recorder.start(1000);
      recorderRef.current = recorder;

      return true;
    } catch (e) {
      console.error('[BotToBot] Recording setup failed:', e);
      return false;
    }
  }, []);

  /** Feed PCM16 24kHz audio into an AudioStreamer for buffered playback + recording */
  const feedAudioToStreamer = useCallback((streamer: AudioStreamer | null, pcm24kBase64: string) => {
    if (!streamer) return;
    try {
      const raw = base64ToUint8(pcm24kBase64);
      streamer.addPCM16(raw);
    } catch {
      // Ignore audio playback errors
    }
  }, []);

  // ─── Grading ────────────────────────────────────────────────────────────

  const gradeCall = useCallback(async (
    testRunId: string,
    templateData: TemplateData,
    transcript: Array<{ speaker: string; text: string; timestamp_ms: number }>,
    durationSeconds: number,
  ) => {
    updateState({ phase: 'grading' });
    callbacksRef.current?.onPhaseChange?.('grading');

    // Update status
    await supabase.from('call_test_runs')
      .update({ status: 'grading' })
      .eq('id', testRunId);

    // Calculate field completion
    const { data: transcriptRows } = await supabase
      .from('test_call_transcripts')
      .select('speaker, text, timestamp_ms')
      .eq('test_run_id', testRunId)
      .order('timestamp_ms', { ascending: true });

    const fullTranscript = (transcriptRows || transcript).map(t => ({
      role: t.speaker,
      text: t.text,
    }));

    const fieldsTotal = templateData.fields?.length || 0;

    // Call naturalness judge via edge function
    let naturalness_score = null;
    let naturalness_feedback = null;
    let conversion_score = null;

    try {
      const judgePrompt = `You are grading a voice call between an AI receptionist and a test caller.
Rate the AGENT's performance on these dimensions (0-10 each):
- flow: How natural and smooth was the conversation?
- warmth: Did the agent sound friendly and professional?
- adaptability: Did the agent handle the caller's responses well?
- conversion_score: How effectively did the agent capture information and move toward scheduling? (0.0-1.0)

Template: ${templateData.name}
System Prompt: ${templateData.system_prompt.substring(0, 500)}
Duration: ${durationSeconds}s

Transcript:
${fullTranscript.map(t => `[${t.role}]: ${t.text}`).join('\n')}

Respond in JSON: {"flow": N, "warmth": N, "adaptability": N, "conversion_score": N, "summary": "..."}`;

      const { data: judgeData } = await supabase.functions.invoke('text-call-simulator', {
        body: {
          _grade_only: true,
          transcript: fullTranscript,
          template_name: templateData.name,
          system_prompt: templateData.system_prompt,
          duration_seconds: durationSeconds,
        },
      });

      if (judgeData?.naturalness_score != null) {
        naturalness_score = judgeData.naturalness_score;
        naturalness_feedback = judgeData.naturalness_feedback;
        conversion_score = judgeData.conversion_score;
      }
    } catch (e) {
      console.error('[BotToBot] Grading failed:', e);
    }

    // Composite score (simplified — match voice-test-harness pattern)
    const completionScore = fieldsTotal > 0 ? 40 : 40; // No field extraction in voice test yet
    const efficiencyScore = Math.max(0, 30 - (durationSeconds > 120 ? 10 : 0));
    const natScore = naturalness_score != null ? naturalness_score * 3 : 15;
    const qualityScore = Math.round((completionScore + efficiencyScore + natScore) * 10) / 10;

    // Update test run with final scores
    await supabase.from('call_test_runs')
      .update({
        status: 'complete',
        total_duration_seconds: durationSeconds,
        fields_captured: 0, // Voice test doesn't extract fields yet
        completion_rate: 0,
        naturalness_score,
        naturalness_feedback,
        conversion_score,
        quality_score: qualityScore,
        transcript: fullTranscript,
        diagnostics_summary: {
          audio_chunks_bridged: chunkCountRef.current,
          test_tier: 'voice_web',
        },
      })
      .eq('id', testRunId);

    updateState({ phase: 'complete' });
    callbacksRef.current?.onPhaseChange?.('complete');
  }, [updateState]);

  // ─── Upload recording ───────────────────────────────────────────────────

  const uploadRecording = useCallback(async (testRunId: string): Promise<string | null> => {
    if (recordedChunksRef.current.length === 0) return null;

    const blob = new Blob(recordedChunksRef.current, { type: 'audio/webm;codecs=opus' });
    const fileName = `voice-test/${testRunId}.webm`;

    const { error } = await supabase.storage
      .from('call-recordings')
      .upload(fileName, blob, { contentType: 'audio/webm' });

    if (error) {
      console.error('[BotToBot] Upload failed:', error);
      return null;
    }

    const { data: urlData } = supabase.storage
      .from('call-recordings')
      .getPublicUrl(fileName);

    return urlData?.publicUrl || null;
  }, []);

  // ─── Start call ─────────────────────────────────────────────────────────

  const startCall = useCallback(async (templateId: string, scenarioId: string) => {
    updateState({
      phase: 'preparing',
      testRunId: null,
      agentConnected: false,
      callerConnected: false,
      audioChunksBridged: 0,
      durationSeconds: 0,
      agentTranscript: '',
      callerTranscript: '',
      error: null,
    });
    callbacksRef.current?.onPhaseChange?.('preparing');
    chunkCountRef.current = 0;
    agentSetupRef.current = false;
    callerSetupRef.current = false;
    transcriptBufferRef.current = [];
    recordedChunksRef.current = [];
    agentTurnTextRef.current = '';
    callerTurnTextRef.current = '';
    agentAudioBufferRef.current = [];
    callerAudioBufferRef.current = [];
    agentSpeakingRef.current = false;
    callerSpeakingRef.current = false;
    callStartRef.current = Date.now(); // Set early so safety timeout math works

    // CRITICAL: Create AudioContext immediately in the click handler (before any async work)
    // Chrome's autoplay policy requires AudioContext to be created during a user gesture.
    // If we wait until after the async fetches, the gesture is "forgotten" and audio is blocked.
    const earlyCtx = new AudioContext({ sampleRate: 24000 });
    if (earlyCtx.state === 'suspended') {
      await earlyCtx.resume();
    }
    audioContextRef.current = earlyCtx;
    console.log('[BotToBot] 🔊 AudioContext created and resumed:', earlyCtx.state);

    try {
      // 1. Fetch template + scenario + API key + fields + cues in parallel
      const [templateRes, scenarioRes, keyRes, fieldsRes, cuesRes] = await Promise.all([
        supabase.from('call_templates').select('*').eq('id', templateId).single(),
        supabase.from('call_test_scenarios').select('*').eq('id', scenarioId).single(),
        supabase.functions.invoke('get-gemini-key'),
        (supabase as any).from('call_template_fields')
          .select('field_key, field_label, is_required, question_prompt, phase')
          .eq('template_id', templateId)
          .eq('is_during_call', true),
        (supabase as any).from('call_template_cues')
          .select('phase, cue_type, label, content, position')
          .eq('template_id', templateId)
          .eq('is_active', true)
          .order('position', { ascending: true }),
      ]);

      if (templateRes.error || !templateRes.data) throw new Error(`Template not found: ${templateRes.error?.message}`);
      if (scenarioRes.error || !scenarioRes.data) throw new Error(`Scenario not found: ${scenarioRes.error?.message}`);
      if (keyRes.error || !keyRes.data?.apiKey) throw new Error(`API key error: ${keyRes.error?.message}`);

      const template: TemplateData = {
        ...templateRes.data,
        fields: fieldsRes.data || [],
      };
      const cues = cuesRes?.data || [];
      const scenario: ScenarioData = scenarioRes.data;
      const apiKey = keyRes.data.apiKey;

      // 2a. Build the full system prompt (mirrors templateLoader.ts buildSystemPrompt)
      const agentName = template.name.replace(/ v\d+$/, ''); // "Demo Caller v1" → "Demo Caller"
      let fullPrompt = template.system_prompt.replace(/\[AGENT_NAME\]/g, agentName);

      // Tone phrases
      const tonePhrases: string[] = [];
      const warmth = template.tone_cues?.warmth as number;
      const humor = template.tone_cues?.humor as number;
      const formality = template.tone_cues?.formality as number;
      const pace = template.tone_cues?.pace as string;
      if (warmth !== undefined) {
        if (warmth >= 0.6) tonePhrases.push('Be very warm and friendly.');
        else if (warmth >= 0.3) tonePhrases.push('Be pleasant and approachable.');
        else tonePhrases.push('Be professional and businesslike.');
      }
      if (humor !== undefined) {
        if (humor >= 0.6) tonePhrases.push('Use humor freely when appropriate.');
        else if (humor >= 0.3) tonePhrases.push('Use light humor occasionally.');
      }
      if (formality !== undefined) {
        if (formality >= 0.6) tonePhrases.push('Maintain a formal, polished tone.');
        else if (formality <= 0.2) tonePhrases.push('Keep it casual and relaxed.');
      }
      if (pace === 'relaxed') tonePhrases.push('Take your time. Let the caller set the pace.');
      else if (pace === 'efficient') tonePhrases.push('Keep the conversation moving. Be concise.');
      if (tonePhrases.length > 0) fullPrompt += ' ' + tonePhrases.join(' ');

      // Global instructions from cues
      const globalCues = cues.filter((c: any) => c.phase === 'global');
      if (globalCues.length > 0) {
        fullPrompt += '\n\nINSTRUCTIONS:';
        for (const cue of globalCues) fullPrompt += `\n- ${cue.content}`;
      }

      // Call flow phases from cues
      const phases = ['discovery', 'value', 'close'];
      const phaseCues = cues.filter((c: any) => c.phase !== 'global');
      if (phaseCues.length > 0) {
        fullPrompt += '\n\nCALL FLOW:';
        for (const phase of phases) {
          const cuesForPhase = phaseCues.filter((c: any) => c.phase === phase);
          if (cuesForPhase.length === 0) continue;
          const phaseLabel = phase.charAt(0).toUpperCase() + phase.slice(1);
          fullPrompt += `\n${phaseLabel}:`;
          for (const cue of cuesForPhase) {
            const prefix = cue.cue_type === 'script' ? '[Say this]' :
                           cue.cue_type === 'reminder' ? '[Remember]' :
                           cue.cue_type === 'transition' ? '[Pivot to]' : '';
            fullPrompt += `\n- ${prefix ? prefix + ' ' : ''}${cue.content}`;
          }
        }
      }

      // Field capture instructions
      const fieldsList = template.fields.filter((f: any) => f.is_required);
      if (fieldsList.length > 0) {
        fullPrompt += '\n\nFIELDS TO CAPTURE (use update_context tool for each):';
        for (const f of fieldsList) {
          fullPrompt += `\n- ${f.field_key}: ${f.field_label}${f.question_prompt ? ' — ask: "' + f.question_prompt + '"' : ''}`;
        }
      }

      console.log('[BotToBot] Full agent prompt:', fullPrompt.substring(0, 500) + '...');

      // 2. Create test run record (non-blocking — don't let DB failures kill the call)
      const testRunId = crypto.randomUUID();
      testRunIdRef.current = testRunId;

      const { error: insertError } = await supabase.from('call_test_runs').insert({
        id: testRunId,
        template_id: template.id,
        scenario_id: scenario.id,
        test_caller_model: `gemini/${GEMINI_MODEL}`,
        test_tier: 'voice_web',
        fields_captured: 0,
        fields_total: template.fields.length,
        completion_rate: 0,
        experiment_id: crypto.randomUUID(),
        experiment_type: 'on_demand',
        template_snapshot: {
          id: template.id,
          name: template.name,
          slug: template.slug,
          version: template.version,
          system_prompt: template.system_prompt,
        },
        status: 'in_progress',
      });
      if (insertError) {
        console.warn('[BotToBot] Test run insert failed (will continue without tracking):', insertError.message);
        testRunIdRef.current = null; // Don't try to update a record that doesn't exist
      }

      updateState({ testRunId, phase: 'connecting' });
      callbacksRef.current?.onPhaseChange?.('connecting');

      // 3. Setup audio recording
      setupRecording();

      // 4. Open dual Gemini sessions
      const ai = new GoogleGenAI({ apiKey });

      // Build the agent voice name from template if configured
      const agentVoice = template.tone_cues?.voice || AGENT_VOICE;

      // Helper: when both sessions are ready, kick off the call
      const maybeStartConversation = () => {
        if (!agentSetupRef.current || !callerSetupRef.current) return;

        // Pre-warm audio streamers so first chunk doesn't stutter
        agentStreamerRef.current?.warmUp();
        callerStreamerRef.current?.warmUp();

        updateState({ phase: 'running' });
        callbacksRef.current?.onPhaseChange?.('running');

        // Update DB status
        supabase.from('call_test_runs')
          .update({ status: 'in_progress' })
          .eq('id', testRunId);

        // Start duration timer
        callStartRef.current = Date.now();
        durationIntervalRef.current = setInterval(() => {
          const dur = Math.floor((Date.now() - callStartRef.current) / 1000);
          updateState({ durationSeconds: dur });
        }, 1000);

        // Safety timeout
        safetyTimeoutRef.current = setTimeout(() => {
          console.log('[BotToBot] Safety timeout reached, stopping call');
          stopCall();
        }, MAX_CALL_DURATION_S * 1000);

        // Send greeting prompt to agent
        if (agentSessionRef.current) {
          agentSessionRef.current.sendClientContent({
            turns: [{
              role: 'user',
              parts: [{ text: 'A caller is on the line. Greet them warmly and ask how you can help.' }],
            }],
            turnComplete: true,
          });
        }
      };

      // --- Build agent tools from template fields ---
      const contextKeys = template.fields.map(f => f.field_key);
      const agentTools = contextKeys.length > 0 ? [{
        functionDeclarations: [
          {
            name: 'update_context',
            description: 'MANDATORY: Call this function IMMEDIATELY when the caller provides ANY information — name, phone, email, business name, service needs, etc. The test observer displays these values in real-time.',
            parameters: {
              type: Type.OBJECT,
              properties: {
                key: {
                  type: Type.STRING,
                  enum: contextKeys,
                  description: 'The field key to update',
                },
                value: {
                  type: Type.STRING,
                  description: 'The exact value the caller said',
                },
              },
              required: ['key', 'value'],
            },
          },
          {
            name: 'push_insight',
            description: 'Push visual content to the observer screen when you learn about the caller. Use for business insights, case studies, ROI calculations relevant to their industry.',
            parameters: {
              type: Type.OBJECT,
              properties: {
                insight_type: {
                  type: Type.STRING,
                  enum: ['business_insight', 'case_study', 'roi_calculator', 'media', 'document', 'pricing', 'calendar'],
                },
                title: { type: Type.STRING, description: 'Title for the insight card' },
                content: { type: Type.STRING, description: 'JSON string with type-specific content' },
                priority: { type: Type.STRING, enum: ['low', 'medium', 'high'] },
              },
              required: ['insight_type', 'title', 'content'],
            },
          },
        ],
      }] : undefined;

      // --- Agent Session ---
      const agentSession = await ai.live.connect({
        model: GEMINI_MODEL,
        config: {
          responseModalities: [Modality.AUDIO],
          outputAudioTranscription: {},
          inputAudioTranscription: {},
          realtimeInputConfig: {
            automaticActivityDetection: {
              silenceDurationMs: 800,
              endOfSpeechSensitivity: 'END_SENSITIVITY_HIGH' as any,
            },
          },
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: agentVoice },
            },
          },
          systemInstruction: {
            parts: [{ text: fullPrompt }],
          },
          tools: agentTools,
        },
        callbacks: {
          onopen: () => updateState({ agentConnected: true }),
          onmessage: (msg: any) => {
            if (msg.setupComplete) {
              agentSetupRef.current = true;
              maybeStartConversation();
              return;
            }

            // Buffer agent audio — will be sent to caller on turnComplete
            if (msg.serverContent?.modelTurn?.parts) {
              for (const part of msg.serverContent.modelTurn.parts) {
                if (part.inlineData?.data) {
                  agentSpeakingRef.current = true;

                  // Feed to recorder/speaker for real-time playback (observer hears live)
                  feedAudioToStreamer(agentStreamerRef.current, part.inlineData.data);

                  // Buffer the downsampled audio — DON'T send to caller yet
                  if (callerSetupRef.current && callerSessionRef.current) {
                    try {
                      const raw24k = base64ToUint8(part.inlineData.data);
                      const downsampled16k = downsample24to16(raw24k);
                      const b64 = uint8ToBase64(downsampled16k);
                      agentAudioBufferRef.current.push(b64);
                      chunkCountRef.current++;
                      updateState({ audioChunksBridged: chunkCountRef.current });
                    } catch { /* ignore bridge errors */ }
                  }
                }
              }
            }

            // ─── Agent tool calls (update_context, push_insight) ───
            let toolCalls: any[] = [];
            if (msg.toolCall?.functionCalls) {
              toolCalls = msg.toolCall.functionCalls;
            }
            if (msg.serverContent?.modelTurn?.parts) {
              for (const part of msg.serverContent.modelTurn.parts) {
                if (part.functionCall) {
                  toolCalls.push({
                    id: part.functionCall.id || crypto.randomUUID(),
                    name: part.functionCall.name,
                    args: part.functionCall.args,
                  });
                }
              }
            }
            for (const fc of toolCalls) {
              console.log('[BotToBot] 🔧 Agent tool call:', fc.name, fc.args);
              if (fc.name === 'update_context') {
                const { key, value } = fc.args || {};
                if (key && value) {
                  callbacksRef.current?.onFieldCaptured?.(key, value);
                  // Send tool response so agent can continue
                  agentSessionRef.current?.sendToolResponse({
                    functionResponses: [{
                      id: fc.id,
                      name: fc.name,
                      response: { result: 'success', message: `Updated ${key} to "${value}"` },
                    }],
                  });
                }
              } else if (fc.name === 'push_insight') {
                const { insight_type, title, content, priority } = fc.args || {};
                if (insight_type && title && content) {
                  let parsedContent = content;
                  try { parsedContent = JSON.parse(content); } catch { /* use raw */ }
                  callbacksRef.current?.onPushInsight?.(insight_type, title, parsedContent, priority || 'medium');
                  agentSessionRef.current?.sendToolResponse({
                    functionResponses: [{
                      id: fc.id,
                      name: fc.name,
                      response: { result: 'success', message: 'Insight displayed' },
                    }],
                  });
                }
              }
            }

            // Agent output transcription
            if (msg.serverContent?.outputTranscription?.text) {
              const text = msg.serverContent.outputTranscription.text;
              agentTurnTextRef.current += text;
              updateState({ agentTranscript: agentTurnTextRef.current });
              callbacksRef.current?.onTranscriptTurn?.('agent', text);
            }

            // Turn complete — flush buffered audio to caller as a burst
            if (msg.serverContent?.turnComplete) {
              agentSpeakingRef.current = false;

              if (agentTurnTextRef.current.trim()) {
                queueTranscript('agent', agentTurnTextRef.current.trim());
              }
              agentTurnTextRef.current = '';

              // Drip the complete turn's audio to caller at paced intervals
              if (callerSetupRef.current && callerSessionRef.current) {
                const buffered = agentAudioBufferRef.current;
                agentAudioBufferRef.current = [];
                const agentText = agentTurnTextRef.current.trim() || '[agent spoke]';

                console.log(`[BotToBot] 📤 Sending ${buffered.length} agent audio chunks to caller`);

                // Brief pause so caller's VAD resets, then drip the utterance
                setTimeout(() => {
                  if (!callerSessionRef.current) return;
                  dripAudioToSession(callerSessionRef.current, buffered, () => {
                    // After all audio is delivered + silence tail, send text context
                    // This ensures the caller knows the agent spoke and should respond
                    if (callerSessionRef.current) {
                      console.log('[BotToBot] 📝 Sending text context to caller after agent turn');
                      callerSessionRef.current.sendClientContent({
                        turns: [{
                          role: 'user',
                          parts: [{ text: agentText }],
                        }],
                        turnComplete: true,
                      });
                    }
                  });
                }, PAUSE_BEFORE_SEND_MS);
              }
            }
          },
          onclose: (event: any) => {
            updateState({ agentConnected: false });
          },
        },
      });
      agentSessionRef.current = agentSession;

      // --- Caller Session ---
      const callerSession = await ai.live.connect({
        model: GEMINI_MODEL,
        config: {
          responseModalities: [Modality.AUDIO],
          outputAudioTranscription: {},
          inputAudioTranscription: {},
          realtimeInputConfig: {
            automaticActivityDetection: {
              silenceDurationMs: 800,
              endOfSpeechSensitivity: 'END_SENSITIVITY_HIGH' as any,
            },
          },
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: CALLER_VOICE },
            },
          },
          systemInstruction: {
            parts: [{ text: scenario.persona_prompt }],
          },
        },
        callbacks: {
          onopen: () => updateState({ callerConnected: true }),
          onmessage: (msg: any) => {
            if (msg.setupComplete) {
              callerSetupRef.current = true;
              maybeStartConversation();
              return;
            }

            // Buffer caller audio — will be sent to agent on turnComplete
            if (msg.serverContent?.modelTurn?.parts) {
              for (const part of msg.serverContent.modelTurn.parts) {
                if (part.inlineData?.data) {
                  callerSpeakingRef.current = true;

                  // Feed to recorder/speaker for real-time playback (observer hears live)
                  feedAudioToStreamer(callerStreamerRef.current, part.inlineData.data);

                  // Buffer the downsampled audio — DON'T send to agent yet
                  if (agentSetupRef.current && agentSessionRef.current) {
                    try {
                      const raw24k = base64ToUint8(part.inlineData.data);
                      const downsampled16k = downsample24to16(raw24k);
                      const b64 = uint8ToBase64(downsampled16k);
                      callerAudioBufferRef.current.push(b64);
                      chunkCountRef.current++;
                      updateState({ audioChunksBridged: chunkCountRef.current });
                    } catch { /* ignore bridge errors */ }
                  }
                }
              }
            }

            // Caller output transcription
            if (msg.serverContent?.outputTranscription?.text) {
              const text = msg.serverContent.outputTranscription.text;
              callerTurnTextRef.current += text;
              updateState({ callerTranscript: callerTurnTextRef.current });
              callbacksRef.current?.onTranscriptTurn?.('caller', text);
            }

            // Turn complete — flush buffered audio to agent as a burst
            if (msg.serverContent?.turnComplete) {
              callerSpeakingRef.current = false;

              if (callerTurnTextRef.current.trim()) {
                queueTranscript('caller', callerTurnTextRef.current.trim());
              }
              callerTurnTextRef.current = '';

              // Drip the complete turn's audio to agent at paced intervals
              if (agentSetupRef.current && agentSessionRef.current) {
                const buffered = callerAudioBufferRef.current;
                callerAudioBufferRef.current = [];
                const callerText = callerTurnTextRef.current.trim() || '[caller spoke]';

                console.log(`[BotToBot] 📤 Sending ${buffered.length} caller audio chunks to agent`);

                // Brief pause so agent's VAD resets, then drip the utterance
                setTimeout(() => {
                  if (!agentSessionRef.current) return;
                  dripAudioToSession(agentSessionRef.current, buffered, () => {
                    // After all audio is delivered + silence tail, send text context
                    // This ensures the agent knows the caller spoke and should respond
                    if (agentSessionRef.current) {
                      console.log('[BotToBot] 📝 Sending text context to agent after caller turn');
                      agentSessionRef.current.sendClientContent({
                        turns: [{
                          role: 'user',
                          parts: [{ text: callerText }],
                        }],
                        turnComplete: true,
                      });
                    }
                  });
                }, PAUSE_BEFORE_SEND_MS);
              }
            }
          },
          onclose: (event: any) => {
            updateState({ callerConnected: false });
          },
        },
      });
      callerSessionRef.current = callerSession;

    } catch (e: any) {
      console.error('[BotToBot] Fatal error:', e);
      updateState({ phase: 'error', error: e.message });
      callbacksRef.current?.onPhaseChange?.('error');

      // Mark test run as failed if it was created
      if (testRunIdRef.current) {
        await supabase.from('call_test_runs')
          .update({ status: 'failed' })
          .eq('id', testRunIdRef.current);
      }
    }
  }, [updateState, setupRecording, feedAudioToStreamer, queueTranscript]);

  // ─── Stop call ──────────────────────────────────────────────────────────

  const stopCall = useCallback(async () => {
    // Clear timers
    if (durationIntervalRef.current) clearInterval(durationIntervalRef.current);
    if (safetyTimeoutRef.current) clearTimeout(safetyTimeoutRef.current);
    if (flushTimerRef.current) clearTimeout(flushTimerRef.current);

    // Flush remaining transcripts
    await flushTranscripts();

    // Stop recorder
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }

    // Close sessions
    try { agentSessionRef.current?.close(); } catch { /* ignore */ }
    try { callerSessionRef.current?.close(); } catch { /* ignore */ }
    agentSessionRef.current = null;
    callerSessionRef.current = null;
    agentSetupRef.current = false;
    callerSetupRef.current = false;

    // Stop audio streamers and close context
    try { agentStreamerRef.current?.stop(); } catch { /* ignore */ }
    try { callerStreamerRef.current?.stop(); } catch { /* ignore */ }
    agentStreamerRef.current = null;
    callerStreamerRef.current = null;
    try { audioContextRef.current?.close(); } catch { /* ignore */ }
    audioContextRef.current = null;

    const testRunId = testRunIdRef.current;
    const durationSeconds = Math.floor((Date.now() - callStartRef.current) / 1000);

    if (!testRunId) {
      updateState({ phase: 'idle' });
      return;
    }

    // Upload recording
    const recordingUrl = await uploadRecording(testRunId);

    // Store recording URL if we have one
    if (recordingUrl) {
      // Create a minimal calls record to link the recording
      const callId = crypto.randomUUID();
      await supabase.from('calls').insert({
        id: callId,
        recording_url: recordingUrl,
        recording_duration_seconds: durationSeconds,
        status: 'completed',
        direction: 'internal',
      });
      await supabase.from('call_test_runs')
        .update({ call_id: callId })
        .eq('id', testRunId);
    }

    // Fetch template for grading
    const { data: testRun } = await supabase
      .from('call_test_runs')
      .select('template_id, template_snapshot')
      .eq('id', testRunId)
      .single();

    if (testRun) {
      const { data: fields } = await (supabase as any)
        .from('call_template_fields')
        .select('field_key, field_label, is_required, question_prompt')
        .eq('template_id', testRun.template_id)
        .eq('is_during_call', true);

      const templateData: TemplateData = {
        ...(testRun.template_snapshot as any),
        fields: fields || [],
      };

      await gradeCall(testRunId, templateData, transcriptBufferRef.current, durationSeconds);
    } else {
      updateState({ phase: 'complete' });
    }
  }, [updateState, flushTranscripts, uploadRecording, gradeCall]);

  return {
    state,
    startCall,
    stopCall,
  };
}
