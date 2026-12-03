// Plays one story chapter: animated scenes with characters, a talking dialog box (read aloud), tap to go on.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { sfx } from '../../audio/sfx';
import { speak, stopSpeaking, type Mood as VoiceMood } from '../../audio/speech';
import type { Kid } from '../../core/types';
import { Avatar } from '../../ui/Avatar';
import { Confetti } from '../../ui/Confetti';
import { AlienShip, Bloop, Cosmo, Diamond, Rocket, Shell, type BloopKind } from '../art/Characters';
import { Planet } from '../art/Planet';
import { Starfield } from '../art/Starfield';
import { useStageSize } from '../engine/hooks';
import { fillName, SPEAKER_NAME, type Actor, type Beat, type Chapter, type Mood, type SceneId, type Speaker, type StorySfx } from '../story';
import { SPACE_WEAR } from '../wear';

const SFX: Record<StorySfx, () => void> = {
  whoosh: sfx.whoosh, pop: sfx.pop, shell: sfx.shell, alarm: sfx.alarm, boost: sfx.boost, ping: () => sfx.ping(0.6),
  bloop: sfx.bloop, sparkle: sfx.sparkle, cheer: sfx.cheer, bump: sfx.bump,
};
const VOICE: Record<Mood, VoiceMood> = { happy: 'normal', cheer: 'celebrate', worried: 'encourage', sad: 'encourage' };
const reduceMotion = () => typeof document !== 'undefined' && document.documentElement.classList.contains('reduce-motion');

export function StoryPlayer({ chapter, number, kid, onDone }: { chapter: Chapter; number: number; kid: Kid; onDone: () => void }) {
  const [i, setI] = useState(-1);
  const [chars, setChars] = useState(0);
  const [stageRef, { w, h }] = useStageSize<HTMLDivElement>();
  const beat = i >= 0 ? chapter.beats[i] : null;
  const text = beat ? fillName(beat.text, kid.name) : '';
  const done = useRef(false);

  // Title card, then the first beat.
  useEffect(() => {
    if (i !== -1) return;
    sfx.open();
    const t = setTimeout(() => setI(0), 2400);
    return () => clearTimeout(t);
  }, [i]);

  // Each beat: sound, voice and typewriter text.
  useEffect(() => {
    if (!beat) return;
    if (beat.sfx) SFX[beat.sfx]();
    speak(text, beat.mood ? VOICE[beat.mood] : beat.who === 'narrator' ? 'normal' : 'praise');
    if (reduceMotion()) { setChars(text.length); return; }
    setChars(0);
    const t = setInterval(() => setChars((c) => { if (c >= text.length) { clearInterval(t); return c; } return c + 1; }), 26);
    return () => clearInterval(t);
  }, [beat, text]);

  useEffect(() => () => stopSpeaking(), []);

  function finish() {
    if (done.current) return;
    done.current = true;
    stopSpeaking();
    onDone();
  }
  function next() {
    if (i === -1) { setI(0); return; }
    if (chars < text.length) { setChars(text.length); return; }
    sfx.tap();
    if (i + 1 >= chapter.beats.length) finish();
    else setI(i + 1);
  }

  const u = Math.min(w, h);
  const scene: SceneId = beat?.scene ?? chapter.beats[0].scene;
  return (
    <div className="screen sp-story" onClick={next}>
      <div className="sp-story-stage" ref={stageRef}>
        <div className={`sp-story-world ${beat?.fx === 'shake' ? 'fx-shake' : ''}`} key={beat?.fx === 'shake' ? `shake${i}` : 'world'}>
          <Scene id={scene} />
          {beat && u > 0 && beat.actors.map((a, k) => <ActorView key={`${i}-${k}-${a.kind}`} actor={a} u={u} kid={kid} beat={beat} />)}
        </div>
        {beat?.fx && beat.fx !== 'shake' && <FxLayer key={`fx${i}`} fx={beat.fx} />}
        {i === -1 && (
          <div className="sp-title-card">
            <span className="sp-title-n">{number === 0 ? 'The Story Begins' : number >= 11 ? 'The Last Chapter' : `Chapter ${number}`}</span>
            <h1>{chapter.title}</h1>
          </div>
        )}
      </div>
      {beat && (
        <div className={`sp-dialog who-${beat.who}`} key={i}>
          <div className="sp-dialog-face"><Face who={beat.who} mood={beat.mood} kid={kid} /></div>
          <div className="sp-dialog-body">
            <span className="sp-dialog-name">{beat.who === 'captain' ? `Captain ${kid.name}` : SPEAKER_NAME[beat.who]}</span>
            <p>
              {text.slice(0, chars)}
              <span className="sp-dialog-ghost">{text.slice(chars)}</span>
            </p>
          </div>
          {chars >= text.length && <span className="sp-dialog-next">{i + 1 >= chapter.beats.length ? '✓' : '▶'}</span>}
        </div>
      )}
      <div className="sp-story-top" onClick={(e) => e.stopPropagation()}>
        <span className="sp-story-dots">{chapter.beats.map((_, k) => <i key={k} className={k <= i ? 'on' : ''} />)}</span>
        <button className="sp-skip" onClick={() => { sfx.tap(); finish(); }}>Skip ⏭</button>
        {beat && <button className="icon-btn sp-say" onClick={() => speak(text)} aria-label="Read it again">🔊</button>}
      </div>
    </div>
  );
}

