// What stands on their own days, for a question about them (#153). The rows are those of the page of the day, so an answer cannot leave out what the page shows. The words are in assistant/own-days.ts.
import { addDays, day as pageDay, type Day, fold, giveOf, goesBy, type Happening, type Id, instant, isDose, isNight, isTask, isThing, pageOf, span, terms, type Thing, unanswered, type Wall, wall, wallAt } from '@vidura/core';
import type { DaysAbout, DaysSeen, PlanRow } from '@vidura/assistant';
import { inPassing, isSleep } from './answers/day.ts';
import { dayRow, inCalendar, standsAt } from './answers/rows.ts';
import { replyOf } from './reply.ts';
import type { Ctx } from './views/types.ts';

const PARTS = { morning: ['04:00', '12:00'], afternoon: ['12:00', '17:00'], evening: ['17:00', '28:00'], night: ['17:00', '28:00'] } as const;
const mine = (c: Ctx, t: Thing | undefined): boolean => t?.holder === undefined || t.holder === c.w.me, holds = (c: Ctx, h: Happening): boolean => giveOf(c.s, h) === 'hold';
/** One thing, with the hour at which it stands on the page. An hour long is what we take where nobody said how long. */
function row(c: Ctx, h: Happening): PlanRow {
  const t = c.s.find(h.thing), dose = isDose(c.s, h), end = h.when.start && h.when.minutes && !dose ? wallAt(span(h.when, c.w.zone)![1], c.w.zone) : undefined, at = (h.state === 'done' ? h.when.start : standsAt(c, h) ?? h.when.start) as Wall | undefined, gone = h.state === 'planned' && (at ? (end ?? at) <= c.now : h.when.day < c.today);
  return { id: h.id, day: h.when.day, name: dayRow(c, h).name, ...(inCalendar(h) ? { theirs: true as const } : {}), ...(at ? { at } : {}), ...(end ? { to: end } : {}), ...(h.via === 'read' || h.when.minutes !== 60 ? { sure: true as const } : {}), ...(h.state === 'done' ? { done: true as const } : {}), ...(gone ? { over: true as const } : {}), ...(t?.role === 'rhythm' ? { each: t.id } : {}), ...(t?.role === 'task' && t.due?.day === h.when.day ? { last: true as const } : {}) };
}
/** Everything of that day: what has an hour, what has none, and what has its last day. Hours of work and the night are the frame of a day and nothing in it.
 *  What is planned after midnight stands on the page of the evening before, and is told on both: there with these words, and by the calendar on its own day. */
