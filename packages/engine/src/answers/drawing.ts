// The arithmetic of a line on a page. Time is 0 to 1 from the past edge to the future edge; the value is 0 to 1 across the lane.
// Nothing is joined across a gap, and nothing is drawn after "now" but the plan's own path.
import { addDays, bucketOf, dayNo, history, nextBucket, path, type Day, type Per, type Point, standing, strokes, type Thing } from '@vidura/core';
import type { Drawing } from '../views/track.ts';
import type { Ctx } from '../views/types.ts';

export interface Stretch { from: Day; to: Day }
const monthOf = (d: Day, n: number): Day => { let m = d.slice(0, 8) + '01'; for (let i = 0; i < Math.abs(n); i++) m = n > 0 ? nextBucket(m, 'month') : addDays(m, -1).slice(0, 8) + '01'; return m; };
/** Six months with now in the middle, as Track draws them. */
export const sixMonths = (today: Day): Stretch => ({ from: monthOf(today, -2), to: monthOf(today, 4) });

export function draw(c: Ctx, t: Thing, over: Stretch, o: { per?: Per; marks?: { day: Day; text: string }[] } = {}): Drawing | undefined {
  const unit = t.line!.unit, per = o.per ?? 'week', x = (d: Day) => Math.max(0, Math.min(1, (dayNo(d) - dayNo(over.from)) / (dayNo(over.to) - dayNo(over.from))));
  const last = (d: Day) => { const e = addDays(nextBucket(d, per), -1); return e > c.today ? c.today : e; };        // a week's figure stands at the end of its week
  const lived = strokes(best(c, t, over.from, history(c.s, t, per, bucketOf(over.from, per), c.today)).filter((p) => last(p.day) >= over.from));
  const ahead = path(c.s, t, c.today), vs = [...lived.flat().map((p) => p.v!), ...(ahead?.points.map((p) => p.v) ?? []), ...(t.target ? [t.target.value] : [])];
  if (!lived.length) return undefined;
  const lo = Math.min(...vs), hi = Math.max(...vs), y = (v: number) => hi === lo ? 0.5 : (v - lo) / (hi - lo);
  const months: Drawing['months'] = []; for (let m = monthOf(over.from, 0); m < over.to; m = nextBucket(m, 'month')) months.push({ x: x(m), text: over.to.slice(0, 4) > String(+over.from.slice(0, 4) + 1) ? m.slice(0, 4) : c.f.month(m) });
  return {
    lived: lived.map((s) => s.map((p) => ({ x: x(last(p.day)), y: y(p.v!), at: c.f.day(last(p.day), { from: c.today }), value: c.f.amount(p.v!, unit) }))),
    ...(ahead ? { path: ahead.points.filter((p) => p.day <= over.to).map((p) => ({ x: x(p.day), y: y(p.v) })) } : {}),
    now: x(c.today), months: months.filter((m, i) => m.text !== months[i - 1]?.text),
    ...(t.target && t.target.by <= over.to ? { target: { x: x(t.target.by), y: y(t.target.value), text: targetText(c, t) } } : {}),
    marks: (o.marks ?? []).filter((m) => m.day >= over.from && m.day <= over.to).map((m) => ({ x: x(m.day), text: m.text })),
  };
}
/** A line that keeps the best never falls: a shorter run a week later is still a run after the longer one. A week without one stays empty. */
function best(c: Ctx, t: Thing, from: Day, ps: Point[]): Point[] {
  if (t.line!.shape !== 'max') return ps;
  let top = standing(c.s, t, addDays(bucketOf(from, 'week'), -1))?.v ?? -Infinity;
  return ps.map((p) => { if (p.v === null) return p; top = Math.max(top, p.v); return { ...p, v: top }; });
}
export const targetText = (c: Ctx, t: Thing): string => `${c.f.amount(t.target!.value, t.line!.unit, { short: true })}${t.line!.shape === 'mean' ? ' a day' : ''} · ${shortDate(c, t.target!.by)}`;
/** 14 Mar, with the year when it is far off. */
export const shortDate = (c: Ctx, d: Day): string => c.f.day(d, { from: addDays(d, -40) }).replace(/^\S+ /, '') + (dayNo(d) - dayNo(c.today) > 300 ? ` ${d.slice(0, 4)}` : '');
