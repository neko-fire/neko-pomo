import { createMemo } from "solid-js";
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

const TABS: { label: string; value: SessionMode }[] = [
  { label: "Pomodoro", value: "focus" },
  { label: "Short Break", value: "short" },
  { label: "Long Break", value: "long" },
];

export default function TimerCard() {
  const formattedTime = createMemo(() => {
    const total = remainingSeconds();
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  });

  function handleTabClick(m: SessionMode): void {
    if (m === mode()) return;
    switchMode(m);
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

      <div class="countdown">{formattedTime()}</div>

      <button class="primary-btn" onClick={handlePrimaryClick}>
        {running() ? "PAUSE" : "START"}
      </button>

      <div class="bottom-row">
        <span class="session-label">Session #{sessionCount() + 1}</span>
        <button class="skip-btn" onClick={() => skip()}>
          &#x23ED; Skip
        </button>
      </div>
    </div>
  );
}

