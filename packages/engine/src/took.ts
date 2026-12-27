// What has gone into a project, and "About how long did it take?" (#144): asked once, for the last bigger task that was ticked off, on the page of what it belongs to. Skipped is skipped, and nothing is worked out from it.
import { addDays, goal, type Happening, type Id, sameKind, type Thing } from '@vidura/core';
import type { Row } from './api.ts';
import { upper } from './format.ts';
import type { Ctx } from './views/types.ts';

/** The last one that was skipped, and when it was ticked off. Whatever was done before it is not asked about any more. */
export const TOOK = 'took-left';
export const WAYS = [60, 120, 240]; const DAYS = 7, BIG = 45, MOST = 6;
const Q = { text: 'About how long did it take?', done: (x: string) => `${x} is done.`, skip: 'Skip', once: 'I ask once. Skipping is fine.', more: (n: number) => `${n} more on Time` };
export interface TookAsk { id: Id; done: string; text: string; options: { minutes: number; label: string }[]; note: string }
const timed = (h: Happening): number => h.effects.filter((e) => e.kind === 'serves' && e.unit === 'min').reduce((n, e) => n + (e.n ?? 0), 0); export const doneOf = (c: Ctx, t: Thing): Happening[] => c.s.touching(t.id).filter((h) => h.act === 'do' && h.thing === t.id && h.state === 'done');
/** Known to be small, it is not asked about. A length that Vidura guessed is not known. */
const big = (t: Thing): boolean => t.minutes === undefined || !!t.guessed?.includes('minutes') || t.minutes >= BIG;
export function tookAsk(c: Ctx, tasks: Thing[]): TookAsk | undefined {
  const [, left] = (c.s.find(TOOK)?.text ?? '').split(' '), t = tasks.filter((x) => x.role === 'task' && x.state === 'done' && !!x.closed && x.closed.slice(0, 10) > addDays(c.today, -DAYS) && (!x.holder || x.holder === c.w.me)).sort((a, b) => (a.closed! > b.closed! ? -1 : 1))[0];
  if (!t || !big(t) || (left && t.closed! <= left) || doneOf(c, t).some(timed)) return undefined;
  return { id: t.id, done: Q.done(upper(t.name)), text: Q.text, options: [...WAYS.map((n) => ({ minutes: n, label: c.f.minutes(n) })), { minutes: 0, label: Q.skip }], note: Q.once };
}
/** Each stretch of time that went into it, the newest first. */
export function goneIn(c: Ctx, id: Id, name: (h: Happening) => string): Row[] {
  const all = c.s.touching(id).filter((h) => h.state === 'done' && h.effects.some((e) => e.thing === id && e.kind === 'serves' && e.unit === 'min')).sort((a, b) => ((a.when.start ?? a.when.day) + a.id > (b.when.start ?? b.when.day) + b.id ? -1 : 1));
  const rows = all.slice(0, MOST).map((h): Row => ({ id: h.id, name: name(h), right: `${c.f.day(h.when.day, { from: c.today })}, ${c.f.minutes(timed(h))}` })); return all.length > MOST ? [...rows, { id: 'time', name: Q.more(all.length - MOST), go: { to: 'track', page: 'time' } }] : rows;
}

export interface Left { /** The hours so far, and what is likely left of it. `share`: how much of the bar is done. */ done: string; left: string; share: number; /** What it went by, by name. */ by: string }
const HOURS = {
  done: (x: string) => `${x} done`, left: (x: string) => `about ${x} left`,
  by: (all: { name: string; took: string }[], went: string) => (all.length > 1 ? `${all.map((x) => `${upper(x.name)} took ${x.took}`).join(' and ')}, so I went by ${went}.` : `${upper(all[0].name)} took ${all[0].took}, so I went by that.`),
  line: (gone: string, one: boolean, left: string, last: boolean) => `${gone} ${one ? 'has' : 'have'} gone in. About ${left} ${last ? 'is' : 'are'} left.`,
};
/** Nobody knows it to the minute, so it is not said to the minute: whole hours, and half ones where it is short. */
const about = (m: number): number => (m >= 240 ? Math.round(m / 60) * 60 : Math.round(m / 30) * 30), hours = (c: Ctx, m: number): string => (m % 60 ? c.f.minutes(m) : c.f.count(m / 60, 'hour', 'hours'));
const counted = (c: Ctx, id: Id): number => goal(c.s, id).time.n;
/** Of one that is over, all of its bigger tasks have a time. Where one was skipped, nobody knows how long the whole took, and nothing is worked out from it. */
const known = (c: Ctx, id: Id): boolean => !goal(c.s, id).tasks.some((t) => t.state === 'done' && big(t) && !doneOf(c, t).some(timed));
/**
 * "About 7h left" (#144). It goes by the last two of the same kind that are over, by the hours that went into them, and names them. Without one of these, or before anything has gone in, nothing is said.
 * Past what they took there is nothing left to say either: how much longer it will be is known to nobody. A goal with a line of its own says by that line how far it is.
 */
export function leftOf(c: Ctx, g: Thing, lines: Thing[], money?: string): (Left & { line: string }) | undefined {
  if (g.state === 'done' || g.state === 'dropped' || lines.length) return undefined; const done = counted(c, g.id); if (!done) return undefined;
  const before = c.s.things().filter((t) => (t.role === 'goal' || t.role === 'project') && t.state === 'done' && t.id !== g.id && !t.with && !t.sealed && sameKind(g.name, t.name)).sort((a, b) => ((a.closed ?? '') + a.id > (b.closed ?? '') + b.id ? -1 : 1)).map((t) => ({ name: t.name, n: counted(c, t.id), id: t.id })).filter((x) => x.n && known(c, x.id)).slice(0, 2);
  const went = Math.floor(before.reduce((n, x) => n + x.n, 0) / (before.length || 1) / 30) * 30, by = went >= 240 ? Math.floor(went / 60) * 60 : went, left = about(by - done); if (left <= 0) return undefined;
  return { done: HOURS.done(c.f.minutes(done)), left: HOURS.left(c.f.minutes(left)), share: done / (done + left), by: HOURS.by(before.map((x) => ({ name: x.name, took: c.f.minutes(x.n) })), c.f.minutes(by)), line: HOURS.line([hours(c, done), money].filter(Boolean).join(' and '), !money && done === 60, hours(c, left), left === 60) };
}
