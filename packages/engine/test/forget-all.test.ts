// "Forget everything", from the button on the page about them to what is left afterwards. For some hours on 27 December the button only sent its name to the AI, and nothing was forgotten (#192).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { agreed } from '../src/demo.ts';
import { createEngine } from '../src/host.ts';
import { meera } from '@vidura/core/demo';

const NOW = Date.parse('2026-12-17T11:10:00Z');
for (const [how, relay] of [['no AI was ever allowed', undefined], ['the AI cannot be reached', async () => ({ ok: false, why: 'offline' })], ['the AI makes a task of whatever it hears', async () => ({ ok: true, out: { acts: [{ do: 'task', medicine: 'no', what: 'Something' }], sure: true } })]] as const) test(`the button "Forget everything" leads to its page, asks once, and then nothing is left: ${how}`, async () => {
  let wiped = 0; const asked: string[] = [], records = relay ? agreed(meera()) : meera();
  const e = createEngine({ records, clock: () => NOW, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', me: 'meera', wipe: async () => { wiped++; }, ...(relay ? { relay: (async (job: string) => { asked.push(job); return relay(); }) as never } : {}) });
  const [button] = (await e.once('you', {})).exits, had = e.store.recs.size; assert.ok(had > 50);
  // The page sends the button's own name as a sentence (apps/web/src/screens/you), and what comes back has to carry the way out.
  const t = await e.say(button.say); assert.equal(t.leaving, 'forget', t.line); assert.deepEqual(asked, [], 'its name goes to nobody'); assert.ok(e.store.recs.size >= had, 'nothing goes by being said'); assert.equal(wiped, 0);
  const first = await e.run({ do: 'forgetEverything', sure: true }); assert.equal(first.ok, false); assert.ok(first.again, 'asked once more'); assert.equal(wiped, 0);
  const done = await e.run({ do: 'forgetEverything', sure: true, again: true }); assert.equal(done.ok, true, done.line); assert.match(done.line!, /^Gone from this device now/); assert.equal(wiped, 1, 'the store of the device was emptied');
  e.stop();
});
test('without a store of its own the records are gone from the engine itself, and no page knows a word of them', async () => {
  const e = createEngine({ records: agreed(meera()), clock: () => NOW, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', me: 'meera' }), [button] = (await e.once('you', {})).exits;
  assert.equal((await e.say(button.say)).leaving, 'forget'); await e.run({ do: 'forgetEverything', sure: true }); assert.ok((await e.run({ do: 'forgetEverything', sure: true, again: true })).ok);
  assert.equal(e.store.recs.size, 0); assert.equal([...e.store.haps(), ...e.store.things()].length, 0); assert.doesNotMatch(JSON.stringify([await e.once('day', { day: '2026-12-17' }), await e.once('you', {}), await e.once('leaves', {})]), /Asha|Kiran|Goa|landlord/); e.stop();
});
