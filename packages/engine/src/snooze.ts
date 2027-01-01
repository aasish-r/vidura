// Put off: a ring that comes again later. Of a task its hour goes, of something that repeats the hour of this one turn and never the rule, and of whatever was asked for "an hour before"
// the reminder alone, never the hour of the thing. A tablet is not in here: of that only the ring on the phone goes, and nothing is written (`laterOf` in agenda.ts).
import { addDays, beforeHour, type Clock, type Day, dayNo, type Happening, type Id, instant, isDose, nightOf, type Rec, type Thing, wall, type Wall, wallAt } from '@vidura/core';
import type { Done } from './api.ts';
import { inCalendar, nameOf, nextDay, turnNow } from './answers/rows.ts';
import { leadOf, ringsAt } from './agenda.ts';
import { happening, moved } from './commands.ts';
import { spoken } from './format.ts';
import { L } from './lines.ts';
import type { Again, Entry } from './phone.ts';
import { untold } from './untold.ts';
import type { Ctx } from './views/types.ts';

type Button = Entry['buttons'][number];
const MINUTE = 60_000, HOUR = 60, DAY = 1440;
/** The keys of these buttons on a notice. `start`: when the thing itself begins. */
export const SNOOZES: readonly string[] = ['hour', 'tomorrow', 'start'];
const button = (key: 'hour' | 'tomorrow' | 'start', again: Again): Button => ({ key, label: L.snooze[key], whileLocked: true, again: { ...again, locked: L.aReminder } });

/** The minute at which it rings again, if this was pressed at `now`. Nothing: that would be too late, and then the notice stays as it is. The phone reckons the same (`Again` in Rings.kt). */
export function againAt(a: Again, now: number, zone: string): number | undefined {
  const ms = (w: Wall) => instant(w, zone) * MINUTE, clock = a.tomorrow; let at = a.at ?? (Math.floor(now / MINUTE) + (a.in ?? 0)) * MINUTE;
  // Before four in the morning it is still the evening before: "Tomorrow" is then the day that has begun on the calendar.
  if (clock) { let day = addDays(nightOf(wallAt(Math.floor(now / MINUTE), zone)), 1); while (ms(wall(day, clock)) < now + HOUR * MINUTE) day = addDays(day, 1); at = ms(wall(day, clock)); }
  return at <= now || (a.last !== undefined && at > a.last) ? undefined : at;
}
/** Only the reminder can be put off here: it was asked for so long before, or the thing is an appointment. */
const onlyRing = (c: Ctx, h: Happening): boolean => leadOf(c, h) !== undefined || !c.s.find(h.thing) || c.s.find(h.thing)?.give === 'fixed';
/** What may be pressed under a ring that comes at `when`. `next`: when this rings by its rule the next time. */
export function snoozes(c: Ctx, h: Happening, when: Wall, next?: Wall, /** It lies so far ahead that nobody has looked for the next one. */ unseen = false): Button[] {
  const ms = (w: Wall) => instant(w, c.w.zone) * MINUTE, clock = when.slice(11, 16) as Clock;
  if (onlyRing(c, h)) {
    const begins = ms(h.when.start ?? wall(h.when.day, clock)), left = Math.round((begins - ms(when)) / MINUTE), start = button('start', { at: begins }), tomorrow = button('tomorrow', { tomorrow: clock, last: begins });
    if (left <= 0) return []; if (!h.when.start) return [tomorrow]; return left <= HOUR ? [start] : [button('hour', { in: HOUR, last: begins }), left > DAY ? tomorrow : start];
  }
  const last = next && next > when ? { last: ms(next) - MINUTE } : {}, far = next === undefined ? !unseen : next > when && dayNo(next.slice(0, 10)) - dayNo(when.slice(0, 10)) > 1;
  return [button('hour', { in: HOUR, bare: true, ...last }), ...(far ? [button('tomorrow', { tomorrow: clock, bare: true, ...last })] : [])];
}
/** Of a day without an hour: what ends today, brought up by Vidura. */
export const snoozeLastDay = (): Button[] => [button('hour', { in: HOUR, bare: true })];

