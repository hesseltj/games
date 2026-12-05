import { GAMES } from '../core/games';
import { CURRENCIES, SUBJECT_BY_ID } from '../core/subjects';
import type { Kid, Subject } from '../core/types';
import { gameAvailable } from '../core/skills';
import { kidGrade } from '../core/useRound';
import { sfx } from '../audio/sfx';
import { speak } from '../audio/speech';
import { Em, emo } from '../ui/Obj';
import { Scenery } from '../ui/Scenery';

export function SubjectMenu({ kid, subject, onPlay, onBack }: { kid: Kid; subject: Subject; onPlay: (gameId: string) => void; onBack: () => void }) {
  const info = SUBJECT_BY_ID[subject];
  const currency = CURRENCIES.find((c) => c.id === info.currency)!;
  const grade = kidGrade(kid, subject);
  // Games for older kids are hidden; "coming soon" games show at the end.
  const games = GAMES.filter((g) => g.subject === subject && (!g.ready || gameAvailable(g.id, subject, grade)))
    .sort((a, b) => Number(b.ready) - Number(a.ready));
  return (
    <div className="screen subject" style={{ background: `linear-gradient(180deg, ${info.color}33, #fff8e7)` }}>
      <Scenery kind="meadow" />
      <div className="topbar">
        <button className="icon-btn" onClick={() => { sfx.tap(); onBack(); }} aria-label="Home"><Em e="🏠" /></button>
        <h1 className="title small">{emo(info.emoji)} {info.name}</h1>
        <span className="earn-note">Earn {emo(currency.emoji)}</span>
      </div>
      <div className="game-grid">
        {games.map((g) => (
          <button key={g.id} className={`game-card ${g.ready ? '' : 'soon'}`} style={{ borderColor: info.color }}
            onClick={() => {
              sfx.tap();
              if (g.ready) onPlay(g.id);
              else speak(`${g.name} is coming soon!`);
            }}>
            <span className="game-emoji">{emo(g.emoji)}</span>
            <span className="game-name">{g.name}</span>
            <span className="game-blurb">{g.ready ? g.blurb : 'Coming soon!'}</span>
            {!g.ready && <span className="soon-badge"><Em e="🔒" /></span>}
          </button>
        ))}
      </div>
    </div>
  );
}
