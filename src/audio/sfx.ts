// Small synthesized sound effects, so the app needs no audio files and works offline.
import { getAudioSetting } from './settings';

let ctx: AudioContext | null = null;

export function audioContext() {
  return ctx;
}

export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', vol = 0.18, slideTo?: number) {
  if (!ctx || !getAudioSetting('sounds')) return;
  const t0 = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  tap: () => tone(660, 0, 0.06, 'triangle', 0.08),
  pop: () => { tone(500, 0, 0.12, 'sine', 0.25, 1400); },
  correct: () => { tone(784, 0.05, 0.12, 'triangle'); tone(1047, 0.15, 0.2, 'triangle'); },
  boop: () => tone(300, 0, 0.18, 'sine', 0.12, 220),
  coin: () => [0, 0.08, 0.16, 0.24, 0.32].forEach((t, i) => tone(988 + i * 120, t, 0.1, 'square', 0.05)),
  fanfare: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, i === 3 ? 0.45 : 0.14, 'triangle', 0.15)),
  levelUp: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, i * 0.09, i === 5 ? 0.6 : 0.12, 'triangle', 0.14)),
  sparkle: () => [1568, 1760, 2093, 2349, 2637].forEach((f, i) => tone(f, i * 0.05, 0.12, 'sine', 0.06)),
  shake: () => [0, 0.1, 0.2].forEach((t) => tone(180, t, 0.07, 'square', 0.05)),
  open: () => { tone(300, 0, 0.25, 'sawtooth', 0.05, 900); [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.2 + i * 0.07, 0.2, 'triangle', 0.12)); },
  combo: () => [880, 1109, 1319].forEach((f, i) => tone(f, i * 0.06, 0.1, 'square', 0.05)),
  /** A little "yay!": a rising slide-whistle, a chord stab and sparkles. */
  cheer: () => {
    tone(500, 0, 0.35, 'sine', 0.12, 1500);
    [523, 659, 784].forEach((f) => tone(f, 0.3, 0.35, 'sawtooth', 0.04));
    [1568, 2093, 2637, 3136].forEach((f, i) => tone(f, 0.35 + i * 0.05, 0.1, 'sine', 0.05));
  },
  whoosh: () => tone(200, 0, 0.3, 'sawtooth', 0.04, 1200),

  // ---- Space Chase ----
  /** A soft bonk when the ship bumps into something. */
  bump: () => { tone(180, 0, 0.2, 'square', 0.07, 70); tone(90, 0.02, 0.22, 'sine', 0.18, 50); },
  boost: () => { tone(90, 0, 0.45, 'sawtooth', 0.06, 420); tone(180, 0.05, 0.35, 'triangle', 0.05, 700); },
  /** Radar ping; `near` 0–1 raises the pitch as you get closer. */
  ping: (near = 0) => { tone(900 + near * 900, 0, 0.5, 'sine', 0.16); tone(1800 + near * 1200, 0.02, 0.25, 'sine', 0.04); },
  alarm: () => [0, 0.3].forEach((t) => { tone(880, t, 0.14, 'square', 0.05); tone(660, t + 0.14, 0.14, 'square', 0.05); }),
  shutter: () => { tone(2400, 0, 0.03, 'square', 0.07); tone(700, 0.04, 0.06, 'square', 0.06, 300); },
  bloop: () => { tone(260, 0, 0.16, 'sine', 0.18, 620); tone(520, 0.14, 0.14, 'sine', 0.12, 900); },
  /** The singing shell's little tune. */
  shell: () => [784, 988, 1175, 1568, 1319, 1175, 1568].forEach((f, i) => tone(f, i * 0.16, 0.34, 'sine', 0.09)),
  drill: () => { tone(70 + Math.random() * 40, 0, 0.09, 'sawtooth', 0.08, 45); tone(1400 + Math.random() * 400, 0, 0.04, 'square', 0.02); },
  splash: () => { tone(900, 0, 0.35, 'sine', 0.1, 150); [0.05, 0.12, 0.2].forEach((t) => tone(1200 + Math.random() * 800, t, 0.08, 'sine', 0.05, 2400)); },
  beep: () => tone(660, 0, 0.14, 'square', 0.06),
  go: () => { tone(990, 0, 0.3, 'square', 0.07); tone(1320, 0.05, 0.3, 'triangle', 0.08); },
  collect: () => { tone(1046, 0, 0.08, 'triangle', 0.1); tone(1568, 0.06, 0.14, 'triangle', 0.1); },
  zap: () => tone(1600, 0, 0.18, 'sawtooth', 0.04, 200),
};
