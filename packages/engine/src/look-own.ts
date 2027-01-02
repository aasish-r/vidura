// Away for some days: their own things, and what is fixed while they are gone (the drawing "The wedding week"). What the reckoning found stands here as lines and boxes.
// Whether a run goes along to another town nobody can know but them. So it is asked once in its line, it stays until they say so, and what they say is kept with the plan on the thing itself (`afar`), so the next trip knows it.
import { addDays, type Day, giveOf, type Happening, type Id, isDose, isThing, isWork, unanswered, type When } from '@vidura/core';
import { inAskLine } from './ask-line.ts';
import type { LineMaker, LookLine, Seen } from './look-lines.ts';

const day = (w: Pick<When, 'day'>, say: Seen['say']): string => say.day(w.day, true), cap = (x: string): string => x.charAt(0).toUpperCase() + x.slice(1);
const listed = (xs: string[]): string => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : xs[0] ?? '');
/** The days on which they are somewhere else. */
export const awayDays = (l: Seen['l']): Day[] => l.wants.flatMap((w) => (w.away ? (w.at ?? []).map((p) => p.start.slice(0, 10) as Day) : [])).sort();
const byThing = <T extends { thing?: Id; id: Id }>(all: T[]): T[][] => [...Map.groupBy(all, (x) => x.thing ?? x.id).values()];
/** So many lines and so many boxes, and the rest is counted: nobody reads twenty. */
const MOST = 4;

/** What moves, what nobody knows, and the first thing that stays when they are back. */
export const ownLines: LineMaker = ({ c, l, a, say }) => {
  const days = awayDays(l); if (!days.length) return []; const out: LookLine[] = [], asks: LookLine[] = [], theirs = inAskLine({ c, l, a }), seen = new Set<Id>(a.own.flatMap((x) => (theirs.has(x.id) ? [x.thing] : [])));
  const at = (w: When, again: boolean): string => (w.start ? say(again ? 'ownAlways' : 'ownAt', { a: c.f.clock(w.start) }) : ''), rhythm = (id: Id): boolean => c.s.find(id)?.role === 'rhythm', stayKey = (id: Id) => `stay:${id}`, hereKey = (id: Id) => `here:${id}`;
  const afar = (id: Id, v: boolean): Pick<LookLine, 'writes'> => { const t = c.s.find(id); return t && t.afar !== v ? { writes: [{ ...t, afar: v }] } : {}; };
  for (const xs of byThing(a.moved.filter((m) => m.own))) {
    const [x] = xs, id = x.thing!, tos = xs.flatMap((m) => m.to ?? []), said = !!l.said.here?.includes(id); seen.add(id);
    out.push({ id: `own:${id}`, area: 'you', opens: true, name: cap(x.name), from: listed(xs.map((m) => day(m.from, say))), to: tos.length ? listed(tos.map((w) => day(w, say))) : say('out').toLowerCase(), of: [id], ...afar(id, false),
      more: [tos.length < xs.length ? say('ownNoDay') : at(tos[0], rhythm(id) && tos[0].start?.slice(11) === x.from.start?.slice(11)), say('ownNot')].filter(Boolean).join(' '), ways: said ? [{ key: hereKey(id), label: say('ownMove'), on: true }] : [{ key: stayKey(id), label: say('ownCan'), on: false }] });
  }
  for (const xs of byThing(a.own.filter((x) => !theirs.has(x.id)))) {
    const [x] = xs, id = x.thing, tos = xs.flatMap((o) => o.to ?? []), on = listed(xs.map((o) => day(o.from, say))), said = !!l.said.keep?.includes(id); seen.add(id);
    asks.push({ id: `own:${id}`, area: 'you', opens: true, name: cap(x.name), stays: say('stayAt').toLowerCase(), to: on, of: [id], ...(said ? afar(id, true) : {}), more: [at(x.from, rhythm(id)), x.can ? say('ownGoes') : say('ownAsk')].filter(Boolean).join(' '),
      ways: [...(x.can && !said ? [] : [{ key: stayKey(id), label: say('ownCan'), on: said }]), ...(said ? [] : [{ key: hereKey(id), label: tos.length ? say('ownTo', { d: day(tos[0], say) }) : say('leaveOut'), on: false }])] });
  }
  const last = days.at(-1)!, next = c.s.between(addDays(last, 1), addDays(last, 2)).filter((h) => h.act === 'do' && h.state === 'planned' && !!h.when.start && !isDose(c.s, h) && !unanswered(h) && !isWork(c.s.find(h.thing)) && !h.job && !seen.has(h.thing ?? h.id) && !['hold', 'squeeze'].includes(giveOf(c.s, h)) && !c.s.find(h.thing)?.serves && !c.s.find(h.thing)?.sameDay && !a.moved.some((m) => m.id === h.id) && !a.clash.some((m) => m.id === h.id));
  const back = next.find((h) => giveOf(c.s, h) === 'fixed') ?? next.find((h) => !!(h.about ?? c.s.find(h.thing)?.about)) ?? next[0], room = Math.max(0, MOST - out.length), rest = asks.length - room;
  return [...out, ...asks.slice(0, room), ...(rest > 0 ? [{ id: 'own-more', area: 'you' as const, name: say('ownMore', { n: String(rest) }) }] : []),
    ...(back ? [{ id: `back:${back.id}`, area: 'you' as const, name: cap(back.text ?? c.s.find(back.thing)?.name ?? ''), stays: say('stayAt').toLowerCase(), to: day(back.when, say), of: [back.thing ?? back.id], more: `${at(back.when, false)} ${say('ownBack', { d: say.day(last) })}` }] : [])];
};

