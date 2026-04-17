// Dev-only preview route for Phase 1 sign-off.
// Renders all 3 <VoiceCommandShowcase> instances stacked for visual verification.
// Handoff: 05-SYSTEM/handoffs/VOICE-COMMAND-SHOWCASE-HANDOFF-2026-04-17.md §4 Phase 1
import { VoiceCommandShowcase } from "@/components/voice-command-showcase";

const STRIPE_FONT_STACK = {
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Ubuntu, sans-serif',
};

const CLIPS = [
  {
    clipId: "airpods-walk-and-dictate" as const,
    videoSrc:
      "/videos/cinematic/airpods-walk-and-dictate-fast-2026-04-17T17-51-00-797Z.mp4",
    dashboardScene: "calendar-add" as const,
    label: "AirPods walk + dictate → Calendar tile + team SMS",
  },
  {
    clipId: "deck-coffee-dawn" as const,
    videoSrc: "/videos/cinematic/deck-coffee-dawn-fast-2026-04-17T17-52-52-464Z.mp4",
    dashboardScene: "meeting-reschedule" as const,
    label: "Deck coffee dawn → Meeting reschedule + reminder",
  },
  {
    clipId: "plumber-truck-voice" as const,
    videoSrc:
      "/videos/cinematic/plumber-truck-voice-fast-2026-04-17T18-32-20-005Z.mp4",
    dashboardScene: "job-reschedule" as const,
    label: "Plumber truck voice → Job reschedule + team SMS",
  },
];

export default function VoiceShowcasePreview() {
  return (
    <div
      style={{
        ...STRIPE_FONT_STACK,
        background: "#f6f8fb",
        minHeight: "100vh",
        padding: "48px 24px",
      }}
    >
      <div style={{ maxWidth: 1280, margin: "0 auto" }}>
        <header style={{ marginBottom: 32 }}>
          <div
            style={{
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: 1.2,
              color: "#64748b",
              textTransform: "uppercase",
            }}
          >
            Landing Lab · Dev Preview
          </div>
          <h1
            style={{
              fontSize: 28,
              fontWeight: 700,
              color: "#0d0d1e",
              margin: "6px 0 8px",
              letterSpacing: -0.4,
            }}
          >
            Voice-Command Showcase — Phase 1 scaffold
          </h1>
          <p style={{ color: "#475569", fontSize: 14, margin: 0, maxWidth: 720 }}>
            All 3 showcases rendered stacked for visual sign-off. Each instance
            runs independently: video plays muted + looping, WebVTT captions
            render in a brand-styled pill, and the dashboard preview stub
            animates in sync via <code>timelinePosition</code>.
          </p>
        </header>

        <div style={{ display: "grid", gap: 48 }}>
          {CLIPS.map((c) => (
            <section key={c.clipId}>
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: "#0d0d1e",
                  marginBottom: 12,
                }}
              >
                {c.label}
              </div>
              <VoiceCommandShowcase
                clipId={c.clipId}
                videoSrc={c.videoSrc}
                dashboardScene={c.dashboardScene}
              />
            </section>
          ))}
        </div>

        <footer style={{ marginTop: 48, fontSize: 12, color: "#64748b" }}>
          Phase 1 complete → Phase 2 replaces a <code>VideoBreak</code> in V3 with
          one of these showcases. Phase 3 swaps <code>DashboardPreview</code>{" "}
          body with the real user-dashboard component.
        </footer>
      </div>
    </div>
  );
}