/** The same thing with its ring at `to`. The other turns of what repeats are left alone, also where this one comes to lie on the day of the next. */
function later(c: Ctx, h: Happening, to: Wall): Rec[] {
  if (onlyRing(c, h)) { const of = ringsAt(c, { ...h, later: undefined } as Happening); return of ? [{ ...h, later: { of, to } }] : []; }
  const was = h.when.start, place = h.byPlace && was ? { byPlace: { ...h.byPlace, from: beforeHour(was, to) } } : {};
  return [{ ...h, when: { ...h.when, day: to.slice(0, 10) as Day, start: to }, moves: [...(h.moves ?? []), { from: h.when, at: c.now, by: c.w.me }], ...place }];
}
/** The next turn of the same thing that has an hour. */
const turnAfter = (c: Ctx, h: Happening): Wall | undefined => (h.slot ? c.s.between(h.slot, addDays(h.slot, 400)).find((x) => x.thing === h.thing && x.id !== h.id && x.act === 'do' && x.state === 'planned' && !!x.when.start && x.slot !== undefined && x.slot > h.slot!)?.when.start : undefined);

/** Pressed on a notice. `then`: when the phone rings again, which it has reckoned itself. `rang`: every minute at which it rang for this, because nobody may have opened the app between two presses. */
export function pressedLater(c: Ctx, about: Id, key: string, pressed: number, entry: string, then?: number, rang: number[] = []): Rec[] {
  if (about.startsWith('dose@')) return [];
  const one = happening(c, about), t = one ? c.s.find(one.thing) : c.s.find(about), all = one ? [one] : c.s.touching(about).filter((h) => h.act === 'do' && h.thing === about), open = all.filter((h) => h.state === 'planned' && !isDose(c.s, h));
  if (t?.state === 'done' || t?.state === 'dropped') return [];
  const was = entry.startsWith(`${about}/`) ? entry.slice(about.length + 1, about.length + 17) : '', ms = (w: Wall) => instant(w, c.w.zone) * MINUTE;
  // The ring that was pressed. Was it put elsewhere since, on another device, then that is where it stands.
  const h = open.find((x) => { const w = ringsAt(c, x); return !!w && (w === was || rang.includes(ms(w))); }), hour = (again: Button[]) => then ?? (() => { const a = again.find((b) => b.key === key)?.again; return a && againAt(a, pressed, c.w.zone); })(), to = (at: number) => wallAt(Math.floor(at / MINUTE), c.w.zone);
  if (h) { const at = hour(snoozes(c, h, ringsAt(c, h)!, turnAfter(c, h))); return at === undefined ? [] : later(c, h, to(at)); }
  // What ends today had no hour that it was asked for, and gets one.
  if (t?.role !== 'task' || !t.due || open.some((x) => ringsAt(c, x)) || (was && was.slice(0, 10) !== t.due.day && !rang.length)) return [];
  const at = hour(snoozeLastDay()); return at === undefined ? [] : moved(c, t.id, to(at).slice(0, 10) as Day, to(at).slice(11, 16)) as Rec[];
}

