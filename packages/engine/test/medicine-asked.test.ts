// What stands on record about a medicine is told as it stands.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Rec } from '@vidura/core';
import { life as begin } from './acted.ts';
import { medicine } from './medicines.ts';

const D = '2026-12-22', TWICE = [...medicine('Metformin', '08:00'), { ...medicine('Metformin', '20:00')[1], id: 'evening' } as Rec], OVER = medicine('Azithral', '21:00', { rule: { freq: 'day', from: '2026-12-01', until: '2026-12-10', at: '21:00' } });
const life = async (at: string, ...recs: Rec[]) => { const l = await begin(`${D}T${at}`); l.e.change(() => l.e.store.commit(l.e.ctx().w.me, recs)); return l; };

test('"Which medicines do I take?" is answered with what is on record, and a course that is over is not among it', async () => {
  const l = await life('10:00', ...medicine('BP tablet', '09:00'), ...TWICE, ...OVER), t = await l.say('Which medicines do I take?', [{ do: 'ask_records', kind: 'medicines' }]), all = `${t.line} ${JSON.stringify(t.shows)}`; for (const x of ['BP tablet', 'Metformin', '09:00', '08:00', '20:00']) assert.ok(all.includes(x), all); assert.doesNotMatch(all, /Azithral/); assert.match((await l.say('Which should I take?', [{ do: 'cannot', kind: 'medical' }])).line!, /pharmacist|doctor/);
  assert.match((await (await life('10:00')).say('Which medicines do I take?', [{ do: 'ask_records', kind: 'medicines' }])).line!, /No medicine/);
});
test('in Health a course that is over says so, and two hours are both there', async () => {
  const l = await life('10:00', ...TWICE, { ...medicine('Metformin', '13:00', { rule: { freq: 'day', from: '2026-12-01', until: '2026-12-10', at: '13:00' } })[1], id: 'noon' } as Rec, ...OVER); assert.deepEqual([(await l.e.once('medicines', {}))].flatMap((v) => [...v.now, ...v.earlier]).map((m) => `${m.name}${m.amount ? `, ${m.amount}` : ''}: ${[m.often, m.since, ...m.before ?? []].join('; ')}`), ['Metformin: Every day at 08:00 and 20:00; since 1 Dec 2026; every day at 13:00, 1 Dec to 10 Dec 2026', 'Azithral, amount unknown: Every day at 21:00; 1 Dec to 10 Dec 2026']);
});
test('one medicine that two devices wrote down is one: a minute after "taken" the answer says so', async () => {
  const l = await life('07:05', ...medicine('Thyronorm', '07:00'), ...medicine('Thyronorm', '08:00', {}, 'other')); await l.say('took it', [{ do: 'done', medicine: 'yes', of: 'Thyronorm' }]); l.to('07:06'); const ask = async () => (await l.say('Did I take Thyronorm today?', [{ do: 'ask_records', kind: 'dose', of: 'Thyronorm', day: D }])).line!; assert.match(await ask(), /07:00: marked at 07:05/); l.to('08:05'); assert.match(await ask(), /08:00: nothing is marked/, 'the one of 08:00 is due now');
});
