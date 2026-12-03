import { useEffect, useState, type ReactNode, type RefObject } from 'react';
import { sfx } from '../../audio/sfx';
import { praiseLine, speak, stopSpeaking } from '../../audio/speech';
import { Confetti } from '../../ui/Confetti';
import { Cosmo } from '../art/Characters';
import { Planet } from '../art/Planet';
import type { LevelInfo } from '../levels';
import type { FactBanner, Mission, Pop } from './hooks';

/** The screen around every planet game: HUD, stage, how-to card + countdown, facts, pause and win. */
export function GameFrame({ mission, level, skin, progress, counter, fact, stageRef, children, controls, pops, kidName }: {
  mission: Mission;
  level: LevelInfo;
  skin: string;
  progress: number;
  counter?: ReactNode;
  fact?: FactBanner | null;
  stageRef: RefObject<HTMLDivElement | null>;
  children: ReactNode;
  controls?: ReactNode;
  pops?: Pop[];
  kidName: string;
}) {
  useEffect(() => () => stopSpeaking(), []);
  const pct = Math.max(0, Math.min(1, progress)) * 100;
  return (
    <div className={`sp-game ${skin}`}>
      <div className="sp-hud">
        <button className="icon-btn sp-quit" onClick={() => { sfx.tap(); mission.pause(true); }} aria-label="Pause">⏸</button>
        <div className="sp-progress" aria-label={`${Math.round(pct)}% of the mission`}>
          <span className="sp-progress-fill" style={{ width: `${pct}%` }} />
          <span className="sp-progress-ship" style={{ left: `${pct}%` }}>🚀</span>
          <span className="sp-progress-goal"><Planet id={level.id} size={34} /></span>
        </div>
        <div className="sp-counter">{counter}</div>
      </div>
      <div className={`sp-stage ${mission.running ? 'live' : 'still'}`} ref={stageRef}>
        {children}
        {pops?.map((p) => <span key={p.id} className={`sp-pop ${p.kind}`} style={{ left: p.x, top: p.y }}>{p.text}</span>)}
        {fact && mission.phase === 'play' && <div key={fact.id} className="sp-fact"><span>💡</span>{fact.text}</div>}
        {mission.phase === 'count' && <Countdown level={level} onGo={mission.start} />}
        {mission.phase === 'won' && <WinBanner stars={mission.stars} kidName={kidName} />}
      </div>
      {controls && <div className="sp-controls">{controls}</div>}
      {mission.paused && (
        <div className="sheet-backdrop">
          <div className="sheet sp-pause">
            <div className="sp-pause-cosmo"><Cosmo mood="worried" /></div>
            <h2>Mission paused</h2>
            <button className="big-btn go" onClick={() => { sfx.tap(); mission.pause(false); }}>▶ Keep flying</button>
            <button className="big-btn alt" onClick={() => { sfx.tap(); mission.onQuit(); }}>🗺️ Back to the map</button>
          </div>
        </div>
      )}
    </div>
  );
}

function Countdown({ level, onGo }: { level: LevelInfo; onGo: () => void }) {
  const [n, setN] = useState<number | null>(null);
  useEffect(() => {
    speak(level.how);
    const timers: ReturnType<typeof setTimeout>[] = [];
    // Leave time to hear how to play, then 3, 2, 1, GO.
    const lead = Math.min(5200, 1600 + level.how.length * 30);
    [3, 2, 1, 0].forEach((k, i) => timers.push(setTimeout(() => { setN(k); if (k) sfx.beep(); else sfx.go(); }, lead + i * 750)));
    timers.push(setTimeout(onGo, lead + 3 * 750 + 450));
    return () => timers.forEach(clearTimeout);
  }, [level, onGo]);
  return (
    <button className="sp-count" onClick={() => { sfx.go(); onGo(); }} aria-label="Start now">
      <span className="sp-how">
        <span className="sp-how-icon">{level.howIcon}</span>
        <span className="sp-how-text">{level.how}</span>
      </span>
      {n !== null && <span key={n} className="sp-count-n">{n === 0 ? 'GO!' : n}</span>}
      {n === null && <span className="sp-count-skip">Tap to start!</span>}
    </button>
  );
}

function WinBanner({ stars, kidName }: { stars: number; kidName: string }) {
  useEffect(() => {
    const line = stars === 3 ? `Three stars! ${praiseLine(kidName)}` : stars === 2 ? `Two stars! ${praiseLine(kidName)}` : `Mission complete! ${praiseLine(kidName)}`;
    speak(line, 'celebrate');
    const t = [0, 1, 2].filter((i) => i < stars).map((i) => setTimeout(() => sfx.collect(), 500 + i * 350));
    return () => t.forEach(clearTimeout);
  }, [stars, kidName]);
  return (
    <div className="sp-win">
      <Confetti count={70} />
      <div className="sp-win-card">
        <div className="sp-win-cosmo"><Cosmo mood="cheer" /></div>
        <h2>Mission complete!</h2>
        <div className="sp-win-stars">
          {[0, 1, 2].map((i) => <span key={i} className={i < stars ? 'on' : ''} style={{ animationDelay: `${0.5 + i * 0.35}s` }}>★</span>)}
        </div>
      </div>
    </div>
  );
}