/** In the app, where the thing stands. `another` opens the form that moves it. */
export type SnoozeKey = 'hour' | 'evening' | 'tomorrow' | 'start';
export interface SnoozeWay { key: SnoozeKey | 'another'; label: string }
const EVENING = '18:00';
/** Which one is meant, and where it can go. Only later than it stands: something at eight in the evening is not put off to three in the afternoon. */
function places(c: Ctx, id: Id, turn?: Id): { h?: Happening; t?: Thing; to: Map<SnoozeKey, { day: Day; start?: Wall }> } | undefined {
  const own = happening(c, id), t = own ? c.s.find(own.thing) : c.s.find(id), from = turn ? happening(c, turn) : undefined, h = own ?? (from?.thing === id && from.state === 'planned' ? from : t?.role === 'rhythm' ? turnNow(c, t, true) : t && nextOpen(c, t)), to = new Map<SnoozeKey, { day: Day; start?: Wall }>();
  if (!h && t?.role !== 'task') return undefined; if (t && (t.state === 'done' || t.state === 'dropped' || t.give === 'hold' || (t.role !== 'task' && t.role !== 'rhythm') || (t.holder !== undefined && t.holder !== c.w.me))) return undefined;
  if (h && (h.state !== 'planned' || h.act !== 'do' || h.via === 'read' || h.via === 'measured' || inCalendar(h) || isDose(c.s, h) || h.effects.some((e) => e.kind === 'moves' && !t))) return undefined;
  const soon = wallAt(c.w.now + HOUR, c.w.zone), put = (key: SnoozeKey, start: Wall) => { if (start > c.now) to.set(key, { day: start.slice(0, 10) as Day, start }); };
  if (h && onlyRing(c, h)) {
    // It is the reminder that goes. Where none was asked for, or the thing has begun, there is nothing to put off.
    const at = ringsAt(c, h), begins = h.when.start; if (!at || !begins || begins <= c.now) return undefined; if (soon < begins && soon > at) put('hour', soon); if (begins > at) put('start', begins); return to.size ? { h, ...(t ? { t } : {}), to } : undefined;
  }
  const day = h?.when.day ?? t?.due?.day; if (!day || day > c.today) return undefined; const stands = h?.when.start ?? '', next = h && turnAfter(c, h), clock = stands.slice(11), morrow = addDays(c.today, 1);
  if (soon > stands) put('hour', soon); if (soon < wall(c.today, EVENING) && stands < wall(c.today, EVENING)) put('evening', wall(c.today, EVENING)); to.set('tomorrow', { day: morrow, ...(clock ? { start: wall(morrow, clock) } : {}) });
  if (h?.slot) for (const [k, x] of to) if ((next && (x.start ?? x.day) >= next) || (k === 'tomorrow' && c.s.between(morrow, morrow).some((o) => o.thing === h.thing && o.id !== h.id && o.act === 'do'))) to.delete(k);
  return to.size ? { ...(h ? { h } : {}), ...(t ? { t } : {}), to } : undefined;
}
/** The one of a task that has come, before the one that is still to come. */
const nextOpen = (c: Ctx, t: Thing): Happening | undefined => c.s.touching(t.id).filter((h) => h.act === 'do' && h.thing === t.id && h.state === 'planned' && h.when.day < c.today).sort((a, b) => ((a.when.start ?? a.when.day) < (b.when.start ?? b.when.day) ? 1 : -1)).find(() => !nextDay(c, t)) ?? nextDay(c, t);
/** What a page offers under "Snooze". Nothing where it cannot be put off. */
export function snoozeWays(c: Ctx, id: Id, turn?: Id): SnoozeWay[] | undefined {
  const p = places(c, id, turn); if (!p) return undefined;
  return [...[...p.to.keys()].map((key) => ({ key, label: L.snooze[key] })), ...(p.h && onlyRing(c, p.h) ? [] : [{ key: 'another' as const, label: L.snooze.another }])];
}
export function snoozed(c: Ctx, id: Id, key: SnoozeKey, turn?: Id): Done {
  const p = places(c, id, turn), to = p?.to.get(key); if (!p || !to) return { ok: false }; const recs = p.h && to.start ? later(c, p.h, to.start) : moved(c, p.h?.id ?? id, to.day, to.start?.slice(11, 16)), ring = !!p.h && onlyRing(c, p.h), who = ring || !p.h ? undefined : untold(c, [p.h]), ch = c.s.commit(c.w.me, recs); if (!ch.ops.length) return { ok: false };
  const name = p.h ? nameOf(c.s, p.h) : p.t!.name, day = to.day === c.today ? '' : spoken(c.f, to.day, c.today), when = [day, to.start ? c.f.clock(to.start) : ''].filter(Boolean).join(', '); return { ok: true, change: ch.at, line: [ring ? L.snoozedRing(name, when) : L.snoozed(name, when), who !== undefined && L.untold(who)].filter(Boolean).join(' ') };
}
/** On a row of a list, where it is asked for: what has come or comes within the hour, and what is for today without an hour. Anything else is put off on its page. */
export function snoozeRow(c: Ctx, id: Id, turn?: Id): SnoozeWay[] | undefined {
  const p = places(c, id, turn), start = p?.h?.when.start; if (!p || (start && start > wallAt(c.w.now + HOUR, c.w.zone)) || (p.t?.role !== 'task' && p.h && !ringsAt(c, p.h))) return undefined; return snoozeWays(c, id, turn);
}
