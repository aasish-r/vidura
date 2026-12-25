// What stands on their own days, for a question about them (#153). The rows are those of the page of the day, so an answer cannot leave out what the page shows. The words are in assistant/own-days.ts.
import { addDays, day as pageDay, type Day, fold, giveOf, goesBy, type Happening, isDose, isNight, isTask, isThing, pageOf, span, terms, type Thing, unanswered, type Wall, wall, wallAt, instant } from '@vidura/core';
import type { DaysAbout, DaysSeen, PlanRow } from '@vidura/assistant';
import { inPassing, isSleep } from './answers/day.ts';
import { dayRow, nextDay, standsAt } from './answers/rows.ts';
import type { Ctx } from './views/types.ts';

const PARTS = { morning: ['04:00', '12:00'], afternoon: ['12:00', '17:00'], evening: ['17:00', '28:00'], night: ['17:00', '28:00'] } as const;
const mine = (c: Ctx, t: Thing | undefined): boolean => t?.holder === undefined || t.holder === c.w.me;
/** One thing, with the hour at which it stands on the page. */
function row(c: Ctx, h: Happening): PlanRow {
  const t = c.s.find(h.thing), x = h.when.start && h.when.minutes ? wallAt(span(h.when, c.w.zone)![1], c.w.zone) : undefined, at = (h.state === 'done' ? h.when.start : standsAt(c, h) ?? h.when.start) as Wall | undefined;
  return { id: h.id, day: h.when.day, name: dayRow(c, h).name, ...(at ? { at } : {}), ...(x && !isDose(c.s, h) && (h.via === 'read' || h.when.minutes !== 60) ? { to: x } : {}), ...(h.state === 'done' ? { done: true as const } : {}), ...(t?.role === 'task' && t.due?.day === h.when.day ? { last: true as const } : {}) };
}
/** Everything of that day: what has an hour, what has none, and what has its last day. Hours of work and the night are the frame of a day and nothing in it. */
function rowsOf(c: Ctx, d: Day, past: boolean): PlanRow[] {
  const p = pageDay(c.w, d), hs = past
    // What was done, bought and taken. The page of a day leaves out what was paid in passing, and here it was asked for.
    ? c.s.between(d, addDays(d, 1)).filter((h) => pageOf(c.w, h) === d && h.act === 'do' && h.state === 'done' && !isSleep(h) && !isNight(c.s, h) && !h.effects.some((e) => goesBy(e.thing, 'screen')) && (!h.thing || mine(c, c.s.find(h.thing))))
    : [...p.above.filter((h) => !isSleep(h) && !inPassing(c, h) && (!!h.thing || !h.effects.some((e) => e.kind === 'moves'))), ...p.notMarked, ...p.noHour, ...p.below.filter((h) => !isNight(c.s, h) && giveOf(c.s, h) !== 'hold')], out = hs.map((h) => ({ ...row(c, h), day: d })).filter((r) => r.name);
  if (!past) for (const t of c.s.things('task')) if (t.state !== 'done' && t.state !== 'dropped' && t.due?.day === d && mine(c, t) && !hs.some((h) => h.thing === t.id)) out.push({ id: t.id, day: d, name: t.name, last: true });
  return out.sort((a, b) => (`${a.at ?? '9'} ${a.name}` < `${b.at ?? '9'} ${b.name}` ? -1 : 1));
}
/** Where hours of sleep are on record, what is left of the day beside them, of today from now on. Where only hours of work are, what is left of those. Where neither is, nobody can know. */
function freeOf(c: Ctx, d: Day): Pick<DaysSeen['days'][number], 'work' | 'free'> {
  const from = Math.max(instant(wall(d, '00:00'), c.w.zone), d === c.today ? c.w.now : 0), to = instant(wall(addDays(d, 1), '00:00'), c.w.zone), n = Math.max(0, to - from), busy = new Uint8Array(n), work = new Uint8Array(n), hours: [Wall, Wall][] = []; let sleeps = false;
  for (const h of c.s.between(addDays(d, -1), addDays(d, 1))) {
    if (h.act !== 'do' || h.state === 'skipped' || unanswered(h)) continue; const x = span(h.when, c.w.zone), t = c.s.find(h.thing); if (!x || x[1] <= from || x[0] >= to) continue; const paint = (on: Uint8Array) => { on.fill(1, Math.max(0, x[0] - from), Math.min(n, x[1] - from)); };
    if (isNight(c.s, h) || h.effects.some((e) => goesBy(e.thing, 'sleep'))) { sleeps = true; paint(busy); } else if (giveOf(c.s, h) === 'hold') { paint(work); if (h.when.day === d) hours.push([h.when.start as Wall, wallAt(x[1], c.w.zone)]); } else if (!t?.serves) paint(busy);
  }
  const left = (f: (i: number) => boolean) => { let m = 0; for (let i = 0; i < n; i++) if (!busy[i] && f(i)) m++; return Math.floor(m / 30) * 30; };
  return { ...(hours.length ? { work: hours.sort() } : {}), ...(sleeps ? { free: { minutes: left((i) => !work[i]), of: 'sleep' as const } } : hours.length ? { free: { minutes: left((i) => !!work[i]), of: 'work' as const } } : {}) };
}
/** Something that is on record by that name: every word of it has to be there, or "Amma's birthday" would find the call to Amma. */
function named(c: Ctx, what: string): PlanRow[] {
  const ws = terms(what).map(fold).filter((w) => w.length > 1), fits = (name: string) => { const f = fold(name); return ws.length > 0 && ws.every((w) => f.includes(w)); }, out: PlanRow[] = [];
  for (const t of c.s.things()) if ((t.role === 'task' || t.role === 'rhythm') && t.state !== 'dropped' && mine(c, t) && t.give !== 'hold' && !t.serves && fits([t.name, c.s.find(t.about)?.name].filter(Boolean).join(' '))) out.push(ofThing(c, t));
  for (const h of c.s.between(c.today, addDays(c.today, 400))) if (h.act === 'do' && !h.thing && h.state === 'planned' && !unanswered(h) && fits(dayRow(c, h).name) && !out.some((r) => r.name === dayRow(c, h).name && !r.done)) out.push(row(c, h));
  // The latest that was done answers "Did I finish it?". For "When is it?" what is still to come goes first.
  return out.sort((a, b) => Number(!!a.done) - Number(!!b.done) || `${a.day ?? '9'}${a.at ?? ''}`.localeCompare(`${b.day ?? '9'}${b.at ?? ''}`));
}
function ofThing(c: Ctx, t: Thing): PlanRow {
  const h = nextDay(c, t), base = { id: t.id, name: t.name, ...(t.minutes ? { minutes: t.minutes } : {}) }; if (t.state === 'done') return { ...base, done: true, ...(t.closed ? { day: t.closed.slice(0, 10) as Day } : {}) };
  // A last day is what was promised, and the hours that were kept for it are when they mean to do it. Both are said.
  if (t.due && t.role === 'task' && !h?.when.start) return { ...base, day: t.due.day, last: true }; return h ? { ...base, day: h.when.day, ...(h.when.start ? { at: h.when.start as Wall } : {}), ...(t.due ? { due: t.due.day } : {}) } : { ...base, ...(t.due ? { day: t.due.day, last: true as const } : {}) };
}

