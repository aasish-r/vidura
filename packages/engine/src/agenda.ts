// What rings, and in which words. A phone sets its alarms from this and decides nothing. It is written far ahead, because while the app stays closed
// nobody writes the next one.
import { addDays, type Day, type Happening, type Id, instant, isDose, isMoney, isPlan, minWall, span, type Thing, timeOf, wall, type Wall, wallAt, wallMin } from '@vidura/core';
import type { Deed } from '@vidura/assistant';
import { openQuestions } from './answers/bell.ts';
import { openLooks } from './look-open.ts';
import { nameOf } from './answers/rows.ts';
import type { Go } from './api.ts';
import { farAhead, thingOf, YEAR } from './far-ahead.ts';
import { upper } from './format.ts';
import { L } from './lines.ts';
import { broughtForward } from './near.ts';
import { fallsOn, NO_HOUR, onPhone, openHours } from './open-hour.ts';
import type { Again, Agenda, Circle, Early, Entry } from './phone.ts';
import { snoozeLastDay, snoozes } from './snooze.ts';
import { takenApart } from './taken-apart.ts';
import { namesAt, type Tablet, tabletOf, wordsOf, same } from './tablets.ts';
import type { Ctx } from './views/types.ts';

/** How far ahead every ring is written. A reminder asked for on Monday must ring on Friday, also when the app is not opened in between. Of what has none in these days the next one is written (far-ahead.ts). */
export const DAYS = 21;
const HALF = 30 * 60_000, HOURS = 3_600_000;
/** When something that ends today is brought up, if it has no hour. The later one is for what was only said during the day. */
const LAST_DAY = ['10:00', '18:00'];

/** Medicines, each with the minute it is due at. */
export function doses(c: Ctx, from: Day, until: Day): { h: Happening; about: string }[] {
  return c.s.between(from, until).filter((h) => h.act === 'do' && h.when.start && h.slot && isDose(c.s, h))
    // Taken, it carries the minute it was taken. What it was due at is in its rule, or in the move that put it elsewhere.
    .map((h) => { const at = c.s.find(h.thing)?.rule?.at, due = h.state === 'done' && at && !h.moves?.length ? wall(h.slot!, at) : h.when.start!; return { h, about: `dose@${due}` }; });
}

/** Every hour that a dose had: by its rule, by each move, and where it was put by somebody who had not heard that it is taken. */
export const hours = (c: Ctx, h: Happening): string[] => { const at = c.s.find(h.thing)?.rule?.at, lies = c.s.asWritten(h.id) as Happening | undefined; return [...(at && h.slot ? [wall(h.slot, at)] : []), ...[...(h.moves ?? []).map((m) => m.from), ...(lies && lies.when.start !== h.when.start ? [lies.when] : [])].flatMap((w) => w.start ?? [])].map((x) => `dose@${x}`); };

const go = (g: Go): string => JSON.stringify(g);
/** One ring, one more after half an hour, then silence. What it says is put in at the end, when everything that rings at that minute is known. */
function dose(about: string, at: number, day: Day): Entry[] {
  const ring = (n: number, until: number): Entry => ({ id: `${about}/${n}`, at: at + n * HALF, until, exact: true, about, title: '', locked: '', buttons: [], go: go({ to: 'day', day }) });
  return [ring(0, at + HALF), ring(1, at + 2 * HOURS)];
}
/** What the person wrote on their list, at the hour they gave it. It rings at that minute, as every hour that they gave, like a gentle alarm (docs/decisions/253). `soft` tells the phone that it is no medicine. Only an hour that Vidura thought of by itself may drift. */
const plain = (about: string, at: number, title: string, clock: string, start: string, g: Go, done?: string, later: Entry['buttons'] = []): Entry => ({ id: `${about}/${start}`, at, until: at + 3 * HOURS, exact: true, soft: true, about, title, body: clock, locked: L.reminder(clock), buttons: [...(done ? [{ key: 'done', label: done }] : []), ...later], go: go(g) });
const again = (end: number, last: Day): Entry => ({ id: `open/${last}`, at: end + HOURS, until: end + 72 * HOURS, exact: false, title: L.openAgain, locked: L.openAgain, buttons: [], go: go({ to: 'day', day: last }) });

