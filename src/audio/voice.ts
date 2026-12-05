// The recorded narrator. Everything the app says was recorded ahead of time with a natural-sounding
// neural voice (tools/make_vo.py): whole phrases, plus every number in three intonations, so a prompt
// like "What is 47 plus 25?" is stitched from "What is" + "47" + "plus" + "25?". The clips live in a few
// bundle files (public/audio/vo) that are saved for offline play; a clip is cut out and decoded only
// when it is needed. Anything without a recording (like a kid's name) is read by the device's voice.
import { audioCtx, buses, decode, duckMusic } from './engine';
import { cheerKey, numKey, piecesFor, type Piece } from './phrases';

interface VoIndex { packs: string[]; clips: Record<string, [number, number, number, number]> }

const base = () => `${import.meta.env.BASE_URL}audio/vo/`;
let index: VoIndex | null = null;
let indexLoad: Promise<VoIndex | null> | null = null;

/** 32-bit FNV-1a, as 8 hex digits. The Python recorder uses the same function. */
export function fnv1a(s: string) {
  let h = 0x811c9dc5;
  for (const b of new TextEncoder().encode(s)) {
    h ^= b;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

export function loadVoiceIndex(): Promise<VoIndex | null> {
  if (index) return Promise.resolve(index);
  if (!indexLoad) {
    indexLoad = fetch(`${base()}index.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j: VoIndex | null) => (index = j && j.clips ? j : null))
      .catch(() => null)
      .finally(() => { if (!index) indexLoad = null; });
  }
  return indexLoad;
}

export const voiceIndexReady = () => index !== null;
const has = (key: string) => !!index && fnv1a(key) in index.clips;

/** Picks the recording for each piece: the excited version for cheers, and a nearby intonation for
 *  numbers when the exact one wasn't recorded. Returns null if something can't be said with recordings. */
export function planClips(text: string, cheer: boolean): Piece[] | null {
  if (!index) return null;
  const out: Piece[] = [];
  for (const p of piecesFor(text)) {
    let key = p.key;
    if (cheer && key.startsWith('s|') && has(cheerKey(p.text))) key = cheerKey(p.text);
    if (!has(key) && key.startsWith('n|')) {
      const [, n] = key.split('|');
      key = [numKey(Number(n), ''), numKey(Number(n), '?')].find(has) ?? key;
    }
    if (!has(key)) {
      if (import.meta.env.DEV) console.info('[voice] no recording for', JSON.stringify(key), 'in', JSON.stringify(text));
      return null;
    }
    out.push({ ...p, key });
  }
  return out.length ? out : null;
}

const packs = new Map<number, Promise<Blob | null>>();
function packBlob(i: number): Promise<Blob | null> {
  let p = packs.get(i);
  if (!p) {
    const url = base() + index!.packs[i];
    // Prefer the copy saved for offline play; fetch it otherwise.
    p = (typeof caches !== 'undefined' ? caches.match(url, { ignoreSearch: true }).catch(() => undefined) : Promise.resolve(undefined))
      .then((hit) => hit ?? fetch(url))
      .then((r) => (r && r.ok ? r.blob() : null))
      .catch(() => null)
      .then((b) => { if (!b) packs.delete(i); return b; });
    packs.set(i, p);
  }
  return p;
}

// A small cache of decoded clips (praise and common words come up again and again).
const decoded = new Map<string, AudioBuffer>();
async function clip(key: string): Promise<AudioBuffer | null> {
  const hit = decoded.get(key);
  if (hit) {
    decoded.delete(key);
    decoded.set(key, hit);
    return hit;
  }
  const c = audioCtx();
  const info = index?.clips[fnv1a(key)];
  if (!c || !info) return null;
  const blob = await packBlob(info[0]);
  if (!blob) return null;
  try {
    const buf = await decode(c, await blob.slice(info[1], info[1] + info[2]).arrayBuffer());
    decoded.set(key, buf);
    if (decoded.size > 300) decoded.delete(decoded.keys().next().value!);
    return buf;
  } catch {
    return null;
  }
}

let seq = 0;
let current: AudioBufferSourceNode[] = [];
let release: (() => void) | null = null;

export function stopRecorded() {
  seq++;
  for (const s of current) { try { s.stop(); } catch { /* not started */ } }
  current = [];
  release?.();
  release = null;
}

/** Plays the pieces back to back. Resolves true when it finished, false if interrupted or a clip failed. */
export async function playClips(pieces: Piece[], slow: boolean): Promise<boolean> {
  stopRecorded();
  const my = seq;
  const c = audioCtx();
  const b = buses();
  if (!c || !b) return false;
  const bufs = await Promise.all(pieces.map((p) => clip(p.key)));
  if (my !== seq) return false;
  if (bufs.some((x) => !x)) return false;
  if (c.state === 'suspended') await c.resume().catch(() => {});
  if (my !== seq) return false;
  const rate = slow ? 0.9 : 1;
  let t = c.currentTime + 0.04;
  const srcs: AudioBufferSourceNode[] = [];
  bufs.forEach((buf, i) => {
    const gap = pieces[i].gap * (slow ? 1.8 : 1);
    if (i > 0) t += Math.max(0, gap - 0.03);
    const s = c.createBufferSource();
    s.buffer = buf!;
    s.playbackRate.value = rate;
    s.connect(b.voice);
    s.start(t);
    t += buf!.duration / rate;
    srcs.push(s);
  });
  current = srcs;
  const unduck = duckMusic();
  release = unduck;
  return new Promise<boolean>((resolve) => {
    let done = false;
    const finish = (ok: boolean) => {
      if (done) return;
      done = true;
      if (my === seq) { current = []; release = null; }
      unduck();
      resolve(ok);
    };
    srcs[srcs.length - 1].onended = () => finish(my === seq);
    // Safety net in case onended never fires (app hidden, audio suspended).
    setTimeout(() => finish(my === seq), (t - c.currentTime + 1.5) * 1000);
  });
}
