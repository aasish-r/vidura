// A note may be as long as somebody likes, also one that came from another app. What looks through all notes takes the time of their length and no more.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEngine } from '../src/host.ts';
import type { Fact } from '../src/phone.ts';
import { lifts, warns } from '../src/warning.ts';

const own = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1000; }, LIMIT = 2000;
test('a long note of any words is looked through at once, and the first sentence after it is answered', async () => {
  for (const words of ['no o ', 'nahi kha ', 'give ', 'react ', 'no A for ', 'allergy ', 'he can ']) {
    const text = words.repeat(Math.floor(100_000 / words.length)), from = own(), now = Date.parse('2026-12-28T09:00:00+05:30');
    const e = createEngine({ clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN' });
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
