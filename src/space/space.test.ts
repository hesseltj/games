import { describe, expect, it } from 'vitest';
import { seeded } from '../core/random';
import { badges } from '../core/progress';
import type { Kid, RoundLog } from '../core/types';
import { ITEM_BY_ID } from '../shop/catalog';
import { SPACE_LEVEL_IDS, spaceGameId, spaceStars } from './ids';
import { LEVELS, LEVEL_BY_ID } from './levels';
import { CHAPTERS, fillName, SPEAKER_NAME } from './story';
import { missionPayout, prizeInvId } from './progress';
import { byTier, starsFor, tierFor } from './engine/hooks';
import { DIR_LIST, generatePuzzle, slide, solve } from './games/iceSlide';
import { flareHeight } from './games/SolarEscape';
import { pathY } from './games/TwilightDrive';
import { altitudeMiles } from './games/BlastOff';
import { makeLanes } from './games/StormCrossing';
import { depthScale } from './games/RingRunner';
import { pingRadius, scatter } from './games/CloudRadar';

const kid: Kid = {
  id: 'kid1', name: 'Mia', grade: '1', gradeBySubject: {}, favoriteTheme: 'animals',
  avatar: { skin: '#fff', hairStyle: 0, hairColor: '#000', shirt: '#00f' }, createdAt: 0, updatedAt: 0,
};
const round = (gameId: string, correct: number, total = 3, createdAt = 1): RoundLog => ({
  id: `${gameId}-${correct}-${createdAt}`, kidId: kid.id, gameId, subject: 'science', skills: [], correctFirstTry: correct, total, durationSec: 60, earned: 10, createdAt,
});

describe('space progress', () => {
  it('keeps the best stars per mission and ignores other games', () => {
    const stars = spaceStars([
      round(spaceGameId('earth'), 1), round(spaceGameId('earth'), 3), round(spaceGameId('earth'), 2),
      round(spaceGameId('mars'), 2), round('sci-sort', 8, 8), round('space-nowhere', 3), round(spaceGameId('sun'), 9),
    ]);
    expect(stars).toEqual({ earth: 3, mars: 2, sun: 3 });
  });
  it('pays more for more stars and for the first clear', () => {
    const sum = (l: { amount: number }[]) => l.reduce((a, x) => a + x.amount, 0);
    expect(sum(missionPayout(1, false, false))).toBeLessThan(sum(missionPayout(2, false, false)));
    expect(sum(missionPayout(3, false, false)) - sum(missionPayout(2, false, false))).toBeGreaterThan(2);
    expect(sum(missionPayout(2, true, false))).toBeGreaterThan(sum(missionPayout(2, false, false)));
    expect(missionPayout(3, true, true).map((l) => l.label)).toContain('Welcome back bonus');
  });
  it('gives each prize a stable inventory id per kid', () => {
    expect(prizeInvId('k1', 'space_pip')).toBe('k1:space:space_pip');
  });
  it('awards the space badges', () => {
    const snap = (rounds: RoundLog[]) => badges({ kid, rounds, skills: {}, inventory: [], rooms: [] });
    const earned = (rounds: RoundLog[]) => new Set(snap(rounds).filter((b) => b.earned).map((b) => b.id));
    expect(earned([]).has('space-liftoff')).toBe(false);
    expect(earned([round(spaceGameId('earth'), 1)]).has('space-liftoff')).toBe(true);
    expect(earned([round(spaceGameId('europa'), 2)]).has('space-ocean')).toBe(true);
    const allThree = SPACE_LEVEL_IDS.map((id, i) => round(spaceGameId(id), 3, 3, i));
    expect(earned(allThree).has('space-star-pilot')).toBe(true);
    expect(earned([...allThree.slice(1), round(spaceGameId('earth'), 2)]).has('space-star-pilot')).toBe(false);
  });
});

describe('space content', () => {
  it('has one mission per level id, in story order', () => {
    expect(LEVELS.map((l) => l.id)).toEqual([...SPACE_LEVEL_IDS]);
    LEVELS.forEach((l, i) => expect(l.n).toBe(i + 1));
    for (const id of SPACE_LEVEL_IDS) expect(LEVEL_BY_ID[id].id).toBe(id);
  });
  it('has a story chapter before every mission plus an ending', () => {
    expect(CHAPTERS.length).toBe(LEVELS.length + 1);
    for (const ch of CHAPTERS) {
      expect(ch.title.length).toBeGreaterThan(0);
      expect(ch.beats.length).toBeGreaterThanOrEqual(3);
      for (const b of ch.beats) {
        expect(b.text.trim().length, ch.title).toBeGreaterThan(0);
        expect(SPEAKER_NAME[b.who]).toBeTruthy();
        for (const a of b.actors) if (a.kind === 'planet') expect(a.body, ch.title).toBeTruthy();
      }
    }
    expect(CHAPTERS.some((c) => c.beats.some((b) => b.text.includes('{name}')))).toBe(true);
    expect(fillName('Hi {name}! Bye {name}!', 'Sam')).toBe('Hi Sam! Bye Sam!');
  });
  it('the story follows the chase: lose the alien at Jupiter, find the Bloops on Europa', () => {
    const text = (i: number) => CHAPTERS[i].beats.map((b) => b.text).join(' ');
    expect(text(SPACE_LEVEL_IDS.indexOf('jupiter') + 1)).toMatch(/gone|lost|disappear/i);
    expect(text(SPACE_LEVEL_IDS.indexOf('europa'))).toMatch(/Europa/);
    expect(text(CHAPTERS.length - 1)).toMatch(/Bloop/);
  });
  it('has facts, a planet card and two quiz questions per mission', () => {
    for (const l of LEVELS) {
      expect(l.brief.length, l.id).toBeGreaterThanOrEqual(3);
      expect(l.how.length, l.id).toBeGreaterThan(10);
      expect(l.card.vsEarth, l.id).toBeGreaterThan(0);
      for (const q of [l.quiz.young, l.quiz.old]) {
        expect(q.options.length, l.id).toBeGreaterThanOrEqual(3);
        expect(q.answer, l.id).toBe(0);
        expect(new Set(q.options.map((o) => o.text)).size, l.id).toBe(q.options.length);
        expect(q.why.length, l.id).toBeGreaterThan(10);
      }
    }
  });
  it('every prize is a real catalog item that is never sold', () => {
    const prizes = LEVELS.map((l) => l.prize);
    expect(new Set(prizes).size).toBe(prizes.length);
    for (const id of prizes) {
      expect(ITEM_BY_ID[id], id).toBeTruthy();
      expect(Object.keys(ITEM_BY_ID[id].price), id).toHaveLength(0);
    }
    expect(ITEM_BY_ID[LEVEL_BY_ID.europa.prize].alien).toBe('pip');
  });
});

