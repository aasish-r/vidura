import type { Day } from '@vidura/core';

// Written here and not taken from core: this file also runs in Android's background engine, where core cannot load.
const read = new Map<Day, number>(), at = (d: Day): number => { let n = read.get(d); if (n === undefined) { n = Date.parse(d); if (read.size > 5000) read.clear(); read.set(d, n); } return n; };      // a paper asks for the same few hundred days millions of times
export const gap = (a: Day, b: Day) => Math.round(Math.abs(at(a) - at(b)) / 864e5);
export const plus = (d: Day, n: number): Day => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);

export type DateOrder = 'dmy' | 'mdy' | 'ymd';
/** Month names in English are read everywhere; a pack adds its own. The first three letters are enough. */
const EN = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
export interface DateWords { order: DateOrder; months?: string[] }

const real = (y: number, m: number, d: number): Day | null => {
  const t = new Date(Date.UTC(y, m - 1, d)); if (y < 1990 || y > 2099 || t.getUTCMonth() !== m - 1 || t.getUTCDate() !== d) return null;
  return t.toISOString().slice(0, 10);
};
const month = (s: string, w: DateWords) => { const k = s.toLowerCase().replace('.', ''), at = (list: string[]) => list.findIndex((x) => k.startsWith(x)); const i = at(EN); return (i < 0 ? at(w.months ?? []) : i) + 1; };
const year = (s: string) => (s.length === 2 ? 2000 + +s : +s);

/** A month's name. In some scripts it is only two letters, and vowels are marks and not letters. */
const NAME = String.raw`(?:\p{L}[\p{L}\p{M}]{2,11}|(?![a-zA-Z])\p{L}{2}(?!\p{L}))`;
/** What a date looks like, wherever it stands in a line. A year may be missing on a card statement. */
export const DATE = String.raw`(?:\d{4}[-/.]\d{1,2}[-/.]\d{1,2}|\d{1,2}[-/.]\d{1,2}[-/.](?:\d{4}|\d{2})|\d{1,2}(?:st|nd|rd|th)?[-/ .]{1,2}${NAME}\.?(?:,? ?[-/' ]{0,2}(?:\d{4}|\d{2})(?!\d|:))?|${NAME}\.? \d{1,2}(?:, ?| )\d{4})`;

const NUMBERS = /^(\d{1,4})[-/.](\d{1,2})[-/.](\d{4}|\d{1,2})$/, DAY_FIRST = new RegExp(String.raw`^(\d{1,2})(?:st|nd|rd|th)?[-/ .]{1,2}(${NAME})\.?(?:,? ?[-/' ]{0,2}(\d{4}|\d{2}))?$`, 'u'), MONTH_FIRST = new RegExp(String.raw`^(${NAME})\.? (\d{1,2})(?:, ?| )(\d{4})$`, 'u');
/** A printed date to a day. Null when it is not a real day. `near`: the last day of the paper, for dates printed without a year. */
export function dayOfText(text: string, w: DateWords, near?: Day): Day | null {
  const s = text.trim(), numbers = NUMBERS.exec(s), dayFirst = DAY_FIRST.exec(s), monthFirst = MONTH_FIRST.exec(s);
  if (numbers) {
    const [, a, b, c] = numbers;
    if (a.length === 4) return real(+a, +b, +c);
    if (a.length === 3 || c.length === 1) return null;
    return w.order === 'mdy' ? real(year(c), +a, +b) : w.order === 'ymd' && c.length === 2 ? real(year(a), +b, +c) : real(year(c), +b, +a);
  }
  if (dayFirst) {
    const [, d, name, y] = dayFirst, m = month(name, w); if (!m) return null; if (y) return real(year(y), m, +d);
    if (!near) return null;
    const same = real(+near.slice(0, 4), m, +d); return same && same <= near ? same : real(+near.slice(0, 4) - 1, m, +d);   // a line on a paper is never after the paper
  }
  if (monthFirst) { const m = month(monthFirst[1], w); return m ? real(+monthFirst[3], m, +monthFirst[2]) : null; }
  return null;
}
