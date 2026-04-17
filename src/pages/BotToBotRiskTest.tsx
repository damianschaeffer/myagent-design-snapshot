/**
 * BotToBotRiskTest — Minimal risk test for dual Gemini Live WebSocket sessions
 *
 * Tests whether two concurrent Gemini Live sessions can run in the same browser tab
 * with the same API key, and whether audio can be bridged between them.
 *
 * Route: /admin/bot-to-bot-test
 */
import { useState, useRef, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { GoogleGenAI, Modality } from '@google/genai';

interface LogEntry {
  time: string;
  source: 'system' | 'agent' | 'caller';
  message: string;
}

type TestPhase = 'idle' | 'fetching_key' | 'connecting' | 'running' | 'done' | 'error';

// Simple 24kHz → 16kHz downsampler (drop every 3rd sample)
function downsample24to16(pcm16Bytes: Uint8Array): Uint8Array {
  const inputSamples = pcm16Bytes.length / 2;
  const outputSamples = Math.floor(inputSamples * 2 / 3);
  const input = new Int16Array(pcm16Bytes.buffer, pcm16Bytes.byteOffset, inputSamples);
  const output = new Int16Array(outputSamples);

  for (let i = 0; i < outputSamples; i++) {
    // Linear interpolation: map output index to input position
    const srcPos = i * 1.5;
    const srcIdx = Math.floor(srcPos);
    const frac = srcPos - srcIdx;
    if (srcIdx + 1 < inputSamples) {
      output[i] = Math.round(input[srcIdx] * (1 - frac) + input[srcIdx + 1] * frac);
    } else {
      output[i] = input[srcIdx];
    }
  }

  return new Uint8Array(output.buffer);
}

// Convert Uint8Array to base64
function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

// Convert base64 to Uint8Array
function base64ToUint8(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

// Generate a silence buffer (16kHz PCM16 mono, ~1 second)
function generateSilence(durationMs: number): string {
  const samples = Math.floor(16000 * durationMs / 1000);
  const buffer = new Int16Array(samples); // zeros = silence
  return uint8ToBase64(new Uint8Array(buffer.buffer));
}

export default function BotToBotRiskTest() {
  const [phase, setPhase] = useState<TestPhase>('idle');
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [agentConnected, setAgentConnected] = useState(false);
  const [callerConnected, setCallerConnected] = useState(false);
  const [agentSetupDone, setAgentSetupDone] = useState(false);
  const [callerSetupDone, setCallerSetupDone] = useState(false);
  const [audioChunksBridged, setAudioChunksBridged] = useState(0);
  const [agentTranscript, setAgentTranscript] = useState('');
  const [callerTranscript, setCallerTranscript] = useState('');
  const [callDuration, setCallDuration] = useState(0);

  const agentSessionRef = useRef<any>(null);
  const callerSessionRef = useRef<any>(null);
  const agentSetupRef = useRef(false);
  const callerSetupRef = useRef(false);
  const chunkCountRef = useRef(0);
  const callStartRef = useRef<number>(0);
  const durationIntervalRef = useRef<ReturnType<typeof setInterval>>(null);
  const logsEndRef = useRef<HTMLDivElement>(null);

  const addLog = useCallback((source: LogEntry['source'], message: string) => {
    const entry: LogEntry = {
      time: new Date().toISOString().split('T')[1].split('.')[0],
      source,
      message,
    };
    setLogs(prev => [...prev, entry]);
    // Auto-scroll
    setTimeout(() => logsEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
  }, []);

  const startTest = useCallback(async () => {
    setPhase('fetching_key');
    setLogs([]);
    setAgentConnected(false);
    setCallerConnected(false);
    setAgentSetupDone(false);
    setCallerSetupDone(false);
    setAudioChunksBridged(0);
    setAgentTranscript('');
    setCallerTranscript('');
    setCallDuration(0);
    chunkCountRef.current = 0;
    agentSetupRef.current = false;
    callerSetupRef.current = false;

    // 1. Fetch API key
    addLog('system', 'Fetching Gemini API key...');
    try {
      const { data, error } = await supabase.functions.invoke('get-gemini-key');
      if (error || !data?.apiKey) {
        addLog('system', `❌ Failed to get API key: ${error?.message || 'No key returned'}`);
        setPhase('error');
        return;
      }
      addLog('system', '✅ Got API key');

      const apiKey = data.apiKey;
      const ai = new GoogleGenAI({ apiKey });

      setPhase('connecting');

      // 2. Open Agent session
      addLog('agent', 'Connecting Agent session...');
      const agentSession = await ai.live.connect({
        model: 'gemini-3.1-flash-live-preview',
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
              prebuiltVoiceConfig: { voiceName: 'Puck' },
            },
          },
          systemInstruction: {
            parts: [{
              text: `You are a friendly business receptionist named Sarah at "Acme Plumbing Co."
Your job is to answer the phone, greet the caller, and ask how you can help them today.
Ask about their plumbing issue, get their name, and schedule an appointment.
Keep your responses conversational and natural. Speak in short sentences.
When the caller says goodbye, say goodbye and end the conversation naturally.`
            }],
          },
        },
        callbacks: {
          onopen: () => {
            addLog('agent', '✅ WebSocket OPEN');
            setAgentConnected(true);
          },
          onmessage: (msg: any) => {
            // Setup complete
            if (msg.setupComplete) {
              addLog('agent', '✅ Setup complete — ready to receive audio');
              setAgentSetupDone(true);
              agentSetupRef.current = true;
              maybeStartCall();
              return;
            }

            // Audio output — bridge to caller input
            if (msg.serverContent?.modelTurn?.parts) {
              for (const part of msg.serverContent.modelTurn.parts) {
                if (part.inlineData?.data) {
                  // Agent produced audio → send to Caller as input
                  if (callerSetupRef.current && callerSessionRef.current) {
                    try {
                      const raw24k = base64ToUint8(part.inlineData.data);
                      const downsampled16k = downsample24to16(raw24k);
                      const b64 = uint8ToBase64(downsampled16k);
                      callerSessionRef.current.sendRealtimeInput({
                        audio: { data: b64, mimeType: 'audio/pcm;rate=16000' },
                      });
                      chunkCountRef.current++;
                      setAudioChunksBridged(chunkCountRef.current);
                    } catch (e: any) {
                      addLog('system', `⚠️ Bridge agent→caller error: ${e.message}`);
                    }
                  }
                }
              }
            }

            // Agent output transcription
            if (msg.serverContent?.outputTranscription?.text) {
              const text = msg.serverContent.outputTranscription.text;
              setAgentTranscript(prev => prev + text);
              addLog('agent', `🗣️ "${text}"`);
            }

            // Agent heard (input transcription = what Caller said, as heard by Agent)
            if (msg.serverContent?.inputTranscription?.text) {
              addLog('agent', `👂 Heard: "${msg.serverContent.inputTranscription.text}"`);
            }

            // Turn complete — send silence to Caller so VAD triggers end-of-speech
            if (msg.serverContent?.turnComplete) {
              addLog('agent', '↩️ Turn complete — sending silence to Caller for VAD');
              if (callerSetupRef.current && callerSessionRef.current) {
                const silence = generateSilence(1200);
                callerSessionRef.current.sendRealtimeInput({
                  audio: { data: silence, mimeType: 'audio/pcm;rate=16000' },
                });
              }
            }
          },
          onclose: (event: any) => {
            const code = event?.code ?? event;
            const reason = event?.reason ?? '';
            addLog('agent', `🔌 Closed (code=${code}, reason=${reason})`);
            setAgentConnected(false);
          },
        },
      });
      agentSessionRef.current = agentSession;

      // 3. Open Caller session
      addLog('caller', 'Connecting Caller session...');
      const callerSession = await ai.live.connect({
        model: 'gemini-3.1-flash-live-preview',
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
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
          systemInstruction: {
            parts: [{
              text: `You are Mike, a homeowner calling a plumbing company because your kitchen sink is leaking.
You're a friendly but slightly impatient guy. You want to schedule a repair visit.
Your name is Mike Johnson, you live at 123 Oak Street.
When asked, your phone number is 555-0142 and your email is mike@example.com.
Keep responses natural and conversational. Speak in short sentences.
After scheduling the appointment, thank them and say goodbye.`
            }],
          },
        },
        callbacks: {
          onopen: () => {
            addLog('caller', '✅ WebSocket OPEN');
            setCallerConnected(true);
          },
          onmessage: (msg: any) => {
            // Setup complete
            if (msg.setupComplete) {
              addLog('caller', '✅ Setup complete — ready to receive audio');
              setCallerSetupDone(true);
              callerSetupRef.current = true;
              maybeStartCall();
              return;
            }

            // Audio output — bridge to agent input
            if (msg.serverContent?.modelTurn?.parts) {
              for (const part of msg.serverContent.modelTurn.parts) {
                if (part.inlineData?.data) {
                  // Caller produced audio → send to Agent as input
                  if (agentSetupRef.current && agentSessionRef.current) {
                    try {
                      const raw24k = base64ToUint8(part.inlineData.data);
                      const downsampled16k = downsample24to16(raw24k);
                      const b64 = uint8ToBase64(downsampled16k);
                      agentSessionRef.current.sendRealtimeInput({
                        audio: { data: b64, mimeType: 'audio/pcm;rate=16000' },
                      });
                      chunkCountRef.current++;
                      setAudioChunksBridged(chunkCountRef.current);
                    } catch (e: any) {
                      addLog('system', `⚠️ Bridge caller→agent error: ${e.message}`);
                    }
                  }
                }
              }
            }

            // Caller output transcription
            if (msg.serverContent?.outputTranscription?.text) {
              const text = msg.serverContent.outputTranscription.text;
              setCallerTranscript(prev => prev + text);
              addLog('caller', `🗣️ "${text}"`);
            }

            // Caller heard (input transcription = what Agent said, as heard by Caller)
            if (msg.serverContent?.inputTranscription?.text) {
              addLog('caller', `👂 Heard: "${msg.serverContent.inputTranscription.text}"`);
            }

            // Turn complete — send silence to Agent so VAD triggers end-of-speech
            if (msg.serverContent?.turnComplete) {
              addLog('caller', '↩️ Turn complete — sending silence to Agent for VAD');
              if (agentSetupRef.current && agentSessionRef.current) {
                const silence = generateSilence(1200);
                agentSessionRef.current.sendRealtimeInput({
                  audio: { data: silence, mimeType: 'audio/pcm;rate=16000' },
                });
              }
            }
          },
          onclose: (event: any) => {
            const code = event?.code ?? event;
            const reason = event?.reason ?? '';
            addLog('caller', `🔌 Closed (code=${code}, reason=${reason})`);
            setCallerConnected(false);
          },
        },
      });
      callerSessionRef.current = callerSession;

    } catch (e: any) {
      addLog('system', `❌ Fatal error: ${e.message}`);
      setPhase('error');
    }
  }, [addLog]);

  // Called when both sessions have completed setup — kicks off the conversation
  const maybeStartCall = useCallback(() => {
    if (!agentSetupRef.current || !callerSetupRef.current) return;

    addLog('system', '🎉 BOTH SESSIONS CONNECTED — Risk test PASSED! Starting conversation...');
    setPhase('running');

    // Start duration timer
    callStartRef.current = Date.now();
    durationIntervalRef.current = setInterval(() => {
      setCallDuration(Math.floor((Date.now() - callStartRef.current) / 1000));
    }, 1000);

    // Kick off: tell the Agent to greet the caller
    if (agentSessionRef.current) {
      agentSessionRef.current.sendClientContent({
        turns: [{
          role: 'user',
          parts: [{ text: 'A caller is on the line. Greet them warmly and ask how you can help.' }],
        }],
        turnComplete: true,
      });
      addLog('system', '📞 Sent greeting prompt to Agent — call is live!');
    }
  }, [addLog]);

  const stopTest = useCallback(() => {
    if (durationIntervalRef.current) {
      clearInterval(durationIntervalRef.current);
    }

    try { agentSessionRef.current?.close(); } catch {}
    try { callerSessionRef.current?.close(); } catch {}

    agentSessionRef.current = null;
    callerSessionRef.current = null;
    agentSetupRef.current = false;
    callerSetupRef.current = false;

    setPhase('done');
    addLog('system', '🛑 Test stopped');
  }, [addLog]);

  const sourceColor = (s: LogEntry['source']) =>
    s === 'agent' ? 'text-blue-400' : s === 'caller' ? 'text-green-400' : 'text-gray-400';

  return (
    <div style={{ background: '#0a0a0f', minHeight: '100vh', color: '#e2e8f0', fontFamily: 'monospace', padding: '24px' }}>
      <h1 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '8px' }}>
        Bot-to-Bot Risk Test
      </h1>
      <p style={{ color: '#94a3b8', marginBottom: '24px', fontSize: '14px' }}>
        Tests whether two concurrent Gemini Live WebSocket sessions can coexist in one browser tab.
      </p>

      {/* Status indicators */}
      <div style={{ display: 'flex', gap: '24px', marginBottom: '24px', flexWrap: 'wrap' }}>
        <StatusCard label="Phase" value={phase} />
        <StatusCard label="Agent WS" value={agentConnected ? '🟢 Connected' : '⚪ Disconnected'} />
        <StatusCard label="Caller WS" value={callerConnected ? '🟢 Connected' : '⚪ Disconnected'} />
        <StatusCard label="Agent Setup" value={agentSetupDone ? '✅ Done' : '⏳ Waiting'} />
        <StatusCard label="Caller Setup" value={callerSetupDone ? '✅ Done' : '⏳ Waiting'} />
        <StatusCard label="Audio Bridged" value={`${audioChunksBridged} chunks`} />
        <StatusCard label="Duration" value={`${callDuration}s`} />
      </div>

      {/* Controls */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '24px' }}>
        <button
          onClick={startTest}
          disabled={phase === 'connecting' || phase === 'running' || phase === 'fetching_key'}
          style={{
            padding: '10px 24px',
            borderRadius: '8px',
            border: 'none',
            background: phase === 'connecting' || phase === 'running' ? '#334155' : '#2563eb',
            color: 'white',
            fontWeight: 600,
            cursor: phase === 'connecting' || phase === 'running' ? 'not-allowed' : 'pointer',
            fontSize: '14px',
          }}
        >
          {phase === 'idle' || phase === 'done' || phase === 'error' ? '▶ Start Risk Test' : 'Running...'}
        </button>
        {(phase === 'connecting' || phase === 'running') && (
          <button
            onClick={stopTest}
            style={{
              padding: '10px 24px',
              borderRadius: '8px',
              border: '1px solid #ef4444',
              background: 'transparent',
              color: '#ef4444',
              fontWeight: 600,
              cursor: 'pointer',
              fontSize: '14px',
            }}
          >
            ■ Stop
          </button>
        )}
      </div>

      {/* Two-column layout: transcripts + logs */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
        {/* Transcripts */}
        <div>
          <div style={{ marginBottom: '16px' }}>
            <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#60a5fa', marginBottom: '8px' }}>
              Agent (Sarah / Puck)
            </h3>
            <div style={{
              background: '#1e1e2e',
              borderRadius: '8px',
              padding: '12px',
              minHeight: '120px',
              maxHeight: '200px',
              overflow: 'auto',
              fontSize: '13px',
              lineHeight: 1.6,
              border: '1px solid #334155',
            }}>
              {agentTranscript || <span style={{ color: '#475569' }}>Waiting for agent to speak...</span>}
            </div>
          </div>

          <div>
            <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#4ade80', marginBottom: '8px' }}>
              Caller (Mike / Kore)
            </h3>
            <div style={{
              background: '#1e1e2e',
              borderRadius: '8px',
              padding: '12px',
              minHeight: '120px',
              maxHeight: '200px',
              overflow: 'auto',
              fontSize: '13px',
              lineHeight: 1.6,
              border: '1px solid #334155',
            }}>
              {callerTranscript || <span style={{ color: '#475569' }}>Waiting for caller to speak...</span>}
            </div>
          </div>
        </div>

        {/* Event log */}
        <div>
          <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#94a3b8', marginBottom: '8px' }}>
            Event Log
          </h3>
          <div style={{
            background: '#1e1e2e',
            borderRadius: '8px',
            padding: '12px',
            height: '380px',
            overflow: 'auto',
            fontSize: '12px',
            lineHeight: 1.8,
            border: '1px solid #334155',
          }}>
            {logs.map((log, i) => (
              <div key={i}>
                <span style={{ color: '#475569' }}>{log.time}</span>{' '}
                <span className={sourceColor(log.source)} style={{
                  color: log.source === 'agent' ? '#60a5fa' : log.source === 'caller' ? '#4ade80' : '#94a3b8',
                  fontWeight: 600,
                }}>
                  [{log.source}]
                </span>{' '}
                {log.message}
              </div>
            ))}
            <div ref={logsEndRef} />
          </div>
        </div>
      </div>

      {/* Risk assessment */}
      {phase === 'done' && (
        <div style={{
          marginTop: '24px',
          padding: '16px',
          borderRadius: '8px',
          background: audioChunksBridged > 10 ? '#052e16' : '#450a0a',
          border: `1px solid ${audioChunksBridged > 10 ? '#166534' : '#991b1b'}`,
        }}>
          <h3 style={{ fontWeight: 700, marginBottom: '8px' }}>
            {audioChunksBridged > 10 ? '✅ RISK TEST PASSED' : '❌ RISK TEST FAILED'}
          </h3>
          <p style={{ fontSize: '14px', color: '#d1d5db' }}>
            {audioChunksBridged > 10
              ? `Two concurrent Gemini Live sessions ran successfully. ${audioChunksBridged} audio chunks were bridged between them over ${callDuration}s. The bot-to-bot architecture is viable.`
              : `Only ${audioChunksBridged} audio chunks were bridged. This may indicate a problem with concurrent sessions. Check the event log for errors.`}
          </p>
        </div>
      )}
    </div>
  );
}

function StatusCard({ label, value }: { label: string; value: string }) {
  return (
    <div style={{
      background: '#1e1e2e',
      borderRadius: '8px',
      padding: '8px 16px',
      border: '1px solid #334155',
    }}>
      <div style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase' }}>{label}</div>
      <div style={{ fontSize: '14px', fontWeight: 600 }}>{value}</div>
    </div>
  );
}
