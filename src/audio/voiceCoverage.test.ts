// Checks that the recorded narrator can say what the games say. If this fails after changing game
// text, re-record: npm run vo:lines, then python tools/make_vo.py --models <kokoro folder>.
import { describe, expect, it } from 'vitest';
import { seeded } from '../core/random';
import { SKILLS } from '../core/skills';
import { CHOICE_GAMES } from '../games/choiceGens';
import { tileQuestion } from '../games/spelling/tiles';
import { lineQuestion } from '../games/more/numberLine';
import { pizzaQuestion } from '../games/more/pizza';
import { mapQuestion } from '../games/more/treasureMap';
import { sentenceQuestion } from '../games/more/sequences';
import { numKey, piecesFor } from './phrases';
import { FIXED, PRAISE, STREAK, TRY_AGAIN } from './lines';

const found = Object.values(import.meta.glob('../../tools/vo/lines.json', { eager: true, import: 'default' })) as { key: string }[][];
const keys = found.length ? new Set(found[0].map((l) => l.key)) : null;

function missing(texts: string[]) {
  const miss: string[] = [];
  for (const t of texts) {
    for (const p of piecesFor(t)) {
      let ok = keys!.has(p.key);
      if (!ok && p.key.startsWith('n|')) { const n = Number(p.key.split('|')[1]); ok = keys!.has(numKey(n, '')) || keys!.has(numKey(n, '?')); }
      if (!ok) miss.push(`${p.key}   ← ${t}`);
    }
  }
  return miss;
}

describe.skipIf(!keys)('recorded voice covers the games', () => {
  const rng = seeded(77);
  const skillsIn = (g: string) => SKILLS.filter((s) => s.games.includes(g));

  it('fixed lines, praise and feedback', () => {
    expect(missing([...FIXED, ...PRAISE, ...TRY_AGAIN, ...STREAK.map((s) => s.replace('{n}', '7'))])).toEqual([]);
  });

  it('choice games', () => {
    const texts: string[] = [];
    for (const cfg of Object.values(CHOICE_GAMES)) {
      for (const [skillId, gen] of Object.entries(cfg.gens)) {
        for (let step = 1; step <= 3; step++) for (let i = 0; i < 40; i++) {
          const q = gen({ rng, step, objects: ['🐶', '🐱', '⚽', '🧱'], kidName: 'Sam' });
          texts.push(q.say);
          if (q.repeat) texts.push(q.repeat);
        }
      }
    }
    // "Your name starts with…" for every first letter a name can have.
    for (const name of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') texts.push(CHOICE_GAMES.letterLagoon.gens['r.pk.name']({ rng, step: 1, objects: [], kidName: `${name}ox` }).say);
    const miss = missing(texts);
    // A few rare word combinations may be missed (the device voice reads those); most must be recorded.
    expect(miss.length / texts.length, miss.slice(0, 20).join('\n')).toBeLessThan(0.01);
  });

  it('other games', () => {
    const texts: string[] = [];
    for (const s of [...skillsIn('wordBuilder'), ...skillsIn('spellingBee')]) for (let i = 0; i < 40; i++) texts.push(tileQuestion(s.id, 2, rng).say);
    for (const s of skillsIn('numberLine')) for (let i = 0; i < 40; i++) texts.push(lineQuestion(s.id, 2, rng).say);
    for (const s of skillsIn('fractionPizza')) for (let i = 0; i < 40; i++) texts.push(pizzaQuestion(s.id, 1, rng).say);
    for (const s of skillsIn('treasureMap')) for (let i = 0; i < 40; i++) texts.push(mapQuestion(s.id, 1, rng).say);
    for (const s of skillsIn('sentenceScramble')) for (let i = 0; i < 40; i++) texts.push(sentenceQuestion(s.id, 2, rng).say);
    const miss = missing(texts);
    expect(miss.length / texts.length, miss.slice(0, 20).join('\n')).toBeLessThan(0.01);
  });
});
