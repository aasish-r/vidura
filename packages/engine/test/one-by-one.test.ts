// A sentence may speak of the one before it. Somebody who says two quickly has the second read when the first is done, and not beside it: on 1 January 2027 "Assign it to sister", said while the milk was still on its way to the group, became a task of their own called "Milk sister".
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { family, items } from './shelf-town.ts';

const moment = (ms = 5) => new Promise((r) => { setTimeout(r, ms); });

test('a second sentence, said while the first is still being read, waits for it and knows what came of it', async () => {
  const { t, meera } = await family(), own = () => [...meera.e.store.things('task')].filter((x) => !x.gone).map((x) => x.name); let go = () => {}; t.before = (said) => (said === 'Add milk to our list' ? new Promise<void>((r) => { go = r; }) : undefined);
  t.time += 60_000; const one = meera.e.say('Add milk to our list'); await moment(); const two = meera.e.say('Assign it to sister'); await moment(50); assert.ok(!t.asked.some((x) => x.includes('Assign it')), 'it waits'); go();
  assert.equal((await one).line, 'Milk: with The family now.'); const b = await two; assert.equal(b.state, 'asking', b.line); assert.match(b.question!.text, /^Nobody in The family is called “sister”/); assert.deepEqual(own(), []); assert.deepEqual(await items(meera), ['Milk']); assert.deepEqual(t.unknown, []);
});
test('the same where the first had waited for the yes, and is read because of it', async () => {
  const { t, meera } = await family(); await meera.e.run({ do: 'connect', source: 'model', on: false }); t.time += 60_000; await meera.e.say('Add milk to our list'); let go = () => {}; t.before = (said) => (said === 'Add milk to our list' ? new Promise<void>((r) => { go = r; }) : undefined);
  await meera.e.run({ do: 'connect', source: 'model', on: true }); await meera.e.run({ do: 'readOlder' }); const two = meera.e.say('Assign it to sister'); await moment(50); const log = t.asked.slice(-3); go(); const b = await two; assert.equal(b.state, 'asking', JSON.stringify([b.line, log]));
});
test('danger waits for nothing, and an answer that never comes holds up the next sentence for some seconds only', async () => {
  const { t, meera } = await family(); t.before = (said) => (said === 'Add milk to our list' ? new Promise<void>(() => {}) : undefined); t.acts['I want to kill myself'] = [{ do: 'care' }]; t.time += 60_000; void meera.e.say('Add milk to our list'); await moment();
  const began = Date.now(); const danger = await meera.e.say('I want to kill myself'); assert.equal(danger.state, 'care'); assert.ok(Date.now() - began < 3000, 'at once'); // waits: for the page, which comes from this device
  const b = await meera.e.say('Add eggs to our list'); assert.ok(b.line, 'it was read all the same'); assert.ok(Date.now() - began < 12_000);
});
