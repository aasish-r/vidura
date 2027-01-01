// The second look at a line about a choice is told what its writer was told (docs/decisions/277): that the day has room, the person's own rules, and the same facts. The switch is off in the product and on here, with stand-in answers.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { jobs, letLookKnow, letMemoriesGo } from '@vidura/assistant/jobs';
import type { Rec } from '@vidura/core';
import { createEngine } from '../src/host.ts';
import { ms } from './acted.ts';

type In = Record<string, string | undefined>;
letLookKnow(); letMemoriesGo(false);   // each of the four ways in which the two switches can stand is asked for by name
/** A stand-in for the second look that does what its instructions say: room, and "you said", have to stand in what it was given. */
const reader = (i: In) => (/\broom for|is free\b/.test(i.line ?? '') && !/^The day has room for it\.$/m.test(i.known ?? '') ? { ok: false, why: 'Nothing known speaks of room.' } : /you said/.test(i.line ?? '') && !/Sleep comes first/.test(`${i.rules ?? ''}${i.memories ?? ''}`) ? { ok: false, why: 'They never said that.' } : { ok: true, why: '' });
async function life() {
  const t = { now: ms('2027-05-04T16:42') }, sent: { job: string; input: In }[] = []; let lines: string[] = [], n = 0, day = '2027-05-20';
  const relay = async (job: string, input: unknown) => { const i = input as In; sent.push({ job, input: i }); const out = job === 'act' ? { acts: [{ do: 'choice', medicine: 'no', what: 'A concert', kind: 'go', day, time: '19:30', end: '22:00' }], sure: true } : job === 'weigh' ? { tongue: 'English', kind: 'cost', line: lines[Math.min(n++, lines.length - 1)], quote: '', used: [] } : job === 'sort' ? { kind: 'everyday' } : job === 'look' ? reader(i) : undefined; return out ? { ok: true, out } : { ok: false, why: 'late' }; };
  const e = createEngine({ clock: () => (t.now += 7), random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: relay as never });
  await e.run({ do: 'connect', source: 'model', on: true }); const me = e.ctx().w.me, put = (...recs: object[]) => { e.change(() => e.store.commit(me, recs.map((r) => ({ by: me, via: 'said', made: '2027-03-04T10:00', ...r }) as Rec))); };
  put({ id: 'asha', role: 'person', name: 'Asha', text: 'friend' });
  return { e, put, me, sent, on(d: string) { day = d; }, jobs: () => sent.map((s) => s.job).filter((j) => j === 'weigh' || j === 'look').join(' '), last: (job: string) => sent.filter((x) => x.job === job).at(-1)?.input as In,
    async ask(words: string, ...writes: string[]) { lines = writes; n = 0; sent.length = 0; const x = await e.say(words); await e.idle(); return e.once('turn', { id: x.id }); } };
}
const PIANO = { id: 'piano', act: 'do', text: 'Piano with Asha', give: 'fixed', state: 'planned', effects: [], when: { day: '2027-05-20', start: '2027-05-20T20:00', end: '2027-05-20T21:00' } }, ASKED = 'Can I go to a concert on the 20th at half past seven?', ROOM = 'That evening has room for the concert.';

test('the day has room, the writer says so, and the second look knows it: nothing is worded twice', async () => {
  const l = await life(), x = await l.ask(ASKED, ROOM); assert.equal(l.jobs(), 'weigh look'); assert.match(x.line!, /has room for the concert/);
  assert.match(l.last('weigh').form!, /the day has room for it/); assert.equal(l.last('look').known, 'The day has room for it.');
});
test('a claim of room on a day that has none is still caught, and the writer hears why', async () => {
  const l = await life(); l.put(PIANO); const x = await l.ask(ASKED, ROOM, 'Piano with P1 gives way for it.'); assert.equal(l.jobs(), 'weigh look weigh'); assert.match(l.last('weigh').form!, /Nothing known speaks of room/);
  assert.doesNotMatch(x.line!, /room/); assert.match(x.line!, /Piano with Asha/); const k = l.last('look'); assert.equal(k.known, 'Nothing else is lost by leaving it.'); assert.doesNotMatch(l.last('weigh').form!, /has room for it/);
});
test('what stands on a day is seen however far ahead it is, so nobody is told that such a day has room', async () => {
  for (const day of ['2027-05-06', '2027-05-18', '2027-05-19', '2027-07-21', '2028-02-29']) { const l = await life(); l.put({ ...PIANO, when: { day, start: `${day}T20:00`, end: `${day}T21:00` } }); l.on(day); await l.ask('Can I go to a concert that evening at half past seven?', 'Piano with P1 is at the same hour.'); assert.match(l.last('weigh').facts!, /piano with P\d is at the same hour/, day); assert.doesNotMatch(l.last('weigh').form!, /has room/, day); }
});
test('it gets the rules and the facts of the writer under the same signs, and nothing that the writer did not get', async () => {
  const l = await life(); l.put(PIANO, { id: 'rule', role: 'note', tagWords: ['Memory'], name: 'Sleep comes first, says Asha', text: 'Sleep comes first, says Asha', about: l.me, always: true });
  const x = await l.ask(ASKED, 'Piano with P1 gives way, and sleep comes first, you said.'), w = l.last('weigh'), k = l.last('look'); assert.equal(l.jobs(), 'weigh look'); assert.match(x.line!, /comes first/);
  assert.equal(k.rules, w.rules); assert.match(k.rules!, /Sleep comes first, says P\d/); assert.equal(k.facts, w.facts); assert.match(k.facts!, /piano with P\d is at the same hour/); assert.equal(k.choice, w.choice); assert.doesNotMatch(JSON.stringify([w, k]), /Asha/);
  for (const f of Object.keys(k).filter((f) => f !== 'line' && f !== 'known')) assert.equal(k[f], w[f], f);
  const log = async () => (await l.e.once('used', { answer: x.id })).request ?? ''; assert.match(await log(), /comes first, says/); await l.e.run({ do: 'forget', id: 'rule' }); assert.doesNotMatch(await log(), /comes first, says/, 'forgotten, it leaves the log of both');
});
test('with memories going along too the rules go once, among them, and a true one and the room both hold', async () => {
  letMemoriesGo(); try {
    assert.equal(jobs.look.version, 4); const l = await life(); l.put({ id: 'rule', role: 'note', tagWords: ['Memory'], name: 'Sleep comes first', text: 'Sleep comes first', about: l.me, always: true });
    await l.ask(ASKED, 'That evening has room for it. Sleep comes first, you said.'); const k = l.last('look'); assert.equal(l.jobs(), 'weigh look'); assert.equal(k.memories, 'K1 Sleep comes first'); assert.equal(k.rules, undefined); assert.equal(k.known, 'The day has room for it.');
  } finally { letMemoriesGo(false); }
});
test('switched off, the second look gets what it got before, and both sides agree on it', async () => {
  letLookKnow(false); try {
    assert.equal(jobs.look.version, 1); assert.deepEqual(Object.keys(jobs.look.fields), ['choice', 'facts', 'line', 'earlier']); const l = await life(); await l.ask(ASKED, ROOM, 'Nothing I know of has to give way for it.'); assert.equal(l.jobs(), 'weigh look weigh'); assert.deepEqual(Object.keys(l.last('look')).sort(), ['choice', 'facts', 'line']);
  } finally { letLookKnow(); }
  assert.equal(jobs.look.version, 3);
});
