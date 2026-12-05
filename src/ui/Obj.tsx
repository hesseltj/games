// Pictures are drawn with Microsoft's Fluent 3D emoji artwork (MIT), stored as small images in
// public/img/obj (tools/copy-obj.mjs copies every one the source uses), so every tablet and phone
// shows the same friendly 3D art instead of its own emoji font. They're saved for offline play too.
import { Fragment, type CSSProperties, type ReactNode } from 'react';

/** "🛰️" → "1f6f0": code points in hex, without the emoji-style selector. */
export function objKey(emoji: string) {
  return [...emoji].map((c) => c.codePointAt(0)!).filter((c) => c !== 0xfe0f).map((c) => c.toString(16)).join('-');
}
export const objUrl = (emoji: string) => `${import.meta.env.BASE_URL}img/obj/${objKey(emoji)}.webp`;

/** A 3D object picture. Fills its box unless given a size. */
export function Obj({ e, size, className = '', style, label }: { e: string; size?: number | string; className?: string; style?: CSSProperties; label?: string }) {
  return (
    <img src={objUrl(e)} alt={label ?? ''} aria-hidden={label ? undefined : true} draggable={false} decoding="async"
      className={`obj ${className}`} style={size !== undefined ? { width: size, height: size, ...style } : style} />
  );
}

/** An object sized like the text around it, for sentences, buttons and big emoji-sized icons. */
export const Em = ({ e, label }: { e: string; label?: string }) => <Obj e={e} className="obj-inline" label={label} />;

const RE = /(\p{Extended_Pictographic}(?:\u{FE0F}|\u{200D}\p{Extended_Pictographic}\u{FE0F}?|[\u{1F3FB}-\u{1F3FF}])*)/u;
const ONE = /^\p{Extended_Pictographic}(?:\u{FE0F}|\u{200D}\p{Extended_Pictographic}\u{FE0F}?|[\u{1F3FB}-\u{1F3FF}])*$/u;
export const isEmoji = (s: string) => ONE.test(s.trim());

/** Turns emoji inside text into the 3D pictures. Anything that isn't a string passes through unchanged. */
export function emo(c: ReactNode): ReactNode {
  if (typeof c !== 'string') return c;
  const parts = c.split(RE);
  if (parts.length === 1) return c;
  return parts.map((p, i) => (i % 2 ? <Em key={i} e={p} /> : p ? <Fragment key={i}>{p}</Fragment> : null));
}

/** Text for places that can't hold pictures (like aria-labels or <option>s): emoji removed. */
export const noEmo = (s: string) => s.split(RE).filter((_, i) => i % 2 === 0).join('').replace(/\s+/g, ' ').trim();
