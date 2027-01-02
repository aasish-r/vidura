// Usual hours that begin on a later day, and a day of the week that has hours of its own (docs/decisions/257). Said on Monday 28 December 2026 at eight, by somebody who works Monday to Friday, 9 to 5. Invented people.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Act, type Life, life as begin } from './acted.ts';
import { online, version } from './version.ts';

const DAYS = [1, 2, 3, 4, 5], USUAL: Act = { do: 'work_hours', on: DAYS, time: '09:00', end: '17:00' }, FEB: Act = { ...USUAL, time: '10:00', end: '18:00', from: '2027-02-01' }, WEEK: Act = { ...USUAL, end: '19:00', day: '2026-12-28', until: '2027-01-01' };
const empty = (): Promise<Life> => begin('2026-12-28T08:00', { someDays: true }), life = async (): Promise<Life> => { const l = await empty(); await l.say('I work Monday to Friday, 9 to 5', [USUAL]); return l; };
type Store = Life['e']['store'];
/** The hours of these days: "09:00 480", two of a day with a plus between them. */
const on = (s: Store, ...days: string[]): string[] => days.map((d) => s.between(d as never, d as never).filter((h) => s.find(h.thing)?.give === 'hold' && h.state === 'planned').map((h) => `${h.when.start!.slice(11)} ${h.when.minutes}`).join('+'));
const face = (l: Life): string[] => on(l.e.store, '2026-12-28', '2027-01-29', '2027-02-01', '2027-02-05', '2027-02-06'), WAS = ['09:00 480', '09:00 480', '09:00 480', '09:00 480', ''], THEN = ['09:00 480', '09:00 480', '10:00 480', '10:00 480', ''];
const meet = (...all: Life[]): void => { const s = all.map((l) => l.e.store.snapshot()); for (const l of all) { for (const x of s) l.e.store.join(x); l.e.tick(); } };

