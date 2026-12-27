// A newer Vidura on another device wrote something that this one would misread. It leaves it alone, says so, and never destroys it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FORMAT, type Happening, type Rec, Store, type Thing } from '@vidura/core';
import { IST, meera, NOW } from '@vidura/core/demo';
import { createEngine } from './ai.ts';
import { load, save } from '../src/saved.ts';
import { ALL } from './every-view.ts';
import { mind } from './hears.ts';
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
/** A question that stands open, and a newer Vidura hangs its own buttons under it. */
async function asked(...options: object[]) {
  const phone = meera(), ai = mind(), e = createEngine({ ...base, records: phone, relay: ai.relay }), laptop = new Store('zzzz', at); laptop.join(phone.snapshot()); phone.receive(laptop.commit('meera', [{ id: 'q', act: 'said', text: 'The bank on Friday', by: 'meera', via: 'said', state: 'done', effects: [], when: { day: '2026-12-17', start: '2026-12-17T16:00' }, reply: { state: 'asking', question: { text: 'Which one do you mean?', options } } } as unknown as Rec]));
  const now = () => JSON.stringify([...phone.recs]); return { e, ai, phone, now, state: () => ((phone.get('q') as Happening).reply as { state: string }).state };
}
test('a button that only a newer Vidura knows writes nothing, says so, and leaves the question open', async () => {
  for (const later of [{ opens: 'people' }, { opens: 'people', sure: true }, { pending: { need: 'wish', kind: 'garden' } }, { opens: 'people', deeds: [] }, { opens: 'people', stands: true }, { deeds: [{ do: 'invite', what: 'Kiran', when: {} }] }]) {
    const { e, now, state } = await asked({ key: 'person', label: 'A person to talk to', ...later }, { key: 'no', label: 'Not now' }), was = now();
    assert.deepEqual(await e.run({ do: 'choose', turn: 'q', key: 'person' }), { ok: false, line: LINE }); assert.equal(now(), was, JSON.stringify(later)); assert.equal(state(), 'asking');
    assert.equal((await e.run({ do: 'choose', turn: 'q', key: 'no' })).ok, true, 'the button beside it is known'); assert.equal(state(), 'kept'); e.stop();
  }
});
test('a button that does something known is followed, whatever a newer Vidura adds to it', async () => {
  const { e, state } = await asked({ key: 'x', label: 'Milk', deeds: [{ do: 'task', what: 'Buy milk', when: {} }], later: { sundays: true } }); assert.equal((await e.run({ do: 'choose', turn: 'q', key: 'x' })).ok, true); assert.equal(state(), 'done');
  assert.match(JSON.stringify([...e.store.recs]), /"Buy milk"/); e.stop();
});
test('a deed with a field that only a newer Vidura knows is not done without it, by a tap or by a yes', async () => {
  const deed = { do: 'task', what: 'Buy milk', when: { day: '2026-12-18' } };
  for (const later of [{ ...deed, unless: 'rain' }, { ...deed, when: { ...deed.when, sunset: true } }, { ...deed, repeat: 'weekly', days: { on: [1], moon: 'full' } }]) for (const option of [{ deeds: [later] }, { deeds: [deed, later] }, { pending: { need: 'time', deed: later } }]) {
    const { e, now, state } = await asked({ key: 'yes', label: 'Yes', ...option }, { key: 'no', label: 'No' }), was = now();
    assert.deepEqual(await e.run({ do: 'choose', turn: 'q', key: 'yes' }), { ok: false, line: LINE }); assert.equal(now(), was, JSON.stringify(option)); await e.say('Yes'); await e.idle(); assert.equal(state(), 'asking'); assert.ok(!e.store.things('task').some((t) => t.name === 'Buy milk')); e.stop();
  }
  const { e, state } = await asked({ key: 'yes', label: 'Yes', deeds: [deed] }); assert.equal((await e.run({ do: 'choose', turn: 'q', key: 'yes' })).ok, true, 'without it the same button is followed'); assert.equal(state(), 'done'); e.stop();
});
test('a yes in words does not close a question whose yes only a newer Vidura knows', async () => {
  const { e, ai, state } = await asked({ key: 'yes', label: 'Yes', opens: 'people' }, { key: 'no', label: 'No' }); await ai.say(e, 'Yes, that one', [], { answers: true }); assert.equal(state(), 'asking'); e.stop();
  const known = await asked({ key: 'yes', label: 'Yes', says: 'yes' }, { key: 'no', label: 'No' }); await known.ai.say(known.e, 'Yes, that one', [], { answers: true }); assert.equal(known.state(), 'done', 'one that is known here is over'); known.e.stop();
});
test('a question that waits for something only a newer Vidura knows spoils none of the sentences after it', async () => {
  for (const pending of [{ need: 'wish', kind: 'garden' }, { need: 'wish', deed: { do: 'task', what: 'x', when: {} } }, { need: 'time', deed: { do: 'invite', what: 'x', when: {} } }]) {
    const { e, ai, phone, state } = await asked({ key: 'no', label: 'Not now' }), h = phone.get('q') as Happening; phone.commit('meera', [{ ...h, reply: { ...(h.reply as object), pending } } as unknown as Rec]);
    for (const words of ['Milk 40', 'Remind me to call Asha tomorrow at 5 pm']) { const t = await e.say(words); assert.equal(t.state, 'done', `${words}: ${t.line}`); } await ai.say(e, 'Not now, please', [], { answers: true }); assert.equal(state(), 'asking'); e.stop();
  }
});
