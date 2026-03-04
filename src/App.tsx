import { createSignal, onMount, Show } from "solid-js";
import "./App.css";
import TimerCard from "./components/TimerCard";
import HistoryView from "./components/HistoryView";
import ResumeModal from "./components/ResumeModal";
import { initPersistence } from "./store/persistence";
import { restoreState, setOnSessionComplete } from "./store/timer";
import { db, type TimerState } from "./db";

type View = "timer" | "history";

function App() {
  const [savedState, setSavedState] = createSignal<TimerState | null>(null);
  const [view, setView] = createSignal<View>("timer");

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
    </>
  );
}

export default App;