test('"From February I work 10 to 6" begins in February: until then it is as before, the answer says so, and one Undo takes it back', async () => {
  const l = await life(), t = await l.say('From February I work 10 to 6', [FEB]); assert.equal(t.line, 'Work, Monday to Friday, 10:00 to 18:00, from Mon 1 Feb. Until then as before.'); assert.deepEqual(face(l), THEN);
  await l.undo(t); assert.deepEqual(face(l), WAS); const again = await l.say('From February I work 10 to 6', [FEB]); assert.deepEqual(face(l), THEN, 'said once more after the Undo'); assert.ok(again.change);
  await l.say('From February 11 to 6', [{ ...FEB, time: '11:00' }]); assert.deepEqual(on(l.e.store, '2027-01-29', '2027-02-01'), ['09:00 480', '11:00 420'], 'the same beginning is put right, and not laid on top');
  l.to('2027-02-02T09:00'); assert.deepEqual(on(l.e.store, '2027-01-29', '2027-02-02'), ['09:00 480', '11:00 420'], 'the days that are over keep what they had'); l.e.stop();
});
test('hours that come later do not count today: for the AI, for a longest day, and for hours of this week', async () => {
  const l = await life(); await l.say('From February I work 10 to 6', [FEB]); assert.match((await l.say('Never more than 9 hours', [{ do: 'work_hours', n: 9, unit: 'h' }])).line!, /^At most 9 hours/, 'nobody works sixteen hours because other hours begin in February');
  await l.say('hm', []); const { open, hours } = l.sent.at(-1)!.input; assert.match(hours, /^Monday to Friday 09:00 to 17:00$/); assert.equal(open.split('\n').filter((x) => /Work/.test(x)).length, 1, 'one work, and not two');
  assert.equal((await l.say('This week until 7', [WEEK])).line, 'This week until 19:00. From Monday as before.'); assert.deepEqual(on(l.e.store, '2026-12-29', '2027-01-04', '2027-02-01'), ['09:00 600', '09:00 480', '10:00 480']);
  await l.say('I do not work any more', [{ do: 'drop', of: 'Work' }]); assert.deepEqual(on(l.e.store, '2026-12-29', '2027-01-04', '2027-02-01'), ['', '', ''], 'no work any more ends all of it'); l.e.stop();
  const m = await empty(); assert.equal((await m.say('From February I work 10 to 6', [FEB])).line, 'Work, Monday to Friday, 10:00 to 18:00, from Mon 1 Feb.', 'nothing was usual before'); assert.deepEqual(face(m), ['', '', '10:00 480', '10:00 480', '']); m.e.stop();
});
test('"from now on" takes the place of hours that were to begin later, and says so', async () => {
  const l = await life(); await l.say('From February I work 10 to 6', [FEB]); const t = await l.say('From now on I work until 6', [{ ...USUAL, end: '18:00' }]); assert.equal(t.line, 'Work, Monday to Friday, 09:00 to 18:00. The hours that were to begin on Mon 1 Feb are no longer planned.'); assert.deepEqual(on(l.e.store, '2026-12-28', '2027-02-01'), ['09:00 540', '09:00 540']); await l.undo(t); assert.deepEqual(face(l), THEN); l.e.stop();
});
test('two beginnings in one sentence: the first is written, and the other is named', async () => {
  const l = await empty(), t = await l.say('I work 9 to 5, and from February 10 to 6', [USUAL, FEB]); assert.equal(t.line, 'Work, Monday to Friday, 09:00 to 17:00. I have not done this yet: note the hours 10:00 to 18:00. Say it by itself.'); assert.deepEqual(face(l), WAS); l.e.stop();
});
test('a day with hours of its own: "Monday to Thursday 9 to 5, Friday until 1" is five days, and no day counts twice', async () => {
  const FOUR: Act = { ...USUAL, on: [1, 2, 3, 4] }, FRI: Act = { ...USUAL, on: [5], end: '13:00' }, line = 'Work, Monday to Thursday, 09:00 to 17:00, and Friday, 09:00 to 13:00.';
  for (const acts of [[FOUR, FRI], [USUAL, FRI]]) { const l = await life(), t = await l.say('Friday only until 1', acts); assert.equal(t.line, line); assert.deepEqual(on(l.e.store, '2026-12-28', '2026-12-31', '2027-01-01', '2027-01-02'), ['09:00 480', '09:00 480', '09:00 240', '']); await l.undo(t); assert.deepEqual(on(l.e.store, '2026-12-28', '2027-01-01'), ['09:00 480', '09:00 480']); l.e.stop(); }
  const l = await life(), t = await l.say('the narrow one first', [FRI, USUAL]); assert.equal(t.line, 'Work, Friday, 09:00 to 13:00, and Monday to Thursday, 09:00 to 17:00.'); assert.deepEqual(on(l.e.store, '2026-12-28', '2027-01-01'), ['09:00 480', '09:00 240']); l.e.stop();
  const m = await life(); assert.equal((await m.say('9 to 1 and, on Friday, also 3 to 5', [{ ...USUAL, end: '13:00' }, { ...USUAL, on: [5], time: '15:00' }])).line, 'Work, Monday to Friday, 09:00 to 13:00, and Friday, 15:00 to 17:00.'); assert.deepEqual(on(m.e.store, '2026-12-28', '2027-01-01'), ['09:00 240', '09:00 240+15:00 120'], 'two parts of one day that do not meet both stand');
  assert.equal((await m.say('9 to 12 and 2 to 5', [{ ...USUAL, end: '12:00' }, { ...USUAL, time: '14:00' }])).line, 'Work, Monday to Friday, 09:00 to 12:00 and 14:00 to 17:00.'); assert.deepEqual(on(m.e.store, '2026-12-28', '2027-01-01'), ['09:00 180+14:00 180', '09:00 180+14:00 180'], 'two parts of the same days are what they were'); m.e.stop();
  const n = await life(); assert.match((await n.say('and never more than 9 hours', [FOUR, FRI, { do: 'work_hours', n: 9, unit: 'h' }])).line!, /At most 9 hours of work a day\.$/, 'a longest day is held against each day by itself'); assert.equal((await n.say('This week until 7', [WEEK])).line, 'This week until 19:00. From Monday as before.'); n.e.stop();
});
test('two devices, one of them the version that is online: it reads hours that begin later as they are, and both show the same', async () => {
  const old = await version(online()), a = await life(), b = await empty(), c = await begin('2026-12-28T08:00', {}, old.engine.createEngine as never); meet(a, b, c); await a.say('From February I work 10 to 6', [FEB]); meet(a, b, c); for (const l of [a, b, c]) assert.deepEqual(face(l), THEN);
  c.to('2026-12-28T12:00'); await c.say('From now on until 6', [{ ...USUAL, end: '18:00' }]); meet(a, b, c); for (const l of [a, b, c]) assert.deepEqual(on(l.e.store, '2026-12-28', '2027-02-01'), ['09:00 540', '09:00 540']); for (const l of [a, b, c]) l.e.stop();
});
