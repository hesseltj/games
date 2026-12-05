// Splits anything the app says into pieces that can be recorded ahead of time: fixed phrases are
// recorded once, and numbers are recorded separately (0–1100, in three intonations) so prompts like
// "What is 47 plus 25?" can be stitched together. Used both by the recording script
// (tools/export-vo-lines.ts) and at play time (audio/voice.ts), so the keys always match.

export type Tone = '' | '.' | '?';
export interface Piece { key: string; text: string; /** pause (seconds) before this piece */ gap: number }

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

export function numberWords(n: number): string {
  if (n < 0) return `minus ${numberWords(-n)}`;
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : '');
  if (n < 1000) return `${ONES[Math.floor(n / 100)]} hundred${n % 100 ? ` ${numberWords(n % 100)}` : ''}`;
  return `${numberWords(Math.floor(n / 1000))} thousand${n % 1000 ? ` ${numberWords(n % 1000)}` : ''}`;
}

const DENOM: Record<number, [string, string]> = {
  2: ['half', 'halves'], 3: ['third', 'thirds'], 4: ['fourth', 'fourths'], 5: ['fifth', 'fifths'], 6: ['sixth', 'sixths'],
  8: ['eighth', 'eighths'], 10: ['tenth', 'tenths'], 12: ['twelfth', 'twelfths'], 100: ['hundredth', 'hundredths'],
};
const pluralNumber = (n: number) => {
  const w = numberWords(n);
  return w.endsWith('x') ? `${w}es` : w.endsWith('y') ? `${w.slice(0, -1)}ies` : `${w}s`;
};

/** Curly quotes, ellipses and spacing don't change what is said. */
export function normalizeLine(text: string) {
  return text.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/…/g, '...').replace(/\s+/g, ' ').trim();
}

/** Symbols written out the way a person reads them. */
function wordsForSymbols(s: string) {
  return s.replace(/×/g, ' times ').replace(/÷/g, ' divided by ').replace(/−/g, ' minus ').replace(/\+/g, ' plus ').replace(/=/g, ' equals ')
    .replace(/→/g, ' to ').replace(/&/g, ' and ').replace(/_+/g, ' blank ').replace(/[🔊✅❌⭐]/gu, '').replace(/\s+/g, ' ');
}

export const numKey = (n: number, tone: Tone) => `n|${n}|${tone}`;
export const staticKey = (text: string) => `s|${text}`;
export const cheerKey = (text: string) => `c|${text}`;

interface Tok { num?: number; word?: string }

/** Turns one numeric token into numbers and words. */
function expandToken(tok: string): Tok[] {
  let m: RegExpMatchArray | null;
  if ((m = tok.match(/^\$(\d+)\.(\d\d)$/))) {
    const d = Number(m[1]), c = Number(m[2]);
    const out: Tok[] = [{ num: d }, { word: d === 1 ? 'dollar' : 'dollars' }];
    if (c) out.push({ word: 'and' }, { num: c }, { word: c === 1 ? 'cent' : 'cents' });
    return out;
  }
  if ((m = tok.match(/^(\d+)¢$/))) return [{ num: Number(m[1]) }, { word: Number(m[1]) === 1 ? 'cent' : 'cents' }];
  if ((m = tok.match(/^(\d+):(\d\d)$/))) {
    const h = Number(m[1]), mm = Number(m[2]);
    if (mm === 0) return [{ num: h }, { word: "o'clock" }];
    return mm < 10 ? [{ num: h }, { word: 'oh' }, { num: mm }] : [{ num: h }, { num: mm }];
  }
  if ((m = tok.match(/^(\d+) (\d+)\/(\d+)$/))) return [{ num: Number(m[1]) }, { word: 'and' }, ...expandToken(`${m[2]}/${m[3]}`)];
  if ((m = tok.match(/^(\d+)\/(\d+)$/))) {
    const a = Number(m[1]), b = Number(m[2]);
    const d = DENOM[b];
    return d ? [{ num: a }, { word: a === 1 ? d[0] : d[1] }] : [{ num: a }, { word: 'over' }, { num: b }];
  }
  if ((m = tok.match(/^(\d+)\.(\d+)$/))) return [{ num: Number(m[1]) }, { word: 'point' }, ...m[2].split('').map((d) => ({ num: Number(d) }))];
  if ((m = tok.match(/^(\d+)s$/))) return [{ word: pluralNumber(Number(m[1])) }];
  // Years (no game asks about numbers this big): 1776 is "seventeen seventy-six", 1903 "nineteen oh three".
  if ((m = tok.match(/^(1[1-9])(\d\d)$/))) {
    const hi = Number(m[1]), lo = Number(m[2]);
    return lo === 0 ? [{ num: hi }, { word: 'hundred' }] : lo < 10 ? [{ num: hi }, { word: 'oh' }, { num: lo }] : [{ num: hi }, { num: lo }];
  }
  return [{ num: Number(tok) }];
}

