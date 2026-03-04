import { createSignal, onCleanup, onMount, Show } from "solid-js";
import "./App.css";
import TimerCard from "./components/TimerCard";
import HistoryView from "./components/HistoryView";
import ResumeModal from "./components/ResumeModal";
import SettingsPanel from "./components/SettingsPanel";
import { initPersistence } from "./store/persistence";
import {
  cyclePosition,
  restoreState,
  setOnSessionComplete,
  setOnTimerStart,
  setOnTimerResume,
  setOnTimerStop,
  setSettingsGetter,
} from "./store/timer";
import {
  playAlert,
  playAmbient,
  setAudioSettingsGetter,
  stopAmbient,
  syncAmbientVolume,
} from "./store/audio";
import {
  ensureNotificationPermission,
  notifySessionComplete,
} from "./store/notifications";
import {
  db,
  DEFAULT_SETTINGS,
  type SessionMode,
  type SoundSettings,
  type TimerSettings,
  type TimerState,
} from "./db";

type View = "timer" | "history";

function App() {
  const [savedState, setSavedState] = createSignal<TimerState | null>(null);
  const [view, setView] = createSignal<View>("timer");
  const [showSettings, setShowSettings] = createSignal(false);

  // Mutable settings references shared with store getter closures.
  let currentTimerSettings: TimerSettings = DEFAULT_SETTINGS.timer;
  let currentSoundSettings: SoundSettings = DEFAULT_SETTINGS.sound;

  setSettingsGetter(() => currentTimerSettings);
  setAudioSettingsGetter(() => currentSoundSettings);

  // Wire audio callbacks to timer actions.
  setOnTimerStart(() => {
    playAlert("start");
    playAmbient();
  });
  setOnTimerResume(() => {
    playAmbient();
  });
  setOnTimerStop(() => {
    stopAmbient();
  });

  // Register settings listeners synchronously so onCleanup can remove them.
  function onTimerSettingsUpdated(e: Event): void {
    currentTimerSettings = (e as CustomEvent<TimerSettings>).detail;
  }
  function onSoundSettingsUpdated(e: Event): void {
    currentSoundSettings = (e as CustomEvent<SoundSettings>).detail;
    syncAmbientVolume(); // apply volume change live if ambient is playing
  }
  window.addEventListener("settings-updated", onTimerSettingsUpdated);
  window.addEventListener("sound-settings-updated", onSoundSettingsUpdated);
  onCleanup(() => {
    window.removeEventListener("settings-updated", onTimerSettingsUpdated);
    window.removeEventListener("sound-settings-updated", onSoundSettingsUpdated);
  });

  onMount(async () => {
    setOnSessionComplete(({ mode, durationSeconds }) => {
      const endedAt = new Date().toISOString();
      const startedAt = new Date(
        Date.now() - durationSeconds * 1000,
      ).toISOString();
      db.sessions
        .add({ mode, startedAt, endedAt, durationSeconds, completed: true })
        .catch(console.error);
      stopAmbient();
      playAlert("end");

      // Determine the next mode (mirrors advanceCycle logic in timer.ts).
      let nextMode: SessionMode;
      if (mode === "focus") {
        nextMode =
          cyclePosition() >= currentTimerSettings.longBreakInterval - 1
            ? "long"
            : "short";
      } else {
        nextMode = "focus";
      }

      ensureNotificationPermission();
      notifySessionComplete(mode, nextMode);
    });

    // Load persisted settings before restoring timer state.
    try {
      const saved = await db.settings.get(1);
      if (saved) {
        currentTimerSettings = saved.timer;
        currentSoundSettings = saved.sound;
      }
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
