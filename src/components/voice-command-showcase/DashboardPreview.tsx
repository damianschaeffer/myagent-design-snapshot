// <DashboardPreview> — placeholder for Damian's real user-dashboard component.
// Phase 1 delegates to per-scene stubs; Phase 3 swaps body for the real
// dashboard import + prop pass-through. Contract must not drift.
import { CalendarAddScene } from "./dashboard-scenes/calendar-add";
import { MeetingRescheduleScene } from "./dashboard-scenes/meeting-reschedule";
import { JobRescheduleScene } from "./dashboard-scenes/job-reschedule";

export type DashboardScene = "calendar-add" | "meeting-reschedule" | "job-reschedule";

export interface DashboardPreviewProps {
  /** Which scene stub to render. */
  scene: DashboardScene;
  /** 0-1 normalized clip progress. Scene stubs key animation thresholds off this. */
  timelinePosition: number;
  /**
   * Optional structured command payload. Unused by Phase 1 stubs (they hard-code
   * strings) but the contract is locked so Phase 3's real dashboard can pull
   * calendar/SMS/job data without a breaking change.
   */
  commandData?: {
    type: "calendar" | "message" | "reschedule";
    payload: Record<string, unknown>;
  };
}

const INK = "#0d0d1e";
const BORDER = "rgba(255,255,255,0.08)";

export function DashboardPreview({ scene, timelinePosition }: DashboardPreviewProps) {
  const clamped = Math.max(0, Math.min(1, timelinePosition));

  return (
    <div
      aria-label={`Dashboard preview — ${scene}`}
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        background: INK,
        border: `1px solid ${BORDER}`,
        borderRadius: 12,
        overflow: "hidden",
        boxShadow:
          "rgba(50,50,93,0.25) 0px 30px 45px -30px, rgba(0,0,0,0.1) 0px 18px 36px -18px",
      }}
    >
      {scene === "calendar-add" && <CalendarAddScene timelinePosition={clamped} />}
      {scene === "meeting-reschedule" && <MeetingRescheduleScene timelinePosition={clamped} />}
      {scene === "job-reschedule" && <JobRescheduleScene timelinePosition={clamped} />}
    </div>
  );
}
