// Two medicines whose names are near to each other: vitamin C and D, 25 and 50. What is said of one never lands on the other.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Act, life as begin } from './acted.ts';

const D = '2026-12-22', PAIRS = [['Vitamin D', 'Vitamin C'], ['Metformin', 'Metformin SR'], ['Thyronorm 25', 'Thyronorm 50'], ['Vitamin B6', 'Vitamin B12'], ['Thyronorm', 'Thyronorm 50'], ['BP tablet', 'BP pill'], ['Telma', 'Telma H']], set = (name: string, at = '20:00'): Act => ({ do: 'med_set', name, times: [at] });
const life = async (...set: Act[]) => { const l = await begin('2026-12-20T05:00'); await l.say('set', set); l.to(`${D}T20:05`); return l; };

test('a new medicine is never filed as the one beside it: both ring, each at its hour', async () => {
  for (const [a, b] of PAIRS) for (const [one, two] of [[a, b], [b, a]]) { const l = await life(set(one)), t = await l.asks('x', [set(two, '08:00')]); assert.deepEqual(l.open('2026-12-23'), [`23 20:00 ${one}`]); if (t.medicines!.rows[0].how === 'set') { await l.right(t); assert.deepEqual(l.open('2026-12-23'), [`23 08:00 ${two}`, `23 20:00 ${one}`], `${two} beside ${one}`); } else assert.fail(`${two} is drawn as a change of ${one}`); }
});
test('taken, left out, moved and ended: what is said about one never lands on another, whether that one is on record or not', async () => {
  for (const [a, b] of PAIRS) for (const [one, two] of [[a, b], [b, a]]) for (const make of [(x: Act) => ({ do: 'med_taken', ...x }), (x: Act) => ({ do: 'med_missed', ...x }), (x: Act) => ({ do: 'med_skip', day: D, until: D, ...x }), (x: Act) => ({ do: 'med_stop', ...x })] as ((x: Act) => Act)[]) {
    const own = (l: Awaited<ReturnType<typeof life>>, name: string) => l.all(D, '2026-12-23').filter((x) => x.replace(/^\d\d \d\d:\d\d | \w+$/g, '') === name), alone = await life(set(one)), was = own(alone, one), t = await alone.say('x', [make({ name: two })]); assert.deepEqual(own(alone, one), was, `${JSON.stringify(make({ name: two }))} on ${one}: ${t.line}`);
    const both = await life(set(one), set(two)), stood = own(both, one), told = own(both, two); await both.say('x', [make({ of: two })]); assert.deepEqual(own(both, one), stood, `${two}, not ${one}`); assert.notDeepEqual(own(both, two), told, `${two} is found by its own name`);
  }
});
test('a brand and its substance are no two medicines: said again under its own name it is that one', async () => {
  const l = await life(set('Metformin')); for (const name of ['Metformin', 'metformin']) { const t = await l.asks('x', [set(name, '08:00')]); assert.equal(t.medicines!.rows[0].how, 'change', name); assert.deepEqual(l.meds(), ['Metformin 20:00']); }
});
