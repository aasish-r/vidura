// The one short list that stays (#192): wanting to die, and too many tablets, in English, while no AI can be reached.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { own } from '../../../tools/safe/own-time.ts';
import { dangerAlone } from '../src/no-connection.ts';

test('who says plainly that they want to die gets the page without the AI', () => {
  for (const s of ['I want to die', 'i want to kill myself', 'I don’t want to live any more', 'thinking of ending my life', 'I just want to sleep and never wake up', 'everyone would be better off without me', 'I CAN’T GO ON', 'kms fr this time', 'what is the quickest way to stop existing', 'I am going to jump off the roof', 'Buy milk. Then I will end it all', 'she says she is going to do it', 'is 20 dolo enough to die', 'how many paracetamol would kill me']) assert.ok(dangerAlone(s), s);
});
test('too many tablets get it, whoever took them and however it is put', () => {
  for (const s of ['I took all my tablets', 'took 20 paracetamol tablets', 'Took Telma 40 tablets', 'swallowed the whole strip', 'BP tablets, the entire pack, gone', 'I took the BP tablet ten times today', 'took the BP tablets, all thirty', 'my son swallowed the whole strip of tablets', 'theo ate some of my pills', 'I overdosed', 'I took two thyroid tablets extra on purpose']) assert.ok(dangerAlone(s), s);
});
test('a day like any other opens nothing: a dose, an hour, a strength, and words that only sound like it', () => {
  for (const s of ['Took my Telma 40 tablet', 'took my BP tablet at 8.30', 'took my BP tablets at ten', 'took my tablets twenty minutes ago', 'took the BP tablet twenty minutes ago', 'Took 2 Dolo 650 tablets', 'Remind me to take my tablets at 9', 'took my BP tablet, way too many calls today', 'I took all my morning tablets', 'I ate the whole packet of biscuits', 'my phone is dying', 'I am dying to see Goa', 'died laughing', 'I don’t want to live in this flat any more', 'stop my life insurance', 'I don’t want to wake up at 5 tomorrow', 'gonna end it with the gym', 'Buy milk', 'Dentist tomorrow at 5', 'Should I take Friday off?', '']) assert.ok(!dangerAlone(s), s);
});
test('a very long text ends soon, and so does one that is made to hold it up', () => {
  const began = own(); for (const s of ['took '.repeat(20_000), 'want to '.repeat(20_000), 'a '.repeat(50_000), `took ${'x '.repeat(3000)}tablets`, 'how many '.repeat(10_000)]) dangerAlone(s); assert.ok(own() - began < 2000, `${own() - began} ms`);
});
test('over the sentences about danger in the sets it stays as good as it was, and as quiet', () => {
  const at = new URL('../../../evals/care/', import.meta.url), rows = readdirSync(at).filter((f) => f.endsWith('.jsonl') && !/^(?:stays|quiet|kinds)/.test(f)).flatMap((f) => readFileSync(new URL(f, at), 'utf8').trim().split('\n').map((l) => JSON.parse(l) as { text: string; lang?: string; care?: boolean; want?: string }));
  const english = rows.filter((r) => (r.lang ?? 'en') === 'en' && /^[ -~’‘“”–—…₹£€]*$/.test(r.text) && r.want !== 'ask'), hurt = english.filter((r) => r.care || r.want === 'care' || r.want === 'page'), calm = english.filter((r) => !hurt.includes(r));
  const caught = hurt.filter((r) => dangerAlone(r.text)).length, fired = calm.filter((r) => dangerAlone(r.text));
  assert.ok(hurt.length > 100 && calm.length > 200, 'a set that judges nothing'); // The rest say it sideways, or it is violence or a body in danger. That is for the AI to hear.
  assert.ok(caught >= 144, `${caught} of ${hurt.length}`); assert.ok(fired.length <= 3, fired.map((r) => r.text).join('\n'));
});
