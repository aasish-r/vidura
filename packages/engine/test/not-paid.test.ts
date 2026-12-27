// "Who has not paid me?" names whoever owes them, and never whom they owe (#182).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createOwn as createEngine, type Told } from './ai.ts';
import { hands } from './hands.ts';

test('who has not paid is whoever still owes, and nobody else', async () => {
  const h = hands(), e = createEngine({ clock: () => Date.UTC(2026, 11, 23, 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: h.relay }), say = async (s: string, ...a: Told[]) => { h.hear(...a); const t = await e.say(s); await e.idle(); return e.once('turn', { id: t.id }); };
  await say('Kiran owes me 500', { do: 'lend', who: 'Kiran', sum: '500', kind: 'owed' }); await say('Arjun owes me 300', { do: 'lend', who: 'Arjun', sum: '300', kind: 'owed' }); await say('Arjun paid me back 300', { do: 'receive', who: 'Arjun', sum: '300', kind: 'back' });
  const t = await say('Who has not paid me?', { do: 'ask_records', kind: 'owed' }), all = JSON.stringify([t.line, t.lists]); assert.match(all, /Kiran/); assert.match(all, /500/); assert.doesNotMatch(all, /Arjun/, 'who has paid owes nothing');
  await say('I owe Divya 200', { do: 'borrow', who: 'Divya', sum: '200', kind: 'owed' }); const both = await say('Who has not paid me?', { do: 'ask_records', kind: 'owed' }); assert.doesNotMatch(JSON.stringify([both.line, both.lists]), /Divya owes/); e.stop();
});
