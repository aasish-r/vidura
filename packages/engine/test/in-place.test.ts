// One tablet in the place of another, and a pause (#164): until "Right" the old one rings, afterwards the new one alone, and an Undo turns it back. Nothing is silent, and no two ring that are one.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Day } from '@vidura/core';
import { createEngine } from '../src/host.ts';
import { medicine } from './medicines.ts';
import { hearing, type Said } from './read-as.ts';

async function life(...acts: Said[]) {
  const h = hearing(), e = createEngine({ clock: () => Date.parse('2026-12-28T10:00:00+05:30'), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: h.relay }); await e.run({ do: 'connect', source: 'model', on: true }); e.change(() => e.store.commit(e.ctx().w.me, medicine('Telma', '09:00')));
  const on = (d: Day) => e.store.between(d, d).filter((x) => x.act === 'do' && x.state === 'planned' && !!x.slot).map((x) => `${e.store.find(x.thing)?.name} ${x.when.start!.slice(11)}`).sort(), was = ['2026-12-29', '2027-01-05', '2027-01-06'].map((d) => on(d as Day)), t = await h.say(e, 'said', ...acts); assert.equal(t.state, 'asking', t.line);
  const days = () => ['2026-12-29', '2027-01-05', '2027-01-06'].map((d) => on(d as Day)); assert.deepEqual(days(), was, 'before "Right" everything rings as it did'); const d = await e.run({ do: 'medicines', turn: t.id, rows: t.medicines!.rows.map((r) => ({ key: r.key })) }); assert.ok(d.ok, d.line); return { e, days, was, change: d.change! };
}
test('the new one rings and the old one stops with one "Right", now or from a day on, and an Undo turns both back', async () => {
  const NEW: Said = { do: 'med_set', name: 'Ecosprin', times: ['21:00'], every: 'day' }, E = ['Ecosprin 21:00'], T = ['Telma 09:00'];
  for (const [acts, want] of [[[{ do: 'med_stop', of: 'Telma' }, NEW], [E, E, E]], [[NEW, { do: 'med_stop', of: 'Telma' }], [E, E, E]], [[{ do: 'med_stop', of: 'Telma', day: '2027-01-05' }, { ...NEW, day: '2027-01-05' }], [T, E, E]]] as [Said[], string[][]][]) { const l = await life(...acts); assert.deepEqual(l.days(), want); await l.e.run({ do: 'undo', change: l.change }); assert.deepEqual(l.days(), l.was); l.e.stop(); }
});
test('a pause until the 5th is a pause: on the 6th it rings again, and nothing else is made of it', async () => {
  const l = await life({ do: 'med_skip', of: 'Telma', until: '2027-01-05' }); assert.deepEqual(l.days(), [[], [], ['Telma 09:00']]); assert.equal(l.e.store.things('task').length, 0); await l.e.run({ do: 'undo', change: l.change }); assert.deepEqual(l.days(), l.was);
});
