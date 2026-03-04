# Senior Dev Memory - neko-pomo

## Ticket Status
- T-01: DONE (scaffold)
- T-02: DONE (Dexie schema)
- T-03: DONE (timer store)
- T-04: DONE (timer UI)
- T-05: DONE (state persistence)

## Key Files
- `src/db.ts` — Dexie schema, types (SessionMode, TimerState, Settings), defaults
- `src/store/timer.ts` — Timer signals + actions (start, pause, resume, reset, skip, switchMode, restoreState)
- `src/components/TimerCard.tsx` — Main timer UI component
- `src/components/TimerCard.css` — Timer component styles
- `src/App.tsx` — Root component, renders TimerCard
- `src/App.css` — Global styles, CSS custom properties
- `src/store/persistence.ts` — initPersistence(), flushState(), visibility/unload handlers
- `src/components/ResumeModal.tsx` — Resume modal (Resume / Start Fresh)
- `src/components/ResumeModal.css` — Resume modal styles

## Timer Store Exports
- Signals: `mode`, `remainingSeconds`, `running`, `cyclePosition`, `sessionCount`
- Actions: `start()`, `pause()`, `resume()`, `reset()`, `skip()`, `switchMode(m)`, `restoreState(state)`
- Wiring: `setSettingsGetter(fn)`, `setOnSessionComplete(fn)`, `setOnTick(fn)`
- Internal: `setMode` is not exported; use `switchMode` for tab switching

## CSS Design Tokens
- `--color-bg: #ba4949` (focus red)
- `--color-bg-short: #38858a` (short break teal)
- `--color-bg-long: #397097` (long break blue)
- `--color-btn-text: #ba4949`
- `--color-btn-shadow: #a34242`
- `--font-family: "Arial Rounded MT Bold", ui-rounded, Nunito, sans-serif`

## SessionMode Type
`"focus" | "short" | "long"`

## Patterns
- SolidJS: signals called as functions in JSX, `createMemo` for derived values
- No React patterns (no useState, useEffect, dependency arrays)
- Local-first: all data in IndexedDB via Dexie, zero network calls
