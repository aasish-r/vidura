// A result, a unit and a range, as they are printed in one cell or in three. Each part of a cell has to be understood, or the cell says nothing.
import { fold } from '../text.ts';
import { type Unit, unitOf } from './units.ts';

/** A figure as printed: its digits without the point, and how many of them stand behind it. */
export interface Num { digits: string; decimals: number }
export type Point = '.' | ',' | undefined;
export const value = (n: Num): number => Number(n.digits) / 10 ** n.decimals;
const RAW = String.raw`\d+(?:[.,]\d+)*`;
/** How this one figure could be read. 11.2 and 0,5 say it themselves. "1.234" does not: it needs the rest of the paper. */
const says = (s: string): Point | 'open' => { const m = /^(\d+)([.,])(\d+)$/.exec(s); if (!m) return undefined; return m[3].length !== 3 || /^0\d*$/.test(m[1]) || m[1].length > 3 ? m[2] as Point : 'open'; };
/** Which sign the paper writes for the point. Both, or neither, is nothing to rely on. */
export function pointOf(texts: string[]): Point { const all = new Set(texts.flatMap((t) => (t.match(new RegExp(RAW, 'g')) ?? []).map(says)).filter((x) => x === '.' || x === ',')); return all.size === 1 ? [...all][0] as Point : undefined; }
export function num(s: string, point: Point): Num | undefined {
  if (/^\d+$/.test(s)) return s.length > 9 || /^0\d\d/.test(s) ? undefined : { digits: s, decimals: 0 };
  const own = says(s); if (own === '.' || own === ',') { if (point && own !== point) return undefined; const [a, b] = s.split(own); return b.length > 6 || /^0\d/.test(a) ? undefined : { digits: a + b, decimals: b.length }; }
  if (!point) return undefined; if (own === 'open' && s.includes(point)) { const [a, b] = s.split(point); return { digits: a + b, decimals: b.length }; }
  const group = point === '.' ? ',' : '.', [whole, rest, more] = s.split(point); if (more !== undefined || (rest !== undefined && !/^\d{1,6}$/.test(rest))) return undefined;
  // 150,000 and 1,50,000. Anything else that is cut into pieces is no figure.
  const g = whole.split(group); if (g.length < 2 || !/^[1-9]\d{0,2}$/.test(g[0]) || g.at(-1)!.length !== 3 || !(g.slice(1).every((x) => /^\d{3}$/.test(x)) || (group === ',' && g[0].length < 3 && g.slice(1, -1).every((x) => /^\d{2}$/.test(x))))) return undefined;
  return { digits: g.join('') + (rest ?? ''), decimals: rest?.length ?? 0 };
}

export type Flag = 'H' | 'L' | 'HH' | 'LL' | 'crit' | 'A' | '*';
const FLAGS: Record<string, Flag> = { h: 'H', high: 'H', hi: 'H', '↑': 'H', '▲': 'H', l: 'L', low: 'L', lo: 'L', '↓': 'L', '▼': 'L', hh: 'HH', ll: 'LL', 'critical high': 'HH', 'critical low': 'LL', 'high critical': 'HH', 'low critical': 'LL', 'panic high': 'HH', 'panic low': 'LL', critical: 'crit', crit: 'crit', panic: 'crit', a: 'A', abnormal: 'A', '*': '*', '**': '*' };
/** Undefined: nothing that is a mark. '': "N" and "Normal", which the lab wrote and nobody here repeats. */
export const flagOf = (s: string): Flag | '' | undefined => { const t = s.trim().toLowerCase().replace(/^[([]|[)\]]$/g, '').replace(/\s+/g, ' '); return /^(?:n|normal|within range)$/.test(t) ? '' : FLAGS[t]; };

