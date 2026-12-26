// A record can be damaged. A thing that would stand under itself stands on its own, and every page opens, and so it is with changes that name each other.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deviceOf, sideOf, stampOf, upwards } from '@vidura/core';
import { createEngine } from '../src/host.ts';

const START = Date.parse('2026-12-23T14:00:00+05:30');
async function life() { let now = START; const e = createEngine({ clock: () => (now += 10), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN' }); await e.say('Remind me to take Metformin every day at 9 am'); await e.idle(); return e; }
test('a thing that would stand under itself stands on its own, and every page opens', { timeout: 20_000 }, async () => {
  for (const two of [false, true]) {
    const e = await life(), [t] = e.store.things('rhythm'), { rule } = e.store; e.store.rule = undefined; e.store.commit('me', [{ ...t, parent: two ? 'p2' : t.id }, { id: 'p2', role: 'task', name: 'Tiles', by: 'me', via: 'said', state: 'open', parent: t.id }]); e.store.rule = rule;
    assert.equal(sideOf(e.store, e.store.thing(t.id)), undefined); assert.equal([...upwards(e.store, e.store.thing(t.id))].length, two ? 2 : 1, 'each of them once'); await e.once('week', { day: '2026-12-24' }); await e.once('known', {}); await e.once('tasks', { side: 'personal' }); assert.ok((await e.once('day', { day: '2026-12-24' })).title); e.stop();
  }
});
test('changes that name each other are looked at once, and every page opens; an Undo counts whatever its clock says', { timeout: 20_000 }, async () => {
  const e = await life(), dev = '0007', [a, b, c] = [1, 2, 3].map((n) => stampOf((START + 60_000) * 1000 + n, dev)), [t] = e.store.things('rhythm'), op = (f: string, v: unknown) => [{ id: t.id, f, v }]; assert.equal(deviceOf(a), dev);
  e.store.receive({ at: a, by: 'me', undoes: a, ops: op('name', 'Metformin') }); e.store.receive({ at: b, by: 'me', undoes: c, ops: op('rule', t.rule) }); e.store.receive({ at: c, by: 'me', undoes: b, ops: op('rule', t.rule) });
  for (const x of [a, b, c]) assert.equal(typeof e.store.undone(x), 'boolean'); { const early = stampOf((START - 60_000) * 1000, dev), it = e.store.wrote(t.id, 'role')!; e.store.receive({ at: early, by: 'me', undoes: it, ops: op('text', 'x') }); assert.equal(e.store.undone(it), true); } await e.once('day', { day: '2026-12-24' }); assert.equal((await e.say('Buy milk')).state, 'done'); await e.idle(); e.stop();
});
