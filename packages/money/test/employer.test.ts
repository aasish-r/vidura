// A salary that comes under the employer's name is the salary (#99, proposal 048). Most banks print who pays and not the word "salary". Counted as new, the money is there twice and a purchase fits that does not.
import assert from 'node:assert/strict';
import test from 'node:test';
import '../src/pdf-thread.ts';
import { balance, Store, wrong, type Happening, type Thing } from '@vidura/core';
import { T } from '@vidura/core/demo';
import { moves } from '../src/draft.ts';
import { packs, propose, readPaper, type Filing } from '../src/index.ts';
import { accountPdf, type Tx } from './make/banks.ts';

const N = 9_000_000, R = 2_000_000, ACME = 'NEFT CR-SMPL0000001-ACME TECHNOLOGIES PVT LTD-N1200000001', KIRAN = 'UPI-KIRAN SAMPLE-kiran@okbank';
const pay = (id: string, name: string, from: string, to: string, n: number, monthDay: number, more: Partial<Thing> = {}): Thing => T(id, 'rhythm', name, { via: 'said', rule: { freq: 'month', monthDay, from: '2026-11-15' }, does: moves(from, to, n, 'INR'), ...more });
function life(...more: Thing[]) {
  let t = 1; const s = new Store('phone', () => t++), line = (id: string, name: string, kind: 'account' | 'income' | 'spend') => T(id, 'line', name, { ...(kind === 'account' ? { ends: ['1234'] } : {}), line: { unit: 'INR', shape: kind === 'account' ? 'level' : 'sum', kind } });
  s.commit('meera', [T('meera', 'person', 'Meera'), line('account', 'Bank account', 'account'), line('salary', 'Salary', 'income'), line('money-in', 'Money in', 'income'), line('rent', 'Rent', 'spend'), pay('pay', 'Salary', 'salary', 'account', N, 1), pay('rentday', 'Rent', 'account', 'rent', R, 5), ...more]);
  const file = async (from: string, to: string, ...txs: [string, number, string][]): Promise<Filing> => {
    const p = await readPaper(accountPdf({ opening: 100_000_000, ends: '1234', from, to, txs: txs.map(([day, n, words]): Tx => ({ day, n, words })) }), { thread: 'here', pack: packs.IN, today: '2027-03-31' }); assert.ok(p.ok, JSON.stringify(p));
    const f = propose(p, { s, me: 'meera', pack: packs.IN, today: to }); assert.deepEqual(f.needs, []); s.commit('meera', f.records); for (const r of f.records) assert.deepEqual(wrong(r, s.get), [], JSON.stringify(r)); return f;
  };
  return { s, file, turn: (id: string) => s.between('2026-11-01', '2027-04-30').find((h) => h.id === id) as Happening };
}
const counts = (f: Filing) => [f.counts.paid, f.counts.added];