/** Whose a tablet is that was said and is not filed yet: the question was written down with it (`withOwners` in turns.ts). */
const saidOf = (c: Ctx, d: Deed): Tablet => { const name = d.dose || d.what, who = d.who?.name, p = who ? [...c.s.things('person')].find((t) => t.name.toLowerCase() === who.toLowerCase()) : undefined; return { name, ...(who && p?.id !== c.w.me ? { who: p?.name ?? upper(who), key: p?.id ?? who.toLowerCase() } : {}) }; };

/** What stands in the list at an hour that the person gave it. A place that Vidura found for a task was never asked to ring, and an appointment has its row in the day. */
function ownHour(c: Ctx, h: Happening): boolean {
  const t = c.s.find(h.thing); return !!t && !!h.when.start && (t.role === 'task' || (t.role === 'rhythm' && !t.serves && (t.give === 'move' || isPlan(c.s.find(t.parent))))) && h.moves?.at(-1)?.by !== 'vidura';
}
/** So long before, if they asked for that in so many words. */
export const leadOf = (c: Ctx, h: Happening): number | undefined => h.ahead ?? c.s.find(h.thing)?.ahead;
/** When it rings: at its hour, or as long before as was asked for, and then an appointment rings too. The one rule for it: the phone, the offer and every answer ask here, so nothing promises what does not ring. A medicine has its own. */
export function ringsAt(c: Ctx, h: Happening): Wall | undefined {
  const t = c.s.find(h.thing), lead = leadOf(c, h); if (h.act !== 'do' || h.state !== 'planned' || h.via !== 'said' || h.gone || t?.state === 'done' || t?.state === 'dropped' || t?.give === 'hold' || (t?.holder !== undefined && t.holder !== c.w.me)) return undefined;   // hours of work are a stretch of the day, and no alarm
  if (lead === undefined) return ownHour(c, h) ? h.when.start : undefined;
  const at = h.when.start ? minWall(wallMin(h.when.start) - lead) : wall(addDays(h.when.day, -Math.round(lead / 1440)), LAST_DAY[0]);      // no hour was said, and it is whole days before: when anything is brought up that has none
  return h.later?.of === at ? h.later.to : at;      // put off (snooze.ts)
}

