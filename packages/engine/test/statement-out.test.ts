// "Take out" for what statements brought (#186): exactly these go again, and what a person said or changed stays. The papers are invented.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { balance, type Happening, type Rec, spending, Store, type Thing } from '@vidura/core';
import { accountPdf, type Account, type Tx } from '@vidura/money/fixtures';
import type { Done } from '../src/api.ts';
import { createEngine, type Host } from '../src/host.ts';
import { nodeSql } from './node-sql.ts';

const NOW = Date.UTC(2026, 11, 17, 11, 12), DAY = 86_400_000;
/** Somebody who has a salary account and has said some things. */
function life() {
  let t = NOW; const e = createEngine({ records: new Store('d', () => t), sql: nodeSql(), me: 'me', clock: () => t, random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', papers: { thread: () => 'here' } });
  const put = (...r: object[]) => { t += 1000; return e.change(() => e.store.commit('me', r.map((x) => ({ by: 'me', via: 'said', ...('role' in x ? { made: '2026-12-01T10:00' } : {}), ...x }) as Rec))); };
  return { e, put, later: (days: number) => { t += days * DAY; e.tick(); }, [Symbol.dispose]: () => e.stop() };
}
const account = { id: 'account', role: 'line', name: 'Salary account', ends: ['1234'], line: { unit: 'INR', shape: 'level', kind: 'account' } }, food = { id: 'food', role: 'line', name: 'Food', line: { unit: 'INR', shape: 'sum', kind: 'spend' } };
const paper = (txs: Tx[], more: Partial<Account> = {}): Uint8Array => accountPdf({ opening: 10_000_000, ends: '1234', from: '2026-12-01', to: '2026-12-17', txs, ...more });
const hand = (e: Host, bytes: Uint8Array): Promise<Done> => e.run({ do: 'file', name: 'december.pdf', type: 'application/pdf', bytes }), out = (e: Host) => e.run({ do: 'takeOut', of: 'statement' });
const face = (e: Host) => JSON.stringify([...e.store.recs.values()].filter((r) => !r.gone).map((r) => Object.fromEntries(Object.entries(r).filter(([, v]) => v !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)))).sort((a, b) => ((a.id as string) < (b.id as string) ? -1 : 1)));
const came = async (e: Host) => (await e.once('brought', {})).rows.find((r) => r.of === 'statement')?.line;
const money = async (e: Host) => (await e.once('track', { page: 'money' })).past, paid = (e: Host, text: RegExp) => [...e.store.haps()].find((h) => h.act === 'do' && text.test(h.text ?? ''));
const TXS: Tx[] = [{ day: '2026-12-02', n: 9_000_000, words: 'NEFT SALARY SAMPLE LTD' }, { day: '2026-12-03', n: -45_000, words: 'UPI-SWIGGY-swiggy@okbank' }, { day: '2026-12-09', n: -128_000, words: 'POS SAMPLE BOOKS' }, { day: '2026-12-15', n: -30_000, words: 'UPI-RAPIDO-rapido@okbank' }];

test('What Vidura reads says from which statement and from when to when, and "Take out" leaves the records as they were before', async () => {
  using l = life(); const { e, put } = l; put(account); const before = face(e); assert.equal((await money(e))!.ask!.yes, 'Choose a statement'); const d = await hand(e, paper(TXS)); assert.ok(d.change, d.line); const after = face(e);
  assert.equal(await money(e), undefined, 'Money says nothing of it'); assert.equal(await came(e), 'From a statement, 2 Dec to 15 Dec');
  const o = await out(e); assert.ok(o.ok && o.change); assert.match(o.line!, /You can hand a statement over again/); assert.equal(face(e), before); assert.equal((await money(e))!.ask!.yes, 'Choose a statement', 'it is asked for again');
  await e.run({ do: 'undo', change: o.change! }); assert.equal(face(e), after, 'one Undo brings all of it back');
  await out(e); const again = await hand(e, paper(TXS)); assert.equal(again.line, '4 entries. All are new.'); assert.equal((await out(e)).ok, true); assert.equal((await out(e)).ok, false, 'there is nothing more to take out');
});
test('two statements that overlap are one line, and go together, with an account that one of them made', async () => {
  using l = life(); const { e } = l, before = face(e); await hand(e, paper(TXS)); await hand(e, paper([{ day: '2026-11-20', n: -70_000, words: 'POS SAMPLE SHOES' }], { from: '2026-11-01', to: '2026-11-30', opening: 10_070_000 })); assert.equal(await came(e), 'From 2 statements, 20 Nov to 15 Dec');
  await out(e); assert.equal(face(e), before);
});
test('what they said stays, with the figure they gave: the paper had corrected it', async () => {
  using l = life(); const { e, put } = l; put(account, food); put({ id: 'dinner', act: 'do', state: 'done', text: 'Swiggy', when: { day: '2026-12-03' }, effects: [{ thing: 'account', kind: 'moves', n: -60_000, unit: 'INR' }, { thing: 'food', kind: 'moves', n: 60_000, unit: 'INR' }] }); const before = face(e);
  await hand(e, paper([{ day: '2026-12-03', n: -64_000, words: 'UPI-SWIGGY-swiggy@okbank' }])); assert.equal((e.store.get('dinner') as Happening).effects.find((x) => x.thing === 'food')!.n, 64_000); assert.equal((e.store.get('dinner') as Happening).from!.length, 1); await out(e); assert.equal(face(e), before);
});
test('what they changed on a payment stays, and so does the line it went to', async () => {
  using l = life(); const { e, put } = l; put(account, food); await hand(e, paper(TXS)); const books = paid(e, /books/i)!; put({ ...books, effects: [{ thing: 'account', kind: 'moves', n: -128_000, unit: 'INR' }, { thing: 'food', kind: 'moves', n: 128_000, unit: 'INR' }] }); const swiggy = paid(e, /swiggy/i)!; put({ ...swiggy, text: 'Dinner with Asha' });
  await out(e); const left = [...e.store.haps()].filter((h) => h.act === 'do').map((h) => h.text).sort(); assert.deepEqual(left, ['Dinner with Asha', books.text].sort()); assert.ok([...e.store.haps()].every((h) => !h.from?.some((s) => s.as === 'statement')), 'no paper stands behind it any more');
  for (const h of e.store.haps()) for (const x of h.effects) assert.ok(e.store.find(x.thing), `${x.thing} is still there`); assert.equal(spending(e.store, '2026-12-01', '2026-12-17').total, 173_000);
});
test('a line that they named anew stays, also when nothing is on it any more', async () => {
  using l = life(); const { e, put } = l; put(account); await hand(e, paper(TXS)); const t = e.store.things('line').find((x) => x.id === 'salary')!; put({ ...t, name: 'What Sample pays me' }); await out(e); assert.deepEqual([...e.store.things('line')].map((x) => x.name).sort(), ['Salary account', 'What Sample pays me']);
});
test('a rent that the paper showed paid is a plan again, and the task of a bill is open again', async () => {
  using l = life(); const { e, put } = l; put(account, food, { id: 'rent', role: 'rhythm', name: 'Sample Homes', give: 'fixed', rule: { freq: 'month', from: '2026-11-05', monthDay: 5 }, does: [{ thing: 'account', kind: 'moves', n: -2_200_000, unit: 'INR' }, { thing: 'food', kind: 'moves', n: 2_200_000, unit: 'INR' }] },
    { id: 'wifi', role: 'task', name: 'Sample Fibre', state: 'open' }); put({ id: 'wifiday', act: 'do', thing: 'wifi', state: 'planned', when: { day: '2026-12-10' }, effects: [{ thing: 'account', kind: 'moves', n: -99_900, unit: 'INR' }, { thing: 'food', kind: 'moves', n: 99_900, unit: 'INR' }] }); const before = face(e), rent = () => e.store.between('2026-12-01', '2026-12-31').filter((h) => h.thing === 'rent').map((h) => [h.state, h.when.day]);
  await hand(e, paper([{ day: '2026-12-06', n: -2_200_000, words: 'NEFT SAMPLE HOMES' }, { day: '2026-12-10', n: -99_900, words: 'BILLPAY SAMPLE FIBRE' }])); assert.deepEqual(rent().map((x) => x[0]), ['done']); assert.equal(e.store.thing('wifi').state, 'done');
  l.later(45); const o = await out(e); assert.ok(o.ok); assert.deepEqual(rent(), [['planned', '2026-12-05']], 'also when the history no longer says how it was'); assert.equal(e.store.thing('wifi').state, 'open'); assert.equal((e.store.get('wifiday') as Happening).state, 'planned');
  await e.run({ do: 'undo', change: o.change! }); assert.equal(e.store.thing('wifi').state, 'done'); assert.notEqual(before, '');
});
test('what a mail of the bank told too stays, and only the paper behind it goes', async () => {
  using l = life(); const { e, put } = l; put(account, food); await hand(e, paper(TXS)); const h = paid(e, /swiggy/i)!, mail = { id: 'mail:x1', as: 'bank mail', n: 45_000, at: '2026-12-03 20:10', words: 'Rs 450 debited' }; put({ ...h, from: [...h.from!, mail] });
  await out(e); const left = [...e.store.haps()]; assert.deepEqual(left.map((x) => x.id), [h.id]); assert.deepEqual(left[0].from, [mail]); assert.deepEqual(left[0].effects, h.effects); assert.equal(await came(e), undefined);
});
test('a payment that a mail had only announced is a plan again, and one whose paper was forgotten goes too', async () => {
  using l = life(); const { e, put } = l; put(account, food); put({ id: 'coming', act: 'do', via: 'read', state: 'planned', text: 'Sample Books', when: { day: '2026-12-08' }, from: [{ id: 'mail:x2', as: 'bank mail', n: 128_000, words: 'will be debited' }], effects: [{ thing: 'account', kind: 'moves', n: -128_000, unit: 'INR' }, { thing: 'food', kind: 'moves', n: 128_000, unit: 'INR' }] }); const before = face(e);
  await hand(e, paper(TXS)); assert.equal((e.store.get('coming') as Happening).state, 'done'); await out(e); assert.equal(face(e), before); await hand(e, paper(TXS)); const file = [...e.store.things('file')][0]; await e.run({ do: 'forget', id: file.id }); await out(e); const now = JSON.parse(face(e)) as { id: string; state: string }[]; assert.equal([...e.store.haps()].filter((h) => h.from?.some((s) => s.as === 'statement')).length, 0); assert.ok(!now.some((x) => x.id.startsWith('pay:')));
});
test('years later, and on a device that knows no history, it takes out the same', async () => {
  using l = life(); const { e, put } = l; put(account, food); put({ id: 'tea', act: 'do', state: 'done', text: 'Tea', when: { day: '2026-12-04' }, effects: [{ thing: 'account', kind: 'moves', n: -2_000, unit: 'INR' }, { thing: 'food', kind: 'moves', n: 2_000, unit: 'INR' }] }); await hand(e, paper(TXS)); const swiggy = paid(e, /swiggy/i)!; put({ ...swiggy, text: 'Dinner with Asha' });
  const other = new Store('o', () => NOW + 1); other.restore(structuredClone(e.store.snapshot())); const f = createEngine({ records: other, sql: nodeSql(), me: 'me', clock: () => NOW + 400 * DAY, random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN' }); assert.ok((await f.run({ do: 'takeOut', of: 'statement' })).ok);
  const s = f.store; assert.deepEqual([...s.haps()].map((h) => h.text).sort(), ['Dinner with Asha', 'Tea']); assert.equal(balance(s, s.find('account') as Thing, '2026-12-17'), null, 'the balance came from the paper alone'); assert.deepEqual([...s.things('file')], []); f.stop();
});
test('without a statement there is nothing to take out', async () => { using l = life(); l.put(account); assert.equal((await out(l.e)).ok, false); await l.e.say('Paid 600 for dinner'); assert.equal((await out(l.e)).ok, false); });
