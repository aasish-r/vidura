// Facts from the phone become records. A source says the same thing again and again, so each fact is compared with what is there:
// what is new is written, what is gone is taken away, and what a person changed by hand is left as they left it.
import { addDays, UNANSWERED, beforeHour, type Day, dayNo, type Effect, type Happening, hourAfter, type Id, isDose, isThing, placeOf, type Rec, type Thing, wallAt } from '@vidura/core';
import { doses, hours } from './agenda.ts';
import { READING, SITES_READ } from './apps.ts';
import { dayOfApps } from './apps-read.ts';
import { PHONE, theirs } from './by-whom.ts';
import { happening, moved, ticked, title } from './commands.ts';
import { inCalendar } from './answers/rows.ts';
import { L } from './lines.ts';
import type { Fact } from './phone.ts';
import { pressedLater, SNOOZES } from './snooze.ts';
import { different, namesAt, same, tabletOf } from './tablets.ts';
import type { Ctx } from './views/types.ts';

type Next = Rec | { id: Id; gone: true };
const DAY = /^\d{4}-\d\d-\d\d$/, LARGEST = 25_000_000;

/** A title that somebody else wrote: an invitation, a file from another app. It is as long as they liked, and here it ends. */
const titled = (s: string): string => s.length > 200 ? `${s.slice(0, 199)}…` : s;
/** Some fifty pages. More than a record can hold would never get in, and nobody would hear of it: so its beginning is kept, and the note says so first. */
const LONGEST_SHARED = 100_000;
/** The kinds of picture that hold nothing but a picture. An SVG can carry a script. */
const PICTURE = /^image\/(?:jpeg|png|webp|gif|heic|heif)$/;
/** What one fact writes. `c` is the life at the moment it happened, `bytes` the shared file. Answers with the id under which those bytes are to be kept. */
export function filed(c: Ctx, f: Fact, bytes?: Uint8Array | null): Id | undefined {
  const at = (ms: number) => wallAt(Math.floor(ms / 60_000), c.w.zone), min = (a: number, b: number) => Math.round((b - a) / 60_000);
  const measured = (id: Id, when: Happening['when'], text: string, effects: Effect[]): Happening => ({ id, act: 'do', by: c.w.me, via: 'measured', state: 'done', text, when, effects });
  const off = (source: string) => c.s.find(`reads:${source}`)?.state === 'dropped';
  switch (f.source) {
    case 'reminder': { const recs = answered(c, f.body.about ?? '', f.body.button, f), next = f.body.button === 'done' && c.bank ? c.bank.tickedToo(c, recs, true).next : recs; if (next.length) c.s.commit(c.w.me, next); return; }
    case 'share': {
      // A stranger's text. It is kept as a note to be read by the person, and no one takes an order from it.
      const base = { id: `in:${f.id}`, by: c.w.me, via: 'read' as const, made: c.now };
      if (f.kind === 'text') { const text = f.body.text.trim(); if (text) c.s.commit(c.w.me, [{ ...base, role: 'note', name: title(text), text: text.length > LONGEST_SHARED ? `${L.sharedSize}\n\n${text.slice(0, LONGEST_SHARED).toWellFormed()}…` : text }]); return; }
      const picture = PICTURE.test(f.body.type);
      if (!bytes) return; const fits = bytes.length > 0 && bytes.length <= LARGEST;
      // A picture stands with the notes, as one that is handed over there does: nothing else in the app shows a picture by itself.
      if (fits && picture) { const note = `${base.id}:note`; c.s.commit(c.w.me, [{ ...base, id: note, role: 'note', name: title(f.body.name.replace(/\.[^.]+$/, '')) || L.aPicture }, { ...base, role: 'file', name: titled(f.body.name), parent: note, file: { type: f.body.type, size: bytes.length } }]); return base.id; }
      c.s.commit(c.w.me, [fits ? { ...base, role: 'file', name: titled(f.body.name), file: { type: f.body.type, size: bytes.length } } : { ...base, ...(picture ? { id: `${base.id}:note` } : {}), role: 'note', name: title(f.body.name), text: L.fileSize }]);
      return fits ? base.id : undefined;
    }
    case 'calendar': {
      // A browser read it from Google. Where a phone brings the calendar it says more, and the same meeting would stand there twice.
      const google = f.body.by === 'google'; if (google && [...c.s.haps()].some((h) => inCalendar(h) && !h.id.startsWith(GOOGLE))) return;
      if (off('calendar')) return; if (google) { const t = c.s.find('reads:calendar'); if (t) c.s.commit(c.w.me, [{ ...t, text: at(f.at) }]); }
      // A phone's reading takes away what a browser had brought: `cal:` begins the name of both.
      replace(c, google ? GOOGLE : 'cal:', at(f.body.from), at(f.body.to), f.body.events.slice(0, MOST_EVENTS).flatMap((e): Happening[] => {
      const base = { act: 'do' as const, by: c.w.me, via: 'read' as const, state: 'planned' as const, give: 'fixed' as const, text: titled(e.title), effects: [] }, of = google ? GOOGLE : e.open ? UNANSWERED : 'cal:';
      if ('from' in e) { const start = at(e.from); return [{ ...base, id: `${of}${e.id}`, when: { day: start.slice(0, 10), start, minutes: min(e.from, e.to) } }]; }
      return DAY.test(e.day) && DAY.test(e.last) ? Array.from({ length: Math.max(0, Math.min(60, dayNo(e.last) - dayNo(e.day))) + 1 }, (_, i) => ({ ...base, id: `${of}${e.id}${i ? `:${i}` : ''}`, when: { day: addDays(e.day, i) } })) : [];
    }), undefined, !!f.body.cut || f.body.events.length > MOST_EVENTS); return; }
    case 'sleep': {
      if (off('health')) return;
      const nights = f.body.nights.map((n) => { const start = at(n.from); return measured(`slept:${start}`, { day: at(n.to).slice(0, 10), start, minutes: min(n.from, n.to) }, 'Slept', [{ thing: 'sleep', kind: 'reads', n: n.asleep, unit: 'min' }]); });
      // One night has one record. What the person said about a night stands.
      const said = (d: Day) => c.s.touching('sleep').some((h) => h.when.day === d && h.state === 'done' && !h.id.startsWith('slept:'));
      replace(c, 'slept:', at(f.body.from), at(f.body.to), nights.filter((h) => !said(h.when.day)), ['sleep', 'Sleep', 'min', 'mean', 'body']); return;
    }
    case 'steps': {
      if (off('health')) return; const today = at(f.at).slice(0, 10), id = lineOf(c, 'steps', 'Steps', 'count', 'mean', 'body');
      // A day that is not over would pull the average down.
      replace(c, 'steps:', at(f.body.from), at(f.body.to), f.body.days.filter((d) => DAY.test(d.day) && d.day < today).map((d) => measured(`steps:${d.day}`, { day: d.day }, 'Steps', [{ thing: id.id, kind: 'reads', n: d.steps, unit: 'count' }])), ['steps', 'Steps', 'count', 'mean', 'body']); return;
    }
    case 'weight': {
      if (off('health')) return; const id = lineOf(c, 'weight', 'Weight', 'g', 'level', 'body');
      replace(c, 'weight:', at(f.body.from), at(f.body.to), f.body.readings.map((r) => { const start = at(r.at); return measured(`weight:${start}`, { day: start.slice(0, 10), start }, 'Weight', [{ thing: id.id, kind: 'reads', n: r.grams, unit: 'g' }]); }), ['weight', 'Weight', 'g', 'level', 'body']); return;
    }
    case 'cycle': {
      if (off('health')) return; const days = f.body.days.filter((d) => DAY.test(d)).sort(), id = lineOf(c, 'cycle', 'Cycle', 'cycle', 'level', 'body');
      // The line keeps the first day of each. A day within ten days of the one before belongs to it, also when that one was written down earlier or said.
      const before = c.s.touching(id.id).filter((h) => h.state === 'done' && !(h.id.startsWith('cycle:') && h.when.day >= at(f.body.from).slice(0, 10))).map((h) => h.when.day);
      const first = days.filter((d, i) => dayNo(d) - dayNo(days[i - 1] ?? '1970-01-01') > 10 && !before.some((b) => Math.abs(dayNo(d) - dayNo(b)) <= 10));
      replace(c, 'cycle:', at(f.body.from), at(f.body.to), first.map((d) => measured(`cycle:${d}`, { day: d }, 'Day one', [{ thing: id.id, kind: 'reads', n: 1, unit: 'cycle' }])), ['cycle', 'Cycle', 'cycle', 'level', 'body']); return;
    }
    case 'exercise': {
      if (off('health')) return; const id = lineOf(c, 'exercise', 'Exercise', 'min', 'mean', 'time');
      replace(c, 'moved:', at(f.body.from), at(f.body.to), f.body.sessions.map((s) => {
        const start = at(s.from), n = min(s.from, s.to), day = start.slice(0, 10), when = { day, start, minutes: n }, text = s.title !== undefined ? titled(s.title) : s.what.charAt(0).toUpperCase() + s.what.slice(1), did: Effect = { thing: id.id, kind: 'reads', n, unit: 'min' };
        // A run that was planned for that day is that run, and not a second one beside it.
        const plan = c.s.between(day, day).find((h) => { const t = c.s.find(h.thing); return h.slot && t?.role === 'rhythm' && !isDose(c.s, h) && (h.state === 'planned' || (h.via === 'measured' && h.when.start === start)) && t.name.toLowerCase().split(/\s+/).some((w) => w.length > 2 && s.what.startsWith(w)); });
        return plan ? { ...plan, via: 'measured' as const, state: 'done' as const, when, effects: [...plan.effects.filter((e) => e.thing !== id.id), did] } : measured(`moved:${start}`, when, text, [did]);
      }), ['exercise', 'Exercise', 'min', 'mean', 'time']); return;
    }
    case 'screen': {
      if (f.kind === 'sites') {
        const b = f.body; if (off('screen') || !DAY.test(b.day) || !/^[\w-]{1,40}$/.test(b.computer)) return;
        // Beside the phone's own readings, because the phone writes all of its day anew each time. A part without a minute is not written: that somebody did not sit there says nothing about their day.
        const mark = `${SITES_READ}${b.computer}:${b.day}:`, { things, readings } = dayOfApps(c, b.day, b.apps, (id, when, effects, spells) => ({ id, act: 'reading', by: c.w.me, via: 'measured', state: 'done', when, effects, ...(spells?.length ? { spells } : {}) }), mark); if (things.length) c.s.commit(PHONE, things); replace(c, mark, b.day, b.day, readings.filter((r) => r.effects.length)); return;
      }
      // Half a day would look like a day with little of it. The phone says when it still knew the whole day.
      if (off('screen') || !f.body.whole || !DAY.test(f.body.day)) return; const day = f.body.day, line = c.s.find('screen');
      // One total for all of it says nothing (#185). Only a line that somebody made of it goes on, and what one had before stays.
      if (line && line.state !== 'dropped' && (line.via === 'said' || line.target)) replace(c, 'screen:', day, day, [measured(`screen:${day}`, { day }, 'Screens', [{ thing: line.id, kind: 'reads', n: f.body.minutes, unit: 'min' }])]);
      if (f.body.apps.some((a) => !a.id || !a.at)) return;   // left behind by an older version, which did not know when
      const { things, readings } = dayOfApps(c, day, f.body.apps, (id, when, effects, spells) => ({ id, act: 'reading', by: c.w.me, via: 'measured', state: 'done', when, effects, ...(spells?.length ? { spells } : {}) }));
      if (things.length) c.s.commit(PHONE, things); replace(c, READING, day, day, readings);
    }
  }
}

