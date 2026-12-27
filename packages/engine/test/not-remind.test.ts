// "Don't remind me to call Kiran" takes the reminder away and makes none (proposal 072, #137).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { IST } from '@vidura/core/demo';
import { createOwn as createEngine } from './ai.ts';
import { hands, type Told } from './hands.ts';
import { nodeSql } from './node-sql.ts';

async function life(...set: Told[]) {
  let now = Date.parse('2026-12-23T14:00:00+05:30'); const h = hands(), e = createEngine({ clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: IST, locale: 'en-IN', sql: nodeSql(), relay: h.relay }); await e.run({ do: 'ringing', ring: 'yes' } as never);
  const say = async (words: string, ...acts: Told[]) => { now += 60_000; h.hear(...acts); const x = await e.say(words); await e.idle(); return x; }, rings = async () => { let all: string[] = []; const stop = e.agenda((a) => { all = a.entries.filter((x) => !x.after).map((x) => x.title); }); await new Promise((r) => { setTimeout(r, 3); }); stop(); return [...new Set(all)].sort(); };
  for (const a of set) await say(`Remind me to ${a.what}`, a); return { e, say, rings, tasks: () => [...e.store.things('task')].filter((x) => x.state !== 'dropped').map((x) => x.name).sort() };
}
const KIRAN: Told = { do: 'task', what: 'Call Kiran', in: 0, time: '18:00' };

test('they want no reminder: it goes, no new one is made, and Undo brings it back', async () => {
  const l = await life(KIRAN); assert.deepEqual(await l.rings(), ['Call Kiran']); const t = await l.say("Don't remind me to call Kiran", { do: 'drop', of: 'Call Kiran' }); assert.match(t.line ?? '', /^Call Kiran is off/); assert.deepEqual([l.tasks(), await l.rings()], [[], []]);
  await l.say('undo'); assert.deepEqual([l.tasks(), await l.rings()], [['Call Kiran'], ['Call Kiran']]);
});
test('one of a near name is left alone, and what is on no list changes nothing and makes nothing', async () => {
  const two = await life(KIRAN, { do: 'task', what: "Call Kiran's school", in: 0, time: '17:00' }); await two.say("Don't remind me to call Kiran", { do: 'drop', of: 'Call Kiran' }); assert.deepEqual([two.tasks(), await two.rings()], [["Call Kiran's school"], ["Call Kiran's school"]]);
  await two.say("Don't remind me to call Asha", { do: 'drop', what: 'Call Asha' }); assert.deepEqual(two.tasks(), ["Call Kiran's school"]);
});
