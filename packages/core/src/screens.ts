// What stands behind the screens: each is a question over the same three records. Nothing here writes.
import { isMoney } from './currency.ts';
import { isThing, type Day, type Happening, type Id, type Thing, type Wall } from './schema.ts';
import { goesBy, type Store } from './store.ts';
import { isDose } from './dose.ts';
import { taggedAs } from './tags.ts';
import { giveOf, opens, sideOf, unanswered, upwards, weigh, without, type Future, type World } from './futures.ts';
import { balance, history } from './lines.ts';
import { search, why, type Block, type Item } from './plan.ts';
import { addDays, dayNo, dayOf, instant, nightOf, offset, span, wall, wallAt } from './time.ts';

const name = (s: Store, h: Happening) => h.text ?? s.find(h.thing)?.name ?? '';

/** Someone else's part of a shared thing, and the coach's step, are not rows of my day. A step is asked about in the evening. */
const onMyDay = (w: World, h: Happening): boolean => {
  const t = h.thing ? w.s.get(h.thing) : undefined;
  if (h.when.start) return !(t && isThing(t) && t.holder && t.holder !== w.me);
  if (h.slot && isDose(w.s, h)) return !(t && isThing(t) && t.holder && t.holder !== w.me);   // a tablet that was taken, and nobody knows at what minute
  if (t && isThing(t) && t.role === 'task' && h.effects.length && h.effects.every((e) => e.unit === 'min')) return true;   // ticked off, and somebody said how long it took
  if (h.effects.length) return false;                                          // a payment or a count has a day but no hour, and lives on its line
  if (!h.thing) return true;                                                   // a birthday, a holiday, a dentist whose hour nobody has said
  if (!t || !isThing(t)) return false;
  return t.role === 'task' || t.role === 'rhythm' && !t.serves && (t.holder === undefined || t.holder === w.me);
};
/** The page on which it stands. A day lasts until four, so the call of half past midnight is the last thing of the evening before and stands nowhere else. A night's sleep keeps the day it ends on.
 *  Whoever is up for the day already, before four, has that hour on the day that has begun. */
export function pageOf(w: World, h: Happening): Day {
  const { day, start } = h.when; if (!start || start.slice(0, 10) !== day || nightOf(start) === day || isNight(w.s, h) || h.effects.some((e) => goesBy(e.thing, 'sleep'))) return day;
  return instant(start, w.zone) <= w.now ? livedOn(w, start) : today(w) >= day ? day : nightOf(start);
}
/** Has its hour gone by? What lasts is over at its end. A tablet is a moment: the length it is given only makes room for it on a page. */
export const isPast = (w: World, h: Happening): boolean => { const x = span(h.when, w.zone); return !!x && x[isDose(w.s, h) ? 0 : 1] <= w.now; };
/** One day: done above, not marked, planned below, and what has a day but no hour. */
export function day(w: World, d: Day) {
  const all = w.s.between(d, addDays(d, 1)).filter((h) => pageOf(w, h) === d && h.act === 'do' && h.state !== 'skipped' && onMyDay(w, h));
  const from = (h: Happening) => span(h.when, w.zone)?.[0] ?? -1, inOrder = (hs: Happening[]) => hs.sort((a, b) => from(a) - from(b));
  const planned = all.filter((h) => h.state === 'planned'), timed = planned.filter((h) => h.when.start), past = (h: Happening) => isPast(w, h);
  return {
    above: inOrder(all.filter((h) => h.state === 'done')),
    noHour: planned.filter((h) => !h.when.start),
    notMarked: inOrder(timed.filter((h) => past(h) && giveOf(w.s, h) !== 'hold' && !isNight(w.s, h))),   // nobody has said: that is unknown, and not "not done"
    below: inOrder(timed.filter((h) => !past(h))),
  };
}
/** The night ahead, as a rhythm draws it. */
export const isNight = (s: Store, h: Happening) => { const t = h.thing && s.get(h.thing); return !!t && isThing(t) && goesBy(t.serves, 'sleep'); };
/** The day being lived now: it opened when the last long sleep ended (R7, R6). */
export function today(w: World): Day {
  const wakes = w.s.between(addDays(wallAt(w.now, w.zone).slice(0, 10), -2), wallAt(w.now, w.zone).slice(0, 10))
    .filter((h) => h.state === 'done' && h.when.start && (h.when.minutes ?? 0) >= 180 && h.effects.some((e) => goesBy(e.thing, 'sleep'))).map((h) => ({ t: span(h.when, w.zone)![1], day: h.when.day })).sort((a, b) => a.t - b.t);
  return dayOf(w.now, w.zone, wakes);
}
/** The day on which something was done, as it was lived. This is the one place that turns a moment gone by into a day: its calendar day is one ahead between midnight and four. */
export const livedOn = (w: World, at: Day | Wall): Day => nightOf(at) === at.slice(0, 10) ? at.slice(0, 10) : today({ ...w, now: instant(at, w.zone) });

