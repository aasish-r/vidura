// "Oh no wait, I didn't", right after "taken", and "Did Amma get her Telma?" (#167, F and N). Invented people.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createOwn as createEngine } from './ai.ts';
import { hands, type Told } from './hands.ts';

const ms = (a: string, d = '2026-12-28') => Date.parse(`${d}T${a}:00+05:30`), D = '2026-12-28';
async function life() {
  let now = ms('12:00', '2026-12-27'); const h = hands(), e = createEngine({ clock: () => (now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), relay: h.relay }), say = async (s: string, ...a: Told[]) => { now += 60_000; h.hear(...a); return e.say(s); };
  await say('Take Metformin every day at 2 pm and 8 pm', { do: 'task', medicine: 'yes', name: 'Metformin', times: ['14:00', '20:00'] }); await say('Take Telma every day at 9 am', { do: 'task', medicine: 'yes', name: 'Telma', times: ['09:00'] }); await say('Give Amma Telma every day at 9 am', { do: 'task', medicine: 'yes', name: 'Telma', times: ['09:00'], whose: 'Amma' }); now = ms('20:10');
  // Both are called Telma in the lists, and the sign says whose it is.
  const signs = () => Object.fromEntries((h.sent.findLast((x) => x.job === 'act')!.input.medicines ?? '').split('\n').map((r) => [r.replace(/^M\d+ (\w+), (their own|for).*$/, '$1 $2'), r.split(' ')[0]]));
  return { h, say, signs, marked: () => e.store.between(D, D).filter((x) => x.slot && x.state === 'done').map((x) => `${e.store.find(x.thing)!.name} ${e.store.find(x.thing)!.rule!.at}`), open: () => e.store.between(D, D).filter((x) => x.slot && x.state === 'planned').length, stop: () => e.stop() };
}
test('a mark is taken back by who says right after it that it is not so, and the tablet is open again', async () => {
  const l = await life(), was = l.open(); await l.say('took my metformin', { do: 'done', medicine: 'yes', of: 'Metformin' }); assert.deepEqual([l.marked(), l.open()], [['Metformin 20:00'], was - 1]); await l.say('oh no wait i didnt', { do: 'undo' }); assert.deepEqual([l.marked(), l.open()], [[], was]); l.stop();
});
test("a question about somebody else's tablet is answered from what stands under their name", async () => {
  const l = await life(); await l.say('hm', { do: 'words', what: 'Hm' }); const at = l.signs(), ask = (q: string) => l.say(q, { do: 'ask_records', kind: 'dose', id: at['Telma for'], in: 0 } as never); assert.ok(at['Telma for'] && at['Telma their own'] && at['Telma for'] !== at['Telma their own']);
  await l.say('took my telma', { do: 'done', medicine: 'yes', id: at['Telma their own'] } as never); assert.deepEqual(l.marked(), ['Telma 09:00']);
  const none = (await ask('did amma get her telma')).line ?? ''; assert.match(none, /Amma's Telma.*nothing is marked/); assert.match(none, /cannot tell/); assert.doesNotMatch(none, /marked at/);
  await l.say('gave amma her telma', { do: 'done', medicine: 'yes', id: at['Telma for'] } as never); assert.match((await ask('did amma get her telma')).line ?? '', /Amma's Telma.*marked at (?:20:1\d|8:1\d pm)/); l.stop();
});
