import { createSignal, onMount } from "solid-js";
import { db, DEFAULT_SETTINGS, type Settings, type TimerSettings } from "../db";
import "./SettingsPanel.css";

interface Props {
  onClose: () => void;
}

export default function SettingsPanel(props: Props) {
  const [focusMinutes, setFocusMinutes] = createSignal(
    DEFAULT_SETTINGS.timer.focusMinutes,
  );
  const [shortBreakMinutes, setShortBreakMinutes] = createSignal(
    DEFAULT_SETTINGS.timer.shortBreakMinutes,
  );
  const [longBreakMinutes, setLongBreakMinutes] = createSignal(
    DEFAULT_SETTINGS.timer.longBreakMinutes,
  );
  const [longBreakInterval, setLongBreakInterval] = createSignal(
    DEFAULT_SETTINGS.timer.longBreakInterval,
  );

  // Hold the full settings record so handleSave preserves fields we don't edit (e.g. sound).
  let existingSettings: Settings = DEFAULT_SETTINGS;

  onMount(async () => {
    const saved = await db.settings.get(1);
    if (saved) {
      existingSettings = saved;
      setFocusMinutes(saved.timer.focusMinutes);
      setShortBreakMinutes(saved.timer.shortBreakMinutes);
      setLongBreakMinutes(saved.timer.longBreakMinutes);
      setLongBreakInterval(saved.timer.longBreakInterval);
    }
  });

  async function handleSave(): Promise<void> {
    const timer: TimerSettings = {
      focusMinutes: focusMinutes(),
      shortBreakMinutes: shortBreakMinutes(),
      longBreakMinutes: longBreakMinutes(),
      longBreakInterval: longBreakInterval(),
    };
    // Spread existing record to preserve fields we don't manage here (e.g. sound).
    await db.settings.put({ ...existingSettings, id: 1, timer });
    window.dispatchEvent(new CustomEvent("settings-updated", { detail: timer }));
    props.onClose();
  }

  function handleCancel(): void {
    props.onClose();
  }

  function clampInput(
    value: string,
    min: number,
    max: number,
    setter: (v: number) => void,
  ): void {
    const n = parseInt(value, 10);
    if (!isNaN(n)) setter(Math.min(max, Math.max(min, n)));
  }

  return (
    <div class="settings-overlay" onClick={handleCancel}>
      <div class="settings-panel" onClick={(e) => e.stopPropagation()}>
        <h2 class="settings-title">Timer Settings</h2>

        <div class="settings-fields">
          <label class="settings-label">
            Focus (min)
            <input
              class="settings-input"
              type="number"
              min="1"
              max="60"
              value={focusMinutes()}
              onInput={(e) =>
                clampInput(e.currentTarget.value, 1, 60, setFocusMinutes)
              }
            />
          </label>

          <label class="settings-label">
            Short Break (min)
            <input
              class="settings-input"
              type="number"
              min="1"
              max="30"
              value={shortBreakMinutes()}
              onInput={(e) =>
                clampInput(e.currentTarget.value, 1, 30, setShortBreakMinutes)
              }
            />
          </label>

          <label class="settings-label">
            Long Break (min)
            <input
              class="settings-input"
              type="number"
              min="1"
              max="60"
              value={longBreakMinutes()}
              onInput={(e) =>
                clampInput(e.currentTarget.value, 1, 60, setLongBreakMinutes)
              }
            />
          </label>

          <label class="settings-label">
            Long Break Interval (sessions)
            <input
              class="settings-input"
              type="number"
              min="1"
              max="10"
              value={longBreakInterval()}
              onInput={(e) =>
                clampInput(e.currentTarget.value, 1, 10, setLongBreakInterval)
              }
            />
          </label>
        </div>

        <div class="settings-actions">
          <button class="settings-cancel-btn" onClick={handleCancel}>
            Cancel
          </button>
          <button class="settings-save-btn" onClick={handleSave}>
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
