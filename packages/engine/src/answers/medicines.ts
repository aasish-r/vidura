// Every medicine of one person on one page: what is taken now, and below it what was taken earlier, with its dates (docs/decisions/255). It counts and lists, and says nothing about whether one is right.
import { type Id } from '@vidura/core';
import { upper } from '../format.ts';
import { L } from '../lines.ts';
import { type Course, datesOf, sinceOf, takenBefore } from '../medicine-past.ts';
import { onRecord, type OnRecord } from '../medicines.ts';
import { warningsFor } from '../must-not.ts';
import type { Med, TrackViews } from '../views/track.ts';
import type { Ctx } from '../views/types.ts';

const P = L.medicinePage;
/** Its name and how much of it, without whose it is: that stands above. */
function parts(name: string, whose: string): { name: string; dose?: string } { const own = [whose, whose.split(' ')[0]].filter(Boolean).flatMap((n) => [`${n}'s `, `${n}’s `]).find((x) => name.startsWith(x)) ?? '', [first, ...dose] = name.slice(own.length).split(', '); return { name: first, ...(dose.length ? { dose: dose.join(', ') } : {}) }; }
const clocks = (c: Ctx, all: string[]): string => all.map((t) => c.f.clock(t)).join(' and ');
/** An earlier stretch under the medicine that it became: the amount where it was another one, its days and its dates. */
const stretch = (c: Ctx, x: Course, now?: string): string => { const { dose } = parts(x.name, x.whoName); return [dose && dose !== now ? dose : '', x.often, datesOf(c, x)].filter(Boolean).join(', '); };
function present(c: Ctx, m: OnRecord, before: Course[]): Med {
  const { name, dose, needed } = m.is, [now, ...later] = m.stages, last = needed ? c.s.touching(m.line).filter((h) => h.state === 'done').map((h) => h.when.day).sort().at(-1) : undefined, from = needed ? undefined : sinceOf(c, m.of), old = before.filter((x) => x.line === m.line), why = m.of.find((t) => t.text)?.text;
  return { id: m.line, name, dose: true, ...(dose ? { amount: dose } : {}), often: needed ? upper(P.needed) : `${upper(now.often)} at ${clocks(c, now.times)}`, since: needed ? last ? P.lastMarked(datesOf(c, { from: last, to: last })) : '' : from ? P.since(datesOf(c, { from, to: from })) : P.sinceUnknown,
    ...(later.length ? { later: later.map((s) => L.rings.later(c.f.day(s.from, { from: c.today }), `${s.often === now.often ? '' : `${s.often} `}at ${clocks(c, s.times)}`)).join(' ') } : m.is.until ? { later: P.until(datesOf(c, { from: m.is.until, to: m.is.until })) } : {}), ...(old.length ? { before: old.map((x) => stretch(c, x, dose)) } : {}), ...(why ? { words: why } : {}), go: { to: 'line', id: m.line } };
}
export function medicinesPage(c: Ctx, about?: Id): TrackViews['medicines']['out'] {
  const me = c.w.me, who = about && about !== me ? about : '', all = onRecord(c), past = takenBefore(c), own = all.filter((m) => m.is.who === who).sort((a, b) => Number(!!a.is.needed) - Number(!!b.is.needed)), over = past.filter((x) => !x.still && x.who === who), lines = [...new Set(over.map((x) => x.line))], person = who ? c.s.find(who)?.name ?? '' : '', mine = c.s.find(me)?.name;
  const earlier = lines.map((id): Med => { const [x, ...rest] = over.filter((y) => y.line === id), { dose } = parts(x.name, x.whoName), { name } = parts(c.s.find(id)?.name ?? x.name, x.whoName), words = [x, ...rest].find((y) => y.words)?.words; return { id, name, dose: true, amount: dose ?? P.noAmount, often: upper(x.often), since: datesOf(c, x), ...(rest.length ? { before: rest.map((y) => stretch(c, y, dose)) } : {}), ...(words ? { words } : {}), go: { to: 'line', id } }; });
  // Each other person behind a tap with their name. Whoever has none is not named.
  const others = who ? [] : [...new Set([...all.map((m) => m.is.who), ...past.map((x) => x.who)])].filter((id): id is Id => !!id).map((id) => ({ id, name: c.s.find(id)?.name ?? '', right: countOf(c, id) })).filter((r) => r.name).sort((a, b) => (a.name < b.name ? -1 : 1)).map((r) => ({ ...r, go: { to: 'medicines' as const, about: r.id } }));
  const warn = warningsFor(c, who || me).map((x) => ({ id: x.id, name: x.text }));
  return { title: who ? P.theirs(person) : P.title, ...(!who && mine ? { name: mine } : {}), now: own.map((m) => present(c, m, past)), earlier, warn, others, ...(c.medicines === 'still' && own.length ? { note: L.medicines.noRing } : {}), ...(own.length || earlier.length ? { foot: P.foot } : { line: who ? P.noneTheirs(person) : P.none }) };
}
/** "3 now, 2 earlier", for the row that leads here. */
export function countOf(c: Ctx, who: Id | ''): string { const now = onRecord(c).filter((m) => m.is.who === who).length, old = new Set(takenBefore(c).filter((x) => !x.still && x.who === who).map((x) => x.line)).size; return P.count(now, old); }
