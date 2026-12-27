// What the one reader understood about a focus becomes its records, and one line that says what was done (#191, #192). It never sees the sentence: only clock times, minutes and names.
import type { FocusSaid } from '@vidura/assistant';
import { inSentence } from '@vidura/assistant/phrase';
import { addDays, type Clock, type Day, type Id, instant, type Rec, type Wall, wall, wallAt } from '@vidura/core';
import { focusHere, focusName, NO_NAME } from './focus-now.ts';
import { upper } from './format.ts';
import { type FocusAct, focusRecs } from './focus-record.ts';
import type { Ctx } from './views/types.ts';

/** The last time a clock showed this, up to now, and the next time after a moment. */
const last = (c: Ctx, at: Clock): Wall => (wall(c.now.slice(0, 10) as Day, at) <= c.now ? wall(c.now.slice(0, 10) as Day, at) : wall(addDays(c.now.slice(0, 10), -1), at)), next = (from: Wall, at: Clock): Wall => (wall(from.slice(0, 10) as Day, at) > from ? wall(from.slice(0, 10) as Day, at) : wall(addDays(from.slice(0, 10), 1), at));
/** Only a task, a goal or a project is something to work on. Whatever else the sign stands for keeps its name, and hangs on nothing. */
const forWork = (c: Ctx, id: Id | undefined): { thing?: Id } => { const t = c.s.find(id); return t && ['task', 'goal', 'project'].includes(t.role) ? { thing: t.id } : {}; };
/** The little word before a name stands beside it, as with a focus begun on a phone: "The deck" is a deck, and they are on the deck. */
const named = (n: string): { name: string; art?: 'the' | 'your' } => { const m = /^(the|my)\s+(?=\S)/i.exec(n); return m ? { name: n.slice(m[0].length), art: m[1].toLowerCase() === 'the' ? 'the' : 'your' } : { name: n }; };
/** What cannot be is said, and changes nothing. */
const NOT = { begin: 'A focus ends in the hours to come, 16 at the most, so none was begun.', spent: 'Only hours that are over can be written down, 16 at the most.', none: 'No focus is running that this could be about.', short: 'It ran for less than a minute, so nothing is counted.', early: (t: string) => `The focus began at ${t}, so it cannot have ended before that.` };
/** All acts of one sentence, as one change. `other`: they are done with something, and that is not what the focus is on. */
export function focusTold(c: Ctx, all: FocusSaid[], id: () => Id): { recs: Rec[]; line: string; other?: Id } {
  const recs = new Map<Id, Rec>(), lines: string[] = []; let other: Id | undefined;
  for (const x of all) { const did = one(c, x, id, recs); if (did.other) other ??= did.other; for (const r of did.recs ?? []) if (!recs.has(r.id)) recs.set(r.id, r); lines.push(did.line); }
  return { recs: [...recs.values()], line: [...new Set(lines)].join(' '), ...(other && !recs.size ? { other } : {}) };
}
/** `sofar`: what the acts before it write. A focus that they ended stays ended at their hour. */
function one(c: Ctx, x: FocusSaid, id: () => Id, sofar: Map<Id, Rec>): { recs?: Rec[]; line: string; other?: Id } {
  const plus = (w: Wall, n: number): Wall => wallAt(instant(w, c.w.zone) + n, c.w.zone), clock = c.f.clock, on = (n: string, art?: string) => (n && n !== NO_NAME ? ` on ${art ? `${art} ${n}` : inSentence(n)}` : ''), r = focusHere(c), { name, art } = named((x.name ?? '').slice(0, 80)), its = r ? on(focusName(r), r.h.focus?.art) : '';
  if (x.do === 'begin') {
    const from = x.time ? last(c, x.time) : c.now as Wall, until = x.end ? next(from, x.end) : x.minutes ? plus(from, x.minutes) : undefined, act: FocusAct = { do: 'begin', name, ...(art ? { art } : {}), ...forWork(c, x.thing), from, ...(until ? { until } : {}) }, did = until && until <= c.now ? undefined : focusRecs(c, act, id); if (!did) return { line: NOT.begin };
    const before = did.before && !(r && sofar.has(r.h.id)) ? ` ${did.before.name ? upper(did.before.name) : 'The focus before'} ended there, after ${c.f.minutes(did.before.minutes)}.` : ''; return { recs: did.recs, line: `You are ${on(name, art).trim() || 'in focus'} ${until ? `until ${clock(until)}` : `since ${clock(from)}`}.${before}` };
  }
  if (x.do === 'spent') {
    const day = x.day ?? c.today, from = x.time && x.end ? wall(day, x.time) : undefined, minutes = from ? instant(next(from, x.end!), c.w.zone) - instant(from, c.w.zone) : x.minutes; if (!minutes || minutes > 960 || day > c.today || (from && plus(from, minutes) > c.now)) return { line: NOT.spent };
    const did = focusRecs(c, { do: 'spent', name, ...(art ? { art } : {}), ...forWork(c, x.thing), day, ...(from ? { from } : {}), minutes }, id); return did ? { recs: did.recs, line: `${c.f.minutes(minutes)}${on(name, art)}, ${c.f.day(day, { from: c.today })}.` } : { line: NOT.spent };
  }
  const thing = forWork(c, x.thing).thing; if (!r || (thing && r.h.thing && r.h.thing !== thing)) return { line: NOT.none, ...(x.do === 'end' && thing ? { other: thing } : {}) }; const start = wallAt(r.from, c.w.zone);
  if (x.do === 'end') {
    const at = x.time ? last(c, x.time) : c.now as Wall, did = at >= start ? focusRecs(c, { do: 'end', id: r.h.id, at }, id) : undefined; if (!did) return { line: NOT.early(clock(start)) };
    return { recs: did.recs, line: did.minutes ? `${c.f.minutes(did.minutes)}${its || ' of focus'}, ${clock(start)} to ${clock(at)}.` : NOT.short };
  }
  const was = r.until === undefined || r.until < c.w.now ? c.now as Wall : wallAt(r.until, c.w.zone), until = x.end ? next(c.now as Wall, x.end) : x.minutes ? plus(was, x.minutes) : undefined, did = until && focusRecs(c, { do: 'until', id: r.h.id, until }, id);
  return did ? { recs: did.recs, line: `You are ${its.trim() || 'in focus'} until ${clock(until)}.` } : { line: NOT.begin };
}
