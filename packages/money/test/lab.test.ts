// The reports of labs. All of them are invented (make/labs.ts). The bar is that no value is wrong: it is right, or it is left out and said.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import './make/index.ts';
import { type Lab, readLab } from '../src/lab/read.ts';
import { named, TESTS } from '../src/lab/tests.ts';
import { STEP, unitOf } from '../src/lab/units.ts';
import { open, rowsOf } from '../src/pdf.ts';
import { LABS, type LabCase } from './make/labs.ts';

export const TODAY = '2026-12-23';
const face = (l: Lab) => Object.fromEntries(l.rows.map((r) => [r.test + (r.unit?.endsWith('/µL') && l.rows.some((x) => x !== r && x.test === r.test) ? '#' : ''), `${[r.word ?? r.n! / 10 ** STEP, r.unit].filter((x) => x !== undefined).join(' ')} [${r.range}]`]));
async function read(c: LabCase) { const got = await open(c.pdf, { shapes: [], thread: 'here' }); return got.ok ? readLab(got.rows, TODAY) : got.why; }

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
