// Two futures. A proposal goes in; out come worlds, each with what it writes, what it costs and what it does to each line.
// Nothing here is saved until the person chooses. Choosing is one change, so it is one undo.
import type { Day, Effect, Happening, Id, Proposal, Thing, When } from './schema.ts';
import { goesBy, type Store } from './store.ts';
import { isWork } from './tags.ts';
import { isDose, isDoseId } from './dose.ts';
import { currencyOf } from './facts.ts';
import { balance, fresh, path, standing, type Path } from './lines.ts';
import { search, starts, type Block, type Item } from './plan.ts';
import { addDays, dayNo, dow, instant, mins, offset, span, wall, wallAt } from './time.ts';

export type Cost =
  | { k: 'moved'; id: Id; name: string; from: When; to: When }
  | { k: 'skipped'; id: Id; name: string; from: When }              // a rhythm that has no other place this time
  | { k: 'unplaced'; id: Id; name: string; from: When }             // goes back to "no day"
  | { k: 'shorter'; id: Id; name: string; from: number; to: number }
  | { k: 'fund'; id: Id; name: string; n: number; deposit?: Id; due?: Day; unit?: string }   // what it comes out of. No deposit: an account, because no fund gives way. unit: when the account has no record yet
  | { k: 'less'; id: Id; name: string; n: number }                  // money that would never come in: an extra shift not taken. Nothing is taken from the fund
  | { k: 'sleep'; minutes: number; lightsOut: number }
  | { k: 'below'; account: Id; day: Day; n: number }                // an account would run dry
  | { k: 'clash'; id: Id; name: string; with?: Id }                 // two fixed things; one must give, and that is the person's to say
  | { k: 'late'; id: Id; name: string; due: Day }
  | { k: 'without'; name: string };                                 // what is not done by staying in
export interface Future {
  label: string; does: Happening[]; costs: Cost[];
  lines: { id: Id; name: string; before: Path; after: Path }[];
  fits: boolean;                 // true: every cost is a move, a skip or money. false: it needs sleep, a debt, or someone else's agreement
  ask: Id[];                     // whose bell must ring first: money leaving a shared goal cannot be unspent
  tell: string[];                // what stays the person's to do
  unknown?: { account?: Id; read?: Day };   // it is paid from an account whose balance nobody has read of late. read: when that last was. Whether the money is there is then not known, and that is said
  proven: boolean;               // the search finished, so "no fit" means there is none
}
/** Which fund gives way when money is spent that no plan knew of: its next deposit gets smaller. The one place that answers this (docs/decisions/062).
 *  The marked one, or else the only one of their own. `among`: there are several, and the person has not said which. Neither: no fund does, and nothing is made up. */
export function givesWay(s: Store, unit: string, today: Day): { one?: Thing; among?: Thing[] } {
  const funds = s.things('line').filter((t) => t.line!.unit === unit && live(s, t, today)).sort((a, b) => (a.id < b.id ? -1 : 1)); if (!funds.length) return {};
  // A mark is the person's word: when that fund has no deposit planned, none does, and another one is not taken in its place.
  const fed = feeds(s, today), marked = funds.find((t) => t.takesSpare); if (marked) return fed.has(marked.id) ? { one: marked } : {};
  const own = funds.filter((t) => !t.with && fed.has(t.id) && (!!t.target || ['goal', 'project'].includes(s.find(t.parent)?.role ?? ''))); return own.length > 1 ? { among: own.sort((a, b) => ((a.made ?? '') + a.name + a.id < (b.made ?? '') + b.name + b.id ? -1 : 1)) } : own.length ? { one: own[0] } : {};
}
/** Could it give way, if it were marked? */
export const canGive = (s: Store, t: Thing, today: Day): boolean => live(s, t, today) && feeds(s, today).has(t.id);
/** Every fund that a deposit is planned into. */
const feeds = (s: Store, today: Day): Set<Id> => s.once(`feeds ${today}`, () => new Set(s.between(today, addDays(today, 200)).flatMap((h) => (h.state === 'planned' ? h.effects.filter((e) => e.kind === 'moves' && e.n! > 0).map((e) => e.thing) : []))));
/** A fund that was dropped or reached, or whose goal was, gives nothing any more, marked or not. */
function live(s: Store, t: Thing, today: Day): boolean {
  if (t.line?.kind !== 'fund') return false; const up = s.find(t.parent), done = (x: Thing | undefined) => x?.state === 'dropped' || x?.state === 'done'; return !done(t) && !done(up) && !(t.target && (balance(s, t, today) ?? 0) >= t.target.value);
}
export interface World { s: Store; now: number; zone: string; me: Id; horizon?: number; plus?: Happening[]; zoneOn?: (d: Day) => string }   // zoneOn: where the person is that day; plus: a plan not saved yet, to weigh against

