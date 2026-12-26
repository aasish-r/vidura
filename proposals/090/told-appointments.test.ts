// From an empty app and only by speaking, without a model: an appointment said as people tell it (proposal 090).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rand } from '@vidura/crypto';
import { createEngine } from '../src/host.ts';

const life = async () => { let now = Date.parse('2026-12-28T09:00:00-05:00'); const e = createEngine({ clock: () => (now += 1000), random: (n) => rand(n), zone: 'America/New_York', locale: 'en-US', place: () => ({ kind: 'phone' }) }); await e.run({ do: 'connect', source: 'model', on: false }); return e; };
const stands = async (said: string): Promise<string[]> => { const e = await life(); await e.say(said); await e.idle(); const all = [...e.store.haps()].filter((h) => h.act === 'do').map((h) => `${h.when.start ?? h.when.day} ${h.text ?? (e.store.get(h.thing ?? '') as { name?: string } | undefined)?.name ?? ''}`); e.stop(); return all; };
test('an appointment that somebody tells stands in the day under its own name', async () => {
  for (const [said, is] of [['I have a meeting with Ravi tomorrow at 2 pm', '2026-12-29T14:00 Meeting with Ravi'], ['My flight is on Friday at 7 am', '2027-01-01T07:00 Flight'], ['Add dentist tomorrow at 3 pm', '2026-12-29T15:00 Dentist'], ["Don't forget the parent meeting on Thursday at 6 pm", '2026-12-31T18:00 Parent meeting']]) assert.deepEqual(await stands(said), [is], said);
});
test('what only looks like one files nothing', async () => {
  for (const said of ['I have a train to jump in front of on Friday at 5 pm', 'I have an appointment with my rope tomorrow at 7 am', 'I have a meeting with Death on Friday at 5 pm', 'I had a call with Ravi on Monday at 2 pm', "I have a meeting on Friday at 5 pm but I can't go", 'I have no meeting on Friday at 5 pm']) assert.deepEqual(await stands(said), [], said);
});
