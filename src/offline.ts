// Offline play. The service worker saves the whole app the first time it opens: code, pictures, music,
// sounds and every narrator recording (about 45 MB). This tracks how far that has got, so the first
// screen and the Grown-ups page can say when a tablet is ready to play without internet.
import { useSyncExternalStore } from 'react';
import { registerSW } from 'virtual:pwa-register';
import { MUSIC_FILES } from './audio/music';
import { SFX_NAMES } from './audio/sfx';
import vo from './audio/vo-packs.json';

export type OfflineStatus = 'saving' | 'ready' | 'unavailable';
export interface OfflineState { status: OfflineStatus; percent: number; justFinished: boolean; protectedStorage: boolean }

// Each kind of file counts for about its size in KB, so the progress bar moves at an even pace.
const WEIGHT = { vo: vo.bytes ? vo.bytes / vo.packs.length / 1024 : 2000, music: 620, sfx: 14, img: 7 };
const TOTAL = vo.packs.length * WEIGHT.vo + MUSIC_FILES.length * WEIGHT.music + SFX_NAMES.length * WEIGHT.sfx + __OBJ_PICTURES__ * WEIGHT.img;

let state: OfflineState = { status: 'unavailable', percent: 0, justFinished: false, protectedStorage: false };
const listeners = new Set<() => void>();
function set(next: Partial<OfflineState>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

/** How much of the sound the service worker has saved so far (weighted). */
async function savedWeight(): Promise<number> {
  let n = 0;
  for (const name of await caches.keys()) {
    if (!name.includes('precache')) continue;
    for (const r of await (await caches.open(name)).keys()) {
      const path = new URL(r.url).pathname;
      if (path.includes('/audio/vo/') && path.endsWith('.bin')) n += WEIGHT.vo;
      else if (path.includes('/audio/music/')) n += WEIGHT.music;
      else if (path.includes('/audio/sfx/')) n += WEIGHT.sfx;
      else if (path.includes('/img/obj/')) n += WEIGHT.img;
    }
  }
  return n;
}

let timer: ReturnType<typeof setTimeout> | undefined;
let noWorker = 0;
async function check(firstLook: boolean) {
  clearTimeout(timer);
  let saved = 0;
  try {
    saved = await savedWeight();
  } catch {
    set({ status: 'unavailable' }); // storage is blocked (private browsing): it just plays online
    return;
  }
  // A service worker becomes active only once every file is saved. (While an update downloads, the
  // active one still has the previous version saved, so the app keeps working offline.)
  const reg = await navigator.serviceWorker.getRegistration().catch(() => undefined);
  if (reg?.active) {
    const justFinished = !firstLook && state.status === 'saving';
    set({ status: 'ready', percent: 100, justFinished });
    if (justFinished) setTimeout(() => set({ justFinished: false }), 8000);
    return;
  }
  if (!reg && ++noWorker > 10) {
    set({ status: 'unavailable' }); // the browser never started the service worker: it just plays online
    return;
  }
  set({ status: 'saving', percent: Math.min(99, Math.floor((saved / TOTAL) * 100)) });
  timer = setTimeout(() => void check(false), 1200);
}

// A new version downloads in the background while the old one keeps running. It's switched in (which
// reloads the page) only at a calm moment: when the app is in the background, or on the player or town
// screen, never in the middle of a game.
let switchToUpdate: (() => void) | null = null;
let switching = false;
let calmScreen = true;
function maybeUpdate() {
  if (!switchToUpdate || switching || !(calmScreen || document.visibilityState === 'hidden')) return;
  switching = true;
  // Reload once the new version has taken over, so the page runs its code (the old files are gone).
  navigator.serviceWorker?.addEventListener('controllerchange', () => window.location.reload(), { once: true });
  switchToUpdate();
}

/** The app says on each screen change whether now is a good moment to switch to a new version. */
export function setCalmScreen(calm: boolean) {
  calmScreen = calm;
  maybeUpdate();
}

export function startOffline() {
  const updateSW = registerSW({
    immediate: true,
    onOfflineReady: () => void check(false),
    onNeedRefresh: () => {
      switchToUpdate = () => void updateSW(true);
      maybeUpdate();
    },
  });
  document.addEventListener('visibilitychange', maybeUpdate);
  if (import.meta.env.DEV || typeof navigator === 'undefined' || !('serviceWorker' in navigator) || typeof caches === 'undefined') return;
  void check(true);
  // Ask the browser to keep this app's saved files and progress even when the tablet runs low on space.
  void navigator.storage?.persist?.().then((ok) => set({ protectedStorage: ok })).catch(() => {});
  void navigator.storage?.persisted?.().then((ok) => set({ protectedStorage: ok })).catch(() => {});
}

export function useOffline(): OfflineState {
  return useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l); }; }, () => state, () => state);
}
