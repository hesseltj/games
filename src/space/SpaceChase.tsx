// Space Chase: a story adventure through the solar system. Story chapter → briefing → planet game →
// mission report → next chapter, all tied to the kid's Brainy Town profile (leaves, XP, prizes).
import { useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import { setSong } from '../audio/music';
import { minutesLeft } from '../core/report';
import type { Kid } from '../core/types';
import { kidGrade } from '../core/useRound';
import { useStore } from '../data/store';
import { tierFor } from './engine/hooks';
import { BlastOff } from './games/BlastOff';
import { CloudRadar } from './games/CloudRadar';
import { DeepDive } from './games/DeepDive';
import { DiamondRain } from './games/DiamondRain';
import { IceSlide } from './games/IceSlide';
import { PhotoFlyby } from './games/PhotoFlyby';
import { RingRunner } from './games/RingRunner';
import { RoverHunt } from './games/RoverHunt';
import { SolarEscape } from './games/SolarEscape';
import { StormCrossing } from './games/StormCrossing';
import { TwilightDrive } from './games/TwilightDrive';
import { SPACE_LEVEL_IDS, spaceStars, type LevelId } from './ids';
import { LEVEL_BY_ID } from './levels';
import { recordMission, type MissionResult } from './progress';
import { Briefing } from './screens/Briefing';
import { Finale } from './screens/Finale';
import { MissionMap } from './screens/MissionMap';
import { MissionReport } from './screens/MissionReport';
import { PlanetCards } from './screens/PlanetCards';
import { StoryPlayer } from './screens/StoryPlayer';
import { CHAPTERS } from './story';
import type { LevelGameProps, Stars } from './types';
import './space.css';

const GAMES: Record<LevelId, ComponentType<LevelGameProps>> = {
  earth: BlastOff, sun: SolarEscape, mercury: TwilightDrive, venus: CloudRadar, mars: RoverHunt, jupiter: StormCrossing,
  saturn: RingRunner, uranus: IceSlide, neptune: DiamondRain, pluto: PhotoFlyby, europa: DeepDive,
};
const ENDING = CHAPTERS.length - 1;

type View =
  | { v: 'map' }
  | { v: 'story'; chapter: number; then: View }
  | { v: 'brief'; id: LevelId }
  | { v: 'play'; id: LevelId; key: number }
  | { v: 'saving' }
  | { v: 'report'; result: MissionResult }
  | { v: 'cards'; focus?: LevelId }
  | { v: 'finale' };

const levelIndex = (id: LevelId) => SPACE_LEVEL_IDS.indexOf(id);

/** Dev only: ?space=mars plays a level, ?space=story-3 a chapter, ?space=brief-mars, cards, finale or map. */
function devView(): View | null {
  if (!import.meta.env.DEV) return null;
  const p = new URLSearchParams(window.location.search).get('space');
  if (!p) return null;
  if ((SPACE_LEVEL_IDS as readonly string[]).includes(p)) return { v: 'play', id: p as LevelId, key: 1 };
  if (p.startsWith('story-')) return { v: 'story', chapter: Number(p.slice(6)) || 0, then: { v: 'map' } };
  if (p.startsWith('brief-')) return { v: 'brief', id: p.slice(6) as LevelId };
  if (p === 'cards') return { v: 'cards' };
  if (p === 'finale') return { v: 'finale' };
  return { v: 'map' };
}

export function SpaceChase({ kid, onHome, onBreak }: { kid: Kid; onHome: () => void; onBreak: () => void }) {
  const rounds = useStore((s) => s.rounds);
  const mine = useMemo(() => rounds.filter((r) => r.kidId === kid.id), [rounds, kid.id]);
  const stars = useMemo(() => spaceStars(mine), [mine]);
  const tier = tierFor(kidGrade(kid, 'science'));
  const [view, setView] = useState<View>(() => devView()
    ?? (Object.keys(stars).length === 0 ? { v: 'story', chapter: 0, then: { v: 'brief', id: 'earth' } } : { v: 'map' }));
  const startedAt = useRef(Date.now());

  useEffect(() => {
    setSong(view.v === 'play' ? 'spaceGame' : view.v === 'report' || view.v === 'saving' ? null : 'space');
    window.scrollTo(0, 0);
  }, [view.v]);

  // Dev only: press W during a mission to win it with 3 stars (for testing the story flow).
  const playing = view.v === 'play' ? view.id : null;
  useEffect(() => {
    if (!import.meta.env.DEV || !playing) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'w') won(playing, 3); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing]);

  function play(id: LevelId) {
    if (minutesLeft(kid, rounds) === 0) { onBreak(); return; }
    startedAt.current = Date.now();
    setView({ v: 'play', id, key: Date.now() });
  }

  async function won(id: LevelId, s: Stars) {
    setView({ v: 'saving' });
    const result = await recordMission(kid, id, s, Math.round((Date.now() - startedAt.current) / 1000));
    setView({ v: 'report', result });
  }

  /** After the first win on a planet: the next chapter, then the next briefing (or the finale). */
  function afterReport(r: MissionResult) {
    const i = levelIndex(r.level);
    const nextId = SPACE_LEVEL_IDS[i + 1];
    setView({ v: 'story', chapter: i + 1, then: nextId ? { v: 'brief', id: nextId } : { v: 'finale' } });
  }

  function pick(id: LevelId) {
    const i = levelIndex(id);
    // The very first time, the prologue plays before the Earth briefing.
    if (i === 0 && !stars.earth) setView({ v: 'story', chapter: 0, then: { v: 'brief', id } });
    else setView({ v: 'brief', id });
  }

  switch (view.v) {
    case 'map':
      return <MissionMap kid={kid} stars={stars} onPick={pick} onBack={onHome} onCards={() => setView({ v: 'cards' })}
        onEnding={() => setView({ v: 'story', chapter: ENDING, then: { v: 'finale' } })} />;
    case 'story':
      return <StoryPlayer key={view.chapter} chapter={CHAPTERS[view.chapter]} number={view.chapter} kid={kid} onDone={() => setView(view.then)} />;
    case 'brief': {
      const level = LEVEL_BY_ID[view.id];
      return <Briefing key={view.id} level={level} best={stars[view.id] ?? 0} onStart={() => play(view.id)} onBack={() => setView({ v: 'map' })}
        onStory={() => setView({ v: 'story', chapter: levelIndex(view.id), then: { v: 'brief', id: view.id } })} />;
    }
    case 'play': {
      const Game = GAMES[view.id];
      const id = view.id;
      return <Game key={view.key} kid={kid} tier={tier} onWin={(s) => won(id, s)} onQuit={() => setView({ v: 'map' })} />;
    }
    case 'saving':
      return <div className="screen sp-saving">🚀</div>;
    case 'report':
      return <MissionReport kid={kid} result={view.result} onNext={() => afterReport(view.result)}
        onAgain={() => play(view.result.level)} onMap={() => setView({ v: 'map' })} />;
    case 'cards':
      return <PlanetCards stars={stars} focus={view.focus} onBack={() => setView({ v: 'map' })} />;
    case 'finale':
      return <Finale kid={kid} stars={stars} onMap={() => setView({ v: 'map' })} onHome={onHome} />;
  }
}
