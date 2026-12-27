// What the hours of a week were (#184, #185), from what is on record: the line they are counted on, their place in the hours of work, or the word of the model when it read the sentence (`job`, #192). Whatever has none of these was told and is no more than that.
// What is somebody else's is not this person's week.
import { type Day, giveOf, goesBy, type Happening, instant, sideOf, span, type Thing, unanswered } from '@vidura/core';
import type { Bar } from '../views/track.ts';
import type { Ctx } from '../views/types.ts';
import { T } from '../time-lines.ts';
import { inCalendar } from './rows.ts';

/** Only until the one road is on (#192): today's road says no `job`, and "Worked 6 hours" would stand beside the usual hours instead of in them. It goes with that road. */
const WORK = /(?<!\p{L})(?:work(?:ed|ing)?|office|shift|meetings?|deep work|overtime)(?!\p{L})/iu;

export interface Kinds { /** The line a happening is counted on, or what it says of itself. Undefined: it is nobody's hour here. */ kindOf(h: Happening): string | undefined; over(h: Happening): boolean; top: { work: string } }
/** What each happening was, for the hours of a week. */
export function kindsOf(c: Ctx): Kinds {
  const all = [...c.s.things('line')], timed = all.filter((t) => t.line!.kind === 'time' && !t.parent && !t.serves).sort((a, b) => (goesBy(a.id, 'worktime') ? -1 : goesBy(b.id, 'worktime') ? 1 : a.id < b.id ? -1 : 1)), top = [...all.filter((t) => goesBy(t.id, 'sleep')), ...timed.filter((t) => t.line!.unit === 'min')];
  const mine = (x: { about?: string; holder?: string | null } | undefined) => (!x?.about || x.about === c.w.me) && (!x?.holder || x.holder === c.w.me);
  const holds = new Map<Day, [number, number][]>(), at = (d: Day) => { let x = holds.get(d); if (!x) { x = c.s.between(d, d).filter((h) => h.act === 'do' && h.state !== 'skipped' && giveOf(c.s, h) === 'hold').flatMap((h) => span(h.when, c.w.zone) ?? []) .reduce<[number, number][]>((o, n, i, xs) => (i % 2 ? o : [...o, [n, xs[i + 1]]]), []); holds.set(d, x); } return x; };
  /** An event of the calendar that is over took place, as far as anybody can see. One nobody has answered did not. */
  const over = (h: Happening) => inCalendar(h) && h.state === 'planned' && !unanswered(h) && !!h.when.start && !!h.when.minutes && (span(h.when, c.w.zone)?.[1] ?? Number.POSITIVE_INFINITY) <= instant(c.now, c.w.zone);
  const guess = (h: Happening): 'work' | 'other' | undefined => {
    const t = c.s.find(h.thing); if (!mine(h) || !mine(t) || giveOf(c.s, h) === 'hold' || !h.when.minutes || h.effects.some((e) => e.kind === 'reads' && c.s.find(e.thing)?.line?.unit === 'dose')) return undefined; const x = span(h.when, c.w.zone);
    return h.job || sideOf(c.s, t) === 'work' || (inCalendar(h) && !!x && at(h.when.day).some(([a, b]) => x[0] >= a && x[1] <= b)) || WORK.test(h.text ?? t?.name ?? '') ? 'work' : 'other';
  };
  /** Their own line of work takes it, where there is one: two parts called "Work" would be one too many. */
  const work = top.find((t) => goesBy(t.id, 'worktime'))?.id ?? 'work';
  const known = new Map<string, string | undefined>(), kindOf = (h: Happening): string | undefined => { if (!known.has(h.id)) { const own = mine(h) ? top.find((t) => h.effects.some((e) => e.thing === t.id && e.kind === 'reads'))?.id : undefined, k = own ?? guess(h); known.set(h.id, k === 'work' ? work : k); } return known.get(h.id); };
  return { kindOf, over, top: { work } };
}
/** What the hours of work were made of, for whoever follows a part of them: a line of their own, or what they were called. */
export function workParts(c: Ctx, from: Day, until: Day): Bar[] {
  const { kindOf, over, top } = kindsOf(c), all = [...c.s.things('line')], timed = all.filter((t) => t.line!.kind === 'time' && !t.parent && !t.serves);
  // What the hours of work were made of: a line of their own, or what they were called.
  const inside = all.filter((t) => t.line!.unit === 'min' && !timed.includes(t) && !goesBy(t.id, 'sleep') && !t.serves), sub = new Map<string, number>(), work = top.work, add = (k: string, n: number) => sub.set(k, (sub.get(k) ?? 0) + n);
  for (const h of c.s.between(from, until)) if (h.act === 'do' && h.when.day >= from && h.when.day <= until && (h.state === 'done' || over(h)) && kindOf(h) === work) {
    const own = h.effects.flatMap((e) => { const t: Thing | undefined = inside.find((x) => x.id === e.thing); return t && e.unit === 'min' ? [[t.name, e.n!] as const] : []; });
    if (own.length) for (const [k, n] of own) add(k, n); else if (!h.effects.some((e) => goesBy(e.thing, 'worktime')) && h.when.minutes) add(inCalendar(h) ? T.parts.meetings : T.parts.other, h.when.minutes);
  }
  const w = [...sub].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([k, n]) => [sub.size === 1 && k === T.parts.other ? c.s.find('worktime')?.name ?? T.parts.work : k, n] as const), wh = wholeHours(w.map((x) => x[1])), whole = w.reduce((n, x) => n + x[1], 0);
  return w.map(([k, n], i) => ({ label: k, share: n / whole, text: hoursText(c, wh[i], n) }));
}
/** Something shorter than an hour was still seen, so it is given in minutes and never as 0h. */
const hoursText = (c: Ctx, hours: number, minutes: number): string => (hours ? `${hours}h` : c.f.minutes(minutes));
/** Hours that add up: round down, then give the hours left over to the largest remainders. */
export function wholeHours(minutes: number[]): number[] {
  const total = Math.round(minutes.reduce((a, b) => a + b, 0) / 60), out = minutes.map((m) => Math.floor(m / 60)); let left = total - out.reduce((a, b) => a + b, 0);
  for (const { i } of minutes.map((m, i) => ({ i, r: m % 60 })).sort((a, b) => b.r - a.r || a.i - b.i)) { if (left <= 0) break; if (minutes[i] % 60) { out[i]++; left--; } }
  return out;
}
