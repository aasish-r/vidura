// A paper is proven only if every row with a day on it was read. A row whose amount nobody can read is never passed over, also when the totals agree.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../src/pdf-thread.ts';
import { open, type Row } from '../src/pdf.ts';
import { IN } from '../src/packs/index.ts';
import { readStatements } from '../src/statement.ts';
import { rowsIn } from '../src/work.ts';
import { accountPdf, appPdf, cardPdf, SHAPES, type Account, type Card } from './make/banks.ts';

const TODAY = '2027-01-20', AMOUNT = /^(?:₹|Rs\.? ?)?[\d,]+\.\d\d/;
const rowsOf = async (file: Uint8Array): Promise<Row[]> => { const o = await open(file, { shapes: IN.passwords, thread: 'here' }); assert.ok(o.ok); return rowsIn(o.pages); };
const at = (words: RegExp) => (r: Row) => r.cells.some((c) => words.test(c.s));
/** 5,000.00 becomes 5,000:00 on these rows, as a damaged font prints it. The typewriter shape prints a whole row as one piece or as cells, so every piece is looked at. */
const damage = (rows: Row[], which: (r: Row) => boolean): Row[] => rows.map((r) => (which(r) ? { ...r, cells: r.cells.map((c) => (AMOUNT.test(c.s) ? { ...c, s: c.s.replace(/\.(\d\d)/g, ':$1') } : c)) } : r));
const read = (rows: Row[]) => readStatements(rows, IN, TODAY);
const EVEN: Account = { opening: 5_500_000, ends: '1234', from: '2026-12-01', to: '2026-12-31', txs: [{ day: '2026-12-14', n: -500_000, words: 'UPI-SHOP', ref: '600000000101' }, { day: '2026-12-15', n: 500_000, words: 'REFUND SHOP', ref: '600000000102' }] };
const CARD: Card = { previous: 864_000, ends: '4321', from: '2026-11-18', to: '2026-12-17', by: '2027-01-05', txs: [{ day: '2026-11-20', n: 864_000, words: 'PAYMENT RECEIVED' }, { day: '2026-12-05', n: -184_240, words: 'SAMPLE SOFTWARE' }, { day: '2026-12-16', n: -349_900, words: 'ZARA' }, { day: '2026-12-16', n: 349_900, words: 'ZARA REFUND' }] };

for (const shape of SHAPES) test(`account, ${shape}: rows that nobody can read prove nothing, though it opens and closes with the same figure`, async () => {
  const rows = await rowsOf(accountPdf(EVEN, shape)); assert.equal(read(rows).statements.length, 1, 'the paper itself is good');
  const both = read(damage(rows, at(/SHOP/))); assert.deepEqual(both.statements, []); assert.equal(both.because, 'sums'); assert.equal(both.skipped, 1, 'and it is told');
});
test('an account: one unread row among read ones, and two that cancel, are not passed over', async () => {
  const more: Account = { ...EVEN, txs: [{ day: '2026-12-03', n: -120_000, words: 'UPI-GROCER', ref: '600000000100' }, ...EVEN.txs, { day: '2026-12-20', n: -30_000, words: 'UPI-CHEMIST', ref: '600000000103' }] };
  for (const shape of SHAPES) { const rows = await rowsOf(accountPdf(more, shape)); assert.equal(read(rows).statements[0].lines.length, 4, shape); assert.deepEqual(read(damage(rows, at(/SHOP/))).statements, [], shape); assert.deepEqual(read(damage(rows, at(/CHEMIST/))).statements, [], shape); }
});
test('a card: unread rows that cancel, and rows under a heading nobody knows', async () => {
  const rows = await rowsOf(cardPdf(CARD)); assert.equal(read(rows).statements[0].lines.length, 4); assert.deepEqual(read(damage(rows, at(/ZARA/))).statements, []);
  const even = await rowsOf(cardPdf({ ...CARD, txs: [CARD.txs[0], { day: '2026-12-05', n: -864_000, words: 'SAMPLE SOFTWARE' }] })), lost = even.map((r) => ({ ...r, cells: r.cells.map((c) => (/^(date|transaction|amount)/i.test(c.s) ? { ...c, s: 'Lorem' } : c)) }));
  assert.equal(read(even).statements[0].lines.length, 2); const got = read(lost); assert.deepEqual(got.statements, []); assert.equal(got.because, 'sums');
});
test('a payment app with an unread row has no proof, and says that a row is missing', async () => {
  const pay = (day: string, n: number, who: string, ref: string) => ({ day, n, who, words: '', ref }), rows = await rowsOf(appPdf({ from: '2026-12-01', to: '2026-12-31', ends: '1234', txs: [pay('2026-12-03', -12_000, 'SWIGGY', '600000000111'), pay('2026-12-04', -9_900, 'UBER', '600000000112'), pay('2026-12-05', -5_000, 'ZARA', '600000000113')] }));
  assert.equal(read(rows).statements[0].proof, 'totals'); const got = read(damage(rows, at(/ZARA/)).map((r) => ({ ...r, cells: r.cells.map((c) => (c.s === '₹269.00' ? { ...c, s: '₹219.00' } : c)) }))); assert.deepEqual(got.statements.map((s) => [s.proof, s.left]), [['none', 1]]);
});
test('a month in which nothing happened is still a statement, on an account and on a card', async () => {
  for (const shape of SHAPES) { const s = read(await rowsOf(accountPdf({ ...EVEN, txs: [] }, shape))).statements; assert.deepEqual([s.length, s[0].lines, s[0].left, s[0].closing], [1, [], 0, 5_500_000], shape); }
  const s = read(await rowsOf(cardPdf({ ...CARD, txs: [] }))).statements; assert.deepEqual([s.length, s[0].lines, s[0].closing], [1, [], -864_000]);
});
