// Planet trading cards: one for every world visited, with real numbers and a size-vs-Earth picture.
import { useState } from 'react';
import { sfx } from '../../audio/sfx';
import { speak, stopSpeaking } from '../../audio/speech';
import { Planet } from '../art/Planet';
import { Starfield } from '../art/Starfield';
import type { LevelId } from '../ids';
import { LEVELS, type LevelInfo } from '../levels';

const ROWS: { key: keyof LevelInfo['card']; icon: string; label: string }[] = [
  { key: 'distance', icon: '📏', label: 'How far' },
  { key: 'size', icon: '⭕', label: 'How big' },
  { key: 'day', icon: '🌗', label: 'One day' },
  { key: 'year', icon: '🔄', label: 'One year' },
  { key: 'moons', icon: '🌙', label: 'Moons' },
  { key: 'temp', icon: '🌡️', label: 'Temperature' },
];

export function cardSpeech(l: LevelInfo) {
  const c = l.card;
  return `${l.name}. ${c.kind}. ${c.size}. ${c.temp}. ${c.wow}`.replace(/\(.*?\)/g, '');
}

/** Earth next to the planet, drawn to scale (the Sun is too big, so we show a slice of it). */
function SizeCompare({ l }: { l: LevelInfo }) {
  const ratio = l.card.vsEarth;
  if (l.id === 'earth') return null;
  const big = ratio >= 1;
  const earthPx = big ? Math.max(6, Math.min(40, 110 / ratio)) : 40;
  const otherPx = big ? Math.min(110, earthPx * ratio) : Math.max(5, 40 * ratio);
  const sun = l.id === 'sun';
  return (
    <div className="sp-size">
      <div className="sp-size-row">
        <span className="sp-size-body" style={{ width: earthPx, height: earthPx }}><Planet id="earth" /></span>
        {sun
          ? <span className="sp-size-sun"><Planet id="sun" /></span>
          : <span className="sp-size-body" style={{ width: otherPx, height: otherPx }}><Planet id={l.id} /></span>}
      </div>
      <span className="sp-size-label">{sun ? 'Earth is a tiny dot next to the Sun!' : `Earth and ${l.name}, drawn to size`}</span>
    </div>
  );
}

export function PlanetCardView({ l, fresh }: { l: LevelInfo; fresh?: boolean }) {
  return (
    <div className={`sp-card ${fresh ? 'fresh' : ''}`} style={{ ['--pc' as string]: l.color }}>
      <div className="sp-card-top">
        <Starfield />
        <span className="sp-card-planet"><Planet id={l.id} /></span>
        <span className="sp-card-n">#{l.n}</span>
      </div>
      <h3>{l.name}</h3>
      <span className="sp-card-kind">{l.card.kind}</span>
      <dl className="sp-card-rows">
        {ROWS.map((r) => (
          <div key={r.key}><dt><span>{r.icon}</span>{r.label}</dt><dd>{l.card[r.key]}</dd></div>
        ))}
      </dl>
      <SizeCompare l={l} />
      <p className="sp-card-wow">🤩 {l.card.wow}</p>
    </div>
  );
}

export function PlanetCards({ stars, focus, onBack }: { stars: Partial<Record<LevelId, number>>; focus?: LevelId; onBack: () => void }) {
  const [open, setOpen] = useState<LevelInfo | null>(() => LEVELS.find((l) => l.id === focus) ?? null);
  const got = LEVELS.filter((l) => stars[l.id]).length;
  return (
    <div className="screen sp-cards-screen">
      <Starfield />
      <div className="sp-topbar">
        <button className="icon-btn" onClick={() => { sfx.tap(); stopSpeaking(); onBack(); }} aria-label="Back">⬅️</button>
        <h1>🃏 Planet Cards</h1>
        <span className="sp-chip">{got}/{LEVELS.length}</span>
      </div>
      <div className="sp-card-grid">
        {LEVELS.map((l) => {
          const have = !!stars[l.id];
          return (
            <button key={l.id} className={`sp-mini-card ${have ? '' : 'locked'}`} style={{ ['--pc' as string]: l.color }}
              onClick={() => {
                sfx.tap();
                if (!have) { speak(`Finish mission ${l.n} to get this card!`); return; }
                setOpen(l);
                speak(cardSpeech(l));
              }}>
              <span className="sp-mini-planet">{have ? <Planet id={l.id} /> : <span className="sp-mini-q">?</span>}</span>
              <span className="sp-mini-name">{have ? l.name : `Mission ${l.n}`}</span>
            </button>
          );
        })}
      </div>
      {open && (
        <div className="sheet-backdrop" onClick={() => { stopSpeaking(); setOpen(null); }}>
          <div className="sp-card-sheet" onClick={(e) => e.stopPropagation()}>
            <PlanetCardView l={open} />
            <div className="sp-card-actions">
              <button className="big-btn alt" onClick={() => speak(cardSpeech(open))}>🔊 Read to me</button>
              <button className="big-btn go" onClick={() => { sfx.tap(); stopSpeaking(); setOpen(null); }}>✓ Done</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
