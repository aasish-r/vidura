// Which fund gives way when money is spent that no plan knew of (docs/decisions/062). Every life here starts empty and is only spoken to:
// the example life carries the mark from its first day, and that is why nobody saw that nobody else ever had it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import type { Happening, Rec, Thing } from '@vidura/core';
import { IST, NOW } from '@vidura/core/demo';
import type { Turn } from '../src/api.ts';
import { createOwn as createEngine } from './ai.ts';
import type { Host } from '../src/host.ts';

const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
/** What a model makes of a sentence. Its numbers are hidden from it on the way, so this one is told what was said. */
function reading(said: string): Act | undefined {
  const save = /^Save ([\d,]+) (?:a|every) month for (?:a )?(\w+)/.exec(said), aim = /^Save ([\d,]+) for (\w+) by March/.exec(said), buy = /buy (\w+) for ([\d,]+)/.exec(said);
  return save ? A('goal', { what: save[2], amount: save[1], repeat: 'monthly' }) : aim ? A('goal', { what: aim[2], amount: aim[1], day: '2027-03' }) : buy ? A('choice', { what: `buy ${buy[1]}`, amount: buy[2] }) : /account has/.test(said) ? A('log', { what: 'account', amount: '40,000', day: 'today' }) : /dinner/.test(said) ? A('spend', { what: 'dinner', amount: '600', day: 'today' }) : undefined;
}
async function life(...said: string[]): Promise<{ e: Host; last: Turn; say(words: string): Promise<Turn> }> {
  let now = ''; const e = createEngine({ clock: () => NOW * 60_000, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: IST, locale: 'en-IN', relay: async (job) => { const act = reading(now); return job === 'understand' && act ? { ok: true, out: { acts: [act], unsure: 'none' } } : { ok: false, why: 'late' }; } });
  const say = (words: string) => { now = words; return e.say(words); }; await e.run({ do: 'connect', source: 'model', on: true }); let last!: Turn; for (const s of said) last = await say(s); return { e, last, say };
}
const GOA = 'Save 10,000 a month for Goa', LAPTOP = 'Save 5,000 every month for a laptop', SHOES = 'Should I buy shoes for 5,000?', LAMP = 'Should I buy lamp for 2,000?';
const costs = (t: Turn) => { assert.equal(t.state, 'choosing', t.line); return t.futures![0].costs.map((x) => x.text); };
const goal = (e: Host, name: string) => e.store.things('goal').find((t) => t.name === name)!, fund = (e: Host, name: string) => e.store.things('line').find((t) => t.line!.kind === 'fund' && t.name === name)!;
const marks = (e: Host) => e.store.things('line').filter((t) => t.takesSpare).map((t) => t.name), giving = async (e: Host, name: string) => (await e.once('goal', { id: goal(e, name).id })).giving;