type LineOf = [id: Id, name: string, unit: string, shape: 'level' | 'mean', page: 'body' | 'time'];
/** The line a source writes on: the one with that id, or else the one the person has already begun by saying it. */
function lineOf(c: Ctx, ...[id, name, unit, shape, page]: LineOf): Thing {
  const own = c.s.find(id) ?? c.s.things('line').find((t) => !t.with && t.state !== 'dropped' && t.line!.unit === unit && t.name.toLowerCase() === name.toLowerCase());
  return own ?? { id, role: 'line', name, by: c.w.me, via: 'measured', made: c.now, page, line: { unit, shape, kind: page } };
}
/** So many events of a calendar are taken in, the earliest first. */
const MOST_EVENTS = 2000, GOOGLE = 'cal:g:';
/** Everything a source says about a stretch, beside everything it said about it before. `cut`: it said more than was taken in, so what it left out is not known to be gone. */
function replace(c: Ctx, mark: string, from: string, to: string, now: Happening[], line?: LineOf, cut = false): void {
  const [a, b] = [from.slice(0, 10), to.slice(0, 10)], ids = new Set(now.map((h) => h.id)), next: Next[] = [];
  for (const h of now) {
    const old = c.s.get(h.id); if (!old || isThing(old)) { next.push(h); continue; }
    const keep = Object.fromEntries((['when', 'effects', 'text', 'state'] as const).filter((k) => theirs(c, h.id, k)).map((k) => [k, old[k]])); next.push({ ...old, ...h, ...keep });
  }
  // A record begins inside the stretch or it is not this reading's business: the ends of a stretch cut through nights and meetings.
  const inside = (h: Happening) => h.when.start ? h.when.start >= from && h.when.start < to : h.when.day >= a && h.when.day <= b;
  if (!cut) for (const h of c.s.between(a, b)) if (h.id.startsWith(mark) && !ids.has(h.id) && inside(h) && !['when', 'effects', 'text', 'state'].some((k) => theirs(c, h.id, k))) next.push({ id: h.id, gone: true });
  if (!next.length) return;
  const t = line && now.length ? lineOf(c, ...line) : undefined; c.s.commit(PHONE, [...(t && !c.s.find(t.id) ? [t] : []), ...next]);
}

