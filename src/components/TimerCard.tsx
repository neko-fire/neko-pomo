import { createEffect, createMemo, createSignal, Show } from "solid-js";
import type { SessionMode } from "../db";
import {
  mode,
  remainingSeconds,
  running,
  sessionCount,
  durationSeconds,
  start,
  pause,
  resume,
  skip,
  switchMode,
} from "../store/timer";
import "./TimerCard.css";

const runningModules = import.meta.glob<{ default: string }>(
  "../assets/images/running/*",
  { eager: true }
);
const pausedModules = import.meta.glob<{ default: string }>(
  "../assets/images/pause/*",
  { eager: true }
);
const runningImages = Object.values(runningModules).map((m) => m.default);
const pausedImages = Object.values(pausedModules).map((m) => m.default);

const TABS: { label: string; value: SessionMode }[] = [
  { label: "Pomodoro", value: "focus" },
  { label: "Short Break", value: "short" },
  { label: "Long Break", value: "long" },
];

const MODE_LABELS: Record<SessionMode, string> = {
  focus: "Pomodoro",
  short: "Short Break",
  long: "Long Break",
};

export default function TimerCard() {
  const [pendingMode, setPendingMode] = createSignal<SessionMode | null>(null);
  const [gifIndex, setGifIndex] = createSignal(
    Math.floor(Math.random() * Math.max(runningImages.length, 1))
  );

  const currentImage = createMemo(() => {
    if (running()) return runningImages[gifIndex() % runningImages.length] ?? null;
    if (remainingSeconds() < durationSeconds()) return pausedImages[gifIndex() % pausedImages.length] ?? null;
    return null;
  });

  function cycleGif(): void {
    const pool = running() ? runningImages : pausedImages;
    if (pool.length <= 1) return;
    setGifIndex((i) => {
      let next: number;
      do { next = Math.floor(Math.random() * pool.length); } while (next === i % pool.length);
      return next;
    });
  }

  createEffect(() => {
    running();
    const pool = running() ? runningImages : pausedImages;
    if (pool.length > 0) setGifIndex(Math.floor(Math.random() * pool.length));
  });

  const formattedTime = createMemo(() => {
    const total = remainingSeconds();
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  });

  function handleTabClick(m: SessionMode): void {
    if (m === mode()) return;
    if (running()) {
      setPendingMode(m);
      return;
    }
    switchMode(m);
  }

  function confirmSwitch(): void {
    const target = pendingMode();
    if (target === null) return;
    setPendingMode(null);
    switchMode(target);
    start();
  }

  function cancelSwitch(): void {
    setPendingMode(null);
  }

  function handlePrimaryClick(): void {
    if (running()) {
      pause();
    } else if (remainingSeconds() > 0 && remainingSeconds() < durationSeconds()) {
      // Timer was paused mid-countdown -- resume
      resume();
    } else {
      start();
    }
  }

  return (
    <div class="timer-card">
      <div class="mode-tabs">
        {TABS.map((tab) => (
          <button
            class={`mode-tab${mode() === tab.value ? " active" : ""}`}
            onClick={() => handleTabClick(tab.value)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <Show when={pendingMode()}>
        {(target) => (
          <div class="mode-switch-warning">
            <p class="mode-switch-warning-text">
              A timer is already running. Switch to {MODE_LABELS[target()]}
              {" "}and stop it?
            </p>
            <div class="mode-switch-warning-actions">
              <button class="mode-switch-cancel-btn" onClick={cancelSwitch}>
                Cancel
              </button>
              <button class="mode-switch-confirm-btn" onClick={confirmSwitch}>
                Stop &amp; Switch
              </button>
            </div>
          </div>
        )}
      </Show>

      <div class="countdown">{formattedTime()}</div>

      <div class="btn-row">
        <Show when={currentImage()}>
          {(src) => <img src={src()} class="timer-gif" onClick={cycleGif} alt="" />}
        </Show>
        <button class="primary-btn" onClick={handlePrimaryClick}>
          {running() ? "PAUSE" : "START"}
        </button>
        <Show when={currentImage()}>
          {(src) => <img src={src()} class="timer-gif" onClick={cycleGif} alt="" />}
        </Show>
      </div>

      <div class="bottom-row">
        <span class="session-label">Session #{sessionCount() + 1}</span>
        <button class="skip-btn" onClick={() => skip()}>
          &#x23ED; Skip
        </button>
      </div>
    </div>
  );
}

