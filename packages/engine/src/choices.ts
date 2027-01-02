// What a question proposes, and both of its futures as cards. It was a part of turns.ts.
// A file of its own, fetched when a choice is weighed or one of its cards is tapped. When it does not come nothing is weighed and nothing is chosen, and that is said.
import { namedIn, type OnDays, type Query, saysMedicine, type Stated, type Weighed } from '@vidura/assistant';
import { addDays, type Day, currencyOf as unitIn, facts, type Future, giveOf, goesBy, type Happening, type Id, isDose, isDoseId, isThing, linksOf, livedOn, mins, type Proposal, roomOf, span, wall, ways, weighty, type Thing, wallAt, type World } from '@vidura/core';
import { futureCard } from './answers/futures.ts';
import { inCalendar, nameOf } from './answers/rows.ts';
import type { FutureCard } from './api.ts';
import { happening, moved, ownTurn } from './commands.ts';
import { tonight, upper } from './format.ts';
import { L } from './lines.ts';
import { named } from './look.ts';
import type { Weighing } from './reply.ts';
import { medicinesOf } from './turns.ts';
import type { Ctx } from './views/types.ts';

/** What is kept clear while it is weighed, where nobody said how long it takes. It is written nowhere: what is chosen stands on the day with its hour alone. */
const usual = (name: string): number => /\b(film|movie|cinema|concert|play|match)\b/i.test(name) ? 170 : /\b(coffee|chai|call|haircut)\b/i.test(name) ? 60 : /\b(party|wedding|picnic)\b/i.test(name) ? 180 : 90;
const SKIP = /\b(skip|cancel|miss|drop|leave out|chhod\w*)\b/i, OUT = /\b(film|movie|cinema|dinner|lunch|party|drinks|concert|out|meet|visit|play|match|show|trip|coffee|picnic|wedding)\b/i;
/** What is promised for a day up to this one, the nearest first. */
export const dueBy = (c: Ctx, until: Day): { name: string; day: Day }[] => c.s.things('task').filter((t) => t.state !== 'done' && t.state !== 'dropped' && !t.gone && !t.sealed && !t.with && !!t.due && t.due.day >= c.today && t.due.day <= until).map((t) => ({ name: t.name, day: t.due!.day })).sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : a.name < b.name ? -1 : 1));
/** What the question proposes, in the shape the arithmetic takes. Undefined: nothing in it has an hour, a price or a place on a day, so there is nothing to weigh. */
export function proposal(c: Ctx, q: Query): Weighing | undefined {
  if (q.last) return undefined;                                               // a last day and no hour: it once was weighed as ninety minutes on that day (#143)
  const w = q.when, what = q.what.replace(/^(to )?(go(ing)? (to|for|out (to|for))?|buy(ing)?|get(ting)?|do(ing)?|have|having)\s+/i, '').replace(/^(a|an|the)\s+/i, '').trim(), known = q.way ? q.of && !isDoseId(c.s, q.of) ? { id: q.of, name: c.s.find(q.of)?.name ?? happening(c, q.of)?.text ?? q.what } : undefined : named(c, what.replace(SKIP, '').trim() || what, 'open').find((x) => !isDoseId(c.s, x.id)), t = known && c.s.find(known.id);
  // The last door. The assistant has refused it already; nothing about a dose is weighed here either, whatever sentence or old answer asks for it.
  if (q.way ? !!q.of && isDoseId(c.s, q.of) : !/\b(buy|order|collect|pick up|refill|fetch|get)\b/i.test(q.what) && ((said) => saysMedicine(said) || namedIn(said, medicinesOf(c)).length > 0)(`${what} ${q.gloss ?? ''}`)) return undefined;
  const plan = known && (happening(c, known.id) ?? c.s.between(c.today, addDays(c.today, q.way ? 366 : 14)).find((h) => h.thing === known.id && h.state === 'planned' && (!w.day || q.way === 'move' || h.when.day === w.day)));   // the day of a move is where it goes, and not where it stands
  if ((q.way ? q.way === 'skip' : SKIP.test(`${q.what} ${q.said}`)) && plan) return { p: { label: 'Skip it', drop: [plan.id] }, flexible: false, no: 'Keep it', yes: ['Skip it'], what: known.name };
  // Where to, nobody said. And a turn that meets the day's own turn is left out: that is what moving it there does.
  if (q.way === 'move' && !w.day && !w.at) return undefined;
  if (q.way === 'move' && plan && ownTurn(c, plan.id, w.day)) return { p: { label: 'Skip it', drop: [plan.id] }, flexible: false, no: 'Keep it', yes: ['Skip it'], what: known.name };
  if (plan && (w.day || w.at) && (q.way ? q.way === 'move' : /\b(move|shift|postpone|push|later|instead)\b/i.test(q.said))) { const m = moved(c, plan.id, w.day ?? plan.when.day, w.at)[0]; if (m && 'when' in m) return { p: { label: 'Move it', move: [{ id: plan.id, to: m.when }] }, flexible: false, no: 'Leave it', yes: ['Move it'], what: known.name }; }
  // To leave out or double something that is not on record is no event of its own. "Skip Ecosprin" once became a plan with a price.
  if (!plan && !q.money && (q.way ? q.way === 'skip' || q.way === 'move' : /^(skip|cancel|miss|drop|leave out|double|stop)\b/i.test(what) || new RegExp(`\\b(skip|cancel|miss|drop|double|stop)(ping)? (my |the |tonight's |today's )?${what.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu').test(q.said))) return undefined;
  // It stands on record with a day of its own: that is the day it is weighed on.
  if (q.way && plan && !w.day && !w.at && !w.week) return proposal(c, { ...q, when: { ...w, day: plan.when.day, ...(plan.when.start ? { at: plan.when.start.slice(11, 16) as `${number}:${number}` } : {}) } });
  if (!w.day && !w.at && !w.week && !q.money && !t?.minutes) return undefined;
  const name = upper(q.who && !what.toLowerCase().includes(q.who.name.toLowerCase()) ? `${what} with ${upper(q.who.name)}` : what), day = w.day ?? w.week ?? c.today, buying = q.way ? q.way === 'buy' && !!q.money : !!q.money && !w.at && !w.part && (!w.day || w.day === c.today) && !OUT.test(name), until = w.at && w.untilAt ? mins(w.untilAt) - mins(w.at) : 0, minutes = until > 0 ? until : until < 0 ? until + 1440 : q.work?.n ?? t?.minutes, long = minutes ? { minutes } : {}, room = minutes ? {} : { room: usual(name) };
  const spend = q.money ? { spend: q.money.minor, unit: q.money.currency, ...fromAccount(c, q.money.currency) } : {}, late = w.part === 'evening' || w.part === 'night' || (w.at ?? '') >= '17:00', yes = buying ? 'Buy it' : OUT.test(name) || late ? 'Go' : 'Do it', no = buying ? 'Leave it' : yes === 'Go' ? late ? 'Stay in' : 'Not this time' : 'Not now';
  const money = q.money ? { spend: { n: q.money.minor, unit: q.money.currency } } : {}, base = { no, yes: [yes], what: name, ...money };
  if (buying) return { ...base, p: { label: yes, add: [{ name, ...spend, when: { day } }] }, flexible: false };
  if (w.at) return { ...base, p: { label: yes, add: [{ name, ...long, ...room, ...spend, when: { day, start: wall(day, w.at), ...long } }] }, flexible: false };
  // No hour was said. The first hour of that part of the day that costs least is taken, and the card shows which.
  const hours = ({ morning: ['10:00', '09:00', '11:00', '08:00'], afternoon: ['14:00', '13:00', '15:00', '16:00'], evening: ['19:30', '19:00', '18:30', '20:00'], night: ['20:00', '19:30', '21:00'] })[w.part ?? (OUT.test(name) ? 'evening' : 'morning')].map((h) => wall(day, h)).filter((h) => h > c.now); if (!hours.length) return undefined;
  const p = (start: string): Proposal => ({ label: yes, add: [{ name, ...long, ...room, ...spend, when: { day, start, ...long } }] }), tried = hours.map((h) => ({ h, f: ways(c.w, p(h))[0] })).sort((a, b) => +b.f.fits - +a.f.fits || a.f.costs.length - b.f.costs.length)[0];
  return { ...base, p: p(tried.h), flexible: true };
}
/** What the evening usually holds, for something without an hour. The card shows the hour that was taken, and the line says that nobody gave one. */
const EVENING = /\b(film|movie|cinema|concert|party|drinks|dinner|play)\b/i;
/** Something they have decided. What it takes is worked out as for a question, and they have answered that already. `noHour`: nobody gave its hour. Undefined: it has no hour and no price, or its hour is over. */
export function stated(c: Ctx, { what, money, plain }: Stated): (Weighing & { noHour?: true }) | undefined {
  const w = plain.when, day = w.day ?? c.today, name = upper(what), until = w.at && w.untilAt ? mins(w.untilAt) - mins(w.at) : 0, minutes = until > 0 ? until : until < 0 ? until + 1440 : undefined, long = minutes ? { minutes } : { room: EVENING.test(name) ? usual(name) : 60 };
  if (day < c.today || (!w.at && !money)) return undefined;
  const add = (start?: string) => ({ name, ...(start ? long : {}), ...(money ? { spend: money.minor, unit: money.currency, ...fromAccount(c, money.currency) } : {}), when: { day, ...(start ? { start, ...(minutes ? { minutes } : {}) } : {}) } });
  const base = { no: L.stated.asIs, yes: [L.stated.keep, L.stated.leave], what: name, ...(money ? { spend: { n: money.minor, unit: money.currency } } : {}), deed: { ...plain, what: plain.do === 'task' ? plain.what : name, ...(money ? { money } : {}) } }, p = (start?: string): Proposal => ({ label: L.stated.with, add: [add(start)] });
  if (w.at) return wall(day, w.at) > c.now ? { ...base, p: p(wall(day, w.at)), flexible: false } : undefined;
  if (plain.do === 'task' || !EVENING.test(name)) return { ...base, p: p(), flexible: false };
  const hours = ['19:30', '19:00', '18:30', '20:00'].map((h) => wall(day, h)).filter((h) => h > c.now); if (!hours.length) return { ...base, p: p(), flexible: false };
  return { ...base, p: p(hours[0]), flexible: true, noHour: true };
}
/** Does anything give way for it? What only leaves an account takes nothing from a goal. */
export const gives = (f: Future): boolean => f.costs.some((k) => k.k !== 'fund' || !!k.deposit);
/** Their own hours of work are no second thing at that hour: a meeting stands in them. And what stands there under the same name is the thing itself. An account that runs dry has to do with it only where it costs something. */
const bears = (c: Ctx, w: Weighing, k: Future['costs'][number]): boolean => { if (k.k === 'below') return !!w.spend; if (k.k !== 'clash') return true; const h = happening(c, k.id); return !(h && giveOf(c.s, h) === 'hold') && k.name.toLowerCase() !== w.what.toLowerCase(); };
const fromAccount = (c: Ctx, unit: string): { from?: Id } => { const a = c.s.things().find((t) => t.line?.kind === 'account' && t.line.unit === unit && !t.with); return a ? { from: a.id } : {}; };
/** Every way there is, cheapest question first, and staying as the last one. */
export function futures(c: Ctx, w: Weighing): Future[] {
  const world: World = c.w, found = ways(world, w.p, { flexible: w.flexible }), all = w.deed ? found.map((f) => ({ ...f, costs: f.costs.filter((k) => bears(c, w, k)) })) : found, last = all.at(-1)!, name = w.p.drop ? [{ k: 'without' as const, name: w.what }] : last.costs;
  // Leaving things as they are costs nothing. Not going costs the thing itself.
  return [...all.slice(0, -1).map((f) => w.p.drop ? { ...f, costs: f.costs.length ? f.costs : name } : f), { ...last, label: w.no, costs: w.p.add ? last.costs : [] }];
}
/** Decided already, the plan with it stands first, and beside it the day as it is now. Neither asks whether they should. */
export const cards = (c: Ctx, w: Weighing, fs: Future[], i: number): FutureCard[] => w.deed ? [((f) => ({ ...f, ...(w.deed!.do === 'task' && !f.next && f.lines.length ? { next: f.lines.map((l) => L.stated.goal(l.name, l.before, l.after)).join(' ') } : {}), button: w.yes[0] }))(futureCard(c, fs[i], 'yes', { label: i ? fs[i].label : w.p.label })), futureCard(c, { ...fs.at(-1)!, costs: [] }, 'no', { label: w.no, other: fs[i], button: w.yes[1] })] : [futureCard(c, fs[i], 'yes', { label: i ? fs[i].label : w.p.label, button: w.yes[0] }), futureCard(c, fs.at(-1)!, 'no', { label: w.no, other: fs[i] })];
/** A fact with its value in it, for the page that shows what an answer used. The model gets the value as a stand-in. */
export const factIn = (c: Ctx, f: Weighed['facts'][number]): string => f.text.replace(`{${f.id}}`, f.value ? 'n' in f.value ? c.f.amount(f.value.n, f.value.unit) : `${tonight(f.value.at, c.today) && f.value.at > c.now ? 'tonight' : c.f.day(f.value.at <= c.now ? livedOn(c.w, f.value.at) : f.value.at.slice(0, 10), { from: c.today })}${f.value.at.length > 10 ? `, ${c.f.clock(f.value.at)}` : ''}` : '');
/** The records a way is named after. */
const costFrom = (w: Weighing, k: Future['costs'][number]): Id[] => 'id' in k ? [k.id] : 'account' in k ? [k.account] : [...w.p.move?.map((m) => m.id) ?? [], ...w.p.drop ?? []];
export const waysFrom = (w: Weighing, fs: Future[]): Id[] => fs.flatMap((f) => [...f.costs.flatMap((k) => costFrom(w, k)), ...f.lines.map((l) => l.id), ...f.does.map((h) => h.id), ...f.does.flatMap((h) => h.thing ?? [])]).concat(w.p.move?.map((m) => m.id) ?? [], w.p.drop ?? []);
const open = (t: Thing | undefined): t is Thing => !!t && !t.sealed && !t.gone && t.state !== 'done' && t.state !== 'dropped';
/** What stands beside it on a day, in the order of the hours. The hours of work and the night are no things on it, and a dose takes no room. */
const others = (c: Ctx, day: Day, but: Id): Happening[] => c.s.between(day, day).filter((h) => h.id !== but && h.act === 'do' && h.state === 'planned' && !!h.when.start && !h.focus && !isDose(c.s, h) && giveOf(c.s, h) !== 'hold' && !goesBy(c.s.find(h.thing)?.serves, 'sleep')).sort((a, b) => (a.when.start! < b.when.start! ? -1 : 1));
/** What leaving it out or moving it means, from what stands on their days. Undefined where nothing is left out or moved, or where its new hour has passed. */
function onDays(c: Ctx, w: Weighing, go: Future): OnDays | undefined {
  const id = w.p.drop?.[0] ?? w.p.move?.[0]?.id, h = id ? happening(c, id) : undefined; if (!h) return undefined;
  const t = c.s.find(h.thing), when = w.p.move?.[0]?.to ?? h.when, zone = c.w.zone, long = (x: Happening['when']) => { const s = x.start && x.minutes ? span(x, zone) : undefined; return s ? { to: wallAt(s[1], zone) } : {}; }, base = { name: nameOf(c.s, h), day: when.day, ...(when.start ? { at: when.start, ...long(when) } : {}), ...(t?.due ? { due: t.due.day } : {}) };
  if (w.p.drop) {
    const mine = roomOf(h, zone), free = !!mine && mine[1] > c.w.now && ![-1, 0, 1].some((n) => c.s.between(addDays(h.when.day, n), addDays(h.when.day, n)).some((x) => { const r = x.id !== h.id && x.act === 'do' && x.state === 'planned' && !isDose(c.s, x) ? roomOf(x, zone) : undefined; return !!r && r[0] < mine[1] && r[1] > mine[0]; }));
    const next = t && c.s.between(h.when.day, addDays(h.when.day, 366)).filter((x) => x.thing === t.id && x.id !== h.id && x.act === 'do' && x.state === 'planned' && (x.when.start ?? x.when.day) > (h.when.start ?? h.when.day)).sort((a, b) => ((a.when.start ?? a.when.day) < (b.when.start ?? b.when.day) ? -1 : 1))[0];
    const goal = t && [c.s.find(t.parent), c.s.find(t.serves), ...linksOf(c.s, t)].find((x) => open(x) && x.role === 'goal');
    return { ...base, is: 'skip', ...(free ? { free: true as const } : {}), ...(next ? { next: next.when.day } : {}), ...(t?.role === 'rhythm' ? { again: true as const } : {}), ...(goal ? { goal: goal.name } : {}) };
  }
  if (when.start ? when.start <= c.now : when.day < c.today) return undefined;
  const all = when.start ? go.costs.flatMap((k) => { const x = k.k === 'clash' ? happening(c, k.id) : undefined; return x ? [x] : []; }) : others(c, when.day, h.id);
  return { ...base, is: 'move', there: all.slice(0, 3).map((x) => ({ name: nameOf(c.s, x), ...(x.when.start ? { at: x.when.start, ...long(x.when) } : {}) })), ...(all.length > 3 ? { more: all.length - 3 } : {}), ...(go.costs.length ? {} : { clear: true as const }) };
}
export function weighed(c: Ctx, w: Weighing, fs: Future[], i: number): Weighed { const go = fs[i], no = fs.at(-1)!, x = facts(go, no, unitIn(c.s)), costs = [...weighty(go.costs), ...weighty(no.costs)], of = Object.fromEntries(x.facts.map((f, n) => [f.id, costFrom(w, costs[n])])), body = weighty(go.costs).some((k) => 'id' in k && c.s.find(k.id)?.page === 'body'); const event = (f: Weighed['facts'][number]): string | undefined => { const h = (of[f.id] ?? []).map((id) => c.s.get(id)).find((r) => !!r && !isThing(r) && inCalendar(r)), name = h && nameOf(c.s, h as Happening); return name && f.text.includes(name) ? name : undefined; }; const own = onDays(c, w, go); return { ...(own ? { own } : {}), facts: x.facts.map((f) => { const theirs = event(f); return theirs ? { ...f, theirs } : f; }), ways: x.ways, of, ...(body ? { tender: true } : {}) }; }
/** Two drawings of one choice are the same when their rows, costs and lines are, in any order of costs. */
export const face = (cs: FutureCard[]): string => JSON.stringify(cs.map((x) => [x.key, x.label, x.day.map((r) => [r.name, r.time]), x.costs.map((k) => k.text).sort(), x.lines.map((l) => [l.id, l.after])]));
