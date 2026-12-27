// A new goal has an aim and a day. How much is there already is not known until somebody says it, and it is never zero.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { createEngine, type Host } from '../src/host.ts';

const A = (d: Act['do'], more: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...more });
function start(): { e: Host; say: (text: string, ...acts: Act[]) => ReturnType<Host['say']> } {
  let acts: Act[] = []; const e = createEngine({ clock: () => Date.parse('2026-12-17T11:12:00Z'), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: async (job) => (job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'late' }) });
  e.change(() => e.store.commit(e.ctx().w.me, [{ id: 'reads:model', role: 'service', name: 'model', by: 'me', via: 'said', state: 'open' }])); return { e, say: (text, ...a) => { acts = a; return e.say(text); } };
}
/** A goal with its fund, and what is put in each month, as they lie in a vault from before money rested (#142). */
const saved = (e: Host, monthly = false) => { const by = e.ctx().w.me, own = { by, via: 'said' as const, made: '2026-12-01T09:00' }, put = [{ thing: 'account', kind: 'moves' as const, n: -500_000, unit: 'INR' }, { thing: 'fund', kind: 'moves' as const, n: 500_000, unit: 'INR' }]; e.change(() => e.store.commit(by, [
  { id: 'account', role: 'line', name: 'Account', ...own, line: { unit: 'INR', shape: 'level', kind: 'account' } }, { id: 'trip', role: 'goal', name: 'Trip', ...own, due: { day: '2027-03-31' } }, { id: 'fund', role: 'line', name: 'Trip', ...own, parent: 'trip', page: 'money', line: { unit: 'INR', shape: 'level', kind: 'fund' }, target: { value: 6_000_000, by: '2027-03-31', since: '2026-12-01' } },
  ...(monthly ? [{ id: 'deposit', role: 'rhythm' as const, name: 'Trip', ...own, serves: 'fund', rule: { freq: 'month' as const, monthDay: 17, from: '2026-12-17' }, does: put }] : [])])); };

test('a goal that is no money starts from its first reading, and is neither reached nor behind before it', async () => {
  const { e, say } = start(); await say('Get to 60 kg by March', A('goal', { what: 'weight', amount: '60 kg', day: '2027-03' })); let p = await e.once('line', { id: e.store.things('line').find((t) => t.target)!.id }); assert.equal(p.text, 'Aiming for 60 kg by 31 March. Nothing here yet.');
  await say('64 kg this morning', A('log', { what: 'weight', amount: '64 kg', day: 'today' })); const id = e.store.things('line').find((t) => t.target)!.id;
  for (const [day, v] of [['2026-12-15', '65 kg'], ['2026-12-16', '64.5 kg']]) await say(`Weight ${v}`, A('log', { what: 'weight', amount: v, day })); p = await e.once('line', { id });
  assert.ok(!/reached/.test(p.text), p.text); assert.match(p.text, /^64 kg now\. Aiming for 60 kg by 31 March\./);
});
test('a choice beside a fund whose figure nobody gave says nothing about that fund', async () => {
  const { e, say } = start(); saved(e); const t = await say('Should I buy a coat for 2,000?', A('choice', { what: 'a coat', amount: '2,000', day: 'today' })); assert.equal(t.state, 'choosing'); assert.deepEqual(t.futures!.flatMap((f) => f.lines), []);
});
test('a saving goal is kept in its words, with its last day, no fund and no question for a sum (#142)', async () => {
  for (const [said, amount, name] of [['Save 60k for a trip by March', '60k', 'Trip, ₹60,000'], ['I want to save for a trip by March', '', 'Trip']] as const) { const { e, say } = start(), t = await say(said, A('goal', { what: 'trip', amount, day: '2027-03' })); assert.equal(t.question, undefined, said); assert.doesNotMatch(t.line!, /How much/, said); assert.deepEqual(e.store.things('goal').map((g) => [g.name, g.due?.day]), [[name, '2027-03-31']]); assert.equal(e.store.things('line').length, 0); }
  const { e, say } = start(); await say('Save 5,000 every month for the trip', A('goal', { what: 'trip', amount: '5,000', repeat: 'monthly', day: '2027-01-01' })); assert.deepEqual(e.store.things('rhythm').map((r) => [r.name, r.rule!.freq, r.does]), [['Trip, ₹5,000', 'month', undefined]]);
});
test('kilos and kilometres are no money', async () => {
  for (const [said, act, unit, value] of [['Get to 60 kg by March', A('goal', { what: 'weight', amount: '60 kg', day: '2027-03' }), 'g', 60_000], ['Run 10k by March', A('goal', { what: 'run', amount: '10k', day: '2027-03' }), 'm', 10_000]] as const) {
    const { e, say } = start(), t = await say(said, act), l = e.store.things('line').find((x) => x.target)!; assert.deepEqual([l.line!.unit, l.target!.value], [unit, value], said); assert.ok(!/₹60 |₹10 /.test(JSON.stringify(t.line)), JSON.stringify(t.line));
  }
});
test('a goal that is forgotten takes its monthly deposit with it, and nothing leaves the account for it any more (#73)', async () => {
  const { e } = start(); saved(e, true); const [goal] = e.store.things('goal'), coming = () => e.store.between('2026-12-17', '2027-02-28').filter((h) => h.state === 'planned' && h.effects.some((x) => x.kind === 'moves')); assert.equal(e.store.things('rhythm').length, 1); assert.ok(coming().length);
  const d = await e.run({ do: 'forget', id: goal.id }); assert.equal(d.line, 'Forgotten, and what was to be put in each time with it.'); assert.deepEqual([e.store.things('rhythm').length, e.store.things('line').some((l) => l.line!.kind === 'fund'), coming()], [0, false, []]);
});
test('what was put in stays with its line when the goal is forgotten, and only what was to come goes', async () => {
  const { e } = start(); saved(e, true); const [r] = e.store.things('rhythm'), first = e.ctx().s.between('2026-12-17', '2027-02-01').filter((h) => h.thing === r.id); await e.run({ do: 'tick', id: first[0].id, done: true }); await e.run({ do: 'move', id: first[1].id, day: '2027-01-20' });
  const fund = e.store.things('line').find((l) => l.line!.kind === 'fund')!.id; await e.run({ do: 'forget', id: e.store.things('goal')[0].id }); const left = e.ctx().s.between('2026-12-01', '2027-06-01').filter((h) => h.act === 'do'); assert.deepEqual(left.map((h) => [h.id, h.state]), [[first[0].id, 'done']]); assert.ok(e.store.find(fund)); assert.equal(e.store.things('rhythm').length, 0);
});
