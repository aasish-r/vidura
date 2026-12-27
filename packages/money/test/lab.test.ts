// The reports of labs. All of them are invented (make/labs.ts). The bar is that no value is wrong: it is right, or it is left out and said.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import { own } from '../../../tools/safe/own-time.ts';
import './make/index.ts';
import { type Lab, readLab } from '../src/lab/read.ts';
import { named, TESTS } from '../src/lab/tests.ts';
import { STEP, unitOf } from '../src/lab/units.ts';
import { open, rowsOf } from '../src/pdf.ts';
import { rowsIn } from '../src/work.ts';
import { LABS, type LabCase } from './make/labs.ts';

export const TODAY = '2026-12-23';
const face = (l: Lab) => Object.fromEntries(l.rows.map((r) => [r.test + (r.unit?.endsWith('/µL') && l.rows.some((x) => x !== r && x.test === r.test) ? '#' : ''), `${[r.word ?? r.n! / 10 ** STEP, r.unit].filter((x) => x !== undefined).join(' ')} [${r.range}]`]));
async function read(c: LabCase) { const got = await open(c.pdf, { shapes: [], thread: 'here' }); if (!got.ok) return got.why; const rows = rowsIn(got.pages); return rows.some((r) => r.cells.length) ? readLab(rows, TODAY) : 'picture'; }

for (const c of LABS) test(`lab: ${c.name}`, async () => {
  const l = await read(c); if (c.no) { assert.equal(l ?? 'none', c.no); return; }
  assert.ok(l && typeof l === 'object', String(l)); assert.deepEqual(face(l), c.want); assert.equal(l.lost.length, c.lost, JSON.stringify(l.lost)); assert.deepEqual([l.day, l.dated, l.either, l.holder], [c.day, c.dated ?? 'collected', c.either, c.holder]);
  if (c.out) assert.deepEqual(l.rows.filter((r) => r.out).map((r) => r.test), c.out); if (c.crit) assert.deepEqual(l.rows.filter((r) => r.crit).map((r) => r.test), c.crit);
});

