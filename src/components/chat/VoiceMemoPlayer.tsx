import { useState, useRef, useEffect, useCallback } from 'react';
import { Play, Pause } from 'lucide-react';

interface VoiceMemoPlayerProps {
  src: string;
  variant?: 'sent' | 'received';
}

export function VoiceMemoPlayer({ src, variant = 'received' }: VoiceMemoPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);
  const barCount = 28;

  // Generate deterministic "waveform" bars from URL hash
  const bars = useRef(
    Array.from({ length: barCount }, (_, i) => {
      const seed = (i * 2654435761) >>> 0;
      return 0.2 + ((seed % 100) / 100) * 0.8;
    })
  ).current;

  const formatTime = (s: number) => {
    if (!s || !isFinite(s)) return '0:00';
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  const handleLoadedMetadata = useCallback(() => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration);
      setIsLoaded(true);
    }
  }, []);

  const handleTimeUpdate = useCallback(() => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  }, []);

  const handleEnded = useCallback(() => {
    setIsPlaying(false);
    setCurrentTime(0);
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

  const progress = duration > 0 ? currentTime / duration : 0;
  const isSent = variant === 'sent';

  const handleBarClick = (index: number) => {
    if (!audioRef.current || !duration) return;
    const fraction = index / barCount;
    audioRef.current.currentTime = fraction * duration;
    setCurrentTime(fraction * duration);
  };

  return (
    <div
      className={`flex items-center gap-2 rounded-2xl px-3 py-2 min-w-[200px] max-w-[280px] ${
        isSent
          ? 'bg-primary text-primary-foreground'
          : 'bg-muted/60 text-foreground'
      }`}
    >
      <audio ref={audioRef} src={src} preload="metadata" />

      {/* Play/Pause */}
      <button
        onClick={togglePlay}
        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors ${
          isSent
            ? 'bg-primary-foreground/20 hover:bg-primary-foreground/30'
            : 'bg-primary/10 hover:bg-primary/20'
        }`}
      >
        {isPlaying ? (
          <Pause className={`w-3.5 h-3.5 ${isSent ? 'text-primary-foreground' : 'text-primary'}`} />
        ) : (
          <Play className={`w-3.5 h-3.5 ml-0.5 ${isSent ? 'text-primary-foreground' : 'text-primary'}`} />
        )}
      </button>

      {/* Waveform */}
      <div className="flex-1 flex items-center gap-[1.5px] h-6 cursor-pointer">
        {bars.map((height, i) => {
          const filled = i / barCount <= progress;
          return (
            <div
              key={i}
              onClick={() => handleBarClick(i)}
              className="flex-1 rounded-full transition-all duration-75"
              style={{
                height: `${height * 100}%`,
                minHeight: 3,
                backgroundColor: filled
                  ? isSent
                    ? 'hsl(var(--primary-foreground))'
                    : 'hsl(var(--primary))'
                  : isSent
                    ? 'hsl(var(--primary-foreground) / 0.3)'
                    : 'hsl(var(--muted-foreground) / 0.3)',
              }}
            />
          );
        })}
      </div>

      {/* Duration */}
      <span className={`text-[10px] font-mono tabular-nums shrink-0 ${
        isSent ? 'text-primary-foreground/70' : 'text-muted-foreground'
      }`}>
        {isPlaying || currentTime > 0
          ? formatTime(currentTime)
          : formatTime(duration)}
      </span>
    </div>
  );
}
