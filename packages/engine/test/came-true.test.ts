// Looking back at a choice that was taken, through the whole engine. Switched off unless `looksBack` is given.
import assert from 'node:assert/strict'; import { test } from 'node:test';
import type { Act } from '../../assistant/src/acts.ts';
import { type LookedAt, lookBack, oftenLess, plainName, sayLess, tally } from '../src/came-true.ts';
import { demoEngine } from '../src/demo.ts';
import type { Weighed } from '@vidura/assistant';
import type { Relay } from '../src/relay.ts';
import { replyOf } from '../src/reply.ts';

const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m }), FILM = 'Should I go to the film with Asha tonight at 7:30? 600';
async function chosen(looksBack?: boolean, said = FILM, key = 'yes', kind: unknown = 'everyday') {
  const t = { at: Date.parse('2026-12-17T16:42:00+05:30') }, jobs: string[] = [], sent: string[] = [];
  const relay: Relay = async (job, x) => { jobs.push(job); sent.push(JSON.stringify(x)); return job === 'understand' ? { ok: true, out: { acts: [A('choice', { what: 'the film', who: 'P1', amount: '600', day: 'today', time: '19:30' })], unsure: 'none' } } : job === 'sort' ? (kind ? { ok: true, out: { kind } } : { ok: false, why: 'late' }) : { ok: false, why: 'late' }; };
  const e = demoEngine({ relay, clock: () => t.at, ...(looksBack === undefined ? {} : { looksBack }) }), turn = await e.say(said), d = await e.run({ do: 'choose', turn: turn.id, key }), kept = () => replyOf(e.store.get(turn.id) as never)?.named; assert.ok(d.ok);
  return { e, t, turn, d, jobs, sent, kept, later: () => { t.at += 12 * 86400e3; e.tick(); return lookBack(e.ctx()); } };
}
test('nobody switched it on: nothing is kept and nothing is looked at', async () => { const x = await chosen(); assert.equal(x.kept(), undefined); assert.deepEqual(x.later(), []); });
test('a film was chosen: what moved for it is looked at when its day is over, and nothing goes out for that', async () => {
  const x = await chosen(true), n = x.jobs.length, now = lookBack(x.e.ctx()); assert.ok(now.length >= 3); assert.ok(now.every((c) => c.came === 'unknown'), 'its days are not over');
  assert.doesNotMatch(JSON.stringify(x.kept()), /Asha|Dinner|Amma|[Ff]ilm|Q4/, 'no word of anybody’s is kept twice');
  await x.e.run({ do: 'tick', id: 'review1', done: true }); await x.e.run({ do: 'tick', id: 'call1', done: true });
  const all = x.later(), of = (name: RegExp) => all.find((c) => name.test(c.name))?.came; assert.equal(of(/^Dinner/), undefined, 'a meal is never looked at'); assert.equal(of(/Goa/), 'unknown', 'its day is not over'); assert.equal(of(/Q4/), 'yes'); assert.ok(tally(all).moved); assert.equal(x.jobs.length, n, 'no model is asked');
});
test('a choice that was taken back is as if it had not been', async () => { const x = await chosen(true); assert.ok((await x.e.run({ do: 'undo', change: x.d.change! })).ok); assert.deepEqual(x.later(), []); });
test('what was forgotten is not looked at any more', async () => { const x = await chosen(true); await x.e.run({ do: 'forget', id: 'review1' }); assert.ok(!x.later().some((c) => /Q4/.test(c.name))); });
test('staying in cost nothing that can be looked at', async () => { const x = await chosen(true, FILM, 'no'); assert.deepEqual(x.later(), []); });
test('on a hard day nothing is kept, also when a model calls the choice an everyday one', async () => { const x = await chosen(true, 'I have been crying all week. Should I go to the film with Asha tonight at 7:30? 600'); assert.equal(x.kept(), undefined); assert.deepEqual(x.later(), []); });
test('only an everyday choice is kept: nothing of a careful one, and nothing when nobody could say which it is', async () => { for (const kind of ['law', 'body', 'money', 'child', 'home', 'unsure', undefined]) { const x = await chosen(true, FILM, 'yes', kind ?? false); assert.equal(x.kept(), undefined, String(kind)); assert.deepEqual(x.later(), []); } });
test('food, the body and drinking are not looked at, whatever the thing is called', () => { for (const x of ['Lunch with Kiran', 'Dentist', 'Beer with Arjun', 'Take the tablets', 'Gym', 'Zahnarzttermin']) assert.equal(plainName(x), false, x); for (const x of ['Mend the gate', 'Call Amma', 'Review: Q4 plan', 'Goa fund', 'Barbara']) assert.equal(plainName(x), true, x); });
const seen = (k: string, ...came: string[]): LookedAt[] => came.map((x) => ({ turn: 't', asked: '', name: 'x', cost: { k }, came: x }) as unknown as LookedAt);
test('a kind of cost is said less only when it is known three times and more than half did not have to be, and money is always said', () => {
  const often = (all: LookedAt[]) => [...oftenLess(all)]; assert.deepEqual(often(seen('moved', 'less', 'less', 'unknown', 'unknown')), [], 'two are not enough, whatever is unknown'); assert.deepEqual(often(seen('moved', 'less', 'less', 'yes')), ['moved']);
  assert.deepEqual(often(seen('moved', 'less', 'less', 'yes', 'more')), [], 'half is not more than half'); assert.deepEqual(often(seen('moved', 'more', 'more', 'more')), [], 'what cost more is said as before'); assert.deepEqual(often(seen('fund', 'less', 'less', 'less')), []);
});
test('a choice never looks free that is not: the last cost that is left stays in the sentence', () => {
  const f = (id: string, kind: string, side = 'yes') => ({ id, kind, side, text: id }), x = { facts: [f('F1', 'moved'), f('F2', 'fund'), f('F3', 'without', 'no')], ways: [{ id: 'W1', moves: ['F1'] }] } as unknown as Weighed, k = new Set(['moved']);
  const a = sayLess(x, k); assert.deepEqual(a.facts.map((y) => y.id), ['F2', 'F3']); assert.deepEqual(a.ways[0].moves, []); assert.equal(a.less, true);
  const only = { ...x, facts: [x.facts[0], x.facts[2]] } as Weighed; assert.equal(sayLess(only, k), only); assert.equal(sayLess(x, new Set()), x);
});
test('three reviews that never had to move: the next sentence leaves that out and says that there is more, and the card shows it', async () => {
  const run = async (looksBack: boolean) => {
    const t = { at: Date.parse('2026-12-17T16:42:00+05:30') }, relay: Relay = async (job) => (job === 'understand' ? { ok: true, out: { acts: [A('choice', { what: 'the film', who: 'P1', amount: '600', day: 'today', time: '19:30' })], unsure: 'none' } } : job === 'sort' ? { ok: true, out: { kind: 'everyday' } } : { ok: false, why: 'late' }), e = demoEngine({ relay, clock: () => t.at, looksBack });
    const make = (n: number, d: string) => e.change(() => e.store.commit('meera', [{ id: `g${n}`, role: 'task', name: `Mend the gate ${n}`, by: 'meera', give: 'move', minutes: 60 }, { id: `g${n}x`, act: 'do', thing: `g${n}`, state: 'planned', when: { day: d, start: `${d}T19:45`, minutes: 60 }, effects: [], by: 'meera', via: 'said' }] as never));
    for (const [n, d] of [[1, '2026-12-19'], [2, '2026-12-20'], [3, '2026-12-21']] as const) { t.at = Date.parse(`${d}T09:00:00+05:30`); make(n, d); const a = await e.say(FILM); assert.ok((await e.run({ do: 'choose', turn: a.id, key: 'yes' })).ok); await e.run({ do: 'move', id: `g${n}x`, day: d, at: '19:45' }); t.at += 13 * 3600e3; await e.run({ do: 'tick', id: `g${n}x`, done: true }); }
    t.at = Date.parse('2026-12-23T09:00:00+05:30'); make(4, '2026-12-23'); return e.say(FILM);
  };
  const plain = await run(false), less = await run(true), card = (x: typeof plain) => x.futures![0].costs.map((c) => c.text).join('|'); assert.equal(card(less), card(plain)); assert.match(card(less), /Mend the gate 4, moved/); assert.match(plain.line!, /gate/i); assert.doesNotMatch(less.line!, /gate/i); assert.match(less.line!, /₹600/); assert.match(less.line!, /The rest is below\.$/);
});
