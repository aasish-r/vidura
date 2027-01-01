// Every medicine somebody ever took stays, for their medical history (the owner, 1 January 2027, docs/decisions/255): what has ended, and how one was before its hour, its days or its amount changed.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { takenBefore } from '../src/medicine-past.ts';
import { type Act, life, type Life } from './acted.ts';

const set = (name: string, more: Act = {}): Act => ({ do: 'task', medicine: 'yes', name, times: ['08:00'], every: 'day', ...more }), past = (l: Life): string[] => takenBefore(l.e.ctx()).map((x) => `${x.name} | ${x.often} | ${x.from ?? '?'} ${x.to ?? '?'}${x.still ? ' | still' : ''}`), noRing = async (l: Life, name: RegExp) => !(await l.agenda()).entries.some((x) => name.test(JSON.stringify(x)));

test('one that is stopped is kept with its days and its marks, rings no more, and begun again it has both stretches', async () => {
  const l = await life('2026-10-01T07:00'); await l.say('zorvex', [set('Zorvex', { dose: '20 mg' })]); l.to('2026-10-05T08:05'); await l.say('took it', [{ do: 'done', medicine: 'yes', id: 'M1' }]); l.to('2026-10-20T09:00'); await l.say('the doctor ended it', [{ do: 'drop', id: 'M1', what: 'The doctor ended it' }]);
  assert.deepEqual(past(l), ['Zorvex, 20 mg | every day at 08:00 | 2026-10-01 2026-10-19']); assert.equal(takenBefore(l.e.ctx())[0].words, 'The doctor ended it'); assert.ok(await noRing(l, /zorvex/i)); assert.deepEqual(l.all('2026-10-05'), ['05 08:05 Zorvex, 20 mg done'], 'the mark stays');
  assert.match(JSON.stringify((await l.e.once('health', {})).medicines), /Zorvex, 20 mg.*earlier, 1 Oct to 19 Oct 2026/); l.to('2026-12-01T07:00'); await l.say('again', [set('Zorvex', { dose: '20 mg' })]); assert.deepEqual(past(l), ['Zorvex, 20 mg | every day at 08:00 | 2026-10-01 2026-10-19 | still']); assert.deepEqual(l.meds(), ['Zorvex, 20 mg 08:00']); l.e.stop();
});
test('another hour, other days or another amount: what stood before stays with its dates, one Undo takes only the change back, and nothing rings twice', async () => {
  for (const [act, was] of [[{ do: 'move', id: 'M1', time: '09:00' }, 'Zorvex, 20 mg | every day at 08:00'], [{ do: 'move', id: 'M1', every: 'week', on: [1] }, 'Zorvex, 20 mg | every day at 08:00'], [{ do: 'move', id: 'M1', dose: '40 mg' }, 'Zorvex, 20 mg | every day at 08:00']] as [Act, string][]) {
    const l = await life('2026-10-01T07:00'); await l.say('zorvex', [set('Zorvex', { dose: '20 mg' })]); l.to('2026-10-20T07:00'); const rings = (await l.rung()).length, t = await l.say('changed', [act]); assert.deepEqual(past(l), [`${was} | 2026-10-01 2026-10-19 | still`], JSON.stringify(act)); assert.equal(l.e.ctx().s.things('rhythm').filter((x) => x.state !== 'dropped').length, 1);
    const due = l.open('2026-10-26'); assert.equal(due.length, 1, due.join()); if (!act.every) assert.equal((await l.rung()).length, rings); await l.undo(t); assert.deepEqual(past(l), []); assert.deepEqual(l.meds(), ['Zorvex, 20 mg 08:00']); l.e.stop();
  }
});
test('another amount from a later day on: until then it is the old one, each day has one dose, and afterwards both stretches are known', async () => {
  const l = await life('2026-10-01T07:00'); await l.say('zorvex', [set('Zorvex', { dose: '20 mg' })]); l.to('2026-10-20T07:00'); const t = await l.say('40 from the 22nd', [{ do: 'move', id: 'M1', dose: '40 mg', from: '2026-10-22' }]); assert.deepEqual(l.open('2026-10-20', '2026-10-23'), ['20 08:00 Zorvex, 20 mg', '21 08:00 Zorvex, 20 mg', '22 08:00 Zorvex, 40 mg', '23 08:00 Zorvex, 40 mg']); assert.equal(t.line, 'Zorvex, 20 mg rings until tomorrow. Zorvex, 40 mg, every day at 08:00. Next: Thursday at 08:00.');
  l.to('2026-10-25T07:00'); assert.deepEqual(past(l), ['Zorvex, 20 mg | every day at 08:00 | 2026-10-01 2026-10-21']); assert.deepEqual(l.meds(), ['Zorvex, 40 mg 08:00']); l.e.stop();
});
test('a change that is made and changed again on its first day, another end or the spelling of the name leave nothing behind', async () => {
  const l = await life('2026-10-01T07:00'); await l.say('zorvex', [set('Zorvx')]); await l.say('at nine', [{ do: 'move', id: 'M1', time: '09:00' }]); assert.deepEqual(past(l), []); l.to('2026-10-10T07:00'); await l.say('its name', [{ do: 'move', id: 'M1', name: 'Zorvex' }]); await l.say('until the 20th', [{ do: 'move', id: 'M1', until: '2026-10-20' }]); assert.deepEqual(past(l), []); l.to('2026-10-25T07:00'); assert.deepEqual(past(l), ['Zorvex | every day at 09:00 | 2026-10-01 2026-10-20']); l.e.stop();
});
test('one of earlier days is written down with what was said, never rings, and what nobody said is unknown and not guessed', async () => {
  const l = await life('2026-10-20T09:00'), t = await l.say('zorvex from march to may', [{ do: 'task', medicine: 'yes', name: 'Zorvex', day: '2025-03-01', until: '2025-05-31' }]); assert.equal(t.line, 'Noted for your history: Zorvex, Mar to May 2025. It does not ring.'); assert.equal(t.question, undefined, 'no hour is asked');
  const u = await l.say('I used to take lervo', [{ do: 'task', medicine: 'yes', kind: 'past', name: 'Lervo' }]); assert.equal(u.line, 'Noted for your history: Lervo, dates unknown. It does not ring.'); assert.deepEqual(past(l).sort(), ['Lervo |  | ? ?', 'Zorvex |  | 2025-03-01 2025-05-31']); assert.deepEqual(l.meds(), []); assert.ok(await noRing(l, /zorvex|lervo/i)); assert.deepEqual(l.open('2026-10-19', '2026-12-31'), []); assert.deepEqual(l.all('2025-04-01'), [], 'no day looks as if a dose was missed');
  await l.undo(u); assert.deepEqual(past(l), ['Zorvex |  | 2025-03-01 2025-05-31']); await l.say('lunch', [{ do: 'spend', what: 'Lunch', sum: '90' }]); assert.doesNotMatch(JSON.stringify([l.sent.at(-1)!.input.medicines, l.sent.at(-1)!.input.open]), /zorvex/i, 'the list for the AI does not grow by it'); l.e.stop();
});
test('what was taken in certain days is answered on this device, for the person that was named', async () => {
  const l = await life('2026-10-01T07:00'); await l.say('zorvex', [set('Zorvex', { dose: '20 mg' })]); l.to('2026-10-20T07:00'); await l.say('more', [{ do: 'move', id: 'M1', dose: '40 mg' }]); const n = l.sent.length, t = await l.say('which ones in early october?', [{ do: 'ask_records', kind: 'medicines', day: '2026-10-02', until: '2026-10-10' }]); assert.match(t.line!, /^As you told me: Zorvex, 20 mg, every day at 08:00, 1 Oct to 19 Oct 2026\.$/); assert.equal(l.sent.length, n + 1, 'nothing more is sent for it');
  assert.equal((await l.say('and last year?', [{ do: 'ask_records', kind: 'medicines', day: '2025-10-02', until: '2025-10-10' }])).line, 'I know of no medicine from those days.'); l.e.stop();
});
test('deleting is for a mistake: it is asked, it says that the history goes, stopping stands beside it, and each has its Undo', async () => {
  const l = await life('2026-10-01T07:00'); await l.say('zorvex', [set('Zorvex', { times: ['08:00', '20:00'] })]); l.to('2026-10-10T08:05'); await l.say('took it', [{ do: 'done', medicine: 'yes', id: 'M1' }]); await l.say('at nine', [{ do: 'move', id: 'M1', times: ['09:00', '20:00'] }]); const was = JSON.stringify([l.meds(), past(l), l.all('2026-10-10')]);
  for (const key of ['leave', 'one', 'all']) {
    const t = await l.say('delete zorvex', [{ do: 'forget', id: 'M1' }]); assert.deepEqual(t.question?.options.map((o) => o.label), ['Stop it and keep its history', 'Delete it and its history', 'Leave it']); assert.equal(JSON.stringify([l.meds(), past(l), l.all('2026-10-10')]), was, 'nothing goes before the tap'); await l.tap(t, key); const u = await l.turn(t.id);
    if (key === 'leave') { assert.equal(JSON.stringify([l.meds(), past(l), l.all('2026-10-10')]), was); continue; } assert.deepEqual(l.meds(), [], key); assert.ok(await noRing(l, /dose@/)); if (key === 'one') assert.ok(/08:00 and 20:00 \| 2026-10-01 2026-10-09/.test(past(l).join()) && l.all('2026-10-10').some((x) => /done/.test(x)), past(l).join()); else { assert.deepEqual(past(l), []); assert.match(u.line!, /^Deleted: Zorvex\. Its history went too\./); }
    await l.undo(u); assert.equal(JSON.stringify([l.meds(), past(l), l.all('2026-10-10')]), was, `${key}, taken back`);
  }
  l.e.stop();
});
test('changed on two devices while they are apart: both agree afterwards, it rings once, and what stood before is there once', async () => {
  const l = await life('2026-10-01T07:00'), m = await life('2026-10-01T07:00'); await l.say('zorvex', [set('Zorvex', { dose: '20 mg' })]); m.e.change(() => { m.e.store.join(l.e.store.snapshot()); }); for (const x of [l, m]) x.to('2026-10-20T07:00');
  await l.say('at nine', [{ do: 'move', id: 'M1', time: '09:00' }]); await m.say('more', [{ do: 'move', id: 'M1', dose: '40 mg' }]); const [a, b] = [l.e.store.snapshot(), m.e.store.snapshot()]; l.e.change(() => { l.e.store.join(b); }); m.e.change(() => { m.e.store.join(a); });
  assert.deepEqual(past(l), past(m)); assert.deepEqual(past(l), ['Zorvex, 20 mg | every day at 08:00 | 2026-10-01 2026-10-19 | still']); assert.deepEqual(l.open('2026-10-26'), m.open('2026-10-26')); assert.equal(l.open('2026-10-26').length, 1); l.e.stop(); m.e.stop();
});
test('what is told beside a change is no new name, word for word from the real AI: "The doctor put my Telma up to 80 mg from Wednesday"', async () => {
  const l = await life('2026-12-28T10:00'); await l.say('telma', [set('Telma', { times: ['21:00'] })]); const t = await l.say('The doctor put my Telma up to 80 mg from Wednesday', [{ do: 'move', medicine: 'yes', id: 'M1', what: 'The doctor put my Telma up to 80 mg', dose: '80 mg', from: '2026-12-30' }]);
  assert.equal(t.line, 'Telma rings until tomorrow. Telma, 80 mg, every day at 21:00. Next: Wednesday at 21:00.'); assert.deepEqual(l.open('2026-12-28', '2026-12-30'), ['28 21:00 Telma', '29 21:00 Telma', '30 21:00 Telma, 80 mg']); l.e.stop();
});
