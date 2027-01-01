// The arithmetic of a line on a page. Time is 0 to 1 from the past edge to the future edge; the value is 0 to 1 across the lane.
// Nothing is joined across a gap, and nothing is drawn after "now" but the plan's own path.
import { addDays, bucketOf, committed, dayNo, FRESH, history, nextBucket, path, type Day, type Per, type Point, type Standing, standing, strokes, type Thing, livedOn } from '@vidura/core';
import type { Drawing, Mark } from '../views/track.ts';
import type { Ctx } from '../views/types.ts';
import { L } from '../lines.ts';

export interface Stretch { from: Day; to: Day }
/** A dated thing before it has a place on the line. */
export interface Dated extends Omit<Mark, 'x' | 'y'> { day: Day }
const monthOf = (d: Day, n: number): Day => { let m = d.slice(0, 8) + '01'; for (let i = 0; i < Math.abs(n); i++) m = n > 0 ? nextBucket(m, 'month') : addDays(m, -1).slice(0, 8) + '01'; return m; };
/** Six months with now in the middle, as Track draws them. */
export const sixMonths = (today: Day): Stretch => ({ from: monthOf(today, -2), to: monthOf(today, 4) });
export const held = (t: Thing): boolean => ['account', 'loan', 'fund'].includes(t.line?.kind ?? '');
/** Which day a balance is of. One that was counted on from an earlier reading says so, because an entry of today does not make it a balance of today. */
export const ofDay = (c: Ctx, at: Standing): string => at.read && at.day > at.read ? L.countedFrom(long(c, at.read)) : L.asOf(long(c, at.read ?? at.day));
/** The same, only where the reading behind it is too old to stand for today. */
export function oldBalance(c: Ctx, t: Thing): string | undefined { const at = held(t) ? standing(c.s, t, c.today) : undefined; return at && dayNo(c.today) - dayNo(at.read ?? at.day) > (at.read ? FRESH : 31) ? ofDay(c, at) : undefined; }
/** 14 pixels of a lane as a part of its height: two marks closer than that are one, with its count. */
const NEAR = 0.034;

/** A stretch with no reading, by the days that are missing. */
export interface Missing { from: Day; to: Day }
/** Where nobody measured: longer than three of its usual steps, and never less than five days. A line that is read once a week has no gap after eight. */
export function missing(days: Day[], today: Day): Missing[] {
  const steps = days.slice(1).map((d, i) => dayNo(d) - dayNo(days[i])).sort((a, b) => a - b), usual = steps[Math.floor(steps.length / 2)] ?? 7, most = Math.max(5, usual * 3);
  return [...days, addDays(today, 1)].slice(1).flatMap((d, i) => (days[i] && dayNo(d) - dayNo(days[i]) > most ? [{ from: addDays(days[i], 1), to: addDays(d, -1) }] : []));
}
export const daysRead = (c: Ctx, t: Thing): Day[] => [...new Set(c.s.touching(t.id).filter((h) => h.state === 'done' && h.when.day <= c.today && h.effects.some((e) => e.thing === t.id && e.kind !== 'uses' && e.n !== undefined)).map((h) => h.when.day))].sort();

