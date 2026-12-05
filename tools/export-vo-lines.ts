// Collects every sentence the app can say, splits it into recordable pieces (src/audio/phrases.ts),
// and writes tools/vo/lines.json for tools/make_vo.py to record.
// Run: npm run vo:lines
import fs from 'node:fs';
import { seeded } from '../src/core/random';
import { SKILLS } from '../src/core/skills';
import { CHOICE_GAMES } from '../src/games/choiceGens';
import { tileQuestion } from '../src/games/spelling/tiles';
import { STORIES } from '../src/games/content/stories';
import { sentenceQuestion, orderQuestion } from '../src/games/more/sequences';
import { lineQuestion } from '../src/games/more/numberLine';
import { pizzaQuestion } from '../src/games/more/pizza';
import { searchPuzzle } from '../src/games/more/wordSearch';
import { mapQuestion } from '../src/games/more/treasureMap';
import { piecesFor, numberWords, numKey, type Tone } from '../src/audio/phrases';
import { CHEERS, FIXED, PRAISE, STREAK, TRY_AGAIN, HINT, rewardLines, breakLine, streakHubLine, newBadgesLine, badgeLine, buddyLine, giftLine } from '../src/audio/lines';
import { ITEMS } from '../src/shop/catalog';
import { CURRENCIES, SUBJECTS } from '../src/core/subjects';
import { CREATURES } from '../src/ui/Creature';
import { badges, dailyQuest, planReward } from '../src/core/progress';
import type { Kid } from '../src/core/types';

export const MAX_NUMBER = 999;
const ITER = Number(process.env.VO_ITER ?? 600);
const sentencesOut = new Set<string>();
const cheerOut = new Set<string>();
const say = (t: string | undefined) => { if (t) sentencesOut.add(t); };
const skillsIn = (game: string) => SKILLS.filter((s) => s.games.includes(game));
// Each skill gets its own fixed random sequence, so changing one game only changes that game's lines
// (and only the voice bundles holding them need downloading again).
const rngs = new Map<string, ReturnType<typeof seeded>>();
const R = (id: string) => {
  if (!rngs.has(id)) rngs.set(id, seeded([...id].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261)));
  return rngs.get(id)!;
};

