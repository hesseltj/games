import { useEffect } from 'react';
import type { Kid } from '../core/types';
import { KidAvatar } from '../ui/KidAvatar';
import { nameForVoice, speak } from '../audio/speech';
import { breakLine } from '../audio/lines';
import { sfx } from '../audio/sfx';
import { Em } from '../ui/Obj';
import { Scenery } from '../ui/Scenery';

/** Shown when the daily play-time limit is reached. Friendly, not a punishment. */
export function BreakTime({ kid, onHome, onHouse }: { kid: Kid; onHome: () => void; onHouse: () => void }) {
  useEffect(() => { speak(breakLine(nameForVoice(kid.name))); }, [kid.name]);
  return (
    <div className="screen break-time">
      <Scenery kind="night" />
      <div className="break-moon"><Em e="🌙" /></div>
      <h1 className="title">Time for a break!</h1>
      <KidAvatar kid={kid} size={150} />
      <p className="break-text">You played great today. The games will be ready again tomorrow. You can still visit your house and the shop!</p>
      <div className="reward-actions">
        <button className="big-btn" onClick={() => { sfx.tap(); onHouse(); }}><Em e="🏠" /> My house</button>
        <button className="big-btn alt" onClick={() => { sfx.tap(); onHome(); }}>Home</button>
      </div>
    </div>
  );
}