interface Lived { strokes: Point[][]; gaps: (Missing & { a: Day; b: Day })[] }          // a, b: the points on either side
/** What was lived, as strokes. A figure for a week stands at the end of that week. */
function lived(c: Ctx, t: Thing, over: Stretch, per: Per, steps: boolean): Lived {
  if (held(t)) {
    // A balance holds until it moves, and it is known from the day it was written down and not before.
    const since = daysRead(c, t)[0], made = t.made && livedOn(c.w, t.made), first = made ? (since && since < made ? since : made) : over.from, all = history(c.s, t, 'day', first > over.from ? first : over.from, c.today).filter((p) => p.v !== null);
    // Joined, only the turns are kept. As steps, the old balance still stands on the day of the new one, so the line goes straight across.
    const turns = all.flatMap((p, i) => { const moved = !!i && p.v !== all[i - 1].v; return !i || i === all.length - 1 || moved ? [...(steps && moved ? [{ ...p, v: all[i - 1].v }] : []), p] : []; });
    return { strokes: turns.length ? [turns] : [], gaps: [] };
  }
  const read = daysRead(c, t), holes = missing(read, c.today).filter((m) => m.to >= over.from), last = (d: Day) => { const e = addDays(nextBucket(d, per), -1); return e > c.today ? c.today : e; };
  const each = t.line!.shape === 'level' || per === 'day' ? best(c, t, over.from, history(c.s, t, 'day', over.from, c.today)).filter((p) => p.v !== null) : undefined;
  let out: Point[][];
  if (each && each.length <= 60) { out = []; for (const p of each) { const before = out.at(-1)?.at(-1); if (before && !holes.some((m) => m.from > before.day && m.to < p.day)) out.at(-1)!.push(p); else out.push([p]); } }
  else {
    out = [];
    for (const s of strokes(best(c, t, over.from, history(c.s, t, per, bucketOf(over.from, per), c.today)).map((p) => ({ ...p, day: last(p.day) })).filter((p) => p.day >= over.from))) {
      // Five days that nobody measured can lie inside two weeks that both have a figure. The line is broken where most of them are.
      const cut = new Set(holes.flatMap((m) => { const shared = s.map((p, i) => (i ? Math.min(dayNo(p.day), dayNo(m.to)) - Math.max(dayNo(s[i - 1].day) + 1, dayNo(m.from)) + 1 : 0)), most = Math.max(...shared); return most > 0 ? [shared.indexOf(most)] : []; }));
      let from = 0; for (let i = 1; i <= s.length; i++) if (i === s.length || cut.has(i)) { out.push(s.slice(from, i)); from = i; }
    }
  }
  const gaps = out.slice(1).map((s, i) => {
    const a = out[i].at(-1)!.day, b = s[0].day, hole = holes.find((m) => m.from <= b && m.to > a), before = read.filter((d) => d <= a).at(-1) ?? a, after = read.find((d) => d > a) ?? b;
    return { a, b, ...(hole ?? { from: addDays(before, 1), to: addDays(after, -1) }) };
  });
  const end = out.at(-1)?.at(-1)?.day, open = holes.find((m) => m.to === c.today); if (end && open) gaps.push({ a: end, b: c.today, ...open });
  return { strokes: out, gaps };
}

/** What a loan comes to by what is already decided. Not a forecast: only payments that have a day. A fund nobody has set a target for has no path, and its deposits are marks. */
const decided = (c: Ctx, t: Thing, v: number, to: Day) => { let at = v; return [{ day: c.today, v }, ...committed(c.s, t.id, c.today, to).filter((x) => x.day < to).sort((a, b) => (a.day < b.day ? -1 : 1)).map((x) => { at += x.n; return { day: x.day, v: at }; })]; };

export interface How {
  per?: Per; marks?: Dated[]; near?: number;
  steps?: true;                                                                         // a balance as it moved, on the day it moved. Without it the turns are joined
  points?: Point[]; unit?: string;                                                      // a line that is worked out from others, such as all spending
  span?: number;                                                                        // how many days each of those points stands for
  ends?: string[];
  band?: { lo?: number; hi?: number; text: string };                                    // a lab's own range, behind the line
}
/** Thirty days and a little ahead, for what a phone has only just brought (#186). Over six months it would be a tick. */
export const thirtyDays = (today: Day): Stretch => ({ from: addDays(today, -30), to: addDays(today, 12) });
const isShort = (over: Stretch): boolean => dayNo(over.to) - dayNo(over.from) <= 60;
/** What stands beside a drawing: its weeks where it is short, its months, or its years. */
export function scaleOf(c: Ctx, over: Stretch, x: (d: Day) => number): Drawing['months'] {
  const out: Drawing['months'] = []; if (isShort(over)) { for (let d = addDays(over.from, 1); d < c.today; d = addDays(d, 7)) out.push({ x: x(d), text: shortDate(c, d) }); return out; }
  for (let m = monthOf(over.from, 0); m < over.to; m = nextBucket(m, 'month')) out.push({ x: x(m), text: over.to.slice(0, 4) > String(+over.from.slice(0, 4) + 1) ? m.slice(0, 4) : c.f.month(m) }); return out;
}
/** The frame of a line that has nothing on it yet: the months, now, where it is going if that is known, and what already has a day. No point is made up. */
export function frame(c: Ctx, t?: Thing, over: Stretch = sixMonths(c.today), due: Dated[] = []): Drawing {
  const x = (d: Day) => Math.max(0, Math.min(1, (dayNo(d) - dayNo(over.from)) / (dayNo(over.to) - dayNo(over.from)))), months = scaleOf(c, over, x);
  const goal = t?.target && t.target.by <= over.to ? { x: x(t.target.by), y: 0.8, text: targetText(c, t), ...targetParts(c, t) } : undefined;
  return { lived: [], now: x(c.today), months: months.filter((m, i) => m.text !== months[i - 1]?.text), marks: placed(c, due.filter((m) => m.day >= over.from && m.day < over.to), x, [], undefined, NEAR), ...(goal ? { target: goal } : {}), said: [L.laneEmpty, t?.target ? L.aiming(c.f.amount(t.target.value, t.line!.unit, { decimals: t.decimals }), long(c, t.target.by)) : ''].filter(Boolean).join(' ') };
}
/** The lowest and the highest figure of a lane. What is measured has a least width, a twentieth of the figure itself: 94 kg and 93.8 the day after went from one edge of the lane to the other (the owner, 31 December).
 *  Money keeps its own, because there a small change is one, and so does what a lab measured. */