// 1. Choice games.
for (const [gameId, cfg] of Object.entries(CHOICE_GAMES)) {
  for (const [skillId, gen] of Object.entries(cfg.gens)) {
    const steps = SKILLS.find((s) => s.id === skillId)?.steps ?? 3;
    for (let step = 1; step <= steps; step++) for (let i = 0; i < ITER; i++) {
      const q = gen({ rng: R(skillId), step, objects: ['🐶', '🐱', '🐰', '🐻', '🐸', '🐥', '⚡', '💧', '🔥', '🌱', '🥚', '✨', '🍡', '🧁', '🍩', '🍬', '🍓', '☁️', '🎀', '👑', '💖', '🌸', '🦄', '👗', '⚽', '🏀', '🏈', '⚾', '🎾', '🏆', '🧱', '🚀', '🏰', '🤖', '🚗', '🔧'], kidName: 'Sam' });
      say(q.say); say(q.repeat);
    }
    // "Your name starts with…" for every first letter a name can have.
    if (skillId === 'r.pk.name') for (const l of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') say(gen({ rng: R(skillId), step: 1, objects: [], kidName: `${l}ox` }).say);
  }
  void gameId;
}
// 2. Tile games.
for (const s of [...skillsIn('wordBuilder'), ...skillsIn('spellingBee')]) for (let step = 1; step <= 3; step++) for (let i = 0; i < ITER; i++) {
  const q = tileQuestion(s.id, step, R(`tile:${s.id}`));
  say(q.say); say(`${q.word}!`); say(`${q.word}.`); say(`${q.slots.join(', ')}.`);
}
// 3. Stories.
for (const st of STORIES) { say(st.title + '.'); st.lines.forEach(say); st.questions.forEach((q) => say(q.q)); }
// 4. Sequences.
for (const s of skillsIn('sentenceScramble')) for (let i = 0; i < ITER; i++) {
  const q = sentenceQuestion(s.id, 2, R(`sentence:${s.id}`));
  say(q.say); say(q.items.map((x) => x.text).join(' '));
}
for (const s of skillsIn('lifeCycle')) for (let i = 0; i < 100; i++) say(orderQuestion(s.id, 2, R(`order:${s.id}`)).say);
// 5. Number line, pizza, word search, treasure map.
for (const s of skillsIn('numberLine')) for (let step = 1; step <= 3; step++) for (let i = 0; i < ITER; i++) {
  const q = lineQuestion(s.id, step, R(`line:${s.id}`));
  say(q.say); q.labels.forEach((l) => { say(`${l}!`); say(`That’s ${l}.`); });
}
for (const s of skillsIn('fractionPizza')) for (let step = 1; step <= 2; step++) for (let i = 0; i < ITER; i++) { const q = pizzaQuestion(s.id, step, R(`pizza:${s.id}`)); say(q.say); say(q.hint); }
for (const s of skillsIn('wordSearch')) for (let step = 1; step <= 2; step++) for (let i = 0; i < ITER / 2; i++) {
  const p = searchPuzzle(s.id, step, R(`search:${s.id}`)); say(p.say); p.words.forEach((w) => say(w.word.toLowerCase()));
}
for (const s of skillsIn('treasureMap')) for (let step = 1; step <= 2; step++) for (let i = 0; i < ITER; i++) say(mapQuestion(s.id, step, R(`map:${s.id}`)).say);

// 6. Praise and feedback.
PRAISE.forEach((p) => cheerOut.add(p));
for (let n = 3; n <= 12; n++) STREAK.forEach((l) => cheerOut.add(l.replace('{n}', String(n))));
TRY_AGAIN.forEach(say); say(HINT); FIXED.forEach(say); CHEERS.forEach((c) => cheerOut.add(c));

// 7. Screens: rewards, breaks, badges, creatures, gifts, quests.
const kid: Kid = { id: 'k', name: 'Sam', grade: 'K', gradeBySubject: {}, favoriteTheme: 'animals', avatar: { skin: '', hairStyle: 0, hairColor: '', shirt: '' }, createdAt: 0, updatedAt: 0 };
for (const perfect of [true, false]) for (let e = 10; e <= 60; e++) for (const c of CURRENCIES) rewardLines({ perfect, earned: e, currency: c.name }).forEach(say);
for (let l = 2; l <= 60; l++) say(`Level up! You are now level ${l}!`);
for (const [kind, info] of Object.entries(CREATURES)) { void kind; info.names.forEach((n) => { say(`Whoa! Your buddy evolved into ${n}!`); say(buddyLine(n)); }); }
for (let d = 2; d <= 400; d++) { say(`${d} days in a row!`); say(streakHubLine(d, true)); say(streakHubLine(d, false)); }
say(streakHubLine(0, false)); say(breakLine());
for (const grade of ['PK', 'K', '1', '2', '3', '4', '5'] as const) for (const b of badges({ kid: { ...kid, grade }, rounds: [], skills: {}, inventory: [], rooms: [] })) {
  say(newBadgesLine([b.name])); say(badgeLine({ ...b, earned: true })); say(badgeLine({ ...b, earned: false }));
}
for (let n = 2; n <= 30; n++) say(newBadgesLine(Array(n).fill('x')));
for (let day = 1; day <= 400; day++) say(dailyQuest(`kid${day % 7}`, `2026-${String((day % 12) + 1).padStart(2, '0')}-${String((day % 28) + 1).padStart(2, '0')}`, []).say);
for (const s of SUBJECTS) say(`Today’s quest: play a round of ${s.name}!`);
for (let L = 2; L <= 60; L++) say(planReward({ kind: 'level', id: `k:level:${L}`, level: L }, kid, [], [], 0).say);
for (const days of [3, 7, 14, 30]) say(planReward({ kind: 'streak', id: 'x', days }, kid, [], [], 0).say);
say(planReward({ kind: 'quest', id: 'x', day: 'd' }, kid, [], [], 0).say);
for (const it of ITEMS) say(giftLine('', it.name).trim());

// ---------- Split into pieces ----------
type Line = { key: string; text: string; style: 'normal' | 'cheer' | 'number' };
const lines = new Map<string, Line>();
let sentenceCount = 0;
for (const t of sentencesOut) for (const p of piecesFor(t)) {
  sentenceCount++;
  if (!p.key.startsWith('n|')) lines.set(p.key, { key: p.key, text: p.text, style: 'normal' });
}
for (const t of cheerOut) for (const p of piecesFor(t, true)) {
  if (p.key.startsWith('c|')) lines.set(p.key, { key: p.key, text: p.text, style: 'cheer' });
  // Also the normal version, for the device voice fallback and for non-cheer moods.
  const plain = piecesFor(t).find((x) => x.text === p.text);
  if (plain) lines.set(plain.key, { key: plain.key, text: plain.text, style: 'normal' });
}
const tones: [Tone, string][] = [['', ','], ['.', '.'], ['?', '?']];
// Every number mid-sentence and at the end of a question; small numbers also at the end of a statement.
for (let n = 0; n <= MAX_NUMBER; n++) for (const [tone, mark] of tones) {
  if (tone === '.' && n > 100) continue;
  lines.set(numKey(n, tone), { key: numKey(n, tone), text: numberWords(n) + mark, style: 'number' });
}

const out = [...lines.values()].sort((a, b) => a.key.localeCompare(b.key));
fs.mkdirSync('tools/vo', { recursive: true });
fs.writeFileSync('tools/vo/lines.json', JSON.stringify(out, null, 0));
const chars = out.reduce((s, l) => s + l.text.length, 0);
console.log(`${sentencesOut.size} sentences, ${out.length} clips (${out.filter((l) => l.style === 'number').length} numbers, ${out.filter((l) => l.style === 'cheer').length} cheers), ${chars} characters`);
void sentenceCount;