export function ownDays(c: Ctx, q: DaysAbout): DaysSeen {
  if (q.ask === 'date') return { days: [] };
  if (q.what) { const all = named(c, q.what); return { days: [], things: q.ask === 'when' || q.ask === 'long' ? all.filter((r) => !r.done) : all }; }
  if (q.ask === 'tasks') return { days: [], things: c.s.things().filter((t) => isTask(t) && mine(c, t)).map((t) => ofThing(c, t)).sort((a, b) => `${a.day ?? '9'}${a.at ?? ''}`.localeCompare(`${b.day ?? '9'}${b.at ?? ''}`)) };
  if (q.ask === 'next') { const h = c.s.between(c.today, addDays(c.today, 60)).filter((x) => x.act === 'do' && x.state === 'planned' && !!x.when.start && x.when.start > c.now && !isNight(c.s, x) && giveOf(c.s, x) !== 'hold' && !unanswered(x) && (!x.thing || mine(c, c.s.find(x.thing)))).sort((a, b) => (a.when.start! < b.when.start! ? -1 : 1))[0]; return { days: [], things: h ? [row(c, h)] : [] }; }
  const list: Day[] = []; for (let d = q.from; d <= q.to && list.length < 400; d = addDays(d, 1)) list.push(d); if (q.also) list.push(q.also);
  if (q.ask === 'due') { const until = list.at(-1)!; if (list.length > 60) return { days: [], things: c.s.things('task').filter((t) => t.state !== 'done' && t.state !== 'dropped' && !!t.due && t.due.day <= until && mine(c, t)).map((t): PlanRow => ({ id: t.id, name: t.name, day: t.due!.day, last: true })).sort((a, b) => (a.day! < b.day! ? -1 : 1)) }; }
  const inPart = (r: PlanRow): boolean => { if (!q.part || !r.at) return true; const [a, b] = PARTS[q.part], hour = r.at.slice(0, 10) > r.day! ? `${+r.at.slice(11, 13) + 24}${r.at.slice(13, 16)}` : r.at.slice(11, 16), till = r.to && r.to.slice(0, 10) === r.at.slice(0, 10) ? r.to.slice(11, 16) : hour; return hour < b && (hour >= a || till > a); };
  return { days: list.map((d) => ({ day: d, rows: rowsOf(c, d, q.ask === 'did').filter((r) => (q.ask === 'due' ? r.last : q.ask === 'did' ? r.done : inPart(r)) && !(q.ask === 'free' && (r.done || (d === c.today && !!r.at && (r.to ?? r.at) < c.now)))), ...(q.ask === 'free' && d >= c.today ? freeOf(c, d) : {}) })) };
}