export interface Range { lo?: Num; hi?: Num; text: string }
const TO = String.raw`(?:-|–|—|−|to|bis|à|a|al|~)`, UPTO = String.raw`(?:<=?|≤|up ?to|less than|below|bis|jusqu'à|hasta|fino a|minore di|inf[ée]rieur à|under)`, FROM = String.raw`(?:>=?|≥|> or =|more than|above|greater than|over|supérieur à|mayor de|maggiore di)`;
const BOTH = new RegExp(String.raw`^(${RAW})\s*${TO}\s*(${RAW})$`, 'iu'), HIGH = new RegExp(String.raw`^${UPTO}\s*(${RAW})$`, 'iu'), LOW = new RegExp(String.raw`^${FROM}\s*(${RAW})$`, 'iu');
/** One plain range, or undefined. A range for men and women, for ages or in steps is none that could be held against a figure: it is only shown. */
export function rangeOf(s: string, point: Point): Range | undefined {
  const text = s.trim().replace(/^[([]\s*(.*?)\s*[)\]]$/, '$1'), b = BOTH.exec(text), h = HIGH.exec(text), l = LOW.exec(text);
  if (b) { const lo = num(b[1], point), hi = num(b[2], point); return lo && hi && value(lo) < value(hi) ? { lo, hi, text } : undefined; }
  if (h) { const hi = num(h[1], point); return hi && value(hi) > 0 ? { hi, text } : undefined; } if (l) { const lo = num(l[1], point); return lo ? { lo, text } : undefined; }
  return undefined;
}
/** A range with a unit before or behind it. */
export function rangeAndUnit(s: string, point: Point, cells?: boolean): { range: Range; unit?: Unit } | undefined {
  if (s.length > 80) return undefined; const plain = rangeOf(s, point); if (plain) return { range: plain };
  const words = s.trim().split(/\s+/); for (let i = 1; i < words.length; i++) for (const [r, u] of [[words.slice(0, i), words.slice(i)], [words.slice(i), words.slice(0, i)]] as const) { const range = rangeOf(r.join(' '), point), unit = range && unitOf(u.join(' '), cells); if (range && unit) return { range, unit }; }
  return undefined;
}

/** Results in words, as they are given back: only these, so nothing that a stranger wrote is taken for a result. */
const WORDS: Record<string, string> = Object.fromEntries('Non-reactive|Reactive|Negative|Positive|Nil|Absent|Present|Trace|Traces|Not detected|Detected|Weakly positive|Weakly reactive|Equivocal|Borderline|Indeterminate|Not seen|None seen|Occasional'.split('|').map((w) => [fold(w), w]));
Object.assign(WORDS, { nonreactive: 'Non-reactive', neg: 'Negative', pos: 'Positive', negativ: 'Negative', positiv: 'Positive', negatif: 'Negative', positif: 'Positive', negativo: 'Negative', positivo: 'Positive' });
export function wordOf(s: string): string | undefined { const t = s.trim(); const plus = /^(?:present\s*)?\(?\s*([1-4])?\s*(\+{1,4})\s*\)?$/i.exec(t); if (plus && !(plus[1] && plus[2].length > 1)) return plus[1] ? `${plus[1]}+` : plus[2]; return WORDS[fold(t)]; }

export interface Result { cmp?: '<' | '>'; n?: Num; word?: string; flag?: Flag | ''; unit?: Unit }
const RESULT = new RegExp(String.raw`^(?:(\*{1,2}|H{1,2}|L{1,2})\s*(?=[\d<>]))?\s*(<|>|≤|≥)?=?\s*(${RAW})\s*(.*)$`, 'u');
/** "11.2", "11.2H", "H 11.2", "<0.01", "11.2 g/dL", "11.2 * g/dL". Whatever stands behind the figure must be a mark, a unit or both, or this is no result. */
export function resultOf(s: string, point: Point, cells?: boolean): Result | undefined {
  const t = s.trim(), word = wordOf(t); if (word) return { word }; const m = RESULT.exec(t); if (!m) return undefined; const n = num(m[3], point); if (!n) return undefined;
  const cmp = m[2] ? (m[2] === '<' || m[2] === '≤' ? '<' as const : '>' as const) : undefined, before = m[1] ? flagOf(m[1]) : undefined, rest = m[4].trim(), out = { n, ...(cmp ? { cmp } : {}) };
  if (!rest) return { ...out, ...(before !== undefined ? { flag: before } : {}) };
  // A unit first: "L" alone behind a figure is a mark, and "%" is a unit.
  const flag = flagOf(rest); if (flag !== undefined) return before === undefined || before === flag ? { ...out, flag } : undefined;
  const unit = unitOf(rest, cells); if (unit) return { ...out, unit, ...(before !== undefined ? { flag: before } : {}) };
  const w = rest.split(/\s+/); for (const [f, u] of [[w[0], w.slice(1).join(' ')], [w.at(-1)!, w.slice(0, -1).join(' ')]]) { const flag = flagOf(f), unit = unitOf(u, cells); if (flag !== undefined && unit && before === undefined) return { ...out, flag, unit }; }
  return undefined;
}