/** Tasks, TasksWork, TasksShared, WebTasks. A repeating chore is a task when someone holds it. */
export const isTask = (t: Thing) => t.state !== 'done' && t.state !== 'dropped' && (t.role === 'task' || t.role === 'rhythm' && t.holder !== undefined);
export function tasks(s: Store, me: Id) {
  const all = s.things().filter(isTask), own = (t: Thing) => t.holder === undefined || t.holder === me, on = (side: Id) => all.filter((t) => sideOf(s, t) === side);
  const groups = (list: Thing[]) => { const g = new Map<Id, Thing[]>(); for (const t of list) { const up = s.find(t.parent), p = up && ['goal', 'project'].includes(up.role) ? up.id : 'on their own'; (g.get(p) ?? g.set(p, []).get(p)!).push(t); } return g; };
  return { work: on('work').filter(own), personal: on('personal').filter(own), shared: all.filter((t) => t.with), groups: groups(on('personal')), byAudience: Map.groupBy(all.filter((t) => t.with), (t) => t.with!), mine: all.filter((t) => t.with && t.holder === me), nobody: all.filter((t) => t.holder === null) };
}
/** Open tasks of mine with no day at all. A day is a planned happening, so "no day" is the absence of one. */
export const noDay = (s: Store, me: Id, from: Day): Thing[] => s.things('task').filter((t) => isTask(t) && sideOf(s, t) && (t.holder === undefined || t.holder === me) && !s.touching(t.id).some((h) => h.thing === t.id && h.act === 'do' && h.state === 'planned' && h.when.day >= from));

/** WhatNow. The gap until the next fixed hour, and what can be done in it at this hour. */
export function whatNow(w: World) {
  const d = today(w), next = Math.min(...day(w, d).below.filter((h) => giveOf(w.s, h) !== 'hold' && !unanswered(h)).map((h) => span(h.when, w.zone)![0]).filter((t) => t > w.now)), can: Thing[] = [], shut: Thing[] = []; let gap = next - w.now;
  const open = w.s.things().filter((t) => isTask(t) && t.role === 'task' && t.minutes && sideOf(w.s, t) === 'personal' && (t.holder === undefined || t.holder === w.me)).sort((a, b) => (a.due?.day ?? '9').localeCompare(b.due?.day ?? '9') || a.minutes! - b.minutes!);
  for (const t of open) { if (!t.needs?.windows) { if (t.minutes! <= gap && can.length < 2 && t.due) { can.push(t); gap -= t.minutes!; } continue; } const now = opens(w, t, w.now, instant(wall(d, '23:59'), w.zone)).some(([a, b]) => a - w.now < 5 && b - a >= t.minutes!); if (now && can.length < 2 && t.minutes! <= gap) { can.push(t); gap -= t.minutes!; } else if (!now && !w.s.between(d, addDays(d, 60)).some((h) => h.thing === t.id)) shut.push(t); }
  return { can, shut, left: gap };
}

