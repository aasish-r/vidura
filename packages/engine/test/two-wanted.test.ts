// A card with several medicines: what is wanted can be had without what is not (#86, rows 10, 11 and 14). And a medicine that begins on a day rings from then on.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEngine } from '../src/host.ts';
import { mind, type Says } from './hears.ts';

const DAILY: Says = { do: 'med_set', name: 'Metformin', times: ['20:00'], every: 'day' };
async function life() {
  const ai = mind(), e = createEngine({ clock: () => Date.parse('2026-12-23T14:00:00+05:30'), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), relay: ai.relay }); await e.run({ do: 'connect', source: 'model', on: true });
  const say = async (...acts: Says[]) => ai.say(e, 'my tablets', acts), card = async (id: string, off: number[] = []) => { const t = await e.once('turn', { id }), d = await e.run({ do: 'medicines', turn: id, rows: t.medicines!.rows.map((r, i) => ({ key: r.key, ...(off.includes(i) ? { off: true as const } : {}) })) }); return d; };
  const rings = () => e.store.things('rhythm').filter((t) => t.state !== 'dropped' && t.rule?.at).map((t) => `${t.name} ${t.rule!.at}`).sort(); return { e, say, card, rings };
}
test('of a card with a stop and two new ones, any row can be left out, the others are filed as one change, and one Undo takes them back', async () => {
  const ROWS = ['Metformin 20:00', 'Ecosprin 21:00', 'Telma 09:00'];
  for (const off of [[], [0], [1], [2], [0, 1], [1, 2]]) {
    const l = await life(), first = await l.say(DAILY); await l.card(first.id); const t = await l.say({ do: 'med_stop', of: 'Metformin' }, { do: 'med_set', name: 'Ecosprin', times: ['21:00'] }, { do: 'med_set', name: 'Telma', times: ['09:00'] }); assert.deepEqual(l.rings(), [ROWS[0]], 'nothing changes before the yes');
    const d = await l.card(t.id, off); assert.ok(d.ok, d.line); assert.deepEqual(l.rings(), ROWS.filter((_, i) => (i === 0 ? off.includes(0) : !off.includes(i))).sort(), `without ${off}`); assert.ok((await l.e.run({ do: 'undo', change: d.change! })).ok); assert.deepEqual(l.rings(), [ROWS[0]]); l.e.stop();
  }
});
test('the second hour of the one that is wanted is not lost beside a row that is left out', async () => {
  const l = await life(); await l.card((await l.say(DAILY)).id); const t = await l.say({ do: 'med_stop', of: 'Metformin' }, { do: 'med_set', name: 'Telma', times: ['09:00', '21:00'] }); await l.card(t.id, [0]); assert.deepEqual(l.rings(), ['Metformin 20:00', 'Telma 09:00', 'Telma 21:00']); l.e.stop();
});
test('a medicine that begins on a day rings from then on, and not once and not before', async () => {
  for (const every of [{}, { every: 'day' as const }]) {
    const l = await life(); await l.card((await l.say({ do: 'med_set', name: 'Metformin', times: ['20:00'], day: '2026-12-25', ...every })).id); const on = (day: string) => l.e.store.between(day, day).filter((h) => h.slot && h.state === 'planned').length; assert.deepEqual(['2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2027-01-20'].map(on), [0, 0, 1, 1, 1]); l.e.stop();
  }
});
