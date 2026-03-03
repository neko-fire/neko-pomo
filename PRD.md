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

The user can skip to the next session at any time via a skip button; the cycle advances as if the current session completed normally (without recording it as completed).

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
- **UI framework:** SolidJS
- **Desktop packaging:** Tauri (preferred for small bundle size and native macOS feel) or Electron as fallback
- **Storage:** Dexie.js (IndexedDB) — works identically in browser and Tauri WebView, no adapter layer required
- **Offline-first:** zero network calls; app must function fully without internet

### Platform Targets

| Platform  | Phase   | Approach                        |
|-----------|---------|---------------------------------|
| macOS app | Phase 1 | Tauri-packaged desktop app      |
| Browser   | Phase 1 | Same web build served locally or hosted statically |
| iOS       | Phase 2 | Tauri mobile or PWA             |
| Android   | Phase 2 | Tauri mobile or PWA             |

The web and desktop builds share one codebase; IndexedDB via Dexie.js is available in both environments without any platform-specific adapters.

---

## UI Design

### Layout

A single centered card on a solid-color background. All content is horizontally centered within the card.

```
┌─────────────────────────────────────────┐
│  bg: #ba4949                            │
│                                         │
│  ▓Pomodoro▓  Short Break  Long Break  Custom  │
│  ─────────  (active tab: #a43e3e)       │
│                                         │
│               25:00                     │
│                                         │
│      ┌──────────────────────────┐       │
│      │          START           │       │
│      └──────────────────────────┘       │
│           (white btn, red text)         │
│                                         │
│              Session #1   ⏭ Skip        │
└─────────────────────────────────────────┘
```

### Color Tokens

| Token             | Value     | Usage                              |
|-------------------|-----------|------------------------------------|
| `--color-bg`      | `#ba4949` | Card background, START button text |
| `--color-tab-active` | `#a43e3e` | Active tab background           |
| `--color-text`    | `#ffffff` | All text, inactive tab labels      |
| `--color-btn-bg`  | `#ffffff` | START button background            |

### Typography

- **Font:** `Arial Rounded MT Bold`, falling back to a system rounded sans-serif (`ui-rounded`, `Nunito`, `sans-serif`)
- **Countdown:** large, e.g. `5rem` or `4rem`, bold, `letter-spacing: 0.02em`
- **Tab labels:** `0.9rem`, normal weight for inactive; bold for active
- **Session counter:** `0.85rem`, slightly muted opacity (`opacity: 0.8`)

### Components

**Tabs**
- Four labels across the top of the card: `Pomodoro`, `Short Break`, `Long Break`, `Custom`
- Active tab has `background: #a43e3e`, rounded top corners, no underline
- Inactive tabs are plain text, no background
- Clicking a tab switches the mode and resets (or prompts to reset) the timer

**Countdown display**
- Format: `MM:SS`
- Centered, large mono-spaced or tabular-nums to prevent layout shift on tick

**START button**
- Full-width within a center column (roughly 60% of card width)
- `background: #ffffff`, `color: #ba4949`, `border-radius: 4px`
- 3D / clickable feel: `box-shadow: 0 4px 0 rgba(0, 0, 0, 0.2)` on the bottom edge; depresses on `:active` by shifting `translateY(2px)` and reducing shadow

**Session counter + Skip**
- Bottom of the card, displayed as a row: `Session #1` on the left, `⏭ Skip` on the right
- Skip advances the cycle to the next session without marking the current one as completed
- Skip is a small ghost/text button (white text, no background, no border) so it doesn't compete visually with START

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
