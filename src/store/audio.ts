import { DEFAULT_SETTINGS, type SoundSettings, type AmbientTrack } from "../db";

// --- Settings accessor ---

let getSettings: () => SoundSettings = () => DEFAULT_SETTINGS.sound;

export function setAudioSettingsGetter(fn: () => SoundSettings): void {
  getSettings = fn;
}

// --- AudioContext ---

let ctx: AudioContext | null = null;

function getCtx(): AudioContext {
  if (!ctx) ctx = new AudioContext();
  return ctx;
}

// --- Ambient playback ---

let ambientSource: AudioBufferSourceNode | null = null;
let ambientGain: GainNode | null = null;

/** Fill a mono AudioBuffer with brown noise (sounds like gentle rain). */
function makeBrownNoiseBuffer(audioCtx: AudioContext): AudioBuffer {
  const sampleRate = audioCtx.sampleRate;
  const seconds = 5;
  const buf = audioCtx.createBuffer(1, sampleRate * seconds, sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  // Prime the accumulator for one full buffer length so `last` converges to its
  // ergodic distribution before we write the actual samples. This ensures the
  // final sample is statistically compatible with the initial sample, avoiding
  // an audible click at the loop boundary.
  for (let i = 0; i < data.length; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
  }
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.5;
  }
  return buf;
}

/** Fill a mono AudioBuffer with white noise. */
function makeWhiteNoiseBuffer(audioCtx: AudioContext): AudioBuffer {
  const sampleRate = audioCtx.sampleRate;
  const seconds = 3;
  const buf = audioCtx.createBuffer(1, sampleRate * seconds, sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buf;
}

export function playAmbient(): void {
  stopAmbient();
  const settings = getSettings();
  if (settings.ambientTrack === "none") return;

  const audioCtx = getCtx();
  if (audioCtx.state === "suspended") void audioCtx.resume();

  const bufferMap: Record<AmbientTrack, (ctx: AudioContext) => AudioBuffer> = {
    none: makeWhiteNoiseBuffer, // unreachable: "none" exits above
    rain: makeBrownNoiseBuffer,
    "white-noise": makeWhiteNoiseBuffer,
  };
  const buffer = bufferMap[settings.ambientTrack](audioCtx);

  ambientGain = audioCtx.createGain();
  ambientGain.gain.value = settings.ambientVolume;
  ambientGain.connect(audioCtx.destination);

  ambientSource = audioCtx.createBufferSource();
  ambientSource.buffer = buffer;
  ambientSource.loop = true;
  ambientSource.connect(ambientGain);
  ambientSource.start();
}

export function stopAmbient(): void {
  if (ambientSource) {
    try {
      ambientSource.stop();
    } catch {
      // already stopped
    }
    ambientSource.disconnect();
    ambientSource = null;
  }
  if (ambientGain) {
    ambientGain.disconnect();
    ambientGain = null;
  }
}

/** Call after settings change to update volume without restarting the loop. */
export function syncAmbientVolume(): void {
  if (ambientGain) {
    ambientGain.gain.value = getSettings().ambientVolume;
  }
}

// --- Chime alerts ---

/**
 * Play a two-note chime.
 * 'start' → ascending (C5 → E5), 'end' → descending (E5 → C5).
 */
export function playAlert(event: "start" | "end"): void {
  const settings = getSettings();
  if (!settings.alertEnabled) return;

  const audioCtx = getCtx();
  if (audioCtx.state === "suspended") void audioCtx.resume();

  const now = audioCtx.currentTime;
  const vol = settings.alertVolume * 0.4; // scale so it's not blasting
  const notes = event === "start" ? [523.25, 659.25] : [659.25, 523.25];

  notes.forEach((freq, i) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    const t = now + i * 0.28;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);

    osc.start(t);
    osc.stop(t + 0.9);
  });
}
