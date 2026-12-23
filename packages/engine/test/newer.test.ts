// A newer Vidura on another device wrote something that this one would misread. It leaves it alone, says so, and never destroys it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FORMAT, type Happening, type Rec, Store, type Thing } from '@vidura/core';
import { IST, meera, NOW } from '@vidura/core/demo';
import { createEngine } from '../src/host.ts';
import { load, save } from '../src/saved.ts';
import { ALL } from './every-view.ts';
import { nodeSql } from './node-sql.ts';

/** One more than this version understands. */
const NEXT = FORMAT + 1;

const at = () => NOW * 60_000, base = { clock: at, random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: IST, locale: 'en-IN', me: 'meera' };
/** The laptop is newer. What it writes reaches the phone, which is the older one, as a change. */
function two(...recs: (Rec | ((s: Store) => Rec))[]) {
  const phone = meera(), laptop = new Store('zzzz', at); laptop.join(phone.snapshot());
  const change = laptop.commit('meera', recs.map((r) => (typeof r === 'function' ? r(laptop) : r))); phone.receive(change);
  return { phone, laptop, change, e: createEngine({ ...base, records: phone }) };
}
const LINE = 'A newer Vidura wrote it. Update this one, and it is shown.';
const marked = (id: string) => (s: Store): Rec => ({ ...s.get(id)!, format: NEXT, later: { evening: '20:00' } }) as unknown as Rec;
const same = (a: Store, b: Store, id: string) => assert.deepEqual(a.recs.get(id), b.recs.get(id));

test('a record that a newer Vidura marked is in no page, the bell says why, and nothing offers to destroy it', async () => {
  const { e, phone, laptop } = two({ id: 'zebra', role: 'rhythm', name: 'Zebra tablets', by: 'meera', via: 'said', rule: { freq: 'day', from: '2026-12-01', at: '08:00' }, format: NEXT });
  assert.equal(phone.find('zebra'), undefined); assert.ok(!phone.between('2026-12-17', '2026-12-17').some((h) => h.thing === 'zebra'), 'a rule that is half understood gives no days');
  for (const [view, inputs] of ALL) for (const input of inputs) await e.once(view as 'day', input as never);
  const row = (await e.once('bell', {})).questions.find((q) => q.id === 'aside:newer')!; assert.match(row.title, /Zebra tablets/); assert.equal(row.asks!.text, LINE); assert.deepEqual(row.asks!.options, []);
  assert.deepEqual((await e.once('find', { words: 'zebra' })).groups.flatMap((g) => g.rows.map((r) => r.name)), ['Zebra tablets']);
  for (const paper of ['zebra', 'newer']) assert.equal((await e.run({ do: 'paper', paper, key: 'aside', option: 'forget' })).ok, false); assert.equal((await e.run({ do: 'forget', id: 'zebra' })).ok, false);
  same(phone, laptop, 'zebra'); e.stop();
});
test('many of them are one line, and a broken one beside them can still be forgotten', async () => {
  const n = (i: number): Rec => ({ id: `new${i}`, role: 'note', name: `Later ${i}`, by: 'meera', via: 'said', format: NEXT + i }), { e, phone } = two(...Array.from({ length: 7 }, (_, i) => n(i)), { id: 'bad', role: 'note', name: 'Broken', text: 4, by: 'meera', via: 'said' } as unknown as Rec);
  const rows = (await e.once('bell', {})).questions.filter((q) => q.id.startsWith('aside:')); assert.deepEqual(rows.map((r) => [r.id, r.asks!.options.length]), [['aside:newer', 0], ['aside:bad', 1]]);
  assert.equal(rows[0].title, 'Seven records cannot be shown: "Later 0", "Later 1", "Later 2".'); assert.match(rows[0].asks!.text, /wrote them/);
  assert.equal((await e.run({ do: 'paper', paper: 'bad', key: 'aside', option: 'forget' })).ok, true); assert.equal(phone.aside().length, 7); e.stop();
});
test('an older Vidura never writes over a marked record, whoever asks: the rest of the change is kept', () => {
  const { phone, laptop } = two(marked('account')), was = phone.recs.get('account'), paid: Happening = { id: 'paid', act: 'do', text: 'Tea', state: 'done', by: 'meera', via: 'said', when: { day: '2026-12-17' }, effects: [{ thing: 'account', kind: 'moves', n: -2000, unit: 'INR' }, { thing: 'food', kind: 'moves', n: 2000, unit: 'INR' }] };
  const afresh: Thing = { id: 'account', role: 'line', name: 'Account', by: 'meera', via: 'said', line: { unit: 'INR', shape: 'level', kind: 'account' } };
  const both = phone.commit('meera', [afresh, paid]); assert.ok(both.ops.length && both.ops.every((o) => o.id === 'paid')); laptop.receive(both); assert.ok(laptop.get('paid'), 'what was said counts on the newer device');
  assert.deepEqual(phone.commit('meera', [afresh]).ops, [], 'nothing was kept, and nobody can call it ok'); assert.deepEqual(phone.commit('meera', [{ id: 'account', gone: true }]).ops, []);
  assert.equal(phone.recs.get('account'), was); same(phone, laptop, 'account');
});
test('a sentence about something only a newer Vidura can read opens every page and leaves it whole', async () => {
  for (const text of ['Slept 7 hours', 'Weight 61.2 kg', 'Spent 120 on tea', 'My balance is 40,000']) {
    const { e, phone, laptop } = two(marked('sleep'), marked('weight'), marked('account'), marked('food')); await e.say(text); await e.idle();
    for (const id of ['sleep', 'weight', 'account', 'food']) if (laptop.recs.has(id)) same(phone, laptop, id);
    for (const [view, inputs] of ALL) for (const input of inputs) await e.once(view as 'day', input as never); e.stop();
  }
});
test('an undo here leaves alone what a newer Vidura has marked since, and says so', async () => {
  const phone = meera(), laptop = new Store('zzzz', at), e = createEngine({ ...base, records: phone }), made = phone.commit('meera', [{ id: 'tea', role: 'note', name: 'Tea', by: 'meera', via: 'said' }, { id: 'jam', role: 'note', name: 'Jam', by: 'meera', via: 'said' }]);
  laptop.join(phone.snapshot()); phone.receive(laptop.commit('meera', [{ ...laptop.thing('tea'), format: NEXT }]));
  const d = await e.run({ do: 'undo', change: made.at }); assert.equal(d.line, LINE); assert.equal(phone.get('jam'), undefined); assert.ok(!phone.recs.get('tea')!.gone); same(phone, laptop, 'tea'); e.stop();
});
test('the mark holds after a restart, and is gone when the newer Vidura takes it away', async () => {
  const { phone, laptop } = two(marked('goa')), sql = nodeSql(), life = load(sql, at, () => 'aaaa'); life.store.join(phone.snapshot()); save(sql, life);
  const again = load(sql, at, () => 'aaaa').store; assert.equal(again.find('goa'), undefined); assert.ok(again.newer('goa')); same(again, laptop, 'goa');
  // The laptop of this test is no newer than this code, so what a newer one would send is written by hand.
  const { at: stamp } = laptop.commit('meera', [{ id: 'x', role: 'note', name: 'x', by: 'meera', via: 'said' }]); again.receive({ at: stamp, by: 'meera', ops: [{ id: 'goa', f: 'format', v: undefined }] }); assert.ok(again.find('goa')); assert.equal(again.newer('goa'), false); assert.deepEqual((again.find('goa') as unknown as { later: unknown }).later, { evening: '20:00' });
});
