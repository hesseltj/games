// Illustrated backdrops drawn behind screens: drifting clouds, rolling hills and round trees for the
// town, a softer meadow behind games, and a starry night for break time. Pure SVG, so it's tiny,
// sharp on every screen, and works offline.
import { memo } from 'react';

export type SceneryKind = 'town' | 'meadow' | 'night';

function Cloud({ x, y, s, cls }: { x: number; y: number; s: number; cls: string }) {
  return (
    <g className={`cloud ${cls}`} transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="0" cy="34" rx="92" ry="20" fill="#0b2a5a" opacity="0.06" />
      <circle cx="-48" cy="10" r="30" fill="#fff" />
      <circle cx="-8" cy="-8" r="42" fill="#fff" />
      <circle cx="40" cy="6" r="32" fill="#fff" />
      <rect x="-78" y="8" width="150" height="32" rx="16" fill="#fff" />
      <circle cx="-14" cy="-18" r="18" fill="#fff" opacity="0.9" />
      <path d="M-78 30 H72" stroke="#dbe9fb" strokeWidth="6" strokeLinecap="round" opacity="0.7" />
    </g>
  );
}

function Tree({ x, y, s, c = '#4cbf6b', d = '#34a058' }: { x: number; y: number; s: number; c?: string; d?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="0" cy="4" rx="34" ry="8" fill="#1d5a2c" opacity="0.18" />
      <rect x="-7" y="-46" width="14" height="50" rx="6" fill="#9a6440" />
      <circle cx="0" cy="-74" r="40" fill={d} />
      <circle cx="-20" cy="-62" r="26" fill={d} />
      <circle cx="18" cy="-60" r="28" fill={d} />
      <circle cx="-6" cy="-82" r="32" fill={c} />
      <circle cx="16" cy="-70" r="22" fill={c} />
      <circle cx="-14" cy="-92" r="12" fill="#fff" opacity="0.25" />
    </g>
  );
}

function Bush({ x, y, s, c = '#5fcf7a' }: { x: number; y: number; s: number; c?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx="-22" cy="-12" r="20" fill={c} />
      <circle cx="0" cy="-22" r="24" fill={c} />
      <circle cx="22" cy="-12" r="20" fill={c} />
      <rect x="-40" y="-14" width="80" height="14" rx="7" fill={c} />
      <circle cx="-8" cy="-30" r="7" fill="#fff" opacity="0.3" />
      <circle cx="-16" cy="-14" r="4" fill="#ff7aa8" />
      <circle cx="12" cy="-24" r="4" fill="#ffd23f" />
      <circle cx="24" cy="-10" r="4" fill="#ff7aa8" />
    </g>
  );
}

function Town() {
  return (
    <svg className="scenery-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="sc-far" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#a8e3b6" /><stop offset="1" stopColor="#8fd6a2" /></linearGradient>
        <linearGradient id="sc-near" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7fd88f" /><stop offset="1" stopColor="#5cc477" /></linearGradient>
        <linearGradient id="sc-ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6dcf83" /><stop offset="1" stopColor="#4fb86a" /></linearGradient>
      </defs>
      <Cloud x={220} y={150} s={1} cls="drift-a" />
      <Cloud x={760} y={90} s={0.7} cls="drift-b" />
      <Cloud x={1180} y={200} s={0.85} cls="drift-c" />
      <path d="M0 560 C 180 470 340 500 500 540 C 680 585 820 470 1010 480 C 1190 490 1300 560 1600 500 V900 H0 Z" fill="url(#sc-far)" />
      <Tree x={150} y={560} s={0.7} c="#7ccf8f" d="#64bd7c" />
      <Tree x={1010} y={500} s={0.6} c="#7ccf8f" d="#64bd7c" />
      <Tree x={1480} y={520} s={0.75} c="#7ccf8f" d="#64bd7c" />
      <path d="M0 660 C 220 600 420 640 640 660 C 900 684 1120 610 1340 620 C 1460 626 1540 650 1600 640 V900 H0 Z" fill="url(#sc-near)" />
      <Tree x={90} y={690} s={1.05} />
      <Tree x={1330} y={650} s={0.95} />
      <Tree x={1520} y={690} s={1.15} />
      <path d="M0 740 C 300 712 600 724 800 730 C 1050 738 1300 716 1600 728 V900 H0 Z" fill="url(#sc-ground)" />
      <path d="M700 900 C 740 820 780 770 800 732 C 820 770 860 820 900 900 Z" fill="#f3dfb5" opacity="0.85" />
      <Bush x={300} y={760} s={1.1} />
      <Bush x={1180} y={758} s={1} c="#58c873" />
      <g fill="#fff" opacity="0.8">
        <circle cx="420" cy="800" r="5" /><circle cx="460" cy="830" r="4" /><circle cx="1050" cy="810" r="5" /><circle cx="1110" cy="840" r="4" />
      </g>
    </svg>
  );
}

function Meadow() {
  return (
    <svg className="scenery-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <Cloud x={160} y={130} s={0.7} cls="drift-a" />
      <Cloud x={1400} y={110} s={0.6} cls="drift-b" />
      <g opacity="0.55">
        <path d="M0 800 C 260 760 520 790 800 800 C 1080 810 1340 760 1600 785 V900 H0 Z" fill="#a8e3b6" />
        <path d="M0 850 C 300 820 640 845 900 850 C 1160 855 1400 830 1600 842 V900 H0 Z" fill="#7fd88f" />
      </g>
    </svg>
  );
}

function Night() {
  const stars = [[120, 90], [300, 180], [520, 70], [700, 210], [880, 110], [1040, 60], [1220, 170], [1400, 90], [1530, 220], [200, 300], [640, 330], [1120, 300], [1460, 360]];
  return (
    <svg className="scenery-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      {stars.map(([x, y], i) => (
        <path key={i} className={`twinkle t${i % 3}`} transform={`translate(${x} ${y}) scale(${0.6 + (i % 3) * 0.25})`}
          d="M0 -14 L4 -4 L14 0 L4 4 L0 14 L-4 4 L-14 0 L-4 -4 Z" fill="#fff6c8" />
      ))}
      <path d="M0 700 C 260 640 520 680 800 690 C 1080 700 1340 640 1600 670 V900 H0 Z" fill="#2c3f78" />
      <path d="M0 780 C 300 740 640 770 900 776 C 1160 782 1400 752 1600 766 V900 H0 Z" fill="#22336a" />
      <Tree x={160} y={760} s={0.9} c="#2f5d6e" d="#264f5e" />
      <Tree x={1420} y={740} s={1} c="#2f5d6e" d="#264f5e" />
    </svg>
  );
}

/** Put first inside a `.screen`; it sits behind everything else on that screen. */
export const Scenery = memo(function Scenery({ kind }: { kind: SceneryKind }) {
  return <div className={`scenery scenery-${kind}`}>{kind === 'town' ? <Town /> : kind === 'night' ? <Night /> : <Meadow />}</div>;
});