/** A button under a reminder, as if it had been pressed in the app at that minute. "Later" changes nothing: the next ring is on the agenda already. */
function answered(c: Ctx, about: string, button: string, f: Extract<Fact, { source: 'reminder' }>): Rec[] {
  if (SNOOZES.includes(button)) return pressedLater(c, about, button, f.at, f.body.entry, f.body.then, f.body.rang);
  if (button === 'taken') {
    const m = /^dose@(\d{4}-\d\d-\d\d)T\d\d:\d\d(#.+)?$/.exec(about); if (!m) return []; const minute = about.split('#')[0], waits = ({ h }: { h: Happening }) => h.state === 'planned';
    // Pressed on the notice of an hour that the dose has left since: it was taken all the same, and it may not ring again at its new one.
    const there = doses(c, m[1], m[1]).filter((d) => d.about === minute && waits(d)), named = (all: typeof there) => (m[2] ? all.filter((d) => namesAt(c, minute, d.h).includes(about)) : all);
    const one = named(there), hit = one.length ? one : named(doses(c, m[1], addDays(m[1] as Day, 1)).filter((d) => waits(d) && hours(c, d.h).includes(minute))), tablets = different(hit.map((d) => tabletOf(c, d.h)));
    // One press marks one tablet of one person, on whichever devices it was written down. A notice from before each tablet had its own stood for everything of that minute: where that was
    // of two people, nobody knows whose was meant, so nothing is marked and each of them rings by itself.
    if (m[2] ? tablets.length > 1 : new Set(tablets.map((t) => t.key)).size > 1) return [];
    const twins = m[2] ? (one.length ? there : hit).filter((d) => tablets.some((t) => same(t, tabletOf(c, d.h)))) : hit; return twins.flatMap((d) => ticked(c, d.h.id, true));
  }
  // "Still when I am back": the same reminder, with the next hour behind it. That ring is on the phone already, under the id that it gets here.
  if (button === 'still') { const h = happening(c, about) ?? c.s.touching(about).find((x) => x.act === 'do' && x.thing === about && x.state === 'planned'), start = h?.when.start; if (!h || h.state !== 'planned' || !start || !placeOf(h)) return []; const then = hourAfter(start); return moved(c, h.id, then.slice(0, 10), then.slice(11)).map((r) => { if (!('byPlace' in r) || !r.byPlace) return r as Rec; return { ...r, byPlace: { ...r.byPlace, from: beforeHour(start, then) } } as Rec; }); }
  if (button !== 'done') return []; const t = c.s.find(about); return t?.role === 'task' && t.state === 'done' ? [] : ticked(c, about, true);
}
