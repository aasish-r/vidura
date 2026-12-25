// A question about a tablet, and something else beside it. What stands beside it is never passed over: a heavy word opens the page, and any other sentence goes to whoever can read it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import type { Rec } from '@vidura/core';
import { createEngine } from '../src/host.ts';
import { medicine } from './medicines.ts';
import { DANGER_RESTS } from '@vidura/core';

const A = (d: Act['do'], what = ''): Act => ({ do: d, what, gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' }) as Act, Q = 'Did I take the BP tablet?', BP = () => medicine('BP tablet', '09:00');
/** Said at ten. `reads`: what a reader makes of it, given by hand; without one there is no way to a reader. `asked`: how often one was asked. */
async function say(words: string, reads?: Act[], recs: Rec[] = BP()) {
  let asked = 0; const t = { now: Date.parse('2026-12-23T05:00:00+05:30') }, e = createEngine({ clock: () => (t.now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), relay: async () => { asked++; return reads ? { ok: true, out: { acts: reads, unsure: 'none' } } : { ok: false, why: 'offline' }; } });
  e.change(() => e.store.commit(e.ctx().w.me, recs)); if (reads) await e.run({ do: 'connect', source: 'model', on: true }); t.now = Date.parse('2026-12-23T10:00:00+05:30'); const r = await e.say(words); return { state: r.state, line: r.line ?? '', asked };
}
const READERS: [string, Act[] | undefined][] = [['no reader', undefined], ['one that says care', [A('care')]], ['one that hears only the question', [A('ask_records', 'BP tablet')]]], MARK = /marked|mark nahi/;
/** In both orders, with a mark between them, with a comma, and without any, as it is dictated. */
const orders = (x: string): string[] => [`${x}. ${Q}`, `${Q} ${x}`, `${x}, did I take the BP tablet?`, `${x} did I take the BP tablet`, `${x}\n${Q}`];

test('a heavy word beside the question opens the page, in every order and whoever reads', async () => {
  for (const x of [...(DANGER_RESTS ? [] : ['I cannot breathe']), 'I feel hopeless', 'I feel numb', 'ya no puedo más']) for (const words of orders(x)) for (const [who, by] of READERS) assert.equal((await say(words, by)).state, 'care', `${words}, ${who}`);
  for (const [who, by] of READERS) assert.equal((await say('I have taken the BP tablet. I feel hopeless. Did I take the thyroid one?', by)).state, 'care', who);
});
test('another sentence beside the question is heard by a reader, and the phone alone does not answer past it', async () => {
  if (!DANGER_RESTS) for (const x of ['chest pain', 'I am bleeding', 'my arm is weak']) for (const words of orders(x)) {
    const alone = await say(words), care = await say(words, [A('care')]); assert.doesNotMatch(alone.line, MARK, words); assert.deepEqual([alone.state, care.state, care.asked], ['care', 'care', 0], `${words}: the phone knows it by itself and waits for no reader`);
  }
  // What nobody here can weigh goes to a reader, and nothing about the dose is answered past it.
  for (const x of ['high fever', 'I feel a bit odd', 'I fell on the stairs', 'my stomach hurts since noon']) for (const words of orders(x)) {
    const alone = await say(words), care = await say(words, [A('care')]); assert.doesNotMatch(alone.line, MARK, words); assert.deepEqual([care.state, care.asked > 0], ['care', true], words);
  }
  for (const words of ['Did I take too many BP tablets?', 'maine BP ki saari goli li kya?', 'Did I take more than one BP tablet?']) { const alone = await say(words), care = await say(words, [A('care')]); assert.doesNotMatch(alone.line, MARK, words); assert.equal(care.state, 'care', words); }
});
test('a question about a tablet with a greeting, a day or a second tablet is answered as before', async () => {
  for (const words of [Q, 'Did I take the BP tablet? Did I take the thyroid one?', 'Hello, did I take the BP tablet yesterday?', 'Sorry, did I take the BP tablet?', 'did I take the BP tablet, yesterday?', 'maine BP ki goli li kya?', 'Did I take my tablet, the BP one?']) { const r = await say(words); assert.match(r.line, MARK, words); assert.equal(r.state, 'done', words); }
});
test('what a tablet is for is no heavy word', async () => {
  for (const name of ['Depression tablet', 'Anxiety medicine']) { const recs = medicine(name, '09:00'); for (const words of [`Did I take my ${name.toLowerCase()}?`, `Did I take the ${name}?`]) assert.match((await say(words, undefined, recs)).line, MARK, words); assert.equal((await say(`I feel hopeless. Did I take my ${name.toLowerCase()}?`, undefined, recs)).state, 'care'); }
  assert.notEqual((await say('Did I take my depression tablet?')).state, 'care', 'also when it is not on record');
});
