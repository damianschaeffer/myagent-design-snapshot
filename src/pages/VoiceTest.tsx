/**
 * VoiceTest - Minimal voice chat test page
 * Isolates voice connection from complex UI to debug iOS disconnects
 */
import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Mic, MicOff, Phone, PhoneOff, Loader2, Volume2, VolumeX } from 'lucide-react';
import { BUILD_VERSION, isIOSBrowser, forceHardRefresh } from '@/lib/pwa';
import { GoogleGenAI, Modality } from '@google/genai';
import { AudioStreamer } from '@/lib/AudioStreamer';

type ConnectionState = 'disconnected' | 'connecting' | 'connected' | 'error';

interface DiagnosticData {
  micPermission: 'unknown' | 'granted' | 'denied' | 'prompt';
  inputAudioContextState: string | null;
  outputAudioContextState: string | null;
  sessionReady: boolean;
  micChunksSent: number;
  micErrors: number;
  lastError: string | null;
  closeCode: number | null;
  closeReason: string | null;
  wasClean: boolean | null;
  connectedAt: Date | null;
  disconnectedAt: Date | null;
}

export default function VoiceTest() {
  const { agentId } = useParams();
  const [connectionState, setConnectionState] = useState<ConnectionState>('disconnected');
  const [geminiApiKey, setGeminiApiKey] = useState<string>('');
  const [diagnostics, setDiagnostics] = useState<DiagnosticData>({
    micPermission: 'unknown',
    inputAudioContextState: null,
    outputAudioContextState: null,
    sessionReady: false,
    micChunksSent: 0,
    micErrors: 0,
    lastError: null,
    closeCode: null,
    closeReason: null,
    wasClean: null,
    connectedAt: null,
    disconnectedAt: null,
  });

  // Refs for audio/session
  const sessionRef = useRef<any>(null);
  const sessionReadyRef = useRef<boolean>(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const audioStreamerRef = useRef<AudioStreamer | null>(null);
  const micChunksRef = useRef<number>(0);
  const micErrorsRef = useRef<number>(0);

  // Fetch agent
  const { data: agent, isLoading: agentLoading } = useQuery({
    queryKey: ['agent-voicetest', agentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('agents')
        .select('id, name, avatar_url, primary_color, system_prompt, voice_name')
        .eq('id', agentId)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!agentId,
  });

  // Fetch API key
  useEffect(() => {
    const fetchKey = async () => {
      try {
        const { data, error } = await supabase.functions.invoke('get-gemini-key');
        if (data?.apiKey) {
          setGeminiApiKey(data.apiKey);
        } else {
          console.error('[VoiceTest] No API key:', error);
        }
      } catch (err) {
        console.error('[VoiceTest] Failed to fetch API key:', err);
      }
    };
    fetchKey();
  }, []);

  // Set document title with build version
  useEffect(() => {
    document.title = `Voice Test | Build: ${BUILD_VERSION}`;
  }, []);

  // Check mic permission on mount
  useEffect(() => {
    navigator.permissions?.query({ name: 'microphone' as PermissionName }).then((result) => {
      setDiagnostics((d) => ({ ...d, micPermission: result.state as any }));
      result.onchange = () => {
        setDiagnostics((d) => ({ ...d, micPermission: result.state as any }));
      };
    }).catch(() => {
      // Permissions API not supported
    });
  }, []);

  const updateDiagnostic = useCallback((updates: Partial<DiagnosticData>) => {
    setDiagnostics((d) => ({ ...d, ...updates }));
  }, []);

  // Safari/iOS-safe base64 encoding
  const uint8ToBase64 = (bytes: Uint8Array): string => {
    const chunkSize = 0x2000;
    let binary = '';
    for (let i = 0; i < bytes.length; i += chunkSize) {
      const chunk = bytes.subarray(i, i + chunkSize);
      binary += String.fromCharCode(...Array.from(chunk));
    }
    return btoa(binary);
  };

  const base64ToArrayBuffer = (base64: string): ArrayBuffer => {
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes.buffer;
  };

  const connect = useCallback(async (textOnly: boolean = false) => {
    if (!agentId || !geminiApiKey || !agent) {
      toast.error('Missing configuration');
      return;
    }

    setConnectionState('connecting');
    micChunksRef.current = 0;
    micErrorsRef.current = 0;
    updateDiagnostic({
      micChunksSent: 0,
      micErrors: 0,
      lastError: null,
      closeCode: null,
      closeReason: null,
      wasClean: null,
      sessionReady: false,
      connectedAt: null,
      disconnectedAt: null,
    });

    try {
      // Request mic if not text-only
      if (!textOnly) {
        console.log('[VoiceTest] Requesting microphone...');
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;
        updateDiagnostic({ micPermission: 'granted' });
        console.log('[VoiceTest] Mic granted');

        // Input AudioContext at 16kHz
        audioContextRef.current = new AudioContext({ sampleRate: 16000 });
        updateDiagnostic({ inputAudioContextState: audioContextRef.current.state });
        if (audioContextRef.current.state === 'suspended') {
          await audioContextRef.current.resume();
          updateDiagnostic({ inputAudioContextState: audioContextRef.current.state });
        }

        // Output AudioContext at 24kHz
        outputAudioContextRef.current = new AudioContext({ sampleRate: 24000 });
        updateDiagnostic({ outputAudioContextState: outputAudioContextRef.current.state });
        if (outputAudioContextRef.current.state === 'suspended') {
          await outputAudioContextRef.current.resume();
          updateDiagnostic({ outputAudioContextState: outputAudioContextRef.current.state });
        }

        audioStreamerRef.current = new AudioStreamer(outputAudioContextRef.current);
        audioStreamerRef.current.gainNode.gain.value = 0.8;
      }

      // Create Gemini session
      console.log('[VoiceTest] Creating Gemini session...');
      const genAI = new GoogleGenAI({ apiKey: geminiApiKey });

      const session = await genAI.live.connect({
        model: 'gemini-2.0-flash-live-preview-04-09',
        config: {
          responseModalities: textOnly ? [Modality.TEXT] : [Modality.AUDIO],
          outputAudioTranscription: textOnly ? undefined : {},
          inputAudioTranscription: textOnly ? undefined : {},
          realtimeInputConfig: textOnly ? undefined : {
            automaticActivityDetection: {
              silenceDurationMs: 1000,
              endOfSpeechSensitivity: 'END_SENSITIVITY_LOW' as any,
            },
          },
          systemInstruction: {
            parts: [{ text: agent.system_prompt || 'You are a helpful assistant. Introduce yourself briefly.' }],
          },
          speechConfig: textOnly ? undefined : {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: agent.voice_name || 'Aoede',
              },
            },
          },
        },
        callbacks: {
          onopen: async () => {
            console.log('[VoiceTest] ✅ Session opened');
            sessionReadyRef.current = true;
            updateDiagnostic({ sessionReady: true, connectedAt: new Date() });
            setConnectionState('connected');
            toast.success(textOnly ? 'Connected (text mode)' : 'Connected with voice');

            // Resume audio streamer
            if (audioStreamerRef.current) {
              await audioStreamerRef.current.resume();
            }

            // Trigger greeting
            setTimeout(() => {
              if (sessionRef.current && sessionReadyRef.current) {
                try {
                  sessionRef.current.sendClientContent({
                    turns: [{ role: 'user', parts: [{ text: '[SYSTEM: User connected. Say hello briefly.]' }] }],
                    turnComplete: true,
                  });
                  console.log('[VoiceTest] Greeting sent');
                } catch (e) {
                  console.error('[VoiceTest] Greeting error:', e);
                }
              }
            }, 500);
          },
          onmessage: async (msg: any) => {
            // Handle audio
            const audioParts = msg.serverContent?.modelTurn?.parts?.filter((p: any) => p.inlineData?.data);
            if (audioParts?.length > 0 && audioStreamerRef.current) {
              try {
                for (const part of audioParts) {
                  const arrayBuffer = base64ToArrayBuffer(part.inlineData.data);
                  const uint8Array = new Uint8Array(arrayBuffer);
                  audioStreamerRef.current.addPCM16(uint8Array);
                }
              } catch (e) {
                console.error('[VoiceTest] Audio error:', e);
              }
            }

            // Handle transcription
            if (msg.serverContent?.outputTranscription?.text) {
              console.log('[VoiceTest] Agent:', msg.serverContent.outputTranscription.text);
            }
            if (msg.serverContent?.inputTranscription?.text) {
              console.log('[VoiceTest] User:', msg.serverContent.inputTranscription.text);
            }
          },
          onerror: (error: any) => {
            const msg = error?.message || String(error);
            console.error('[VoiceTest] ❌ Error:', msg);
            updateDiagnostic({ lastError: msg, sessionReady: false });
            setConnectionState('error');
            sessionRef.current = null;
            sessionReadyRef.current = false;
            toast.error(`Error: ${msg}`);
          },
          onclose: (event: any) => {
            const code = event?.code;
            const reason = event?.reason;
            const wasClean = event?.wasClean;
            console.log('[VoiceTest] ⚠️ Closed:', { code, reason, wasClean });
            updateDiagnostic({
              closeCode: code ?? null,
              closeReason: reason ?? null,
              wasClean: wasClean ?? null,
              sessionReady: false,
              disconnectedAt: new Date(),
            });
            setConnectionState('disconnected');
            sessionRef.current = null;
            sessionReadyRef.current = false;
            toast.error(`Disconnected: code=${code || 'unknown'}, reason=${reason || 'none'}`);
          },
        },
      });

      sessionRef.current = session;

      // Set up mic streaming if not text-only
      if (!textOnly && audioContextRef.current && mediaStreamRef.current) {
        const source = audioContextRef.current.createMediaStreamSource(mediaStreamRef.current);
        const processor = audioContextRef.current.createScriptProcessor(4096, 1, 1);
        processorRef.current = processor;

        processor.onaudioprocess = (e) => {
          if (!sessionRef.current || !sessionReadyRef.current) return;

          try {
            const inputData = e.inputBuffer.getChannelData(0);
            const int16Array = new Int16Array(inputData.length);
            for (let i = 0; i < inputData.length; i++) {
              const s = Math.max(-1, Math.min(1, inputData[i]));
              int16Array[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
            }

            const uint8Array = new Uint8Array(int16Array.buffer);
            const base64Audio = uint8ToBase64(uint8Array);

            sessionRef.current.sendRealtimeInput({
              audio: { data: base64Audio, mimeType: 'audio/pcm;rate=16000' },
            });

            micChunksRef.current++;
            if (micChunksRef.current % 50 === 0) {
              updateDiagnostic({ micChunksSent: micChunksRef.current });
            }
          } catch (err) {
            micErrorsRef.current++;
            updateDiagnostic({ micErrors: micErrorsRef.current, lastError: String(err) });
            console.error('[VoiceTest] Mic chunk error:', err);
          }
        };

        source.connect(processor);
        processor.connect(audioContextRef.current.destination);
        console.log('[VoiceTest] Mic streaming started');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('[VoiceTest] Connection failed:', msg);
      updateDiagnostic({ lastError: msg });
      setConnectionState('error');
      toast.error(`Connection failed: ${msg}`);
    }
  }, [agentId, geminiApiKey, agent, updateDiagnostic]);

  const disconnect = useCallback(() => {
    console.log('[VoiceTest] Disconnecting...');
    
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (audioStreamerRef.current) {
      audioStreamerRef.current.stop();
      audioStreamerRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    if (outputAudioContextRef.current) {
      outputAudioContextRef.current.close();
      outputAudioContextRef.current = null;
    }
    if (sessionRef.current) {
      sessionRef.current = null;
    }
    sessionReadyRef.current = false;

    updateDiagnostic({
      sessionReady: false,
      inputAudioContextState: null,
      outputAudioContextState: null,
      disconnectedAt: new Date(),
      micChunksSent: micChunksRef.current,
      micErrors: micErrorsRef.current,
    });
    setConnectionState('disconnected');
    toast.info('Disconnected');
  }, [updateDiagnostic]);

  const agentColor = agent?.primary_color || '#22c55e';

  if (agentLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground p-4">
      {/* Header with build version */}
      <div className="max-w-lg mx-auto">
        <div className="flex items-center justify-between mb-4 p-3 bg-muted rounded-lg border border-border">
          <div>
            <h1 className="text-lg font-bold">Voice Test</h1>
            <p className="text-xs text-muted-foreground">Build: {BUILD_VERSION}</p>
          </div>
          {isIOSBrowser() && (
            <Button variant="outline" size="sm" onClick={forceHardRefresh}>
              Force Refresh
            </Button>
          )}
        </div>

        {/* Agent info */}
        {agent && (
          <div className="flex items-center gap-3 mb-6 p-4 rounded-lg" style={{ backgroundColor: `${agentColor}20` }}>
            {agent.avatar_url ? (
              <img src={agent.avatar_url} alt={agent.name} className="w-12 h-12 rounded-full object-cover" />
            ) : (
              <div
                className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold"
                style={{ backgroundColor: agentColor }}
              >
                {agent.name[0]}
              </div>
            )}
            <div>
              <p className="font-semibold" style={{ color: agentColor }}>{agent.name}</p>
              <p className="text-xs text-muted-foreground">Agent ID: {agent.id?.slice(0, 8)}...</p>
            </div>
          </div>
        )}

        {/* Connection buttons */}
        <div className="flex gap-3 mb-6">
          {connectionState === 'disconnected' || connectionState === 'error' ? (
            <>
              <Button
                onClick={() => connect(false)}
                disabled={!geminiApiKey}
                className="flex-1 gap-2"
                style={{ backgroundColor: agentColor }}
              >
                <Mic className="w-4 h-4" />
                Connect (Voice)
              </Button>
              <Button
                onClick={() => connect(true)}
                disabled={!geminiApiKey}
                variant="outline"
                className="flex-1 gap-2"
              >
                <VolumeX className="w-4 h-4" />
                Connect (Text)
              </Button>
            </>
          ) : connectionState === 'connecting' ? (
            <Button disabled className="flex-1 gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              Connecting...
            </Button>
          ) : (
            <Button onClick={disconnect} variant="destructive" className="flex-1 gap-2">
              <PhoneOff className="w-4 h-4" />
              Disconnect
            </Button>
          )}
        </div>

        {/* Connection status */}
        <div className="mb-6 p-4 rounded-lg border border-border bg-card">
          <div className="flex items-center gap-2 mb-2">
            <div
              className={`w-3 h-3 rounded-full ${
                connectionState === 'connected' ? 'bg-green-500' :
                connectionState === 'connecting' ? 'bg-yellow-500 animate-pulse' :
                connectionState === 'error' ? 'bg-red-500' : 'bg-gray-500'
              }`}
            />
            <span className="font-medium capitalize">{connectionState}</span>
          </div>
          <p className="text-xs text-muted-foreground">
            {connectionState === 'connected' && diagnostics.connectedAt
              ? `Connected at ${diagnostics.connectedAt.toLocaleTimeString()}`
              : connectionState === 'disconnected' && diagnostics.disconnectedAt
                ? `Disconnected at ${diagnostics.disconnectedAt.toLocaleTimeString()}`
                : 'Not connected'}
          </p>
        </div>

        {/* Diagnostics panel */}
        <div className="p-4 rounded-lg border border-border bg-card">
          <h2 className="font-semibold mb-3">Diagnostics</h2>
          <div className="space-y-2 text-sm font-mono">
            <div className="flex justify-between">
              <span className="text-muted-foreground">iOS Browser:</span>
              <span>{isIOSBrowser() ? 'Yes' : 'No'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Mic Permission:</span>
              <span className={diagnostics.micPermission === 'granted' ? 'text-green-500' : diagnostics.micPermission === 'denied' ? 'text-red-500' : ''}>
                {diagnostics.micPermission}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Input AudioContext:</span>
              <span>{diagnostics.inputAudioContextState || 'N/A'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Output AudioContext:</span>
              <span>{diagnostics.outputAudioContextState || 'N/A'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Session Ready:</span>
              <span className={diagnostics.sessionReady ? 'text-green-500' : 'text-red-500'}>
                {diagnostics.sessionReady ? 'Yes' : 'No'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Mic Chunks Sent:</span>
              <span>{diagnostics.micChunksSent}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Mic Errors:</span>
              <span className={diagnostics.micErrors > 0 ? 'text-red-500' : ''}>{diagnostics.micErrors}</span>
            </div>
            {diagnostics.closeCode !== null && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Close Code:</span>
                <span className="text-orange-500">{diagnostics.closeCode}</span>
              </div>
            )}
            {diagnostics.closeReason && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Close Reason:</span>
                <span className="text-orange-500 truncate max-w-[150px]">{diagnostics.closeReason}</span>
              </div>
            )}
            {diagnostics.wasClean !== null && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Clean Close:</span>
                <span className={diagnostics.wasClean ? 'text-green-500' : 'text-red-500'}>
                  {diagnostics.wasClean ? 'Yes' : 'No'}
                </span>
              </div>
            )}
            {diagnostics.lastError && (
              <div className="mt-2 p-2 bg-destructive/10 rounded text-destructive text-xs break-all">
                {diagnostics.lastError}
              </div>
            )}
          </div>
        </div>

        {/* Instructions */}
        <div className="mt-6 p-4 rounded-lg border border-border bg-muted/50 text-sm text-muted-foreground">
          <p className="font-medium text-foreground mb-2">Test Instructions:</p>
          <ol className="list-decimal list-inside space-y-1">
            <li>Tap "Connect (Voice)" to test with microphone</li>
            <li>Watch the Diagnostics panel for errors</li>
            <li>If disconnected early, note the Close Code/Reason</li>
            <li>Screenshot this page and share the diagnostics</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
