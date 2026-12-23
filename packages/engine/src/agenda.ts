// What rings, and in which words. A phone sets its alarms from this and decides nothing. It is written far ahead, because while the app stays closed
// nobody writes the next one.
import { addDays, type Day, doseName, type Happening, type Id, instant, isDose, isMoney, minWall, sameDose, span, wall, wallMin, type Wall, wallAt, timeOf } from '@vidura/core';
import { waiting } from './answers/bell.ts';
import { nameOf } from './answers/rows.ts';
import type { Go } from './api.ts';
import { upper } from './format.ts';
import { L } from './lines.ts';
import { fallsOn, openHours, rings } from './open-hour.ts';
import type { Agenda, Entry } from './phone.ts';
import type { Ctx } from './views/types.ts';

/** How far ahead. A reminder asked for on Monday must ring on Friday, also when the app is not opened in between. */
const DAYS = 21;
const HALF = 30 * 60_000, HOURS = 3_600_000;
/** When something that ends today is brought up, if it has no hour. The later one is for what was only said during the day. */
const LAST_DAY = ['10:00', '18:00'];

/** Medicines, in groups that are due at one minute: two tablets at eight are one ring and one "Taken". */
export function doses(c: Ctx, from: Day, until: Day): { h: Happening; about: string }[] {
  return c.s.between(from, until).filter((h) => h.act === 'do' && h.when.start && h.slot && isDose(c.s, h))
    // Taken, it carries the minute it was taken. What it was due at is in its rule, or in the move that put it elsewhere.
    .map((h) => { const at = c.s.find(h.thing)?.rule?.at, due = h.state === 'done' && at && !h.moves?.length ? wall(h.slot!, at) : h.when.start!; return { h, about: `dose@${due}` }; });
}

/** Every hour that a dose had: by its rule, by each move, and where it was put by somebody who had not heard that it is taken. */
export const hours = (c: Ctx, h: Happening): string[] => { const at = c.s.find(h.thing)?.rule?.at, lies = c.s.asWritten(h.id) as Happening | undefined; return [...(at && h.slot ? [wall(h.slot, at)] : []), ...[...(h.moves ?? []).map((m) => m.from), ...(lies && lies.when.start !== h.when.start ? [lies.when] : [])].flatMap((w) => w.start ?? [])].map((x) => `dose@${x}`); };

const TABLET = /\b(tablets?|pills?|capsules?|goli)\b/i, go = (g: Go): string => JSON.stringify(g);
/** One ring, one more after half an hour, then silence. No name on it: what a tablet is called can say what it is for. */
function dose(about: string, at: number, day: Day, text: string): Entry[] {
  const ring = (n: number, until: number): Entry => ({ id: `${about}/${n}`, at: at + n * HALF, until, exact: true, about, title: text, locked: text, buttons: [{ key: 'taken', label: 'Taken', whileLocked: true }, { key: 'later', label: 'Later', whileLocked: true, closes: true }], go: go({ to: 'day', day }) });
  return [ring(0, at + HALF), ring(1, at + 2 * HOURS)];
}
/** What the person wrote on their list, at the hour they gave it. */
const plain = (about: string, at: number, title: string, clock: string, start: string, g: Go, done?: string): Entry => ({ id: `${about}/${start}`, at, until: at + 3 * HOURS, exact: false, about, title, body: clock, locked: L.reminder(clock), buttons: done ? [{ key: 'done', label: done }] : [], go: go(g) });
const again = (end: number, last: Day): Entry => ({ id: `open/${last}`, at: end + HOURS, until: end + 72 * HOURS, exact: false, title: L.openAgain, locked: L.openAgain, buttons: [], go: go({ to: 'day', day: last }) });

/** What stands in the list at an hour that the person gave it. A place that Vidura found for a task was never asked to ring, and an appointment has its row in the day. */
function ownHour(c: Ctx, h: Happening): boolean {
  const t = c.s.find(h.thing); return !!t && !!h.when.start && (t.role === 'task' || (t.role === 'rhythm' && !t.serves && ['side', 'goal', 'project'].includes(c.s.find(t.parent)?.role ?? ''))) && h.moves?.at(-1)?.by !== 'vidura';
}
/** So long before, if they asked for that in so many words. */
export const leadOf = (c: Ctx, h: Happening): number | undefined => h.ahead ?? c.s.find(h.thing)?.ahead;
/** When it rings: at its hour, or as long before as was asked for, and then an appointment rings too. The one rule for it: the phone, the offer and every answer ask here, so nothing promises what does not ring. A medicine has its own. */
export function ringsAt(c: Ctx, h: Happening): Wall | undefined {
  const t = c.s.find(h.thing), lead = leadOf(c, h); if (h.act !== 'do' || h.state !== 'planned' || h.via !== 'said' || h.gone || t?.state === 'done' || t?.state === 'dropped' || (t?.holder !== undefined && t.holder !== c.w.me)) return undefined;
  if (lead === undefined) return ownHour(c, h) ? h.when.start : undefined;
  return h.when.start ? minWall(wallMin(h.when.start) - lead) : wall(addDays(h.when.day, -Math.round(lead / 1440)), LAST_DAY[0]);      // no hour was said, and it is whole days before: when anything is brought up that has none
}

