# neko-pomo — Implementation Tickets

Tech stack: SolidJS + Dexie.js (IndexedDB) + Tauri (macOS)

## Dependency order

```
T-01 → T-02 → T-03 → T-04
                  ↓
                 T-05
                  ↓
                 T-06
                  ↓
        T-07, T-08, T-09
                  ↓
                 T-10
```

---

## T-01 — Project scaffold

**Goal:** Bootstrap the Tauri + SolidJS + TypeScript project so `npm run dev` opens the app in a browser.

- Run `npm create tauri-app` selecting the SolidJS + TypeScript template
- Add Dexie.js: `npm i dexie`
- Confirm `npm run dev` launches the SolidJS app in a browser with no errors
- Confirm `npm run tauri dev` opens the Tauri window
- Commit the generated scaffold as the initial project structure

---

## T-02 — Database schema

**Goal:** Define all IndexedDB tables with TypeScript types in a single `src/db.ts` module.

- Create `src/db.ts` exporting a singleton `db` (Dexie instance)
- Define table `sessions` with type `Session`:
  - `id` (auto-increment), `startedAt` (ISO string), `endedAt` (ISO string), `mode` (`'focus' | 'short' | 'long'`), `durationSeconds` (number), `completed` (boolean)
- Define table `timerState` with type `TimerState`:
  - `id` (always `1`, singleton row), `mode`, `remainingSeconds`, `running`, `cyclePosition`, `sessionCount`
- Define table `settings` with type `Settings`:
  - `id` (always `1`), `timer` (`{ focusMinutes, shortBreakMinutes, longBreakMinutes, longBreakInterval }`), `sound` (`{ ambientTrack, ambientVolume, alertEnabled, alertVolume }`)
- All types exported from `src/db.ts` and used everywhere in the app
- No UI changes in this ticket

---

## T-03 — Timer logic

**Goal:** Implement the full timer lifecycle as a pure SolidJS reactive store with no UI.

- Create `src/store/timer.ts`
- Signals: `mode`, `remainingSeconds`, `running`, `cyclePosition` (0–3), `sessionCount`
- Actions:
  - `start()` — begin countdown from full duration for current mode
  - `pause()` — stop the interval, keep remaining time
  - `resume()` — restart the interval from remaining time
  - `reset()` — restore current mode to full duration, stop countdown
  - `skip()` — advance to the next cycle position without marking session completed
- Cycle logic: focus → short break (×3) → long break → repeat (cyclePosition drives this)
- `onSessionComplete` callback invoked when a focus countdown reaches zero; receives `{ mode, durationSeconds }`
- Durations read from a `getSettings()` parameter so T-07 can override them
- Unit-testable: no DOM or Tauri dependencies in this file

---

## T-04 — Main timer UI

**Goal:** Build the visual timer card matching the design spec.

- Create `src/components/TimerCard.tsx`
- Mode tabs at the top: `Pomodoro | Short Break | Long Break | Custom`; clicking a tab calls the store action and resets to that mode's duration
- Countdown display centered: `MM:SS` format, `font-variant-numeric: tabular-nums`
- Primary button: `START` when stopped, `PAUSE` when running; white background, `#ba4949` text, 3D box-shadow, press-down animation on active
- Bottom row: `Session #N` label (left), `⏭ Skip` ghost button (right)
- CSS custom properties on `:root`: `--color-bg: #ba4949`, `--color-btn-text: #ba4949`, etc.
- Font stack: `Arial Rounded MT Bold`, fallback `ui-rounded, Nunito, sans-serif`
- Render `TimerCard` in `src/App.tsx`; confirm it displays correctly in browser

---

## T-05 — State persistence

**Goal:** Survive page reloads and app restarts by saving/restoring timer state via Dexie.

- On every tick and on `pause()`: write current `TimerState` to `db.timerState` (upsert id=1)
- On `visibilitychange` (hidden) and `beforeunload`: flush state to IndexedDB
- On app mount (`onMount` in `App.tsx`):
  - Read `db.timerState` row id=1
  - If a mid-session state exists (`running === true` or `remainingSeconds < full duration`): show a "Resume?" modal with **Resume** and **Start Fresh** buttons
  - **Resume** restores signals from saved state; **Start Fresh** deletes the saved row and starts clean
- Confirm state survives a browser hard-refresh and a Tauri window close/reopen

---

## T-06 — Session history

**Goal:** Record every completed focus session and show a grouped history view.

- In `onSessionComplete` callback: write a `Session` record to `db.sessions`
- Create `src/components/HistoryView.tsx`:
  - List sessions grouped by `YYYY-MM-DD` (most recent day first)
  - Per-day summary: focus session count, total focus minutes, short break count, long break count
  - Per-session row: start time, duration, mode badge
- Add a toggle (button or tab) in `App.tsx` to switch between timer view and history view
- Confirm sessions accumulate correctly across multiple completed cycles

---

## T-07 — Custom timer durations (Settings)

**Goal:** Let the user override default 25 / 5 / 15 min durations and the long-break interval.

- Create `src/components/SettingsPanel.tsx`:
  - Number inputs: Focus (min), Short Break (min), Long Break (min), Long Break Interval (sessions)
  - **Save** button: writes `Settings.timer` to `db.settings` id=1, updates the timer store defaults
  - **Cancel** button: discards changes
- On app start: read `db.settings` and pass values into the timer store's `getSettings()` hook
- Newly started sessions use the updated durations immediately
- Add a settings icon/button in the app header to open the panel

---

## T-08 — Background sounds

**Goal:** Play ambient audio during focus sessions and chime alerts at session boundaries.

- Add short bundled audio files to `src/audio/`: at least one ambient loop (e.g., rain) and start/end chime clips
- Create `src/store/audio.ts`:
  - `playAmbient(track)` — start looping ambient audio
  - `stopAmbient()` — stop ambient audio
  - `playAlert(event: 'start' | 'end')` — play the appropriate chime
- Wire to timer store:
  - `start()` / `resume()` → `playAmbient`
  - `pause()` / session complete → `stopAmbient`
  - Session start → `playAlert('start')`, session end → `playAlert('end')`
- Extend `SettingsPanel.tsx`:
  - Ambient track selector (dropdown)
  - Ambient volume slider (0–100)
  - Alert toggle (on/off) + alert volume slider
- Persist sound settings in `Settings.sound` via `db.settings`

---

## T-09 — System notifications

**Goal:** Notify the user when a session ends, even if the window is in the background.

- On `onSessionComplete`:
  - Browser: use `Notification` API; request permission on first use if not yet granted; message format: `"Focus session complete — time for a {nextMode}!"`
  - Tauri: use `@tauri-apps/plugin-notification` for native macOS notifications
  - Gracefully degrade if permission is denied (no error thrown, notification silently skipped)
- Notification includes the app icon and the next mode name
- Confirm notification appears when the browser tab or Tauri window is not in focus

---

## T-10 — Tauri macOS packaging

**Goal:** Produce a distributable `.app` bundle that runs the full app natively on macOS.

- Configure `src-tauri/tauri.conf.json`:
  - `productName`: `neko-pomo`
  - `identifier`: `com.neko-pomo.app`
  - App icon: provide a 1024×1024 `.png` and generate icon set with `npm run tauri icon`
- Run `npm run tauri build`; confirm `.app` appears in `src-tauri/target/release/bundle/macos/`
- Smoke-test checklist:
  - Launch `.app` directly (not via terminal)
  - Timer starts, pauses, and cycles correctly
  - Session history persists after closing and reopening the app
  - System notifications fire on session completion
  - No console errors in Tauri WebView inspector
