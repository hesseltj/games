const OUT = '#2d3a6b';

/** Lightens (amt > 0) or darkens (amt < 0) a #rrggbb colour. */
export function shade(hex: string, amt: number) {
  const n = parseInt(hex.replace('#', '').slice(0, 6), 16);
  if (Number.isNaN(n)) return hex;
  const mix = (c: number) => Math.round(amt >= 0 ? c + (255 - c) * amt : c * (1 + amt));
  const r = mix((n >> 16) & 255), g = mix((n >> 8) & 255), b = mix(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

/** The kid's house on the town screen: roof in their theme colour, with shading, a smoking chimney,
 *  flower boxes and a name sign. */
export function House({ name, accent }: { name: string; accent: string }) {
  const id = 'h' + accent.replace('#', '');
  const roofLight = shade(accent, 0.25), roofDark = shade(accent, -0.22);
  const shingles = Array.from({ length: 5 }, (_, row) => {
    const y = 44 + row * 15;
    const half = 18 + row * 21; // the roof widens as it goes down
    const n = Math.max(2, Math.round((half * 2) / 22));
    return Array.from({ length: n }, (_, i) => {
      const x = 150 - half + (i + 0.5) * ((half * 2) / n);
      return <path key={`${row}-${i}`} d={`M${x - 10} ${y} q10 10 20 0`} fill="none" stroke={roofDark} strokeWidth="2.5" strokeLinecap="round" opacity="0.55" />;
    });
  });
  return (
    <svg viewBox="0 0 300 260" className="house" aria-label={`${name}'s house`}>
      <defs>
        <linearGradient id={`${id}-wall`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fffaf0" /><stop offset="1" stopColor="#f6e6c8" /></linearGradient>
        <linearGradient id={`${id}-roof`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={roofLight} /><stop offset="1" stopColor={accent} /></linearGradient>
        <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e4f5ff" /><stop offset="1" stopColor="#9fd2f7" /></linearGradient>
        <linearGradient id={`${id}-door`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ff9d6e" /><stop offset="1" stopColor="#f0784a" /></linearGradient>
      </defs>
      {/* chimney smoke */}
      <g className="smoke" fill="#fff">
        <circle cx="219" cy="34" r="8" opacity="0.8" /><circle cx="228" cy="20" r="10" opacity="0.6" /><circle cx="240" cy="6" r="12" opacity="0.4" />
      </g>
      <ellipse cx="150" cy="248" rx="146" ry="11" fill="#1d4a2a" opacity="0.16" />
      {/* walls */}
      <rect x="44" y="108" width="212" height="138" rx="8" fill={`url(#${id}-wall)`} stroke={OUT} strokeWidth="4.5" />
      <g stroke="#e8d3ad" strokeWidth="2" opacity="0.8">
        <path d="M48 140 H252 M48 172 H252 M48 204 H252" />
      </g>
      <rect x="47" y="111" width="206" height="12" fill="#000" opacity="0.07" />
      {/* chimney */}
      <rect x="206" y="40" width="28" height="52" fill="#c97b5d" stroke={OUT} strokeWidth="4.5" />
      <path d="M208 56 H232 M208 72 H232 M220 42 V56 M214 56 V72 M226 72 V90" stroke="#a65e44" strokeWidth="2" />
      <rect x="201" y="34" width="38" height="10" rx="3" fill="#b8694c" stroke={OUT} strokeWidth="4" />
      {/* roof */}
      <path d="M20 120 L150 20 L280 120 Z" fill={`url(#${id}-roof)`} stroke={OUT} strokeWidth="4.5" strokeLinejoin="round" />
      {shingles}
      <path d="M150 20 L34 110" stroke="#fff" strokeWidth="4" opacity="0.35" strokeLinecap="round" />
      <path d="M16 122 H284" stroke={OUT} strokeWidth="6" strokeLinecap="round" />
      <path d="M18 120 H282" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
      {/* window with curtains and a flower box */}
      <rect x="66" y="136" width="64" height="54" rx="7" fill="#fff" stroke={OUT} strokeWidth="4.5" />
      <rect x="72" y="142" width="52" height="42" rx="4" fill={`url(#${id}-glass)`} />
      <path d="M72 142 q12 18 2 42 h-2 z M124 142 q-12 18 -2 42 h2 z" fill={roofLight} opacity="0.9" />
      <path d="M98 142 V184 M72 163 H124" stroke="#fff" strokeWidth="4" />
      <path d="M80 176 L96 148" stroke="#fff" strokeWidth="4" opacity="0.6" strokeLinecap="round" />
      <rect x="62" y="190" width="72" height="13" rx="4" fill="#a8693f" stroke={OUT} strokeWidth="3.5" />
      <g>
        <circle cx="74" cy="186" r="6" fill="#ff7aa8" /><circle cx="90" cy="184" r="6" fill="#ffd23f" /><circle cx="106" cy="186" r="6" fill="#ff7aa8" /><circle cx="122" cy="184" r="6" fill="#b48cff" />
        <circle cx="74" cy="186" r="2.2" fill="#fff6c8" /><circle cx="90" cy="184" r="2.2" fill="#fff" /><circle cx="106" cy="186" r="2.2" fill="#fff6c8" /><circle cx="122" cy="184" r="2.2" fill="#fff6c8" />
      </g>
      {/* door */}
      <path d="M166 246 V172 a33 33 0 0 1 66 0 V246 Z" fill={`url(#${id}-door)`} stroke={OUT} strokeWidth="4.5" />
      <rect x="178" y="198" width="18" height="34" rx="4" fill="#000" opacity="0.08" />
      <rect x="202" y="198" width="18" height="34" rx="4" fill="#000" opacity="0.08" />
      <path d="M182 176 a17 17 0 0 1 34 0 z" fill={`url(#${id}-glass)`} stroke={OUT} strokeWidth="3" />
      <circle cx="222" cy="214" r="5" fill="#ffd23f" stroke={OUT} strokeWidth="2.5" />
      <rect x="156" y="244" width="86" height="8" rx="4" fill="#cdb48e" stroke={OUT} strokeWidth="3" />
      {/* name sign */}
      <g transform="rotate(-3 199 131)">
        <rect x="148" y="116" width="102" height="30" rx="9" fill="#ffe2a8" stroke={OUT} strokeWidth="4" />
        <path d="M156 124 H242" stroke="#f0c77a" strokeWidth="2" />
        <text x="199" y="137" textAnchor="middle" fontSize="16" fontWeight="800" fill={OUT} fontFamily="'Baloo 2', system-ui">
          {name.length > 10 ? name.slice(0, 10) : name}
        </text>
      </g>
      {/* roof star */}
      <path d="M128 76 l6 12 13 2 -10 9 3 13 -12 -6 -12 6 3 -13 -10 -9 13 -2 z" fill="#ffd23f" stroke={OUT} strokeWidth="3" strokeLinejoin="round" />
      <path d="M131 86 l3 -5" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
      {/* bushes */}
      <g>
        <circle cx="36" cy="234" r="16" fill="#4fbf6b" stroke={OUT} strokeWidth="3.5" /><circle cx="54" cy="238" r="12" fill="#5fcf7a" stroke={OUT} strokeWidth="3.5" />
        <circle cx="268" cy="236" r="14" fill="#5fcf7a" stroke={OUT} strokeWidth="3.5" /><circle cx="252" cy="240" r="10" fill="#4fbf6b" stroke={OUT} strokeWidth="3.5" />
        <circle cx="31" cy="228" r="3" fill="#ff7aa8" /><circle cx="44" cy="238" r="3" fill="#ffd23f" /><circle cx="266" cy="230" r="3" fill="#ff7aa8" />
      </g>
    </svg>
  );
}
