// The values of a lab on the pages: what they are, on which day, and the lab's own range beside them. Nothing here says what a value means, and no word or colour of it judges one.
import { addDays, type Day, type Happening, type Id, isThing, type LabValue, type Thing } from '@vidura/core';
import type { Row } from '../api.ts';
import { spoken, upper } from '../format.ts';
import { P } from '../further-lines.ts';
import type { Card } from '../views/track.ts';
import type { Ctx } from '../views/types.ts';
import { draw, long } from './drawing.ts';

type Value = Happening & { lab: LabValue };
/** The page of a whole report has the address of its paper. */
export const isValue = (r: unknown): r is Value => !!r && typeof r === 'object' && 'lab' in r && !!(r as Value).lab;
/** Labs write "13.0 - 17.0". Said, it is "13.0 to 17.0". */
export const plainRange = (s: string): string => s.replace(/^([\d.,]+)\s*[-–—−]\s*([\d.,]+)$/, '$1 to $2').replace(/^<\s*(?=\d)/, 'below ').replace(/^>\s*(?=\d)/, 'above ');
/** A value as it is read out: "11.2 g/dL", "<0.01 µIU/mL", "Non-reactive". */
export function labFigure(c: Ctx, r: { n?: number; word?: string; unit?: string }): string { return r.word !== undefined ? [r.word, r.unit].filter(Boolean).join(' ') : c.f.amount(r.n ?? 0, r.unit ?? '', { decimals: 6 }); }
export const figureOf = (c: Ctx, h: Value): string => { const e = h.effects.find((x) => x.n !== undefined); return h.lab.word !== undefined || !e ? labFigure(c, h.lab) : c.f.amount(e.n!, e.unit ?? '', { decimals: h.lab.decimals }); };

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
const paperOf = (c: Ctx, h: Value): Thing | undefined => c.s.find(h.from?.find((x) => x.as === 'lab')?.id);
export const whoseIt = (c: Ctx, t: { about?: Id }): string | undefined => (t.about && t.about !== c.w.me ? c.s.find(t.about)?.name : undefined);
const range = (h: Value): string | undefined => (h.lab.range ? P.lab.range(plainRange(h.lab.range)) : undefined);

const valueRow = (c: Ctx, h: Value): Row => { const line = h.effects[0]?.thing, note = [h.lab.crit ? P.lab.marked : '', range(h)].filter(Boolean).join('. '); return { id: h.id, name: h.lab.name, right: figureOf(c, h), ...(note ? { note } : {}), ...(line && c.s.find(line) ? { go: { to: 'line', id: line } } : {}) }; };

