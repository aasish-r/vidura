// A place that everybody has, such as home, is no name to hide. A place of one's own is.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Thing } from '@vidura/core';
import { createEngine } from '../src/host.ts';

test('"home loan" reaches a reader as it was said, also when a place called Home is on record, and a place with a name of its own does not', async () => {
  let now = Date.parse('2026-12-23T16:00:00+05:30'); const sent: string[] = [], e = createEngine({ rules: true, clock: () => ++now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: async (_, input) => { sent.push(JSON.stringify(input)); return { ok: false, why: 'late' }; } });
  await e.run({ do: 'connect', source: 'model', on: true }); const place = (id: string, name: string): Thing => ({ id, role: 'place', name, by: 'me', via: 'said' }); e.store.commit('me', [place('p1', 'Home'), place('p2', 'Zorbvilla')]);
  await e.say('What came of the home loan papers that lie at Zorbvilla since the summer?'); await e.idle(); const all = sent.join(' '); assert.ok(sent.length); assert.match(all, /home loan/); assert.doesNotMatch(all, /Zorbvilla/i);
});