/** What is fixed while they are gone is theirs to decide: it stays and they take part on the way, or it is left out. Until they say, it stays. */
export const fixedLines: LineMaker = ({ c, l, a, say }) => {
  if (!awayDays(l).length) return []; const on = new Set(a.joined.map((x) => x.id)), off = new Set(a.dropped.map((x) => x.id)), rec = (id: Id): Happening | undefined => { const h = c.s.get(id); return h && !isThing(h) ? h : undefined; };
  // One that comes on each of the days is one question.
  const theirs = inAskLine({ c, l, a }), all = [...a.clash.filter((x) => !theirs.has(x.id)), ...a.joined, ...a.dropped].sort((x, y) => ((x.at.start ?? x.at.day) < (y.at.start ?? y.at.day) ? -1 : 1)), groups = [...Map.groupBy(all, (x) => x.name.toLowerCase()).values()];
  const made = groups.slice(0, MOST).map((xs): LookLine => {
    const ids = xs.map((x) => x.id), h = rec(ids[0]), t = c.s.find(h?.thing ?? ids[0].split('@')[0]), work = isWork(t) || !!h?.job || (!t && !h?.about && xs.every((x) => inHours(c, x.at))), joins = ids.every((x) => on.has(x)), out = ids.every((x) => off.has(x)), d = xs.length > 1 ? listed(xs.map((x) => day(x.at, say))) : [day(xs[0].at, say), xs[0].at.start && c.f.clock(xs[0].at.start)].filter(Boolean).join(', '), x = cap(xs[0].name);
    return { id: `fixed:${ids[0]}`, area: work ? 'work' : 'you', name: x, ask: say(joins ? (work ? 'fixJoined' : 'fixStays') : out ? 'fixOut' : 'fixAsk', { x, d }), of: [...ids, ...(t ? [t.id] : [])], opens: true, ways: [{ key: `join:${ids.join('|')}`, label: say(work ? 'joinOn' : 'fixStay'), on: joins }, { key: `out:${ids.join('|')}`, label: say('leaveOut'), on: out }] };
  });
  return [...made, ...(groups.length > MOST ? [{ id: 'fixed-more', area: 'you' as const, name: say('fixMore', { n: String(groups.length - MOST) }) }] : [])];
};
const mins = (x: string): number => +x.slice(11, 13) * 60 + +x.slice(14, 16);
const inHours = (c: Seen['c'], w: When): boolean => !!w.start && c.s.hoursOf(w.day).some((h) => !!h.when.start && mins(h.when.start) <= mins(w.start!) && mins(w.start!) < mins(h.when.start) + (h.when.minutes ?? 0));
