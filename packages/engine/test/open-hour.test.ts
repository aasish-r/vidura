// A medicine on a card that nobody has answered is never silent: the question rings, once at each hour it could be, until somebody answers. Until then nothing is due, so nothing counts as taken or missed.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Entry } from '../src/phone.ts';
import { type Act, clockOf, life as begin, type Life, ms } from './acted.ts';

const D = '2026-12-17', T = 'Thyroid tablet', at6: Act = { do: 'med_set', name: T, times: ['18:00'] }, both: Act[] = [{ do: 'med_set', name: T, times: ['06:00'] }, { do: 'med_set', name: 'Pantop', times: ['20:00'] }], life = (o: Parameters<typeof begin>[1] = {}) => begin(`${D}T10:00`, o);
const when = (x: Entry) => clockOf(x.at).slice(5), entries = async (l: Life, of: string) => (await l.agenda()).entries.filter((x) => x.about?.startsWith(of) && x.at > l.t.now), asked = (l: Life) => entries(l, 'hour@'), doses = (l: Life) => entries(l, 'dose@'), day = (l: Life, d: string) => l.e.once('day', { day: d as never });
let n = 0; const press = (l: Life, x: Entry, button: string, at: string) => l.e.take([{ id: `r${++n}`, at: ms(at), source: 'reminder', kind: 'answered', body: { entry: x.id, about: x.about!, button } }], async () => null);

test('nobody answers for two days: it rings at each hour, once, and nothing counts as taken or missed', async () => {
  for (const [acts, hours] of [[[at6], ['12-17T18:00']], [both, ['12-17T20:00', '12-18T06:00']], [[{ do: 'med_set', name: T, times: ['11:00', '09:00'] }], ['12-17T11:00', '12-18T09:00']]] as [Act[], string[]][]) {
    const l = await life(), t = await l.asks('my tablets', acts); assert.equal(t.state, 'asking'); assert.equal(t.became.length, 0); const rs = await asked(l); assert.deepEqual(rs.map(when), hours); assert.deepEqual(await doses(l), []);
    for (const x of rs) { assert.ok(x.exact); assert.ok(!x.quiet, 'it stands for the tablet, and rings as the tablet would'); assert.ok(!/thyroid|pantop/i.test([x.title, x.body, x.locked, ...x.buttons.map((b) => b.label)].join()), 'no name on it'); assert.ok(!x.buttons.some((b) => b.key === 'taken'), 'and nothing that would mark a dose'); }
    for (const at of ['2026-12-18T22:00', '2026-12-19T10:00']) { l.to(at); const v = await day(l, at.slice(0, 10)); assert.equal(v.asks?.length, 1, at); assert.deepEqual(await doses(l), []); assert.ok(![...v.above, ...v.today, ...v.below].some((r) => /thyroid|pantop/i.test(r.name))); assert.deepEqual(l.all(D, '2026-12-19'), []); }
    assert.deepEqual(await asked(l), [], 'each hour once, and then it waits on the day'); l.e.stop();
  }
});
test('"Right" files it, and the other ring is gone', async () => {
  const l = await life(), t = await l.asks('at 6 and 11', [{ do: 'med_set', name: T, times: ['06:00', '23:00'] }]), about = (await asked(l))[0].about!; l.to('12:00'); assert.ok((await l.right(t)).ok); assert.deepEqual(await asked(l), []); assert.deepEqual([...new Set((await doses(l)).map(when))].slice(0, 3), ['12-17T23:00', '12-17T23:30', '12-18T06:00']); assert.ok((await l.agenda()).over.includes(about), 'what rang about it is taken off the screen'); assert.equal((await day(l, D)).asks, undefined);
});
test('nothing is answered on a locked phone for somebody who does not see the card: no button of the notice files it', async () => {
  const l = await life(); await l.asks('thyroid at 6', [at6]); const [x] = await asked(l); for (const b of ['right', 'taken', 'h18', 'yes']) await press(l, x, b, `${D}T18:01`); assert.deepEqual(l.all(D, '2026-12-19'), []); assert.deepEqual(l.meds(), []); assert.equal((await day(l, D)).asks?.length, 1, 'and it is still asked');
});
test('"Not now" keeps the words and files nothing', async () => {
  const l = await life(), t = await l.asks('thyroid tablet at 6', [at6]); await l.tap(t, 'leave'); assert.deepEqual(await asked(l), []); assert.deepEqual(await doses(l), []); const v = await l.turn(t.id); assert.equal(v.state, 'done'); assert.equal(v.said, 'thyroid tablet at 6'); assert.equal((await day(l, D)).asks, undefined);
});
test('without an hour the question rings once, and "Right" sets nothing before there is one; the hour can be said days later', async () => {
  const l = await life(), t = await l.asks('remind me of my thyroid tablet', [{ do: 'med_set', name: T }]); assert.deepEqual((await asked(l)).map(when), ['12-17T18:00']); assert.equal((await l.right(t)).ok, false); assert.deepEqual(l.meds(), []); assert.equal((await l.turn(t.id)).state, 'asking');
  l.to('2026-12-19T10:00'); assert.ok((await l.right(t, { key: 'm1', times: ['19:30'] })).ok); assert.deepEqual((await doses(l)).slice(0, 1).map(when), ['12-19T19:30']); assert.equal((await day(l, '2026-12-19')).asks, undefined);
});
test('two medicines on one card: "Right" to one files that one, and the other is not filed in silence', async () => {
  const l = await life(), t = await l.asks('two', both); assert.ok((await l.right(t, { key: 'm1' }, { key: 'm2', off: true })).ok); assert.deepEqual(l.meds(), [`${T} 06:00`]); assert.deepEqual(await asked(l), []);
  const m = await life(), u = await m.asks('two', [both[0], { do: 'med_set', name: 'Pantop' }]); assert.equal((await m.right(u)).ok, false, 'one hour is missing'); assert.deepEqual(m.meds(), [], 'nothing of half a card'); assert.ok((await asked(m)).length > 0, 'and it still rings');
});
test('said again with its hour while the first card still stands: the first one is drawn anew before it can add a second ring', async () => {
  const l = await life(), old = await l.asks('thyroid at 6', [at6]); await l.say('thyroid at 8', [{ do: 'med_set', name: T, times: ['20:00'] }]); const was = l.open(D, '2026-12-19'); const d = await l.right(old); assert.equal(d.ok, false); assert.deepEqual(l.open(D, '2026-12-19'), was);
  const now = await l.turn(old.id); assert.equal(now.medicines?.rows[0].how, 'change', 'it shows what stands there today'); assert.deepEqual(now.medicines!.rows[0].before?.times, ['20:00']); assert.deepEqual(now.medicines!.rows[0].now.times, ['18:00', '20:00']);
});
test('a phone does the ringing, so a browser beside it says nothing about it', async () => {
  const l = await life(), t = await l.asks('thyroid tablet at 6', [at6]); assert.equal(t.mayRing, true); await l.right(t); assert.equal((await l.turn(t.id)).mayRing, undefined, 'filed: nothing is asked any more');
});
