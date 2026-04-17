// <VoiceCommandShowcase> — composite: CinematicClip (left) + DashboardPreview (right).
// Desktop: 60/40 side-by-side. Mobile (<768px): stacks clip-above-dashboard.
// Clip emits timelinePosition → dashboard animates in sync.
import { useState } from "react";
import { CinematicClip } from "./CinematicClip";
import { DashboardPreview, type DashboardScene } from "./DashboardPreview";

export type ShowcaseClipId =
  | "airpods-walk-and-dictate"
  | "deck-coffee-dawn"
  | "plumber-truck-voice";

export interface VoiceCommandShowcaseProps {
  clipId: ShowcaseClipId;
  videoSrc: string;
  dashboardScene: DashboardScene;
  /** Override captions path. Defaults to /videos/cinematic/captions/{clipId}.vtt */
  captionsSrc?: string;
  autoPlay?: boolean;
  muted?: boolean;
  showSubtitles?: boolean;
  aspectRatio?: "16:9" | "9:16";
  onClipEnd?: () => void;
}

export function VoiceCommandShowcase({
  clipId,
  videoSrc,
  dashboardScene,
  captionsSrc,
  autoPlay = true,
  muted = true,
  showSubtitles = true,
  aspectRatio = "16:9",
  onClipEnd,
}: VoiceCommandShowcaseProps) {
  const [timelinePosition, setTimelinePosition] = useState(0);
  const captions = captionsSrc ?? `/videos/cinematic/captions/${clipId}.vtt`;

  return (
    <div
      data-clip-id={clipId}
      style={{
        display: "grid",
        // Desktop 60/40; mobile stacks via media query below (raw CSS inline via a fragment)
        gridTemplateColumns: "minmax(0, 3fr) minmax(0, 2fr)",
        gap: 24,
        width: "100%",
        alignItems: "stretch",
      }}
    >
      <style>{`
        @media (max-width: 767px) {
          [data-clip-id="${clipId}"] {
            grid-template-columns: 1fr !important;
            grid-auto-rows: auto;
          }
        }
      `}</style>

      <div style={{ minWidth: 0, display: "flex" }}>
        <CinematicClip
          src={videoSrc}
          captionsSrc={captions}
          autoPlay={autoPlay}
          muted={muted}
          showSubtitles={showSubtitles}
          aspectRatio={aspectRatio}
          onProgress={setTimelinePosition}
          onEnded={onClipEnd}
        />
      </div>

      <div
        style={{
          minWidth: 0,
          display: "flex",
          // On mobile where the grid stacks, preserve a sensible dashboard height.
          minHeight: 320,
        }}
      >
        <DashboardPreview scene={dashboardScene} timelinePosition={timelinePosition} />
      </div>
    </div>
  );
}
