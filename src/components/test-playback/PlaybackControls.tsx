// src/components/test-playback/PlaybackControls.tsx
import { useRef } from 'react';
import { PlaybackMode, PlaybackSpeed } from '@/hooks/usePlaybackEngine';
import { SkipBack, Play, Pause, SkipForward, RotateCcw } from 'lucide-react';

interface PlaybackControlsProps {
  mode: PlaybackMode;
  currentTurn: number;
  totalTurns: number;
  isPlaying: boolean;
  playbackSpeed: PlaybackSpeed;
  tierLabel: string; // 'Text Sim' | 'Voice' | 'PSTN'
  runNumber: number;
  templateVersion: number;
  durationSeconds: number | null;
  agentColor?: string;
  onPlay: () => void;
  onPause: () => void;
  onStepForward: () => void;
  onStepBack: () => void;
  onJumpToTurn: (turn: number) => void;
  onSetSpeed: (speed: PlaybackSpeed) => void;
  onStartReplay: () => void;
  onExitReplay: () => void;
}

function formatDuration(seconds: number | null): string {
  if (seconds === null) return '--:--';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function getTierColor(tierLabel: string): string {
  if (tierLabel === 'Voice') return '#7c3aed'; // purple
  if (tierLabel === 'PSTN') return '#16a34a';  // green
  return '#2563eb'; // blue — Text Sim default
}

export function PlaybackControls({
  mode,
  currentTurn,
  totalTurns,
  isPlaying,
  playbackSpeed,
  tierLabel,
  runNumber,
  templateVersion,
  durationSeconds,
  agentColor = '#00D4FF',
  onPlay,
  onPause,
  onStepForward,
  onStepBack,
  onJumpToTurn,
  onSetSpeed,
  onStartReplay,
  onExitReplay,
}: PlaybackControlsProps) {
  const trackRef = useRef<HTMLDivElement>(null);

  const handleTrackClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!trackRef.current || totalTurns === 0) return;
    const rect = trackRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, x / rect.width));
    const turn = Math.round(ratio * totalTurns);
    onJumpToTurn(turn);
  };

  const progressPercent = totalTurns > 0 ? (currentTurn / totalTurns) * 100 : 0;
  const tierColor = getTierColor(tierLabel);

  const speeds: PlaybackSpeed[] = [1, 2, 4];

  return (
    <div
      className="flex items-center gap-2.5 px-3 h-11 shrink-0 border-b border-border"
      style={{ backgroundColor: 'var(--background)' }}
    >
      {/* PLAYBACK label */}
      <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground shrink-0">
        PLAYBACK
      </span>

      {/* Tier badge */}
      <span
        className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full shrink-0"
        style={{
          backgroundColor: `${tierColor}20`,
          color: tierColor,
          border: `1px solid ${tierColor}40`,
        }}
      >
        {tierLabel}
      </span>

      {/* Run metadata */}
      <span className="text-[10px] text-muted-foreground shrink-0 tabular-nums">
        Run #{runNumber} · v{templateVersion}
      </span>

      {/* Divider */}
      <div className="w-px h-4 bg-border shrink-0" />

      {/* Step back */}
      <button
        onClick={onStepBack}
        disabled={mode !== 'replaying' || currentTurn <= 0}
        className="w-6 h-6 flex items-center justify-center rounded text-muted-foreground hover:text-foreground hover:bg-muted/50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors shrink-0"
        title="Step back"
      >
        <SkipBack className="w-3.5 h-3.5" strokeWidth={2} />
      </button>

      {/* Play / Pause button */}
      <button
        onClick={isPlaying ? onPause : onPlay}
        disabled={mode !== 'replaying'}
        className="w-7 h-7 flex items-center justify-center rounded-full shrink-0 disabled:opacity-40 disabled:cursor-not-allowed transition-transform active:translate-y-[1px]"
        style={{
          backgroundColor: agentColor,
          boxShadow: `0 4px 12px rgba(0,0,0,0.5), 0 2px 4px rgba(0,0,0,0.3), 0 2px 0 0 color-mix(in srgb, ${agentColor} 60%, black)`,
        }}
        title={isPlaying ? 'Pause' : 'Play'}
      >
        {isPlaying ? (
          <Pause className="w-3.5 h-3.5 text-white" strokeWidth={2.5} />
        ) : (
          <Play className="w-3.5 h-3.5 text-white" strokeWidth={2.5} />
        )}
      </button>

      {/* Step forward */}
      <button
        onClick={onStepForward}
        disabled={mode !== 'replaying' || currentTurn >= totalTurns}
        className="w-6 h-6 flex items-center justify-center rounded text-muted-foreground hover:text-foreground hover:bg-muted/50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors shrink-0"
        title="Step forward"
      >
        <SkipForward className="w-3.5 h-3.5" strokeWidth={2} />
      </button>

      {/* Turn indicator */}
      <span className="text-[11px] text-muted-foreground tabular-nums shrink-0">
        Turn {currentTurn}/{totalTurns}
      </span>

      {/* Progress track */}
      <div
        ref={trackRef}
        onClick={handleTrackClick}
        className="flex-1 h-1 bg-muted/50 rounded-full cursor-pointer relative overflow-hidden min-w-[40px]"
        title="Scrub to turn"
      >
        <div
          className="absolute left-0 top-0 h-full rounded-full transition-all duration-150"
          style={{
            width: `${progressPercent}%`,
            backgroundColor: agentColor,
          }}
        />
      </div>

      {/* Duration */}
      <span className="text-[11px] text-muted-foreground tabular-nums shrink-0">
        {formatDuration(durationSeconds)}
      </span>

      {/* Speed buttons */}
      <div className="flex gap-0.5 shrink-0">
        {speeds.map((s) => (
          <button
            key={s}
            onClick={() => onSetSpeed(s)}
            className={`text-[10px] font-semibold px-1.5 py-0.5 rounded transition-colors ${
              playbackSpeed === s
                ? 'bg-blue-500/20 text-blue-400'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
            }`}
          >
            {s}×
          </button>
        ))}
      </div>

      {/* Replay / Exit button */}
      {mode === 'replaying' ? (
        <button
          onClick={onExitReplay}
          className="text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors shrink-0 px-1.5 py-0.5 rounded hover:bg-muted/50"
        >
          Exit
        </button>
      ) : (
        <button
          onClick={onStartReplay}
          className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors shrink-0 px-1.5 py-0.5 rounded hover:bg-muted/50"
        >
          <RotateCcw className="w-3 h-3" strokeWidth={2} />
          Replay
        </button>
      )}
    </div>
  );
}

export default PlaybackControls;
