// The fixed set of sentences with a medicine and an hour (evals/medicines), on a device that asks no model. What is understood rings, what is not is asked and rings as a question, and a no stays a no.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
// @ts-expect-error: a plain script, shared with the evaluation
import { cases, check } from '../../../evals/medicines/check.mjs';
import { yes } from './medicines.ts';

type Case = { id: string; lang: string; text: string; is: 'filed' | 'asked' | 'no' };
for (const [is, name] of [['filed', 'what is understood rings at its hour, and at no other'], ['asked', 'a medicine and an hour are the request: what is not understood is asked, and the question rings'], ['no', 'a no, a stop, an errand and what is over ring for nobody']] as const) test(name, async () => {
  const of = (cases as Case[]).filter((c) => c.is === is); assert.ok(of.length > 15); for (const c of of) { const { good, told } = await check(c) as { good: boolean; told: string }; assert.ok(good, `${c.id} ${c.text}: ${told}`); }
});
test('what nobody understood is on the button: "every day" is said before it is pressed', async () => {
  const { createEngine } = await import('../src/host.ts'), e = createEngine({ rules: true, clock: () => Date.parse('2026-12-22T09:40:00+05:30'), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN' }); await e.run({ do: 'connect', source: 'model', on: false });
  const label = async (said: string) => (await e.say(said)).question!.options[0].label; assert.equal(await label('thyroid tablet at 6 am unless I fast'), '06:00, every day'); assert.equal(await label("Amma's thyroid tablet at 6 am and my BP tablet at 9 pm"), '06:00, 21:00, every day');
  await yes(e, await e.say('iron tablet at 7 am for 5 days')); assert.equal(e.store.things('rhythm').find((r) => /iron/i.test(r.name))?.rule?.until, '2026-12-27', 'five days are five doses: seven has passed today, so the first is tomorrow');
});
