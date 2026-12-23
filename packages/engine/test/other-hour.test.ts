// A medicine that rings already, and another hour for it: moved, or asked "instead, or as well?". Never two of one in silence, and never none (L1's find after #69).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isDose, type Rec } from '@vidura/core';
import { createEngine } from '../src/host.ts';
import { medicine, rings } from './medicines.ts';

const DAY = '2026-12-22', ms = (at: string, day = DAY) => Date.parse(`${day}T${at}:00+05:30`), BP = () => medicine('BP tablet', '21:00'), TWO = () => [...medicine('Metformin', '08:00'), { ...medicine('Metformin', '20:00')[1], id: 'evening' } as Rec];
function life(at: string, ...recs: Rec[]) {
  const t = { now: ms('05:00', '2026-12-21') }, e = createEngine({ clock: () => (t.now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }) }); e.change(() => e.store.commit(e.ctx().w.me, recs)); t.now = ms(at);
  const hours = () => e.store.things('rhythm').filter((x) => x.state !== 'dropped' && isDose(e.store, x)).map((x) => x.rule!.at).sort(), next = async () => (await rings(e)).filter((x) => x.id.endsWith('/0')).map((x) => new Date(x.at + 19_800_000).toISOString().slice(8, 16)).slice(0, 3);
  const tap = async (id: string, label: string) => { const v = await e.once('turn', { id }), o = v.question!.options.find((x) => x.label === label); assert.ok(o, `${label} of ${v.question!.options.map((x) => x.label)}`); await e.run({ do: 'choose', turn: id, key: o.key }); return e.once('turn', { id }); };
  return { e, hours, next, tap };
}
test('"Move my BP tablet to 8 am", without a service: it is moved and not doubled', async () => {
  for (const words of ['Move my BP tablet to 8 am', 'shift the BP tablet to 8 am', 'please change my BP tablet to 8 am', 'move my tablet to 8 am', 'BP ki goli subah 8 baje kar do']) { const l = life('06:00', ...BP()), t = await l.e.say(words); assert.deepEqual([t.state, l.hours()], ['done', ['08:00']], `${words}: ${t.line} ${t.question?.text}`); assert.deepEqual(await l.next(), ['22T08:00', '23T08:00', '24T08:00'], words); }
  const back = life('06:00', ...BP()), t = await back.e.say('Move my BP tablet to 8 am'); await back.e.run({ do: 'undo', change: t.change! }); assert.deepEqual(back.hours(), ['21:00']);
  const today = life('06:00', ...BP()); await today.e.say('move the BP tablet to 10 pm today'); assert.deepEqual([today.hours(), await today.next()], [['21:00'], ['22T22:00', '23T21:00', '24T21:00']]);
  for (const words of ["don't move my BP tablet to 8 am", 'move my BP tablet to 8 am on Sundays', 'move Asha to 8 am']) { const l = life('06:00', ...BP()); await l.e.say(words); assert.deepEqual(l.hours(), ['21:00'], words); }
});
test('moved to an hour that is over today: today\'s stays where it was, it rings, and the line says so', async () => {
  const l = life('10:00', ...BP()), t = await l.e.say('Move my BP tablet to 8 am'); assert.equal(t.line, 'BP tablet is 08:00 from tomorrow. Today it stays at 21:00.'); assert.deepEqual(await l.next(), ['22T21:00', '23T08:00', '24T08:00']);
  const asked = life('10:00', ...BP()), q = await asked.e.say('BP tablet every day at 8 am'); assert.equal((await asked.tap(q.id, 'Instead of 21:00')).line, 'BP tablet is 08:00 from tomorrow. Today it stays at 21:00.'); assert.deepEqual(await asked.next(), ['22T21:00', '23T08:00', '24T08:00']);
  // One at night is of this night: with today's at nine as well it would be two in four hours.
  const night = life('10:00', ...BP()); await night.e.say('Move my BP tablet to 1 am'); assert.deepEqual(await night.next(), ['23T01:00', '24T01:00', '25T01:00']);
  // Taken already: nothing of today is left, and nothing rings again today.
  const had = life('21:10', ...BP()); await had.e.say('took the BP tablet'); await had.e.say('Move my BP tablet to 11 pm'); assert.deepEqual(await had.next(), ['23T23:00', '24T23:00', '25T23:00']);
});
test('another hour, and nobody said "move": instead, or as well?', async () => {
  for (const words of ['BP tablet every day at 8 am', 'BP tablet to 8 am', 'Remind me to take my BP tablet at 8 am']) {
    const l = life('06:00', ...BP()), t = await l.e.say(words); assert.equal(t.question?.text, 'BP tablet rings at 21:00 already. Shall it ring at 08:00 instead, or as well?', words); assert.deepEqual([t.question?.options.map((o) => o.label), l.hours()], [['Instead of 21:00', 'As well', 'Leave it'], ['21:00']]);
    await l.tap(t.id, 'As well'); assert.deepEqual(l.hours(), ['08:00', '21:00']);
    const a = life('06:00', ...BP()), b = await a.e.say(words); await a.tap(b.id, 'Instead of 21:00'); assert.deepEqual(a.hours(), ['08:00']); const c = life('06:00', ...BP()), d = await c.e.say(words); await c.tap(d.id, 'Leave it'); assert.deepEqual(c.hours(), ['21:00']);
  }
  const same = life('06:00', ...BP()); assert.equal((await same.e.say('BP tablet every day at 9 pm')).state, 'done'); assert.deepEqual(same.hours(), ['21:00']);
  const other = life('06:00', ...BP()); assert.equal((await other.e.say('Thyronorm every day at 6 am')).state, 'done'); assert.deepEqual(other.hours(), ['06:00', '21:00'], 'another medicine is none of its hours');
});
test('of two hours the near one moves, and in doubt it is asked which', async () => {
  const near = life('06:00', ...TWO()); await near.e.say('Move metformin to 9 am'); assert.deepEqual(near.hours(), ['09:00', '20:00']);
  const far = life('06:00', ...TWO()), t = await far.e.say('Move metformin to 2 in the afternoon'); assert.deepEqual([t.question?.text, far.hours()], ['Metformin rings at 08:00, 20:00. Which one shall ring at 14:00?', ['08:00', '20:00']]); await far.tap(t.id, 'Instead of 20:00'); assert.deepEqual(far.hours(), ['08:00', '14:00']);
  // An hour from each of them: near to both, and nobody can tell.
  const mid = life('06:00', ...medicine('Metformin', '08:00'), { ...medicine('Metformin', '10:00')[1], id: 'second' } as Rec), q = await mid.e.say('Move metformin to 9 am'); assert.deepEqual([q.state, mid.hours()], ['asking', ['08:00', '10:00']]);
});
