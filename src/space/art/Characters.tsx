// The Space Chase cast: the rocket (with the kid's face in the window), Cosmo the robot copilot,
// the Bloops (friendly water aliens from Europa), their bubble ship, the singing shell, rovers and the sub.
import type { AvatarConfig } from '../../core/types';
import { Avatar } from '../../ui/Avatar';
import { useSvgId } from './Planet';

const INK = '#2d3a6b';
const st = { stroke: INK, strokeWidth: 3.5, strokeLinejoin: 'round' as const };

/** The kid's face, clipped into a round window. */
export function KidFace({ avatar, cx, cy, r }: { avatar: AvatarConfig; cx: number; cy: number; r: number }) {
  const id = useSvgId();
  const s = (r * 1.02) / 34;
  return (
    <g>
      <defs><clipPath id={id}><circle cx={cx} cy={cy} r={r} /></clipPath></defs>
      <g clipPath={`url(#${id})`}>
        <circle cx={cx} cy={cy} r={r} fill="#bfe6ff" />
        <g transform={`translate(${cx - 60 * s} ${cy - 56 * s})`}><Avatar config={avatar} size={120 * s} /></g>
      </g>
    </g>
  );
}

/** The kids' rocket, nose up. `flame` 0–1 sets the exhaust. */
export function Rocket({ avatar, flame = 0, className }: { avatar?: AvatarConfig; flame?: number; className?: string }) {
  return (
    <svg viewBox="0 0 100 170" width="100%" height="100%" className={className} style={{ overflow: 'visible' }} aria-hidden="true">
      {flame > 0 && (
        <g className="sp-flame" style={{ transformOrigin: '50px 124px', transform: `scaleY(${0.5 + flame * 0.7})` }}>
          <path d="M37 122 Q50 186 63 122 Z" fill="#ff7b1c" />
          <path d="M43 122 Q50 162 57 122 Z" fill="#ffe14d" />
        </g>
      )}
      <path {...st} d="M30 82 L7 118 L10 136 L33 118 Z" fill="#ef4444" />
      <path {...st} d="M70 82 L93 118 L90 136 L67 118 Z" fill="#ef4444" />
      <path {...st} d="M38 112 L62 112 L58 127 L42 127 Z" fill="#94a3b8" />
      <path {...st} d="M50 4 C73 24 79 62 74 116 L26 116 C21 62 27 24 50 4 Z" fill="#f8fafc" />
      <path {...st} d="M50 4 C61 14 67 26 70 38 L30 38 C33 26 39 14 50 4 Z" fill="#ef4444" />
      <path d="M25.6 96 L74.4 96 L74.2 105 L25.8 105 Z" fill="#5b8def" />
      <circle cx="50" cy="66" r="18" fill="#bfe6ff" stroke={INK} strokeWidth="4.5" />
      {avatar && <KidFace avatar={avatar} cx={50} cy={66} r={15.5} />}
      <circle cx="50" cy="66" r="18" fill="none" stroke="#cbd5e1" strokeWidth="2" />
      <path d="M39 57 Q43 51 50 50" stroke="#fff" strokeWidth="3.5" fill="none" strokeLinecap="round" opacity="0.85" />
      <path {...st} d="M46 108 L54 108 L54 132 L46 132 Z" fill="#ef4444" />
    </svg>
  );
}

export type CosmoMood = 'happy' | 'worried' | 'sad' | 'cheer';