function Face({ who, mood, kid }: { who: Speaker; mood?: Mood; kid: Kid }): ReactNode {
  switch (who) {
    case 'captain': return <Avatar config={kid.avatar} wear={SPACE_WEAR} size={86} mood={mood === 'cheer' ? 'cheer' : 'happy'} />;
    case 'cosmo': return <Cosmo mood={mood ?? 'happy'} />;
    case 'zib': return <Bloop kind="zib" cheer={mood === 'cheer'} />;
    case 'pip': return <Bloop kind="pip" cheer={mood === 'cheer'} />;
    case 'bloops': return <Bloop kind="purple" cheer />;
    default: return <span className="sp-face-book">📖</span>;
  }
}

function ActorView({ actor: a, u, kid, beat }: { actor: Actor; u: number; kid: Kid; beat: Beat }) {
  const size = (a.size / 100) * u;
  const isShip = a.kind === 'ship';
  const wpx = isShip ? size * 0.59 : a.kind === 'alien' ? size * 1.5 : a.kind === 'bloops' ? size * 1.2 : size;
  const hpx = a.kind === 'alien' ? size : a.kind === 'bloops' ? size * 0.45 : size;
  const mood = beat.who === a.kind ? beat.mood : undefined;
  let art: ReactNode;
  switch (a.kind) {
    case 'ship': {
      const flame = beat.scene === 'base' && a.anim !== 'launch' ? 0 : a.anim === 'launch' || a.anim === 'zoom' || a.anim === 'shake' ? 1 : 0.55;
      art = <Rocket avatar={kid.avatar} flame={flame} />;
      break;
    }
    case 'alien': art = <AlienShip />; break;
    case 'cosmo': art = <Cosmo mood={mood ?? (beat.mood === 'worried' || beat.mood === 'sad' ? beat.mood : 'happy')} />; break;
    case 'captain': art = <Avatar config={kid.avatar} wear={SPACE_WEAR} size={size} mood={mood === 'cheer' || a.anim === 'dance' ? 'cheer' : 'happy'} />; break;
    case 'zib': art = <Bloop kind="zib" cheer={mood === 'cheer'} />; break;
    case 'pip': art = <Bloop kind="pip" cheer={mood === 'cheer' || a.anim === 'dance'} />; break;
    case 'bloops': art = <BloopCrowd dancing={a.anim === 'dance'} />; break;
    case 'shell': art = <Shell singing={a.anim === 'glow'} />; break;
    case 'planet': art = <Planet id={a.body ?? 'earth'} />; break;
    case 'rock': art = <Rock />; break;
    case 'diamonds': art = <div className="sp-diamond-pile">{['#a5f3fc', '#c4b5fd', '#fbcfe8', '#bbf7d0', '#fde68a'].map((c, k) => <span key={c} style={{ animationDelay: `${k * 0.25}s` }}><Diamond color={c} /></span>)}</div>; break;
    case 'sunDot': art = <span className="sp-sundot-big" />; break;
  }
  return (
    <div className="sp-actor" style={{ left: `${a.x}%`, top: `${a.y}%`, width: wpx, height: hpx, zIndex: a.kind === 'planet' ? 0 : 2 }}>
      <div className={`sp-actor-in a-${a.anim ?? 'none'}`} style={{ animationDelay: a.delay ? `${a.delay}s` : undefined }}>
        <div style={{ width: '100%', height: '100%', transform: `${a.rot ? `rotate(${a.rot}deg)` : ''}${a.flip ? ' scaleX(-1)' : ''}` || undefined }}>{art}</div>
      </div>
    </div>
  );
}

function BloopCrowd({ dancing }: { dancing: boolean }) {
  const crowd: { kind: BloopKind; x: number; s: number; d: number }[] = [
    { kind: 'purple', x: 0, s: 0.8, d: 0 }, { kind: 'gold', x: 18, s: 0.95, d: 0.2 }, { kind: 'zib', x: 38, s: 1, d: 0.1 },
    { kind: 'pip', x: 58, s: 0.7, d: 0.3 }, { kind: 'purple', x: 72, s: 0.9, d: 0.15 }, { kind: 'gold', x: 86, s: 0.75, d: 0.35 },
  ];
  return (
    <div className="sp-crowd">
      {crowd.map((c, k) => (
        <span key={k} className={dancing ? 'a-dance' : 'a-bob'} style={{ left: `${c.x}%`, width: `${18 * c.s}%`, height: `${100 * c.s}%`, animationDelay: `${c.d}s` }}>
          <Bloop kind={c.kind} cheer={dancing} />
        </span>
      ))}
    </div>
  );
}

