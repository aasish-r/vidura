// The memories that go along with a sentence (docs/decisions/263). Which ones is decided by code in the engine (go-along.ts). Here: how they are written down for the AI, what its answer says it used, and that no figure, hour, day or medicine is taken from one.
import type { Id } from '@vidura/core';
import { type Done, worked } from './acting.ts';

/** `card`: it goes with every answer, whatever the sentence is about. */
export interface Memory { id: Id; text: string; card?: true }
/** At most so many lines, each and all together at most so long. */
export const MOST = { rows: 12, row: 200, all: 1500 } as const;
/** One line that can be no other field and no mark of one. */
export const oneLine = (s: string): string => s.replace(/[<>]/g, ' ').replace(/\s+/gu, ' ').trim();
/** Each with its sign. `hide`: names and numbers go under signs there. */
export const written = (all: readonly Memory[], hide: (s: string) => string): { row: string; of: Memory }[] => { let n = 0; return all.slice(0, MOST.rows).map((of, i) => ({ of, row: `K${i + 1} ${oneLine(hide(oneLine(of.text)))}`.slice(0, MOST.row) })).filter((x) => { n += x.row.length + 1; return n <= MOST.all; }); };
/** What the answer says it rests on, and only what really went along. */
export const usedOf = (out: unknown, all: readonly Memory[] | undefined): Id[] => { const used = (out as { used?: unknown } | null)?.used; return !all || !Array.isArray(used) ? [] : [...new Set(used.flatMap((x) => { const m = typeof x === 'string' ? /^K(\d+)$/.exec(x) : null; return m && all[+m[1] - 1] ? [all[+m[1] - 1].id] : []; }))]; };

const SPELT = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'], TIMES: Record<string, number> = { k: 1e3, thousand: 1e3, lakh: 1e5, lakhs: 1e5, lac: 1e5, crore: 1e7, million: 1e6 };
/** Every number in it, in figures or as a word, and the hour of a clock. */
const numbers = (text: string): number[] => [...text.toLowerCase().matchAll(/(\d{1,2})[:.]\d\d(?!\d)|(\d+(?:[.,]\d+)*)(?:\s?(k|thousand|lakhs?|lac|crore|million)(?!\p{L}))?|(?<!\p{L})(\p{L}+)(?!\p{L})/gu)].flatMap(([all, hour, n, by, word]) => hour ? [+hour, +all] : n ? [+n.replace(/,/g, ''), ...(by ? [+n.replace(/,/g, '') * TIMES[by]] : [])] : SPELT.includes(word) ? [SPELT.indexOf(word)] : []);
const WEEK = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'], MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const DAYS = /(?<!\p{L})(?:today|tonight|tomorrow|tmrw|yesterday|(?:next|this|every|each) \p{L}+|weekend|(?:sun|mon|tues?|wed(?:nes)?|thur?s?|fri|sat(?:ur)?)(?:days?)?|aaj|kal|parso)(?!\p{L})/iu;
const words = (s: string): string[] => s.toLowerCase().match(/[\p{L}\p{M}\p{N}]{3,}/gu) ?? [], shares = (name: string, text: string): boolean => { const all = new Set(words(text)); return words(name).some((w) => all.has(w)); };
/** A reminder, a sum, a day and a medicine never rest on a memory. This is what an act has that stands in a memory and nowhere in what was said: the act waits, and it is asked. Nothing here reads what the sentence means: it only looks whether the same figure or name stands there.
 *  `words_`: the sentence and what was said just before. `row`: the line on record that the act is about, and `name` what it is called. */
export function onlyRemembered(a: Done, words_: string, memories: readonly string[], row = '', name = ''): string | undefined {
  const said = `${words_} ; ${row}`, text = memories.join(' ; '), here = numbers(said), there = numbers(text), only = (n: number): boolean => there.includes(n) && !here.includes(n);
  for (const t of [a.time, a.end, ...a.times ?? []]) if (t) { const h = +t.slice(0, 2), forms = [h, h - 12, h + 12]; if (forms.some((n) => there.includes(n)) && !forms.some((n) => here.includes(n)) || (h === 12 && /\bnoon\b/i.test(text) && !/\bnoon\b/i.test(said) && !here.includes(12)) || (h === 0 && /\bmidnight\b/i.test(text) && !/\bmidnight\b/i.test(said) && !here.includes(12))) return t; }
  if (a.sum !== undefined) { const parts = (a.sum.match(/\d+(?:\.\d+)?/g) ?? []).map(Number), is = worked(a.sum); if (parts.some(only) || (is !== undefined && only(is))) return a.sum; }
  if (a.n !== undefined && only(a.n)) return `${a.n}${a.unit ? ` ${a.unit}` : ''}`;
  if (a.medicine && a.medicine !== 'no') { const is = a.name ?? a.what; if (is && !a.id && shares(is, text) && !shares(is, said)) return is; if (a.dose && numbers(a.dose).some(only)) return a.dose; }
  for (const d of [a.day, a.until, a.from]) if (d) { const at = new Date(`${d}T00:00:00Z`), day = WEEK[at.getUTCDay()], date = at.getUTCDate(), month = MONTHS[at.getUTCMonth()], t = text.toLowerCase(); if ((t.includes(day) || (there.includes(date) && t.includes(month))) && !DAYS.test(said) && !here.includes(date)) return d; }
  // What takes something away is never done because a memory names the thing.
  if (/^(?:forget|drop|take_out)$/.test(a.do)) { const is = name || a.what || a.name || ''; if (shares(is, text) && !shares(is, words_)) return is; }
  return undefined;
}
