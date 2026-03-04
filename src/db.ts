import Dexie, { type EntityTable } from "dexie";

// --- Types ---

export type SessionMode = "focus" | "short" | "long";

export interface Session {
  id?: number;
  mode: SessionMode;
  startedAt: string;
  endedAt: string;
  durationSeconds: number;
  completed: boolean;
}

export interface TimerState {
  id: number;
  mode: SessionMode;
  remainingSeconds: number;
  running: boolean;
  cyclePosition: number;
  sessionCount: number;
  /** Epoch ms when this state was last persisted. Used to compute elapsed time on restore. */
  savedAt: number;
}

export interface TimerSettings {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  longBreakInterval: number;
}

export type AmbientTrack = "none" | "rain" | "white-noise";

export interface SoundSettings {
  ambientTrack: AmbientTrack;
  ambientVolume: number;
  alertEnabled: boolean;
  alertVolume: number;
}

export interface Settings {
  id: number;
  timer: TimerSettings;
  sound: SoundSettings;
}

// --- Defaults ---

export const DEFAULT_TIMER_STATE: TimerState = {
  id: 1,
  mode: "focus",
  remainingSeconds: 25 * 60,
  running: false,
  cyclePosition: 0,
  sessionCount: 0,
  savedAt: Date.now(),
};

export const DEFAULT_SETTINGS: Settings = {
  id: 1,
  timer: {
    focusMinutes: 25,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
    longBreakInterval: 4,
  },
  sound: {
    ambientTrack: "none",
    ambientVolume: 0.5,
    alertEnabled: true,
    alertVolume: 0.5,
  },
};

// --- Database ---

const db = new Dexie("neko-pomo") as Dexie & {
  sessions: EntityTable<Session, "id">;
  timerState: EntityTable<TimerState, "id">;
  settings: EntityTable<Settings, "id">;
};

db.version(1).stores({
  sessions: "++id, startedAt, mode",
  timerState: "id",
  settings: "id",
});

export { db };
