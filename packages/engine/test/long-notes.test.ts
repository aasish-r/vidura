// A note may be as long as somebody likes, also one that came from another app. What looks through all notes takes the time of their length and no more.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { own } from '../../../tools/safe/own-time.ts';
import { createEngine } from '../src/host.ts';
import type { Fact } from '../src/phone.ts';
import { lifts, warns } from '../src/warning.ts';
import { nodeSql } from './node-sql.ts';
import { wordsEach } from '../../assistant/src/own-words.ts';

const LIMIT = 2000;
test('a long note of any words is looked through at once, and the first sentence after it is answered', async () => {
  for (const words of ['no o ', 'nahi kha ', 'give ', 'react ', 'no A for ', 'allergy ', 'he can ']) {
    const text = words.repeat(Math.floor(100_000 / words.length)), from = own(), now = Date.parse('2026-12-28T09:00:00+05:30');
    const e = createEngine({ rules: true, clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN' });
    await e.take([{ id: 'share:1@1', at: now, source: 'share', kind: 'text', body: { text } } as Fact], async () => null); assert.ok([...e.store.things('note')].some((t) => t.text?.length === text.trim().length));
    await e.say('Buy milk'); assert.ok(own() - from < LIMIT, `${Math.round(own() - from)} ms for ${words}`);
  }
});
test('what must not be eaten is heard in one line, in its order, however many words stand between', () => {
  const far = 'and then some more of it '.repeat(200);
  for (const said of ['give him no milk', `give him ${far} no milk`, 'no milk for him', 'he reacts badly to nuts', 'nahi woh kha nahi sakta', 'No nuts for Kiran', 'no\nno nuts for Kiran']) assert.equal(warns(said), true, said.slice(0, 40));
  for (const said of ['no, give him milk', 'give him milk\nno', 'no milk\nfor him', 'react\nto', 'kha nahi, chahiye', 'nahi chahiye, kha', 'No nuts, for Kiran', 'No for Kiran', 'forgive the noise']) assert.equal(warns(said), false, said);
  assert.equal(lifts('Kiran is not allergic to nuts any more'), true); assert.equal(lifts('not allergic to nuts, and give him no milk'), false);
});
test('a shared text that is longer than a note can be is kept from its beginning, and the note says so first; one that fits is whole', async () => {
  const now = Date.parse('2026-12-28T09:00:00+05:30'), whole = `Minutes of the meeting\n${'ఇల్లు '.repeat(16_000)}`.trim(), long = `Minutes of the meeting\n${'ఇల్లు '.repeat(400_000)}`;
  for (const [text, says] of [[whole, false], [long, true]] as const) {
    const e = createEngine({ rules: true, clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', sql: nodeSql() }); assert.deepEqual(await e.take([{ id: 'share:1@1', at: now, source: 'share', kind: 'text', body: { text } } as Fact], async () => null), ['share:1@1'], 'it leaves the inbox of the phone');
    const [n] = [...e.store.things('note')]; assert.equal(n.name, 'Minutes of the meeting'); if (says) { assert.match(n.text!, /^This was longer than I can keep\. Here is its beginning/); assert.ok(n.text!.includes(long.slice(0, 90_000))); } else assert.equal(n.text, whole); e.stop();
  }
});
test('two things with a great deal of nothing between them are told apart at once, and as they are with one space', () => {
  const acts = [{ do: 'spent', what: 'dinner', who: '', gloss: '', amount: '900' }, { do: 'task', what: 'call Asha', who: 'Asha', gloss: '', amount: '' }] as never, said = (gap: string) => wordsEach(`paid 900 for dinner on Monday,${gap}and${gap}remind me to call Asha at 5 pm`, acts), from = own();
  for (const gap of [' '.repeat(1200), '\n '.repeat(600), '\t'.repeat(1200), '\u00a0'.repeat(1200)]) assert.deepEqual([...said(gap)].map((x) => x?.replace(/\s+/g, ' ')), [...said(' ')]); assert.ok(own() - from < 500, `${Math.round(own() - from)} ms`);
});
