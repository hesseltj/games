// The big celebration after the last chapter.
import { useEffect } from 'react';
import { sfx } from '../../audio/sfx';
import { speak, stopSpeaking } from '../../audio/speech';
import type { Kid } from '../../core/types';
import { Avatar } from '../../ui/Avatar';
import { Confetti } from '../../ui/Confetti';
import { Bloop, Cosmo } from '../art/Characters';
import { Planet } from '../art/Planet';
import type { LevelId } from '../ids';
import { LEVELS } from '../levels';
import { SPACE_WEAR } from '../wear';
import { Scene } from './StoryPlayer';

export function Finale({ kid, stars, onMap, onHome }: { kid: Kid; stars: Partial<Record<LevelId, number>>; onMap: () => void; onHome: () => void }) {
  const total = LEVELS.reduce((a, l) => a + (stars[l.id] ?? 0), 0);
  const max = LEVELS.length * 3;
  useEffect(() => {
    sfx.levelUp();
    const t = setTimeout(() => speak(`The end! Captain ${kid.name}, you explored ${LEVELS.length} worlds and found the Bloops of Europa! You are a real space explorer!`, 'celebrate'), 600);
    return () => { clearTimeout(t); stopSpeaking(); };
  }, [kid.name]);
  return (
    <div className="screen sp-finale">
      <Scene id="city" />
      <Confetti count={90} />
      <div className="sp-finale-card">
        <span className="sp-title-n">The End… for now!</span>
        <h1>Space Explorer {kid.name}!</h1>
        <div className="sp-finale-crew">
          <span className="a-dance"><Avatar config={kid.avatar} wear={SPACE_WEAR} size={96} mood="cheer" /></span>
          <span className="a-dance" style={{ animationDelay: '0.2s' }}><Cosmo mood="cheer" /></span>
          <span className="a-dance" style={{ animationDelay: '0.4s' }}><Bloop kind="zib" cheer /></span>
          <span className="a-dance" style={{ animationDelay: '0.6s' }}><Bloop kind="pip" cheer /></span>
        </div>
        <div className="sp-finale-worlds">
          {LEVELS.map((l, k) => <span key={l.id} style={{ animationDelay: `${0.2 + k * 0.12}s` }} title={l.name}><Planet id={l.id} /></span>)}
        </div>
        <p className="sp-finale-stars">★ {total} of {max} stars{total === max ? ' — a perfect pilot!' : ''}</p>
        {total < max && <p className="sp-finale-tip">Play missions again to collect every star!</p>}
        <p className="sp-finale-tip">🫧 Pip the Bloop is waiting for you at home!</p>
        <div className="sp-finale-actions">
          <button className="big-btn alt" onClick={() => { sfx.tap(); onMap(); }}>🗺️ Map</button>
          <button className="big-btn go" onClick={() => { sfx.tap(); onHome(); }}>🏠 Home</button>
        </div>
      </div>
    </div>
  );
}
