// Before each mission: the planet up close, three quick facts (read aloud) and how to play.
import { useEffect } from 'react';
import { sfx } from '../../audio/sfx';
import { speak, stopSpeaking } from '../../audio/speech';
import { Cosmo } from '../art/Characters';
import { Planet } from '../art/Planet';
import { Starfield } from '../art/Starfield';
import type { LevelInfo } from '../levels';

export function Briefing({ level, best, onStart, onBack, onStory }: {
  level: LevelInfo; best: number; onStart: () => void; onBack: () => void; onStory: () => void;
}) {
  const intro = `Mission ${level.n}: ${level.name}! ${level.brief.join(' ')}`;
  useEffect(() => {
    const t = setTimeout(() => speak(intro), 350);
    return () => { clearTimeout(t); stopSpeaking(); };
  }, [intro]);

  return (
    <div className="screen sp-brief" style={{ ['--pc' as string]: level.color }}>
      <Starfield drift="left" speed={0.3} />
      <div className="sp-topbar">
        <button className="icon-btn" onClick={() => { sfx.tap(); onBack(); }} aria-label="Back to the map">🗺️</button>
        <span className="sp-chip">Mission {level.n} of 11</span>
        <button className="icon-btn" onClick={() => { sfx.tap(); onStory(); }} aria-label="Watch the story">📖</button>
      </div>
      <div className="sp-brief-main">
        <div className="sp-brief-planet"><Planet id={level.id} /></div>
        <div className="sp-brief-info">
          <h1>{level.name}</h1>
          <span className="sp-brief-game">🎮 {level.game}</span>
          {best > 0 && <span className="sp-brief-best">{[1, 2, 3].map((k) => <b key={k} className={k <= best ? 'on' : ''}>★</b>)}</span>}
          <ul className="sp-brief-facts">
            {level.brief.map((f, k) => (
              <li key={k} style={{ animationDelay: `${0.3 + k * 0.25}s` }} onClick={() => speak(f)}><span>💡</span>{f}</li>
            ))}
          </ul>
          <div className="sp-brief-how">
            <span className="sp-brief-cosmo"><Cosmo /></span>
            <p><b>{level.howIcon} How to play</b>{level.how}</p>
          </div>
        </div>
      </div>
      <div className="sp-brief-actions">
        <button className="icon-btn sp-say" onClick={() => speak(intro)} aria-label="Read it again">🔊</button>
        <button className="big-btn go sp-launch" onClick={() => { sfx.boost(); stopSpeaking(); onStart(); }}>🚀 {best > 0 ? 'Play again' : 'Start mission'}</button>
      </div>
    </div>
  );
}
