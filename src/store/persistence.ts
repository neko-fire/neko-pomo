import { db, type TimerState } from "../db";
import {
  mode,
  remainingSeconds,
  running,
  cyclePosition,
  sessionCount,
  setOnTick,
  durationForMode,
} from "./timer";

function flushState(): void {
  db.timerState.put({
    id: 1,
    mode: mode(),
    remainingSeconds: remainingSeconds(),
    running: running(),
    cyclePosition: cyclePosition(),
    sessionCount: sessionCount(),
  });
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

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") flushState();
    });

    window.addEventListener("beforeunload", () => flushState());

    const saved = await db.timerState.get(1);
    if (!saved) return null;

    const fullDuration = durationForMode(saved.mode);
    const isMidSession = saved.running || saved.remainingSeconds < fullDuration;

    return isMidSession ? saved : null;
  } catch (err) {
    console.error("[persistence] init failed:", err);
    return null;
  }
}
