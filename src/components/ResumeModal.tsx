import type { TimerState } from "../db";
import "./ResumeModal.css";

const MODE_LABELS: Record<string, string> = {
  focus: "focus",
  short: "short break",
  long: "long break",
};

interface Props {
  saved: TimerState;
  onResume: () => void;
  onFresh: () => void;
}

export default function ResumeModal(props: Props) {
  const mins = () => Math.floor(props.saved.remainingSeconds / 60);
  const secs = () => props.saved.remainingSeconds % 60;
  const timeStr = () =>
    `${String(mins()).padStart(2, "0")}:${String(secs()).padStart(2, "0")}`;
  const modeLabel = () => MODE_LABELS[props.saved.mode] ?? props.saved.mode;

  return (
    <div class="resume-overlay">
      <div class="resume-card">
        <h2 class="resume-title">Resume your session?</h2>
        <p class="resume-body">
          You have a {modeLabel()} session with {timeStr()} remaining.
        </p>
        <div class="resume-actions">
          <button class="resume-btn primary" onClick={() => props.onResume()}>
            Resume
          </button>
          <button class="resume-btn ghost" onClick={() => props.onFresh()}>
            Start Fresh
          </button>
        </div>
      </div>
    </div>
  );
}