const STEP = 5, up = (t: number) => Math.ceil(t / STEP) * STEP, down = (t: number) => Math.floor(t / STEP) * STEP;
const thingOf = (s: Store, h: Happening): Thing | undefined => s.find(h.thing), nameOf = (s: Store, h: Happening) => thingOf(s, h)?.name ?? h.text ?? '';
/** What is kept clear for it: from its hour to its end. Nobody said how long it takes? Then an hour for an appointment and half an hour for a thing to do, so that nothing is laid on top of it. That is room and no length: it is written nowhere, and no page says it (docs/decisions/234). A focus that runs and an event of a calendar without an end get none. */
export const roomOf = (h: Happening, zone: string): [number, number] | undefined => span(h.when.minutes !== undefined || !h.when.start || h.act !== 'do' || h.focus || h.via === 'read' ? h.when : { ...h.when, minutes: !h.thing || h.slot ? 60 : 30 }, zone);
export const giveOf = (s: Store, h: Happening): NonNullable<Thing['give']> => {
  const t = thingOf(s, h);
  return h.give ?? t?.give ?? (h.via === 'read' ? 'fixed' : t?.role === 'rhythm' ? 'skip' : t?.role === 'task' ? 'move' : 'fixed');
};
/** An invitation in the person's calendar that they have not answered (#140). It is shown, and it takes no hours. It stands in its name and not in a field, so an older version keeps it whole; once it is answered it is read under its own name. */
export const UNANSWERED = 'cal:?';
export const unanswered = (h: Happening): boolean => h.via === 'read' && h.id.startsWith(UNANSWERED);
/** Someone else's work on a shared task is not in my hours. */
const mine = (s: Store, h: Happening, me: Id) => { if (unanswered(h)) return false; const t = thingOf(s, h); return !t?.with || t.holder === undefined || t.holder === me; };

/** Itself and what it stands under, each of them once. */
export function* upwards(s: Store, t?: Thing): Generator<Thing> { const seen = new Set<Id>(); for (let q = t; q && !seen.has(q.id); q = s.find(q.parent)) { seen.add(q.id); yield q; } }
/** Cut the given stretches out of the open ones. */
export const without = (open: [number, number][], cut: { a: number; b: number }[]): [number, number][] => cut.reduce((o, c) => o.flatMap(([a, b]) => c.b <= a || c.a >= b ? [[a, b] as [number, number]] : [[a, c.a], [c.b, b]].filter(([x, y]) => y > x) as [number, number][]), open);
/** Where a thing may lie from `now` to the horizon: its own hours if it has any, else nine to nine; never in sleep, never late. */
export function opens(w: World, t: Thing | undefined, from: number, to: number, hours?: Thing['needs']): [number, number][] {
  const n = hours ?? t?.needs, out: [number, number][] = []; let lo = up(from), hi = to;
  if (n?.notBefore) lo = Math.max(lo, instant(n.notBefore, w.zone));
  if (t?.due) hi = Math.min(hi, instant(wall(t.due.day, t.due.at ?? '23:59'), w.zone));
  for (let d = addDays(wallAt(lo, w.zone).slice(0, 10), -1); instant(wall(d, '00:00'), w.zone) <= hi + 1440; d = addDays(d, 1))
    for (const x of n?.windows ?? [{ from: '09:00', to: '21:00' }]) {
      if (x.on && !x.on.includes(dow(d))) continue;
      const z = x.zone ?? w.zoneOn?.(d) ?? w.zone, a = Math.max(lo, instant(wall(d, x.from), z)), b = Math.min(hi, instant(wall(d, x.to), z));
      if (b > a) out.push([up(a), down(b)]);
    }
  return out;
}

