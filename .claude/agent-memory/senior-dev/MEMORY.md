# Senior Dev Memory - neko-pomo

## Ticket Status
- T-01 through T-10: ALL DONE

## Key Files
- `src/db.ts` — Dexie schema, types (SessionMode, TimerState, Settings), defaults
- `src/store/timer.ts` — Timer signals + actions (start, pause, resume, reset, skip, switchMode, restoreState)
- `src/store/persistence.ts` — initPersistence(), flushState(), visibility/unload handlers
- `src/store/audio.ts` — Web Audio API synthesis (ambient + alerts)
- `src/store/notifications.ts` — Browser Notification API + Tauri plugin-notification
- `src/App.tsx` — Root component, wires all hooks
- `src/components/` — TimerCard, HistoryView, ResumeModal, SettingsPanel

## Timer Store Exports
- Signals: `mode`, `remainingSeconds`, `running`, `cyclePosition`, `sessionCount`
- Actions: `start()`, `pause()`, `resume()`, `reset()`, `skip()`, `switchMode(m)`, `restoreState(state)`
- Wiring: `setSettingsGetter(fn)`, `setOnSessionComplete(fn)`, `setOnTick(fn)`, `setOnTimerStart/Resume/Stop(fn)`
- `onSessionComplete` receives `{ mode: SessionMode, durationSeconds: number }` (completed mode, not next)
- `advanceCycle` calls callback *before* setting next mode

## Tauri Plugin Setup Pattern
1. `npm install @tauri-apps/plugin-<name>`
2. `tauri-plugin-<name> = "2"` in `src-tauri/Cargo.toml`
3. `.plugin(tauri_plugin_<name>::init())` in `src-tauri/src/lib.rs`
4. `"<name>:default"` in `src-tauri/capabilities/default.json`

## CSS Design Tokens
- `--color-bg: #ba4949` (focus red), `--color-bg-short: #38858a`, `--color-bg-long: #397097`
- `--font-family: "Arial Rounded MT Bold", ui-rounded, Nunito, sans-serif`

## Patterns
- SolidJS: signals as functions in JSX, `createMemo` for derived values
- Settings getter pattern: mutable `let` in App.tsx body, shared via `setXGetter(() => currentX)`
- Event listeners registered synchronously in component body + `onCleanup`
- Dynamic import of Tauri plugins to avoid errors in browser mode
- `isTauri()` check: `"__TAURI_INTERNALS__" in window`