const LEAST = 0.05;
function heights(t: Thing, vs: number[], band: boolean): [lo: number, hi: number] {
  const lo = Math.min(...vs), hi = Math.max(...vs), least = Math.max(Math.abs(lo), Math.abs(hi)) * LEAST; if (hi === lo || band || t.decimals !== undefined || t.line!.kind !== 'body' || hi - lo >= least) return [lo, hi];
  const mid = (lo + hi) / 2; return [mid - least / 2, mid + least / 2];
}
export function draw(c: Ctx, t: Thing, over: Stretch, o: How = {}): Drawing | undefined {
  const unit = o.unit ?? t.line!.unit, x = (d: Day) => Math.max(0, Math.min(1, (dayNo(d) - dayNo(over.from)) / (dayNo(over.to) - dayNo(over.from)))), loan = t.line!.kind === 'loan', up = (v: number) => (loan ? -v : v);
  const was = o.points ? { strokes: strokes(o.points), gaps: [] as Lived['gaps'] } : lived(c, t, over, o.per ?? 'week', !!o.steps), ps = was.strokes.flat(); if (!ps.length) return undefined;
  if (o.points) was.gaps = was.strokes.slice(1).map((s, i) => { const a = was.strokes[i].at(-1)!.day, b = s[0].day; return { a, b, from: addDays(a, 1), to: addDays(b, -(o.span ?? 7)) }; });
  const own = path(c.s, t, c.today), more = !own && loan && !o.points ? decided(c, t, ps.at(-1)!.v!, over.to) : undefined, plan = own ? own.points.filter((p) => p.day <= over.to) : more && more.length > 1 ? more : undefined;
  // A deposit is a step: nothing until its day, and then all of it.
  const ahead = plan && (own?.shape === 'steps' ? [...plan.flatMap((p, i) => (i ? [{ day: p.day, v: plan[i - 1].v }, p] : [p])), ...(t.target && t.target.by <= over.to && plan.at(-1)!.day < t.target.by ? [{ day: t.target.by, v: plan.at(-1)!.v }] : [])] : plan);
  const vs = [...ps.map((p) => up(p.v!)), ...(ahead?.map((p) => up(p.v)) ?? []), ...(t.target ? [t.target.value] : []), ...(o.band ? [o.band.lo, o.band.hi].filter((v) => v !== undefined) : [])], [lo, hi] = heights(t, vs, !!o.band), y = (v: number) => (hi === lo ? 0.5 : (up(v) - lo) / (hi - lo));
  const months = scaleOf(c, over, x);
  const text = (v: number) => (loan ? L.left(c.f.amount(0 - v, unit, { decimals: t.decimals })) : c.f.amount(v, unit, { decimals: t.decimals })), at = (d: Day) => c.f.day(d, { from: c.today });
  const line = was.strokes.map((s) => s.map((p) => ({ x: x(p.day), y: y(p.v!), at: at(p.day), value: text(p.v!) }))), route = ahead?.map((p) => ({ x: x(p.day), y: y(p.v) }));
  const target = t.target && t.target.by <= over.to ? { x: x(t.target.by), y: y(t.target.value), text: targetText(c, t), ...targetParts(c, t) } : undefined;
  const gaps = was.gaps.map((g) => ({ from: x(g.a), to: x(g.b), text: L.noData, said: L.noDataFor(g.from === g.to ? at(g.from) : `${at(g.from)} ${L.paper.to} ${at(g.to)}`, g.from === g.to) }));
  const first = line[0][0], end = line.at(-1)!.at(-1)!, same = ps.length === 1 || first.at === end.at, now = held(t) && !o.points ? standing(c.s, t, c.today) : undefined, of = now?.read && now.read < c.today ? `${end.value}, ${ofDay(c, now)}` : undefined;
  return {
    lived: line, ...(route ? { path: route } : {}), now: x(c.today), months: months.filter((m, i) => m.text !== months[i - 1]?.text), ...(target ? { target } : {}), ...(/^\d{4}$/.test(months[0]?.text ?? '') ? { years: true as const } : {}),
    marks: placed(c, (o.marks ?? []).filter((m) => m.day >= over.from && m.day < over.to), x, [...line.flat()], route, o.near ?? NEAR), ...(gaps.length ? { gaps } : {}), ...(o.ends ? { ends: o.ends } : {}), ...(o.band ? { band: { from: o.band.lo === undefined ? -0.3 : y(o.band.lo), to: o.band.hi === undefined ? 1.3 : y(o.band.hi), text: o.band.text } } : {}),
    said: [of ? same ? `${of}.` : L.wentTo(first.value, first.at, of) : same ? L.standsAt(end.value, end.at) : L.wentFrom(first.value, first.at, end.value, end.at), ...gaps.map((g) => g.said), t.target ? L.aiming(c.f.amount(t.target.value, unit, { decimals: t.decimals }), long(c, t.target.by)) : '', o.band ? `${o.band.text.charAt(0).toUpperCase()}${o.band.text.slice(1)}.` : ''].filter(Boolean).join(' '),
  };
}
/** Where the line stands at a moment, between two of its points. */
function heightAt(points: { x: number; y: number }[], x: number): number | undefined {
  for (let i = points.length - 1; i > 0; i--) { const a = points[i - 1], b = points[i]; if (a.x <= x && x <= b.x) return b.x === a.x ? b.y : a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x); }
  return points.length === 1 && points[0].x === x ? points[0].y : undefined;
}
/** Each dated thing on the line. What would lie on top of each other is one mark with its count. */
function placed(c: Ctx, all: Dated[], x: (d: Day) => number, line: { x: number; y: number }[], route: { x: number; y: number }[] | undefined, near: number): Mark[] {
  const groups: Dated[][] = []; for (const m of all) { const g = groups.at(-1); if (g && x(m.day) - x(g[0].day) < near && !!g[0].ahead === !!m.ahead) g.push(m); else groups.push([m]); }
  return groups.map((g) => {
    const { day, ...m } = g[0], y = (m.ahead ? route && heightAt(route, x(day)) : undefined) ?? heightAt(line, x(day)), many = g.length > 1 ? c.f.count(g.length, 'entry', 'entries') : undefined, on = shortDate(c, day), until = shortDate(c, g.at(-1)!.day);
    return { x: x(day), ...(y === undefined ? {} : { y }), ...(many ? { text: g.map((k) => k.text).join('; '), when: on === until ? on : `${on} ${L.paper.to} ${until}`, name: many, ...(m.ahead ? { ahead: true as const } : {}) } : m) };
  });
}
/** A line that keeps the best never falls: a shorter run a week later is still a run after the longer one. A week without one stays empty. */
function best(c: Ctx, t: Thing, from: Day, ps: Point[]): Point[] {
  if (t.line!.shape !== 'max') return ps;
  let top = standing(c.s, t, addDays(bucketOf(from, 'week'), -1))?.v ?? -Infinity;
  return ps.map((p) => { if (p.v === null) return p; top = Math.max(top, p.v); return { ...p, v: top }; });
}
const targetParts = (c: Ctx, t: Thing) => { const u = t.line!.unit, a = t.line!.shape === 'mean' ? ' a day' : '', day = shortDate(c, t.target!.by), value = c.f.amount(t.target!.value, u, { short: true, decimals: t.decimals }); return { value, amount: `${value}${a}`, day, full: `${c.f.amount(t.target!.value, u, { decimals: t.decimals })}${a} · ${day}` }; };
export const targetText = (c: Ctx, t: Thing): string => { const p = targetParts(c, t); return `${p.amount} · ${p.day}`; };
/** 14 March, without the day of the week. */
export const long = (c: Ctx, d: Day): string => c.f.day(d, { long: true, from: c.today }).replace(/^\S+ /, '');
/** 14 Mar, with the year when it is far off. */
export const shortDate = (c: Ctx, d: Day): string => c.f.day(d, { from: addDays(d, -40) }).replace(/^\S+ /, '') + (dayNo(d) - dayNo(c.today) > 300 ? ` ${d.slice(0, 4)}` : '');
/** The month in which the payments that repeat bring a loan to nothing. */
export function clearsIn(c: Ctx, t: Thing, v: number): Day | undefined {
  const pays = c.s.things('rhythm').find((r) => r.state !== 'dropped' && r.rule?.freq === 'month' && !r.rule.every && r.does?.some((e) => e.thing === t.id && e.n! > 0)), each = pays?.does?.find((e) => e.thing === t.id)?.n; if (!each || v >= 0) return undefined;
  // The first payment still ahead is this month's if its day has not come, and next month's otherwise.
  let m = monthOf(c.today, 0); const paid = !committed(c.s, t.id, c.today, addDays(nextBucket(m, 'month'), -1)).some((x) => x.n > 0); for (let i = Math.min(600, Math.ceil(-v / each)) - (paid ? 0 : 1); i > 0; i--) m = nextBucket(m, 'month'); return m;
}
