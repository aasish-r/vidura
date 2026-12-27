// What has gone into a project, and "About how long did it take?" (#144): asked once, for the last bigger task that was ticked off, on the page of what it belongs to. Skipped is skipped, and nothing is worked out from it.
import { addDays, type Happening, type Id, type Thing } from '@vidura/core';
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