export function weigh(w0: World, asked: Proposal): Future {
  // A medicine is outside every plan. The plan goes over it and it still rings: it is never moved, left out, shortened or in the way, and a proposal that names one leaves it alone.
  const own = (id: Id) => !isDoseId(w0.s, id), p: Proposal = { ...asked, ...(asked.drop ? { drop: asked.drop.filter(own) } : {}), ...(asked.move ? { move: asked.move.filter((m) => own(m.id)) } : {}) };
  const trip = p.trip, w: World = trip ? { ...w0, zoneOn: (d) => d >= trip.from && d <= trip.to ? trip.zone : w0.zoneOn?.(d) ?? w0.zone } : w0;
  const { s, now, zone } = w, zoneAt = (d: Day) => w.zoneOn?.(d) ?? zone, there = (t: number) => { const d = wallAt(t, zone).slice(0, 10); return wallAt(t, zoneAt(d)); };
  const today = wallAt(now, zone).slice(0, 10), days = w.horizon ?? 14, last = addDays(today, days), zoff = offset(zone, now);
  const costs: Cost[] = [], does: Happening[] = [], tell: string[] = [], ask = new Set<Id>(); let fits = true, proven = true;
  const all = [...s.between(addDays(today, -1), last).filter((h) => !w.plus?.some((x) => x.id === h.id)), ...(w.plus ?? [])].filter((h) => h.act === 'do' && h.state === 'planned' && !isDose(s, h) && !p.drop?.includes(h.id) && !p.move?.some((m) => m.id === h.id));
  const timed = all.flatMap((h) => { const x = roomOf(h, zoneAt(h.when.day)); return x && x[1] > x[0] && x[1] > now && mine(s, h, w.me) ? [{ h, a: x[0], b: x[1], give: giveOf(s, h) }] : []; });
  const holds = timed.filter((t) => t.give === 'hold'); for (const t of holds) timed.splice(timed.indexOf(t), 1);
  const isSleep = (h: Happening) => goesBy(thingOf(s, h)?.serves, 'sleep');

  // 1. What the proposal itself puts in time, with the way there and back.
  const put: { a: number; b: number; name: string }[] = [];
  const newOnes = [...(p.add ?? []).map((x) => ({ x, when: x.when, id: undefined as Id | undefined })), ...(p.move ?? []).map((m) => ({ x: undefined, when: m.to as When | undefined, id: m.id }))];
  for (const { x, when: at, id } of newOnes) {
    let when = at;
    if (x?.windows && !when?.start) {                                         // "sometime on Saturday": take its first free place
      const o = starts({ id: 'new', name: x.name, minutes: x.minutes ?? x.room ?? 60, opens: opens(w, undefined, now, instant(wall(last, '23:59'), zone), { windows: x.windows }) }, timed.map((t) => ({ id: t.h.id, name: '', from: t.a, to: t.b })), STEP);
      if (o.length) { const q = wallAt(Math.min(...o), zone); when = { day: q.slice(0, 10), start: q, ...(x.minutes ? { minutes: x.minutes } : {}) }; }
    }
    const old = id ? s.get(id) as Happening | undefined ?? all.find((h) => h.id === id) ?? s.between(addDays(today, -1), last).find((h) => h.id === id) : undefined;
    const name = x?.name ?? (old ? nameOf(s, old) : ''), day = when?.day ?? today;
    if (when?.start) { const [a, b] = span({ ...when, minutes: when.minutes ?? x?.minutes ?? old?.when.minutes ?? x?.room ?? 60 }, zone)!; put.push({ a: a - (x?.travel ?? 0), b: b + (x?.travel ?? 0), name }); }
    else if (x?.allDay) put.push({ a: instant(wall(day, '07:00'), zone), b: instant(wall(day, '22:00'), zone), name });
    if (old) does.push({ ...old, when: { ...old.when, ...when! }, moves: [...(old.moves ?? []), { from: old.when, at: wallAt(now, zone), by: w.me }] });
    else if (x) {
      const spend = x.spend ?? 0, acct = x.from ?? 'account', unit = x.unit ?? currencyOf(s)(acct), effects: Effect[] = spend ? [{ thing: acct, kind: 'moves', n: -spend, unit }, { thing: x.into ?? 'spending', kind: 'moves', n: spend, unit }] : [];
      if (x.earn) { const unit = currencyOf(s)(x.earn.fund); effects.push({ thing: x.earn.from ?? 'salary', kind: 'moves', n: -x.earn.n, unit }, { thing: x.earn.fund, kind: 'moves', n: x.earn.n, unit }); }
      does.push({ id: `new:${x.name}`, act: 'do', by: w.me, via: 'said', text: x.name, state: 'planned', effects, when: when ? { ...when, ...(x.minutes && !when.minutes ? { minutes: x.minutes } : {}) } : { day } });
    }
  }

  // 2. Who is in the way. Fixed things are named, never moved. Soft edges shrink. Sleep is touched only because the person asked for this hour.
  const hit = (t: { a: number; b: number }) => put.filter((q) => q.a < t.b && q.b > t.a);
  const displaced: typeof timed = [], stay: Block[] = put.map((q) => ({ id: 'new', name: q.name, from: q.a, to: q.b }));
  for (const t of holds) if (hit(t).length && !(p.add ?? []).every((x) => x.into && isWork(s.find(x.into)))) { costs.push({ k: 'clash', id: t.h.id, name: nameOf(s, t.h) }); fits = false; }
  for (const t of timed) {
    const q = hit(t);
    if (!q.length && trip && ['move', 'skip'].includes(t.give) && timed.some((x) => isSleep(x.h) && x.a < t.b && x.b > t.a)) { displaced.push(t); continue; }   // the new clock put it in the night
    if (!q.length) { stay.push({ id: t.h.id, name: nameOf(s, t.h), from: t.a, to: t.b }); continue; }
    if (isSleep(t.h)) {                                                       // what is left is the longest unbroken stretch: before, after or between
      let a = t.a, best: [number, number] = [t.a, t.a]; for (const x of [...q].sort((m, n) => m.a - n.a)) { if (x.a - a > best[1] - best[0]) best = [a, x.a]; a = Math.max(a, x.b); } if (t.b - a > best[1] - best[0]) best = [a, t.b];
      costs.push({ k: 'sleep', minutes: t.b - t.a - (best[1] - best[0]), lightsOut: best[0] }); fits = false; stay.push({ id: t.h.id, name: 'sleep', from: best[0], to: best[1] }); continue; }
    if (t.give === 'squeeze') {
      const from = Math.max(t.a, ...q.filter((x) => x.a <= t.a).map((x) => x.b)), to = Math.min(t.b, ...q.filter((x) => x.a > t.a).map((x) => x.a)), least = thingOf(s, t.h)?.leastMinutes ?? 0;
      const left = Math.max(0, to - from); costs.push({ k: 'shorter', id: t.h.id, name: nameOf(s, t.h), from: t.b - t.a, to: Math.max(left, 0) });
      if (left >= least && left > 0) { does.push({ ...t.h, when: { ...t.h.when, start: wallAt(from, zone), minutes: left } }); stay.push({ id: t.h.id, name: '', from, to }); }
      else does.push({ ...t.h, state: 'skipped' });
      continue;
    }
    if (t.give === 'fixed') { costs.push({ k: 'clash', id: t.h.id, name: nameOf(s, t.h), ...(t.h.with ? { with: t.h.with } : {}) }); fits = false; stay.push({ id: t.h.id, name: '', from: t.a, to: t.b }); continue; }
    displaced.push(t);
  }

  // 3. Find them somewhere to go: first alone, then letting everything else that can move, move. The second search covers every arrangement.
  const end = instant(wall(last, '23:59'), zone);
  const item = (t: (typeof timed)[number]): Item => { const th = thingOf(s, t.h), at = there(t.a);
    const hourly = th?.role === 'rhythm' || !!th?.needs?.windows, sameDay = th?.sameDay;
    const until = sameDay ? instant(wall(addDays(t.h.when.day, 1), '00:00'), zone) : th?.role === 'rhythm' ? Math.min(end, instant(wall(addDays(t.h.when.day, 6), '23:59'), zone)) : end;
    return { id: t.h.id, name: nameOf(s, t.h), minutes: t.b - t.a, at: t.a, opens: without(opens(w, th, sameDay ? Math.max(now + 1, instant(wall(t.h.when.day, '00:00'), zone)) : now + 1, until, th?.needs?.windows ? undefined : { ...th?.needs, windows: [{ from: '09:00', to: '21:30' }] }), isWork(th) ? [] : holds),
      ...(hourly ? { want: mins(at.slice(11)) } : {}), ...(th?.needs?.energy ? { energy: th.needs.energy } : {}), ...(th?.due ? { due: instant(wall(th.due.day, th.due.at ?? '23:59'), zone) } : {}),
      ...(th?.needs?.after ? { after: th.needs.after } : {}), keep: th?.role === 'rhythm' ? 1500 : th?.due ? 9000 : 5000 }; };
  if (displaced.length) {
    let items = displaced.map(item), busy = stay, plan = search({ items, busy, now, zone: zoff, step: STEP, nodes: 4000 }); proven = plan.proven;
    if ([...plan.at.values()].includes(null)) {
      const can = timed.filter((t) => !displaced.includes(t) && !hit(t).length && !isSleep(t.h) && ['move', 'skip'].includes(t.give)).map((t) => ({ t, i: item(t) }));
      // Only what stands where a homeless thing could go is worth moving, and then what stands where THAT could go.
      const loose: typeof timed = []; for (let edge = items.filter((i) => plan.at.get(i.id) === null); edge.length; ) {
        const near = can.filter((c) => !loose.includes(c.t) && edge.some((e) => e.opens.some(([a, b]) => c.t.a < b && c.t.b > a))); loose.push(...near.map((c) => c.t)); edge = near.map((c) => c.i); }
      const fixed = stay.filter((b) => !loose.some((l) => l.h.id === b.id));
      const wide = search({ items: [...items, ...loose.map(item)], busy: fixed, now, zone: zoff, step: 15, nodes: 20_000 });
      const lost = (q: typeof plan) => [...q.at.values()].filter((v) => v === null).length;
      if (lost(wide) < lost(plan)) { plan = wide; displaced.push(...loose); busy = fixed; } proven = wide.proven;
    }
    for (const t of displaced) {
      const to = plan.at.get(t.h.id) ?? null, name = nameOf(s, t.h), th = thingOf(s, t.h); if (to === t.a) continue;
      if (to === null) {
        if (th?.role === 'rhythm') { costs.push({ k: 'skipped', id: t.h.id, name, from: t.h.when }); does.push({ ...t.h, state: 'skipped' }); }
        else { costs.push({ k: 'unplaced', id: t.h.id, name, from: t.h.when }); if (th?.due) { costs.push({ k: 'late', id: t.h.id, name, due: th.due.day }); fits = false; } does.push({ ...t.h, when: { day: th?.due?.day ?? t.h.when.day } }); }
        continue;
      }
      const start = there(to), when: When = { ...t.h.when, day: start.slice(0, 10), start }; delete when.zone;
      costs.push({ k: 'moved', id: t.h.id, name, from: t.h.when, to: when });
      does.push({ ...t.h, when, moves: [...(t.h.moves ?? []), { from: t.h.when, at: wallAt(now, zone), by: 'vidura' }] });
    }
  }
  for (const id of p.drop ?? []) { const h = s.between(addDays(today, -1), addDays(today, 60)).find((x) => x.id === id); if (h) does.push({ ...h, state: 'skipped' }); }

  // 4. Money: a yes takes from the next deposit of the fund that takes what is spare, then from the one after.
  const spend = (p.add ?? []).reduce((n, x) => n + (x.spend ?? 0), 0), paid = p.add?.find((x) => x.spend), money = paid?.unit ?? currencyOf(s)(paid?.from ?? 'account');
  const cut = (h: Happening, n: number, fund: Thing) => {
    // A deposit into a shared fund is two records: the one the others see, and my private twin that takes it out of my account. Both shrink.
    for (const x of [h, ...ahead().filter((q) => q.copyOf === h.id)]) does.push({ ...x, effects: x.effects.map((e) => e.kind === 'moves' ? { ...e, n: Math.sign(e.n!) * (Math.abs(e.n!) - n) } : e) });
    costs.push({ k: 'fund', id: fund.id, name: fund.name, n, deposit: h.id, due: h.when.day }); if (fund.with) { ask.add(fund.with); }
  };
  let soon: Happening[] | undefined; const ahead = () => { soon ??= s.between(today, addDays(today, 200)).filter((h) => h.state === 'planned'); return soon; };
  if (p.deposit) for (const d of p.deposit) { const h = ahead().find((x) => x.id === d.id), e = h?.effects.find((x) => x.kind === 'moves' && x.n! > 0), fund = s.find(e?.thing); if (h && e && fund) cut(h, e.n! - d.n, fund); }
  else if (spend > 0) {
    const fund = givesWay(s, money, today).one; let left = spend;
    if (fund) for (const h of ahead()) { const e = h.effects.find((x) => x.thing === fund.id && x.kind === 'moves' && x.n! > 0); if (!e || !left) continue; const n = Math.min(left, e.n!); cut(h, n, fund); left -= n; }
  }
  // 5. Does any account run dry before the next money comes in? Only commitments are counted, so this is arithmetic and not a guess, and only from a balance that was read in the last days.
  const accounts = s.things().filter((t) => t.line?.kind === 'account'), plan = merge(s, ahead(), does);
  for (const a of accounts) { let v = fresh(s, a, today)?.v; if (v === undefined) continue; for (const h of plan) { for (const e of h.effects) if (e.thing === a.id && e.kind === 'moves' && e.unit === a.line!.unit) v += e.n!; if (v < 0) { costs.push({ k: 'below', account: a.id, day: h.when.day, n: -v }); fits = false; break; } } }

  const named = s.find(paid?.from ?? 'account'), from = named?.line?.unit === money ? named : accounts.find((t) => t.line!.unit === money && !t.with), was = from && standing(s, from, today)?.read, unknown = paid && !(from && fresh(s, from, today)) ? { ...(from ? { account: from.id } : {}), ...(was ? { read: was } : {}) } : undefined;

  // No fund gives way: then it comes out of the account, and that is what a yes costs. An account that would run dry has said so already.
  if (paid && spend > 0 && !p.deposit && !costs.some((c) => c.k === 'fund' || (c.k === 'below' && c.account === from?.id))) costs.push({ k: 'fund', id: from?.id ?? 'account', name: from?.name ?? 'Account', n: spend, unit: money });

  // 6. Every line with a path that this future bends.
  const lines: Future['lines'] = [];
  for (const t of s.things()) if (t.target && t.line?.kind === 'fund') {
    const to = t.target.by, base = s.between(today, to), before = path(s, t, today, base), after = path(s, t, today, merge(s, base, does));
    if (before && after && before.ends !== after.ends) lines.push({ id: t.id, name: t.name, before, after });
  }
  if (ask.size) fits = false;
  return { label: p.label, does, costs, lines, fits, ask: [...ask], tell, ...(unknown ? { unknown } : {}), proven };
}
export const merge = (_: Store, base: Happening[], does: Happening[]): Happening[] => {
  const m = new Map(base.map((h) => [h.id, h])); for (const h of does) m.set(h.id, h);
  return [...m.values()].filter((h) => h.state === 'planned').sort((a, b) => (a.when.start ?? a.when.day).localeCompare(b.when.start ?? b.when.day));
};

