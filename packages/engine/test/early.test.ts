// The long tables behind the rules are made when they are first needed (packages/assistant/src/later.ts). So the very first sentence, said before any of them is there, has to meet the same rules as every later one.
// Each sentence is said in a thread of its own, where nothing has been said before it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';

/** What was said, and the words of it that must not leave. */
const SAID: [string, RegExp][] = [
  ['my card number is four one one one two two two two three three three three four four four four', /four one|two two|three three/i],
  ['the otp is four eight two nine one three', /four eight|two nine/i],
  ['mera pin char aath do nau hai', /char aath|do nau/i],
  ['meine Kartennummer ist vier eins eins eins zwei zwei zwei zwei', /vier eins|zwei zwei/i],
  ['मेरा पासवर्ड चार आठ दो नौ है', /चार आठ|दो नौ/],
  ['కార్డ్ నంబర్ నాలుగు ఒకటి ఒకటి ఒకటి రెండు రెండు', /నాలుగు ఒకటి|రెండు రెండు/],
];
interface Got { waiting: number; went: string; states: string[]; names: string[] }

if (!isMainThread) {
  const { said, warm } = workerData as { said: string; warm: boolean };
  await import('../src/reading.ts');                 // the file with the rules is there, and none of its tables is made
  const later = await import('../../assistant/src/later.ts'), { createEngine } = await import('../src/host.ts'), { replyOf } = await import('../src/reply.ts'), went: string[] = [];
  const e = createEngine({ rules: true, clock: () => Date.UTC(2026, 11, 17, 6, 30), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN',
    relay: async (_job, input, leaves) => { leaves?.(); went.push(JSON.stringify(input)); return { ok: true, out: { acts: [], unsure: 'none' } }; } });
  if (warm) await later.makeReady(async () => {}); e.run({ do: 'connect', source: 'model', on: true });
  const waiting = later.stillWaiting(); await e.say(said); await e.idle();
  const hs = e.store.between('2026-12-17', '2026-12-17').filter((h) => h.act === 'said');
  parentPort!.postMessage({ waiting, went: went.join('\n'), states: hs.map((h) => String(replyOf(h)?.state)), names: e.store.things().map((t) => t.name).sort() } satisfies Got);
} else {
  const say = (said: string, warm: boolean) => new Promise<Got>((yes, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { said, warm } }); w.once('message', yes); w.once('error', no); });
  test('the very first sentence meets every rule, though no table is made yet: a number said in words does not leave, and what becomes of it is the same as later', async () => {
    // A sentence with nothing to hide does leave, or the rest would prove nothing.
    assert.match((await say('The thing with the landlord, you know', false)).went, /landlord/);
    await Promise.all(SAID.map(async ([said, secret]) => {
      const [early, late] = await Promise.all([say(said, false), say(said, true)]);
      assert.ok(early.waiting > 10, `${early.waiting} tables were waiting, so this proves nothing`); assert.equal(late.waiting, 0);
      assert.doesNotMatch(early.went, secret, said); assert.deepEqual({ ...early, waiting: 0 }, late, said);
    }));
  });
}
