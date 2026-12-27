// A new goal has an aim and a day. How much is there already is not known until somebody says it, and it is never zero.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { createEngine } from './ai.ts';
import type { Host } from '../src/host.ts';

const A = (d: Act['do'], more: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...more });
function start(): { e: Host; say: (text: string, ...acts: Act[]) => ReturnType<Host['say']> } {
  let acts: Act[] = []; const e = createEngine({ clock: () => Date.parse('2026-12-17T11:12:00Z'), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: async (job) => (job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'late' }) });
  e.change(() => e.store.commit(e.ctx().w.me, [{ id: 'reads:model', role: 'service', name: 'model', by: 'me', via: 'said', state: 'open' }])); return { e, say: (text, ...a) => { acts = a; return e.say(text); } };
}
const trip = A('goal', { what: 'trip', amount: '60,000', day: '2027-03' });
const pages = async (e: Host) => { const id = e.store.things('goal')[0].id, line = e.store.things('line').find((t) => t.parent === id)!; return { card: (await e.once('track', { page: 'goals' })).groups[0].cards[0], track: await e.once('track', { page: 'goals' }), goal: await e.once('goal', { id }), line: await e.once('line', { id: line.id }), have: await e.once('haveOwe', {}) }; };

test('a new saving goal says what it aims for, and that nobody has said how much is there', async () => {
  const { e, say } = start(); await say('Save 60,000 for a trip by March', trip); const p = await pages(e);
  assert.deepEqual([p.card.value, p.card.aim, p.card.note, p.card.drawing!.lived, p.card.drawing!.path, p.card.drawing!.target!.full], ['Not said yet', '₹60,000 by 31 March', 'How much is there now?', [], undefined, '₹60,000 · 31 Mar'], 'where it goes is known, and where it stands is not'); assert.equal(p.goal.cards[0].value, 'Not said yet');
  assert.equal(p.line.text, 'Aiming for ₹60,000 by 31 March. How much is there now?'); assert.deepEqual(p.line.drawing!.lived, []); assert.deepEqual(p.line.list, []); assert.deepEqual(p.have.have, []);
  for (const x of [p.track, p.goal, p.line, p.have]) assert.ok(!/₹0|short|behind|on course/i.test(JSON.stringify(x)), JSON.stringify(x));
  const target = e.store.things('line').find((t) => t.target)!; assert.equal(target.line!.start, undefined); assert.equal(target.target!.start, undefined);
});
test('how much is there is a reading of that day, and everything follows from it', async () => {
  for (const amount of ['20,000', '₹20,000', '20k']) {
    const { e, say } = start(); await say('Save 60,000 for a trip by March', trip); await say(`The trip fund has ${amount} in it`, A('log', { what: 'trip fund', amount })); const p = await pages(e);
    assert.equal(p.card.value, '₹20,000', amount); assert.equal(p.card.note, undefined); assert.equal(p.line.text, '₹20,000 of ₹60,000. The plan is ₹40,000 short for 31 March.'); assert.deepEqual(p.have.have.map((r) => r.right), ['₹20,000']);
    assert.equal(e.store.things('line').filter((t) => t.role === 'line' && t.line!.kind === 'fund').length, 1);
  }
});
test('a goal that is no money starts from its first reading, and is neither reached nor behind before it', async () => {
  const { e, say } = start(); await say('Get to 60 kg by March', A('goal', { what: 'weight', amount: '60 kg', day: '2027-03' })); let p = await e.once('line', { id: e.store.things('line').find((t) => t.target)!.id }); assert.equal(p.text, 'Aiming for 60 kg by 31 March. Nothing on it yet. The first figure you tell me is its first point.');
  await say('64 kg this morning', A('log', { what: 'weight', amount: '64 kg', day: 'today' })); const id = e.store.things('line').find((t) => t.target)!.id;
  for (const [day, v] of [['2026-12-15', '65 kg'], ['2026-12-16', '64.5 kg']]) await say(`Weight ${v}`, A('log', { what: 'weight', amount: v, day })); p = await e.once('line', { id });
  assert.ok(!/reached/.test(p.text), p.text); assert.match(p.text, /^64 kg now\. Aiming for 60 kg by 31 March\./);
});
test('a choice beside a fund whose figure nobody gave says nothing about that fund', async () => {
  const { e, say } = start(); await say('Save 60,000 for a trip by March', trip); const t = await say('Should I buy a coat for 2,000?', A('choice', { what: 'a coat', amount: '2,000', day: 'today' })); assert.equal(t.state, 'choosing'); assert.deepEqual(t.futures!.flatMap((f) => f.lines), []);
});
test('kilos and kilometres are no money, and 60k is', async () => {
  for (const [said, act, unit, value] of [['Get to 60 kg by March', A('goal', { what: 'weight', amount: '60 kg', day: '2027-03' }), 'g', 60_000], ['Run 10k by March', A('goal', { what: 'run', amount: '10k', day: '2027-03' }), 'm', 10_000], ['Save 60k for a trip by March', A('goal', { what: 'trip', amount: '60k', day: '2027-03' }), 'INR', 6_000_000]] as const) {
    const { e, say } = start(), t = await say(said, act), l = e.store.things('line').find((x) => x.target)!; assert.deepEqual([l.line!.unit, l.target!.value], [unit, value], said); assert.ok(!/₹60 |₹10 /.test(JSON.stringify(t.line)), JSON.stringify(t.line));
  }
});
test('a balance that is said is a reading: of an account by name, and a loan is what is still owed', async () => {
  const { e, say } = start(); e.change(() => e.store.commit(e.ctx().w.me, [{ id: 'account', role: 'line', name: 'Salary account', by: 'me', via: 'said', line: { unit: 'INR', shape: 'level', kind: 'account' } }, { id: 'bike', role: 'line', name: 'Bike loan', by: 'me', via: 'said', line: { unit: 'INR', shape: 'level', kind: 'loan' } }]));
  const a = await say('My account has 40,000', A('log', { what: 'account', amount: '40,000' })); assert.equal(a.state, 'done'); await say('Bike loan is at 50,000', A('log', { what: 'bike loan', amount: '₹50,000' })); await say('Trip photos 20', A('log', { what: 'account photos', amount: '20' }));
  const h = await e.once('haveOwe', {}); assert.deepEqual([h.have.map((r) => r.right), h.owe.map((r) => r.right), h.free?.text], [['₹40,000'], ['₹50,000'], 'Not promised yet: ₹40,000']);
  await e.run({ do: 'undo', change: a.change! }); assert.deepEqual((await e.once('haveOwe', {})).have, []);
});
const monthly = A('goal', { what: 'trip', amount: '5,000', repeat: 'monthly', day: 'today' });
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
