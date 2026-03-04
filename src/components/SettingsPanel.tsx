import { createSignal, onMount } from "solid-js";
import {
  db,
  DEFAULT_SETTINGS,
  type AmbientTrack,
  type Settings,
  type SoundSettings,
  type TimerSettings,
} from "../db";
import "./SettingsPanel.css";

interface Props {
  onClose: () => void;
}

const AMBIENT_TRACKS: { value: AmbientTrack; label: string }[] = [
  { value: "none", label: "None" },
  { value: "rain", label: "Rain" },
  { value: "white-noise", label: "White Noise" },
];

export default function SettingsPanel(props: Props) {
  // --- Timer settings signals ---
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

  // --- Sound settings signals ---
  const [ambientTrack, setAmbientTrack] = createSignal<AmbientTrack>(
    DEFAULT_SETTINGS.sound.ambientTrack,
  );
  const [ambientVolume, setAmbientVolume] = createSignal(
    Math.round(DEFAULT_SETTINGS.sound.ambientVolume * 100),
  );
  const [alertEnabled, setAlertEnabled] = createSignal(
    DEFAULT_SETTINGS.sound.alertEnabled,
  );
  const [alertVolume, setAlertVolume] = createSignal(
    Math.round(DEFAULT_SETTINGS.sound.alertVolume * 100),
  );

  // Hold the full settings record so Save preserves unrelated fields.
  let existingSettings: Settings = DEFAULT_SETTINGS;

  onMount(async () => {
    const saved = await db.settings.get(1);
    if (saved) {
      existingSettings = saved;
      setFocusMinutes(saved.timer.focusMinutes);
      setShortBreakMinutes(saved.timer.shortBreakMinutes);
      setLongBreakMinutes(saved.timer.longBreakMinutes);
      setLongBreakInterval(saved.timer.longBreakInterval);
      setAmbientTrack(saved.sound.ambientTrack);
      setAmbientVolume(Math.round(saved.sound.ambientVolume * 100));
      setAlertEnabled(saved.sound.alertEnabled);
      setAlertVolume(Math.round(saved.sound.alertVolume * 100));
    }
  });

  async function handleSave(): Promise<void> {
    const timer: TimerSettings = {
      focusMinutes: focusMinutes(),
      shortBreakMinutes: shortBreakMinutes(),
      longBreakMinutes: longBreakMinutes(),
      longBreakInterval: longBreakInterval(),
    };
    const sound: SoundSettings = {
      ambientTrack: ambientTrack(),
      ambientVolume: ambientVolume() / 100,
      alertEnabled: alertEnabled(),
      alertVolume: alertVolume() / 100,
    };
    await db.settings.put({ ...existingSettings, id: 1, timer, sound });
    window.dispatchEvent(new CustomEvent("settings-updated", { detail: timer }));
    window.dispatchEvent(
      new CustomEvent("sound-settings-updated", { detail: sound }),
    );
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
        <h2 class="settings-title">Settings</h2>

        {/* Timer section */}
        <h3 class="settings-section-heading">Timer</h3>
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

        {/* Sound section */}
        <h3 class="settings-section-heading">Sound</h3>
        <div class="settings-fields">
          <label class="settings-label">
            Ambient
            <select
              class="settings-select"
              value={ambientTrack()}
              onChange={(e) => setAmbientTrack(e.currentTarget.value as AmbientTrack)}
            >
              {AMBIENT_TRACKS.map((t) => (
                <option value={t.value}>{t.label}</option>
              ))}
            </select>
          </label>

          <label class="settings-label">
            Ambient Volume
            <div class="settings-slider-row">
              <input
                class="settings-slider"
                type="range"
                min="0"
                max="100"
                value={ambientVolume()}
                onInput={(e) =>
                  setAmbientVolume(parseInt(e.currentTarget.value, 10))
                }
              />
              <span class="settings-slider-value">{ambientVolume()}</span>
            </div>
          </label>

          <label class="settings-label">
            Alert Sounds
            <input
              class="settings-checkbox"
              type="checkbox"
              checked={alertEnabled()}
              onChange={(e) => setAlertEnabled(e.currentTarget.checked)}
            />
          </label>

          <label class="settings-label settings-label-indent">
            Alert Volume
            <div class="settings-slider-row">
              <input
                class="settings-slider"
                type="range"
                min="0"
                max="100"
                value={alertVolume()}
                disabled={!alertEnabled()}
                onInput={(e) =>
                  setAlertVolume(parseInt(e.currentTarget.value, 10))
                }
              />
              <span class="settings-slider-value">{alertVolume()}</span>
            </div>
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
