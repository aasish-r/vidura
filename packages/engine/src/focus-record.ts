// What a focus writes (#191, #144, docs/decisions/222): begun, ended, moved to another end, or told afterwards. Fetched when there is one.
import { addDays, type Clock, type Day, deepOf, type Effect, endFocus, FOCUS_MOST, type Happening, type Id, instant, livedOn, openFocus, type Rec, type Running, span, type Thing, type Wall, wall, wallAt } from '@vidura/core';
import type { Command, Done } from './api.ts';
import { upper } from './format.ts';
import { aroundWhen, F, focusName, focusOffer, LEFT, MORE, NO_NAME } from './focus-now.ts';
import { triedRecs } from './focus-weeks.ts';
import type { Ctx } from './views/types.ts';

const at = (c: Ctx, w: Wall): number => instant(w, c.w.zone), openNow = (c: Ctx): Running[] => openFocus(c.s, c.w.now, c.w.zone);
/** The line that somebody tracks for it, whatever they wrote large. Nobody is given one. */
const deepLine = (c: Ctx): Thing | undefined => [...c.s.things('line')].find((t) => t.line?.unit === 'min' && !t.with && !t.sealed && t.state !== 'dropped' && ['deep work', 'focus'].includes(t.name.trim().toLowerCase()));
/** What it was for: the project or goal itself, or the one its task belongs to. */
function planOf(c: Ctx, id: Id | undefined): Thing | undefined { for (let t = c.s.find(id), n = 0; t && n < 8; t = c.s.find(t.parent), n++) if (t.role === 'goal' || t.role === 'project') return t; return undefined; }
export function effectsOf(c: Ctx, h: Happening, minutes: number): Effect[] {
  const plan = planOf(c, h.thing), line = deepLine(c), deep = deepOf({ ...h, when: { ...h.when, minutes } });
  return [...(plan ? [{ thing: plan.id, kind: 'serves' as const, n: minutes, unit: 'min' }] : []), ...(line && deep ? [{ thing: line.id, kind: 'reads' as const, n: deep, unit: 'min' }] : [])];
}
const ended = (c: Ctx, x: Running, to: number): Happening => endFocus(x, to, c.w.zone, (n) => effectsOf(c, x.h, n));
const dayOf = (c: Ctx, w: Wall) => livedOn(c.w, w);
/** What stood in the day for it at that hour: then the focus stands in its place, and nothing stands twice. */
function blockOf(c: Ctx, thing: Id | undefined, from: number): Id | undefined {
  if (!thing) return undefined; const day = dayOf(c, wallAt(from, c.w.zone)); return c.s.between(day, day).find((h) => { const x = h.act === 'do' && h.thing === thing && h.state === 'planned' && !h.focus ? span(h.when, c.w.zone) : undefined; return !!x && x[0] - 30 <= from && from < x[1]; })?.id;
}
/** What is done with a focus, or a clock that runs. The hours are walls. Whoever understood a sentence, or a button, says which. */
export type FocusAct = { do: 'begin'; name: string; art?: 'the' | 'your'; thing?: Id; from: Wall; until?: Wall } | { do: 'end'; id: Id; at: Wall } | { do: 'until'; id: Id; until: Wall } | { do: 'spent'; name: string; art?: 'the' | 'your'; thing?: Id; day: Day; from?: Wall; minutes: number };
export interface Did { recs: Rec[]; minutes?: number; before?: { name: string; art?: 'the' | 'your'; minutes: number } }
/** The records of one act. Undefined: that focus is over already, or it cannot be. */
export function focusRecs(c: Ctx, x: FocusAct, id: () => Id): Did | undefined {
  const base = (name: string, thing?: Id) => ({ id: id(), act: 'do' as const, by: c.w.me, via: 'said' as const, text: name || NO_NAME, ...(thing ? { thing } : {}) });
  if (x.do === 'begin') {
    const from = at(c, x.from), until = x.until && at(c, x.until), n = until ? until - from : undefined; if (from > c.w.now || (n !== undefined && (n <= 0 || n > FOCUS_MOST))) return undefined;
    // The one before is over at that minute. One that nobody ended for three hours counts nothing, so it is left to its question.
    const runs = openNow(c).findLast((r) => r.is === 'runs' && r.from < from), before = runs && ended(c, runs, from), block = blockOf(c, x.thing, from), h: Happening = { ...base(x.name, x.thing), state: 'planned', when: { day: dayOf(c, x.from), start: x.from, ...(n ? { minutes: n } : {}) }, focus: { ...(block ? { block } : {}), ...(x.art ? { art: x.art } : {}) }, effects: [] };
    return { recs: [...(before ? [before] : []), h], ...(before?.when.minutes && before.state === 'done' ? { before: { name: focusName(runs!), ...(runs!.h.focus?.art ? { art: runs!.h.focus.art } : {}), minutes: before.when.minutes } } : {}) };
  }
  if (x.do === 'spent') { const h: Happening = { ...base(upper(x.name), x.thing), state: 'done', when: { day: x.from ? dayOf(c, x.from) : x.day, ...(x.from ? { start: x.from } : {}), minutes: x.minutes }, effects: [] }; return { recs: [{ ...h, effects: effectsOf(c, h, x.minutes) }] }; }
  const r = openNow(c).find((q) => q.h.id === x.id); if (!r) return undefined;
  if (x.do === 'end') { const h = ended(c, r, Math.min(at(c, x.at), c.w.now)); return { recs: [h], minutes: h.state === 'done' ? h.when.minutes! : 0 }; }
  const n = at(c, x.until) - r.from; return n > 0 && n <= FOCUS_MOST ? { recs: [{ ...r.h, when: { ...r.h.when, minutes: n } }] } : undefined;
}
/** The hour that they gave in its field: the first time after it began that a clock showed it. An hour that has not been yet is refused by its own check. */
function stoppedAt(c: Ctx, r: Running, at: Clock | undefined): Wall | undefined { if (!at || !/^([01]\d|2[0-3]):[0-5]\d$/.test(at)) return undefined; const day = wallAt(r.from, c.w.zone).slice(0, 10), first = instant(wall(day, at), c.w.zone); return first > r.from ? wall(day, at) : wall(addDays(day, 1), at); }
/** The buttons of the card. */
export function focusTapped(c: Ctx, x: Extract<Command, { do: 'focus' }>): Done {
  if (x.how === 'try' || x.how === 'notNow') { const { recs, line } = triedRecs(c, x.id, x.how === 'try'); if (!recs.length) return { ok: false }; return { ok: true, change: c.s.commit(c.w.me, recs).at, ...(line ? { line } : {}) }; }
  if (x.how === 'leave') { c.s.commit(c.w.me, [{ ...(c.s.find(LEFT) ?? { id: LEFT, role: 'service' as const, name: 'focus', by: c.w.me, via: 'worked' as const, made: c.now }), text: x.id }]); return { ok: true }; }
  if (x.how === 'start') { const o = focusOffer(c), t = o?.id === x.id ? undefined : c.s.find(x.id); if (o?.id !== x.id && !(t?.role === 'task' && t.state !== 'done' && t.state !== 'dropped')) return { ok: false };
    // From its own page a task has no end of its own: it runs until they stop. At its hour it ends with its stretch.
    const recs = focusRecs(c, t ? { do: 'begin', name: t.name, thing: t.id, from: c.now as Wall } : { do: 'begin', name: o!.name, thing: o!.thing!, from: c.now as Wall, until: wallAt(o!.until, c.w.zone) }, c.id)?.recs ?? [], ch = recs.length ? c.s.commit(c.w.me, recs) : undefined; return ch ? { ok: true, change: ch.at } : { ok: false }; }
  const r = openNow(c).find((q) => q.h.id === x.id); if (!r) return { ok: false }; const when = x.how === 'stopped' ? stoppedAt(c, r, x.at) : undefined; if (when && instant(when, c.w.zone) > c.w.now) return { ok: false, line: F.notYet }; const w = (n: number) => wallAt(n, c.w.zone), id = r.h.id;
  const recs = x.how === 'still' ? stillOn(c, id) : focusRecs(c, x.how === 'more' ? { do: 'until', id, until: w((r.until ?? c.w.now) + MORE) } : { do: 'end', id, at: x.how === 'stopped' ? stoppedAt(c, r, x.at) ?? w(aroundWhen(c, r)) : w(c.w.now) }, c.id)?.recs ?? [], ch = recs.length ? c.s.commit(c.w.me, recs) : undefined; return ch?.ops.length ? { ok: true, change: ch.at } : { ok: false };
}
/** "Still on it": asked again after as long, and counted by nobody before it is ended. */
export const stillOn = (c: Ctx, id: Id): Rec[] => { const r = openNow(c).find((q) => q.h.id === id); return r ? [{ ...r.h, focus: { ...r.h.focus, still: c.now } }] : []; };
/** Those whose end has come, as they said it or because they began another. Worked out alike on every device, so two that settle it write the same. */
export const settleRecs = (c: Ctx): Rec[] => openNow(c).filter((r) => r.is === 'ended').map((r) => ended(c, r, r.until!));