/** PlanWeek, "Place them", "plan tomorrow". Places what has no hour around what stands (a task with a day before this stretch has a day, and is left alone); what does not fit comes back as futures. */
export function planWeek(w: World, a: Day, b: Day): { does: Happening[]; placed: { t: Thing; at: string; why: string[] }[]; out: { t: Thing; ways: Future[] }[] } {
  const { s } = w, end = instant(wall(b, '23:59'), w.zone), from = Math.max(w.now, instant(wall(a, '00:00'), w.zone)), z = offset(w.zone, w.now);
  const has = new Map(s.between(a, b).filter((h) => h.act === 'do' && h.state === 'planned' && h.thing && !h.when.start).map((h) => [h.thing!, h]));
  const want = [...noDay(s, w.me, today(w)), ...[...has.keys()].map((id) => s.find(id)).filter((t): t is Thing => t?.role === 'task')].filter((t) => t.minutes && (has.has(t.id) || !t.needs?.notBefore || instant(t.needs.notBefore, w.zone) <= end));   // what may only begin later is not looked at yet
  const timed = s.between(addDays(a, -1), b).filter((h) => h.act === 'do' && h.state === 'planned' && !isDose(s, h) && !unanswered(h)).flatMap((h) => { const x = span(h.when, w.zone); return x && x[1] > x[0] ? [{ h, a: x[0], b: x[1] }] : []; });
  const holds = timed.filter((t) => giveOf(s, t.h) === 'hold'), busy: Block[] = timed.filter((t) => !holds.includes(t)).map((t) => ({ id: t.h.id, name: name(s, t.h), from: t.a, to: t.b }));
  const items: Item[] = want.map((t) => { const h = has.get(t.id), o = opens(w, t, from, h ? Math.min(end, instant(wall(h.when.day, '23:59'), w.zone)) : end);
    // Ten minutes at the desk is allowed; anything longer that is not work stays out of work hours.
    return { id: t.id, name: t.name, minutes: t.minutes!, opens: t.minutes! <= 15 ? o : without(o, holds.filter((x) => sideOf(s, t) !== sideOf(s, s.find(x.h.thing)))).filter(([x]) => !h || x >= instant(wall(h.when.day, '00:00'), w.zone)), ...(t.needs?.energy ? { energy: t.needs.energy } : {}), ...(t.due ? { due: instant(wall(t.due.day, t.due.at ?? '23:59'), w.zone), keep: 9000 } : {}) }; });
  const job = { items, busy, now: w.now, zone: z, step: 15, perDay: 2 }, p = search(job), placed: { t: Thing; at: string; why: string[] }[] = [], out: { t: Thing; ways: Future[] }[] = [], does: Happening[] = [];
  for (const [i, t] of want.entries()) { const at = p.at.get(t.id) ?? null; if (at === null) continue; const start = wallAt(at, w.zone), h = has.get(t.id); placed.push({ t, at: start, why: why(items[i], at, job) });
    does.push({ ...(h ?? { id: `plan:${t.id}`, act: 'do', by: 'vidura', via: 'worked', thing: t.id, state: 'planned', effects: [], ...(t.with ? { with: t.with } : {}) }), when: { day: start.slice(0, 10), start, minutes: t.minutes! } }); }
  // What did not fit: the cheapest place this week that leaves the new plan alone, and the cheapest in the first later week that has one.
  for (const t of want) if ((p.at.get(t.id) ?? null) === null) {
    const best = (x: number, y: number): Future[] => { const at = opens(w, t, x, y).flatMap(([lo, hi]) => { const r: number[] = []; for (let k = Math.ceil(lo / 60) * 60 - (z % 60 + 60) % 60; k + t.minutes! <= hi; k += 60) if (k >= lo) r.push(k); return r; });
      let top: Future | undefined;                                            // the cheapest, and the earliest of equals: a place that costs nothing ends the search
      for (const k of at.slice(0, 40)) {
        const start = wallAt(k, w.zone), f = weigh({ ...w, plus: does, horizon: Math.max(w.horizon ?? 14, dayNo(start.slice(0, 10)) - dayNo(today(w)) + 7) }, { label: start, add: [{ name: t.name, when: { day: start.slice(0, 10), start, minutes: t.minutes! }, ...(sideOf(s, t) === 'work' ? { into: t.id } : {}) }] });
        if (f.fits && !f.costs.some((c) => 'id' in c && c.id?.startsWith('plan:')) && (!top || f.costs.length < top.costs.length)) top = f;
        if (top && !top.costs.length) break;
      }
      return top ? [top] : []; };
    let ways: Future[] | undefined; out.push({ t, get ways() { if (!ways) { let later: Future[] = []; for (let i = 0; i < 4 && !later.length; i++) later = best(end + i * 7 * 1440, end + (i + 1) * 7 * 1440); ways = [...best(from, end), ...later]; } return ways; } }); }   // weighed only when somebody looks
  return { does, placed: placed.sort((x, y) => (x.at < y.at ? -1 : 1)), out };
}