function Rock() {
  return (
    <svg viewBox="0 0 100 90" width="100%" height="100%" aria-hidden="true">
      <path d="M18 20 L52 6 L84 18 L96 50 L78 82 L38 86 L8 62 Z" fill="#8b7d6b" stroke="#2d3a6b" strokeWidth="4" strokeLinejoin="round" />
      <circle cx="40" cy="36" r="9" fill="#6f6355" /><circle cx="66" cy="58" r="7" fill="#6f6355" /><circle cx="32" cy="64" r="5" fill="#6f6355" />
    </svg>
  );
}

function FxLayer({ fx }: { fx: Exclude<Beat['fx'], undefined> }) {
  if (fx === 'confetti') return <Confetti count={80} />;
  if (fx === 'sparkle') {
    return (
      <div className="sp-fx-sparkle">
        {Array.from({ length: 14 }, (_, k) => <span key={k} style={{ left: `${(k * 37) % 100}%`, top: `${(k * 53) % 90}%`, animationDelay: `${(k % 7) * 0.18}s` }}>✨</span>)}
      </div>
    );
  }
  return <div className={`sp-fx-${fx}`} />;
}

/** Painted backgrounds for each place in the story. */
export function Scene({ id }: { id: SceneId }) {
  return (
    <div className={`sp-scene scene-${id}`} key={id}>
      {id !== 'base' && id !== 'clouds' && id !== 'mars' && id !== 'city' && <Starfield drift={id === 'space' ? 'left' : 'none'} speed={0.4} />}
      {id === 'base' && (
        <>
          <span className="sp-base-sun" />
          <span className="sp-base-cloud c1" /><span className="sp-base-cloud c2" />
          <span className="sp-base-hills" />
          <span className="sp-base-ground" />
          <span className="sp-base-tower" />
          <span className="sp-base-sign">🚀 Space Base</span>
        </>
      )}
      {id === 'sun' && <span className="sp-scene-sun"><Planet id="sun" /></span>}
      {id === 'clouds' && <><span className="sp-cloud-band b1" /><span className="sp-cloud-band b2" /><span className="sp-cloud-band b3" /></>}
      {id === 'mars' && <><span className="sp-mars-hills" /><span className="sp-mars-ground" /><span className="sp-mars-moon" /></>}
      {id === 'asteroids' && (
        <div className="sp-scene-rocks">
          {[[8, 20, 7], [24, 70, 10], [44, 14, 5], [62, 80, 8], [80, 30, 11], [92, 64, 6]].map(([x, y, s], k) => (
            <span key={k} style={{ left: `${x}%`, top: `${y}%`, width: `${s}vmin`, height: `${s}vmin`, animationDelay: `${k * 0.7}s` }}><Rock /></span>
          ))}
        </div>
      )}
      {id === 'ice' && <><span className="sp-ice-sky-planet"><Planet id="uranus" /></span><span className="sp-ice-ground" /></>}
      {id === 'wind' && <div className="sp-scene-wind">{Array.from({ length: 10 }, (_, k) => <i key={k} style={{ top: `${8 + k * 9}%`, animationDelay: `${(k * 0.37) % 1.6}s` }} />)}</div>}
      {id === 'pluto' && <><span className="sp-pluto-sun" /><span className="sp-pluto-land" /></>}
      {id === 'europa' && <span className="sp-europa-ice" />}
      {id === 'city' && (
        <div className="sp-city">
          <span className="sp-city-rays" />
          {Array.from({ length: 12 }, (_, k) => <i key={k} className="sp-city-bubble" style={{ left: `${(k * 29) % 100}%`, animationDelay: `${(k * 0.6) % 5}s` }} />)}
          <div className="sp-city-skyline">
            {[[4, 34, 12], [16, 52, 10], [28, 40, 14], [44, 62, 12], [58, 46, 16], [74, 56, 10], [86, 38, 13]].map(([x, hgt, wd], k) => (
              <span key={k} className="sp-city-tower" style={{ left: `${x}%`, height: `${hgt}%`, width: `${wd}%`, animationDelay: `${k * 0.4}s` }}><b /><b /><b /></span>
            ))}
          </div>
          <span className="sp-city-floor" />
          {[[6, 0.9], [92, 1.1], [36, 0.7]].map(([x, s], k) => <span key={k} className="sp-kelp" style={{ left: `${x}%`, transform: `scale(${s})`, animationDelay: `${k * 0.8}s` }} />)}
        </div>
      )}
    </div>
  );
}
