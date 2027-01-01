// Bringing in the past, and taking it out again (#186). A phone knows the last thirty days of one's body before Vidura was there; each page asks for its own past once.
// "Take out" removes what the source brought and leaves what the person said or changed. It switches the source off in the same change, or the next reading would bring it all back, and one Undo brings both back.
import { goesBy, type Happening, type Id, type Rec, type Source, type Thing } from '@vidura/core';
import { theirs } from './by-whom.ts';
import { shortDate } from './answers/drawing.ts';
import type { Ctx } from './views/types.ts';

const MARK = /^(?:slept|steps|weight|cycle|moved):/, FIELDS = ['when', 'effects', 'text', 'state'] as const;
/** A run that was planned, and that the phone saw being run. */
const seenRun = (c: Ctx, h: Happening): boolean => !!h.slot && h.via === 'measured' && h.state === 'done' && !theirs(c, h.id, 'state') && h.effects.some((e) => goesBy(e.thing, 'exercise'));
export const brought = (c: Ctx): Happening[] => [...c.s.haps()].filter((h) => !h.gone && h.via === 'measured' && (MARK.test(h.id) || seenRun(c, h)));
/** From when to when it is, for its row under "What Vidura reads". */
export function pastSpan(c: Ctx): { from: string; to: string } | undefined {
  const days = brought(c).map((h) => h.when.day).sort(), a = days[0], b = days.at(-1); return a && b ? { from: shortDate(c, a), to: shortDate(c, b) } : undefined;
}
/** A paper that was handed over, and no mail: a payment app writes both. */
export const byPaper = (s: Source): boolean => (s.as === 'statement' || s.as === 'app') && !s.id.startsWith('mail:');
/** The days of what was paid. Only where nothing was, those of a bill that is to come, or of a balance: that can be taken out too. */
const daysOf = (all: Happening[]) => { const paid = all.filter((h) => h.act === 'do' && h.state === 'done'); return (paid.length ? paid : all).map((h) => h.when.day).sort(); };
/** How many statements payments stand in, and from when to when. */
export function paperSpan(c: Ctx): { n: number; from: string; to: string } | undefined {
  const all = [...c.s.haps()].filter((h) => !h.gone && h.from?.some(byPaper)), days = daysOf(all); return days[0] ? { n: new Set(all.flatMap((h) => h.from!.filter(byPaper).map((s) => s.id))).size, from: shortDate(c, days[0]), to: shortDate(c, days.at(-1)!) } : undefined;
}
/** From when to when payments stand here that a bank's mail told of. */
export function mailSpan(c: Ctx): { from: string; to: string } | undefined {
  const days = daysOf([...c.s.haps()].filter((h) => !h.gone && h.from?.some((s) => s.id.startsWith('mail:')))); return days[0] ? { from: shortDate(c, days[0]), to: shortDate(c, days.at(-1)!) } : undefined;
}
type Next = Rec | { id: Id; gone: true };
export function takenOut(c: Ctx): Next[] {
  const all = brought(c), next: Next[] = [], left = new Set<Id>(), lines = new Set(all.flatMap((h) => h.effects.map((e) => e.thing)));
  for (const h of all) {
    if (FIELDS.some((f) => theirs(c, h.id, f))) { left.add(h.id); continue; }
    next.push({ id: h.id, gone: true });   // a run that was planned stands there again as its rule has it
  }
  const goes = new Set(next.map((r) => r.id));
  // A line that the source made and that holds nothing any more goes too. One that they asked for, or gave a target, stays.
  for (const id of lines) { const t = c.s.find(id); if (!t || t.via !== 'measured' || t.target || theirs(c, id, 'name') || c.s.touching(id).some((h) => !goes.has(h.id) || left.has(h.id))) continue; next.push({ id, gone: true }); }
  const on = c.s.find('reads:health'); if (on) next.push({ ...on, state: 'dropped' } as Thing); return next;
}
