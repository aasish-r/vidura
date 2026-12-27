// A lab's report, once it is read: what is shown before anything counts, whose it is, and what is written when they say yes. Comes with the rules for a paper, and never at an opening.
// Each value is a reading of its own, tied to the paper it was read from. So one Undo takes back the whole report, forgetting the paper takes every value of it, and forgetting one line takes that line's values.
import { type Day, fold, type Happening, type Id, type LabValue, type Rec, type Thing } from '@vidura/core';
import { exact, num, type Lab, type LabRow, STEP, testOf, unitOf } from '@vidura/money/lab';
import type { Asks } from './api.ts';
import { labFigure, plainRange } from './answers/lab.ts';
import { spoken } from './format.ts';
export { LAB } from './lab-lines.ts';
import { LAB } from './lab-lines.ts';
import type { Ctx } from './views/types.ts';

export type { Lab } from '@vidura/money/lab';
export type LabAnswers = Record<string, string>;
const WHOSE = 'whose', DAY = 'day', ROWS = 'rows', FIX = 'fix:';
const words = (s: string) => fold(s).split(/[^\p{L}\p{M}]+/u).filter((w) => [...w].length > 2);
/** Is this the same person? Every word of the shorter name stands in the longer one, and one name alone has to be the first: "Sharma" is a whole family, and "Mrs Sharma" says no more than that. */
const same = (a: string, b: string) => {
  const title = /^(?:mrs?|ms|miss|mister|madam|sir|smt|shri|dr|frau|herr)\b/i.test(a.trim()), plain = (s: string) => words(s.replace(/^(?:mrs?|ms|miss|mister|madam|sir|smt|shri|dr|frau|herr)\b\.?/i, '')), [x, y] = [plain(a), plain(b)].sort((p, q) => p.length - q.length);
  return x.length > 0 && !(title && plain(a).length < 2) && x.every((w) => y.includes(w)) && (x.length > 1 || x[0] === y[0]);
};
const calm = (s: string) => (/\p{Ll}/u.test(s) ? s : s.toLowerCase().replace(/(^|[\s.'-])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase()));

/** Whose is it? Nothing is asked when the paper bears their own name, or none. */
function whose(c: Ctx, lab: Lab): Omit<Asks, 'paper'> | undefined {
  const own = c.s.find(c.w.me)?.name || (/^(?:sir|madam|ma'am)?$/i.test(c.address) ? '' : c.address), holder = lab.holder; if (holder === undefined || (own && holder && same(own, holder))) return undefined;
  const people = c.s.things('person').filter((p) => p.id !== c.w.me && p.state !== 'dropped'), fits = people.filter((p) => same(p.name, holder)), name = calm(holder);
  return { key: WHOSE, text: holder ? LAB.whose(name) : LAB.whoseUnread, options: [{ key: 'mine', label: LAB.mine }, ...(holder ? fits : people).slice(0, 3).map((p) => ({ key: p.id, label: LAB.theirs(p.name) })), ...(holder && !people.some((p) => words(p.name).sort().join() === words(holder).sort().join()) ? [{ key: 'new', label: LAB.theirs(name) }] : []), { key: 'leave', label: LAB.onlyFile }] };
}
const owner = (c: Ctx, a: LabAnswers): Id | undefined => (a[WHOSE] && !['mine', 'new', 'leave'].includes(a[WHOSE]) ? c.s.find(a[WHOSE])?.id : undefined);

/** "1,235" is a thousand and more where a comma parts the thousands, and hardly more than one where it is the point. */
const pointHere = (c: Ctx): '.' | ',' => (c.f.number(1.5, 1).includes(',') ? ',' : '.');
/** The rows as they would be written, with what the person put right or left out. */
export function rowsNow(c: Ctx, lab: Lab, a: LabAnswers): { row: LabRow; own?: true; left?: true }[] {
  return lab.rows.map((row) => { const x = a[FIX + keyOf(row)]; if (x === undefined) return { row }; if (x === 'out') return { row, left: true as const }; const y = put(row, x, pointHere(c)); return y ? { row: y, own: true as const } : { row }; });
}
const keyOf = (r: LabRow) => `${r.test}${r.unit?.endsWith('/µL') ? '#' : ''}`;
/** A figure they typed in the place of one that was read. In the same unit, and possible in it, or it is not taken. */
function put(r: LabRow, typed: string, point: '.' | ','): LabRow | undefined {
  const own = typed.trim(), f = num(own, point) ?? num(own, point === '.' ? ',' : '.'), test = testOf(r.test), u = r.unit === undefined ? { of: 'none' as const, e: 0 } : unitOf(r.unit, test?.cells), fam = test?.in.find((x) => x.of === u?.of); if (!f || !u || !fam) return undefined;
  const v = (Number(f.digits) / 10 ** f.decimals) * 10 ** (u.e - fam.e), n = exact(f.digits, f.decimals, 0, 0); if (n === undefined || v < fam.lo || v > fam.hi) return undefined;
  const { word: _, out: __, crit: ___, page: ____, ...rest } = r, out = rest.hi !== undefined && n > rest.hi ? 'above' as const : rest.lo !== undefined && n < rest.lo ? 'below' as const : undefined; return { ...rest, n, ...(out ? { out } : {}) };
}

/** What this paper still has to ask. The last thing it asks shows every row, and nothing is written before that is answered. */
export function labAsks(c: Ctx, lab: Lab, a: LabAnswers): Omit<Asks, 'paper'> | undefined {
  if (a[WHOSE] === 'leave' || a[ROWS]) return undefined;
  if (lab.either && !lab.either.includes(a[DAY])) return { key: DAY, text: LAB.whichDay, options: lab.either.map((d) => ({ key: d, label: c.f.day(d, { long: true, from: c.today }) })) };
  const w = whose(c, lab); if (w && !a[WHOSE]) return w;
  const now = rowsNow(c, lab, a), on = now.filter((x) => !x.left), crit = on.filter((x) => x.row.crit), out = on.filter((x) => x.row.out && !x.row.crit), name = (r: LabRow) => testOf(r.test)?.name ?? r.test, fig = (r: LabRow) => labFigure(c, r);
  const day = spoken(c.f, dayOf(lab, a), c.today), text = [
    ...(crit.length ? [LAB.critical(crit.map((x) => LAB.marks(`${name(x.row)} ${fig(x.row)}`, x.row.crit!, x.row.page)))] : []), LAB.read(on.length, day, lab.dated === 'reported'),
    ...(out.length ? [LAB.outside(out.length, out.slice(0, 5).map((x) => `${named(name(x.row))} ${fig(x.row)}${x.row.range ? ` (${plainRange(x.row.range)})` : ''}`), Math.max(0, out.length - 5))] : []), ...(crit.length || out.length ? [LAB.meaning] : []),
    ...(lab.lost.length ? [LAB.lost(lab.lost.length, lab.lost.slice(0, 2))] : []),
  ].join(' ');
  // What the lab marked as critical stands first. The rest keeps the order of the paper.
  const rows = [...now].sort((x, y) => Number(!!y.row.crit) - Number(!!x.row.crit)).map(({ row: r, own, left }) => ({ key: FIX + keyOf(r), name: name(r), value: left ? LAB.leftOut : fig(r), ...(r.range ? { note: LAB.range(plainRange(r.range)) } : {}), ...(r.crit ? { mark: `“${r.crit}”` } : {}), ...(own ? { own: true as const } : {}), ...(left ? { left: true as const } : {}), ...(r.n === undefined ? {} : { edit: c.f.number(r.n / 10 ** STEP, STEP).replace(/[^\d.,]/g, ''), unit: r.unit ?? '' }) }));
  return { key: ROWS, text, rows, options: [...(on.length ? [{ key: 'keep', label: LAB.keep(on.length) }] : []), { key: 'leave', label: LAB.onlyFile }] };
}
/** A name in the middle of a sentence: "haemoglobin", and TSH stays TSH. */
const named = (s: string) => (/^\p{Lu}\p{Ll}/u.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);
const dayOf = (lab: Lab, a: LabAnswers): Day => (lab.either?.includes(a[DAY]) ? a[DAY] : lab.day);

/** Everything a yes writes, as one change. `paper`: the file's record, that takes the place of the one that was kept. */
export function labRecords(c: Ctx, lab: Lab, a: LabAnswers, paper: Thing): Rec[] {
  const base = { by: c.w.me, via: 'read' as const, from: [{ id: paper.id, as: 'lab' as const }] }, day = dayOf(lab, a), out: Rec[] = [], hash = paper.id.replace(/^file:/, '');
  let who = owner(c, a); if (a[WHOSE] === 'new' && lab.holder) { who = `person:${c.id()}`; out.push({ id: who, role: 'person', name: calm(lab.holder), by: c.w.me, via: 'said', made: c.now }); }
  const about = who ? { about: who } : {}, person = who ? (c.s.find(who)?.name ?? calm(lab.holder ?? '')) : undefined; out.push({ ...paper, name: LAB.paper, page: 'body', ...about });
  for (const { row: r, left } of rowsNow(c, lab, a)) {
    if (left) continue; const t = testOf(r.test); if (!t) continue;
    const value: LabValue = { test: r.test, name: t.name, decimals: STEP, ...(r.word ? { word: r.word } : {}), ...(r.unit ? { unit: r.unit } : {}), ...(r.range ? { range: r.range } : {}), ...(r.out ? { out: r.out } : {}), ...(r.crit ? { crit: r.crit, ...(r.page ? { page: r.page } : {}) } : {}), ...(lab.dated === 'reported' ? { dated: 'reported' } : {}) };
    const id = `lab:${hash}:${keyOf(r)}`, hap = (more: Pick<Happening, 'effects'>, v: LabValue): Happening => ({ id, act: 'reading', state: 'done', text: t.name, when: { day }, ...base, ...about, format: 2, lab: v, ...more });
    if (r.n === undefined) { out.push(hap({ effects: [] }, { ...value, ...(r.lo === undefined ? {} : { lo: r.lo }), ...(r.hi === undefined ? {} : { hi: r.hi }) })); continue; }
    const figures = [r.n, r.lo, r.hi], { line, to, made } = lineFor(c, r.test, r.unit ?? '', person ? { id: who!, name: person } : undefined, out, figures), [n, lo, hi] = to; if (made) out.push(line);
    out.push(hap({ effects: [{ thing: line.id, kind: 'reads', n: n!, unit: line.line!.unit }] }, { ...value, ...(lo === undefined ? {} : { lo }), ...(hi === undefined ? {} : { hi }) }));
  }
  return out;
}

/** The line of a test, whatever a lab calls it. A unit that differs only by a power of ten joins it, in whole numbers and exactly. Any other quantity, and anything that would have to be rounded, gets a line of its own. */
export function lineFor(c: Ctx, test: string, unit: string, who: { id: Id; name: string } | undefined, made: Rec[], figures: (number | undefined)[], by: 'read' | 'said' = 'read'): { line: Thing; to: (number | undefined)[]; made?: true } {
  const t = testOf(test)!, u = unitOf(unit, t.cells) ?? { of: 'none' as const, e: 0, text: '' }, base = `lab:${test}${t.in[0]?.of === u.of ? '' : `:${u.of}`}`, tail = who ? `@${who.id}` : '';
  for (let i = 1; ; i++) {
    const id = `${base}${i > 1 ? `~${i}` : ''}${tail}`, there = (made.find((r) => r.id === id) as Thing | undefined) ?? c.s.find(id);
    if (!there && c.s.forgotten.has(id)) continue;
    if (!there) return { made: true, to: figures, line: { id, role: 'line', name: `${who ? `${who.name}: ` : ''}${t.name}${t.in[0]?.of === u.of && i === 1 ? '' : u.of === 'cells' ? `, ${LAB.count}` : ` (${unit})`}`, by: c.w.me, via: by, made: c.now, page: 'body', ...(who ? { about: who.id } : {}), format: 2, decimals: STEP, line: { unit, shape: 'level', kind: 'body' } } };
    const was = unitOf(there.line!.unit, t.cells) ?? { of: 'none', e: 0 }; if (there.state === 'dropped' || was.of !== u.of) continue;
    // 151,234 cells are no whole number of lakhs in six places: then it stands apart, and is not rounded.
    const to = figures.map((n) => (n === undefined ? undefined : exact(String(n), STEP, u.e, was.e))); if (to.every((n, k) => n !== undefined || figures[k] === undefined)) return { line: there, to };
  }
}
/** The question on the bell: "Your lab report of 19 December is here." */
export const labTitle = (c: Ctx, lab: Lab): string => LAB.here(lab.either ? undefined : spoken(c.f, lab.day, c.today));
/** They want the file kept, and nothing from it. */
export const onlyFile = (a: LabAnswers): boolean => a[WHOSE] === 'leave' || a[ROWS] === 'leave';
/** Can this answer be taken? A figure that is typed has to be one that this test can have in this unit. */
export function fits(c: Ctx, lab: Lab, a: LabAnswers, key: string, option: string): boolean { if (!key.startsWith(FIX) || option === 'out') return true; const r = lab.rows.find((x) => FIX + keyOf(x) === key); return !!r && (option === '' || !!put(r, option, pointHere(c))) && !a[ROWS]; }
export const cannotBe = (lab: Lab, key: string): string => { const r = lab.rows.find((x) => FIX + keyOf(x) === key); return LAB.notPossible(named(testOf(r?.test ?? '')?.name ?? ''), r?.unit ?? ''); };
/** What is said of it in the answer to the sentence beside it. */
export const brief = (c: Ctx, lab: Lab, a: LabAnswers): { n: number; day: Day } => ({ n: rowsNow(c, lab, a).filter((x) => !x.left).length, day: dayOf(lab, a) });
