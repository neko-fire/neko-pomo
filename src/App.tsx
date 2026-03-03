import { createSignal, onMount, Show } from "solid-js";
import "./App.css";
import TimerCard from "./components/TimerCard";
import ResumeModal from "./components/ResumeModal";
import { initPersistence } from "./store/persistence";
import { restoreState } from "./store/timer";
import { db, type TimerState } from "./db";

function App() {
  const [savedState, setSavedState] = createSignal<TimerState | null>(null);

  onMount(async () => {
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
      <TimerCard />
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
