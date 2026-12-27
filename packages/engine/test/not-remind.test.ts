// "Don't remind me to call Kiran" takes the reminder away and makes none (proposal 072, #137). Without a model: that is where it went wrong.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { IST } from '@vidura/core/demo';
import { createEngine } from '../src/host.ts';
import { nodeSql } from './node-sql.ts';

const at = (s: string) => Date.parse(`${s}:00+05:30`), SET = ['Remind me to call Kiran at 6 pm'];
type Q = { text: string; options: { key: string; label: string }[] };
async function life(set: string[] = SET, model: false | 'late' | 'unasked' = false) {
  const t = { now: at('2026-12-23T14:00') }, e = createEngine({ rules: true, clock: () => t.now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: IST, locale: 'en-IN', sql: nodeSql(), ...(model ? { relay: (async () => ({ ok: false, why: 'late' })) as never } : {}) });
  await e.run({ do: 'ringing', ring: 'yes' } as never); if (model !== 'unasked') await e.run({ do: 'connect', source: 'model', on: model === 'late' } as never);
  const say = async (words: string) => { t.now += 60_000; const x = await e.say(words); await e.idle(); return x; }, rings = async () => { let all: string[] = []; const stop = e.agenda((a) => { all = a.entries.filter((x) => !x.after).map((x) => x.title); }); await new Promise((r) => { setTimeout(r, 3); }); stop(); return [...new Set(all)].sort(); };
  for (const s of set) await say(s); return { e, say, rings, q: (x: unknown) => (x as { question?: Q }).question, tasks: () => [...e.store.things('task')].filter((x) => x.state !== 'dropped').map((x) => x.name).sort() };
}
const NO = ["Don't remind me", 'Don’t remind me', 'Dont remind me', 'Do not remind me', 'Please don\'t remind me', 'Stop reminding me', 'No need to remind me', "You don't have to remind me", 'Never remind me'], CANCEL = ['Cancel the reminder', 'Delete the reminder'];

test('they want no reminder: it goes, no new one is made, and Undo brings it back', async () => {
  for (const no of [...NO, ...CANCEL]) for (const what of ['to call Kiran', 'about calling Kiran', 'to call Kiran at 6 pm', 'to call Kiran today', 'to call Kiran any more']) {
    const l = await life(), t = await l.say(`${no} ${what}`); assert.match(t.line ?? '', /^Call Kiran is off/, `${no} ${what}: ${t.line}`); assert.equal(l.q(t), undefined); assert.deepEqual(l.tasks(), []); assert.deepEqual(await l.rings(), []);
  }
  const l = await life(); await l.say(`${NO[0]} to call Kiran`); await l.say('undo'); assert.deepEqual(l.tasks(), ['Call Kiran']); assert.deepEqual(await l.rings(), ['Call Kiran']);
});
test('before anybody was asked about a model it is the same, and a school of that name is left alone', async () => {
  const l = await life(SET, 'unasked'), t = await l.say("Don't remind me to call Kiran until Friday"); assert.equal(l.q(t), undefined, 'no day is asked for what they do not want'); assert.deepEqual(l.tasks(), ['Call Kiran']); await l.say("Don't remind me to call Kiran"); assert.deepEqual(l.tasks(), []);
  const two = await life([...SET, "Remind me to call Kiran's school at 5 pm"]); assert.equal(two.tasks().length, 2); await two.say("Don't remind me to call Kiran"); assert.deepEqual(two.tasks(), ["Call Kiran's school"]);
});
test('nobody had read it in time, and "Make it a task" is tapped: that makes no reminder either', async () => {
  const l = await life(SET, 'late'), t = await l.say("Don't remind me to call Kiran"); await l.e.run({ do: 'connect', source: 'model', on: false } as never); await l.e.run({ do: 'choose', turn: t.id, key: 'task' } as never); await l.e.idle(); assert.deepEqual(l.tasks(), []); assert.deepEqual((await l.rings()).filter((x) => /Kiran/.test(x)), []);
});
test('"Don\'t let me forget" and "Don\'t forget to remind me" ask for one', async () => {
  for (const s of ["Don't let me forget to call Asha", "Don't forget to remind me to call Asha", "Don't let me forget to call Asha at 7 pm"]) { const l = await life(); await l.say(s); assert.deepEqual(l.tasks(), ['Call Asha', 'Call Kiran'], s); }
});
test('what is not on record, or was said with more than that, changes nothing and makes nothing', async () => {
  for (const s of ['to call Asha', 'to pay the rent tomorrow at 10 am', 'of the past', 'to call Kiran tomorrow', 'to call Kiran until Friday', 'to call Kiran, I did it', 'to call Kiran, remind me to call Asha', 'to buy milk or call Kiran', 'when I am at work', 'twice to call Kiran']) {
    const l = await life(); await l.say(`Don't remind me ${s}`); assert.deepEqual(l.tasks(), ['Call Kiran'], s); assert.deepEqual((await l.rings()).filter((x) => x !== 'One thing needs an answer'), ['Call Kiran'], s);
  }
});
test('an appointment is not called off by it, and the answer says that it stays', async () => {
  const l = await life(['Dentist on Friday at 5 pm']), t = await l.say("Don't remind me about the dentist"); assert.match(t.line ?? '', /^Dentist stays: Fri 25, 17:00/); assert.equal([...l.e.store.haps()].some((h) => h.text === 'Dentist' && h.state === 'planned'), true);
});
test('a medicine ends by no such sentence: it is asked, or the answer says at what hour it rings', async () => {
  for (const no of NO) { const l = await life(['Take Metformin every day at 8 pm']), t = await l.say(`${no} to take my tablet`); assert.match(l.q(t)?.text ?? '', /Shall I end the reminder for Metformin\?/, `${no}: ${t.line}`); assert.equal(l.e.store.things('rhythm').some((x) => x.name === 'Metformin' && x.state !== 'dropped'), true); }
  for (const s of ['to take Metformin', 'about my tablet today']) { const l = await life(['Take Metformin every day at 8 pm']), t = await l.say(`Don't remind me ${s}`); assert.match(t.line ?? '', /Metformin rings at 20:00 as before/, s); }
  const two = await life(['Take Metformin every day at 8 pm', 'Take Telma every day at 9 pm']), t = await two.say("Don't remind me to take my tablet"); assert.match(`${t.line} ${two.q(t)?.text ?? ''}`, /Metformin.*Telma/); assert.doesNotMatch(t.line ?? '', /Nothing rings|changed nothing.*changed nothing/);
});
