// The Space Chase map: a winding path from Earth out to Pluto (and the secret stop at Europa).
import { useEffect, useRef } from 'react';
import { sfx } from '../../audio/sfx';
import { speak } from '../../audio/speech';
import type { Kid } from '../../core/types';
import { AlienShip, Rocket } from '../art/Characters';
import { Planet } from '../art/Planet';
import { Starfield } from '../art/Starfield';
import { SPACE_LEVEL_IDS, type LevelId } from '../ids';
import { LEVELS } from '../levels';

const GAP = 150;
const PAD = 110;
const XS = [50, 74, 30, 68, 28, 66, 34, 72, 30, 64, 46];
const JUPITER = SPACE_LEVEL_IDS.indexOf('jupiter');
const PLUTO = SPACE_LEVEL_IDS.indexOf('pluto');

export function MissionMap({ kid, stars, onPick, onBack, onCards, onEnding }: {
  kid: Kid;
  stars: Partial<Record<LevelId, number>>;
  onPick: (id: LevelId) => void;
  onBack: () => void;
  onCards: () => void;
  onEnding: () => void;
}) {
  const done = LEVELS.filter((l) => stars[l.id]).length;
  const next = LEVELS.findIndex((l) => !stars[l.id]);
  const here = next === -1 ? LEVELS.length - 1 : Math.max(0, next - 1);
  const total = LEVELS.reduce((a, l) => a + (stars[l.id] ?? 0), 0);
  const n = LEVELS.length;
  const height = PAD * 2 + GAP * (n - 1);
  const yOf = (i: number) => PAD + GAP * (n - 1 - i);
  const scroller = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    nextRef.current?.scrollIntoView({ block: 'center' });
    const t = setTimeout(() => {
      if (next === -1) speak('You finished every mission! Amazing, Captain!');
      else if (next === 0) speak('Tap Earth to start your first mission!');
      else speak(`Next stop: ${LEVELS[next].name}!`);
    }, 400);
    return () => clearTimeout(t);
  }, [next]);

  // A smooth dashed path through every stop.
  let d = `M ${XS[0]} ${yOf(0)}`;
  for (let i = 1; i < n; i++) {
    const y0 = yOf(i - 1);
    const y1 = yOf(i);
    d += ` C ${XS[i - 1]} ${y0 - GAP / 2}, ${XS[i]} ${y1 + GAP / 2}, ${XS[i]} ${y1}`;
  }
  const doneD = next === -1 ? d : d.split(' C ').slice(0, Math.max(1, next)).join(' C ');
  const alienAt = next >= 0 && next <= JUPITER ? next : -1;

  return (
    <div className="screen sp-map">
      <Starfield />
      <div className="sp-topbar">
        <button className="icon-btn" onClick={() => { sfx.tap(); onBack(); }} aria-label="Home">🏠</button>
        <h1>🚀 Space Chase</h1>
        <span className="sp-chip">★ {total}/{n * 3}</span>
      </div>
      <div className="sp-map-scroll" ref={scroller}>
        <div className="sp-map-path" style={{ height }}>
          <svg className="sp-map-line" viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" aria-hidden="true">
            <path d={d} className="todo" vectorEffect="non-scaling-stroke" />
            {done > 0 && <path d={doneD} className="done" vectorEffect="non-scaling-stroke" />}
          </svg>
          {LEVELS.map((l, i) => {
            const got = stars[l.id] ?? 0;
            const open = i === 0 || !!stars[LEVELS[i - 1].id];
            const secret = l.id === 'europa' && !stars.pluto;
            const isNext = i === next;
            const size = l.id === 'sun' ? 104 : l.id === 'jupiter' || l.id === 'saturn' ? 92 : 78;
            return (
              <button key={l.id} ref={isNext ? nextRef : undefined}
                className={`sp-node ${open ? 'open' : 'locked'} ${isNext ? 'next' : ''} ${got ? 'done' : ''}`}
                style={{ left: `${XS[i]}%`, top: yOf(i), ['--pc' as string]: l.color }}
                onClick={() => {
                  if (!open) { sfx.boop(); speak(secret ? 'A mystery! Keep exploring to find out.' : `Finish ${LEVELS[i - 1].name} first!`); return; }
                  sfx.tap();
                  onPick(l.id);
                }}
                aria-label={secret ? 'Mystery stop' : `${l.name}${got ? `, ${got} stars` : ''}${open ? '' : ', locked'}`}>
                <span className="sp-node-planet" style={{ width: size, height: size }}>
                  {secret ? <span className="sp-node-mystery">❓</span> : <Planet id={l.id} />}
                </span>
                <span className="sp-node-label">{secret ? '???' : l.name}</span>
                {got > 0 && <span className="sp-node-stars">{[1, 2, 3].map((k) => <b key={k} className={k <= got ? 'on' : ''}>★</b>)}</span>}
                {!open && !secret && <span className="sp-node-lock">🔒</span>}
                {isNext && <span className="sp-node-go">Play!</span>}
              </button>
            );
          })}
          <div className="sp-map-ship" style={{ left: `${XS[here] + (XS[here] > 50 ? -17 : 17)}%`, top: yOf(here) - 10 }}>
            <Rocket avatar={kid.avatar} flame={0.5} />
          </div>
          {alienAt >= 0 && (
            <div className="sp-map-alien" style={{ left: `${Math.max(14, XS[alienAt] - 18)}%`, top: yOf(alienAt) - 40 }}>
              <AlienShip />
            </div>
          )}
          {next > JUPITER && next <= PLUTO && <span className="sp-map-lost" style={{ left: `${XS[JUPITER]}%`, top: yOf(JUPITER) - 70 }}>Where did they go? 🤔</span>}
        </div>
      </div>
      <div className="sp-map-actions">
        <button className="big-btn alt" onClick={() => { sfx.tap(); onCards(); }}>🃏 Planet Cards</button>
        {stars.europa ? <button className="big-btn go" onClick={() => { sfx.tap(); onEnding(); }}>🎬 Ending</button> : null}
      </div>
    </div>
  );
}
