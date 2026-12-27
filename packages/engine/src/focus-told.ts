// What the one reader understood about a focus becomes its records, and one line that says what was done (#191, #192). It never sees the sentence: only clock times, minutes and names.
import type { FocusSaid } from '@vidura/assistant';
import { inSentence } from '@vidura/assistant/phrase';
import { addDays, type Clock, type Day, type Id, instant, type Rec, type Wall, wall, wallAt } from '@vidura/core';
import { focusHere, focusName, NO_NAME } from './focus-now.ts';
import { type FocusAct, focusRecs } from './focus-record.ts';
import type { Ctx } from './views/types.ts';

/** The last time a clock showed this, up to now, and the next time after a moment. */
const last = (c: Ctx, at: Clock): Wall => (wall(c.now.slice(0, 10) as Day, at) <= c.now ? wall(c.now.slice(0, 10) as Day, at) : wall(addDays(c.now.slice(0, 10), -1), at)), next = (from: Wall, at: Clock): Wall => (wall(from.slice(0, 10) as Day, at) > from ? wall(from.slice(0, 10) as Day, at) : wall(addDays(from.slice(0, 10), 1), at));
/** Only a task, a goal or a project is something to work on. Whatever else the sign stands for keeps its name, and hangs on nothing. */
const forWork = (c: Ctx, id: Id | undefined): { thing?: Id } => { const t = c.s.find(id); return t && ['task', 'goal', 'project'].includes(t.role) ? { thing: t.id } : {}; };
export function focusTold(c: Ctx, x: FocusSaid, id: () => Id): { recs: Rec[]; line: string } | undefined {
  const plus = (w: Wall, n: number): Wall => wallAt(instant(w, c.w.zone) + n, c.w.zone), clock = c.f.clock, on = (n: string) => (n && n !== NO_NAME ? ` on ${inSentence(n)}` : ''), r = focusHere(c), name = (x.name ?? '').slice(0, 80);
  if (x.do === 'begin') {
    const from = x.time ? last(c, x.time) : c.now as Wall, until = x.end ? next(from, x.end) : x.minutes ? plus(from, x.minutes) : undefined, act: FocusAct = { do: 'begin', name, ...forWork(c, x.thing), from, ...(until ? { until } : {}) }, did = until && until <= c.now ? undefined : focusRecs(c, act, id); if (!did) return undefined;
    return { recs: did.recs, line: `You are ${on(name).trim() || 'in focus'} ${until ? `until ${clock(until)}` : `since ${clock(from)}`}.${did.before ? ` ${did.before.name || 'The focus before'} ended there, after ${c.f.minutes(did.before.minutes)}.` : ''}` };
  }
  if (x.do === 'spent') {
    const day = x.day ?? c.today, from = x.time && x.end ? wall(day, x.time) : undefined, minutes = from ? instant(next(from, x.end!), c.w.zone) - instant(from, c.w.zone) : x.minutes; if (!minutes || minutes > 960 || day > c.today || (from && plus(from, minutes) > c.now)) return undefined;
    const did = focusRecs(c, { do: 'spent', name, ...forWork(c, x.thing), day, ...(from ? { from } : {}), minutes }, id); return did && { recs: did.recs, line: `${c.f.minutes(minutes)}${on(name)}, ${c.f.day(day, { from: c.today })}.` };
  }
  if (!r) return undefined; const its = focusName(r), start = wallAt(r.from, c.w.zone);
  if (x.do === 'end') { const at = x.time ? last(c, x.time) : c.now as Wall; if (at <= start) return undefined; const did = focusRecs(c, { do: 'end', id: r.h.id, at }, id); return did && { recs: did.recs, line: `${c.f.minutes(did.minutes ?? 0)}${on(its) || ' of focus'}, ${clock(start)} to ${clock(at)}.` }; }
  const was = r.until === undefined || r.until < c.w.now ? c.now as Wall : wallAt(r.until, c.w.zone), until = x.end ? next(c.now as Wall, x.end) : x.minutes ? plus(was, x.minutes) : undefined, did = until && focusRecs(c, { do: 'until', id: r.h.id, until }, id);
  return did ? { recs: did.recs, line: `You are ${on(its).trim() || 'in focus'} until ${clock(until)}.` } : undefined;
}