test('the salary of the 1st that the employer pays a day early, or on the day, or late, is the salary', async () => {
  for (const day of ['2026-12-31', '2027-01-01', '2027-01-04']) { const l = life(), f = await l.file('2026-12-30', '2027-01-04', [day, N, ACME]); assert.deepEqual(counts(f), [1, 0], day); assert.deepEqual([l.turn('pay@2027-01-01').state, l.turn('pay@2027-01-01').when.day], ['done', day]); }
  const l = life(); assert.deepEqual(counts(await l.file('2026-12-10', '2026-12-20', ['2026-12-15', N, ACME])), [0, 1], 'in the middle of the month it is something else');
});
test('another sum, something that is given back, one of her own accounts, and somebody she knows are not the salary', async () => {
  for (const [what, n, words, ...more] of [['another sum', N - 100, ACME], ['given back', N, 'UPI-REFUND-ZARA-600000000301'], ['her own', N, 'IMPS-600000000300-SAVINGS-SMPL-XXXXXXXX5678-SELF', T('other', 'line', 'Old account', { ends: ['5678'], line: { unit: 'INR', shape: 'level', kind: 'account' } })], ['her own name', N, 'IMPS-600000000300-MEERA SAMPLE-SMPL-XXXXXXXX9999-X'], ['a friend', N, KIRAN, T('kiran', 'person', 'Kiran')]] as [string, number, string, ...Thing[]][]) {
    const l = life(...more); assert.deepEqual(counts(await l.file('2026-12-30', '2027-01-02', ['2026-12-31', n, words])), [0, 1], what); assert.equal(l.turn('pay@2027-01-01').state, 'planned', what);
  }
  const l = life(pay('asha5', 'From Asha', 'money-in', 'account', 500_000, 3, { about: 'asha' }), T('asha', 'person', 'Asha')); assert.deepEqual(counts(await l.file('2026-12-30', '2027-01-14', ['2027-01-03', 500_000, 'NEFT CR-SMPL0000001-DIVYA SAMPLE-N1200000009'], ['2027-01-13', -100, 'POS X'])), [0, 2], 'what one person pays every month is not paid by another');
});
test('two that could be it: the one on the very day is, and without one neither', async () => {
  const other = 'NEFT CR-SMPL0000001-OTHER SAMPLE-N1200000007', l = life(); assert.deepEqual(counts(await l.file('2026-12-29', '2027-01-02', ['2026-12-30', N, other], ['2027-01-01', N, ACME])), [1, 1]); assert.match(l.turn('pay@2027-01-01').from!.at(-1)!.words!, /ACME/);
  const two = life(); assert.deepEqual(counts(await two.file('2026-12-29', '2027-01-03', ['2026-12-30', N, other], ['2027-01-02', N, ACME])), [0, 2]);
});
test('money that goes out is never taken for the rent by its sum alone', async () => {
  const l = life(); assert.deepEqual(counts(await l.file('2027-01-01', '2027-01-06', ['2027-01-05', -R, KIRAN])), [0, 1]); assert.equal(l.turn('rentday@2027-01-05').state, 'planned');
});
test('who paid once is known the next time, also when the salary rose, and also on one paper', async () => {
  const l = life(); await l.file('2026-12-30', '2027-01-02', ['2026-12-31', N, ACME]); assert.deepEqual(counts(await l.file('2027-01-30', '2027-02-02', ['2027-02-01', N + 150_000, ACME])), [1, 0]); assert.equal(l.turn('pay@2027-02-01').effects.find((e) => e.thing === 'account')!.n, N + 150_000);
  const one = life(); assert.deepEqual(counts(await one.file('2026-12-30', '2027-02-02', ['2026-12-31', N, ACME], ['2027-02-01', N + 150_000, ACME])), [2, 0]);
  const strange = life(); await strange.file('2026-12-30', '2027-01-02', ['2026-12-31', N, ACME]); assert.deepEqual(counts(await strange.file('2027-01-30', '2027-02-02', ['2027-02-01', N + 150_000, 'NEFT CR-SMPL0000001-OTHER SAMPLE-N1200000007'])), [0, 1], 'another name and another sum');
});
test('a rent whose landlord was named once is the rent the next time, and only when it is the same sum', async () => {
  const words = 'NEFT DR-SMPL0000001-DIVYA SAMPLE-N1200000002', l = life(), jan = `${words} RENT`; assert.equal((await l.file('2027-01-01', '2027-01-06', ['2027-01-05', -R, `NEFT DR-SMPL0000001-DIVYA SAMPLE RENT-N1200000003`])).counts.paid, 1, jan);
  assert.deepEqual(counts(await l.file('2027-02-01', '2027-02-06', ['2027-02-02', -1_800_000, words], ['2027-02-05', -R, words])), [1, 1]); assert.equal(l.turn('rentday@2027-02-05').when.day, '2027-02-05');
  assert.deepEqual(counts(await l.file('2027-03-01', '2027-03-06', ['2027-03-05', -1_800_000, words])), [0, 1], 'a loan to the landlord is not the rent');
});
test('a salary that she ticked herself is not there a second time when the paper comes', async () => {
  const l = life(), h = l.turn('pay@2027-01-01'); l.s.commit('meera', [{ ...h, state: 'done', via: 'said' }]); const f = await l.file('2026-12-28', '2027-01-02', ['2026-12-29', N, ACME]);
  assert.deepEqual([f.counts.added, f.counts.agreed], [0, 1]); assert.equal(balance(l.s, l.s.thing('account'), '2027-01-02'), 100_000_000 + N);
});