/** Goal: what serves it, and what went into it. No one links these by hand twice: they are effects with kind 'serves'. Money is in the currency they live in; what was paid in others stands beside it, in its own. */
export function goal(s: Store, id: Id) {
  const under = (t: Thing): boolean => [...upwards(s, t)].some((q) => q.parent === id), gave = [...s.haps()].filter((h) => h.state === 'done' && h.effects.some((e) => e.thing === id && e.kind === 'serves'));
  const home = homeUnit(s) ?? '', other = new Map<string, number>(); for (const h of gave) for (const e of h.effects) if (e.thing === id && e.kind === 'serves' && isMoney(e.unit) && e.unit !== home) other.set(e.unit, (other.get(e.unit) ?? 0) + e.n!);
  const sum = (u: string) => gave.flatMap((h) => h.effects.filter((e) => e.thing === id && e.kind === 'serves' && e.unit === u)).reduce((n, e) => ({ n: n.n + e.n!, times: n.times + 1 }), { n: 0, times: 0 });
  const own = s.find(id), named = (x: Thing): boolean => !!own && !x.with && (x.role === 'task' || x.role === 'note') && taggedAs(x, own.name);
  const t = s.things().filter((x) => under(x) || named(x)); return { lines: t.filter((x) => x.role === 'line'), tasks: t.filter((x) => x.role === 'task'), notes: t.filter((x) => x.role === 'note'), money: sum(home), other, time: sum('min') };
}
/** Spending by kind. A refund is a negative amount on the same kind. A total is in one currency; what was paid in others is named beside it. */
export function spending(s: Store, a: Day, b: Day): { by: { t: Thing; v: number }[]; total: number | null; unit: string; other: Map<string, number> } {
  const unit = homeUnit(s) ?? '', other = new Map<string, number>(), add = (u: string, n: number) => other.set(u, (other.get(u) ?? 0) + n), all = spendKinds(s);
  const sum = (t: Thing) => history(s, t, 'day', a, b).reduce<number | null>((n, p) => p.v === null ? n : (n ?? 0) + p.v, null);
  const by = all.filter((t) => t.line!.unit === unit).map((t) => ({ t, v: sum(t) })).filter((x): x is { t: Thing; v: number } => x.v !== null).sort((x, y) => y.v - x.v || (x.t.id < y.t.id ? -1 : 1));
  // Two currencies are never added. What was spent in another one stands beside the total, in its own.
  for (const t of all) if (t.line!.unit !== unit) { const v = sum(t); if (v !== null) add(t.line!.unit, v); }
  const foreign = (t: Thing) => s.once(`foreign ${t.id}`, () => s.touching(t.id).filter((h) => h.state === 'done').flatMap((h) => h.effects.filter((e) => e.thing === t.id && e.kind === 'moves' && e.unit !== t.line!.unit).map((e) => ({ day: h.when.day, unit: e.unit!, n: e.n! }))));
  for (const t of all) for (const e of foreign(t)) if (e.day >= a && e.day <= b) add(e.unit, e.n);
  return { by, total: by.length ? by.reduce((n, x) => n + x.v, 0) : null, unit, other };
}
const firstUnit = (s: Store, kind: string) => s.things().filter((t) => t.line?.kind === kind && !t.with).sort((x, y) => ((x.made ?? '9') + x.id < (y.made ?? '9') + y.id ? -1 : 1))[0]?.line?.unit;
/** The currency of the account they use. */
export const accountUnit = (s: Store): string | undefined => { const main = s.find('account'); return main?.line?.kind === 'account' ? main.line.unit : firstUnit(s, 'account'); };
/** The currency they live in: the one of the account they use, or of the first money they noted. The same on every device, whatever order the records came in. */
export const homeUnit = (s: Store): string | undefined => accountUnit(s) ?? firstUnit(s, 'spend');
/** The kinds money goes to, and the plain "spending" that nobody has given a kind yet. */
export const spendKinds = (s: Store): Thing[] => s.things().filter((t) => t.line?.kind === 'spend');
/** Below now on the money page: only what is already committed. */
export const committed = (s: Store, line: Id, a: Day, b: Day) => s.between(a, b).filter((h) => h.state === 'planned').flatMap((h) => h.effects.filter((e) => e.thing === line && e.kind === 'moves').map((e) => ({ day: h.when.day, n: e.n!, name: name(s, h), h })));
/** HaveOwe. */
export const haveOwe = (s: Store, now: Day) => { const v = s.things().filter((t) => ['account', 'fund', 'loan'].includes(t.line?.kind ?? '') && !t.with).map((t) => ({ t, v: balance(s, t, now) })).filter((x): x is { t: Thing; v: number } => x.v !== null); return { have: v.filter((x) => x.v > 0), owe: v.filter((x) => x.v < 0) }; };