/** Cosmo, the little hovering robot copilot. */
export function Cosmo({ mood = 'happy', className }: { mood?: CosmoMood; className?: string }) {
  const eye = '#5ef0ff';
  return (
    <svg viewBox="0 0 100 130" width="100%" height="100%" className={className} style={{ overflow: 'visible' }} aria-hidden="true">
      <line x1="50" y1="18" x2="50" y2="6" stroke={INK} strokeWidth="3.5" />
      <circle cx="50" cy="5" r="6" fill="#f43f5e" stroke={INK} strokeWidth="2.5" className="sp-blink-light" />
      <rect {...st} x="6" y="34" width="12" height="22" rx="5" fill="#5b8def" />
      <rect {...st} x="82" y="34" width="12" height="22" rx="5" fill="#5b8def" />
      <rect {...st} x="14" y="16" width="72" height="58" rx="22" fill="#e7edf7" />
      <rect x="22" y="26" width="56" height="39" rx="14" fill="#1e293b" />
      {mood === 'sad' ? (
        <g stroke={eye} strokeWidth="3.5" fill="none" strokeLinecap="round">
          <path d="M32 42 Q38 48 44 42" /><path d="M56 42 Q62 48 68 42" /><path d="M43 58 Q50 53 57 58" />
        </g>
      ) : (
        <g className="sp-blink">
          <ellipse cx="38" cy="44" rx={mood === 'worried' ? 5 : 6.5} ry={mood === 'worried' ? 7 : 8.5} fill={eye} />
          <ellipse cx="62" cy="44" rx={mood === 'worried' ? 5 : 6.5} ry={mood === 'worried' ? 7 : 8.5} fill={eye} />
          {mood === 'worried' && <g stroke={eye} strokeWidth="2.5" strokeLinecap="round"><path d="M31 33 L42 36" /><path d="M69 33 L58 36" /></g>}
          {mood === 'worried'
            ? <path d="M43 58 Q50 54 57 58" stroke={eye} strokeWidth="3" fill="none" strokeLinecap="round" />
            : <path d={mood === 'cheer' ? 'M41 54 Q50 64 59 54 Z' : 'M42 55 Q50 61 58 55'} stroke={eye} strokeWidth="3" fill={mood === 'cheer' ? eye : 'none'} strokeLinecap="round" />}
        </g>
      )}
      <rect x="44" y="73" width="12" height="6" fill="#94a3b8" stroke={INK} strokeWidth="2.5" />
      <g stroke={INK} strokeWidth="7" strokeLinecap="round" fill="none">
        <path d={mood === 'cheer' ? 'M27 86 Q14 76 12 64' : 'M27 88 Q14 92 12 102'} />
        <path d={mood === 'cheer' ? 'M73 86 Q86 76 88 64' : 'M73 88 Q86 92 88 102'} />
      </g>
      <g stroke="#e7edf7" strokeWidth="3.5" strokeLinecap="round" fill="none">
        <path d={mood === 'cheer' ? 'M27 86 Q14 76 12 64' : 'M27 88 Q14 92 12 102'} />
        <path d={mood === 'cheer' ? 'M73 86 Q86 76 88 64' : 'M73 88 Q86 92 88 102'} />
      </g>
      <rect {...st} x="26" y="78" width="48" height="34" rx="14" fill="#5b8def" />
      <circle cx="50" cy="94" r="6.5" fill="#facc15" stroke={INK} strokeWidth="2.5" className="sp-blink-light" />
      <path d="M44 118 Q50 134 56 118 Z" fill="#ffb627" className="sp-flame" style={{ transformOrigin: '50px 118px' }} />
      <ellipse cx="50" cy="115" rx="14" ry="5" fill="#94a3b8" stroke={INK} strokeWidth="2.5" />
    </svg>
  );
}

export type BloopKind = 'zib' | 'pip' | 'purple' | 'gold';
const BLOOP_COLORS: Record<BloopKind, [string, string]> = {
  zib: ['#2dd4bf', '#0f9b8e'], pip: ['#f9a8d4', '#e2649c'], purple: ['#b79cff', '#7c5bd6'], gold: ['#fcd34d', '#d79a10'],
};

/** A Bloop: a friendly glowing water alien from Europa's ocean. */
export function Bloop({ kind = 'zib', cheer, className }: { kind?: BloopKind; cheer?: boolean; className?: string }) {
  const [body, dark] = BLOOP_COLORS[kind];
  return (
    <svg viewBox="0 0 100 104" width="100%" height="100%" className={className} style={{ overflow: 'visible' }} aria-hidden="true">
      <path d="M50 16 Q52 4 63 2" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="64" cy="3" r="6.5" fill="#fde047" stroke={INK} strokeWidth="2" className="sp-bulb" />
      <path {...st} d="M14 54 Q-4 40 2 68 Q8 62 14 62 Z" fill={dark} />
      <path {...st} d="M86 54 Q104 40 98 68 Q92 62 86 62 Z" fill={dark} />
      <path {...st} d="M30 90 Q32 102 38 94 M46 92 Q50 104 54 92 M62 94 Q68 102 70 90" fill={body} />
      <path {...st} d="M50 14 C80 14 92 38 90 60 C88 84 72 94 50 94 C28 94 12 84 10 60 C8 38 20 14 50 14 Z" fill={body} />
      <ellipse cx="50" cy="72" rx="24" ry="15" fill="#ffffff" opacity="0.3" />
      <g fill={dark} opacity="0.5"><circle cx="24" cy="36" r="4" /><circle cx="76" cy="34" r="3" /><circle cx="70" cy="80" r="3.5" /></g>
      <circle cx="36" cy="46" r="12" fill="#fff" stroke={INK} strokeWidth="2.5" />
      <circle cx="64" cy="46" r="12" fill="#fff" stroke={INK} strokeWidth="2.5" />
      <circle cx="38" cy="48" r="6" fill={INK} /><circle cx="66" cy="48" r="6" fill={INK} />
      <circle cx="40" cy="45" r="2.2" fill="#fff" /><circle cx="68" cy="45" r="2.2" fill="#fff" />
      <ellipse cx="24" cy="62" rx="6" ry="4" fill="#ff8fa3" opacity="0.6" /><ellipse cx="76" cy="62" rx="6" ry="4" fill="#ff8fa3" opacity="0.6" />
      {cheer
        ? <path d="M40 62 Q50 78 60 62 Z" fill="#7a1f3d" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
        : <path d="M41 64 Q50 72 59 64" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />}
    </svg>
  );
}

