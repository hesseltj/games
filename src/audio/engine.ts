// One Web Audio graph for the whole app: music (which ducks under the voice), sound effects and the
// narrator, each on its own bus, through a gentle limiter so stacked sounds never clip on small speakers.
// Browsers only allow sound after a tap, so unlockAudio() runs on the first touch.
let ctx: AudioContext | null = null;
let bus: { master: GainNode; music: GainNode; duck: GainNode; sfx: GainNode; voice: GainNode } | null = null;
const unlockListeners = new Set<() => void>();
let unlocked = false;

export function audioCtx(): AudioContext | null {
  if (ctx) return ctx;
  if (typeof window === 'undefined') return null;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  try {
    ctx = new AC({ latencyHint: 'interactive' });
  } catch {
    return null;
  }
  const master = ctx.createGain();
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -6;
  limiter.knee.value = 6;
  limiter.ratio.value = 8;
  limiter.attack.value = 0.003;
  limiter.release.value = 0.2;
  master.connect(limiter).connect(ctx.destination);
  const duck = ctx.createGain();
  const music = ctx.createGain();
  music.gain.value = 0.8;
  music.connect(duck).connect(master);
  const sfx = ctx.createGain();
  sfx.gain.value = 0.85;
  sfx.connect(master);
  const voice = ctx.createGain();
  voice.gain.value = 1.1;
  voice.connect(master);
  bus = { master, music, duck, sfx, voice };
  return ctx;
}

export function buses() {
  audioCtx();
  return bus;
}

let duckCount = 0;
/** Lowers the music while the narrator talks. Call the returned function when they stop. */
export function duckMusic(): () => void {
  const c = audioCtx();
  if (!c || !bus) return () => {};
  duckCount++;
  bus.duck.gain.setTargetAtTime(0.3, c.currentTime, 0.06);
  let done = false;
  return () => {
    if (done || !ctx || !bus) return;
    done = true;
    duckCount = Math.max(0, duckCount - 1);
    if (duckCount === 0) bus.duck.gain.setTargetAtTime(1, ctx.currentTime + 0.15, 0.4);
  };
}

export const isUnlocked = () => unlocked;
export function onUnlock(fn: () => void) {
  if (unlocked) fn();
  else unlockListeners.add(fn);
}

/** Call from a user gesture. Safe to call many times. */
export function unlockAudio() {
  const c = audioCtx();
  if (!c) return;
  if (c.state === 'suspended') void c.resume().catch(() => {});
  if (unlocked) return;
  // iOS needs a sound started inside the gesture.
  const b = c.createBuffer(1, 1, 22050);
  const s = c.createBufferSource();
  s.buffer = b;
  s.connect(c.destination);
  s.start(0);
  unlocked = true;
  unlockListeners.forEach((fn) => fn());
  unlockListeners.clear();
}

/** Decodes audio bytes; works with both the promise and the older callback form (old iOS Safari). */
export function decode(c: AudioContext, data: ArrayBuffer): Promise<AudioBuffer> {
  return new Promise((resolve, reject) => {
    const p = c.decodeAudioData(data, resolve, reject);
    if (p && typeof p.then === 'function') p.then(resolve, reject);
  });
}

const buffers = new Map<string, Promise<AudioBuffer | null>>();
const ready = new Map<string, AudioBuffer>();
/** Fetches and decodes a sound file once; later calls share the result. Missing files resolve to null. */
export function loadBuffer(url: string): Promise<AudioBuffer | null> {
  let p = buffers.get(url);
  if (!p) {
    const c = audioCtx();
    p = !c ? Promise.resolve(null) : fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((a) => decode(c, a))
      .then((b) => { ready.set(url, b); return b; })
      .catch(() => { buffers.delete(url); return null; });
    buffers.set(url, p);
  }
  return p;
}
/** Already decoded, or null (and starts loading it). */
export function bufferNow(url: string): AudioBuffer | null {
  const b = ready.get(url);
  if (b) return b;
  void loadBuffer(url);
  return null;
}
export function forgetBuffer(url: string) { buffers.delete(url); ready.delete(url); }

// Pause everything when the app is hidden, like a native app.
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) void ctx.suspend().catch(() => {});
    else if (unlocked) void ctx.resume().catch(() => {});
  });
}
