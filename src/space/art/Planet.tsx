import { useId, type ReactNode } from 'react';
import type { BodyId } from '../types';

const INK = '#2d3a6b';

export function useSvgId() {
  return useId().replace(/[^a-zA-Z0-9_-]/g, '');
}

/** A cartoon planet, moon or the Sun, drawn in a 200×200 box (rings and glow spill outside it). */
export function Planet({ id, size, className, title }: { id: BodyId; size?: number | string; className?: string; title?: string }) {
  const uid = useSvgId();
  const g = (n: string) => `${uid}${n}`;
  const url = (n: string) => `url(#${g(n)})`;

  const ball = (light: string, mid: string, dark: string, features?: ReactNode, outline = true) => (
    <>
      <defs>
        <radialGradient id={g('b')} cx="36%" cy="32%" r="78%">
          <stop offset="0%" stopColor={light} />
          <stop offset="55%" stopColor={mid} />
          <stop offset="100%" stopColor={dark} />
        </radialGradient>
        <radialGradient id={g('s')} cx="32%" cy="30%" r="80%">
          <stop offset="62%" stopColor="#000" stopOpacity="0" />
          <stop offset="100%" stopColor="#000" stopOpacity="0.42" />
        </radialGradient>
        <clipPath id={g('c')}><circle cx="100" cy="100" r="84" /></clipPath>
      </defs>
      <circle cx="100" cy="100" r="84" fill={url('b')} />
      {features && <g clipPath={url('c')}>{features}</g>}
      <circle cx="100" cy="100" r="84" fill={url('s')} />
      <ellipse cx="72" cy="62" rx="22" ry="13" fill="#fff" opacity="0.22" transform="rotate(-30 72 62)" />
      {outline && <circle cx="100" cy="100" r="84" fill="none" stroke={INK} strokeWidth="4" opacity="0.85" />}
    </>
  );

  const craters = (list: number[][], fill: string, rim: string) => list.map(([x, y, r], i) => (
    <g key={i}><circle cx={x} cy={y} r={r} fill={fill} /><path d={`M${x - r * 0.8} ${y - r * 0.3} A${r} ${r} 0 0 1 ${x + r * 0.8} ${y - r * 0.3}`} stroke={rim} strokeWidth="2.5" fill="none" /></g>
  ));

  let body: ReactNode;
  switch (id) {
    case 'sun':
      body = (
        <>
          <defs>
            <radialGradient id={g('sun')} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fffbe0" />
              <stop offset="45%" stopColor="#ffe066" />
              <stop offset="80%" stopColor="#ffb020" />
              <stop offset="100%" stopColor="#f97316" />
            </radialGradient>
            <radialGradient id={g('glow')} cx="50%" cy="50%" r="50%">
              <stop offset="45%" stopColor="#ffc533" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#ff8a1c" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="100" cy="100" r="150" fill={url('glow')} className="sp-sun-glow" />
          <g className="sp-rays">
            {Array.from({ length: 12 }, (_, i) => (
              <path key={i} d="M92 12 L100 -18 L108 12 Z" fill="#ffd23f" transform={`rotate(${i * 30} 100 100)`} />
            ))}
          </g>
          <circle cx="100" cy="100" r="86" fill={url('sun')} />
          <g opacity="0.35" fill="#fff6c8">
            <circle cx="70" cy="70" r="16" /><circle cx="128" cy="84" r="12" /><circle cx="96" cy="130" r="14" /><circle cx="140" cy="128" r="8" />
          </g>
          <circle cx="78" cy="118" r="6" fill="#e8590c" opacity="0.45" /><circle cx="132" cy="64" r="4" fill="#e8590c" opacity="0.4" />
        </>
      );
      break;
    case 'mercury':
      body = ball('#d8d4ce', '#9e978f', '#57524c', craters([[70, 70, 14], [122, 58, 9], [132, 122, 17], [80, 138, 11], [104, 100, 6], [52, 108, 8], [156, 92, 7]], '#857d75', '#e3dfd9'));
      break;
    case 'moon':
      body = ball('#f4f4f4', '#c4c4c4', '#7a7a7a', craters([[74, 76, 13], [124, 64, 10], [116, 126, 18], [66, 130, 9], [150, 104, 6]], '#a9a9a9', '#f0f0f0'));
      break;
    case 'charon':
      body = ball('#e2e2e2', '#a3a3a3', '#575757', <>
        <ellipse cx="100" cy="30" rx="60" ry="26" fill="#8b3a2a" opacity="0.55" />
        {craters([[72, 110, 9], [130, 126, 12], [104, 150, 7]], '#8f8f8f', '#e5e5e5')}
      </>);
      break;
    case 'venus':
      body = ball('#fff4c4', '#f1c461', '#a86b16', <g fill="none" strokeLinecap="round">
        <path d="M10 70 Q60 50 110 72 T200 66" stroke="#fff7d6" strokeWidth="12" opacity="0.55" />
        <path d="M0 110 Q50 92 100 112 T200 104" stroke="#e7a63c" strokeWidth="10" opacity="0.5" />
        <path d="M14 144 Q70 128 120 148 T200 140" stroke="#fff7d6" strokeWidth="9" opacity="0.45" />
        <path d="M40 36 Q90 24 140 40" stroke="#e7a63c" strokeWidth="7" opacity="0.4" />
      </g>);
      break;
    case 'earth':
      body = ball('#8fd0ff', '#2f78dc', '#163c8c', <>
        <g fill="#45c460" stroke="#2c8f45" strokeWidth="2.5" strokeLinejoin="round">
          <path d="M92 58 Q120 50 128 72 Q136 96 120 112 Q112 134 100 142 Q92 122 90 106 Q76 94 80 76 Z" />
          <path d="M34 60 Q56 46 64 64 Q60 80 52 88 Q62 104 56 128 Q44 118 40 100 Q26 86 34 60 Z" />
          <path d="M120 38 Q152 32 168 52 Q164 70 142 66 Q130 60 120 50 Z" />
          <path d="M146 118 Q162 110 168 124 Q158 136 146 128 Z" />
        </g>
        <ellipse cx="100" cy="18" rx="54" ry="12" fill="#fff" />
        <ellipse cx="100" cy="184" rx="50" ry="12" fill="#fff" />
        <g fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity="0.85">
          <path d="M50 46 Q66 40 80 46" /><path d="M110 92 Q128 86 146 94" /><path d="M40 140 Q56 134 70 140" /><path d="M120 158 Q134 152 148 158" />
        </g>
      </>);
      break;
    case 'mars':
      body = ball('#ffa36b', '#d4552b', '#6e200c', <>
        <g fill="#9c341a" opacity="0.55">
          <path d="M40 90 Q70 76 96 96 Q80 116 52 112 Z" /><path d="M110 120 Q140 108 160 126 Q140 146 116 138 Z" /><ellipse cx="128" cy="70" rx="18" ry="9" />
        </g>
        <path d="M60 128 Q90 122 120 132" stroke="#7a2410" strokeWidth="3" fill="none" opacity="0.6" />
        <ellipse cx="100" cy="20" rx="46" ry="14" fill="#fff4ee" />
      </>);
      break;
    case 'jupiter': {
      const bands = ['#f3e2c6', '#d9a46c', '#f6ead2', '#b9704a', '#efd9b4', '#c98a5a', '#f5e6cc', '#a8643f', '#e8c9a0', '#cf9a6a'];
      body = ball('#fff1d8', '#e2b98a', '#8a5434', <>
        {bands.map((c, i) => <rect key={i} x="0" y={10 + i * 18} width="200" height="18" fill={c} opacity="0.92" />)}
        <g fill="none" stroke="#fff4e0" strokeWidth="2" opacity="0.6">
          <path d="M0 47 Q40 42 80 48 T160 46 T220 48" /><path d="M0 101 Q50 96 100 102 T200 100" /><path d="M0 137 Q40 132 90 138 T200 136" />
        </g>
        <g className="sp-grs">
          <ellipse cx="128" cy="128" rx="24" ry="14" fill="#c2410c" stroke="#f8d2b0" strokeWidth="3.5" />
          <ellipse cx="128" cy="128" rx="12" ry="6" fill="#e2622a" />
        </g>
      </>);
      break;
    }
    case 'saturn': {
      const ringSet = (
        <g fill="none">
          <ellipse cx="100" cy="100" rx="160" ry="38" stroke="#e9d8a6" strokeWidth="12" />
          <ellipse cx="100" cy="100" rx="142" ry="32" stroke="#c9a96e" strokeWidth="9" />
          <ellipse cx="100" cy="100" rx="126" ry="27" stroke="#f3e5bf" strokeWidth="7" />
          <ellipse cx="100" cy="100" rx="168" ry="41" stroke={INK} strokeWidth="2.5" opacity="0.5" />
        </g>
      );
      body = (
        <>
          <defs>
            <clipPath id={g('front')}><rect x="-120" y="100" width="440" height="200" /></clipPath>
          </defs>
          <g transform="rotate(-16 100 100)">{ringSet}</g>
          {ball('#fff4cf', '#e6bd68', '#94691f', <g opacity="0.6">
            <rect x="0" y="54" width="200" height="12" fill="#d9a441" /><rect x="0" y="86" width="200" height="16" fill="#f4dc9e" />
            <rect x="0" y="122" width="200" height="10" fill="#c99434" /><rect x="0" y="146" width="200" height="14" fill="#f4dc9e" />
          </g>)}
          <g transform="rotate(-16 100 100)"><g clipPath={url('front')}>{ringSet}</g></g>
        </>
      );
      break;
    }
    case 'uranus': {
      const ring = <ellipse cx="100" cy="100" rx="150" ry="22" fill="none" stroke="#d6faff" strokeWidth="4" opacity="0.8" />;
      body = (
        <>
          <defs><clipPath id={g('front')}><rect x="-120" y="100" width="440" height="200" /></clipPath></defs>
          <g transform="rotate(-78 100 100)">{ring}</g>
          {ball('#e2fdff', '#74dbe8', '#1d7f93', <g opacity="0.35">
            <rect x="0" y="40" width="200" height="10" fill="#bff6fb" /><rect x="0" y="150" width="200" height="8" fill="#2aa5b8" />
          </g>)}
          <g transform="rotate(-78 100 100)"><g clipPath={url('front')}>{ring}</g></g>
        </>
      );
      break;
    }
    case 'neptune':
      body = ball('#9fcbff', '#3170e2', '#122a85', <>
        <rect x="0" y="60" width="200" height="14" fill="#5b8ff0" opacity="0.5" />
        <rect x="0" y="130" width="200" height="10" fill="#1f46b8" opacity="0.5" />
        <ellipse cx="72" cy="118" rx="20" ry="11" fill="#162b78" />
        <g fill="none" stroke="#eaf4ff" strokeWidth="4" strokeLinecap="round" opacity="0.85">
          <path d="M88 108 Q100 104 112 108" /><path d="M120 78 Q134 74 146 79" /><path d="M48 92 Q56 89 64 92" />
        </g>
      </>);
      break;
    case 'pluto':
      body = ball('#f5e2c8', '#caa47c', '#6b4527', <>
        <path d="M24 104 Q56 92 84 116 Q72 142 42 140 Q26 128 24 104 Z" fill="#7a4b2e" opacity="0.7" />
        <path d="M120 158 C82 130 84 100 104 98 C114 97 120 106 120 112 C120 106 126 97 138 98 C158 100 158 130 120 158 Z" fill="#fff6e6" stroke="#e8d3b4" strokeWidth="2" />
        <circle cx="150" cy="70" r="6" fill="#a67b55" opacity="0.6" />
      </>);
      break;
    case 'europa':
      body = ball('#fffdf6', '#e9dcc2', '#958772', <g fill="none" strokeLinecap="round">
        <g stroke="#b5653a" strokeWidth="3" opacity="0.7">
          <path d="M10 60 Q60 80 110 64 T200 80" /><path d="M30 150 Q80 110 130 130 T190 110" /><path d="M70 10 Q90 70 80 120 T100 200" />
        </g>
        <g stroke="#c98a5a" strokeWidth="1.8" opacity="0.6">
          <path d="M0 100 Q50 90 100 104 T200 96" /><path d="M130 0 Q120 60 150 110 T160 200" /><path d="M20 30 L70 52" /><path d="M140 160 L190 150" />
        </g>
      </g>);
      break;
  }
  return (
    <svg viewBox="0 0 200 200" width={size ?? '100%'} height={size ?? '100%'} className={className} style={{ overflow: 'visible' }}
      role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      {body}
    </svg>
  );
}