function rowsOf(c: Ctx, d: Day, past: boolean, hours: boolean): PlanRow[] {
  const p = pageDay(c.w, d), hs = past
    // What was done, bought and taken. The page of a day leaves out what was paid in passing, and here it was asked for.
    ? c.s.between(d, addDays(d, 1)).filter((h) => pageOf(c.w, h) === d && h.act === 'do' && h.state === 'done' && !isSleep(h) && !isNight(c.s, h) && !h.effects.some((e) => goesBy(e.thing, 'screen')) && (!h.thing || mine(c, c.s.find(h.thing))))
    : [...p.above.filter((h) => !isSleep(h) && !inPassing(c, h) && (!!h.thing || !h.effects.some((e) => e.kind === 'moves'))), ...p.notMarked, ...p.noHour, ...p.below.filter((h) => !isNight(c.s, h) && !holds(c, h)), ...c.s.between(d, d).filter((h) => h.act === 'do' && h.state === 'planned' && !!h.when.start && h.when.start.slice(0, 10) === d && pageOf(c.w, h) !== d && !isNight(c.s, h) && !holds(c, h) && mine(c, c.s.find(h.thing)))];
  const out = hs.map((h) => { const r = row(c, h); return { ...r, day: d, ...(r.at && r.at.slice(0, 10) > d && !past ? { night: true as const } : {}) }; }).filter((r) => r.name);
  // What began the day before and runs on: a flight in the night. One whose length nobody said is told only to whoever asks about that hour.
  if (!past) for (const h of c.s.between(addDays(d, -1), addDays(d, -1))) if (h.act === 'do' && h.state === 'planned' && h.when.start && h.when.start.slice(0, 10) < d && !isNight(c.s, h) && !holds(c, h) && !unanswered(h) && mine(c, c.s.find(h.thing))) { const r = row(c, h); if (r.to && r.to > `${d}T00:00` && r.name && (hours || r.sure)) out.push({ ...r, day: d, runs: true }); }
  if (!past) for (const t of c.s.things('task')) if (t.state !== 'done' && t.state !== 'dropped' && t.due?.day === d && mine(c, t) && !hs.some((h) => h.thing === t.id)) out.push({ id: t.id, day: d, name: t.name, last: true });
  return out.sort((a, b) => (`${a.at ?? '9'} ${a.name}` < `${b.at ?? '9'} ${b.name}` ? -1 : 1));
}
/** Where hours of sleep are on record, what is left of the day beside them, of today from now on. Where only hours of work are, what is left of those. Where neither is, nobody can know, and neither on a day with something that has no hour: a trip may take all of it. */
function freeOf(c: Ctx, d: Day, rows: PlanRow[]): Pick<DaysSeen['days'][number], 'work' | 'free'> {
  const from = Math.max(instant(wall(d, '00:00'), c.w.zone), d <= c.now.slice(0, 10) ? Math.ceil(c.w.now / 5) * 5 : 0), to = instant(wall(addDays(d, 1), '00:00'), c.w.zone), n = Math.max(0, to - from), busy = new Uint8Array(n), work = new Uint8Array(n), hours: [Wall, Wall][] = []; let sleeps = false;
  for (const h of c.s.between(addDays(d, -1), addDays(d, 1))) {
    if (h.act !== 'do' || h.state === 'skipped' || unanswered(h)) continue; const x = span(h.when, c.w.zone), t = c.s.find(h.thing); if (!x || x[1] <= from || x[0] >= to) continue; const paint = (on: Uint8Array) => { on.fill(1, Math.max(0, x[0] - from), Math.min(n, x[1] - from)); };
    if (isNight(c.s, h) || isSleep(h)) { sleeps = true; paint(busy); } else if (holds(c, h)) { paint(work); if (h.when.day === d) hours.push([h.when.start as Wall, wallAt(x[1], c.w.zone)]); } else if (!t?.serves) paint(busy);
  }
  const worked = hours.length ? { work: hours.sort() } : {}; if (rows.some((r) => !r.at && !r.last && !r.done && !isThing(c.s.get(r.id)!) && !(c.s.get(r.id) as Happening).thing) || (!sleeps && !hours.length)) return worked;
  const spans: [Wall, Wall][] = [], ok = (i: number) => i < n && !busy[i] && !!work[i] !== sleeps; for (let i = 0, a = -1; i <= n; i++) if (ok(i)) { if (a < 0) a = i; } else if (a >= 0) { if (i - a >= 15) spans.push([wallAt(from + a, c.w.zone), wallAt(from + i, c.w.zone)]); a = -1; }
  return { ...worked, free: { spans, of: sleeps ? 'sleep' : 'work' } };
}
/** Whole words, and the long ones also by how they begin: "tea" is no team and "car" no cardigan. */
const wordsOf = (s: string): string[] => (s.match(/[\p{L}\p{M}\p{N}]+/gu) ?? []).map(fold).filter(Boolean);
/** Every word that was asked for has to be in the name, or "the call with Kiran" would find the one with Asha. */
export function fitsTo(what: string): (name: string) => boolean { const ws = terms(what).flatMap(wordsOf).filter((w) => w.length > 1); return (name) => { const all = wordsOf(name); return ws.length > 0 && ws.every((w) => all.some((x) => x === w || (w.length > 3 && x.startsWith(w)) || (x.length > 3 && w.startsWith(x)))); }; }
/** Words that people put beside the name of what they mean. They count where something has them in its name, and else they are left out: "my next dentist appointment" is the dentist. */
const BESIDE = /(?<!\p{L})(?:appointments?|appt|booking|session|visit|meeting|next|wala|wali|wale|scheduled)(?!\p{L})/giu;
function named(c: Ctx, q: DaysAbout): PlanRow[] { const all = found(c, q, q.what!), less = q.what!.replace(BESIDE, ' ').trim(); return all.length || !less || less === q.what ? all : found(c, q, less); }
function found(c: Ctx, q: DaysAbout, what: string): PlanRow[] {
  const fits = fitsTo(what), days = (d: Day) => (d >= q.from && d <= q.to) || d === q.also, out: PlanRow[] = [], seen = c.s.between(addDays(c.today, -60), addDays(c.today, 400)).filter((h) => h.act === 'do' && !unanswered(h) && !holds(c, h));
  for (const t of c.s.things()) if ((t.role === 'task' || t.role === 'rhythm') && t.state !== 'dropped' && mine(c, t) && t.give !== 'hold' && !isDoseThing(c, t) && fits([t.name, c.s.find(t.about)?.name].filter(Boolean).join(' '))) {
    // Asked about a day, all of its days there are looked at, and not only the next one.
    const on = q.named ? seen.filter((h) => h.thing === t.id && (h.state === 'planned' || h.state === 'done') && days(h.when.day)) : []; if (on.length) out.push(...on.map((h) => ({ ...row(c, h), id: h.id, name: t.name }))); else out.push(ofThing(c, t, seen));
  }
  for (const h of seen) if (!h.thing && (h.state === 'planned' || h.state === 'done') && !h.effects.some((e) => e.kind === 'moves') && fits(dayRow(c, h).name)) out.push({ ...row(c, h), ...(h.when.minutes && h.when.start ? { minutes: h.when.minutes } : {}) });
  // What is still to come goes first. What is over is told only where nothing is.
  const ahead = out.filter((r) => !r.done && !r.over), past = out.filter((r) => r.over).slice(-1), done = out.filter((r) => r.done).slice(-1); return together(c, inOrder(q.named && out.some((r) => r.day && days(r.day)) ? out.filter((r) => r.day && days(r.day)) : q.ask === 'finished' ? [...ahead, ...(ahead.length ? [] : done.length ? done : past)] : ahead.length ? ahead : past));
}
/** A trip that stands on each of its days is one trip. Two tasks of one name on two days are two. */
function together(c: Ctx, rs: PlanRow[]): PlanRow[] { const out: PlanRow[] = []; for (const r of rs) { const was = out.at(-1); if (was && !r.at && !was.at && !r.each && !r.last && r.day && was.name === r.name && !c.s.find(r.id) && !c.s.find(was.id) && addDays(was.end ?? was.day!, 1) === r.day) was.end = r.day; else out.push({ ...r }); } return out; }
const inOrder = (rs: PlanRow[]): PlanRow[] => rs.sort((a, b) => `${a.day ?? '9'}${a.at ?? ''}`.localeCompare(`${b.day ?? '9'}${b.at ?? ''}`));
const isDoseThing = (c: Ctx, t: Thing): boolean => !!t.serves && c.s.find(t.serves)?.line?.unit === 'dose';
/** A thing with the next day on which it stands, or with the last one where that is gone and nobody marked it. */
function ofThing(c: Ctx, t: Thing, seen: Happening[]): PlanRow {
  const base: PlanRow = { id: t.id, name: t.name, ...(t.role === 'rhythm' ? { each: t.id } : {}), ...(t.minutes && !(t as { guessed?: unknown }).guessed ? { minutes: t.minutes } : {}) }; if (t.state === 'done') return { ...base, done: true, ...(t.closed ? { day: t.closed.slice(0, 10) as Day } : {}) };
  const own = inOrder(seen.filter((h) => h.thing === t.id && h.state === 'planned').map((h) => row(c, h))), r = own.find((x) => !x.over) ?? own.at(-1), at = r ? { day: r.day!, ...(r.at ? { at: r.at } : {}), ...(r.over ? { over: true as const } : {}) } : undefined;
  // A last day is what was promised, and the hours that were kept for it are when they mean to do it. Both are said.
  if (t.due && t.role === 'task' && (!at || !at.at)) return { ...base, day: t.due.day, last: true }; return at ? { ...base, ...at, ...(t.due && t.role === 'task' ? { due: t.due.day } : {}) } : base;
}
/** Their own words about it that nothing was made of. What was taken back or forgotten is not among them. */
function saidOf(c: Ctx, what: string, not: Id | undefined): DaysSeen['said'] {
  const fits = fitsTo(what); for (const h of [...c.s.between(addDays(c.today, -400), c.today)].reverse()) { const r = h.act === 'said' && h.id !== not && h.text ? replyOf(h) : undefined; if (r && r.state === 'kept' && !r.change && !(r as { hush?: true }).hush && !/[?？]|^(?:when|what|how|did|do|is|am)\b|(?:kab|eppudu)/i.test(h.text!) && fits(h.text!)) return { id: h.id, text: h.text!, day: h.when.day }; }
  return undefined;
}

