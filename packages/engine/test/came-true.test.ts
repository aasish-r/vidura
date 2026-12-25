// Looking back at a choice that was taken, through the whole engine. Switched off unless `looksBack` is given.
import assert from 'node:assert/strict'; import { test } from 'node:test';
import type { Act } from '../../assistant/src/acts.ts';
import { lookBack, plainName, tally } from '../src/came-true.ts';
import { demoEngine } from '../src/demo.ts';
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
