import assert from 'node:assert/strict';
import { test } from 'node:test';
import { demoLife } from '../src/demo/life.ts';

test('the demo answers the drawn questions with two futures, and says what each costs', async () => {
  const life = await demoLife();
  for (const words of ['Asha wants to see a film tonight. Should I say yes?', 'Team drinks tonight. Should I go?']) {
    const t = await life.say(words);
    assert.equal(t.state, 'choosing');
    assert.match(t.line!, /fits?, madam, if the review moves to/);
    assert.equal(t.futures!.length, 2);
    for (const f of t.futures!) assert.ok(f.costs.length > 0, f.label);
  }
});

test('a sentence that nobody can read is kept, and no meaning is made up for it', async () => {
  const t = await (await demoLife()).say('My grandmother liked mangoes, you know');
  assert.equal(t.state, 'kept');
  assert.deepEqual([t.became, t.change], [[], undefined]);
});

test('on Friday the evening has been lived: the film was seen, and her words are there', async () => {
  const life = await demoLife('2026-12-18T07:10'), night = await life.once('night', { day: '2026-12-17' }), words = await life.once('words', { day: '2026-12-17' });
  assert.equal(night.last?.name, 'Film with Asha');
  assert.ok(words.rows.some((r) => r.name === 'Good film. Tired, but glad I went.'));
});

test('money is a cost of a choice when somebody said it, and an amount that nobody said is never put in', async () => {
  const life = await demoLife(), costs = async (words: string) => (await life.say(words)).futures![0].costs.map((c) => c.text);
  assert.ok((await costs('Asha wants to see a film tonight for 600. Should I say yes?')).some((t) => /₹600 .*Goa/.test(t)));
  assert.ok(!(await costs('Asha wants to see a film tonight. Should I say yes?')).some((t) => /₹/.test(t)), 'the example reader hands over 600, and nobody said it');
});
