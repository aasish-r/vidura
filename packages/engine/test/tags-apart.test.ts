// Tags on two devices of one person (docs/decisions/233): nothing that this version wrote is lost when they meet, nor by an Undo. Both begin empty.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Host } from '../src/host.ts';
import { town } from './town.ts';

const GATE = { do: 'task', what: 'Mend the gate' } as const, of = (e: Host) => e.store.things('task').find((t) => t.name === 'Mend the gate')!, tags = (e: Host) => [...of(e).tagWords ?? []].sort();
const tag = async (e: Host, name: string, on = true) => { const d = await e.run({ do: 'tag', id: of(e).id, name, on }); assert.ok(d.ok, name); await e.idle(); return d.change!; };
const begin = async () => { const t = await town(); await t.link(); await t.say(0, 'Mend the gate', GATE); await t.meet(); return t; };

test('two devices each put a tag on one task before they meet: both tags stand on both, it is work, and one that is taken off afterwards stays off', async () => {
  const t = await begin(), [a, b] = t.e; t.cut(); await tag(a, 'Work'); await tag(b, 'Garden'); assert.deepEqual([tags(a), tags(b)], [['Work'], ['Garden']]); await t.meet(); await t.meet();
  for (const e of t.e) { assert.deepEqual(tags(e), ['Garden', 'Work']); assert.equal((await e.once('tasks', { filter: 'tag:work' })).filters[0].count, 1); }
  await tag(a, 'Garden', false); await t.meet(); await t.meet(); for (const e of t.e) assert.deepEqual(tags(e), ['Work'], 'what stood apart once does not bring it back'); t.stop();
});
test('a tag on the one and a last day on the other are both kept, and an Undo of the tag leaves the day', async () => {
  const t = await begin(), [a, b] = t.e; t.cut(); const did = await tag(a, 'Work'); assert.ok((await b.run({ do: 'edit', id: of(b).id, set: { due: { day: '2026-12-22' } } })).ok); await t.meet();
  for (const e of t.e) { assert.deepEqual(tags(e), ['Work']); assert.equal(of(e).due?.day, '2026-12-22'); }
  const back = await a.run({ do: 'undo', change: did }); assert.ok(back.ok); await t.meet(); for (const e of t.e) { assert.deepEqual(tags(e), []); assert.equal(of(e).due?.day, '2026-12-22'); } await a.run({ do: 'undo', change: back.change! }); await t.meet(); for (const e of t.e) assert.deepEqual(tags(e), ['Work']); t.stop();
});