/** The day as it stands: what "Stay in" is. Its cost is the thing not done, unless declining has a cost of its own: money that would not come in. */
export function stay(p: Proposal, label = 'Stay in', s?: Store): Future {
  return { label, does: [], costs: (p.add ?? []).map((x) => (x.earn && s?.find(x.earn.fund) ? { k: 'less', id: x.earn.fund, name: s.find(x.earn.fund)!.name, n: x.earn.n } : { k: 'without', name: x.name })), lines: [], fits: true, ask: [], tell: [], proven: true };
}
/**
 * Never only a no. If the thing as asked does not fit cleanly, look for the nearest version of it that does:
 * the same thing at another hour (when its hour is not fixed), or on the first day the money is there. That day is named only from a balance that was read in the last days.
 */
export function ways(w: World, p: Proposal, o: { flexible?: boolean; tries?: number } = {}): Future[] {
  const first = weigh(w, p), out = [first]; if (first.fits) return [...out, stay(p, undefined, w.s)];
  const x = p.add?.[0], day = x?.when?.day;
  if (o.flexible && x?.when?.start && day) {
    let tries = o.tries ?? 60;
    for (let k = 0; k < 14 && tries > 0; k++) for (const h of [x.when.start.slice(11), '10:00', '11:30', '14:00', '16:00', '18:00', '19:30']) {
      if (tries-- <= 0) break; const at = wall(addDays(day, k), h); if (instant(at, w.zone) <= w.now) continue;
      const f = weigh(w, { ...p, label: 'Another time', add: [{ ...x, when: { ...x.when, day: at.slice(0, 10), start: at } }, ...p.add!.slice(1)] });
      if (f.fits) { out.push(f); tries = 0; break; }
    }
  }
  // Wait for money. If an account would run dry, any planned income may do. If a shared fund would be cut, only a one-off
  // (a bonus) counts: next month's salary is already spoken for by living, which nobody has written down.
  const dry = first.costs.some((c) => c.k === 'below');
  if (x?.spend && !first.unknown && (dry || first.ask.length)) {
    const today = wallAt(w.now, w.zone).slice(0, 10), got = (h: Happening) => h.effects.reduce((n, e) => n + (e.kind === 'moves' && e.n! > 0 && w.s.find(e.thing)?.line?.kind === 'account' ? e.n! : 0), 0);
    for (const h of w.s.between(today, addDays(today, 200))) {
      if (h.state !== 'planned' || !got(h) || (!dry && (h.slot || got(h) < x.spend))) continue;
      const f = weigh(w, { ...p, label: 'When the money is there', ...(dry ? {} : { deposit: [] }), add: [{ ...x, when: { day: h.when.day } }] });
      if (!f.costs.some((c) => c.k === 'below') && !f.ask.length) { out.push(f); break; }
    }
  }
  return [...out, stay(p, undefined, w.s)];
}
/** Choosing writes one change. */
export const choose = (s: Store, by: Id, f: Future, from?: Id) => s.commit(by, f.does, { ...(from ? { from } : {}), say: f.label });
/** A question that needs both, or all: true when each named person's own yes is there, and nobody has said no. */
export const agreed = (s: Store, q: Thing): boolean => { const said = [...s.haps()].filter((h) => h.act === 'answer' && h.thing === q.id); return (q.question?.yesOf ?? []).every((p) => said.some((h) => h.by === p && h.text === 'yes')) && !said.some((h) => h.text === 'no'); };
