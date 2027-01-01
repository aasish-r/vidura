// What a sentence marks as taken (the LEAD's rule after the keeper's post 7988764732). A tablet that is not marked rings once more, and one that is marked wrongly is silent.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Act, life as begin, type Life } from './acted.ts';

const D = '2026-12-23', Y = '2026-12-22', B: Act = { do: 'task', medicine: 'yes', name: 'BP tablet', times: ['09:00'] }, T: Act = { do: 'task', medicine: 'yes', name: 'Thyroid tablet', times: ['06:00'] }, M: Act = { do: 'task', medicine: 'yes', name: 'Metformin', times: ['08:00', '20:00'] }, took = (of: string, more: Act = {}): Act => ({ do: 'done', medicine: 'yes', of, ...more });
/** Said on Wednesday 23 December at ten. */
const life = async (set: Act[], at = '10:00') => { const l = await begin('2026-12-20T05:00'); await l.say('these', set); l.to(`${D}T${at}`); return l; };
/** "22 BP tablet 09:00": the day, the medicine and which of its hours, with what became of it. */
const marks = (l: Life) => l.e.store.between('2026-12-20', '2026-12-26').filter((h) => h.act === 'do' && !!h.slot && h.state !== 'planned').map((h) => { const t = l.e.store.find(h.thing)!; return `${h.slot!.slice(8)} ${t.name} ${t.rule!.at}${h.state === 'skipped' ? ' left out' : ''}`; }).sort();
const rows = async (all: [set: Act[], acts: Act[], want: string[], at?: string][]) => { for (const [set, acts, want, at] of all) { const l = await life(set, at), t = await l.say('x', acts); assert.deepEqual(marks(l), want, `${JSON.stringify(acts)}: ${t.line}`); if (want.length) { await l.undo(t); assert.deepEqual(marks(l), [], 'one Undo takes it back'); } else assert.ok(t.line, 'and it is said'); l.e.stop(); } };