/** Time: every minute of the stretch goes to exactly one kind; what is left was not seen. A minute claimed twice goes to the earlier kind in `order`. */
export function ledger(s: Store, a: Day, b: Day, zone: string, kindOf: (h: Happening) => string | undefined, order: string[]) {
  const A = instant(wall(a, '00:00'), zone), B = instant(wall(addDays(b, 1), '00:00'), zone), took = new Uint8Array(B - A), out: Record<string, number> = {};
  const done = s.between(addDays(a, -7), addDays(b, 2)).filter((h) => h.state === 'done' && h.act === 'do').map((h) => ({ h, kind: kindOf(h) }));             // a night belongs to the day it ends on, and nothing that is done lasts longer than a week
  for (const [i, k] of order.entries()) { for (const { h, kind } of done) { if (kind !== k) continue; const x = span(h.when, zone); if (x) for (let t = Math.max(x[0], A); t < Math.min(x[1], B); t++) if (!took[t - A]) took[t - A] = i + 1; } out[k] = 0; }
  let unseen = 0; for (const q of took) if (q) out[order[q - 1]]++; else unseen++; return { ...out, unseen, total: B - A } as Record<string, number>;
}
/** Bell: questions still open, and tasks due before their next free chance that have no day. */
export const bell = (s: Store, me: Id, d: Day) => [...s.things('question').filter((t) => t.state === 'open' && (!t.with || t.by !== me)), ...noDay(s, me, d).filter((t) => t.due && t.due.day <= addDays(d, 4))];
/** Said: a sentence and what it became: every record whose `from` is that sentence, and every change it caused. */
export const became = (s: Store, said: Id) => ({ made: [...s.recs.values()].filter((r) => r.from?.some((x) => x.id === said) && !r.gone), changed: [...s.log.values()].filter((c) => c.from === said).flatMap((c) => c.ops.filter((o) => o.f === 'when' || o.f === 'lasts').map((o) => o.id)) });
/** Used: what an answer took, and how many lines left the phone. A free hour is a fact about a day and not a record, so it is written 'day:2026-12-19'. */
export function used(s: Store, answer: Id) { const ids = (s.get(answer) as Happening).effects.filter((e) => e.kind === 'uses').map((e) => e.thing), card = s.things().filter((t) => t.always), on = new Set(card.map((t) => t.id)); return { ids, card, sent: ids.filter((i) => !on.has(i)).length + card.length }; }
/** Known, KnownAbout: things known about a subject; replaced ones are history and never used. */
export const known = (s: Store, about: Id) => { const all = s.things('known').filter((t) => t.about === about); return { now: all.filter((t) => t.state !== 'dropped'), before: all.filter((t) => t.state === 'dropped') }; };
/** Thread on a task: comments by people and helpers, oldest first. */
export const thread = (s: Store, id: Id) => [...s.haps()].filter((h) => h.act === 'comment' && h.thing === id).sort((a, b) => (a.when.start ?? a.when.day).localeCompare(b.when.start ?? b.when.day));
