// What stands near to "taken", and two tablets in one breath (#164): a mark that nobody gave, a ring that fell silent, a tablet on the wrong person. Said on Monday 28 December at 21:05.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Act, life as begin } from './acted.ts';

const D = '2026-12-28', MINE: Act[] = [{ do: 'med_set', name: 'Metformin', times: ['08:00'] }, { do: 'med_set', name: 'Telma', times: ['21:00'] }];
const life = async (set: Act[] = MINE) => { const l = await begin(`${D}T07:00`); if (set.length) await l.say('set', set); l.to('21:05'); return l; };

test('half a tablet, one that was not taken yet, and "I think so" are not marked as taken, and it goes on ringing', async () => {
  for (const act of [{ do: 'med_doubt', of: 'Telma', what: 'Only half the Telma' }, { do: 'log', of: 'Telma', what: 'Telma' }, { do: 'words', what: 'I have not taken Telma' }] as Act[]) { const l = await life(), was = l.all(D); await l.say('half the Telma', [act]); assert.deepEqual(l.all(D), was, JSON.stringify(act)); assert.ok((await l.rung()).includes('12-28 21:30 Medicine, 21:00'), 'it rings on'); }
  const l = await life(); await l.say('took it at half past eight', [{ do: 'med_taken', of: 'Telma', time: '20:30' }]); assert.deepEqual(l.all(D), ['28 08:00 Metformin planned', '28 20:30 Telma done']);
});
test('two tablets of two people in one sentence: each rings for its own, and mine is not lost', async () => {
  const l = await life([]), t = await l.asks('x', [{ do: 'med_set', name: 'Telma', whose: 'Amma', times: ['08:00'] }, { do: 'med_set', name: 'Zorvex', times: ['08:00'] }]); assert.deepEqual(t.medicines!.rows.map((r) => r.now.whoName), ['Amma', '']); await l.right(t); assert.deepEqual(l.meds(), ["Amma's Telma 08:00", 'Zorvex 08:00']); assert.deepEqual(l.open('2026-12-29'), ["29 08:00 Amma's Telma", '29 08:00 Zorvex']);
  // Somebody else is on record with a tablet of theirs: one's own is still one's own.
  await l.say('y', [{ do: 'med_set', name: 'Dolo', times: ['13:00'] }]); assert.ok(l.meds().includes('Dolo 13:00'));
});
test('one in the place of another: the new one rings every day, and the old one no more', async () => {
  const l = await life([MINE[1]]), t = await l.asks('Switch from Telma to Ecosprin at 8', [{ do: 'med_stop', of: 'Telma' }, { do: 'med_set', name: 'Ecosprin', times: ['08:00'] }]); assert.deepEqual(l.meds(), ['Telma 21:00'], 'before "Right" the old one rings'); await l.right(t); assert.deepEqual(l.open('2026-12-29', '2026-12-30'), ['29 08:00 Ecosprin', '30 08:00 Ecosprin']); await l.undo(await l.turn(t.id)); assert.deepEqual(l.open('2026-12-29'), ['29 21:00 Telma']);
});
