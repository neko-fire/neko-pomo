import { createSignal, onCleanup, onMount, Show } from "solid-js";
import "./App.css";
import TimerCard from "./components/TimerCard";
import HistoryView from "./components/HistoryView";
import ResumeModal from "./components/ResumeModal";
import SettingsPanel from "./components/SettingsPanel";
import { initPersistence } from "./store/persistence";
import { restoreState, setOnSessionComplete, setSettingsGetter } from "./store/timer";
import { db, DEFAULT_SETTINGS, type TimerSettings, type TimerState } from "./db";

type View = "timer" | "history";

function App() {
  const [savedState, setSavedState] = createSignal<TimerState | null>(null);
  const [view, setView] = createSignal<View>("timer");
  const [showSettings, setShowSettings] = createSignal(false);

  // Mutable variable shared between the getter closure and the event handler.
  let currentTimerSettings: TimerSettings = DEFAULT_SETTINGS.timer;
  setSettingsGetter(() => currentTimerSettings);

  // Register settings listener synchronously so onCleanup can remove it.
  function onSettingsUpdated(e: Event): void {
    currentTimerSettings = (e as CustomEvent<TimerSettings>).detail;
  }
  window.addEventListener("settings-updated", onSettingsUpdated);
  onCleanup(() => window.removeEventListener("settings-updated", onSettingsUpdated));

  onMount(async () => {
    setOnSessionComplete(({ mode, durationSeconds }) => {
      const endedAt = new Date().toISOString();
      const startedAt = new Date(
        Date.now() - durationSeconds * 1000,
      ).toISOString();
      db.sessions
        .add({ mode, startedAt, endedAt, durationSeconds, completed: true })
        .catch(console.error);
    });

    // Load persisted settings and wire to timer store before restoring state.
    try {
      const saved = await db.settings.get(1);
      if (saved) currentTimerSettings = saved.timer;
    } catch {
      // Fall back to defaults if IndexedDB is unavailable.
    }

    const mid = await initPersistence();
    if (mid) setSavedState(mid);
  });

  function handleResume(): void {
    const s = savedState();
    if (s) restoreState(s);
    setSavedState(null);
  }

  function handleFresh(): void {
    setSavedState(null);
    db.timerState.delete(1).catch(console.error);
  }

  return (
    <>
      <nav class="app-nav">
        <button
          class={`nav-tab${view() === "timer" ? " active" : ""}`}
          onClick={() => setView("timer")}
        >
          Timer
        </button>
        <button
          class={`nav-tab${view() === "history" ? " active" : ""}`}
          onClick={() => setView("history")}
        >
          History
        </button>
        <button
          class="nav-tab nav-tab-icon"
          title="Settings"
          aria-label="Open settings"
          onClick={() => setShowSettings(true)}
        >
          &#9881;
        </button>
      </nav>
      <Show when={view() === "timer"}>
        <TimerCard />
      </Show>
      <Show when={view() === "history"}>
        <HistoryView />
      </Show>
      <Show when={savedState()}>
        {(s) => (
          <ResumeModal
            saved={s()}
            onResume={handleResume}
            onFresh={handleFresh}
          />
        )}
      </Show>
      <Show when={showSettings()}>
        <SettingsPanel onClose={() => setShowSettings(false)} />
      </Show>
    </>
  );
}

export default App;