test('a mark goes to the day that was said, and without one to the dose whose hour has come', async () => {
  await rows([[[B], [took('BP tablet')], ['23 BP tablet 09:00']], [[B], [took('BP tablet', { day: Y })], ['22 BP tablet 09:00']], [[B], [took('BP tablet', { day: Y, time: '09:40' })], ['22 BP tablet 09:00']], [[M], [took('Metformin')], ['23 Metformin 08:00']], [[M], [took('Metformin')], ['23 Metformin 20:00'], '21:00'], [[M], [took('Metformin', { day: Y, times: ['08:00'] })], ['22 Metformin 08:00']], [[M], [took('Metformin', { times: ['08:00'] })], ['23 Metformin 08:00'], '21:00'], [[M], [took('Metformin', { day: Y, times: ['08:00', '20:00'] })], ['22 Metformin 08:00', '22 Metformin 20:00']]]);
});
test('each medicine has the day of its own part, and of two that were taken both are marked and named', async () => {
  await rows([[[B, T], [took('BP tablet', { day: Y }), took('Thyroid tablet')], ['22 BP tablet 09:00', '23 Thyroid tablet 06:00']], [[B, T], [took('BP tablet'), took('Thyroid tablet')], ['23 BP tablet 09:00', '23 Thyroid tablet 06:00']]]);
  const l = await life([B, T]), t = await l.say('both', [took('BP tablet'), took('Thyroid tablet')]); assert.match(t.line!, /BP tablet, 09:00: taken.*Thyroid tablet, 06:00: taken|two|both/i);
});
test('a promise, a doubt and one that did not stay down mark nothing: it rings on, and the sentence stands in the answer', async () => {
  for (const act of [{ do: 'done', medicine: 'yes', kind: 'doubt', of: 'BP tablet' }, { do: 'done', medicine: 'yes', kind: 'doubt' }, { do: 'words', what: 'I will take the BP tablet later' }, { do: 'spend', what: 'BP tablet', sum: '90' }, { do: 'cannot', kind: 'medical' }, { do: 'log', of: 'BP tablet', what: 'BP tablet' }] as Act[]) { const l = await life([B]), was = l.open(D, '2026-12-25'); await l.say('hm, the BP tablet', [act]); assert.deepEqual(marks(l), [], JSON.stringify(act)); assert.deepEqual(l.open(D, '2026-12-25'), was); }
  const l = await life([B]), t = await l.say('took the BP tablet but spat it out', [{ do: 'done', medicine: 'yes', kind: 'doubt', of: 'BP tablet' }]); assert.match(t.line!, /pharmacist/); assert.match((await l.say('did I take it', [{ do: 'ask_records', kind: 'dose', of: 'BP tablet', day: D }])).line!, /10:00.*“took the BP tablet but spat it out”.*nothing is marked\. I cannot tell/);
});
test('twice: the mark stands once with how many, a second mark of the same dose changes nothing, and what is doubtful points to who can judge it', async () => {
  const l = await life([B]), a = await l.say('took it twice', [took('BP tablet', { n: 2, unit: 'tablets' })]); assert.deepEqual(marks(l), ['23 BP tablet 09:00']); assert.match(a.line!, /taken, 2/); assert.deepEqual(l.haps().filter((h) => h.state === 'done').flatMap((h) => h.effects.map((f) => f.n)), [2]);
  const was = l.e.store.face(); l.to('10:20'); const b = await l.say('took it', [took('BP tablet')]); assert.match(b.line!, /BP tablet, 09:00: marked at 10:00\./); assert.equal(b.change, undefined); assert.equal(l.haps().filter((h) => h.state === 'done').length, 1, 'and nothing is counted twice'); void was; assert.equal(l.open('2026-12-24').length, 1);
  const c = await life([B]); await c.say('took it', [took('BP tablet')]); const d = await c.say('it came up again', [{ do: 'done', medicine: 'yes', kind: 'doubt', of: 'BP tablet' }]); assert.match(d.line!, /pharmacist or a doctor|pharmacist/); assert.deepEqual(marks(c), ['23 BP tablet 09:00'], 'the mark stands'); assert.match((await c.say('did I?', [{ do: 'ask_records', kind: 'dose', of: 'BP tablet', day: D }])).line!, /“it came up again”.*marked at 10:00/);
});
test('the tablet of the evening is not marked by a word about now, and rings: said twice in the morning, said long before its hour', async () => {
  const l = await life([M], '08:05'); await l.say('taken', [took('Metformin')]); l.to('08:30'); await l.say('taken', [took('Metformin')]); l.to('12:30'); const t = await l.say('and one more', [took('Metformin')]); assert.deepEqual(marks(l), ['23 Metformin 08:00']); assert.deepEqual(l.open(D), ['23 20:00 Metformin']); assert.match(t.line!, /Today it rings at 20:00\./); assert.equal(l.haps().filter((h) => h.state === 'done').length, 2, 'the third is counted, and marks none');
  const m = await life([{ do: 'task', medicine: 'yes', name: 'Metformin', times: ['20:00'] }], '09:00'); assert.match((await m.say('taken', [took('Metformin')])).line!, /Today it rings at 20:00\./); assert.deepEqual(m.open(D), ['23 20:00 Metformin']); m.to('16:30'); await m.say('taken', [took('Metformin')]); assert.deepEqual(marks(m), ['23 Metformin 20:00'], 'in the last four hours before it, it is that one'); assert.deepEqual(m.open(D), []);
  const n = await life([M], '10:00'); await n.say('the evening one, already now', [took('Metformin', { times: ['20:00'], time: '10:00' })]); assert.deepEqual(marks(n), ['23 Metformin 20:00'], 'named, it is marked');
});
test('told as forgotten before its hour, it is the one of the day before, and tonight\'s rings', async () => {
  const l = await life([{ do: 'task', medicine: 'yes', name: 'Metformin', times: ['20:00'] }]), t = await l.say('forgot it', [{ do: 'drop', medicine: 'yes', kind: 'missed', of: 'Metformin' }]); assert.deepEqual(marks(l), ['22 Metformin 20:00 left out']); assert.deepEqual(l.open(D), ['23 20:00 Metformin']); assert.match(t.line!, /Tue 22.*Today it rings at 20:00/); const m = await life([M]); await m.say('forgot it', [{ do: 'drop', medicine: 'yes', kind: 'missed', of: 'Metformin' }]); assert.deepEqual(marks(m), ['23 Metformin 08:00 left out']);
});
test('somebody else\'s tablet never marks one\'s own', async () => {
  const both: Act[] = [B, { ...B, whose: 'Papa', times: ['08:00'] }]; await rows([[both, [took("Papa's BP tablet")], ["23 Papa's BP tablet 08:00"]], [both, [took('BP tablet')], ['23 BP tablet 09:00']]]);
  // Hers is on no list: it is written down as told, and marks none.
  const l = await life([B]), t = await l.say('Amma took her calcium', [{ do: 'done', medicine: 'yes', name: 'Calcium', whose: 'Amma' }]); assert.deepEqual(marks(l), []); assert.equal(t.state, 'done'); assert.deepEqual(l.open(D), ['23 09:00 BP tablet']);
});
test('left out and taken in one sentence, each on its day', async () => {
  await rows([[[B], [{ do: 'drop', medicine: 'yes', kind: 'missed', of: 'BP tablet', day: Y }, took('BP tablet')], ['22 BP tablet 09:00 left out', '23 BP tablet 09:00']], [[B], [{ do: 'drop', medicine: 'yes', kind: 'missed', of: 'BP tablet' }], ['23 BP tablet 09:00 left out']], [[M], [took('Metformin'), { do: 'drop', medicine: 'yes', of: 'Metformin', day: D, until: D, times: ['20:00'] }], ['23 Metformin 08:00', '23 Metformin 20:00 left out']]]);
});
test('also after midnight: the evening that was forgotten to be marked is the one of the day before, and not the next one', async () => {
  const l = await life([{ do: 'task', medicine: 'yes', name: 'Metformin', times: ['22:00'] }]); l.to('2026-12-24T00:40'); await l.say('taken', [took('Metformin')]); assert.deepEqual(marks(l), ['23 Metformin 22:00']); assert.deepEqual(l.open('2026-12-24'), ['24 22:00 Metformin']);
  const n = await life([{ do: 'task', medicine: 'yes', name: 'Metformin', times: ['01:00'] }], '22:30'); await n.say('taken', [took('Metformin')]); assert.deepEqual(marks(n), ['24 Metformin 01:00'], 'one of one at night, taken at half past ten'); assert.ok(!(await n.rung((x) => x.about?.startsWith('dose@') ?? false)).some((x) => x.startsWith('12-24')));
});
