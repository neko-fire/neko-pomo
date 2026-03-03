# PRD — neko-pomo

A local-first Pomodoro timer for personal productivity. No account, no cloud, no connectivity required.

---

## Goals

- Stay focused with structured work/break cycles (Pomodoro technique)
- Track daily session history passively — no manual input
- Persist state across restarts so nothing is lost if the app is closed mid-timer
- Run natively on macOS today; browser, Android, and iOS are future targets

---

## Timer Modes

| Mode         | Duration | Purpose          |
|--------------|----------|------------------|
| Focus        | 25 min   | Deep work session |
| Short Break  | 5 min    | Quick rest        |
| Long Break   | 15 min   | Extended rest (every 4th pomodoro) |

Defaults: 25 / 5 / 15 min. All durations are user-configurable.

**Cycle logic:** Focus → Short Break → Focus → Short Break → Focus → Short Break → Focus → Long Break → repeat.

The user can manually skip to any mode at any time.

---

## Core Features

### Timer
- Start, pause, resume, and reset controls
- Audible and/or system notification alert when a session ends
- Visual countdown (minutes and seconds)
- Clear indication of the current mode (focus / short break / long break)
- Session counter showing progress within the current cycle (e.g. "Pomodoro 3 / 4")
- Custom timer durations: user can override the default 25 / 5 / 15 min values per mode; settings are persisted locally
- Background sounds: looping ambient sound plays while a timer is running (e.g. white noise, rain); separate alert sound plays when a session starts and when it ends; both independently toggleable and volume-adjustable

### State Persistence
- Timer state (mode, time remaining, session count, cycle position) is saved to local storage on every tick or at least on pause/close
- On next launch the app resumes exactly where it left off — including if it was mid-timer when closed
- User can choose to discard the saved state and start fresh

### History & Statistics
- Every completed session (focus or break) is recorded with a timestamp
- History is grouped by calendar day
- Per-day view shows:
  - Number of completed focus sessions
  - Total focused minutes
  - Number of short and long breaks taken
- A simple list or calendar view to browse past days
- Data is stored entirely on-device; no sync, no upload

---

## Technical Requirements

### Tech Stack
- **Language:** TypeScript (primary); Python is not required
- **UI framework:** To be decided — candidates are React, Svelte, or SolidJS
- **Desktop packaging:** Tauri (preferred for small bundle size and native macOS feel) or Electron as fallback
- **Storage:**
  - Browser: `localStorage` or `IndexedDB`
  - Desktop (Tauri): file-system JSON or SQLite via Tauri plugin
- **Offline-first:** zero network calls; app must function fully without internet

### Platform Targets

| Platform  | Phase   | Approach                        |
|-----------|---------|---------------------------------|
| macOS app | Phase 1 | Tauri-packaged desktop app      |
| Browser   | Phase 1 | Same web build served locally or hosted statically |
| iOS       | Phase 2 | Tauri mobile or PWA             |
| Android   | Phase 2 | Tauri mobile or PWA             |

The web and desktop builds share one codebase; platform-specific storage adapters are swapped via a thin abstraction layer.

---

## Data Model (draft)

```ts
type SessionMode = "focus" | "short_break" | "long_break";

interface Session {
  id: string;           // uuid
  mode: SessionMode;
  startedAt: number;    // unix ms
  completedAt: number;  // unix ms — only present if session completed
  durationSeconds: number;
  completed: boolean;
}

interface TimerState {
  mode: SessionMode;
  remainingSeconds: number;
  running: boolean;
  cyclePosition: number;  // 1–4 focus sessions before long break
  lastSavedAt: number;    // unix ms, used to calculate elapsed time after resume
}

interface DaySummary {
  date: string;           // "YYYY-MM-DD"
  focusSessionsCompleted: number;
  totalFocusMinutes: number;
  shortBreaks: number;
  longBreaks: number;
}

interface SoundSettings {
  ambientEnabled: boolean;
  ambientTrack: string;       // e.g. "rain" | "whitenoise" | "none"
  ambientVolume: number;      // 0–1
  alertEnabled: boolean;
  alertVolume: number;        // 0–1
}

interface TimerSettings {
  focusDuration: number;       // seconds, default 1500
  shortBreakDuration: number;  // seconds, default 300
  longBreakDuration: number;   // seconds, default 900
  longBreakInterval: number;   // focus sessions before long break, default 4
}

interface Settings {
  timer: TimerSettings;
  sound: SoundSettings;
}
```

---

## Success Criteria

- App launches and shows a ready timer within 1 second
- State survives a force-quit and is restored on next open
- History accurately reflects all completed sessions grouped by day
- macOS app is distributed as a `.app` bundle (no installer required)
- The same source builds and runs in a modern browser without modification
- Custom durations are respected by the timer and saved across restarts
- Alert sounds play reliably at session start and end; ambient sound loops without gaps
