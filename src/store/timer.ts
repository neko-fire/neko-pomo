import { createSignal } from "solid-js";
import {
  DEFAULT_SETTINGS,
  DEFAULT_TIMER_STATE,
  type SessionMode,
  type TimerSettings,
  type TimerState,
} from "../db";

// --- Signals ---

const [mode, setMode] = createSignal<SessionMode>(DEFAULT_TIMER_STATE.mode);
const [remainingSeconds, setRemainingSeconds] = createSignal(
  DEFAULT_TIMER_STATE.remainingSeconds,
);
const [running, setRunning] = createSignal(DEFAULT_TIMER_STATE.running);
const [cyclePosition, setCyclePosition] = createSignal(
  DEFAULT_TIMER_STATE.cyclePosition,
);
const [sessionCount, setSessionCount] = createSignal(
  DEFAULT_TIMER_STATE.sessionCount,
);

export { mode, remainingSeconds, running, cyclePosition, sessionCount };

// Reactive accessor: current mode's full duration in seconds (uses live settings).
export function durationSeconds(): number {
  return modeDuration(mode());
}

// --- Wiring hooks ---

let getSettings: () => TimerSettings = () => DEFAULT_SETTINGS.timer;
let onSessionComplete:
  | ((payload: { mode: SessionMode; durationSeconds: number }) => void)
  | null = null;
let onTick: (() => void) | null = null;
let onTimerStart: (() => void) | null = null;
let onTimerResume: (() => void) | null = null;
let onTimerStop: (() => void) | null = null;
let intervalId: ReturnType<typeof setInterval> | null = null;

export function setSettingsGetter(fn: () => TimerSettings): void {
  getSettings = fn;
}

export function setOnSessionComplete(
  fn: (payload: { mode: SessionMode; durationSeconds: number }) => void,
): void {
  onSessionComplete = fn;
}

export function setOnTick(fn: () => void): void {
  onTick = fn;
}

export function setOnTimerStart(fn: () => void): void {
  onTimerStart = fn;
}

export function setOnTimerResume(fn: () => void): void {
  onTimerResume = fn;
}

export function setOnTimerStop(fn: () => void): void {
  onTimerStop = fn;
}

// --- Internal helpers ---

function modeDuration(m: SessionMode): number {
  const s = getSettings();
  if (m === "focus") return s.focusMinutes * 60;
  if (m === "short") return s.shortBreakMinutes * 60;
  return s.longBreakMinutes * 60;
}

// Exported helper: duration for any mode using live settings (used by persistence).
export function durationForMode(m: SessionMode): number {
  return modeDuration(m);
}

function advanceCycle(didComplete: boolean): void {
  const currentMode = mode();

  if (currentMode === "focus") {
    if (didComplete) {
      onSessionComplete?.({
        mode: "focus",
        durationSeconds: modeDuration("focus"),
      });
      setSessionCount((c) => c + 1);
    }
    if (cyclePosition() >= getSettings().longBreakInterval - 1) {
      setMode("long");
    } else {
      setMode("short");
    }
    setRemainingSeconds(modeDuration(mode()));
  } else if (currentMode === "short") {
    if (didComplete) {
      onSessionComplete?.({
        mode: "short",
        durationSeconds: modeDuration("short"),
      });
    }
    setCyclePosition((p) => p + 1);
    setMode("focus");
    setRemainingSeconds(modeDuration("focus"));
  } else {
    // long break
    if (didComplete) {
      onSessionComplete?.({
        mode: "long",
        durationSeconds: modeDuration("long"),
      });
    }
    setCyclePosition(0);
    setMode("focus");
    setRemainingSeconds(modeDuration("focus"));
  }
}

function startInterval(): void {
  intervalId = setInterval(() => {
    const next = remainingSeconds() - 1;
    if (next <= 0) {
      clearInterval(intervalId!);
      intervalId = null;
      setRemainingSeconds(0);
      setRunning(false);
      advanceCycle(true);
      onTick?.(); // flush post-advance state
    } else {
      setRemainingSeconds(next);
      onTick?.();
    }
  }, 1000);
}

// --- Actions ---

export function start(): void {
  if (intervalId !== null) {
    clearInterval(intervalId);
    intervalId = null;
  }
  setRemainingSeconds(modeDuration(mode()));
  setRunning(true);
  startInterval();
  onTimerStart?.();
  onTick?.();
}

export function pause(): void {
  if (intervalId !== null) {
    clearInterval(intervalId);
    intervalId = null;
  }
  setRunning(false);
  onTimerStop?.();
  onTick?.();
}

export function resume(): void {
  if (running()) return;
  setRunning(true);
  startInterval();
  onTimerResume?.();
}

export function reset(): void {
  if (intervalId !== null) {
    clearInterval(intervalId);
    intervalId = null;
  }
  setRunning(false);
  setRemainingSeconds(modeDuration(mode()));
  onTick?.();
}

export function switchMode(m: SessionMode): void {
  if (intervalId !== null) {
    clearInterval(intervalId);
    intervalId = null;
  }
  setRunning(false);
  setMode(m);
  setRemainingSeconds(modeDuration(m));
  onTimerStop?.();
  onTick?.();
}

export function skip(): void {
  if (intervalId !== null) {
    clearInterval(intervalId);
    intervalId = null;
  }
  setRunning(false);
  onTimerStop?.();
  advanceCycle(false);
  onTick?.();
}

export function restoreState(state: TimerState): void {
  if (intervalId !== null) {
    clearInterval(intervalId);
    intervalId = null;
  }
  setMode(state.mode);
  setRemainingSeconds(state.remainingSeconds);
  setCyclePosition(state.cyclePosition);
  setSessionCount(state.sessionCount);
  if (state.running) {
    setRunning(true);
    startInterval();
    onTimerResume?.();
  } else {
    setRunning(false);
  }
}
