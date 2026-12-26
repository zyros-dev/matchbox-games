/** Sound and touch feedback. Sounds are made here, so there are no audio files to load. */
let audio: AudioContext | null = null;
let noise: AudioBuffer | null = null;
let quiet = false;

export function setQuiet(value: boolean): void {
  quiet = value;
}

export function buzz(ms: number): void {
  // iPhone browsers have no vibration, so this only reaches Android.
  if ('vibrate' in navigator) navigator.vibrate(ms);
}

function context(): AudioContext | null {
  if (quiet) return null;
  try {
    audio ??= new AudioContext();
    if (audio.state !== 'running') void audio.resume();
    return audio;
  } catch {
    return null;
  }
}

export interface Tone {
  readonly from: number;
  readonly to?: number;
  readonly length: number;
  readonly loud?: number;
  readonly wait?: number;
  readonly wave?: OscillatorType;
}

/** Building block for a game's own sounds. Keep them short and quiet. */
export function tone({ from, to = from, length, loud = 0.1, wait = 0, wave = 'sine' }: Tone): void {
  const c = context();
  if (!c) return;
  const start = c.currentTime + wait;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = wave;
  osc.frequency.setValueAtTime(from, start);
  osc.frequency.exponentialRampToValueAtTime(to, start + length);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(loud, start + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(gain).connect(c.destination);
  osc.start(start);
  osc.stop(start + length);
}

/** Filtered noise: water, sliding, paper. */
export function rush(length: number, from: number, to: number, loud: number, wait = 0): void {
  const c = context();
  if (!c) return;
  if (!noise) {
    noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const start = c.currentTime + wait;
  const source = c.createBufferSource();
  const filter = c.createBiquadFilter();
  const gain = c.createGain();
  source.buffer = noise;
  source.loop = true;
  filter.type = 'bandpass';
  filter.Q.value = 5;
  filter.frequency.setValueAtTime(from, start);
  filter.frequency.exponentialRampToValueAtTime(to, start + length);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(loud, start + 0.05);
  gain.gain.setValueAtTime(loud, start + length - 0.05);
  gain.gain.linearRampToValueAtTime(0.0001, start + length);
  source.connect(filter).connect(gain).connect(c.destination);
  source.start(start);
  source.stop(start + length);
}

const SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760] as const;

export const sound = {
  tick: () => {
    tone({ from: 420, to: 300, length: 0.06, loud: 0.07, wave: 'triangle' });
  },
  pick: () => {
    tone({ from: 1318, length: 0.16, loud: 0.05 });
    tone({ from: 2790, length: 0.09, loud: 0.025 });
  },
  drop: () => {
    tone({ from: 988, length: 0.12, loud: 0.045 });
  },
  no: () => {
    tone({ from: 190, to: 140, length: 0.12, loud: 0.12, wave: 'triangle' });
  },
  /** The pitch rises as the bottle fills, like a real one. */
  pour: (seconds: number, fill: number) => {
    rush(seconds, 480 + fill * 260, 760 + fill * 420, 0.32, 0.18);
  },
  /** Each bottle finished on a level sounds one note higher. */
  cork: (nth: number) => {
    tone({ from: 640, to: 170, length: 0.09, loud: 0.2 });
    const base = SCALE[Math.min(nth, SCALE.length - 1)] ?? 523;
    [1, 1.25, 1.5].forEach((ratio, i) => {
      tone({ from: base * ratio, length: 0.42, loud: 0.06, wait: 0.08 + i * 0.06 });
    });
  },
  /** Something heavy lands in its place. */
  place: () => {
    tone({ from: 320, to: 130, length: 0.09, loud: 0.2 });
    tone({ from: 900, to: 500, length: 0.04, loud: 0.05, wave: 'triangle' });
  },
  slide: (seconds = 0.16) => {
    rush(Math.max(seconds, 0.12), 380, 620, 0.16);
  },
  /** One note of a rising scale, for the nth step of something. */
  note: (nth: number) => {
    const from = SCALE[Math.min(nth, SCALE.length - 1)] ?? 523;
    tone({ from, length: 0.22, loud: 0.07 });
    tone({ from: from * 2, length: 0.12, loud: 0.02 });
  },
  lose: () => {
    tone({ from: 392, to: 330, length: 0.25, loud: 0.08 });
    tone({ from: 262, to: 196, length: 0.4, loud: 0.09, wait: 0.2 });
  },
  /** Two notes slide into one. */
  mix: () => {
    tone({ from: 440, to: 660, length: 0.32, loud: 0.07 });
    tone({ from: 880, to: 660, length: 0.32, loud: 0.05 });
    tone({ from: 1320, length: 0.3, loud: 0.03, wait: 0.22 });
  },
  unlock: () => {
    tone({ from: 1900, length: 0.05, loud: 0.06, wait: 0.12, wave: 'triangle' });
    tone({ from: 760, to: 210, length: 0.1, loud: 0.16, wait: 0.2 });
    tone({ from: 1175, length: 0.35, loud: 0.05, wait: 0.26 });
  },
  win: () => {
    [523, 659, 784, 1047, 1319].forEach((from, i) => {
      tone({ from, length: 0.7, loud: 0.075, wait: 0.1 + i * 0.09 });
      tone({ from: from * 2, length: 0.3, loud: 0.018, wait: 0.1 + i * 0.09 });
    });
  },
} as const;
