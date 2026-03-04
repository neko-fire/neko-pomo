# neko-pomo Code Reviewer — Memory

Detailed notes live in topic files linked below. This file is loaded into every session.

## Project State
- Tech stack: SolidJS + Dexie.js v4 (IndexedDB) + Tauri v2 + TypeScript + Vite
- T-01 scaffold. T-02 (db schema). T-03 (timer store). T-04 (TimerCard UI). T-05 (state persistence + ResumeModal). T-06 (session history) — all complete.
- Current Dexie schema version: **1**. Indexed fields on `sessions`: `++id, startedAt, mode`. Next bump in T-08 for `ambientEnabled` (sound settings).
- T-07 complete: settings panel UI + wiring.

## Key Architectural Decisions
- `src/db.ts` is the single source of truth for all types and the Dexie instance.
- T-02 is the authoritative spec for types, NOT the PRD draft data model (they differ intentionally).
- SessionMode values: `"focus" | "short" | "long"` (NOT `"short_break"/"long_break"` as in PRD draft).
- TimerSettings uses **minutes** (not seconds); field names: `focusMinutes`, `shortBreakMinutes`, `longBreakMinutes`, `longBreakInterval`.
- `Settings.sound` does NOT have `ambientEnabled` (PRD has it, T-02 spec does not — will be added in T-08 with schema v2 bump).
- `TimerState` does NOT have `lastSavedAt` (PRD has it, T-02 does not).
- Store signals are module-level (not inside components). Components import signals directly from `src/store/timer.ts`.
- `start()` always resets `remainingSeconds` to full duration — never resumes from partial.
- `onSessionComplete` callback wired via `setOnSessionComplete()` — called in `advanceCycle(true)` for ALL modes (focus, short, long) as of T-06.

## T-04 UI Patterns Established
- `TimerCard.tsx` uses `createMemo` for derived display values.
- `TABS` constant is module-level (not inside component) — correct pattern.
- CSS custom properties defined in `App.css`: `--color-bg`, `--color-bg-short`, `--color-bg-long`, `--color-btn-text`, `--color-btn-shadow`, `--font-family`.
- `--color-bg-short` and `--color-bg-long` tokens are defined but not yet applied to `body` background.

## T-05 Patterns Established
- `persistence.ts` exports `initPersistence(): Promise<TimerState | null>` — called once from `onMount` in App.tsx.
- `flushState()` is a module-private snapshot function that reads all timer signals and upserts to `db.timerState`.
- `setOnTick(fn)` hook wires `flushState` into the timer interval.
- T-05 P0s resolved in fix commit: `restoreState` now restarts the interval; `onTick` called after `advanceCycle(true)`.

## T-06 Patterns Established
- `App.tsx` wires `setOnSessionComplete` in `onMount`; handler calls `db.sessions.add()` (not `put`) — correct, sessions are immutable records.
- `HistoryView.tsx` uses `createResource(fetchSessions)` — unbounded `toArray()` query, no date range filter. Flag for T-future performance.
- `groupByDay()` uses insertion-ordered Map — day order relies on `orderBy("startedAt").reverse()` from Dexie. This is correct.
- `formatDate()` uses `dateStr + "T00:00:00"` to force local midnight parse — intentional, avoids UTC drift.
- `--color-card-body: #555` added to `:root` in App.css but not used anywhere in T-06 — dead token.
- `HistoryView` `createResource` is NOT refetched when the user navigates back from Timer to History — stale data issue.
- Badge colors in `HistoryView.css` are hardcoded `rgba()` literals, not CSS custom properties referencing `--color-bg-short`/`--color-bg-long`.

## T-07 Patterns Established
- Settings wiring uses a `let currentTimerSettings` mutable variable in App.tsx + closure: `setSettingsGetter(() => currentTimerSettings)`.
- Settings updated via `CustomEvent("settings-updated")` dispatched from SettingsPanel, listened in App.tsx `onMount`.
- `SettingsPanel.tsx` reads current settings from `db.settings.get(1)` on every mount (correct — each open is a fresh mount under `<Show>`).
- `--color-card-body: #555` dead token in App.css was replaced by `--color-bg-short-badge` and `--color-bg-long-badge` in T-07.
- `nav-tab-icon` uses `position: absolute; right: 0.5rem` within `position: relative` nav — correct pattern.

## Known Pre-existing / Forward Issues
- Schema v2 bump NOT needed through T-07. Required in T-08 for `ambientEnabled`.
- `initPersistence` event listeners are never cleaned up via `onCleanup` — acceptable for current app lifecycle but would duplicate on HMR re-mount.
- Unbounded `db.sessions.toArray()` in `HistoryView` — no date range; will degrade at scale. Flag for T-future.
- `SettingsPanel.handleSave` overwrites `sound` with `DEFAULT_SETTINGS.sound`, stomping any future sound settings. Acceptable while sound is unimplemented, but must be fixed in T-08.
- `settings-updated` event listener added in `onMount` is never removed — no `onCleanup`. Causes duplicates on HMR. Pre-existing pattern from persistence.ts.

## Ordering Bug — Settings vs Persistence (T-07 P1)
In `App.tsx onMount`: `db.settings.get(1)` and `initPersistence()` are sequential awaits. Settings are loaded BEFORE `initPersistence`, so `durationForMode()` inside persistence sees the correct user settings when computing `isMidSession`. This ordering is CORRECT. No bug here.

## Recurring Issues to Watch
- Missing `:focus-visible` on interactive elements — settings panel buttons now have it (T-07). Keep watching for new interactive elements.
- Hardcoded color literals bypassing CSS custom properties — badge colors in HistoryView.css, `#555` / `#333` / `#777` / `#aaa` in SettingsPanel.css (acceptable for modal panel with white bg).
- `settings-updated` window event listener never removed — same pattern as persistence event listeners. Watch for this in future tickets.

## Detailed Notes
- [schema.md](./schema.md) — Dexie schema review for T-02
