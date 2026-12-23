// Which thing on record a sentence means that cancels, moves or ends one, and which days of it. The search is loose, so what it found is held against what was said before anything is changed (#75, 11 to 13).
import { addDays, type Day, dow, fold, type Id, type Wall } from '@vidura/core';
import type { Deed, When } from './acts.ts';
import { resolveDay } from './days.ts';
import { dateOf, dayOf, isTomorrow, monthOf } from './days-said.ts';
import { bare } from './daywords.ts';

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
const TODAY = /^(?:today|tonight|aaj|hoy|hoje|heute|oggi)$/, NEXT = /^next$/, TURNED = /^(?:proxim[oa]|que|prochaine?|nachste[nr]?|prossim[oa]|agle|last|letzten?|pasad[oa]|passad[oa]|scors[oa])$/, BESIDE = /^(?:the|st|nd|rd|th|of|de|den|der|dem|le|el|dia|il|o|am|ko|ki|ka)$/;
/** Every day that the sentence names by itself: "6 January", "January 6", "Wednesday", "tomorrow", in the languages whose days are read (days-said.ts). A weekday beside a date belongs to it: "Thursday 7 January" is one day. */
export function daysNamed(said: string, today: Day): Day[] {
  const t = [...said.normalize('NFC').matchAll(/[\p{L}\p{M}]+|\d+/gu)].map((m) => m[0]), low = t.map(bare), num = (i: number) => (/^\d{1,2}$/.test(t[i] ?? '') ? +t[i] : undefined), dates = new Map<number, Day>(), out: { i: number; day: Day }[] = [];
  t.forEach((w, i) => { const m = monthOf(w); if (!m) return; const back = [1, 2, 3].find((k) => num(i - k) !== undefined && low.slice(i - k + 1, i).every((x) => BESIDE.test(x))), at = back ? i - back : num(i + 1) !== undefined ? i + 1 : -1, day = at < 0 || dates.has(at) ? undefined : dateOf(num(at)!, m, today); if (day) { dates.set(at, day); out.push({ i: Math.min(at, i), day }); } });
  t.forEach((w, i) => {
    const d = dayOf(w), of = [i + 1, i + 2].some((k) => dates.has(k) || !!monthOf(t[k] ?? '')) && !/^(?:to|a|al|au|auf|zu|para|per|pour)$/.test(low[i + 1] ?? ''); if (TODAY.test(low[i])) out.push({ i, day: today }); else if (isTomorrow(w)) out.push({ i, day: addDays(today, 1) });
    if (!d || d.many || of || TURNED.test(low[i - 1] ?? '') || TURNED.test(low[i + 1] ?? '') || (/^(?:sat|sun|wed|mar)$/.test(low[i]) && !/^(?:on|this|to|from|next)$/.test(low[i - 1] ?? ''))) return;
    out.push({ i, day: NEXT.test(low[i - 1] ?? '') ? resolveDay(`next-${['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][d.i]}`, today)!.day! : addDays(today, ((d.i - dow(today) + 7) % 7) || 7) });
  });
  return [...new Set(out.sort((a, b) => a.i - b.i).map((x) => x.day))];
}
/** The days a "no yoga then" is about. Without any it is about all of them. */
export function spanOf(w: When, today: Day): [Day, Day] | undefined {
  if (w.untilDay) return [w.day ?? w.week ?? today, w.untilDay]; if (w.day) return [w.day, w.day]; if (w.week) return [w.week, addDays(w.week, 6)]; return w.month ? [`${w.month}-01`, `${w.month}-31`] : undefined;
}
/** From a day on, and not only in it: "no yoga from January", "cancel the gym from next week on". */
export const onwards = (said: string, w: When): boolean => !w.untilDay && /\b(?:from|starting|onwards?)\b/i.test(said);

/** Which one of several days is moved. `turn`: this one. `ask`: these, and nobody can tell. `none`: a day was named on which it does not stand. */
export function movedFrom(w: When, said: string, x: Standing, today: Day): { turn?: Standing['turns'][number]; ask?: Standing['turns']; none?: Day } {
  const next = x.turns[0]; if (!x.repeats || !w.day || !next) return {};
  const from = daysNamed(said, today).filter((d) => d !== w.day); if (from.length === 1) { const turn = x.turns.find((t) => t.day === from[0]); return turn ? { turn } : { none: from[0] }; }
  if (w.at || w.part) { const turn = x.turns.find((t) => t.day === w.day); if (turn) return { turn }; }               // "yoga on 6 January to eight": that day's
  // Once a week or less, and another one stands nearer to the new day than the next one does: "Move yoga to 7 January", said on 28 December.
  const far = (d: Day) => Math.abs(Date.parse(d) - Date.parse(w.day!)), near = x.turns.filter((t) => t.day !== w.day).sort((a, b) => far(a.day) - far(b.day))[0], apart = x.turns[1] ? Date.parse(x.turns[1].day) - Date.parse(next.day) : 0;
  return near && near.id !== next.id && apart >= 5 * 864e5 ? { ask: [next, near] } : {};
}
