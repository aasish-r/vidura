// "Undo", said, takes back the last thing that was done, also when that was taking something away. And a task that is done late is done once (#73, 4 and 6).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { life as begin } from './acted.ts';
import type { Happening, Id } from '@vidura/core';
import { nameOf } from '../src/answers/rows.ts';
import type { Command } from '../src/api.ts';
import { demoEngine } from '../src/demo.ts';
import { createEngine } from './ai.ts';
import type { Host } from '../src/host.ts';
import { mind } from './hears.ts';

const ms = (wall: string) => Date.parse(`${wall}:00+05:30`);
function life(start = '2026-12-17T10:00') {
  let now = ms(start); const ai = mind(), e = createEngine({ relay: ai.relay, clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN' });
  return { e, ai, set: (wall: string) => { now = ms(wall); e.tick(); } };
}
const task = (e: Host, name: string) => e.store.things('task').find((t) => t.name === name)!;
const plans = (e: Host, id: Id): Happening[] => e.store.touching(id).filter((h) => h.act === 'do' && h.thing === id);
const row = async (e: Host, day: string, name: string) => { const d = await e.once('day', { day }); return [...d.above, ...d.today, ...d.below].filter((r) => r.name === name); };

const GONE: [string, (id: Id) => Command][] = [
  ['its day is taken away', (id) => ({ do: 'move', id, day: null })], ['the day is cleared', () => ({ do: 'clear', day: '2026-12-17' })],
];
for (const [what, take] of GONE) test(`"undo", said after ${what}, puts that back and leaves the task`, async () => {
  const { e } = life(); await e.say('Remind me to call Asha at 5 pm'); const { id } = task(e, 'Call Asha'), was = plans(e, id)[0].when;
  assert.ok((await e.run(take(id))).ok); assert.equal(plans(e, id).length, 0);
  assert.equal((await e.say('undo')).line, 'Back as it was: Call Asha.'); assert.equal(task(e, 'Call Asha')?.state, 'open'); assert.deepEqual(plans(e, id).map((h) => h.when), [was]);
  // Said again, it goes one step further back, to the sentence itself.
  await e.say('undo'); assert.equal(task(e, 'Call Asha'), undefined);
});
test('what a button has put back is not taken back once more by "undo"', async () => {
  const { e } = life(); await e.say('Remind me to buy milk today'); await e.say('Remind me to call Asha at 5 pm'); const { id } = task(e, 'Call Asha');
  const d = await e.run({ do: 'move', id, day: null }); await e.run({ do: 'undo', change: d.change! }); assert.equal(plans(e, id).length, 1);
  await e.say('undo'); assert.equal(task(e, 'Call Asha'), undefined); assert.ok(task(e, 'Buy milk'));
});
/** Taken back by its button, and that taken back too: it stands again, and "undo" means it (#105). */
test('what was taken back and put back again is the last thing that stands, and "undo" means it', async () => {
  const back = async (first: string, second: string) => { const { e } = life(); await e.say(first); const t = await e.say(second), u = await e.run({ do: 'undo', change: t.change! }); assert.ok(u.ok); assert.ok((await e.run({ do: 'undo', change: u.change! })).ok); return { e, t: await e.say('undo') }; };
  const paid = await back('Paid 300 for lunch', 'Paid 600 for dinner'), left = [...paid.e.store.haps()].flatMap((h) => (h.act !== 'said' && h.effects.length ? [nameOf(paid.e.store, h)] : [])); assert.deepEqual(left, ['Lunch'], paid.t.line);
  const ring = await back('Take Metformin every day at 8 pm', 'Remind me to call Asha at 5 pm'); assert.equal(ring.t.state, 'done', ring.t.question?.text); assert.equal(task(ring.e, 'Call Asha'), undefined); assert.equal(ring.e.store.things('rhythm').filter((x) => x.name === 'Metformin').length, 1);
  // Taken back a third time it is gone, and the one before it is meant.
  const { e } = life(); await e.say('Remind me to buy milk today'); const t = await e.say('Remind me to call Asha at 5 pm'); let c = t.change!; for (let i = 0; i < 3; i++) c = (await e.run({ do: 'undo', change: c })).change!;
  await e.say('undo'); assert.equal(task(e, 'Buy milk'), undefined);
});

const NAME = 'Pay the electricity bill', BILL = 'electricity', LATE = Date.UTC(2026, 11, 18, 5), bills = (e: Host) => e.store.touching('bills').filter((h) => h.state === 'done').length;
/** The bill of yesterday, ticked today. */
const late = async () => { const ai = mind(), e = demoEngine({ at: LATE, relay: ai.relay }), before = bills(e); await e.run({ do: 'connect', source: 'model', on: true }); ai.next([{ do: 'undo' }]); assert.equal((await row(e, '2026-12-17', NAME))[0].tick, 'open'); const d = await e.run({ do: 'tick', id: BILL, done: true }); return { e, before, d }; };
test('a task of yesterday that is ticked today is done once: yesterday is not open, and the bill is booked today', async () => {
  const { e, before } = await late(); assert.equal(bills(e), before + 1); assert.deepEqual(plans(e, BILL).map((h) => [h.id, h.state, h.when.day, h.slot]), [['bill1', 'done', '2026-12-18', '2026-12-17']]);
  assert.ok((await row(e, '2026-12-17', NAME)).every((r) => r.tick !== 'open'));
  await e.run({ do: 'tick', id: 'bill1', done: true }); await e.run({ do: 'tick', id: BILL, done: true }); assert.equal(bills(e), before + 1, 'pressed again, on either row');
});
test('a task without money that is ticked a day late stands in today as done, and not in yesterday', async () => {
  const l = life('2026-12-16T09:00'); await l.e.say('Remind me to call Asha at 5 pm'); l.set('2026-12-17T10:00'); await l.e.run({ do: 'tick', id: task(l.e, 'Call Asha').id, done: true });
  assert.deepEqual([(await row(l.e, '2026-12-16', 'Call Asha')).length, (await row(l.e, '2026-12-17', 'Call Asha')).map((r) => r.tick)], [0, ['done']]);
});
test('the late tick taken off, or taken back, puts yesterday where it was', async () => {
  for (const back of [(e: Host) => e.run({ do: 'tick', id: BILL, done: false }), (e: Host, change: string) => e.run({ do: 'undo', change }), async (e: Host) => { const t = await e.say('undo'); assert.match(t.question!.text, /Pay the electricity bill/); await e.run({ do: 'choose', turn: t.id, key: 'undo' }); }]) {   // the example life keeps a clock of its own, so to it this was another day
    const { e, before, d } = await late(); await back(e, d.change!); assert.equal(bills(e), before); assert.deepEqual(plans(e, BILL).map((h) => [h.id, h.state, h.when.day, h.slot]), [['bill1', 'planned', '2026-12-17', undefined]]); assert.equal((await row(e, '2026-12-17', NAME))[0].tick, 'open');
  }
});
test('two records from before this was so: the one left on yesterday shows as done, and a tick on it books nothing', async () => {
  const e = demoEngine({ at: LATE }), t = e.store.thing(BILL), before = bills(e);
  e.change(() => e.store.commit(e.ctx().w.me, [{ ...t, state: 'done', closed: '2026-12-18T10:00' }, { id: `done:${BILL}`, act: 'do', by: e.ctx().w.me, via: 'said', thing: BILL, state: 'done', when: { day: '2026-12-18' }, effects: t.does! }]));
  assert.equal(bills(e), before + 1); assert.equal((await row(e, '2026-12-17', NAME))[0].tick, 'done');
  await e.run({ do: 'tick', id: 'bill1', done: true }); assert.equal(bills(e), before + 1);
});
test('a task with a day gone by and one to come: the tick takes the one to come, as before', async () => {
  const l = life('2026-12-16T09:00'); await l.e.say('Remind me to call Asha at 5 pm'); const { id } = task(l.e, 'Call Asha'); l.set('2026-12-17T10:00');
  l.e.change(() => l.e.store.commit(l.e.ctx().w.me, [{ id: 'more', act: 'do', by: l.e.ctx().w.me, via: 'said', thing: id, state: 'planned', when: { day: '2026-12-18' }, effects: [] }]));
  await l.e.run({ do: 'tick', id, done: true }); assert.equal(plans(l.e, id).find((h) => h.id === 'more')!.state, 'done');
  assert.ok((await row(l.e, '2026-12-16', 'Call Asha')).every((r) => r.tick !== 'open'));
});

// ---- which one "undo" means (#75, 15, 16 and 8)

test('"undo" that is read late means what was done before it was said, and not what came meanwhile', async () => {
  let go = () => {}; const wait = new Promise<void>((ok) => { go = ok; }), e = demoEngine({ relay: async (job) => { if (job !== 'act') return { ok: false, why: 'late' }; await wait; return { ok: true, out: { acts: [{ do: 'undo' }], sure: true } }; } });
  await e.run({ do: 'connect', source: 'model', on: true }); const first = await e.run({ do: 'tick', id: 'review1', done: true }); assert.ok(first.ok);
  const late = e.say('Oh, undo that last one for me if you would'); await new Promise((r) => { setTimeout(r, 20); }); await e.run({ do: 'tick', id: BILL, done: true }); go();
  assert.equal((await late).line, 'Back as it was: Review: Q4 plan.'); assert.equal(e.store.thing(BILL).state, 'done'); assert.equal((e.store.get('review1') as Happening).state, 'planned');
});
test('what was forgotten does not come back, and nothing else goes in its place', async () => {
  const { e } = life(); await e.run({ do: 'write', text: 'The gate code is with Asha' }); await e.say('Lunch 400'); const n = e.store.things('note')[0], spent = () => [...e.store.haps()].filter((h) => h.act !== 'said' && h.effects.length).length; assert.equal(spent(), 1);
  await e.run({ do: 'forget', id: n.id }); assert.equal((await e.say('undo')).line, 'What was forgotten does not come back, so nothing was changed.'); assert.equal(spent(), 1);
});
test('a sentence that was only kept since, or another day: it names the last thing and asks', async () => {
  for (const since of [async (l: ReturnType<typeof life>) => { await l.e.say('Rent 15000 to Divya kal, or was it the day after, who knows'); }, async (l: ReturnType<typeof life>) => { l.set('2026-12-28T10:02'); }]) for (const key of ['undo', 'leave']) {
    const l = life(), spent = () => [...l.e.store.haps()].filter((h) => h.act !== 'said' && h.effects.length).length; await l.e.say('Lunch 400'); await since(l); const t = await l.e.say('undo');
    assert.equal(t.state, 'asking', t.line); assert.match(t.question!.text, /^The last thing that was changed is Lunch, .*10:00\. Shall I take that back\?$/); assert.equal(spent(), 1);
    await l.e.run({ do: 'choose', turn: t.id, key }); assert.equal(spent(), key === 'undo' ? 0 : 1);
    if (key === 'undo') await l.e.run({ do: 'choose', turn: t.id, key }); assert.equal(spent(), key === 'undo' ? 0 : 1);
  }
});
test('while it is still asked whether a secret is in what was said last, "undo" names the older thing and asks', async () => {
  const l = life(), spent = () => [...l.e.store.haps()].filter((h) => h.act !== 'said' && h.effects.length).length; await l.e.say('Lunch 400'); const held = await l.e.say('the wifi password is purple kettle'); assert.ok(held.doubt); const t = await l.e.say('undo');
  assert.equal(t.state, 'asking', t.line); assert.match(t.question!.text, /^The last thing that was changed is Lunch/); assert.equal(spent(), 1);
});
test('a question in between does not make it ask', async () => { const { e, ai } = life(); await e.say('Lunch 400'); await ai.say(e, 'and what is next for me', [{ do: 'plan_now' }]); await ai.say(e, 'what did I spend', [{ do: 'ask_records', kind: 'spent' }]); assert.equal((await e.say('undo')).line, 'Back as it was: Lunch.'); });
test('after an answer that says something and changed nothing, "undo" names the older thing and asks, and takes it only with a yes', async () => {
  for (const kind of ['other', 'medical'] as const) {
    const { e, ai } = life(); await ai.say(e, 'I need a ladder by Friday', [{ do: 'task', what: 'Buy a ladder', until: '2026-12-18' }]); await ai.say(e, `something that Vidura does not do, ${kind}`, [{ do: 'cannot', kind }]);
    const u = await e.say('undo'); assert.equal(u.state, 'asking', kind); assert.match(u.question!.text, /Buy a ladder/); assert.ok(task(e, 'Buy a ladder'), kind);
    assert.ok((await e.run({ do: 'choose', turn: u.id, key: 'undo' })).ok); assert.equal(task(e, 'Buy a ladder'), undefined);
  }
});
test('"undo" said once more under "Shall I take that back?" is the yes, and anything else leaves it', async () => {
  for (const [acts, stands] of [[[{ do: 'undo' }], false], [[{ do: 'words', what: 'No' }], true], [[{ do: 'task', what: 'Call the bank', day: '2026-12-18' }], true]] as const) {
    const { e, ai } = life(); await e.say('Lunch 400'); await ai.say(e, 'write me an essay', [{ do: 'cannot', kind: 'other' }]); assert.equal((await e.say('undo')).state, 'asking'); await ai.say(e, 'my answer', [...acts]);
    assert.equal([...e.store.haps()].some((h) => h.act === 'do' && /lunch/i.test(h.text ?? '')), stands, acts[0].do); assert.equal(!!task(e, 'Call the bank'), acts[0].do === 'task');
  }
});
test('steps that the phone counted are nobody\'s last change', async () => {
  const { e } = life(); await e.say('Lunch 400'); const from = ms('2026-12-15T00:00'), to = ms('2026-12-17T09:00');
  await e.take([{ id: 's', at: to, source: 'steps', kind: 'days', body: { from, to, days: [{ day: '2026-12-16', steps: 4321 }] } }], async () => null); assert.ok(e.store.find('steps'));
  assert.equal((await e.say('undo')).line, 'Back as it was: Lunch.'); assert.equal(e.store.touching('steps').length, 1);
});
test('a medicine that was stopped by mistake is named, and comes back with a yes', async () => {
  const { e, set } = life('2026-12-17T06:01'); await e.say('Remind me to take Thyronorm every day at 7 am'); const m = e.store.things('rhythm')[0]; assert.ok(m); set('2026-12-17T06:02'); assert.ok((await e.run({ do: 'stop', id: m.id })).ok); await e.say('What now');
  const t = await e.say('undo'); assert.equal(t.state, 'asking', t.line); assert.match(t.question!.text, /Thyronorm/); assert.equal(e.store.find(m.id)!.state, 'dropped');
  await e.run({ do: 'choose', turn: t.id, key: 'undo' }); assert.notEqual(e.store.find(m.id)!.state, 'dropped');
});
test('the name in the answer to "undo" goes with its record when that is forgotten', async () => {
  const l = life(); await l.e.say('Remind me to call Asha at 5 pm'); const { id } = task(l.e, 'Call Asha'); l.set('2026-12-18T10:00');
  const asked = await l.e.say('undo'); assert.match(asked.question!.text, /Call Asha/); await l.e.run({ do: 'choose', turn: asked.id, key: 'leave' }); await l.e.run({ do: 'move', id, day: '2026-12-18', at: '19:00' });
  const back = await l.e.say('undo'); assert.equal(back.line, 'Back as it was: Call Asha.'); await l.e.run({ do: 'forget', id });
  for (const t of [asked, back]) assert.ok(!JSON.stringify(l.e.store.get(t.id) ?? '').includes('Call Asha'), JSON.stringify(l.e.store.get(t.id)));
});
test('an "undo" after a question, or after a look ahead that nobody kept, names the older thing and asks', async () => {
  for (const between of [['the plumber?', [], { sure: false, ask: 'Did you pay the plumber?', options: ['Yes', 'No'] }], ['Can I take Friday off?', [{ do: 'choice', kind: 'free', what: 'Take Friday off', day: '2026-12-18' }]]] as const) {
    const l = await begin('2026-12-17T10:00'); await l.say('Lunch 400', [{ do: 'spend', what: 'Lunch', sum: '400' }]); await l.say(...(between as unknown as [string, []])); const t = await l.say('undo', [{ do: 'undo' }]);
    assert.equal(t.state, 'asking', `${between[0]}: ${t.line}`); assert.match(t.question!.text, /^The last thing that was changed is Lunch/); assert.ok([...l.e.store.haps()].some((h) => h.act === 'do' && !l.e.store.isOff(h.id) && h.effects.length));
  }
});
