// Saving a finished Space Chase mission: it counts as a science round (XP, streaks, quests, daily
// time) and pays leaves. The first time a planet is cleared the kid also gets that planet's prize.
import type { Kid } from '../core/types';
import { dayKey, uid } from '../core/random';
import { payoutTotal, type PayoutLine } from '../core/economy';
import { addInventory, addLedger, addRound, getState } from '../data/store';
import { ITEM_BY_ID, type CatalogItem } from '../shop/catalog';
import { spaceGameId, type LevelId } from './ids';
import { LEVEL_BY_ID } from './levels';
import type { Stars } from './types';

export const MISSION_BASE = 10;
export const PER_STAR = 2;
export const THREE_STAR_BONUS = 5;
export const FIRST_CLEAR_BONUS = 10;
export const WELCOME_BACK = 5;
export const QUIZ_BONUS = 3;

export function missionPayout(stars: Stars, firstClear: boolean, firstScienceToday: boolean): PayoutLine[] {
  const lines: PayoutLine[] = [{ label: 'Mission complete', amount: MISSION_BASE }];
  lines.push({ label: `${stars} ${stars === 1 ? 'star' : 'stars'}`, amount: stars * PER_STAR });
  if (stars === 3) lines.push({ label: 'Three-star pilot!', amount: THREE_STAR_BONUS });
  if (firstClear) lines.push({ label: 'New planet explored!', amount: FIRST_CLEAR_BONUS });
  if (firstScienceToday) lines.push({ label: 'Welcome back bonus', amount: WELCOME_BACK });
  return lines;
}

export interface MissionResult {
  roundId: string;
  level: LevelId;
  stars: Stars;
  bestBefore: number;
  lines: PayoutLine[];
  earned: number;
  firstClear: boolean;
  prize: CatalogItem | null;
}

/** Same id on every device, so a prize can never be given twice. */
export const prizeInvId = (kidId: string, itemId: string) => `${kidId}:space:${itemId}`;

export async function recordMission(kid: Kid, level: LevelId, stars: Stars, durationSec: number): Promise<MissionResult> {
  const state = getState();
  const gameId = spaceGameId(level);
  const mine = state.rounds.filter((r) => r.kidId === kid.id);
  const before = mine.filter((r) => r.gameId === gameId);
  const firstClear = before.length === 0;
  const bestBefore = before.reduce((m, r) => Math.max(m, Math.min(3, r.correctFirstTry)), 0);
  const today = dayKey();
  const firstScienceToday = !mine.some((r) => r.subject === 'science' && dayKey(r.createdAt) === today);
  const lines = missionPayout(stars, firstClear, firstScienceToday);
  const earned = payoutTotal(lines);
  const roundId = uid();
  const now = Date.now();

  await addLedger([{ id: uid(), kidId: kid.id, currency: 'leaves', amount: earned, reason: `round:${gameId}`, refId: roundId, createdAt: now }]);
  await addRound({
    id: roundId, kidId: kid.id, gameId, subject: 'science', skills: [], correctFirstTry: stars, total: 3,
    durationSec, earned, buddy: kid.equipped?.buddy ?? null, createdAt: now,
  });

  let prize: CatalogItem | null = null;
  const item = ITEM_BY_ID[LEVEL_BY_ID[level].prize];
  const invId = item ? prizeInvId(kid.id, item.id) : '';
  if (item && !state.inventory.some((i) => i.id === invId)) {
    await addInventory([{ id: invId, kidId: kid.id, itemId: item.id, source: 'gift', acquiredAt: now, updatedAt: now }]);
    prize = item;
  }
  return { roundId, level, stars, bestBefore, lines, earned, firstClear, prize };
}

/** A few bonus leaves for answering the planet quiz right (once per mission). */
export async function awardQuiz(kid: Kid, roundId: string) {
  await addLedger([{ id: `${roundId}:quiz`, kidId: kid.id, currency: 'leaves', amount: QUIZ_BONUS, reason: 'space:quiz', refId: roundId, createdAt: Date.now() }]);
}