test('a monthly sum for a goal is a deposit that is planned, said again it is changed, and a figure joins the same goal', async () => {
  const { e, last, say } = await life(GOA); assert.equal(last.line, 'Goa, ₹10,000 monthly, from Fri 1 Jan.');
  await say('Save 1,20,000 for Goa by March'); await say('Save 12,000 a month for Goa');
  assert.deepEqual([e.store.things('goal').length, e.store.things('line').filter((t) => t.line!.kind === 'fund').length], [1, 1]); assert.equal(fund(e, 'Goa').target!.value, 12_000_000);
  const next = e.store.between('2026-12-17', '2027-02-28').filter((h) => h.effects.some((x) => x.thing === fund(e, 'Goa').id)); assert.deepEqual(next.map((h) => [h.when.day, h.effects.map((x) => x.n)]), [['2027-01-01', [-1_200_000, 1_200_000]], ['2027-02-01', [-1_200_000, 1_200_000]]]);
});
test('one goal of their own gives way without a question, and the cost names it', async () => {
  const { e, last } = await life(GOA, SHOES); assert.deepEqual(costs(last), ["₹5,000 out of January's Goa deposit"]); assert.match(last.line!, /Goa/); assert.deepEqual(marks(e), []);
  assert.ok((await e.run({ do: 'choose', turn: last.id, key: 'yes' })).ok); const jan = e.store.between('2027-01-01', '2027-01-01').find((h) => h.effects.some((x) => x.thing === fund(e, 'Goa').id))!; assert.deepEqual(jan.effects.map((x) => x.n), [-500_000, 500_000]);
  const bought = e.store.between('2026-12-17', '2026-12-17').filter((h) => h.act === 'do' && h.effects.length); assert.deepEqual(bought.map((h) => h.effects.filter((x) => x.kind === 'moves').map((x) => x.n)), [[-500_000, 500_000]], 'paid once');
  assert.deepEqual(await giving(e, 'Goa'), { id: fund(e, 'Goa').id, text: 'Spending outside the plan comes out of the next deposit here.' });
});
test('of several the choice asks once, keeps the answer as the mark, and one Undo takes it back', async () => {
  const { e, last, say } = await life(GOA, LAPTOP, SHOES); assert.equal(last.state, 'asking'); assert.equal(last.question!.text, 'Which one gives way?'); assert.deepEqual(last.question!.options.map((o) => o.label), ['Goa', 'Laptop']);
  const d = await e.run({ do: 'choose', turn: last.id, key: 'o2' }), t = await e.once('turn', { id: last.id }); assert.ok(d.ok && d.change); assert.deepEqual(costs(t), ["₹5,000 out of January's Laptop deposit"]); assert.equal(t.gives, 'Laptop gives way from now on.'); assert.deepEqual(marks(e), ['Laptop']);
  assert.deepEqual(costs(await say(LAMP)), ["₹2,000 out of January's Laptop deposit"], 'not asked again');
  assert.ok((await e.run({ do: 'undo', change: d.change! })).ok); assert.deepEqual(marks(e), []); assert.equal((await say(LAMP)).state, 'asking');
});
test('the mark is seen and moved on the page of a goal, in one change', async () => {
  const { e } = await life(GOA, LAPTOP); assert.match((await giving(e, 'Goa'))!.text, /^Not chosen yet/);
  const one = await e.run({ do: 'edit', id: fund(e, 'Goa').id, set: { givesWay: true } }); assert.ok(one.ok); assert.equal(one.line, 'Goa gives way from now on.'); assert.deepEqual([marks(e), (await giving(e, 'Goa'))!.button], [['Goa'], undefined]); assert.equal((await giving(e, 'Laptop'))!.text, 'Spending outside the plan comes out of the next deposit for Goa.');
  const two = await e.run({ do: 'edit', id: fund(e, 'Laptop').id, set: { givesWay: true } }); assert.deepEqual(marks(e), ['Laptop']); await e.run({ do: 'undo', change: two.change! }); assert.deepEqual(marks(e), ['Goa']);
  assert.equal((await e.run({ do: 'edit', id: goal(e, 'Goa').id, set: { givesWay: true } })).ok, false, 'a goal is no fund');
});
/** Nothing that is said can share a fund in this release, so another device writes it. */
async function shared() {
  const { e, say } = await life(), by = e.ctx().w.me, base = { by, via: 'said' as const }, unit = 'INR';
  e.change(() => e.store.commit(by, [{ id: 'arjun', role: 'person', name: 'Arjun', ...base }, { id: 'account', role: 'line', name: 'Account', ...base, line: { unit, shape: 'level', kind: 'account' } }, { id: 'home', role: 'goal', name: 'Home', with: 'arjun', ...base }, { id: 'homefund', role: 'line', name: 'Home', parent: 'home', with: 'arjun', ...base, line: { unit, shape: 'level', kind: 'fund' } },
    { id: 'jan', act: 'do', state: 'planned', text: 'Deposit', with: 'arjun', ...base, when: { day: '2027-01-01' }, effects: [{ thing: 'arjun', kind: 'moves', n: -800_000, unit }, { thing: 'homefund', kind: 'moves', n: 800_000, unit }] } as Happening] as Rec[])); return { e, say };
}
test('a fund that is shared gives way only when the person marked it', async () => {
  const { e, say } = await shared(); assert.deepEqual(costs(await say(SHOES)), ['₹5,000 from the account']); assert.deepEqual(marks(e), []);
  assert.equal((await giving(e, 'Home'))!.button, 'Let this one give way'); await e.run({ do: 'edit', id: 'homefund', set: { givesWay: true } }); assert.deepEqual(costs(await say(SHOES)), ["₹5,000 out of January's Home deposit"]);
});
test('no fund, or none that anything goes into: the account is named, or that its balance is not known, and nothing is made up', async () => {
  for (const before of [[], ['Save 1,20,000 for Goa by March']]) { const { last } = await life(...before, SHOES); assert.deepEqual(costs(last), ['₹5,000 from the account']); assert.match(last.futures![0].next!, /^I know no balance/); assert.doesNotMatch(last.line!, /Goa/); }
  const { last: two } = await life('Save 2,00,000 for Japan by March', GOA, SHOES); assert.deepEqual(costs(two), ["₹5,000 out of January's Goa deposit"], 'one that nothing goes into is no question');
  const { last } = await life('Paid 600 for dinner', 'My account has 40,000', SHOES); assert.deepEqual(costs(last), ['₹5,000 from the account']); assert.equal(last.futures![0].next, undefined);
});
test('a mark on a fund that was dropped or reached counts as none', async () => {
  for (const end of ['dropped', 'reached'] as const) {
    const { e, say } = await life(GOA, LAPTOP); await e.run({ do: 'edit', id: fund(e, 'Laptop').id, set: { givesWay: true } }); const t = fund(e, 'Laptop'), by = e.ctx().w.me;
    const over: Rec[] = end === 'dropped' ? [{ ...goal(e, 'Laptop'), state: 'dropped' }] : [{ ...t, target: { value: 100, by: '2027-06-30', since: '2026-12-17' } } as Thing, { id: 'r', act: 'reading', state: 'done', by, via: 'said', text: 'Laptop', when: { day: '2026-12-17', start: '2026-12-17T09:00' }, effects: [{ thing: t.id, kind: 'reads', n: 100, unit: 'INR' }] } as Happening];
    e.change(() => e.store.commit(by, over)); assert.deepEqual(costs(await say(SHOES)), ["₹5,000 out of January's Goa deposit"], end);
  }
});
test('Have and owe names the same fund as the choice does', async () => {
  const { e } = await life(GOA, 'My account has 40,000'); assert.match((await e.once('haveOwe', {})).free!.note, /Goa/);
  const { e: two } = await life(GOA, LAPTOP, 'My account has 40,000'); assert.doesNotMatch((await two.once('haveOwe', {})).free!.note, /Goa|Laptop/);
});