export function agendaOf(c: Ctx): Agenda {
  const zone = c.w.zone, ms = (w: string) => instant(w, zone) * 60_000, now = c.w.now * 60_000, last = addDays(c.today, DAYS), entries: Entry[] = [], over = new Set<string>();
  const known = (id: Id | undefined, h?: Happening) => h?.moves?.at(-1)?.at ?? c.s.find(id)?.made ?? '';

  /** When somebody asked for "an hour before". Asked for after that minute, it does not ring late. */
  const askedAt = (h: Happening): string => { const at = c.s.wrote(h.id, 'ahead') ?? (h.thing ? c.s.wrote(h.thing, 'ahead') : undefined); return at ? wallAt(Math.floor(timeOf(at) / 60_000_000), zone) : ''; };

  // Medicines ring on one device only, or someone could take a second tablet.
  const byTime = new Map<string, Happening[]>(); if (rings(c)) for (const { h, about } of doses(c, addDays(c.today, -1), last)) byTime.set(about, [...byTime.get(about) ?? [], h]);
  // The notice of an hour that a dose has left goes from the screen, and so does the one of a medicine that was stopped. But not where another tablet is still to be taken at that minute.
  const left = (x: string) => { if (x.slice(5) <= c.now && !byTime.get(x)?.some((h) => h.state === 'planned')) over.add(x); };
  for (const hs of byTime.values()) for (const h of hs) if (h.state === 'planned' && h.moves?.length) hours(c, h).forEach(left);
  if (rings(c)) for (const t of c.s.things('rhythm')) if (t.state === 'dropped' && t.rule?.at && (t.closed ?? '') >= addDays(c.today, -1) && isDose(c.s, t)) for (const d of [addDays(c.today, -1), c.today, c.now.slice(0, 10)]) left(`dose@${wall(d, t.rule.at)}`);
  for (const [about, hs] of byTime) {
    const open = hs.filter((h) => h.state === 'planned'); if (!open.length) {
      // It may have rung at any hour that it had, here or on a phone that had not heard yet that it is taken. Each of them leaves the screen, or somebody takes a second one.
      // But not where another one is still to be taken at that minute.
      if (hs[0].when.day <= c.today) for (const x of [about, ...hs.flatMap((h) => hours(c, h))]) if (!byTime.get(x)?.some((h) => h.state === 'planned')) over.add(x); continue;
    }
    const at = span(open[0].when, zone)![0] * 60_000, clock = c.f.clock(open[0].when.start!), names = open.map((h) => doseName(c.s, h)),
      // One medicine that two devices wrote down before they met is one medicine to take, and is never counted as two.
      text = L.tablets(names.filter((x, i) => names.findIndex((y) => sameDose(x, y)) === i).length, clock, names.every((x) => TABLET.test(x)));
    if (open.every((h) => known(h.thing, h) >= open[0].when.start!)) continue;  // it was said, or moved here, when that minute was over
    entries.push(...dose(about, at, open[0].when.day, text));
  }
  const end = Math.max(0, ...entries.map((e) => e.at));

  // A medicine whose hour is still open. What rings is the question, once at each hour it could be.
  const asking = openHours(c); for (const x of asking.over) over.add(x);
  if (rings(c)) for (const { h, r, about, at, exact, said, behind } of asking.open) {
    const hours = r.question!.options.filter((o) => o.deeds?.length && o.deeds.every((d) => d.when.at)), none = r.question!.options.find((o) => o.key === 'none'), when = h.when.start!;
    // What was not understood is named in the question, and a locked phone shows none of it: there it is only opened.
    const buttons = r.question!.aside ? [] : hours.length ? [...hours, ...(none ? [none] : [])].slice(0, 3).map((o) => ({ key: o.key, label: o.label, ...(o === none ? {} : { whileLocked: true as const }) })) : [];      // a phone shows three. In a pocket nobody ends a reminder for good: "No reminder" is for an open phone
    for (const w of at) entries.push({ id: `${about}/${w}`, at: ms(w), until: ms(w) + 12 * HOURS, exact, about, title: L.oneAnswer, locked: said, buttons, go: go({ to: 'turn', id: h.id }) });
    for (const x of behind) for (const w of x.at) entries.push({ id: `${x.about}/${w}`, at: ms(w), until: ms(w) + 12 * HOURS, exact: x.exact, about: x.about, title: L.oneAnswer, locked: x.said, buttons: [], go: go({ to: 'turn', id: h.id }) });
    // The app may stay closed after the answer, so the phone has the rings of each answer beforehand.
    for (const o of hours) {
      const mine: Entry[] = []; for (const d of o.deeds!) if (!d.dose) { for (let day = when.slice(0, 10); d.when.at && day <= last; day = addDays(day, 1)) { const start = wall(day, d.when.at); const early = d.ahead === undefined ? start : minWall(wallMin(start) - d.ahead); if (early > when && fallsOn(d, day, when.slice(0, 10))) mine.push({ ...plain(`then@${h.id}`, ms(early), upper(d.what), c.f.clock(start), early, { to: 'turn', id: h.id }), locked: L.reminder(c.f.clock(early)) }); } } else for (let day = at[0].slice(0, 10); day <= last; day = addDays(day, 1)) { const start = wall(day, d.when.at!), of = `dose@${start}`; if (start >= at[0] && fallsOn(d, day, when.slice(0, 10)) && !byTime.has(of)) mine.push(...dose(of, ms(start), day, L.tablets(1, c.f.clock(start), TABLET.test(d.dose || d.what)))); }
      const until = Math.max(0, ...mine.filter((e) => !e.about?.startsWith('then@')).map((e) => e.at)); entries.push(...[...mine, ...(until && !end ? [again(until, last)] : [])].map((e) => ({ ...e, id: `${e.id}/${h.id}/${o.key}`, after: `${about}/${o.key}` })));
    }
  }

  // What the person gave an hour to.
  for (const h of c.s.between(c.today, addDays(last, 30))) {
    const t = c.s.find(h.thing), when = isDose(c.s, h) ? undefined : ringsAt(c, h); if (!when || when.slice(0, 10) > last || known(t?.id, h) >= when || askedAt(h) >= when) continue;
    const start = h.when.start, early = leadOf(c, h) !== undefined, at = start ? span(h.when, zone)![0] * 60_000 - (leadOf(c, h) ?? 0) * 60_000 : ms(when), clock = start ? c.f.clock(start) : '', day = h.when.day === when.slice(0, 10) ? '' : c.f.day(h.when.day, { from: when.slice(0, 10) }), about = t?.role === 'task' ? t.id : h.id;
    const e = plain(about, at, nameOf(c.s, h), early ? [day, clock].filter(Boolean).join(', ') : clock, when, t ? { to: 'task', id: t.id } : { to: 'day', day: h.when.day }, !t || t.give === 'fixed' ? undefined : t.does?.some((e) => isMoney(e.unit)) ? L.paid : 'Done'); entries.push(early ? { ...e, locked: L.reminder(c.f.clock(when)), until: Math.max(e.until, start ? span(h.when, zone)![0] * 60_000 : 0) } : e);
  }

  // What ends today and has no hour of its own.
  const ends = (about: Id, day: Day, by: string, e: Pick<Entry, 'title' | 'body' | 'locked' | 'buttons'>, g: Go) => {
    const at = LAST_DAY.map((x) => wall(day, x)).find((x) => x > known(about) && x < by); if (!at || day > last || entries.some((x) => x.about === about && x.at >= ms(wall(day, '00:00')) && x.at < ms(by))) return;
    entries.push({ id: `${about}/${at}`, at: ms(at), until: ms(by), exact: false, about, ...e, go: go(g) });
  };
  for (const t of c.s.things()) if (t.role === 'task' && t.due && t.due.day >= c.today && t.state !== 'done' && t.state !== 'dropped' && (t.holder === undefined || t.holder === c.w.me))
    ends(t.id, t.due.day, t.due.at ? wall(t.due.day, t.due.at) : wall(addDays(t.due.day, 1), '00:00'), { title: t.name, body: L.lastDayToday, locked: L.oneEnds, buttons: [{ key: 'done', label: t.does?.some((e) => isMoney(e.unit)) ? L.paid : 'Done' }] }, { to: 'task', id: t.id });
  for (const q of waiting(c).questions) if (q.question?.expires) ends(q.id, minWall(wallMin(q.question.expires) - 1).slice(0, 10), q.question.expires, { title: q.name, locked: L.oneAnswer, buttons: [] }, { to: 'bell' });

  // What was settled in the app lately is taken off the screen of the phone.
  for (const t of c.s.things()) if ((t.role === 'task' || t.role === 'question') && t.closed && t.closed.slice(0, 10) >= addDays(c.today, -1)) over.add(t.id);
  for (const h of c.s.between(addDays(c.today, -1), c.today)) if (h.slot && h.state !== 'planned' && !c.s.find(h.thing)?.serves) over.add(h.id);
  for (const h of c.s.between(c.today, addDays(c.today, 30))) if (h.ahead !== undefined && h.state !== 'planned') over.add(h.id);
  // The last thing on the list says that the list has ended. Silence would look like "nothing to take".
  if (end) entries.push(again(end, last));
  return { entries: entries.filter((e) => e.until > now).sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1)), over: [...over].sort() };
}
