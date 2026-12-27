// A new goal has an aim and a day. How much is there already is not known until somebody says it, and it is never zero.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createOwn as createEngine, type Told } from './ai.ts';
import { hands } from './hands.ts';
import type { Host } from '../src/host.ts';

const A = (d: Told['do'], more: Partial<Told> = {}): Told => ({ do: d, ...more }), BY = { until: '2027-03-31' } as const;
function start(): { e: Host; say: (text: string, ...acts: Told[]) => ReturnType<Host['say']> } {
  const h = hands(), e = createEngine({ clock: () => Date.parse('2026-12-17T11:12:00Z'), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: h.relay });
  e.change(() => e.store.commit(e.ctx().w.me, [{ id: 'reads:model', role: 'service', name: 'model', by: 'me', via: 'said', state: 'open' }])); return { e, say: (text, ...a) => { h.hear(...a); return e.say(text); } };
}
const trip = A('goal', { what: 'Trip', sum: '60000', ...BY });
const pages = async (e: Host) => { const id = e.store.things('goal')[0].id, line = e.store.things('line').find((t) => t.parent === id)!; return { card: (await e.once('track', { page: 'goals' })).groups[0].cards[0], track: await e.once('track', { page: 'goals' }), goal: await e.once('goal', { id }), line: await e.once('line', { id: line.id }), have: await e.once('haveOwe', {}) }; };

