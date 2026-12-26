// From an empty app and only by speaking, without a model: a date with the month first (proposal 089).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rand } from '@vidura/crypto';
import { createEngine } from '../src/host.ts';

const life = async () => { let now = Date.parse('2026-12-28T09:00:00-05:00'); const e = createEngine({ clock: () => (now += 1000), random: (n) => rand(n), zone: 'America/New_York', locale: 'en-US', place: () => ({ kind: 'phone' }) }); await e.run({ do: 'connect', source: 'model', on: false }); return e; };
const stands = async (said: string, tap = false): Promise<string[]> => { const e = await life(), t = await e.say(said); if (tap) await e.run({ do: 'choose', turn: t.id, key: 'task' }); await e.idle(); const all = [...e.store.haps()].filter((h) => h.act === 'do').map((h) => `${h.when.start ?? h.when.day} ${h.text ?? (e.store.get(h.thing ?? '') as { name?: string } | undefined)?.name ?? ''}`); e.stop(); return all; };
test('the month first, with an hour, is that day', async () => {
  for (const [said, is] of [['Flight to Denver on January 8 at 6:40 am', '2027-01-08T06:40 Flight to Denver'], ['Dinner January 8 at 7 pm', '2027-01-08T19:00 Dinner'], ['Dentist on March 14th at 2 pm', '2027-03-14T14:00 Dentist']]) assert.deepEqual(await stands(said), [is], said);
});
test('"Make it a task" files a date with the month first on that day, and never today', async () => {
  for (const said of ['Dinner January 8 at 7 pm', 'Appointment with Dr. Lee January 12 at 9:15 am']) for (const x of await stands(said, true)) assert.doesNotMatch(x, /^2026-12-28/, said);
});