/** What somebody meets for: an event, or something whose name says that others are there. */
const MEETS = /\b(?:meet|meeting|call|appointment|standup|stand-up|review|interview|class|session|lesson|with|dentist|doctor)\b/i;
/** What comes next, and all of it where two stand at one hour. */
function nextOf(c: Ctx, meets = false): PlanRow[] {
  const all = c.s.between(addDays(c.today, -1), addDays(c.today, 60)).filter((x) => x.act === 'do' && x.state === 'planned' && !!x.when.start && x.when.start > c.now && !isNight(c.s, x) && !holds(c, x) && !unanswered(x) && mine(c, c.s.find(x.thing)) && (!meets || (!isDose(c.s, x) && (!x.thing || MEETS.test(dayRow(c, x).name))))).sort((a, b) => (a.when.start! < b.when.start! ? -1 : 1));
  return all.filter((x) => x.when.start === all[0].when.start).map((x) => row(c, x)).sort((x, y) => (x.name < y.name ? -1 : 1));
}

/** `not`: the sentence that asks. */
export function ownDays(c: Ctx, q: DaysAbout, not?: Id): DaysSeen {
  if (q.ask === 'date') return { days: [] };
  if (q.what) { const things = named(c, q), said = things.length ? undefined : saidOf(c, q.what, not); return { days: [], things, ...(said ? { said } : {}) }; }
  if (q.ask === 'tasks') { const seen = c.s.between(addDays(c.today, -60), addDays(c.today, 400)).filter((h) => h.act === 'do'); return { days: [], things: inOrder(c.s.things().filter((t) => isTask(t) && mine(c, t)).map((t) => ofThing(c, t, seen))) }; }
  if (q.ask === 'next') { const meets = q.meets ? nextOf(c, true) : []; return meets.length || !q.meets ? { days: [], things: q.meets ? meets : nextOf(c) } : { days: [], things: nextOf(c), gone: true }; }
  const list: Day[] = []; for (let d = q.from; d <= q.to && list.length < 400; d = addDays(d, 1)) list.push(d); if (q.also) list.push(q.also); list.sort();
  if (q.ask === 'due') {
    const open = inOrder(c.s.things('task').filter((t) => t.state !== 'done' && t.state !== 'dropped' && !!t.due && mine(c, t)).map((t): PlanRow => ({ id: t.id, name: t.name, day: t.due!.day, last: true }))), late = open.filter((r) => r.day! < c.today); if (list.length > 60) return { days: [], things: open };
    return { days: list.map((d) => ({ day: d, rows: open.filter((r) => r.day === d) })), ...(late.length && q.from <= c.today ? { late } : {}) };
  }
  const span: readonly [string, string] = q.hours ?? (q.part ? PARTS[q.part] : ['', '']), hour = (w: Wall, d: Day) => (w.slice(0, 10) > d ? `${+w.slice(11, 13) + 24}${w.slice(13, 16)}` : w.slice(0, 10) < d ? '00:00' : w.slice(11, 16));
  const within = (r: PlanRow, [a, b]: readonly [string, string]): boolean => { if (!a) return true; if (!r.at) return b === '24:00' || a === '00:00' || !!q.part || !r.last; const x = hour(r.at, r.day!), y = r.to ? hour(r.to, r.day!) : x; return a === b ? x <= a && y > a : x < (b === '24:00' ? '28:00' : b) && (x >= a || y > a); };
  const whole = list.map((d) => ({ d, all: rowsOf(c, d, q.ask === 'did', !!span[0] || d === c.now.slice(0, 10)).filter((r) => !(r.night && list.includes(addDays(d, 1))) && !(r.runs && list.includes(addDays(d, -1)))) })), open = (r: PlanRow) => !r.done && !r.over;
  const days = whole.map(({ d, all }) => ({ day: d, rows: all.filter((r) => (q.ask === 'did' ? r.done : within(r, span) && !((q.ask === 'free' || q.now) && !open(r)))), ...(q.ask === 'free' && d >= c.today ? freeOf(c, d, all) : {}) }));
  const other = q.half && list.length === 1 && !days[0].rows.some((r) => r.at) ? whole[0].all.filter((r) => r.at && open(r) && within(r, q.half!)) : [];
  return { days, ...(q.now && !days[0].rows.length ? { soon: nextOf(c) } : {}), ...(other.length ? { other } : {}), ...(q.ask === 'free' && whole.some((x) => x.all.some((r) => !open(r))) ? { gone: true as const } : {}) };
}
/** Every record that an answer may name, wherever in it that stands. It is written down beside the answer, so that the answer goes when one of them is forgotten. Whatever is added to an answer later is found here by itself. */
export function idsIn(x: unknown): Id[] { return !x || typeof x !== 'object' ? [] : Array.isArray(x) ? x.flatMap(idsIn) : Object.entries(x).flatMap(([k, v]) => (k === 'id' && typeof v === 'string' ? [v] : idsIn(v))); }
