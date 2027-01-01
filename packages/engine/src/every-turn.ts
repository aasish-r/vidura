// A change of something that repeats: another hour, other days, an end, for good, from a later day on, or for some days only. One way for a task and for a medicine.
// A medicine with two hours is two records, so a change is put onto all of them at once. A record keeps its id, and with it every mark and everything that was left out.
import { addDays, type Clock, type Day, days, EVENED, type Happening, type Id, isDose, keptCopy, mins, occ, type Rule, type Thing, wall } from '@vidura/core';
import { moved } from './commands.ts';
import type { Ctx } from './views/types.ts';

type Next = Thing | Happening | { id: Id; gone: true };
/** `at`: one hour, and of several the nearest becomes it. `times`: all hours that it has afterwards. `only`: on these days, and afterwards it is as before. `from`: from that later day on. `rule`: other days. `until`: its last day. */
export interface Change { at?: Clock; times?: Clock[]; only?: [Day, Day]; from?: Day; rule?: Rule; until?: Day }

const far = (a: Clock, b: Clock): number => { const d = Math.abs(mins(a) - mins(b)); return Math.min(d, 1440 - d); };
/** Which hour becomes which. The nearest go together, so that a mark stays with the dose it was made on. `gone`: has no hour any more. `more`: an hour that it had not. */
function pairs(had: Clock[], x: Pick<Change, 'at' | 'times'>): { to: Map<Clock, Clock>; gone: Clock[]; more: Clock[] } {
  const to = new Map<Clock, Clock>(), left = [...new Set(had)]; if (x.at && !x.times) { const near = [...left].sort((a, b) => far(a, x.at!) - far(b, x.at!))[0]; for (const t of left) to.set(t, t === near ? x.at : t); return { to, gone: [], more: near ? [] : [x.at] }; }
  if (!x.times) { for (const t of left) to.set(t, t); return { to, gone: [], more: [] }; } const open = [...new Set(x.times)].filter((t) => { const i = left.indexOf(t); if (i < 0) return true; to.set(t, t); left.splice(i, 1); return false; });
  while (open.length && left.length) { const [a, b] = left.flatMap((l) => open.map((o) => [l, o] as const)).sort(([l, o], [m, p]) => far(l, o) - far(m, p))[0]; to.set(a, b); left.splice(left.indexOf(a), 1); open.splice(open.indexOf(b), 1); }
  return { to, gone: left, more: open };
}
/** What follows one after the other, and what goes on side by side. */
function pieces(all: Thing[]): Thing[][] {
  const out: Thing[][] = []; let end = ''; for (const t of [...all].sort((a, b) => (a.rule!.from < b.rule!.from ? -1 : 1))) { if (!out.length || t.rule!.from > end) out.push([t]); else out.at(-1)!.push(t); const u = t.rule!.until ?? '9'; if (u > end) end = u; } return out;
}
/** A task that repeats, with what goes before and after it under the same name: changed from a later day on, it stands in two pieces and is one thing. */
export const oneThing = (c: Ctx, t: Thing): Thing[] => (!t.rule ? [t] : c.s.things('rhythm').filter((x) => x.id === t.id || (!!x.rule && x.state !== 'dropped' && x.name === t.name && x.about === t.about && x.give === t.give && x.forDays === t.forDays && x.with === t.with && (x.rule.from > (t.rule!.until ?? '9') || (x.rule.until ?? '9') < t.rule!.from))));
/** One more hour beside it: it takes over from nothing. */
const apart = (t: Thing): Thing => { const { replaces: _, ...rest } = t; return rest; };
/** The hour a turn is due at, also when it was done at another one. */
const due = (of: Thing[], h: Happening): Clock => ((h.state === 'done' && !h.moves?.length ? undefined : h.when.start?.slice(11, 16)) ?? of.find((t) => t.id === h.thing)!.rule!.at ?? '00:00') as Clock;
const turns = (c: Ctx, of: Thing[], d: Day): Happening[] => c.s.between(d, d).filter((h) => h.act === 'do' && !!h.slot && of.some((t) => t.id === h.thing));

