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
  // What was taken back stands in the history still, under the paper as it was then.
  const undone = [...c.s.history].flatMap(([, x]) => { const all = x.ops.map((o) => o.id), files = all.filter((id) => id.startsWith('file:')); return all.includes(paper) && files.length ? all.filter((id) => id !== paper && (files.includes(id) || files.some((f) => id.startsWith(`lab:${f.slice(5)}:`))) && !c.s.get(id)) : []; });
  return [...new Set(undone), ...ids, ...[...lines].filter((l) => { const t = c.s.find(l); return !!t && isLabLine(t) && c.s.touching(l).every((h) => ids.has(h.id)); })];
}
/** What a lab measured in somebody goes with them: the values, their lines, and the papers they were read from. */
export function goesWithPerson(c: Ctx, person: Id): Id[] {
  const papers = c.s.things('file').filter((t) => t.about === person && valuesOf(c, t.id).length).map((t) => t.id), lines = c.s.things('line').filter((t) => t.about === person && isLabLine(t)).map((t) => t.id), values = [...c.s.haps()].filter((h) => h.about === person && isValue(h)).map((h) => h.id);
  const undone = [...c.s.history].flatMap(([, x]) => (x.ops.some((o) => o.id === person) ? x.ops.map((o) => o.id).filter((id) => /^(?:lab|file):/.test(id) && !c.s.get(id)) : [])); return [...new Set([...papers, ...papers.flatMap((p) => goesWithPaper(c, p)), ...lines, ...values, ...undone])];
}
