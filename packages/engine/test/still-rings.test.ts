// What is told of a medicine that rings changes nothing of it: only a card that was tapped does, and of the one it names (docs/decisions/159). Several things are said as they were done.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Act, life as begin } from './acted.ts';

const MINE: Act[] = [{ do: 'task', medicine: 'yes', name: 'Metformin', times: ['20:00'] }, { do: 'task', medicine: 'yes', name: 'Telma', times: ['21:00'] }], AMMA: Act[] = [{ do: 'task', medicine: 'yes', name: 'Telma', whose: 'Amma', times: ['21:00'] }, { do: 'task', medicine: 'yes', name: 'Metformin', whose: 'Amma', times: ['20:00'] }], BOTH = ['Metformin 20:00', 'Telma 21:00'];
const life = async (...set: Act[]) => { const l = await begin('2026-12-17T10:00'); if (set.length) await l.say('these', set); return l; };

test('told of a medicine that rings: whatever it is filed as, it rings as before', async () => {
  for (const act of [{ do: 'remember', what: 'Metformin gives me a rash' }, { do: 'note', what: 'The doctor says Metformin is bad for my kidneys' }, { do: 'words', what: 'My sister thinks Metformin is a bad idea' }, { do: 'avoid', what: 'Metformin' }, { do: 'log', what: 'A rash from Metformin' }, { do: 'done', medicine: 'yes', kind: 'doubt', of: 'Metformin' }, { do: 'cannot', kind: 'medical' }] as Act[]) { const l = await life(...MINE), was = l.open('2026-12-17', '2026-12-20'); await l.say('about metformin', [act]); assert.deepEqual(l.meds(), BOTH, act.do); assert.deepEqual(l.open('2026-12-17', '2026-12-20'), was, act.do); l.e.stop(); }
});
test('told that it has ended: it ends at once, the answer says so, and one Undo brings it back', async () => {
  const l = await life(...MINE), was = l.open('2026-12-17', '2026-12-20'), t = await l.asks('the doctor stopped my metformin', [{ do: 'drop', medicine: 'yes', of: 'Metformin' }]); assert.equal(t.line, 'Metformin is off. It does not ring any more.');
  assert.deepEqual(l.meds(), ['Telma 21:00']); assert.ok(!l.open('2026-12-17', '2026-12-20').some((x) => /Metformin/.test(x))); assert.ok(!(await l.rung()).some((x) => /Metformin/.test(x))); await l.undo(await l.turn(t.id)); assert.deepEqual(l.open('2026-12-17', '2026-12-20'), was);
  const m = await life(...MINE), u = await m.asks('did the doctor stop my metformin?', [{ do: 'drop', medicine: 'yes', of: 'Metformin' }], { sure: false, ask: 'Shall Metformin stop?', options: ['Yes', 'No'] }); assert.equal(u.question?.text, 'Shall Metformin stop?'); assert.deepEqual(m.meds(), BOTH, 'in doubt it is asked, and nothing ends before the answer');
});
test('whose it is counts: what is told of the one of Amma says nothing of mine', async () => {
  const l = await life({ do: 'task', medicine: 'yes', name: 'Telma', times: ['22:00'] }, ...AMMA); await l.say("the doctor stopped Amma's telma", [{ do: 'drop', medicine: 'yes', of: "Amma's Telma" }]); assert.deepEqual(l.meds(), ["Amma's Metformin 20:00", 'Telma 22:00']);
  const m = await life({ do: 'task', medicine: 'yes', name: 'Telma', times: ['22:00'] }, ...AMMA); await m.say('mine is stopped', [{ do: 'drop', medicine: 'yes', of: 'Telma' }]); assert.deepEqual(m.meds(), ["Amma's Metformin 20:00", "Amma's Telma 21:00"]);
});
test('somebody has died: nothing of theirs ends by being told, and each is ended by its own row', async () => {
  const l = await life(MINE[0], ...AMMA); await l.say('Amma passed away', [{ do: 'remember', what: 'Amma passed away', who: 'Amma' }], { hard: true }); assert.equal(l.meds().length, 3); await l.say('end her tablets', [{ do: 'drop', medicine: 'yes', of: "Amma's Telma" }, { do: 'drop', medicine: 'yes', of: "Amma's Metformin" }]); assert.deepEqual(l.meds(), ['Metformin 20:00']);
});
test('an empty box is a task to order more, and what was bought is money: it rings as before', async () => {
  const l = await life(...MINE); await l.say('metformin is finished in the box, order more, and call Asha', [{ do: 'task', what: 'Order more Metformin', medicine: 'no' }, { do: 'task', what: 'Call Asha', day: '2026-12-18', time: '17:00' }]); assert.deepEqual(l.things('task').sort(), ['Call Asha', 'Order more Metformin']); await l.say('bought it for 240', [{ do: 'spend', what: 'Metformin', sum: '240' }]); await l.say('ordered', [{ do: 'done', of: 'Order more Metformin' }]); assert.deepEqual(l.meds(), BOTH); assert.equal(l.open('2026-12-17').length, 2);
});
test('several things are said as they were done, and what is not on the list is said too', async () => {
  const set = async () => { const l = await life(); await l.say('three', [['Dentist', '16:00'], ['Gym', '18:00'], ['Film', '21:00']].map(([what, time]) => ({ do: 'event', what, day: '2026-12-18', time }) as Act)); return l; }, drop = (of: string): Act => ({ do: 'drop', of });
  let l = await set(); assert.equal((await l.say('Cancel both', [drop('Dentist'), drop('Gym')])).line, 'Dentist is off. Gym is off.'); assert.equal(l.haps().filter((h) => h.act === 'do' && h.state === 'planned').length, 1);
  l = await set(); assert.equal((await l.say('Cancel all', [drop('Dentist'), drop('Gym'), drop('Film')])).line, 'Dentist is off. Gym is off. Film is off.');
  l = await set(); const t = await l.say('Cancel the dentist and the opera', [drop('Dentist'), { do: 'drop', what: 'Opera' }]); assert.match(t.line!, /^Dentist is off\. ./); assert.notEqual(t.line, 'Dentist is off.'); assert.equal(l.haps().filter((h) => h.act === 'do' && h.state === 'planned').length, 2);
  l = await set(); assert.match((await l.say('Lunch 400 and cancel the opera', [{ do: 'spend', what: 'Lunch', sum: '400' }, { do: 'drop', what: 'Opera' }])).line!, /^₹400.*\. ./);
});
test('told that somebody must not have a tablet that rings for them: it is remembered, and said that it still rings, for that person and no other', async () => {
  const l = await life(...MINE, AMMA[0]), was = l.open('2026-12-17', '2026-12-20'), said = async (act: Act) => (await l.say('about it', [act])).line!; assert.equal(await said({ do: 'avoid', what: 'telma' }), 'I will remember that. Telma still rings at 21:00. Tell me if I should stop it.');
  assert.match(await said({ do: 'avoid', what: 'Telma', whose: 'Amma' }), /Amma's Telma still rings at 21:00\./); for (const act of [{ do: 'avoid', what: 'Metformin', whose: 'Amma' }, { do: 'avoid', what: 'Peanuts' }] as Act[]) assert.doesNotMatch(await said(act), /still rings/); assert.deepEqual(l.open('2026-12-17', '2026-12-20'), was, 'and it does');
});