describe('difficulty helpers', () => {
  it('maps grades to three tiers', () => {
    expect(tierFor('PK')).toBe(0);
    expect(tierFor('K')).toBe(0);
    expect(tierFor('1')).toBe(1);
    expect(tierFor('2')).toBe(1);
    expect(tierFor('5')).toBe(2);
    expect(byTier(1, 'a', 'b', 'c')).toBe('b');
  });
  it('turns scores into 1–3 stars', () => {
    expect(starsFor(0, 1, 2)).toBe(1);
    expect(starsFor(1, 1, 2)).toBe(2);
    expect(starsFor(5, 1, 2)).toBe(3);
  });
});

describe('ice slide puzzles (Uranus)', () => {
  it('slides until a rock or the edge, and stops on the portal', () => {
    // 4x4, rock at (2,0), exit at (0,3).
    const p = { n: 4, rocks: Array(16).fill(false), exit: 12 };
    p.rocks[2] = true;
    expect(slide(p, 0, 'right')).toEqual({ end: 1, steps: 1, exited: false });
    expect(slide(p, 0, 'left')).toEqual({ end: 0, steps: 0, exited: false });
    expect(slide(p, 0, 'down')).toEqual({ end: 12, steps: 3, exited: true });
    expect(solve(p, 0)).toEqual(['down']);
    expect(solve(p, 12)).toEqual([]);
  });
  it('always generates solvable puzzles within the move range', () => {
    const rng = seeded(42);
    for (const [n, lo, hi] of [[5, 2, 3], [6, 3, 5], [7, 4, 7]] as const) {
      for (let i = 0; i < 25; i++) {
        const p = generatePuzzle(n, lo, hi, rng);
        expect(p.rocks.length).toBe(n * n);
        expect(p.rocks[p.start]).toBe(false);
        expect(p.rocks[p.exit]).toBe(false);
        const path = solve(p, p.start);
        expect(path).not.toBeNull();
        expect(path!.length).toBe(p.best);
        expect(p.best).toBeGreaterThanOrEqual(Math.min(lo, 2));
        expect(p.best).toBeLessThanOrEqual(hi);
        // Following the solution really reaches the portal.
        let at = p.start;
        let exited = false;
        for (const d of path!) ({ end: at, exited } = slide(p, at, d));
        expect(exited || at === p.exit).toBe(true);
      }
    }
  });
  it('has four directions', () => {
    expect(DIR_LIST).toHaveLength(4);
  });
});

describe('game math', () => {
  it('flares warn first, then rise, hold and fall', () => {
    expect(flareHeight(0)).toBe(0);
    expect(flareHeight(1.0)).toBe(0);
    expect(flareHeight(2)).toBe(1);
    expect(flareHeight(10)).toBe(0);
    for (let t = 0; t < 5; t += 0.05) { expect(flareHeight(t)).toBeGreaterThanOrEqual(0); expect(flareHeight(t)).toBeLessThanOrEqual(1); }
  });
  it('the Mercury path stays on screen', () => {
    for (let x = 0; x < 30; x += 0.1) { expect(pathY(x)).toBeGreaterThanOrEqual(0.24); expect(pathY(x)).toBeLessThanOrEqual(0.8); }
  });
  it('altitude climbs from the ground to the Space Station', () => {
    expect(altitudeMiles(0)).toBe(0);
    expect(altitudeMiles(0.65)).toBeCloseTo(62);
    expect(altitudeMiles(1)).toBe(250);
    let last = -1;
    for (let p = 0; p <= 1; p += 0.01) { const a = altitudeMiles(p); expect(a).toBeGreaterThanOrEqual(last); last = a; }
  });
  it('Jupiter lanes have one Great Red Spot and always leave room to cross', () => {
    for (const tier of [0, 1, 2] as const) {
      for (let r = 0; r < 3; r++) {
        const lanes = makeLanes(byTier(tier, 4, 5, 6), tier, r);
        expect(lanes.filter((l) => l.storms.some((s) => s.red))).toHaveLength(1);
        for (const l of lanes) expect(l.storms.reduce((a, s) => a + s.w, 0)).toBeLessThan(0.6);
      }
    }
  });
  it('Saturn depth shrinks things in the distance', () => {
    expect(depthScale(0)).toBe(1);
    expect(depthScale(1)).toBeLessThan(depthScale(0.5));
  });
  it('Venus beacons are spread apart and pings grow then fade', () => {
    const spots = scatter(5, 0.2);
    expect(spots).toHaveLength(5);
    expect(pingRadius(0)).toBe(0);
    expect(pingRadius(1)).toBe(1);
    expect(pingRadius(5)).toBe(0);
  });
});