/** The Bloops' ship: a saucer with a dome full of water (a clue!). */
export function AlienShip({ className }: { className?: string }) {
  const id = useSvgId();
  return (
    <svg viewBox="0 0 160 120" width="100%" height="100%" className={className} style={{ overflow: 'visible' }} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#a5f3fc" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.9" />
        </linearGradient>
        <clipPath id={`${id}d`}><path d="M34 74 A46 52 0 0 1 126 74 Z" /></clipPath>
      </defs>
      <path {...st} d="M16 78 L-4 62 L0 92 Z" fill="#8b5cf6" />
      <path {...st} d="M144 78 L164 62 L160 92 Z" fill="#8b5cf6" />
      <path d="M34 74 A46 52 0 0 1 126 74 Z" fill={`url(#${id}w)`} />
      <g clipPath={`url(#${id}d)`}>
        <g transform="translate(58 30) scale(0.44)"><Bloop kind="zib" /></g>
        <g className="sp-bubbles" fill="#fff" opacity="0.75"><circle cx="48" cy="64" r="3" /><circle cx="110" cy="58" r="4" /><circle cx="100" cy="40" r="2.5" /><circle cx="56" cy="44" r="2" /></g>
      </g>
      <path d="M34 74 A46 52 0 0 1 126 74" fill="none" stroke={INK} strokeWidth="3.5" />
      <path d="M50 44 Q60 32 74 30" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.8" />
      <ellipse {...st} cx="80" cy="82" rx="70" ry="19" fill="#a78bfa" />
      <ellipse cx="80" cy="77" rx="60" ry="9" fill="#c4b5fd" />
      <g className="sp-lights">
        {['#facc15', '#34d399', '#f472b6', '#38bdf8', '#facc15'].map((c, i) => (
          <circle key={i} cx={36 + i * 22} cy={88} r="5" fill={c} stroke={INK} strokeWidth="2" style={{ animationDelay: `${i * 0.15}s` }} />
        ))}
      </g>
    </svg>
  );
}

/** Pip's singing seashell. */
export function Shell({ singing, className }: { singing?: boolean; className?: string }) {
  const id = useSvgId();
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" className={className} style={{ overflow: 'visible' }} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fbcfe8" /><stop offset="100%" stopColor="#c084fc" />
        </linearGradient>
        <radialGradient id={`${id}g`}><stop offset="30%" stopColor="#fbcfe8" stopOpacity="0.9" /><stop offset="100%" stopColor="#fbcfe8" stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="52" cy="52" r="52" fill={`url(#${id}g)`} className="sp-shell-glow" />
      <path {...st} d="M18 72 C10 42 38 14 66 20 C88 25 94 50 82 66 C72 80 44 88 18 72 Z" fill={`url(#${id}s)`} />
      <path d="M66 28 C82 34 82 56 66 60 C55 63 49 53 56 47 C60 43 67 46 64 52" stroke={INK} strokeWidth="2.8" fill="none" strokeLinecap="round" />
      <g stroke="#9d4edd" strokeWidth="2.2" opacity="0.6" strokeLinecap="round">
        <path d="M28 72 L48 52" /><path d="M40 78 L54 58" /><path d="M22 60 L44 46" /><path d="M30 44 L50 40" />
      </g>
      <path d="M18 72 Q30 90 54 84" stroke={INK} strokeWidth="3" fill="#fde7f3" />
      {singing && (
        <g className="sp-notes" fill="#7c3aed" fontSize="20" fontWeight="800">
          <text x="80" y="20">♪</text><text x="10" y="26" style={{ animationDelay: '0.5s' }}>♫</text><text x="88" y="50" style={{ animationDelay: '1s' }}>♪</text>
        </g>
      )}
    </svg>
  );
}

