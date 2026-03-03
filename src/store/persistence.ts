import {
  db,
  DEFAULT_SETTINGS,
  type SessionMode,
  type TimerSettings,
  type TimerState,
} from "../db";
import {
  mode,
  remainingSeconds,
  running,
  cyclePosition,
  sessionCount,
  setOnTick,
} from "./timer";

function fullDurationForMode(m: SessionMode, settings: TimerSettings): number {
  if (m === "focus") return settings.focusMinutes * 60;
  if (m === "short") return settings.shortBreakMinutes * 60;
  return settings.longBreakMinutes * 60;
}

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
 */
export async function initPersistence(): Promise<TimerState | null> {
  // Wire tick callback to flush state on every tick and pause
  setOnTick(flushState);

  // Flush on visibility hidden (tab switch, minimize)
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flushState();
  });

  // Flush on page unload (refresh, close)
  window.addEventListener("beforeunload", () => flushState());

  // Check for saved mid-session state
  const saved = await db.timerState.get(1);
  if (!saved) return null;

  const fullDuration = fullDurationForMode(saved.mode, DEFAULT_SETTINGS.timer);
  const isMidSession =
    saved.running || saved.remainingSeconds < fullDuration;

  if (!isMidSession) return null;

  return saved;
}