/** One report on its own page. The same page as a line: a title, a sentence, and rows. */
export function reportPage(c: Ctx, paper: Thing) {
  const all = valuesOf(c, paper.id), h = all[0], who = whoseIt(c, paper); if (!h) return undefined;
  const rows = all.map((x) => ({ x, row: valueRow(c, x) })).sort((a, b) => Number(!!b.x.lab.crit) - Number(!!a.x.lab.crit)).map((x) => x.row), crit = all.some((x) => x.lab.crit);
  return { title: who ? P.lab.of(who) : P.lab.paper, parent: { name: P.healthRecord, go: { to: 'health' as const } }, text: [crit ? P.lab.call : '', `${upper(long(c, h.when.day))}${h.lab.dated ? P.lab.dayOfReport : ''}. ${P.lab.values(all.length)}. ${P.lab.printedRange}`].filter(Boolean).join(' '), list: [], values: rows, open: { id: paper.id, name: P.lab.open } };
}
/** How far back a line of a lab is shown: from its first value, with a little room. Reports come once or twice a year. */
const over = (c: Ctx, first: Day) => { const from = addDays(first, -20); return { from: from < addDays(c.today, -40) ? from : addDays(c.today, -40), to: addDays(c.today, 14) }; };
/** The line of one test on its own page: the value and its day, the lab's range as a band, and every value with the range that stood beside it that day. */
export function labLine(c: Ctx, t: Thing) {
  const all = valuesOn(c, t.id), h = all[0]; if (!h) return { title: t.name, text: P.noneYet, list: [] };
  const drawing = drawn(c, t, all, all.at(-1)!.when.day), when = (x: Value) => c.f.day(x.when.day, { from: c.today }), papers = [...new Map(all.flatMap((x) => { const p = paperOf(c, x); return p ? [[p.id, x] as const] : []; }))];
  return {
    title: t.name, text: [`${figureOf(c, h)}, ${spoken(c.f, h.when.day, c.today)}.`, h.lab.range ? P.lab.rangeIs(plainRange(h.lab.range)) : ''].filter(Boolean).join(' '), ...(drawing ? { drawing } : {}), list: [],
    values: all.slice(0, 40).map((x) => ({ id: x.id, name: when(x), right: figureOf(c, x), ...(range(x) ? { note: range(x)! } : {}) })), ...(papers.length ? { links: papers.slice(0, 6).map(([id, x]) => ({ id, name: `${P.lab.paper}, ${long(c, x.when.day)}`, go: { to: 'line' as const, id } })) } : {}),
  };
}
function drawn(c: Ctx, t: Thing, all: Value[], first: Day) {
  if (new Set(all.filter((x) => x.effects.length).map((x) => x.when.day)).size < 2) return undefined; const { lo, hi, range } = all[0].lab;
  return draw(c, t, over(c, first), { per: 'day', ...(lo !== undefined || hi !== undefined ? { band: { lo, hi, text: P.lab.bandIs(plainRange(range ?? '')) } } : {}) });
}
/** Body: the newest report, what of it stands outside the lab's own range, and what has moved since the one before. One value is a figure. A line needs two. */
export function labCards(c: Ctx, lines: Thing[]): { cards: Card[]; row?: Row } | undefined {
  const own = lines.filter(isLabLine).map((t) => ({ t, all: valuesOn(c, t.id) })).filter((x) => x.all.length), papers = c.s.things('file').filter((p) => p.page === 'body' && p.state !== 'dropped' && !p.with).map((p) => ({ p, all: valuesOf(c, p.id) })).filter((x) => x.all.length).sort((a, b) => (a.all[0].when.day < b.all[0].when.day ? 1 : a.all[0].when.day > b.all[0].when.day ? -1 : a.p.id < b.p.id ? 1 : -1)), last = papers[0]; if (!own.length && !last) return undefined;
  const moved = own.filter((x) => new Set(x.all.map((h) => h.effects[0]?.n)).size > 1), first = (x: (typeof own)[number]) => Number(!!x.all[0].lab.out), said = own.filter((x) => x.t.via === 'said');
  const wide = moved.map((x) => x.all.at(-1)!.when.day).sort()[0], lanes = [...moved].sort((a, b) => first(b) - first(a) || (a.all[0].when.day < b.all[0].when.day ? 1 : -1) || (a.t.id < b.t.id ? -1 : 1)).slice(0, 4), shown = new Set(lanes.map((x) => x.t.id));
  const beside = own.filter((x) => !shown.has(x.t.id) && (x.all[0].lab.crit || (x.all[0].lab.out && x.all[0].when.day === last?.all[0].when.day) || said.includes(x))).sort((a, b) => Number(!!b.all[0].lab.crit) - Number(!!a.all[0].lab.crit)).slice(0, 5);
  const card = (x: (typeof own)[number], line: boolean): Card => { const h = x.all[0], drawing = line ? drawn(c, x.t, x.all, wide) : undefined; return { id: x.t.id, name: x.t.name, value: figureOf(c, h), note: [spoken(c.f, h.when.day, c.today), h.lab.crit ? P.lab.marked : '', range(h)].filter(Boolean).join(', '), go: { to: 'line', id: x.t.id }, ...(drawing ? { drawing } : {}) }; };
  return { cards: [...lanes.map((x) => card(x, true)), ...beside.map((x) => card(x, false))], ...(last ? { row: { id: last.p.id, name: `${whoseIt(c, last.p) ? P.lab.of(whoseIt(c, last.p)!) : P.lab.paper}, ${long(c, last.all[0].when.day)}`, right: P.lab.values(last.all.length), go: { to: 'line', id: last.p.id } } } : {}) };
}
/** What the health record says beside a paper that was read. */
export const paperNote = (c: Ctx, paper: Thing): string | undefined => { const all = valuesOf(c, paper.id); return all.length ? `${long(c, all[0].when.day)}, ${P.lab.values(all.length)}` : undefined; };
