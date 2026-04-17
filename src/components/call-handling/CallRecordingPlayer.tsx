import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { Play, Pause, Volume2, VolumeX } from 'lucide-react';

interface TranscriptMessage {
  role: 'agent' | 'caller' | string;
  text: string;
  timestamp: string;
}

interface CallRecordingPlayerProps {
  src: string;
  transcript?: TranscriptMessage[];
  callStartedAt?: string; // ISO timestamp of call start
  agentColor?: string;
}

const SPEED_OPTIONS = [1, 1.25, 1.5, 2];
const WAVEFORM_BARS = 80;
const WAVEFORM_HEIGHT = 48;

export function CallRecordingPlayer({
  src,
  transcript,
  callStartedAt,
  agentColor = '#3b82f6',
}: CallRecordingPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const waveformRef = useRef<HTMLDivElement>(null);
  const transcriptContainerRef = useRef<HTMLDivElement>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [waveformData, setWaveformData] = useState<number[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [activeTranscriptIndex, setActiveTranscriptIndex] = useState(-1);

  // Compute relative transcript timestamps (seconds from call start)
  const transcriptWithOffsets = useMemo(() => {
    if (!transcript || !callStartedAt) return [];
    const callStart = new Date(callStartedAt).getTime();
    return transcript.map((msg) => ({
      ...msg,
      offsetSeconds: (new Date(msg.timestamp).getTime() - callStart) / 1000,
    }));
  }, [transcript, callStartedAt]);

  // Decode audio and compute waveform peaks
  const computeWaveform = useCallback(async (audioSrc: string) => {
    try {
      const response = await fetch(audioSrc);
      const arrayBuffer = await response.arrayBuffer();
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

      // Get the loudest channel
      const channelData = audioBuffer.getChannelData(0);
      const samplesPerBar = Math.floor(channelData.length / WAVEFORM_BARS);
      const peaks: number[] = [];

      for (let i = 0; i < WAVEFORM_BARS; i++) {
        let sum = 0;
        const start = i * samplesPerBar;
        for (let j = start; j < start + samplesPerBar && j < channelData.length; j++) {
          sum += Math.abs(channelData[j]);
        }
        peaks.push(sum / samplesPerBar);
      }

      // Normalize to 0-1
      const max = Math.max(...peaks, 0.01);
      const normalized = peaks.map((p) => Math.max(0.08, p / max)); // min 8% height
      setWaveformData(normalized);
      audioContext.close();
    } catch (e) {
      console.error('[CallRecordingPlayer] Waveform decode failed:', e);
      // Fallback: deterministic fake bars
      setWaveformData(
        Array.from({ length: WAVEFORM_BARS }, (_, i) => 0.2 + (((i * 2654435761) >>> 0) % 100) / 125)
      );
    }
  }, []);

  useEffect(() => {
    if (src) computeWaveform(src);
  }, [src, computeWaveform]);

  // Audio event handlers
  const handleLoadedMetadata = useCallback(() => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration);
      setIsLoaded(true);
    }
  }, []);

  const handleTimeUpdate = useCallback(() => {
    if (audioRef.current) {
      const t = audioRef.current.currentTime;
      setCurrentTime(t);

      // Find active transcript line
      if (transcriptWithOffsets.length > 0) {
        let idx = -1;
        for (let i = transcriptWithOffsets.length - 1; i >= 0; i--) {
          if (t >= transcriptWithOffsets[i].offsetSeconds) {
            idx = i;
            break;
          }
        }
        setActiveTranscriptIndex(idx);
      }
    }
  }, [transcriptWithOffsets]);

  const handleEnded = useCallback(() => {
    setIsPlaying(false);
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('ended', handleEnded);
    return () => {
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('ended', handleEnded);
    };
  }, [handleLoadedMetadata, handleTimeUpdate, handleEnded]);

  // Auto-scroll transcript to active line
  useEffect(() => {
    if (activeTranscriptIndex >= 0 && transcriptContainerRef.current) {
      const el = transcriptContainerRef.current.children[activeTranscriptIndex] as HTMLElement;
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
  }, [activeTranscriptIndex]);

  const togglePlay = async () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      await audioRef.current.play();
      setIsPlaying(true);
    }
  };

  const cycleSpeed = () => {
    const idx = SPEED_OPTIONS.indexOf(speed);
    const next = SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length];
    setSpeed(next);
    if (audioRef.current) audioRef.current.playbackRate = next;
  };

  const toggleMute = () => {
    if (audioRef.current) {
      audioRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const seekToBar = (barIndex: number) => {
    if (!audioRef.current || !duration) return;
    const fraction = barIndex / WAVEFORM_BARS;
    audioRef.current.currentTime = fraction * duration;
  };

  const seekToTranscript = (offsetSeconds: number) => {
    if (!audioRef.current) return;
    audioRef.current.currentTime = offsetSeconds;
    if (!isPlaying) {
      audioRef.current.play();
      setIsPlaying(true);
    }
  };

  const progress = duration > 0 ? currentTime / duration : 0;

  const formatTime = (s: number) => {
    if (!s || !isFinite(s)) return '0:00';
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-3">
      <audio ref={audioRef} src={src} preload="metadata" />

      {/* ── Waveform + Controls ── */}
      <div className="flex items-center gap-3">
        {/* Play/Pause */}
        <button
          onClick={togglePlay}
          className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-all hover:scale-105"
          style={{ backgroundColor: agentColor }}
        >
          {isPlaying ? (
            <Pause className="w-4 h-4 text-white" fill="white" />
          ) : (
            <Play className="w-4 h-4 text-white ml-0.5" fill="white" />
          )}
        </button>

        {/* Waveform */}
        <div
          ref={waveformRef}
          className="flex-1 flex items-end gap-[1px] cursor-pointer"
          style={{ height: WAVEFORM_HEIGHT }}
        >
          {(waveformData.length > 0
            ? waveformData
            : Array.from({ length: WAVEFORM_BARS }, () => 0.15)
          ).map((height, i) => {
            const filled = i / WAVEFORM_BARS <= progress;
            return (
              <div
                key={i}
                onClick={() => seekToBar(i)}
                className="flex-1 rounded-sm transition-colors duration-75"
                style={{
                  height: `${height * 100}%`,
                  minHeight: 2,
                  backgroundColor: filled ? agentColor : 'hsl(var(--muted-foreground) / 0.2)',
                }}
              />
            );
          })}
        </div>
      </div>

      {/* ── Time + Speed + Volume row ── */}
      <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
        <span className="font-mono tabular-nums">
          {formatTime(currentTime)} / {formatTime(duration)}
        </span>
        <div className="flex items-center gap-2">
          {/* Speed */}
          <button
            onClick={cycleSpeed}
            className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-muted hover:bg-muted/80 transition-colors tabular-nums"
          >
            {speed}x
          </button>
          {/* Mute */}
          <button onClick={toggleMute} className="hover:text-foreground transition-colors">
            {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* ── Synced Transcript ── */}
      {transcriptWithOffsets.length > 0 && (
        <div
          ref={transcriptContainerRef}
          className="max-h-48 overflow-y-auto space-y-1.5 rounded-lg bg-muted/30 p-2.5 scrollbar-thin"
        >
          {transcriptWithOffsets.map((msg, i) => {
            const isActive = i === activeTranscriptIndex;
            const isAgent = msg.role === 'agent';
            return (
              <div
                key={i}
                onClick={() => seekToTranscript(msg.offsetSeconds)}
                className={`flex gap-2 p-1.5 rounded-md cursor-pointer transition-all text-xs leading-relaxed ${
                  isActive
                    ? 'bg-primary/10 ring-1 ring-primary/20'
                    : 'hover:bg-muted/50'
                }`}
              >
                <span
                  className="shrink-0 w-1 rounded-full self-stretch"
                  style={{ backgroundColor: isAgent ? agentColor : '#94a3b8' }}
                />
                <div className="min-w-0">
                  <span className="font-medium text-[10px] uppercase tracking-wider" style={{ color: isAgent ? agentColor : '#94a3b8' }}>
                    {isAgent ? 'Agent' : 'Caller'}
                  </span>
                  <p className={`text-foreground/90 ${isActive ? 'font-medium' : ''}`}>{msg.text}</p>
                </div>
                <span className="text-[10px] text-muted-foreground shrink-0 font-mono tabular-nums self-start mt-0.5">
                  {formatTime(msg.offsetSeconds)}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
