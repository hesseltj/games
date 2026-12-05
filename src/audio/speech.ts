// Everything the app says. By default it uses the recorded narrator (audio/voice.ts), which sounds
// natural and works offline. A grown-up can pick one of the device's own voices instead; the device
// voice also reads anything that has no recording. Device voices change pitch and speed with the mood.
import { getA11y } from '../ui/a11y';
import { duckMusic } from './engine';
import { PRAISE, PRAISE_NAMED, STREAK, TRY_AGAIN } from './lines';
import { loadVoiceIndex, planClips, playClips, stopRecorded, voiceIndexReady } from './voice';

export type Mood = 'normal' | 'question' | 'praise' | 'celebrate' | 'encourage';

const MOOD: Record<Mood, { rate: number; pitch: number }> = {
  normal: { rate: 1, pitch: 1.15 },
  question: { rate: 1, pitch: 1.18 },
  praise: { rate: 1.08, pitch: 1.4 },
  celebrate: { rate: 1.05, pitch: 1.45 },
  encourage: { rate: 0.95, pitch: 1.25 },
};

// Names of voices that tend to sound natural and friendly, best first.
const PREFERRED = [
  /Natural|Neural|Online/i, // Edge/Windows "natural" voices
  /Google US English/i, // Chrome desktop
  /en-us-x-(sfg|tpc|iob|iog|tpf)/i, // Android Google voices (female, clear)
  /Samantha|Ava|Allison|Susan|Zoe|Nicky/i, // Apple
  /en-us-x-/i,
  /Google UK English Female/i,
  /Karen|Moira|Tessa/i,
];

const VOICE_KEY = 'brainy.voice';
/** The voice setting value for the recorded narrator. */
export const RECORDED = 'recorded';
let voice: SpeechSynthesisVoice | null = null;
let rate = 0.95;

export function englishVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  return speechSynthesis.getVoices().filter((v) => v.lang?.toLowerCase().startsWith('en'));
}

function rank(v: SpeechSynthesisVoice) {
  const name = `${v.name} ${v.voiceURI}`;
  const i = PREFERRED.findIndex((re) => re.test(name));
  return (i < 0 ? 50 : i) + (v.lang === 'en-US' || v.lang === 'en_US' ? 0 : 5) + (v.localService ? 0 : 1);
}

function savedVoice(): string | null {
  try { return localStorage.getItem(VOICE_KEY); } catch { return null; }
}

/** True when the recorded narrator is chosen (the default). */
export function usingRecordedVoice() {
  const v = savedVoice();
  return v === null || v === RECORDED;
}

/** Recordings can't say a kid's name, so names are left out of lines when the recorded voice is on. */
export function nameForVoice(name?: string) {
  return usingRecordedVoice() ? undefined : name;
}

function chooseVoice() {
  const voices = englishVoices();
  if (voices.length === 0) return;
  const saved = savedVoice();
  voice = voices.find((v) => v.voiceURI === saved) ?? [...voices].sort((a, b) => rank(a) - rank(b))[0];
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  chooseVoice();
  speechSynthesis.addEventListener?.('voiceschanged', chooseVoice);
}

/** The chosen voice: RECORDED, or a device voice's URI. */
export function currentVoiceURI() {
  if (usingRecordedVoice()) return RECORDED;
  if (!voice) chooseVoice();
  return voice?.voiceURI ?? null;
}

export function setVoice(uri: string | null) {
  try { if (uri) localStorage.setItem(VOICE_KEY, uri); else localStorage.removeItem(VOICE_KEY); } catch { /* ignore */ }
  stopSpeaking();
  chooseVoice();
}

export function setSpeechRate(r: number) {
  rate = r;
}

let speaking = 0;
let releaseDuck: (() => void) | null = null;

/** Says something. Uses the recorded narrator when every piece has a recording, else the device voice. */
export function speak(text: string, mood: Mood = 'normal') {
  const id = ++speaking;
  stopDevice();
  stopRecorded();
  if (!usingRecordedVoice()) { speakDevice(text, mood); return; }
  const cheer = mood === 'praise' || mood === 'celebrate';
  const go = () => {
    if (id !== speaking) return;
    const plan = planClips(text, cheer);
    if (!plan) { speakDevice(text, mood); return; }
    void playClips(plan, getA11y('slowVoice')).then((ok) => {
      // A clip that couldn't be loaded (rare: storage cleared while offline): say it with the device voice.
      if (!ok && id === speaking) speakDevice(text, mood);
    });
  };
  if (voiceIndexReady()) go();
  else void loadVoiceIndex().then(go);
}

function speakDevice(text: string, mood: Mood) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  if (!voice) chooseVoice();
  speechSynthesis.cancel();
  const m = MOOD[mood];
  const u = new SpeechSynthesisUtterance(text);
  if (voice) u.voice = voice;
  u.lang = voice?.lang ?? 'en-US';
  u.rate = Math.min(1.3, rate * m.rate * (getA11y('slowVoice') ? 0.8 : 1));
  u.pitch = m.pitch;
  const id = speaking;
  u.onstart = () => { releaseDuck?.(); releaseDuck = duckMusic(); };
  const done = () => { if (id === speaking) { releaseDuck?.(); releaseDuck = null; } };
  u.onend = done;
  u.onerror = done;
  speechSynthesis.speak(u);
  // Some Android voices never fire onend; un-duck after a generous estimate that accounts for slow speech.
  setTimeout(done, 2000 + (text.length * 110) / u.rate);
}

function stopDevice() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) speechSynthesis.cancel();
  releaseDuck?.();
  releaseDuck = null;
}

export function stopSpeaking() {
  speaking++;
  stopDevice();
  stopRecorded();
}

// ---------- Lively lines ----------

const pickOne = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];

export function praiseLine(kidName?: string) {
  const name = nameForVoice(kidName);
  return name && Math.random() < 0.3 ? pickOne(PRAISE_NAMED).replace('{name}', name) : pickOne(PRAISE);
}
export function streakLine(n: number) {
  return pickOne(STREAK).replace('{n}', String(n));
}
export function tryAgainLine() {
  return pickOne(TRY_AGAIN);
}
