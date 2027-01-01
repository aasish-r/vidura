// A medicine whose hour was not said is never silent: the question for it rings, once, until somebody answers. Until then nothing is due, so nothing counts as taken or missed.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Entry } from '../src/phone.ts';
import { type Act, clockOf, life as begin, type Life, ms } from './acted.ts';

const D = '2026-12-17', T = 'Thyroid tablet', at6: Act = { do: 'task', medicine: 'yes', name: T, times: ['18:00'] }, life = (o: Parameters<typeof begin>[1] = {}) => begin(`${D}T10:00`, o);
const when = (x: Entry) => clockOf(x.at).slice(5), entries = async (l: Life, of: string) => (await l.agenda()).entries.filter((x) => x.about?.startsWith(of) && x.at > l.t.now), asked = (l: Life) => entries(l, 'hour@'), doses = (l: Life) => entries(l, 'dose@'), day = (l: Life, d: string) => l.e.once('day', { day: d as never });
let n = 0; const press = (l: Life, x: Entry, button: string, at: string) => l.e.take([{ id: `r${++n}`, at: ms(at), source: 'reminder', kind: 'answered', body: { entry: x.id, about: x.about!, button } }], async () => null);

test('nobody answers for two days: each question rings once, and nothing counts as taken or missed', async () => {
  for (const [acts, hours] of [[[{ do: 'task', medicine: 'yes', name: T }], ['12-17T18:00']], [[{ do: 'task', medicine: 'yes', name: T }, { do: 'task', medicine: 'yes', name: 'Pantop' }], ['12-17T18:00', '12-17T18:00']]] as [Act[], string[]][]) {
    const l = await life(), t = await l.asks('my tablets', acts); assert.equal(t.state, 'asking'); assert.equal(t.became.length, 0); const rs = await asked(l); assert.deepEqual(rs.map(when), hours); assert.deepEqual(await doses(l), []);
    for (const x of rs) { assert.ok(x.exact); assert.ok(x.quiet, 'nobody gave it an hour, so it is no alarm'); assert.ok(!/thyroid|pantop/i.test([x.title, x.body, x.locked, ...x.buttons.map((b) => b.label)].join()), 'no name on it'); assert.ok(!x.buttons.some((b) => b.key === 'taken'), 'and nothing that would mark a dose'); }
    for (const at of ['2026-12-18T22:00', '2026-12-19T10:00']) { l.to(at); const v = await day(l, at.slice(0, 10)); assert.equal(v.asks?.length, 1, at); assert.deepEqual(await doses(l), []); assert.ok(![...v.above, ...v.today, ...v.below].some((r) => /thyroid|pantop/i.test(r.name))); assert.deepEqual(l.all(D, '2026-12-19'), []); }
    assert.deepEqual(await asked(l), [], 'once, and then it waits on the day'); l.e.stop();
  }
});
test('without an hour the question rings once, and nothing is set before there is one; the hour can be said days later', async () => {
  const l = await life(), t = await l.asks('remind me of my thyroid tablet', [{ do: 'task', medicine: 'yes', name: T }]); assert.deepEqual((await asked(l)).map(when), ['12-17T18:00']); const about = (await asked(l))[0].about!; assert.deepEqual(l.meds(), []); assert.equal(t.state, 'asking');
  l.to('2026-12-19T10:00'); await l.say('at half past seven', [{ do: 'task', medicine: 'yes', name: T, times: ['19:30'] }], { answers: true } as never); assert.deepEqual((await doses(l)).slice(0, 1).map(when), ['12-19T19:30']); assert.equal((await day(l, '2026-12-19')).asks, undefined); assert.ok((await l.agenda()).over.includes(about), 'what rang about it leaves the screen');
});
test('a phone does the ringing, so a browser beside it says nothing about it', async () => {
  const l = await life(), t = await l.asks('thyroid tablet', [{ do: 'task', medicine: 'yes', name: T }]); assert.equal(t.mayRing, true); await l.say('at 6', [at6], { answers: true } as never); assert.equal((await l.turn(t.id)).mayRing, undefined, 'filed: nothing is asked any more');
});
test('a question that an earlier version asked, of two hours that it could be: it rings at both until somebody answers', async () => {
  const l = await life(), t = await l.asks('my tablets', [{ do: 'task', medicine: 'yes', name: T }]), h = l.e.store.get(t.id)! as unknown as { reply: { question: object } }; l.e.store.commit('vidura', [{ ...h, reply: { ...h.reply, question: { ...h.reply.question, rings: ['20:00', '08:00'] } } } as never]);
  assert.deepEqual((await asked(l)).map(when), ['12-17T20:00', '12-18T08:00']); l.to(`${D}T21:00`); assert.deepEqual((await asked(l)).map(when), ['12-18T08:00']); l.e.stop();
});