export function agendaOf(c: Ctx): Agenda {
  const zone = c.w.zone, ms = (w: string) => instant(w, zone) * 60_000, now = c.w.now * 60_000, last = addDays(c.today, DAYS), before = addDays(c.today, -1), since = ms(wall(before, '00:00')), entries: Entry[] = [], over = new Set<string>(), open: string[] = [], circles = new Map<string, Circle>(), early: Early[] = [];
  const known = (id: Id | undefined, h?: Happening) => h?.moves?.at(-1)?.at ?? c.s.find(id)?.made ?? '';

  /** When somebody asked for "an hour before". Asked for after that minute, it does not ring late. */
  const askedAt = (h: Happening): string => { const at = c.s.wrote(h.id, 'ahead') ?? (h.thing ? c.s.wrote(h.thing, 'ahead') : undefined); return at ? wallAt(Math.floor(timeOf(at) / 60_000_000), zone) : ''; };

  // Medicines ring on one device only, or someone could take a second tablet.
  // One tablet of one person is one ring. `byName`: every name a ring may have, the bare minute too, which is what a phone wrote before each tablet had its own.
  const all = doses(c, before, last).filter(({ h }) => onPhone(c, h.thing) !== 'yes'), byName = new Map<string, Happening[]>(), tablets = new Map<string, Tablet>(), asked = new Set<string>(), apart = takenApart(c), planned = (h: Happening) => h.state === 'planned' && !apart(h);
  // What rings in these three weeks, and the first ring after them of each thing. What has none in them rings then all the same.
  const ahead = farAhead(c, last, (h) => (isDose(c.s, h) ? h.act === 'do' && !!h.slot && planned(h) && onPhone(c, h.thing) !== 'yes' ? h.when.start : undefined : ringsAt(c, h))), within = new Set<Id>(), beyond = ms(wall(addDays(last, 1), '00:00'));
  const quiet = (dose: boolean): Happening[] => [...ahead].flatMap(([id, x]) => (!within.has(id) && isDose(c.s, x.h) === dose ? [x.h] : [])), goesOn = (h: Happening): boolean => within.has(thingOf(h)) && ahead.has(thingOf(h));
  for (const { h } of all) if (planned(h) && h.when.start! > c.now) within.add(thingOf(h)); const regular = all.some(({ h }) => goesOn(h)); all.push(...quiet(true).map((h) => ({ h, about: `dose@${h.when.start}` }))); for (const { h, about } of all) for (const x of [about, ...namesAt(c, about, h)]) byName.set(x, [...byName.get(x) ?? [], h]);
  // The notice of an hour that a dose has left goes from the screen, and so does the one of a medicine that was stopped or taken. But not where something of that name is still to be taken.
  const left = (x: string, r: Happening | Thing) => { if (x.slice(5) <= c.now) for (const n of [x, ...namesAt(c, x, r)]) if (!byName.get(n)?.some(planned)) over.add(n); };
  for (const { h } of all) if (planned(h) && h.moves?.length) for (const x of hours(c, h)) left(x, h);
  for (const t of c.s.things('rhythm')) if (t.state === 'dropped' && t.rule?.at && (t.closed ?? '') >= addDays(c.today, -1) && isDose(c.s, t)) for (const d of [addDays(c.today, -1), c.today, c.now.slice(0, 10)]) left(`dose@${wall(d, t.rule.at)}`, t);
  // It may have rung at any hour that it had, here or on a phone that had not heard yet that it is taken. Each of them leaves the screen, or somebody takes a second one.
  for (const { h, about } of all) if (!planned(h) && h.when.day <= c.today) for (const x of [about, ...hours(c, h)]) for (const n of [x, ...namesAt(c, x, h)]) if (!byName.get(n)?.some(planned)) over.add(n);
  const minutes = new Map<string, Happening[]>(); for (const { h, about } of all) if (planned(h)) minutes.set(about, [...minutes.get(about) ?? [], h]);
  for (const [minute, hs] of minutes) {
    const at = span(hs[0].when, zone)![0] * 60_000; if (at <= now) open.push(minute, ...hs.flatMap((h) => namesAt(c, minute, h)));   // still to be taken, so a notice that is there stays, by whichever name
    for (const [i, h] of hs.entries()) {
      const tablet = tabletOf(c, h), twins = hs.filter((x) => same(tabletOf(c, x), tablet)); if (hs.findIndex((x) => same(tabletOf(c, x), tablet)) !== i) continue;
      const about = twins.map((x) => namesAt(c, minute, x)[0]).sort()[0]; tablets.set(about, tablet);
      if (twins.some((x) => known(x.thing, x) < x.when.start!)) entries.push(...dose(about, at, h.when.day));   // or it was said, or moved here, when that minute was over
    }
  }
  const end = regular ? Math.max(0, ...entries.map((e) => e.at).filter((at) => at < beyond)) : 0;

  // A medicine whose hour is still open. What rings is the question, once at each hour it could be.
  const asking = openHours(c); for (const x of asking.over) over.add(x);
  // In a browser it stands as it is asked: "You asked me to remind you at 6." No medicine is named in it.
  const asks = (said: string): Pick<Entry, 'title' | 'locked'> => ({ title: c.place.kind === 'web' ? said : L.oneAnswer, locked: said });
  for (const { h, r, about, at, exact, quiet, said, behind } of asking.open) {
    const hours = r.question!.options.filter((o) => o.deeds?.length && o.deeds.every((d) => d.when.at)), none = r.question!.options.find((o) => o.key === 'none'), when = h.when.start!;
    // What was not understood is named in the question, and a locked phone shows none of it: there it is only opened.
    const buttons = r.question!.aside ? [] : hours.length ? [...hours, ...(none ? [none] : [])].slice(0, 3).map((o) => ({ key: o.key, label: o.label, ...(o === none ? {} : { whileLocked: true as const }) })) : [];      // a phone shows three. In a pocket nobody ends a reminder for good: "No reminder" is for an open phone
    for (const w of at) entries.push({ id: `${about}/${w}`, at: ms(w), until: ms(w) + 12 * HOURS, exact, ...(quiet ? { quiet } : {}), about, ...asks(said), buttons, go: go({ to: 'turn', id: h.id }) });
    for (const x of behind) for (const w of x.at) entries.push({ id: `${x.about}/${w}`, at: ms(w), until: ms(w) + 12 * HOURS, exact: x.exact, ...(x.quiet ? { quiet: x.quiet } : {}), about: x.about, ...asks(x.said), buttons: [], go: go({ to: 'turn', id: h.id }) });
    // The app may stay closed after the answer, so the phone has the rings of each answer beforehand.
    for (const o of hours) {
      const mine: Entry[] = []; for (const d of o.deeds!) if (!d.dose) { for (let day = when.slice(0, 10); d.when.at && day <= last; day = addDays(day, 1)) { const start = wall(day, d.when.at), soon = d.ahead === undefined ? start : minWall(wallMin(start) - d.ahead); if (soon > when && fallsOn(d, day, when.slice(0, 10))) mine.push({ ...plain(`then@${h.id}`, ms(soon), upper(d.what), c.f.clock(start), soon, { to: 'turn', id: h.id }), locked: L.reminder(c.f.clock(soon)) }); } } else for (let day = at[0].slice(0, 10); day <= last; day = addDays(day, 1)) { const start = wall(day, d.when.at!), of = `dose@${start}#${h.id}`; if (start >= at[0] && fallsOn(d, day, when.slice(0, 10)) && !byName.has(of) && !minutes.get(`dose@${start}`)?.some((x) => same(tabletOf(c, x), saidOf(c, d)))) { tablets.set(of, saidOf(c, d)); asked.add(of); mine.push(...dose(of, ms(start), day)); } }
      const until = Math.max(0, ...mine.filter((e) => !e.about?.startsWith('then@')).map((e) => e.at)); entries.push(...[...mine, ...(until && !end ? [again(until, last)] : [])].map((e) => ({ ...e, id: `${e.id}/${h.id}/${o.key}`, after: `${about}/${o.key}` })));
    }
  }

  // "Is there a secret in this?" holds the whole sentence back, and an hour or a tablet may stand in it. So the question rings, once, and says nothing of the sentence. This device alone has it.
  for (const d of c.doubts?.() ?? []) {
    const w = [...(d.by ? [d.by] : []), ...NO_HOUR.map((x) => wall(d.day, x)), wall(addDays(d.day, 1), NO_HOUR[0])].filter((x) => x > d.now).sort()[0], about = `doubt@${d.id}`;
    entries.push({ id: `${about}/${w}`, at: ms(w), until: ms(w) + 12 * HOURS, exact: w === d.by, quiet: true, about, title: L.oneAnswer, locked: L.oneAnswer, buttons: [], go: go({ to: 'turn', id: d.id }), own: true });
  }

  /** The hours of each thing that repeats, by its days: a turn that is put off never goes past the next one. */
  const turns = new Map<Id, Wall[]>(); for (const h of c.s.between(before, addDays(last, 31))) if (h.slot && h.thing && h.when.start && h.state === 'planned' && !isDose(c.s, h)) turns.set(h.thing, [...turns.get(h.thing) ?? [], h.when.start].sort());

  // What the person gave an hour to. Yesterday's too: it rings no more, and its notice may still be there.
  const soon = c.s.between(before, addDays(last, 30)).flatMap((h) => { const when = isDose(c.s, h) ? undefined : ringsAt(c, h); if (!when || when.slice(0, 10) > last) return []; if (when > c.now) within.add(thingOf(h)); return [h]; }), lasts = [end, ...soon.filter(goesOn).map((h) => ms(ringsAt(c, h)!))];
  for (const h of [...soon, ...quiet(false)]) {
    const t = c.s.find(h.thing), when = ringsAt(c, h)!, lead = leadOf(c, h); if (known(t?.id, h) >= when) continue;
    // So long before it, because they asked for that. An appointment rings then too, and the words on a locked phone say no more than the minute.
    if (lead !== undefined) {
      if (askedAt(h) >= when) continue; const start = h.when.start, begins = start ? span(h.when, zone)![0] * 60_000 : 0, day = h.when.day === when.slice(0, 10) ? '' : c.f.day(h.when.day, { from: when.slice(0, 10) });
      const e = plain(t?.role === 'task' ? t.id : h.id, start && !h.later ? begins - lead * 60_000 : ms(when), nameOf(c.s, h), [day, start ? c.f.clock(start) : ''].filter(Boolean).join(', '), when, t ? { to: 'task', id: t.id } : { to: 'day', day: h.when.day }, !t || t.give === 'fixed' ? undefined : t.does?.some((e) => isMoney(e.unit)) ? L.paid : 'Done', snoozes(c, h, when));
      entries.push({ ...e, locked: L.reminder(c.f.clock(when)), until: Math.max(e.until, begins) }); continue;
    }
    if (!t) continue;
    const of = t.role === 'task' ? t.id : h.id, at = (start: Wall, ms: number): Entry => ({ ...plain(of, ms, nameOf(c.s, h), c.f.clock(start), start, { to: 'task', id: t.id }, t.does?.some((e) => isMoney(e.unit)) ? L.paid : 'Done', snoozes(c, h, start, turns.get(h.thing!)?.find((x) => x > h.when.start!), !!h.slot && start.slice(0, 10) > last)), ...(h.byPlace ? { exact: true } : {}) });
    const ring = at(when, span(h.when, zone)![0] * 60_000), by = when.slice(0, 10) > last ? undefined : broughtForward(c, h, when, ring, last, (start) => at(start, ms(start))); entries.push(...by?.entries ?? [ring]); if (by) { circles.set(by.circle.id, by.circle); early.push(...by.early); }
  }

  // What ends today and has no hour of its own.
  const ends = (about: Id, day: Day, by: string, e: Pick<Entry, 'title' | 'body' | 'locked' | 'buttons'>, g: Go) => {
    const at = LAST_DAY.map((x) => wall(day, x)).find((x) => x > known(about) && x < by); if (!at || day > addDays(last, YEAR) || entries.some((x) => x.about === about && x.at >= ms(wall(day, '00:00')) && x.at < ms(by))) return;
    entries.push({ id: `${about}/${at}`, at: ms(at), until: ms(by), exact: false, about, ...e, go: go(g) });
  };
  for (const t of c.s.things()) if (t.role === 'task' && t.due && t.due.day >= before && t.state !== 'done' && t.state !== 'dropped' && (t.holder === undefined || t.holder === c.w.me))
    ends(t.id, t.due.day, t.due.at ? wall(t.due.day, t.due.at) : wall(addDays(t.due.day, 1), '00:00'), { title: t.name, body: L.lastDayToday, locked: L.oneEnds, buttons: [{ key: 'done', label: t.does?.some((e) => isMoney(e.unit)) ? L.paid : 'Done' }, ...snoozeLastDay()] }, { to: 'task', id: t.id });
  // By the records, and not by the list behind the bell: whoever clears that list silences nothing.
  for (const x of openLooks(c)) if (!x.ask) ends(`look@${x.id}`, x.due, wall(addDays(x.due, 1), '00:00'), { title: x.name, body: L.lastDayToday, locked: L.oneAnswer, buttons: [] }, { to: 'turn', id: x.id });
  for (const q of openQuestions(c)) if (q.question?.expires) ends(q.id, minWall(wallMin(q.question.expires) - 1).slice(0, 10), q.question.expires, { title: q.name, locked: L.oneAnswer, buttons: [] }, { to: 'bell' });

  // What a tablet's ring says hangs on what else rings at that minute. One that rings only after an answer changes nothing about the ones that are filed: the difference is in its own words.
  const kinds: Tablet[] = [], kindOf = (t: Tablet) => { const i = kinds.findIndex((x) => same(x, t)); return i < 0 ? kinds.push(t) - 1 : i; }, due = new Map<number, string[]>(); for (const [t, x] of [...[...all, ...doses(c, addDays(last, 1), addDays(last, 1))].map(({ h, about }) => [tabletOf(c, h), about] as const), ...[...tablets].map(([n, t]) => [t, n.split('#')[0]] as const)]) { const k = kindOf(t); due.set(k, [...due.get(k) ?? [], x]); }
  /** How late a ring of this tablet may come: half an hour before the same one is due again, whether that one is marked already or not. So "In 1 hour" is there only where it fits, and "Later" in its place where it does not. Of one that lies further ahead than the list nobody has looked when it is due again. With a quarter of an hour to spare: nobody presses in the very minute. */
  const lastOf = (t: Tablet, minute: string): number => { const next = (due.get(kindOf(t)) ?? []).filter((x) => x > minute).sort()[0]; return (next ? ms(next.slice(5)) : ms(minute.slice(5)) + 24 * HOURS) - HALF; };
  const putOff = (t: Tablet, minute: string, at: number): Again | undefined => { const end = lastOf(t, minute); return minute.slice(5, 15) <= last && at + HOURS + HOURS / 4 <= end ? { in: 60, last: end, stays: true } : undefined; };
  const beside = (minute: string, late: boolean) => [...tablets].flatMap(([n, t]) => (n.startsWith(`${minute}#`) && (late || !asked.has(n)) ? [t] : []));
  for (const e of entries) { const t = tablets.get(e.about ?? ''), minute = e.about?.split('#')[0] ?? ''; if (t) Object.assign(e, wordsOf(t, beside(minute, asked.has(e.about!)), c.f.clock(minute.slice(5)), asked.has(e.about!), putOff(t, minute, e.at))); }

  // What was settled in the app lately is taken off the screen of the phone.
  for (const t of c.s.things()) if ((t.role === 'task' || t.role === 'question') && t.closed && t.closed.slice(0, 10) >= addDays(c.today, -1)) over.add(t.id);
  for (const h of c.s.between(addDays(c.today, -1), c.today)) if (h.slot && h.state !== 'planned' && !c.s.find(h.thing)?.serves) over.add(h.id);
  for (const h of c.s.between(c.today, addDays(c.today, 30))) if (h.ahead !== undefined && h.state !== 'planned') over.add(h.id);
  // The last thing on the list says that the list has ended, where something goes on after it. Silence would look like "nothing to take".
  const once = [...ahead].flatMap(([id, x]) => (!within.has(id) && x.on ? [isDose(c.s, x.h) ? ms(x.h.when.start!) + HALF : ms(ringsAt(c, x.h)!)] : [])), stop = Math.max(...lasts) || Math.min(...once); if (stop < Infinity) entries.push(again(stop, last));
  // Undone or deleted, a thing leaves nothing here to name. So the phone is told what still stands, and takes the notice of everything else away.
  open.push(...entries.filter((e) => e.until <= now && e.at >= since).map((e) => e.id));
  const late = Object.fromEntries([...new Set(open)].flatMap((n) => { const t = tablets.get(n); return t ? [[n, lastOf(t, n.split('#')[0])]] : []; }));
  const stands = new Set(entries.filter((e) => e.until > now).map((e) => e.id)), near = early.filter((e) => stands.has(e.entry)).sort((a, b) => (a.entry < b.entry ? -1 : 1));
  return { rang: { since, open: [...new Set(open)].sort(), ...(Object.keys(late).length ? { last: late } : {}) }, entries: entries.filter((e) => e.until > now).sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1)), over: [...over].sort(), ...(near.length ? { places: { circles: [...circles.values()].filter((x) => near.some((e) => e.circle === x.id)).sort((a, b) => (a.id < b.id ? -1 : 1)), early: near } } : {}) };
}