// Reports by chance: columns in any order, rows of any height, cells that are missing, words that belong to nothing. Whatever is read has to be what was printed for that very test.
const NAMES = TESTS.filter((t) => t.in.length && !t.urine), widths = (s: string, size: number) => s.length * size * 0.52;
const cell = (x: number, y: number, s: string, size: number) => ({ x, y, r: x + widths(s, size), h: size, s });
test('dice: whatever a report looks like, a value that is read is the one that was printed for that test', async () => {
  let read = 0, rows = 0;
  await fc.assert(fc.property(fc.record({
    order: fc.shuffledSubarray(['result', 'unit', 'range', 'before', 'method', 'flag'], { minLength: 3, maxLength: 6 }), size: fc.integer({ min: 6, max: 11 }), step: fc.double({ min: 1.15, max: 3, noNaN: true }), room: fc.double({ min: 0.7, max: 1.6, noNaN: true }), right: fc.boolean(), comma: fc.boolean(),
    tests: fc.uniqueArray(fc.record({ i: fc.nat(NAMES.length - 1), as: fc.nat(30), u: fc.nat(3), at: fc.double({ min: 0, max: 1, noNaN: true }), lo: fc.double({ min: 0, max: 1, noNaN: true }), d: fc.integer({ min: 0, max: 3 }), gone: fc.constantFrom('', '', '', '', '', '', '', '', '', '', 'result', 'unit', 'range', 'name'), below: fc.constantFrom('', '', '', '', '', '', '', '(Photometry)', 'Direct', 'Free', 'HDL', 'LIPID PROFILE'), shift: fc.double({ min: -0.25, max: 0.25, noNaN: true }), stray: fc.constantFrom('', '', '', '', 'D', '7', '02', 'SAMPLE') }), { minLength: 1, maxLength: 9, selector: (x) => x.i }),
  }), ({ order, size, step, room, right, comma, tests }) => {
    if (!order.includes('result') || !order.includes('range')) return; const at: Record<string, number> = { name: 30 }; let x = 30 + 170 * room; for (const k of order) { at[k] = x; x += (k === 'range' || k === 'method' ? 105 : 75) * room; }
    const HEAD: Record<string, string> = { name: 'Test Name', result: 'Result', unit: 'Units', range: 'Reference Range', before: 'Previous Result', method: 'Method', flag: 'Flag' }, items = [cell(30, 20, 'Collected On : 19/12/2026', size), ...Object.entries(at).map(([k, x]) => cell(x, 60, HEAD[k], size))], truth = new Map<string, Set<string>>(); let y = 60 + size * 3;
    const figure = (v: number, d: number) => { const s = v.toFixed(d); return comma ? s.replace('.', ',') : s; };
    for (const t of tests) {
      const test = NAMES[t.i], name = test.as[t.as % test.as.length].join(' '), fam = test.in[t.u % test.in.length], unit = UNIT(fam.of, fam.e), span = Math.min(fam.hi, Math.max(fam.lo * 40, fam.lo + 10)), v = figure(fam.lo + (span - fam.lo) * t.at, t.d), lo = fam.lo + (span - fam.lo) * t.lo * 0.5, range = `${figure(lo, t.d)} - ${figure(lo + (span - fam.lo) * 0.4 + 1, t.d)}`, was = figure(fam.lo + (span - fam.lo) * t.lo, t.d);
      const put = (k: string, s: string) => { if (t.gone !== k && at[k] !== undefined && s) items.push(cell(right && k === 'result' ? at[k] + widths(HEAD[k], size) - widths(s, size) : at[k], y + t.shift * size, s, size)); };
      put('name', name); put('result', v); put('unit', unit); put('range', range); put('before', was); put('method', 'CLIA'); if (t.stray) items.push(cell(at.name + 120 * room, y, t.stray, size));
      if (t.gone !== 'result') truth.set(test.id, (truth.get(test.id) ?? new Set()).add(v)); rows++; y += size * step; if (t.below) { items.push(cell(30, y, t.below, size)); y += size * step; }
    }
    const got = readLab(rowsOf(items, 1), TODAY); if (!got || typeof got === 'string') return;
    for (const r of got.rows) { read++; const printed = [...truth.get(r.test) ?? []].map((s) => Number(s.replace(',', '.'))); assert.ok(r.n !== undefined && printed.some((p) => Math.abs(p - r.n! / 10 ** STEP) < 1e-7), JSON.stringify({ r, printed })); }
  }), { numRuns: Number(process.env.RUNS ?? 1500) });
  assert.ok(read > rows * 0.12, `only ${read} of ${rows} were read, so this proves little`);
});
const UNITS = ['g/dL', 'mg/dL', 'µg/dL', 'ng/dL', 'ng/mL', 'pg/mL', 'mg/L', 'g/L', 'mmol/L', 'µmol/L', 'nmol/L', 'pmol/L', 'U/L', 'IU/mL', 'mIU/mL', 'µIU/mL', '%', 'fL', 'pg', 'mm/hr', 'sec', 'mL/min/1.73m2', 'mmol/mol', '10^3/µL', 'million/µL'];
const UNIT = (of: string, e: number) => (of === 'none' ? '' : UNITS.find((u) => { const x = unitOf(u, of === 'cells'); return x?.of === of && x.e === e; }) ?? assert.fail(`${of} ${e}`));

// Some fonts show "<", "-" or a figure and give it no name in the file. What is left looks like another value: "<0.01" is then 0.01, and the 19th is the 9th.
const report = (...rows: string[][]) => readLab(rowsOf([['Collected On : ', '19/12/2026'], ['Test Name', 'Result', 'Units', 'Reference Range'], ...rows].flatMap((r, i) => r.map((s, k) => cell([30, 230, 310, 390, 210][k], 20 + i * 22, s, 9))).filter((c) => c.s), 1), TODAY);
const NA = ['Sodium', '141', 'mmol/L', '136 - 146'], TSH = (result: string, range = '0.55 - 4.78') => ['TSH', result, 'µIU/mL', range];
test('lab: a sign that the file does not name is no empty place', () => {
  const got = (...rows: string[][]) => { const l = report(...rows); assert.ok(l && typeof l === 'object', String(l)); return [l.rows.map((r) => r.test), l.lost.length]; };
  assert.deepEqual(got(NA, TSH('0.01')), [['na', 'tsh'], 0]);
  assert.deepEqual(got(NA, TSH('\ue0810.01')), [['na'], 1]); assert.deepEqual(got(NA, TSH('0.01', '\ue0814.78')), [['na'], 1]); assert.deepEqual(got(NA, ['TSH', '0.01', 'µIU/mL', '0.55 - 4.78', '\ue081']), [['na'], 1]);
  const day = (s: string) => { const l = readLab(rowsOf([['Collected On', s], ['Test Name', 'Result', 'Units', 'Reference Range'], NA].flatMap((r, i) => r.map((s, k) => cell([30, 230, 310, 390][k], 20 + i * 22, s, 9))), 1), TODAY); return typeof l === 'object' ? l.day : l; };
  assert.equal(day('19/12/2026'), '2026-12-19'); assert.equal(day('\ue0919/12/2026'), 'undated');
});
test('lab: HDL to LDL is not LDL to HDL', () => {
  assert.equal(named('LDL / HDL Ratio')?.id, 'r.ldl'); assert.equal(named('HDL / LDL Ratio'), undefined);
});