/** Top-down rover, pointing up. */
export function RoverTop({ avatar, className }: { avatar?: AvatarConfig; className?: string }) {
  return (
    <svg viewBox="0 0 100 120" width="100%" height="100%" className={className} style={{ overflow: 'visible' }} aria-hidden="true">
      {[14, 50, 86].map((y) => (
        <g key={y}>
          <rect {...st} x="2" y={y - 2} width="16" height="24" rx="5" fill="#334155" />
          <rect {...st} x="82" y={y - 2} width="16" height="24" rx="5" fill="#334155" />
        </g>
      ))}
      <rect {...st} x="16" y="14" width="68" height="94" rx="14" fill="#f1f5f9" />
      <rect {...st} x="24" y="48" width="52" height="52" rx="6" fill="#1e40af" />
      <g stroke="#60a5fa" strokeWidth="2" opacity="0.8"><path d="M50 48 V100" /><path d="M24 74 H76" /><path d="M37 48 V100" /><path d="M63 48 V100" /></g>
      <circle cx="50" cy="31" r="15" fill="#bfe6ff" stroke={INK} strokeWidth="3.5" />
      {avatar && <KidFace avatar={avatar} cx={50} cy={31} r={12.5} />}
      <circle cx="50" cy="31" r="15" fill="none" stroke={INK} strokeWidth="3.5" />
      <path d="M76 18 L88 6" stroke={INK} strokeWidth="3" /><circle cx="89" cy="5" r="5" fill="#facc15" stroke={INK} strokeWidth="2" />
    </svg>
  );
}

/** A little yellow submarine facing right. */
export function Sub({ avatar, className }: { avatar?: AvatarConfig; className?: string }) {
  return (
    <svg viewBox="0 0 150 100" width="100%" height="100%" className={className} style={{ overflow: 'visible' }} aria-hidden="true">
      <g className="sp-prop" style={{ transformOrigin: '12px 54px' }}>
        <ellipse {...st} cx="12" cy="40" rx="6" ry="13" fill="#94a3b8" /><ellipse {...st} cx="12" cy="68" rx="6" ry="13" fill="#94a3b8" />
      </g>
      <path {...st} d="M24 54 L14 54" />
      <path {...st} d="M30 34 L18 20 L34 26 Z" fill="#f59e0b" />
      <path {...st} d="M30 74 L18 88 L34 82 Z" fill="#f59e0b" />
      <rect {...st} x="62" y="10" width="30" height="22" rx="8" fill="#fbbf24" />
      <path d="M78 10 L78 0 L90 0" stroke={INK} strokeWidth="3" fill="none" />
      <ellipse {...st} cx="76" cy="56" rx="56" ry="30" fill="#facc15" />
      <circle cx="56" cy="56" r="6" fill="#bfe6ff" stroke={INK} strokeWidth="2.5" />
      <circle cx="104" cy="54" r="17" fill="#bfe6ff" stroke={INK} strokeWidth="3.5" />
      {avatar && <KidFace avatar={avatar} cx={104} cy={54} r={14.5} />}
      <circle cx="104" cy="54" r="17" fill="none" stroke={INK} strokeWidth="3.5" />
      <circle cx="130" cy="52" r="5" fill="#fef9c3" stroke={INK} strokeWidth="2" />
    </svg>
  );
}

/** A sparkly diamond. */
export function Diamond({ className, color = '#a5f3fc' }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 60 60" width="100%" height="100%" className={className} style={{ overflow: 'visible' }} aria-hidden="true">
      <path d="M12 22 L22 8 L38 8 L48 22 L30 54 Z" fill={color} stroke="#0e7490" strokeWidth="3" strokeLinejoin="round" />
      <path d="M12 22 H48 M22 8 L26 22 L30 54 M38 8 L34 22 L30 54" stroke="#0e7490" strokeWidth="1.8" fill="none" opacity="0.7" />
      <path d="M22 8 L26 22 L12 22 Z" fill="#fff" opacity="0.55" />
      <path d="M44 2 L46 7 L51 9 L46 11 L44 16 L42 11 L37 9 L42 7 Z" fill="#fff" className="sp-twinkle" />
    </svg>
  );
}
