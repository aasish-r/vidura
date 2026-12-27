// What the records know of a lab: its values, its lines, and what goes with a paper. A file of its own, because taking a paper back needs it at every opening, and the pages that show a value (lab.ts), with all their texts, come after the first day (decision 156).
import { type Happening, type Id, isThing, type LabValue, type Thing } from '@vidura/core';
import type { Ctx } from '../views/types.ts';

export type Value = Happening & { lab: LabValue };
/** The page of a whole report has the address of its paper. */
export const isValue = (r: unknown): r is Value => !!r && typeof r === 'object' && 'lab' in r && !!(r as Value).lab;
/** The values of a paper, in the order in which they stand there as far as the records know it. */
export const valuesOf = (c: Ctx, paper: Id): Value[] => c.s.witnessedBy(paper).filter((r) => !isThing(r) && isValue(r) && r.state === 'done') as Value[];
/** Everything that was ever read of a line, the newest first. */
export const valuesOn = (c: Ctx, line: Id): Value[] => (c.s.touching(line).filter((h) => isValue(h) && h.state === 'done') as Value[]).sort((a, b) => (a.when.day < b.when.day ? 1 : a.when.day > b.when.day ? -1 : a.id < b.id ? 1 : -1));
export const isLabLine = (t: Thing): boolean => t.decimals !== undefined;
/** What belongs to a paper and goes with it: its values, and a line on which nothing else ever stood. */
export function goesWithPaper(c: Ctx, paper: Id): Id[] {
  const mine = valuesOf(c, paper), ids = new Set(mine.map((h) => h.id)), lines = new Set(mine.flatMap((h) => h.effects.map((e) => e.thing)));
  return [...ids, ...[...lines].filter((l) => { const t = c.s.find(l); return !!t && isLabLine(t) && c.s.touching(l).every((h) => ids.has(h.id)); })];
}
