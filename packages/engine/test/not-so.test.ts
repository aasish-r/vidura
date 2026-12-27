// "Oh no wait, I didn't", right after "taken", and "Did Amma get her Telma?": read by the phone alone (#167, F and N). The sentences are the blind reader's of 26 December or near to them; invented people.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEngine } from '../src/host.ts';

const ms = (a: string, d = '2026-12-28') => Date.parse(`${d}T${a}:00+05:30`), D = '2026-12-28';
async function life() {
  let now = ms('12:00', '2026-12-27'); const e = createEngine({ rules: true, clock: () => (now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), relay: async () => ({ ok: false, why: 'late' }) });
  for (const s of ['Take Telma every day at 9 am', 'Take Metformin every day at 2 pm and 8 pm', 'Give Amma Telma every day at 9 am']) await e.say(s); now = ms('20:10');
  const marked = () => e.store.between(D, D).filter((h) => h.slot && h.state === 'done').length;
  const open = () => e.store.things('task').filter((x) => !x.gone && x.state !== 'dropped').length;
  return { open, say: async (s: string) => { now += 60_000; return e.say(s); }, marked, stop: () => e.stop() };
}
test('a mark is taken back by who says right after it that it is not so, and the tablet rings again', async () => {
  for (const words of ['oh no wait i didnt', "I didn't take my metformin", 'I have not taken it yet', 'no, I did not', 'sorry, not yet', "no wait I didn't take it"]) {
    const l = await life(); await l.say('took my metformin'); assert.equal(l.marked(), 1); const a = await l.say(words); assert.equal(l.marked(), 0, words); assert.match(a.line ?? '', /Metformin/, words); l.stop();
  }
});
test('only that mark, only right after it, and only where the whole sentence says so', async () => {
  for (const [between, words] of [[undefined, "I didn't take my telma"], [undefined, "I didn't call Kiran"], [undefined, 'I did not sleep'], [undefined, "I didn't take it with food"], ['Buy milk and eggs', "oh no wait i didn't"]] as const) {
    const l = await life(); await l.say('took my metformin'); if (between) await l.say(between); const was = l.open(); await l.say(words); assert.equal(l.marked(), 1, `${between ?? ''} ${words}`); if (between) { assert.ok(was > 0); assert.equal(l.open(), was, 'what was said in between stays'); } l.stop();
  }
});
test("a question about somebody else's tablet is answered from what stands under their name", async () => {
  const l = await life(); await l.say('took my telma');
  for (const q of ['did amma get her telma', 'Has Amma had her Telma yet?', 'did i give amma her telma?', 'did amma take the telma today']) assert.equal((await l.say(q)).line, "Amma's Telma, today: not marked. I cannot tell whether it was taken.", q);
  await l.say('gave amma her telma'); assert.match((await l.say('did amma get her telma')).line ?? '', /^Amma's Telma, today: marked at 20:1\d\.$/);
  // No tablet of hers by that name, and a sentence that says more: it is not answered for another one.
  for (const q of ['did amma get her metformin', 'did amma get her telma from the pharmacy']) assert.ok(!/marked/.test((await l.say(q)).line ?? ''), q); l.stop();
});
