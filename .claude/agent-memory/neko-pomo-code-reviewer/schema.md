# Dexie Schema — T-02 Review Notes

## File: src/db.ts (reviewed 2026-03-03)

### What was reviewed
T-02 implementation of the Dexie v4 database schema.

### Dexie v4 patterns confirmed correct
- `EntityTable<Session, "id">` with `id?: number` on Session — correct Dexie v4 idiom.
- `EntityTable<TimerState, "id">` and `EntityTable<Settings, "id">` with non-optional `id: number` — correct for singletons.
- Cast pattern: `new Dexie("neko-pomo") as Dexie & { sessions: EntityTable<...>; ... }` — standard and correct.
- `db.version(1).stores({ sessions: "++id, startedAt, mode", timerState: "id", settings: "id" })` — correct syntax and indexing.

### Intentional PRD vs T-02 deviations (approved)
- SessionMode: `"focus" | "short" | "long"` (PRD draft had `"short_break" | "long_break"`)
- Session.id: auto-increment integer (PRD had uuid string)
- Session.endedAt (T-02) vs completedAt (PRD draft)
- TimerSettings uses minutes (T-02) vs seconds (PRD draft)
- SoundSettings lacks `ambientEnabled` (PRD has it, not in T-02 spec)
- TimerState lacks `lastSavedAt` (PRD has it, not in T-02 spec)

### Gaps flagged in review
1. P2: No `DEFAULT_TIMER_STATE` exported. T-03/T-05 will need to define initial timer state values.
2. P3: `ambientEnabled` missing from `SoundSettings` — expected by PRD, will be needed in T-08. Schema v2 bump required then.
3. P3: `lastSavedAt` missing from `TimerState` — expected by PRD for resume-after-close logic (T-05). Schema v2 bump required then.
