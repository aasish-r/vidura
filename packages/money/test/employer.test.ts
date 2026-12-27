// A salary that comes under the employer's name is the salary (#99, proposal 048). Most banks print who pays and not the word "salary". Counted as new, the money is there twice and a purchase fits that does not.
import assert from 'node:assert/strict';
import test from 'node:test';
import '../src/pdf-thread.ts';
import { Store, wrong, type Happening, type Thing } from '@vidura/core';
import { T } from '@vidura/core/demo';
import { moves } from '../src/draft.ts';
import { check, packs, propose, proposeMail, readMail, readPaper, type Filing } from '../src/index.ts';
import { accountPdf, type Tx } from './make/banks.ts';
import { mail } from './make/mails.ts';
import { own } from '../../../tools/safe/own-time.ts';

const N = 9_000_000, R = 2_000_000, ACME = 'NEFT CR-SMPL0000001-ACME TECHNOLOGIES PVT LTD-N1200000001', KIRAN = 'UPI-KIRAN SAMPLE-kiran@okbank';
const pay = (id: string, name: string, from: string, to: string, n: number, monthDay: number, more: Partial<Thing> = {}): Thing => T(id, 'rhythm', name, { via: 'said', rule: { freq: 'month', monthDay, from: '2026-11-15' }, does: moves(from, to, n, 'INR'), ...more });
function life(...more: Thing[]) { return on('phone', 1, ...more); }
function on(device: string, clock: number, ...more: Thing[]) {
  let t = clock; const s = new Store(device, () => t++), line = (id: string, name: string, kind: 'account' | 'income' | 'spend') => T(id, 'line', name, { ...(kind === 'account' ? { ends: ['1234'] } : {}), line: { unit: 'INR', shape: kind === 'account' ? 'level' : 'sum', kind } });
  s.commit('meera', [T('meera', 'person', 'Meera'), line('account', 'Bank account', 'account'), line('salary', 'Salary', 'income'), line('money-in', 'Money in', 'income'), line('rent', 'Rent', 'spend'), pay('pay', 'Salary', 'salary', 'account', N, 1), pay('rentday', 'Rent', 'account', 'rent', R, 5), ...more]);
  const file = async (from: string, to: string, ...txs: [string, number, string][]): Promise<Filing> => {
    const p = await readPaper(accountPdf({ opening: 100_000_000, ends: '1234', from, to, txs: txs.map(([day, n, words]): Tx => ({ day, n, words })) }), { thread: 'here', pack: packs.IN, today: '2027-03-31' }); assert.ok(p.ok, JSON.stringify(p));
    const f = propose(p, { s, me: 'meera', pack: packs.IN, today: to }); assert.deepEqual(f.needs, []); s.commit('meera', f.records); for (const r of f.records) if (!('gone' in r)) assert.deepEqual(wrong(r, s.get), [], JSON.stringify(r)); return f;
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
test('a rent whose landlord was named once is not closed by the next payment to that name, or through that service', async () => {
  for (const [jan, feb] of [['NEFT DR-SMPL0000001-DIVYA SAMPLE RENT-N1200000003', 'NEFT DR-SMPL0000001-DIVYA SAMPLE-N1200000004'], ['UPI-RAZORPAY-rent@okbank', 'UPI-RAZORPAY-sofa@okbank']]) {
    const l = life(); assert.equal((await l.file('2027-01-01', '2027-01-06', ['2027-01-05', -R, `${jan} RENT`])).counts.paid, 1, jan); assert.deepEqual(counts(await l.file('2027-01-20', '2027-02-06', ['2027-01-20', -100, 'POS X'], ['2027-02-02', -R, feb])), [0, 2], feb);
  }
});
test('another firm whose name begins alike is another name', async () => {
  const l = life(); await l.file('2026-12-30', '2027-01-02', ['2026-12-31', N, ACME]); assert.deepEqual(counts(await l.file('2027-01-30', '2027-02-02', ['2027-02-01', 7_500_000, 'NEFT CR-SMPL0000001-ACME FOODS-N1200000008'])), [0, 1]);
});
test('a paper of 2,000 lines is filed in a moment, also when twenty incomes rise every week', () => {
  // The first version took three minutes for this: it began again after each one it found.
  const day = (i: number) => new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10), firm = (i: number) => `FIRM${'ABCDEFGHIJKLMNOPQRST'[i]}`, sum = (i: number) => 500_000 + i * 200_000;
  const l = life(...Array.from({ length: 20 }, (_, i) => T(`w${i}`, 'rhythm', `Wages ${i}`, { via: 'said', rule: { freq: 'week', on: [(4 + i) % 7], from: '2026-01-01' }, does: moves('money-in', 'account', sum(i), 'INR') })));
  const lines = Array.from({ length: 1000 }, (_, j) => { const i = j % 20, week = Math.floor(j / 20); return [{ day: day(week * 7 + (i % 7)), n: sum(i) + week * 100, words: `NEFT CR-SMPL0000001-${firm(i)} SAMPLE-N12000${10000 + j}`, payee: `${firm(i)} Sample`, kind: 'receive' as const }, { day: day(week * 7 + (i % 7)), n: -(1000 + j), words: `POS SHOP ${j}`, payee: `Shop ${j}`, kind: 'spend' as const }]; }).flat();
  const paper = { ok: true, id: 'file:long', statements: [{ kind: 'account', unit: 'INR', proof: 'balance', from: day(0), to: day(355), ends: '1234', lines, left: 0 }], skipped: 0 } as unknown as Parameters<typeof propose>[0], t = own();
  const f = propose(paper, { s: l.s, me: 'meera', pack: packs.IN, today: '2026-12-31' }), ms = own() - t; assert.deepEqual(counts(f), [1000, 1000]); assert.ok(ms < 30_000, `${Math.round(ms)} ms`);
});
const DIVYA = 'UPI-DIVYA SAMPLE-divya@okbank';
test('what was ticked or said keeps its own line, and no planned turn takes it', async () => {
  // An independent reader found these: the first version of this counted each of them twice.
  const week = life(T('week', 'rhythm', 'Wages', { via: 'said', rule: { freq: 'week', on: [5], from: '2026-12-04' }, does: moves('money-in', 'account', 500_000, 'INR') })); for (const x of ['2026-12-04', '2026-12-11']) week.s.commit('meera', [{ ...week.turn(`week@${x}`), state: 'done', via: 'said' }]);
  const f = await week.file('2026-12-01', '2026-12-14', ['2026-12-04', 500_000, ACME], ['2026-12-11', 500_000, ACME]); assert.deepEqual([f.counts.agreed, f.counts.paid, f.counts.added], [2, 0, 0]);
  const month = life(), h = month.turn('pay@2027-01-01'); month.s.commit('meera', [{ ...h, state: 'done', via: 'said' }]); const g = await month.file('2026-12-28', '2027-01-05', ['2027-01-01', N, ACME], ['2027-01-05', N, DIVYA]); assert.deepEqual([g.counts.agreed, g.counts.added], [1, 1]);
  for (const day of ['2027-01-01', '2027-01-03']) {
    const l = life(); l.s.commit('meera', [{ id: 'bike', act: 'do', by: 'meera', via: 'said', state: 'done', text: 'Sold the old bike', from: [{ id: 'said1', as: 'said', n: N }], when: { day }, effects: moves('money-in', 'account', N, 'INR') }]);
    const b = await l.file('2026-12-28', '2027-01-05', [day, N, DIVYA]); assert.deepEqual([b.counts.agreed, b.counts.added, l.turn('pay@2027-01-01').state], [1, 0, 'planned'], day);
  }
});
test('a word that stands in many lines, or a shared surname, is not a name that is known', async () => {
  for (const [jan, feb] of [['TPT-RENT JAN-DIVYA', 'TPT-LOAN-KIRAN'], ['CHQ PAID-RENT', 'CHQ PAID-MICR CTS-SOFA SHOP'], ['IB FUNDS TRANSFER DR-50100-DIVYA RENT', 'IB FUNDS TRANSFER DR-50200-KIRAN'], ['NEFT DR-SMPL0000001-DIVYA SAMPLE RENT-N1200000003', 'NEFT DR-SMPL0000001-KIRAN SAMPLE-N1200000004']]) {
    const l = life(); assert.equal((await l.file('2027-01-01', '2027-01-06', ['2027-01-05', -R, jan])).counts.paid, 1, jan); assert.deepEqual(counts(await l.file('2027-01-20', '2027-02-06', ['2027-01-20', -100, 'POS X'], ['2027-02-02', -R, feb])), [0, 2], feb); assert.equal(l.turn('rentday@2027-02-05').state, 'planned');
  }
  const l = life(); await l.file('2026-12-30', '2027-01-02', ['2027-01-01', N, 'COUNTER DEPOSIT']); assert.deepEqual(counts(await l.file('2027-01-28', '2027-02-02', ['2027-01-30', 8_000_000, 'COUNTER DEPOSIT'])), [0, 1], 'words are no name');
});
test("money from her own account is not the salary, also when a salary came under her own name before", async () => {
  const l = life(T('other', 'line', 'Old account', { ends: ['5678'], line: { unit: 'INR', shape: 'level', kind: 'account' } })); assert.equal((await l.file('2026-12-30', '2027-01-02', ['2027-01-01', N, 'IMPS-600000000300-MEERA SAMPLE-SMPL-XXXXXXXX9999-SALARY'])).counts.paid, 1);
  assert.deepEqual(counts(await l.file('2027-01-28', '2027-02-02', ['2027-01-30', N, 'IMPS-600000000301-MEERA SAMPLE-SMPL-XXXXXXXX5678-SELF'])), [0, 1]);
  const named = life(T('other', 'line', 'Old account', { ends: ['5678'], line: { unit: 'INR', shape: 'level', kind: 'account' } })); assert.deepEqual(counts(await named.file('2026-12-30', '2027-01-02', ['2027-01-01', N, 'IMPS-600000000301-SAVINGS-SMPL-XXXXXXXX5678-X'])), [0, 1], 'its number is enough');
  const m = life(); await m.file('2026-12-30', '2027-01-02', ['2027-01-01', N, 'IMPS-600000000300-MEERA SAMPLE-SMPL-XXXXXXXX9999-SALARY']); assert.deepEqual(counts(await m.file('2027-01-28', '2027-02-02', ['2027-01-30', N, 'IMPS-600000000301-MEERA SAMPLE-SMPL-XXXXXXXX7777-SELF'])), [0, 1], 'an account nobody has told of');
});
test('one device reads the mail and the other the paper: when they meet it is one salary', async () => {
  const a = life(), b = on('other', 5000), fact = readMail(mail('hdfc', 'ACME TECHNOLOGIES PVT LTD has sent you money. Rs.90,000.00 was credited to your account ending 1234 on 31-12-26.'), packs.IN, { on: true }); assert.equal(fact.is, 'unread');
  const read = check(fact as Extract<typeof fact, { is: 'unread' }>, { is: 'received', shop: 'ACME TECHNOLOGIES PVT LTD', money: { n: N, unit: 'INR' }, date: '31-12-26', ends: '1234' }, packs.IN)!; assert.ok(read);
  const f = proposeMail([read], { s: a.s, me: 'meera', pack: packs.IN, today: '2026-12-31' }); assert.deepEqual([f.needs, f.counts.added], [[], 1]); a.s.commit('meera', f.records); assert.deepEqual(counts(await b.file('2026-12-30', '2027-01-02', ['2026-12-31', N, ACME])), [1, 0]);
  for (const c of a.s.log.values()) b.s.receive(c); await b.file('2027-01-03', '2027-01-06', ['2027-01-04', -100, 'POS X']);
  const in_ = b.s.between('2026-12-25', '2027-01-10').filter((h) => h.act === 'do' && h.state === 'done' && h.effects.some((e) => e.thing === 'account' && e.n === N)); assert.deepEqual(in_.map((h) => [h.id, h.from!.map((x) => x.as).sort()]), [['pay@2027-01-01', ['bank mail', 'statement']]]);
});