const NUM_TOKEN = /\$\d+\.\d\d|\d+¢|\d+:\d\d|\d+ \d+\/\d+(?![\d/])|\d+\/\d+|\d+\.\d+|\d+s\b|\d+/g;

/** Splits text into sentences, keeping their end punctuation (and a closing quote after it). Decimal points
 *  don't end a sentence. */
export function sentences(text: string): string[] {
  const t = normalizeLine(text).replace(/\.\.\./g, '. ').replace(/(\d)\.(\d)/g, '$1\u0000$2');
  return (t.match(/[^.!?]+(?:[.!?]+["')]*|$)/g) ?? [])
    .map((x) => x.replace(/\u0000/g, '.').trim())
    .filter((x) => x && /[\p{L}\d]/u.test(x));
}

type Item = { text: string } | { num: number; tone: Tone; comma?: boolean };

/** The recording pieces for one sentence. `cheer` uses the excited recordings for fixed phrases. */
export function sentencePieces(sentence: string, cheer = false): Piece[] {
  const s = wordsForSymbols(sentence).trim();
  const items: Item[] = [];
  let last = 0;
  for (const m of s.matchAll(NUM_TOKEN)) {
    items.push({ text: s.slice(last, m.index!) });
    for (const t of expandToken(m[0])) items.push(t.word !== undefined ? { text: ` ${t.word} ` } : { num: t.num!, tone: '' });
    last = m.index! + m[0].length;
  }
  items.push({ text: s.slice(last) });

  // Merge neighbouring text; punctuation right after a number becomes that number's intonation.
  const merged: Item[] = [];
  for (const it of items) {
    const prev = merged[merged.length - 1];
    if ('text' in it) {
      if (prev && 'num' in prev) {
        const p = it.text.match(/^\s*([.!?,]+)/);
        let rest = it.text;
        if (p) {
          if (/[?]/.test(p[1])) prev.tone = '?';
          else if (/[.!]/.test(p[1])) prev.tone = '.';
          else prev.comma = true;
          rest = it.text.slice(p[0].length);
        }
        if (rest.trim()) merged.push({ text: rest });
        continue;
      }
      if (prev && 'text' in prev) { prev.text += it.text; continue; }
      merged.push({ text: it.text });
    } else merged.push({ ...it });
  }
  // A number that isn't last but has nothing but punctuation after it ends the sentence.
  const out: Piece[] = [];
  merged.forEach((it, i) => {
    if ('num' in it) {
      const tone: Tone = i === merged.length - 1 ? (it.tone || '.') : '';
      out.push({ key: numKey(it.num, tone), text: numberWords(it.num), gap: out.length ? 0.05 : 0 });
      return;
    }
    const prevNum = merged[i - 1] && 'num' in merged[i - 1] ? (merged[i - 1] as { comma?: boolean }) : null;
    const text = it.text.replace(/\s+([,.!?])/g, '$1').replace(/\s+/g, ' ').replace(/^[\s,;:]+/, '').replace(/[\s,;:]+$/, '').trim();
    if (!/\p{L}/u.test(text)) return;
    out.push({ key: cheer ? cheerKey(text) : staticKey(text), text, gap: out.length ? (prevNum?.comma ? 0.2 : 0.06) : 0 });
  });
  return out;
}

/** All the pieces for something the app says (several sentences), with pauses between sentences. */
export function piecesFor(text: string, cheer = false): Piece[] {
  const out: Piece[] = [];
  for (const sent of sentences(text)) {
    const p = sentencePieces(sent, cheer);
    if (p.length && out.length) p[0] = { ...p[0], gap: 0.32 };
    out.push(...p);
  }
  return out;
}
