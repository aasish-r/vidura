// Which thing on record a sentence means that cancels, moves or ends one, and which days of it. The search is loose, so what it found is held against what was said before anything is changed (#75, 11 to 13).
import { addDays, type Day, fold, type Id, type Wall } from '@vidura/core';
import type { Deed, When } from './acts.ts';

/** A thing as it stands on record: whose names it carries, whether it repeats, and its days that are still ahead, the soonest first. */
export interface Standing { names: string[]; repeats: boolean; turns: { id: Id; day: Day; at?: Wall }[] }

const MONTHS = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)', WEEKDAY = '(?:sun|mon|tues|wednes|thurs|fri|satur)day';
const tokens = (s: string): string[] => (s.match(/[\p{L}\p{M}]+/gu) ?? []).map(fold).filter((w) => w.length > 1);
/** Written alike, but for an ending: "Asha's", "Ashaku". */
const alike = (a: string, b: string): boolean => a === b || (Math.min(a.length, b.length) >= 3 && (a.startsWith(b) || b.startsWith(a)));
const NO_NAME = new RegExp(`^(?:${MONTHS}|${WEEKDAY}|the|my|our|me|us|him|her|them|it|this|that|everyone|all|some|no|and|on|at|for|today|tomorrow|tonight|yesterday|next|last)$`);

/** Somebody was named, and what was found has nobody of that name in it: "Cancel lunch with Divya", with only Asha's lunch on record. */
export function someoneElse(d: Pick<Deed, 'what' | 'who'>, said: string, found: string, names: string[]): boolean {
  const has = [found, ...names].flatMap(tokens), after = /\b(?:with|avec|con|com|mit)\s+([\p{L}\p{M}]+)/iu.exec(d.what)?.[1], what = new Set(tokens(d.what));
  // A capital inside the sentence is a name in most scripts that have one. German writes every noun so, and there only what the reader calls a person counts.
  const inside = /\b(?:der|die|das|den|dem|mein\w*|und|mit|am|um)\b/i.test(said) ? [] : [...said.matchAll(/(?<=[\p{Ll}\d,]\s+)\p{Lu}[\p{L}\p{M}]+/gu)].map((m) => fold(m[0])).filter((w) => what.has(w));
  return [...tokens(d.who?.name ?? ''), ...(after ? [fold(after)] : []), ...inside].some((w) => !NO_NAME.test(w) && !has.some((x) => alike(x, w)));
}
/** The days a "no yoga then" is about. Without any it is about all of them. */
export function spanOf(w: When, today: Day): [Day, Day] | undefined {
  if (w.untilDay) return [w.day ?? w.week ?? today, w.untilDay]; if (w.day) return [w.day, w.day]; if (w.week) return [w.week, addDays(w.week, 6)]; return w.month ? [`${w.month}-01`, `${w.month}-31`] : undefined;
}
/** From a day on, and not only in it: "no yoga from January", "cancel the gym from next week on". */
export const onwards = (said: string, w: When): boolean => !w.untilDay && /\b(?:from|starting|onwards?)\b/i.test(said);

/** Which one of several days is moved. `named`: every day the sentence names (`daysNamed` in days-said.ts, which is fetched for it and no part of every opening). `turn`: this one. `ask`: these, and nobody can tell. `none`: a day was named on which it does not stand. */
export function movedFrom(w: When, x: Standing, named: Day[]): { turn?: Standing['turns'][number]; ask?: Standing['turns']; none?: Day } {
  const next = x.turns[0]; if (!x.repeats || !w.day || !next) return {};
  const from = named.filter((d) => d !== w.day); if (from.length === 1) { const turn = x.turns.find((t) => t.day === from[0]); return turn ? { turn } : { none: from[0] }; }
  if (w.at || w.part) { const turn = x.turns.find((t) => t.day === w.day); if (turn) return { turn }; }               // "yoga on 6 January to eight": that day's
  // Once a week or less, and another one stands nearer to the new day than the next one does: "Move yoga to 7 January", said on 28 December.
  const far = (d: Day) => Math.abs(Date.parse(d) - Date.parse(w.day!)), near = x.turns.filter((t) => t.day !== w.day).sort((a, b) => far(a.day) - far(b.day))[0], apart = x.turns[1] ? Date.parse(x.turns[1].day) - Date.parse(next.day) : 0;
  return near && near.id !== next.id && apart >= 5 * 864e5 ? { ask: [next, near] } : {};
}
