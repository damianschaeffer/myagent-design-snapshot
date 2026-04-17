// Scene stub: deck-coffee-dawn
// Dialogue: "Push the ten AM meeting to tomorrow, and remind me to review
//            the numbers before the call."
// Timeline (4s clip, normalized 0-1):
//   t=0     — today column shows "10am · Partner sync"
//   t≈0.38  — meeting block slides from Today→Tomorrow at same 10am row
//   t≈0.75  — reminder card appears ("Review numbers before call")
import { motion, AnimatePresence } from "framer-motion";

const BRAND_BLUE = "#2979FF";
const INK = "#0d0d1e";
const PANEL = "#12131c";
const BORDER = "rgba(255,255,255,0.08)";
const MUTED = "rgba(255,255,255,0.5)";
const TEXT = "rgba(255,255,255,0.92)";

const COLS = ["Today", "Tomorrow"];
const HOURS = ["9a", "10a", "11a", "12p", "1p", "2p"];

const MOVE_AT = 0.38;
const REMINDER_AT = 0.75;

export function MeetingRescheduleScene({ timelinePosition }: { timelinePosition: number }) {
  const moved = timelinePosition >= MOVE_AT;
  const reminderVisible = timelinePosition >= REMINDER_AT;

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        position: "relative",
        display: "flex",
        flexDirection: "column",
        gap: 10,
        padding: 16,
        boxSizing: "border-box",
        background: INK,
        color: TEXT,
        fontFamily: "Poppins, system-ui, sans-serif",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: 0.3, color: MUTED, textTransform: "uppercase" }}>
          Calendar · Two-day
        </div>
        <div style={{ fontSize: 10, color: MUTED }}>My Agent</div>
      </div>

      <div style={{ flex: 1, display: "grid", gridTemplateColumns: "32px 1fr 1fr", gap: 2, minHeight: 0, position: "relative" }}>
        <div />
        {COLS.map((c) => (
          <div
            key={c}
            style={{
              fontSize: 10,
              color: c === "Tomorrow" && moved ? BRAND_BLUE : MUTED,
              fontWeight: 600,
              textAlign: "center",
              paddingBottom: 4,
              transition: "color 0.3s ease",
            }}
          >
            {c}
          </div>
        ))}

        {HOURS.map((h) => (
          <HourRow key={h} hour={h} is10am={h === "10a"} moved={moved} />
        ))}

        {/* The moving block — absolutely positioned, animates between columns */}
        <motion.div
          initial={false}
          animate={{
            left: moved ? "calc(32px + (100% - 34px) / 2 + 2px)" : "calc(32px + 2px)",
            width: "calc((100% - 34px) / 2 - 4px)",
          }}
          transition={{ duration: 0.55, ease: [0.21, 0.47, 0.32, 0.98] }}
          style={{
            position: "absolute",
            top: "calc(18px + 1 * 20px + 2px)", // header + 10am row offset
            height: 18,
            background: BRAND_BLUE,
            borderRadius: 3,
            color: "#ffffff",
            fontSize: 9,
            fontWeight: 600,
            padding: "2px 6px",
            boxShadow: `0 0 0 2px ${INK}, 0 6px 14px -4px ${BRAND_BLUE}aa`,
            display: "flex",
            alignItems: "center",
            overflow: "hidden",
            whiteSpace: "nowrap",
          }}
        >
          Partner sync
        </motion.div>
      </div>

      <AnimatePresence>
        {reminderVisible && (
          <motion.div
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 20, opacity: 0 }}
            transition={{ duration: 0.4, ease: [0.21, 0.47, 0.32, 0.98] }}
            style={{
              position: "absolute",
              left: 16,
              right: 16,
              bottom: 16,
              background: PANEL,
              border: `1px solid ${BORDER}`,
              borderRadius: 10,
              padding: "10px 12px",
              boxShadow: "0 12px 24px -12px rgba(0,0,0,0.6)",
              display: "flex",
              alignItems: "center",
              gap: 10,
            }}
          >
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: 8,
                background: `${BRAND_BLUE}22`,
                color: BRAND_BLUE,
                fontSize: 14,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              ⏰
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: TEXT }}>Reminder · tomorrow 9:30am</div>
              <div
                style={{
                  fontSize: 11,
                  color: MUTED,
                  marginTop: 2,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                Review the numbers before the 10am call
              </div>
            </div>
            <div style={{ fontSize: 10, color: BRAND_BLUE, fontWeight: 600 }}>SET</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function HourRow({ hour, is10am, moved }: { hour: string; is10am: boolean; moved: boolean }) {
  return (
    <>
      <div style={{ fontSize: 9, color: MUTED, textAlign: "right", paddingRight: 4, lineHeight: "18px" }}>{hour}</div>
      {COLS.map((c) => {
        const isTargetSlot = is10am;
        return (
          <div
            key={c}
            style={{
              height: 18,
              background: "rgba(255,255,255,0.02)",
              borderRadius: 2,
              position: "relative",
              outline: isTargetSlot && ((c === "Today" && !moved) || (c === "Tomorrow" && moved)) ? `1px dashed ${BRAND_BLUE}55` : "none",
              outlineOffset: -1,
            }}
          />
        );
      })}
    </>
  );
}
