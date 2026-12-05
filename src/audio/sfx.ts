// Sound effects: short clips made from real instrument samples and shaped noise (tools/sfx/make_sfx.py),
// played through Web Audio with a little pitch variety so repeated sounds never feel robotic.
import { audioCtx, bufferNow, buses, loadBuffer, onUnlock } from './engine';
import { getAudioSetting } from './settings';

export { unlockAudio, audioCtx as audioContext } from './engine';

export const SFX_NAMES = [
  'tap', 'pop', 'correct', 'boop', 'coin', 'fanfare', 'levelup', 'sparkle', 'shake', 'open', 'combo', 'cheer',
  'whoosh', 'select', 'card', 'wrong', 'hop', 'star',
] as const;
export type SfxName = (typeof SFX_NAMES)[number];

const url = (n: SfxName) => `${import.meta.env.BASE_URL}audio/sfx/${n}.mp3`;

onUnlock(() => SFX_NAMES.forEach((n) => void loadBuffer(url(n))));

const lastAt = new Map<SfxName, number>();
/** Plays a sound. `rate` changes pitch; `jitter` adds a random pitch wobble; `gain` is 0–1+. */
export function play(name: SfxName, { rate = 1, jitter = 0, gain = 1, delay = 0 }: { rate?: number; jitter?: number; gain?: number; delay?: number } = {}) {
  if (!getAudioSetting('sounds')) return;
  const c = audioCtx();
  const b = buses();
  if (!c || !b || c.state !== 'running') return;
  // The same sound fired twice in one moment just doubles the volume.
  const now = performance.now();
  if (now - (lastAt.get(name) ?? -1e9) < 35) return;
  lastAt.set(name, now);
  const buf = bufferNow(url(name));
  if (!buf) return;
  const src = c.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * jitter);
  const g = c.createGain();
  g.gain.value = gain;
  src.connect(g).connect(b.sfx);
  src.start(c.currentTime + delay);
}

export const sfx = {
  tap: () => play('tap', { jitter: 0.04, gain: 0.7 }),
  pop: () => play('pop', { jitter: 0.1 }),
  correct: () => play('correct'),
  boop: () => play('wrong', { gain: 0.8 }),
  coin: () => play('coin', { jitter: 0.05 }),
  fanfare: () => play('fanfare'),
  levelUp: () => play('levelup'),
  sparkle: () => play('sparkle', { jitter: 0.05 }),
  shake: () => play('shake', { jitter: 0.06 }),
  open: () => play('open'),
  combo: () => play('combo'),
  cheer: () => play('cheer'),
  whoosh: () => play('whoosh', { jitter: 0.08 }),
  select: () => play('select', { jitter: 0.03 }),
  card: () => play('card', { jitter: 0.04, gain: 0.8 }),
  hop: () => play('hop', { jitter: 0.06 }),
  star: (i = 0) => play('star', { rate: 1 + i * 0.12 }),
};
