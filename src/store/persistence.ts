import { db, type TimerState } from "../db";
import {
  mode,
  remainingSeconds,
  running,
  cyclePosition,
  sessionCount,
  setOnTick,
  durationForMode,
  restoreState,
} from "./timer";

function flushState(): void {
  db.timerState.put({
    id: 1,
    mode: mode(),
    remainingSeconds: remainingSeconds(),
    running: running(),
    cyclePosition: cyclePosition(),
    sessionCount: sessionCount(),
    savedAt: Date.now(),
  });
}

/**
 * When the tab becomes visible again and the timer was running,
 * compute how much real time elapsed since the last flush and
 * adjust remainingSeconds accordingly. If the timer should have
 * completed while hidden, restore with 0 remaining so the
 * session-complete logic fires.
 */
function handleVisibilityChange(): void {
  if (document.visibilityState === "hidden") {
    flushState();
    return;
  }

  // Tab became visible. If timer is running, correct for elapsed time.
  if (!running()) return;

  db.timerState
    .get(1)
    .then((saved) => {
      if (!saved || !saved.running) return;

      const elapsed = Math.floor((Date.now() - saved.savedAt) / 1000);
      if (elapsed <= 0) return;

      const corrected = saved.remainingSeconds - elapsed;
      restoreState({
        ...saved,
        remainingSeconds: Math.max(corrected, 0),
        running: true,
      });
    })
    .catch(console.error);
}

/**
 * Initialize persistence: wire tick/visibility/unload handlers,
 * then check for a saved mid-session state.
 * Returns the saved state if mid-session, null otherwise.
 * Gracefully degrades if IndexedDB is unavailable.
 */
export async function initPersistence(): Promise<TimerState | null> {
  try {
    setOnTick(flushState);

    document.addEventListener("visibilitychange", handleVisibilityChange);

    window.addEventListener("beforeunload", () => flushState());

    const saved = await db.timerState.get(1);
    if (!saved) return null;

    const fullDuration = durationForMode(saved.mode);
    const isMidSession = saved.running || saved.remainingSeconds < fullDuration;

    if (!isMidSession) return null;

    // If the timer was running when the app was last closed, correct for
    // elapsed wall-clock time so the resume modal shows accurate remaining time.
    if (saved.running && saved.savedAt) {
      const elapsed = Math.floor((Date.now() - saved.savedAt) / 1000);
      if (elapsed > 0) {
        saved.remainingSeconds = Math.max(saved.remainingSeconds - elapsed, 0);
      }
    }

    return saved;
  } catch (err) {
    console.error("[persistence] init failed:", err);
    return null;
  }
}