/** Undefined: it cannot be done as it was said, because that hour is over. Then nothing is written. */
export function changed(c: Ctx, of: Thing[], x: Change, id: () => Id): Next[] | undefined {
  const { today, now } = c, late = (d: Day, at: Clock): boolean => d === today && at >= '04:00' && wall(d, at) <= now, out: Next[] = [];
  if (x.only) {
    const [a, b] = x.only[0] < today ? [today, x.only[1]] : x.only, more = new Set<Clock>(); let missed = false;
    for (let d = a; d <= b && d <= addDays(a, 92); d = addDays(d, 1)) {
      // To an hour of the evening it is the turn of that night, which may stand at one on the calendar's next day.
      const eve = (x.times ?? [x.at!]).every((t) => t >= '04:00'), hs = (eve ? [...turns(c, of, d).filter((h) => (h.when.start ?? '').slice(11) >= '04:00'), ...turns(c, of, addDays(d, 1)).filter((h) => (h.when.start ?? '').slice(11) < '04:00')] : turns(c, of, d)).filter((h) => h.state !== 'skipped' || a === b) /* left out for one day, and now an hour is said for that day: it rings then */, p = pairs(hs.filter((h) => h.state !== 'done' || !!x.times).map((h) => due(of, h)), x); if (!hs.length && d !== a && !x.times) continue;
      for (const h of hs.filter((h) => h.state !== 'done')) { const was = due(of, h), at = p.to.get(was); if (!at) continue; /* fewer hours are named than it has: the others stay, for leaving one out is said as such */ if (at !== was || h.state === 'skipped') { if (late(d, at)) missed = true; else out.push(...moved(c, h.id, d, at).map((r) => ('gone' in r ? r : { ...r, state: 'planned' }) as Next)); } }
      for (const at of p.more) if (late(d, at)) missed = true; else more.add(at);
    }
    for (const at of more) { const n = at < '04:00' && wall(a, at) <= now ? 1 : 0; out.push({ ...apart(of[0]), id: id(), made: now, rule: { freq: 'day', from: addDays(a, n), until: addDays(b, n), at, ...(of[0].rule!.minutes ? { minutes: of[0].rule!.minutes } : {}) } }); } return missed ? undefined : out;
  }
  const from = x.from && x.from > today ? x.from : undefined, live = of.filter((t) => (t.rule!.until ?? '9') >= (from ?? today));
  // "From the 15th at six" left two pieces, one after the other. Each gets its own hours, or the later one would fall silent.
  const parts = pieces(live).map((all) => ({ all, p: pairs(all.flatMap((t) => t.rule!.at ?? []), x) })); if (!parts.length) parts.push({ all: [], p: pairs([], x) });
  const last = parts.at(-1)!.all, as = (t: Thing, at: Clock | undefined, first: Day): Rule => { const { at: _, from: __, ...r } = x.rule ?? t.rule!, minutes = r.minutes ?? t.rule!.minutes, end = x.until ?? r.until, until = last.includes(t) || !last.length ? end : [end, t.rule!.until].filter((d): d is Day => !!d).sort()[0] /* a piece ends where the next one begins, whatever is said about the end of it all */; return { ...r, ...(at ? { at } : {}), ...(minutes ? { minutes } : {}), from: first, ...(until ? { until } : {}) }; };
  const goes = new Map<Id, Id>(); for (const { all, p } of parts) for (const t of all) {
    const was = t.rule!, at = was.at ? p.to.get(was.at) : p.more[0], gone = !!was.at && !at, own = c.s.touching(t.id).filter((h) => h.thing === t.id && h.act === 'do' && !!h.slot && h.slot >= (from ?? addDays(today, 1)) && h.state !== 'done');
    if (from) {
      out.push(was.from < from ? { ...t, rule: { ...was, until: addDays(from, -1) } } : { ...t, state: 'dropped', closed: now }); const first = gone ? undefined : x.rule ? from : days(was, from, addDays(from, 800))[0], before = was.from < from ? t.id : goes.get(t.replaces ?? '') ?? t.replaces /* the piece in front of it is a new one as well */, next = first && { ...t, id: id(), made: now, ...(before ? { replaces: before } : {}), rule: as(t, at, first) };
      // What was left out on a day after that stays so, on the record that goes on.
      if (next) { out.push(next); goes.set(t.id, next.id); } for (const h of own) out.push({ id: h.id, gone: true }, ...(next && h.state === 'skipped' ? [{ ...h, id: occ(next.id, h.slot!), thing: next.id }] : [])); continue;
    }
    if (gone || (x.until && x.until < was.from)) { out.push({ ...t, state: 'dropped', closed: now }); continue; }
    // The morning one begins tomorrow, because it was said at noon. Of two hours that become one it takes the place of the evening one from today on, or tonight would be silent.
    const lent = at && at >= '04:00' && !late(today, at) && !days(was, today, today).length ? all.find((g) => p.gone.includes(g.rule!.at!) && turns(c, [g], today).some((h) => h.state === 'planned' && (h.when.start ?? '') > now))?.rule?.from : undefined;
    const here = days(was, today, today).length > 0, rule = as(t, at, lent ? lent : x.rule ? was.from > today ? days({ ...x.rule, from: was.from }, was.from, addDays(was.from, 800))[0] ?? was.from : (here || !at || !late(today, at) ? (x.rule.from > today ? x.rule.from : today) : addDays(today, 1)) : was.from); out.push(...atHour(c, t, rule, id));
    // Fewer hours than before, and the one that stays had been left out for some days: on a day on which the other one would have rung it rings, or nothing would.
    if (x.times && p.gone.length) for (const h of c.s.touching(t.id).filter((h) => h.thing === t.id && h.state === 'skipped' && !!h.slot && h.slot >= today && wall(h.slot, at ?? '00:00') > now)) if (turns(c, all, h.slot!).some((o) => o.state === 'planned' && p.gone.includes(all.find((r) => r.id === o.thing)!.rule!.at!))) out.push({ id: h.id, gone: true });
    // A single day that had been put elsewhere follows the new word about all of them.
    if (x.times || (x.at && at === x.at)) for (const h of own) if (h.state === 'planned') out.push({ id: h.id, gone: true });
  }
  for (const { all, p } of parts) if (!all.length || all.some((t) => t.rule!.at)) for (const at of p.more) {
    // Every second day is counted from the days that it has.
    const passed = wall(today, at) <= now, like = all[0] ?? of[0], begins = all.length ? all.map((t) => t.rule!.from).sort()[0] : today, first = from ?? (begins > today ? begins : passed ? addDays(today, 1) : today); out.push({ ...apart(like), id: id(), made: now, rule: as(like, at, x.rule ? first : days(like.rule!, first, addDays(first, 800))[0] ?? first) });
  }
  return out;
}
/** Another hour from now on. Is that hour over for today, and today's turn still to come? Then today's stays where it is: it would neither ring at the old hour nor at the new one. An hour before four in the morning is this night's, and rings, where it has a turn tomorrow: a weekly one would lose its week. */
function atHour(c: Ctx, r: Thing, rule: Rule, id: () => Id): Next[] {
  const mine = (d: Day) => c.s.between(d, d).filter((h) => h.act === 'do' && h.thing === r.id && !!h.slot && !!h.when.start), now = mine(c.today)[0] ?? mine(addDays(c.today, -1)).find((h) => h.slot === c.today) /* marked before four it is counted for the evening before */, open = now?.state === 'planned' ? now : undefined, next = addDays(c.today, 1), over = !!rule.at && (rule.at >= '04:00' || (!!open && open.when.start! > c.now && !days(rule, next, next).length)) && wall(c.today, rule.at) <= c.now;
  // One that has rung already and is not marked: it is written down where it goes, with the hour it leaves, so that the notice on the screen can go and "Taken" on it still finds it.
  const kept = !open || open.moves?.length || rule.at === r.rule?.at ? [] : over ? [{ ...open }] : open.when.start! <= c.now && rule.at ? moved(c, open.id, c.today, rule.at) : c.s.get(open.id) ? [{ id: open.id, gone: true as const }] : [];   // one that had only stayed where it was follows the rule again
  // From the evening to one at night it is the same night, and by the calendar the day after. So it begins tomorrow.
  const was = r.rule?.at ?? '', night = !!rule.at && rule.at < '04:00' && was >= '04:00' && rule.from <= c.today && wall(c.today, rule.at) <= c.now;
  // And from one at night to the evening: the one of last night was the night's before, so this evening has one of its own.
  const back = !!rule.at && rule.at >= '04:00' && !!was && was < '04:00' && !now && rule.from === next && wall(c.today, rule.at) > c.now;      // put to one at night and back again before that hour
  const evening = !!rule.at && rule.at >= '04:00' && !!was && was < '04:00' && !!now && now.when.start! <= c.now && !over && days(rule, c.today, c.today).length > 0;
  return [...(night && !over && open && !open.moves?.length ? c.s.get(open.id) ? [{ id: open.id, gone: true as const }] : [] : evening && !kept.length ? [] : kept) as Next[], { ...r, rule: night ? { ...rule, from: days(rule, next, addDays(next, 800))[0] ?? next } : back ? { ...rule, from: c.today } : rule }, ...(evening && now.state !== 'planned' ? [{ ...apart(r), id: id(), made: c.now, rule: { freq: 'day' as const, from: c.today, until: c.today, at: rule.at!, ...(rule.minutes ? { minutes: rule.minutes } : {}) } }] : [])];
}
/** A change from a later day on leaves pieces that follow each other, and each names the one that it takes over from (`replaces`). An Undo of an older change, or a word said on another device meanwhile, breaks that line: a medicine would ring at both hours, be silent for some days, or ring again after it was stopped. So the whole line is laid out anew, from what the person said: on each day the piece counts that was said last of those that have begun, and it ends the day before the next one. What was stopped after a piece was said takes that piece along. */
export function inLine(c: Ctx): Thing[] {
  const raw = new Map<Id, Thing>(); for (const r of c.s.recs.values()) if ('role' in r && r.role === 'rhythm' && r.rule) raw.set(r.id, r); if (![...raw.values()].some((t) => t.replaces)) return [];
  // What it was before a change for good (medicine-past.ts) is no piece of it.
  const up = (t: Thing): Thing | undefined => { let p = raw.get(t.replaces ?? ''); for (let n = 0; keptCopy(c.s, p) && n < 99; n++) p = raw.get(p!.replaces ?? ''); return p; };
  const ours = (t: Thing, f: string): boolean => { const w = c.s.wrote(t.id, f), x = w ? c.s.history.get(w) : undefined; return x?.say === EVENED && x.by === 'vidura'; }, ended = (t: Thing) => t.state === 'dropped' && !ours(t, 'state'), day = (t: Thing) => t.rule!.from;
  const lines = new Map<Id, Thing[]>(), first = (t: Thing): Thing => { let r = t; for (let p = up(r), n = 0; p && n < 99; p = up(r), n++) r = p; return r; }; for (const t of raw.values()) { const k = first(t).id, had = lines.get(k); if (had) had.push(t); else lines.set(k, [t]); }
  return [...lines.values()].filter((all) => all.length > 1).flatMap((all) => {
    // Its last day as it was said. One that only made room for the next piece is none: that piece may have been taken back.
    const end = (t: Thing, until: Day | undefined, n = 0): Day | undefined => { const by = until && n < 99 ? all.find((x) => x !== t && addDays(day(x), -1) === until && !ended(x)) : undefined; if (!by) return until; const cut = by.gone ? c.s.history.get(c.s.wrote(by.id, 'role') ?? '')?.ops.find((o) => o.id === t.id && o.f === 'rule')?.was as Rule | undefined : undefined; return cut ? end(t, cut.until, n + 1) : end(by, by.rule!.until, n + 1); };
    const over = (t: Thing): boolean => { for (let p = up(t), n = 0; p && n < 99; p = up(p), n++) if (!p.gone && ended(p) && (p.closed ?? '') > (t.made ?? '')) return true; return false; };
    let next: Day | undefined; return all.filter((t) => !t.gone && !ended(t) && isDose(c.s, t)).sort((a, b) => (`${a.made ?? ''} ${day(a)} ${a.id}` > `${b.made ?? ''} ${day(b)} ${b.id}` ? -1 : 1)).flatMap((t): Thing[] => {
      const { state, closed: _, ...on } = t, last = [end(t, t.rule!.until), next && addDays(next, -1)].filter((d): d is Day => !!d).sort()[0]; if (over(t) || (last && last < day(t))) return state === 'dropped' ? [] : [{ ...t, state: 'dropped', closed: c.now }];
      next = day(t); const { until, ...rule } = t.rule!; return until === last && state !== 'dropped' ? [] : [{ ...(state === 'dropped' ? on : t), rule: { ...rule, ...(last ? { until: last } : {}) } } as Thing];
    });
  });
}
export function keepInLine(c: Ctx): void { const put = inLine(c); if (put.length) c.s.commit('vidura', put, { say: EVENED }); }
