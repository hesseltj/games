import type { Kid } from '../core/types';
import type { LevelId } from './ids';

export type { LevelId };
export type BodyId = LevelId | 'moon' | 'charon';
/** Difficulty: 0 = Pre-K/K, 1 = grades 1–2, 2 = grades 3–5. */
export type Tier = 0 | 1 | 2;
export type Stars = 1 | 2 | 3;

export interface LevelGameProps {
  kid: Kid;
  tier: Tier;
  /** Called after the win celebration. */
  onWin: (stars: Stars) => void;
  onQuit: () => void;
}
