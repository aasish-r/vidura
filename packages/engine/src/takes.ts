// "How long will it take?" (docs/decisions/234). Nobody's time is guessed: it is asked once, beside the answer that put the task on record or left it out of a plan, and a skipped question never comes back.
import { addDays, type Day, dow, type Happening, type Id, isThing, planWeek, type Rec, type Thing } from '@vidura/core';
import type { Deed } from '@vidura/assistant';
import type { Reply } from './reply.ts';
import type { Ctx } from './views/types.ts';

export const TAKES = [15, 30, 60, 120], LONGEST = 6000; const Q = { text: 'How long will it take?', skip: 'Skip', other: 'Other, in minutes', set: 'Set' };
export interface TakesAsk { id: Id; name: string; text: string; options: { minutes: number; label: string }[]; other: string; set: string; /** It was left out of this plan: with an answer it is placed there. */ plan?: { from: Day; to: Day } }
/** Only a thing to do that is one's own, still open, without a length, and not asked about before. A medicine is none: it is a line and its hours. */
export const mayAsk = (t: Thing | undefined): t is Thing => t?.role === 'task' && t.state === 'open' && !t.minutes && !t.asked && !t.with && !t.sealed && !t.gone;
/** The days that a plan is for. A week asked for on its last evening means the days that come, and not the two hours that are left. */
export function planDays(c: Ctx, x: Deed): [Day, Day] {
  const w = x.when, day = w.day ?? c.today, last = dow(c.today) === 0 && (!w.week || w.week <= c.today), week = last ? addDays(c.today, c.now.slice(11) >= '17:00' ? 1 : 0) : w.week ?? c.today;
  const a = x.do === 'plan_day' ? day : week < c.today ? c.today : week, b = x.do === 'plan_day' ? day : last ? addDays(c.today, 7) : w.week ? addDays(w.week, 6) : addDays(c.today, 6 - ((dow(c.today) + 6) % 7)); return [a, b < a ? a : b];
}
/** What is asked beside this answer: one at a time, on the day it was said, and never beside another question. What is paid needs no hour of a day, so it is asked about only when a plan leaves it out. */
export function takesOf(c: Ctx, h: Happening, r: Reply, made: Rec[]): TakesAsk | undefined {
  if (r.state !== 'done' || r.look || r.fit || (r.shows && r.shows.view !== 'planned') || h.when.day !== c.today) return undefined;
  const plan = r.deeds?.findLast((d) => d.do === 'plan_day' || d.do === 'plan_week'), days = plan && planDays(c, plan), t = days ? planWeek(c.w, ...days).unknown.find(mayAsk) : made.filter(isThing).find((x) => mayAsk(x) && !x.does);
  return t && { id: t.id, name: t.name, text: Q.text, options: [...TAKES.map((n) => ({ minutes: n, label: c.f.minutes(n) })), { minutes: 0, label: Q.skip }], other: Q.other, set: Q.set, ...(days ? { plan: { from: days[0], to: days[1] } } : {}) };
}
