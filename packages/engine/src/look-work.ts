// The work that a choice moves, as lines of a look ahead: when something promised is ready then, and where it goes that nobody waits for.
import { type Day, dayNo, type Gone, type Id, isWork, type Thing } from '@vidura/core';
import { DOES } from './ahead-lines.ts';
import { inSentence } from './answers/rows.ts';
import { happening } from './commands.ts';
import type { LookLine, Seen } from './look-lines.ts';

/** As the reckoning has it: what bears the word, and what needs their whole mind. */
export const forWork = (t: Thing | undefined): boolean => isWork(t) || !!t?.concentrate;

const last = (xs: (Day | undefined)[]): Day | undefined => xs.filter((x): x is Day => !!x).sort().at(-1);
export function workLines({ c, l, a, say }: Seen): LookLine[] {
  const thing = (id: Id): Thing | undefined => c.s.find(happening(c, id)?.thing), short = (d: Day) => say.day(d, true), groups = new Map<Id, { t?: Thing; name: string; all: Gone[] }>(), lines: LookLine[] = [];
  for (const m of a.moved) { const t = thing(m.id); if (!forWork(t)) continue; const g = groups.get(t?.id ?? m.id) ?? { ...(t ? { t } : {}), name: m.name, all: [] }; g.all.push(m); groups.set(t?.id ?? m.id, g); }
  const away = new Set(l.wants.flatMap((w) => (w.off ? (w.at ?? []).map((p) => p.start.slice(0, 10)) : []))), all = [...groups.values()], promised = all.filter((g) => g.all.some((m) => m.promised)), loose = all.filter((g) => !promised.includes(g)), ids = (g: (typeof all)[number]): Id[] => [...(g.t ? [g.t.id] : []), ...g.all.map((m) => m.id)];
  const days = (xs: Day[]): string => { const w = [...new Set(xs)].sort().map((d) => say.day(d).replace(/ .*$/, '')); return w.length > 1 ? `${w.slice(0, -1).join(', ')} and ${w.at(-1)}` : w[0] ?? ''; }, sum = (g: (typeof all)[number]) => g.all.reduce((n, m) => n + (m.from.minutes ?? 0), 0);
  for (const g of promised) {
    // All that is planned of it, and not only what moves: the day it is ready is the day of its last piece. What comes forward goes as a whole, and the pieces it had on the days away say from where.
    const planned = g.t ? c.s.touching(g.t.id).filter((h) => h.act === 'do' && h.thing === g.t!.id && h.state === 'planned') : [], ahead = g.all.find((m) => m.forward), gone = planned.filter((h) => away.has(h.when.day)), froms = ahead ? gone.map((h) => h.when.day) : g.all.map((m) => m.from.day), tos = g.all.flatMap((m) => m.forward?.pieces.map((p) => p.start.slice(0, 10) as Day) ?? [m.to?.day, m.also?.day]).filter((d): d is Day => !!d);
    const stay = planned.filter((h) => !(ahead ? gone : g.all).some((m) => m.id === h.id)).map((h) => h.when.day), lost = g.all.some((m) => !m.to), was = last([...stay, ...froms, ...g.all.map((m) => m.from.day)])!, now = last([...stay, ...tos]), due = g.all.find((m) => m.promised)!.promised!, late = now && now > due ? dayNo(now) - dayNo(due) : 0, long = g.t?.minutes ?? 0, n = ahead?.forward?.minutes ?? sum(g);
    const name = DOES.test(g.name) ? `“${g.name}”` : inSentence(g.name);
    lines.push({ id: `work:${g.t?.id ?? g.all[0].id}`, area: 'work', name: g.name, ...(was === now && !lost ? { stays: say('readyStill').toLowerCase(), to: short(now!) } : { from: short(was), to: lost || !now ? say('nowhere').toLowerCase() : short(now) }), ...(late || lost ? { cost: true as const } : now! < was ? { says: say(now === c.today ? 'readyToday' : 'hasToBe', { x: name, d: say.day(now!) }) } : {}), of: ids(g),
      more: [long > n ? say('inAll', { n: say.hours(long) }) : '', n && tos.length ? say('hoursGo', { n: say.hours(n), a: days(froms), b: days(tos) }) : '', lost ? say('homeless', { x: g.name, d: say.day(due) }) : late ? say('breaks', { x: g.name, d: say.day(now!), n: say.days(late) }) : say('promisedFor', { d: say.day(due) })].filter(Boolean).join(' ') });
  }
  // Two or more that nobody waits for are one line beside a promise. A tap names each.
  const to = (g: (typeof all)[number]): string => { const d = last(g.all.flatMap((m) => [m.to?.day, m.also?.day])); return d ? short(d) : say('out').toLowerCase(); }, told = (g: (typeof all)[number]) => say('itsDay', { x: g.name, d: days(g.all.map((m) => m.from.day)) });
  if (loose.length > 3 || (loose.length > 1 && promised.length)) { const n = loose.reduce((m, g) => m + sum(g), 0); lines.push({ id: 'work:rest', area: 'work', name: say(promised.length ? 'otherTasks' : 'someTasks', { n: say.count(loose.length) }), to: [...new Set(loose.map(to))].join(', '), of: loose.flatMap(ids), more: [...loose.map(told), say('nobodyWaitsAll'), n ? `${say.hours(n).replace(/^\p{Ll}/u, (x) => x.toUpperCase())}.` : ''].filter(Boolean).join(' ') }); }
  else for (const g of loose) { const d = last(g.all.map((m) => m.from.day))!, n = sum(g); lines.push({ id: `work:${g.t?.id ?? g.all[0].id}`, area: 'work', name: g.name, from: short(d), to: to(g), of: ids(g), more: [n ? `${say.hours(n).replace(/^\p{Ll}/u, (x) => x.toUpperCase())}.` : '', say('nobodyWaits')].filter(Boolean).join(' ') }); }
  return lines;
}