test('a new saving goal says what it aims for, and that nobody has said how much is there', async () => {
  const { e, say } = start(); await say('Save 60,000 for a trip by March', trip); const p = await pages(e);
  assert.deepEqual([p.card.value, p.card.aim, p.card.note, p.card.drawing!.lived, p.card.drawing!.path, p.card.drawing!.target!.full], ['Not said yet', '₹60,000 by 31 March', 'How much is there now?', [], undefined, '₹60,000 · 31 Mar'], 'where it goes is known, and where it stands is not'); assert.equal(p.goal.cards[0].value, 'Not said yet');
  assert.equal(p.line.text, 'Aiming for ₹60,000 by 31 March. How much is there now?'); assert.deepEqual(p.line.drawing!.lived, []); assert.deepEqual(p.line.list, []); assert.deepEqual(p.have.have, []);
  for (const x of [p.track, p.goal, p.line, p.have]) assert.ok(!/₹0|short|behind|on course/i.test(JSON.stringify(x)), JSON.stringify(x));
  const target = e.store.things('line').find((t) => t.target)!; assert.equal(target.line!.start, undefined); assert.equal(target.target!.start, undefined);
});
test('how much is there is a reading of that day, and everything follows from it', async () => {
  for (const act of [A('log', { of: 'Trip', sum: '20000' }), A('log', { what: 'Trip fund', sum: '20000' })]) {
    const { e, say } = start(); await say('Save 60,000 for a trip by March', trip); await say('The trip fund has 20,000 in it', act); const p = await pages(e);
    assert.equal(p.card.value, '₹20,000', JSON.stringify(act)); assert.equal(p.card.note, undefined); assert.equal(p.line.text, '₹20,000 of ₹60,000. The plan is ₹40,000 short for 31 March.'); assert.deepEqual(p.have.have.map((r) => r.right), ['₹20,000']);
    assert.equal(e.store.things('line').filter((t) => t.role === 'line' && t.line!.kind === 'fund').length, 1);
  }
});
test('a goal that is no money starts from its first reading, and is neither reached nor behind before it', async () => {
  const { e, say } = start(); await say('Get to 60 kg by March', A('goal', { what: 'Weight', n: 60, unit: 'kg', ...BY })); let p = await e.once('line', { id: e.store.things('line').find((t) => t.target)!.id }); assert.equal(p.text, 'Aiming for 60 kg by 31 March. Nothing on it yet. The first figure you tell me is its first point.');
  await say('64 kg this morning', A('log', { what: 'Weight', n: 64, unit: 'kg' })); const id = e.store.things('line').find((t) => t.target)!.id;
  for (const [from, n] of [[-2, 65], [-1, 64.5]] as const) await say(`Weight ${n}`, A('log', { what: 'Weight', n, unit: 'kg', in: from })); p = await e.once('line', { id });
  assert.ok(!/reached/.test(p.text), p.text); assert.match(p.text, /^64 kg now\. Aiming for 60 kg by 31 March\./);
});
test('a choice beside a fund whose figure nobody gave says nothing about that fund', async () => {
  const { e, say } = start(); await say('Save 60,000 for a trip by March', trip); const t = await say('Should I buy a coat for 2,000?', A('choice', { what: 'A coat', sum: '2000', kind: 'buy', in: 0 })); assert.equal(t.state, 'choosing'); assert.deepEqual(t.futures!.flatMap((f) => f.lines), []);
});
test('kilos and kilometres are no money, and 60k is', async () => {
  for (const [said, act, unit, value] of [['Get to 60 kg by March', A('goal', { what: 'Weight', n: 60, unit: 'kg', ...BY }), 'g', 60_000], ['Run 10k by March', A('goal', { what: 'Run', n: 10, unit: 'km', ...BY }), 'm', 10_000], ['Save 60k for a trip by March', A('goal', { what: 'Trip', sum: '60000', ...BY }), 'INR', 6_000_000]] as const) {
    const { e, say } = start(), t = await say(said, act), l = e.store.things('line').find((x) => x.target)!; assert.deepEqual([l.line!.unit, l.target!.value], [unit, value], said); assert.ok(!/₹60 |₹10 /.test(JSON.stringify(t.line)), JSON.stringify(t.line));
  }
});
test('a balance that is said is a reading: of an account by name, and a loan is what is still owed', async () => {
  const { e, say } = start(); e.change(() => e.store.commit(e.ctx().w.me, [{ id: 'account', role: 'line', name: 'Salary account', by: 'me', via: 'said', line: { unit: 'INR', shape: 'level', kind: 'account' } }, { id: 'bike', role: 'line', name: 'Bike loan', by: 'me', via: 'said', line: { unit: 'INR', shape: 'level', kind: 'loan' } }]));
  const a = await say('My account has 40,000', A('log', { what: 'Account', sum: '40000' })); assert.equal(a.state, 'done'); await say('Bike loan is at 50,000', A('log', { what: 'Bike loan', sum: '50000' })); await say('Trip photos 20', A('log', { what: 'Account photos', n: 20 }));
  const h = await e.once('haveOwe', {}); assert.deepEqual([h.have.map((r) => r.right), h.owe.map((r) => r.right), h.free?.text], [['₹40,000'], ['₹50,000'], 'Not promised yet: ₹40,000']);
  await e.run({ do: 'undo', change: a.change! }); assert.deepEqual((await e.once('haveOwe', {})).have, []);
});
const monthly = A('goal', { what: 'Trip', sum: '5000', every: 'month', in: 0 });
test('a goal that is forgotten takes its monthly deposit with it, and nothing leaves the account for it any more (#73)', async () => {
  const { e, say } = start(); await say('Save 60,000 for a trip by March', trip); await say('Save 5,000 every month for the trip', monthly); const [goal] = e.store.things('goal'), coming = async () => (await e.once('track', { page: 'money' })).coming.map((r) => r.name); assert.equal(e.store.things('rhythm').length, 1); assert.ok((await coming()).length);
  const d = await e.run({ do: 'forget', id: goal.id }); assert.equal(d.line, 'Forgotten, and what was to be put in each time with it. 2 things you said about it still stand among your words.'); assert.deepEqual([e.store.things('rhythm').length, e.store.things('line').some((l) => l.line!.kind === 'fund'), await coming()], [0, false, []]);
});
test('what was put in stays with its line when the goal is forgotten, and only what was to come goes', async () => {
  const { e, say } = start(); await say('Save 60,000 for a trip by March', trip); await say('Save 5,000 every month for the trip', monthly); const [r] = e.store.things('rhythm'), first = e.ctx().s.between('2026-12-17', '2027-02-01').filter((h) => h.thing === r.id); await e.run({ do: 'tick', id: first[0].id, done: true }); await e.run({ do: 'move', id: first[1].id, day: '2027-01-20' });
  const fund = e.store.things('line').find((l) => l.line!.kind === 'fund')!.id; await e.run({ do: 'forget', id: e.store.things('goal')[0].id }); const left = e.ctx().s.between('2026-12-01', '2027-06-01').filter((h) => h.act === 'do'); assert.deepEqual(left.map((h) => [h.id, h.state]), [[first[0].id, 'done']]); assert.ok(e.store.find(fund)); assert.equal(e.store.things('rhythm').length, 0);
});
test('a goal that was changed by hand after its sentence was taken back stays when the last deposit goes (#63)', async () => {
  const { e, say } = start(), one = await say('Save 60,000 for a trip by March', trip), two = await say('Save 5,000 every month for the trip', monthly); await e.run({ do: 'undo', change: one.change! }); const [goal] = e.store.things('goal'); assert.ok(goal);
  assert.ok((await e.run({ do: 'edit', id: goal.id, set: { due: { day: '2027-05-31' } } } as never)).ok); await e.run({ do: 'undo', change: two.change! }); assert.equal(e.store.find(goal.id)?.due?.day, '2027-05-31');
});