/** Rows at the columns of one plain report, with what may stand above or below them. */
const sheet = (top: string[][], ...rows: string[][]) => readLab(rowsOf([...top, ['Test Name', 'Result', 'Units', 'Reference Range'], ...rows].flatMap((r, i) => r.map((s, k) => cell([30, 230, 310, 390][k], 20 + i * 22, s, 9))).filter((c) => c.s), 1), TODAY);
const DAY = ['Collected On :', '19/12/2026'], ids = (l: ReturnType<typeof readLab>) => (l && typeof l === 'object' ? l.rows.map((r) => r.test) : l ?? 'none');
test('lab: whose report it is, however the name is printed, and never two people as one', () => {
  for (const [label, name, holder] of [['Patient Name :', 'Mr. Arjun Example 34 Y/M', 'Arjun Example'], ['Patient Name / Age / Sex :', 'Arjun Example / 34 / M', 'Arjun Example'], ['Customer Name :', 'Arjun Example', 'Arjun Example'], ['Patient :', 'Arjun Example [M/34]', 'Arjun Example'], ['Patient Name :', '12345', '']]) { const l = sheet([DAY, [label, name]], NA); assert.ok(l && typeof l === 'object'); assert.equal(l.holder, holder, `${label} ${name}`); }
  const two = [[['Patient Name :', 'Meera Example'], DAY, ['Test Name', 'Result', 'Units', 'Reference Range'], NA], [['Patient Name :', 'Arjun Example'], DAY, ['Test Name', 'Result', 'Units', 'Reference Range'], TSH('9.1')]].flatMap((rows, p) => rowsOf(rows.flatMap((r, i) => r.map((s, k) => cell([30, 230, 310, 390][k], 20 + i * 22, s, 9))), p + 1));
  assert.equal(readLab(two, TODAY), 'unread'); two[4].cells[1].s = 'Mrs Meera Example'; assert.deepEqual(ids(readLab(two, TODAY)), ['na', 'tsh']);
});
test('lab: what was measured in urine is not filed as blood, wherever that is said', () => {
  const low = ['Sodium', '120', 'mmol/L', '40 - 220']; assert.deepEqual(ids(sheet([DAY], low)), ['na']);
  assert.equal(ids(sheet([DAY, ['Sample Type : Urine', 'Reported On : 20/12/2026']], low)), 'unread');
  for (const under of ['(Urine)', 'Specimen: Urine']) { const at = (y: number, ...r: string[]) => r.map((s, k) => cell([30, 230, 310, 390][k], y, s, 9)); assert.equal(ids(readLab(rowsOf([...at(20, ...DAY), ...at(44, 'Test Name', 'Result', 'Units', 'Reference Range'), ...at(66, ...low), ...at(77, under)], 1), TODAY)), 'unread', under); }
  const five = (...r: string[]) => r.map((s, k) => cell([30, 230, 310, 390, 500][k], 0, s, 9)), y = (n: number, c: ReturnType<typeof five>) => c.map((x) => ({ ...x, y: n })); assert.equal(ids(readLab(rowsOf([...y(20, five(...DAY)), ...y(44, five('Test Name', 'Result', 'Units', 'Reference Range', 'Sample Type')), ...y(66, five(...low, 'Urine'))], 1), TODAY)), 'unread');
});
test('lab: results of another day are not those of this one', () => {
  assert.deepEqual(ids(sheet([DAY], NA, ['PREVIOUS RESULTS (12/06/2026)'], TSH('9.1'))), ['na']);
  const at = (y: number, ...r: string[]) => r.map((s, k) => cell([30, 230, 310, 390][k], y, s, 9)); assert.equal(ids(readLab(rowsOf([...at(20, ...DAY), ...at(44, 'Test Name', 'Result', 'Units', 'Reference Range'), ...at(55, '', '12/06/2026').slice(1), ...at(70, ...TSH('9.1'))], 1), TODAY)), 'unread');
  assert.deepEqual(ids(readLab(rowsOf([...at(20, ...DAY), ...at(44, 'Test Name', 'Result', 'Units', 'Reference Range'), ...at(55, '', '19/12/2026').slice(1), ...at(70, ...TSH('9.1'))], 1), TODAY)), ['tsh']);
});
test('lab: a mark that may mean something else says nothing, and ranges between two rows belong to neither', () => {
  const hb = (result: string) => sheet([DAY], NA, ['Haemoglobin', result, 'g/dL', '13.0 - 17.0']), star = hb('14.0 *'); assert.ok(star && typeof star === 'object'); assert.deepEqual(star.rows.map((r) => [r.test, r.out, r.crit]), [['na', undefined, undefined], ['hb', undefined, undefined]]); assert.deepEqual(ids(hb('14.0 C')), ['na']);
  const at = (y: number, ...r: string[]) => r.map((s, k) => cell([30, 230, 310, 390][k], y, s, 9)).filter((c) => c.s), l = readLab(rowsOf([...at(20, ...DAY), ...at(44, 'Test Name', 'Result', 'Units', 'Reference Range'), ...at(66, 'Glucose, Fasting', '92', 'mg/dL', '70 - 100'), ...at(77, '', '', '', 'Male: 13.0 - 17.0'), ...at(88, 'Haemoglobin', '12.5', 'g/dL'), ...at(99, '', '', '', 'Female: 12.0 - 15.0'), ...at(140, ...NA)], 1), TODAY); assert.deepEqual(ids(l), ['na']);
  assert.equal(ids(sheet([DAY], ['Haemoglobin', '14.0', 'g/dL', 'over 98765 43210 more risk'])), 'unread');
});
test('lab: a name that only holds another name is not that test', () => {
  for (const s of ['Protein S, Total', 'Hb S', 'Cholesterol/HDL', 'Cholesterol / HDL']) assert.equal(named(s), undefined, s); for (const [s, id] of [['S. Creatinine', 'creat'], ['S Creatinine', 'creat'], ['SGOT/AST', 'ast'], ['Haemoglobin', 'hb']]) assert.equal(named(s)?.id, id, s);
  const at = (y: number, ...r: string[]) => r.map((s, k) => cell([30, 230, 310, 390][k], y, s, 9)); assert.equal(ids(readLab(rowsOf([...at(20, ...DAY), ...at(44, 'Test Name', 'Result', 'Units', 'Reference Range'), ...at(66, 'Bilirubin', '0.3', 'mg/dL', '0.0 - 0.4'), ...at(82, 'Direct')], 1), TODAY)), 'unread');
});
test('lab: a small raised figure behind a value is not a digit of it', () => {
  const at = (y: number, ...r: string[]) => r.map((s, k) => cell([30, 230, 310, 390][k], y, s, 9)), row = at(66, 'Potassium', '5.6', 'mmol/L', '3.5 - 5.1'); assert.equal(ids(readLab(rowsOf([...at(20, ...DAY), ...at(44, 'Test Name', 'Result', 'Units', 'Reference Range'), ...row, { ...cell(row[1].r, 64.6, '1', 6) }], 1), TODAY)), 'unread');
});
test('lab: a row that is there to keep us busy does not', () => {
  const many = Array.from({ length: 20_000 }, (_, i) => cell(390 + i * 0.01, 66, '777', 9)), at = (y: number, ...r: string[]) => r.map((s, k) => cell([30, 230, 310, 390][k], y, s, 9)), began = own();
  const rows = rowsOf([...at(20, ...DAY), ...at(44, 'Test Name', 'Result', 'Units', 'Reference Range'), ...many], 1); readLab(rows, TODAY); assert.ok(own() - began < 3000, `${Math.round(own() - began)} ms`);
});
test('lab: a row with figures that are no range proves nothing', () => {
  for (const range of ['13.0 - 1 7.0', '13.0 -', '13.0']) { const l = report(NA, ['Haemoglobin', '11.2', 'g/dL', range]); assert.ok(typeof l === 'object'); assert.deepEqual(l.rows.map((r) => r.test), ['na'], range); assert.equal(l.lost.length, 1, range); }
});
