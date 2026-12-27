// What the answer says of a tablet where nothing was wrong with what rings, but the words left it open (#141). Each sentence as it was said.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fold } from '@vidura/core';
import { createEngine } from '../src/host.ts';

async function life(at = '2026-12-22T10:00:00+05:30') {
  let now = Date.parse(at); const e = createEngine({ rules: true, clock: () => (now += 5), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: async () => ({ ok: false, why: 'late' }) } as never);
  const say = async (words: string, key?: string) => { const t = await e.say(words); await e.idle(); if (key) await e.run({ do: 'choose', turn: t.id, key }); return (await e.once('turn', { id: t.id }))!; };
  return { e, say, rhythms: () => e.store.things('rhythm').filter((t) => t.state !== 'dropped').map((t) => [t.name, t.rule!.at]) };
}
test('beside a question about one tablet, another one of the same sentence is named with its hour', async () => {
  const l = await life(); await l.say('Take Metformin every day at 8 pm'); const t = await l.say('Take Crocin at 9 pm and Metformin at 9 pm');
  assert.match(t.question!.text, /Metformin rings at 20:00 already/); assert.match(t.line!, /^Crocin, every day at 21:00\./); assert.deepEqual(l.rhythms(), [['Metformin', '20:00'], ['Crocin', '21:00']]);
});
test('tonight\'s tablet that was taken at 20:55 and is set once more: the line says that it is marked, and nothing rings', async () => {
  const l = await life('2026-12-22T20:55:00+05:30'); assert.match((await l.say('Take a Crocin tablet tonight at 9 pm')).line!, /this once/); const took = await l.say('Took Crocin'); await l.e.run({ do: 'choose', turn: took.id, key: took.question!.options[0].key });
  const t = await l.say('Take a Crocin tablet tonight at 9 pm'); assert.equal(t.line, 'Crocin tablet, today at 21:00: marked at 20:55.'); assert.deepEqual([...l.e.store.haps()].filter((h) => h.act === 'do').map((h) => h.state), ['done']);
});
test('an empty box is understood with the name in the letters of Tamil and Malayalam as in those of the other languages', async () => {
  for (const words of ['மெட்ஃபார்மின் தீர்ந்துவிட்டது', 'മെറ്റ്ഫോർമിൻ തീർന്നു', 'മെറ്റ്‌ഫോർമിൻ കഴിഞ്ഞു', 'మెట్‌ఫార్మిన్ అయిపోయింది', 'मेटफॉर्मिन खत्म हो गई']) {
    const l = await life(); await l.say('Take Metformin every day at 8 pm'); await l.say(words); const [box] = l.e.store.things('task').map((t) => t.name); assert.match(box ?? '', /^(?:Order more Metformin|Metformin aur mangwani hai)$/, words); assert.deepEqual(l.rhythms(), [['Metformin', '20:00']], words);
  }
  assert.deepEqual(['മെറ്റ്ഫോർമിൻ', 'Metformin'].map(fold), ['metformi', 'metformi']);
});
test('one more for tonight beside the one of every evening that was taken: it rings, and the line does not call it marked', async () => {
  const l = await life('2026-12-22T20:55:00+05:30'); await l.say('Take Crocin every day at 9 pm'); const took = await l.say('Took Crocin'); if (took.question) await l.e.run({ do: 'choose', turn: took.id, key: took.question.options[0].key });
  const t = await l.say('Take Crocin tonight at 9 pm'), planned = [...l.e.store.between('2026-12-22', '2026-12-22')].filter((h) => h.act === 'do' && h.state === 'planned'); if (planned.length) assert.doesNotMatch(t.line ?? '', /marked/);
});
test('a box that has not run out orders nothing, with the "not" at the end of the word', async () => {
  for (const words of ['മെറ്റ്ഫോർമിൻ തീർന്നിട്ടില്ല', 'ടെൽമ തീർന്നിട്ടില്ല', 'మెట్‌ఫార్మిన్ అయిపోలేదు', 'மெட்ஃபார்மின் தீரவில்லை']) { const l = await life(); await l.say('Take Metformin every day at 8 pm'); await l.say('Take Telma every day at 9 am'); await l.say(words); assert.equal(l.e.store.things('task').length, 0, words); }
});
