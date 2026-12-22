// What rings, and in which words. A phone sets its alarms from this and decides nothing. It is written far ahead, because while the app stays closed
// nobody writes the next one.
import { addDays, type Day, doseName, type Happening, type Id, instant, isDose, isMoney, minWall, sameDose, span, wall, wallMin } from '@vidura/core';
import { waiting } from './answers/bell.ts';
import { nameOf } from './answers/rows.ts';
import type { Go } from './api.ts';
import { L } from './lines.ts';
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

export function agendaOf(c: Ctx): Agenda {
  const zone = c.w.zone, ms = (w: string) => instant(w, zone) * 60_000, now = c.w.now * 60_000, last = addDays(c.today, DAYS), entries: Entry[] = [], over = new Set<string>();
  const go = (g: Go) => JSON.stringify(g), known = (id: Id | undefined, h?: Happening) => h?.moves?.at(-1)?.at ?? c.s.find(id)?.made ?? '';

  // Medicines ring on one device only, or someone could take a second tablet.
  const byTime = new Map<string, Happening[]>(); if (rings(c)) for (const { h, about } of doses(c, addDays(c.today, -1), last)) byTime.set(about, [...byTime.get(about) ?? [], h]);
  for (const [about, hs] of byTime) {
    const open = hs.filter((h) => h.state === 'planned'); if (!open.length) { if (hs[0].when.day <= c.today) over.add(about); continue; }
    const at = span(open[0].when, zone)![0] * 60_000, clock = c.f.clock(open[0].when.start!), names = open.map((h) => doseName(c.s, h)),
      // One medicine that two devices wrote down before they met is one medicine to take, and is never counted as two.
      text = L.tablets(names.filter((x, i) => names.findIndex((y) => sameDose(x, y)) === i).length, clock, names.every((x) => /\b(tablets?|pills?|capsules?|goli)\b/i.test(x)));
    if (open.every((h) => known(h.thing, h) >= open[0].when.start!)) continue;  // it was said, or moved here, when that minute was over
    // One ring, one more after half an hour, then silence. No name on it: what a tablet is called can say what it is for.
    const ring = (n: number, until: number): Entry => ({ id: `${about}/${n}`, at: at + n * HALF, until, exact: true, about, title: text, locked: text, buttons: [{ key: 'taken', label: 'Taken', whileLocked: true }, { key: 'later', label: 'Later', whileLocked: true, closes: true }], go: go({ to: 'day', day: open[0].when.day }) });
    entries.push(ring(0, at + HALF), ring(1, at + 2 * HOURS));
  }
  const end = Math.max(0, ...entries.map((e) => e.at));

  // What the person gave an hour to, on the page of tasks. A place that Vidura found for a task was never asked to ring, and an appointment has its row in the day.
  for (const h of c.s.between(c.today, last)) {
    const t = c.s.find(h.thing); if (!t || h.act !== 'do' || h.state !== 'planned' || !h.when.start || h.via !== 'said' || t.state === 'done' || t.state === 'dropped' || (t.holder !== undefined && t.holder !== c.w.me)) continue;
    if (!(t.role === 'task' || (t.role === 'rhythm' && !t.serves && ['side', 'goal', 'project'].includes(c.s.find(t.parent)?.role ?? ''))) || h.moves?.at(-1)?.by === 'vidura' || known(t.id, h) >= h.when.start) continue;
    const at = span(h.when, zone)![0] * 60_000, clock = c.f.clock(h.when.start), about = t.role === 'task' ? t.id : h.id;
    entries.push({ id: `${about}/${h.when.start}`, at, until: at + 3 * HOURS, exact: false, about, title: nameOf(c.s, h), body: clock, locked: L.reminder(clock), buttons: [{ key: 'done', label: t.does?.some((e) => isMoney(e.unit)) ? L.paid : 'Done' }], go: go({ to: 'task', id: t.id }) });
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
  // The last thing on the list says that the list has ended. Silence would look like "nothing to take".
  if (end) entries.push({ id: `open/${last}`, at: end + HOURS, until: end + 72 * HOURS, exact: false, title: L.openAgain, locked: L.openAgain, buttons: [], go: go({ to: 'day', day: last }) });
  return { entries: entries.filter((e) => e.until > now).sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1)), over: [...over].sort() };
}
/** The phone rings for medicines, or a browser when there is no phone. */
const rings = (c: Ctx): boolean => c.place.kind === 'phone' || !c.place.devices?.some((d) => !d.thisOne && d.phone);
