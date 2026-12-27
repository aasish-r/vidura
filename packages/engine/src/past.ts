// Bringing in the past, and taking it out again (#186). A phone knows the last thirty days of one's body before Vidura was there; each page asks for its own past once.
// "Take out" removes what the source brought and leaves what the person said or changed. It switches the source off in the same change, or the next reading would bring it all back, and one Undo brings both back.
import { goesBy, type Happening, type Id, type Rec, type Source, type Thing } from '@vidura/core';
import { isApp } from './apps.ts';
import { theirs } from './by-whom.ts';
import { shortDate } from './answers/drawing.ts';
import type { Ctx } from './views/types.ts';

export type PastOf = 'health' | 'screen';
const MARK: Record<PastOf, RegExp> = { health: /^(?:slept|steps|weight|cycle|moved):/, screen: /^(?:apps|screen):/ }, FIELDS = ['when', 'effects', 'text', 'state'] as const;
/** A run that was planned, and that the phone saw being run. */
const seenRun = (c: Ctx, h: Happening): boolean => !!h.slot && h.via === 'measured' && h.state === 'done' && !theirs(c, h.id, 'state') && h.effects.some((e) => goesBy(e.thing, 'exercise'));
export const brought = (c: Ctx, of: PastOf): Happening[] => [...c.s.haps()].filter((h) => !h.gone && h.via === 'measured' && (MARK[of].test(h.id) || (of === 'health' && seenRun(c, h))));
/** From when to when it is, for the line under it. */
export function pastSpan(c: Ctx, of: PastOf): { from: string; to: string } | undefined {
  const days = brought(c, of).map((h) => h.when.day).sort(), a = days[0], b = days.at(-1); return a && b ? { from: shortDate(c, a), to: shortDate(c, b) } : undefined;
}
/** A paper that was handed over, and no mail: a payment app writes both. */
export const byPaper = (s: Source): boolean => (s.as === 'statement' || s.as === 'app') && !s.id.startsWith('mail:');
/** How many statements payments stand in, and from when to when. */
export function paperSpan(c: Ctx): { n: number; from: string; to: string } | undefined {
  const all = [...c.s.haps()].filter((h) => h.act === 'do' && h.from?.some(byPaper)), days = all.map((h) => h.when.day).sort(); return days[0] ? { n: new Set(all.flatMap((h) => h.from!.filter(byPaper).map((s) => s.id))).size, from: shortDate(c, days[0]), to: shortDate(c, days.at(-1)!) } : undefined;
}
/** From when to when payments stand here that a bank's mail told of. */
export function mailSpan(c: Ctx): { from: string; to: string } | undefined {
  const days = [...c.s.haps()].filter((h) => h.act === 'do' && h.state === 'done' && h.from?.some((s) => s.id.startsWith('mail:'))).map((h) => h.when.day).sort(); return days[0] ? { from: shortDate(c, days[0]), to: shortDate(c, days.at(-1)!) } : undefined;
}
type Next = Rec | { id: Id; gone: true };
export function takenOut(c: Ctx, of: PastOf): Next[] {
  const all = brought(c, of), next: Next[] = [], left = new Set<Id>(), lines = new Set(all.flatMap((h) => h.effects.map((e) => e.thing)));
  for (const h of all) {
    if (FIELDS.some((f) => theirs(c, h.id, f))) { left.add(h.id); continue; }
    next.push({ id: h.id, gone: true });   // a run that was planned stands there again as its rule has it
  }
  const goes = new Set(next.map((r) => r.id));
  // A line that the source made and that holds nothing any more goes too. One that they asked for, or gave a target, stays. An app whose word they said keeps it.
  for (const id of lines) { const t = c.s.find(id); if (!t || t.via !== 'measured' || t.target || (isApp(t) ? !t.guessed?.includes('parent') : theirs(c, id, 'name')) || c.s.touching(id).some((h) => !goes.has(h.id) || left.has(h.id))) continue; next.push({ id, gone: true }); }
  const on = c.s.find(`reads:${of}`); if (on) next.push({ ...on, state: 'dropped' } as Thing); return next;
}
