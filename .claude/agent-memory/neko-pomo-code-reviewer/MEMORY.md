# neko-pomo Code Reviewer — Memory

Detailed notes live in topic files linked below. This file is loaded into every session.

## Project State
- Tech stack: SolidJS + Dexie.js v4 (IndexedDB) + Tauri v2 + TypeScript + Vite
- T-01 scaffold complete. T-02 (db schema) complete and reviewed (see schema.md).
- Current Dexie schema version: **1**. Next bump needed when T-05/T-08 add fields.

## Key Architectural Decisions
- `src/db.ts` is the single source of truth for all types and the Dexie instance.
- T-02 is the authoritative spec for types, NOT the PRD draft data model (they differ intentionally).
- SessionMode values: `"focus" | "short" | "long"` (NOT `"short_break"/"long_break"` as in PRD draft).
- TimerSettings uses **minutes** (not seconds); field names: `focusMinutes`, `shortBreakMinutes`, `longBreakMinutes`, `longBreakInterval`.
- `Settings.sound` does NOT have `ambientEnabled` (PRD has it, T-02 spec does not — will be added in T-08 with schema v2 bump).
- `TimerState` does NOT have `lastSavedAt` (PRD has it, T-02 does not — will be needed in T-05 with schema v2 bump).

## Known Forward-Compatibility Gaps (not bugs yet)
- Schema v2 bump required when T-05 adds `lastSavedAt` to `TimerState`.
- Schema v2 bump required when T-08 adds `ambientEnabled` to `SoundSettings`.
- No `DEFAULT_TIMER_STATE` exported from `src/db.ts` — T-03/T-05 will need to define initial state somewhere.

## Recurring Issues to Watch
- None recorded yet.

## Detailed Notes
- [schema.md](./schema.md) — Dexie schema review for T-02
