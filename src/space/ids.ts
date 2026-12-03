// Space Chase ids, kept free of React and data imports so core/progress can use them for badges.
import type { RoundLog } from '../core/types';

export const SPACE_LEVEL_IDS = [
  'earth', 'sun', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'europa',
] as const;
export type LevelId = (typeof SPACE_LEVEL_IDS)[number];

/** Round logs for Space Chase missions use this game id. Stars (1–3) are stored as correctFirstTry out of 3. */
export const spaceGameId = (id: LevelId) => `space-${id}`;
export const isSpaceRound = (r: RoundLog) => r.gameId.startsWith('space-');

/** Best stars per finished mission. */
export function spaceStars(rounds: RoundLog[]): Partial<Record<LevelId, number>> {
  const out: Partial<Record<LevelId, number>> = {};
  for (const r of rounds) {
    if (!isSpaceRound(r)) continue;
    const id = r.gameId.slice(6) as LevelId;
    if (!SPACE_LEVEL_IDS.includes(id)) continue;
    out[id] = Math.max(out[id] ?? 0, Math.min(3, Math.max(1, r.correctFirstTry)));
  }
  return out;
}
