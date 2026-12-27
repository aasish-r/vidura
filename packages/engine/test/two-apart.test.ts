// Two medicines in one breath that must not borrow from each other: whose it is, its days and its hour (#114, points 2 and 4). On Wednesday 23 December at 15:26.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Clock } from '@vidura/core';
import { createEngine } from '../src/host.ts';
import { mind, type Says } from './hears.ts';

const LAST = '2027-01-20';
async function tell(acts: Says[]) {
  const ai = mind(), e = createEngine({ clock: () => Date.parse('2026-12-23T15:26:00+05:30'), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: ai.relay }); await e.run({ do: 'connect', source: 'model', on: true }); const { id, medicines } = await ai.say(e, 'my tablets, all of them', acts);
  /** Every name with its hour, and on how many of the coming 28 days it stands: "Telma H 21:00 x4". */
  const stands = () => { const all = new Map<string, number>(); for (const x of e.store.between('2026-12-24', LAST)) { const n = x.thing && x.state === 'planned' ? e.store.find(x.thing)?.name : undefined; if (n) { const k = `${n} ${(x.when.start ?? '').slice(11, 16)}`.trim(); all.set(k, (all.get(k) ?? 0) + 1); } } return [...all].map(([k, n]) => `${k} x${n}`).sort(); };
  /** "Right". `at`: the hour that is set on a row, by its place on the card. */
  const right = (at: Record<number, Clock> = {}) => e.run({ do: 'medicines', turn: id, rows: medicines!.rows.map((r, i) => ({ key: r.key, ...(at[i] ? { times: [at[i]] } : {}) })) });
  return { stands, right, rows: medicines!.rows };
}
const daily = (name: string, at?: Clock, m: Says = {}): Says => ({ do: 'med_set', name, every: 'day', ...(at ? { times: [at] } : {}), ...m }), sundays = (name: string, at?: Clock): Says => ({ do: 'med_set', name, every: 'week', on: [0], ...(at ? { times: [at] } : {}) });

test("beside Amma's tablet my own stays my own, and Amma's keeps its days, and nothing rings before the yes", async () => {
  for (const [hers, mine] of [['Telma', 'Telma H'], ['Thyronorm', 'Metformin'], ['Telma', 'Telma']]) for (const turned of [false, true]) {
    const acts = [daily(hers, '20:00', { whose: 'Amma' }), sundays(mine, '21:00')], t = await tell(turned ? acts.toReversed() : acts); assert.deepEqual(t.stands(), []); assert.ok((await t.right()).ok); assert.deepEqual(t.stands(), [`Amma's ${hers} 20:00 x28`, `${mine} 21:00 x4`].sort(), `${hers}, ${mine}, ${turned}`);
  }
});
test('the hour of one tablet is no hour of the next: that one is missing on the card, nothing is filed without it, and then each rings at its own', async () => {
  for (const [first, one, second, other, n] of [[sundays('Vitamin D', '09:00'), 'Vitamin D 09:00 x4', daily('Vitamin B12'), 'Vitamin B12', 28], [daily('Metformin', '09:00'), 'Metformin 09:00 x28', sundays('Methotrexate'), 'Methotrexate', 4]] as const) for (const turned of [false, true]) {
    const t = await tell(turned ? [second, first] : [first, second]), at = turned ? 0 : 1; assert.deepEqual(t.rows.map((r) => r.lacks), turned ? [['times'], []] : [[], ['times']]);
    assert.equal((await t.right()).ok, false); assert.deepEqual(t.stands(), [], 'neither of them, while one hour is missing'); assert.ok((await t.right({ [at]: '22:00' })).ok); assert.deepEqual(t.stands(), [one, `${other} 22:00 x${n}`].sort());
  }
});
