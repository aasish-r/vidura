// What somebody asks about the medicines they take, answered from the record (#75: 7, 8 and 39).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Rec } from '@vidura/core';
import { createEngine } from '../src/host.ts';
import { medicine } from './medicines.ts';

const DAY = '2026-12-22', ms = (at: string, day = DAY) => Date.parse(`${day}T${at}:00+05:30`);
function life(at: string, ...recs: Rec[]) {
  const t = { now: ms('05:00', '2026-12-21') }, e = createEngine({ clock: () => (t.now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }) }); e.change(() => e.store.commit(e.ctx().w.me, recs)); t.now = ms(at);
  return { e, to: (x: string, day = DAY) => { t.now = ms(x, day); }, line: async (words: string) => (await e.say(words)).line };
}
test('"Which medicines do I take?" is answered with what is on record, and "should I" still goes to the pharmacist', async () => {
  const over = medicine('Azithral', '21:00', { rule: { freq: 'day', from: '2026-12-01', until: '2026-12-10', at: '21:00' } }), l = life('10:00', ...medicine('BP tablet', '09:00'), ...medicine('Metformin', '08:00'), { ...medicine('Metformin', '20:00')[1], id: 'evening' } as Rec, ...over);
  for (const words of ['Which medicines do I take?', 'what tablets do I take', 'What medicines am I on?', 'list my medicines', 'meri dawaiyan kaun si hain?']) { const line = await l.line(words); for (const x of ['BP tablet, every day, 09:00', 'Metformin, every day, 08:00', 'Metformin, every day, 20:00']) assert.ok(line?.includes(x), `${words}: ${line}`); assert.doesNotMatch(line!, /Azithral/, 'a course that is over is not taken now'); }
  for (const words of ['Which medicine should I take?', 'What tablet can I take for fever?', 'which tablets do I take for a headache?']) assert.match((await l.line(words))!, /pharmacist|doctor/, words);
  assert.equal(await life('10:00').line('Which medicines do I take?'), 'No medicine with an hour is on record.');
});
test('in Health a course that is over says so, and two hours are both there', async () => {
  const l = life('10:00', ...medicine('Metformin', '08:00'), { ...medicine('Metformin', '20:00')[1], id: 'evening' } as Rec, ...medicine('Azithral', '21:00', { rule: { freq: 'day', from: '2026-12-01', until: '2026-12-10', at: '21:00' } }));
  assert.deepEqual((await l.e.once('health', {})).medicines.map((x) => `${x.name}: ${x.note}`).sort(), ['Azithral: over, the last day was Thu 10 Dec', 'Metformin: every day, 08:00; every day, 20:00']);
});
test('one medicine that two devices wrote down is one: a minute after "taken" the answer is yes', async () => {
  const two = [...medicine('Thyronorm', '07:00'), ...medicine('Thyronorm', '08:00', {}, 'other')], l = life('07:05', ...two); await l.e.say('took Thyronorm'); l.to('07:06');
  for (const words of ['Did I take Thyronorm today?', 'did I take my Thyronorm tablet', 'Have I taken Thyronorm already?']) assert.equal(await l.line(words), 'Yes. You marked it at 07:05.', words);
  l.to('08:05'); assert.match((await l.line('Did I take Thyronorm today?'))!, /not marked/, 'the one of 08:00 is due now');
});
test('"undo" that stops before a medicine says so, and never that there is nothing', async () => {
  const l = life('10:00', ...medicine('Thyronorm', '20:00')), t = await l.e.say('Stop Thyronorm'); await l.e.run({ do: 'choose', turn: t.id, key: 'end' }); await l.e.say('What now');
  assert.equal(await l.line('undo'), 'I took nothing back. The last thing that changed is Thyronorm, and it has an Undo of its own, beside that answer.'); assert.equal(l.e.store.find('thyronormday')?.state, 'dropped');
  assert.equal(await life('10:00').line('undo'), 'There is nothing to take back.');
});
