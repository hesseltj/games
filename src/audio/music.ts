// Background music: looping tracks played by a small orchestra (see tools/music/compose.py), a different
// one per screen, crossfading when the screen changes. Music ducks under the voice so instructions stay clear.
import { audioCtx, buses, forgetBuffer, loadBuffer, onUnlock } from './engine';
import { getAudioSetting, onAudioSettingsChange } from './settings';
import manifest from './music-manifest.json';

export type SongId = 'home' | 'shop' | 'house' | 'game' | 'calm';
interface TrackInfo { file: string; loopStart: number; loopEnd: number; gain: number }
const TRACKS = manifest as Record<SongId, TrackInfo>;
export const MUSIC_FILES = Object.values(TRACKS).map((t) => t.file);

const url = (id: SongId) => `${import.meta.env.BASE_URL}audio/music/${TRACKS[id].file}`;

let wantedSong: SongId | null = null;
let playing: { id: SongId; src: AudioBufferSourceNode; gain: GainNode } | null = null;
let token = 0;

function target(): SongId | null {
  if (!wantedSong) return null;
  const allowed = getAudioSetting('music') && (wantedSong !== 'game' || getAudioSetting('gameMusic'));
  return allowed ? wantedSong : null;
}

async function apply() {
  const my = ++token;
  const c = audioCtx();
  const b = buses();
  if (!c || !b) return;
  const id = target();
  if (playing && playing.id === id) return;
  const old = playing;
  playing = null;
  if (old) {
    old.gain.gain.cancelScheduledValues(c.currentTime);
    old.gain.gain.setTargetAtTime(0, c.currentTime, 0.35);
    try { old.src.stop(c.currentTime + 2); } catch { /* already stopped */ }
  }
  if (!id) return;
  const buf = await loadBuffer(url(id));
  if (!buf || my !== token) return;
  const t = TRACKS[id];
  const src = c.createBufferSource();
  src.buffer = buf;
  src.loop = t.loopEnd > t.loopStart;
  src.loopStart = t.loopStart;
  src.loopEnd = Math.min(t.loopEnd, buf.duration);
  const gain = c.createGain();
  gain.gain.value = 0;
  gain.gain.setTargetAtTime(t.gain, c.currentTime + 0.05, old ? 0.6 : 0.3);
  src.connect(gain).connect(b.music);
  src.start(0, t.loopStart);
  playing = { id, src, gain };
  // Keep only the current track decoded (each is ~15 MB of samples in memory).
  for (const other of Object.keys(TRACKS) as SongId[]) if (other !== id) setTimeout(() => { if (playing?.id !== other) forgetBuffer(url(other)); }, 3000);
}

/** Re-check after a tap (audio can only start after the first touch). */
export function refreshMusic() {
  onUnlock(() => void apply());
}

/** Screens pick a song (or null for silence). */
export function setSong(id: SongId | null) {
  wantedSong = id;
  onUnlock(() => void apply());
}

/** Back-compat for older callers. */
export function setMusicWanted(on: boolean) {
  setSong(on ? 'home' : null);
}

onAudioSettingsChange(() => void apply());
