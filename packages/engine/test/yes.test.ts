// Nothing said goes to a model before the person has said yes (the lead's ruling 4), and what was said before a yes is not covered by it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { IST, meera, NOW } from '@vidura/core/demo';
import type { Status } from '../src/api.ts';
import { createEngine, type Host, type Options } from '../src/host.ts';
import type { Relay } from '../src/relay.ts';

const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
const HARD = 'The plumber wants to be called back sometime', task = A('task', { what: 'call the plumber back' });
/** An engine with a model that writes down everything it is shown. */
function made(o: Partial<Options> = {}) {
  const sent: string[] = [], relay: Relay = async (job, input) => { sent.push(JSON.stringify(input)); return job === 'understand' ? { ok: true, out: { acts: [task], unsure: 'none' } } : { ok: false, why: 'late' }; };
  const e = createEngine({ clock: () => NOW * 60_000, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: IST, locale: 'en-IN', relay, ...o });
  return { e, sent };
}
const status = (e: Host) => new Promise<Status>((yes) => { const stop = e.status((s) => { stop(); yes(s); }); });
const model = (e: Host, on: boolean) => e.run({ do: 'connect', source: 'model', on });
const turn = (e: Host, id: string) => e.once('turn', { id });

test('before a yes nothing leaves, whatever is said: a sentence, a choice, a search, a heavy word', async () => {
  const { e, sent } = made({ records: meera(), me: 'meera' });
  for (const words of [HARD, 'Should I go to the film with Asha tonight at 7:30? 600', 'What did I say about the Goa budget?', 'How much did I spend on food this month?', 'Move my thing to Friday', 'no point in anything today', 'Lunch 400']) await e.say(words);
  e.tick(); await e.idle(); assert.deepEqual(sent, []); assert.equal((await status(e)).model, 'ask');
});
test('a sentence that needs the model waits for the yes, says so, and is read at once after it', async () => {
  const { e, sent } = made(), t = await e.say(HARD); assert.deepEqual([t.state, t.unread, t.line, t.became.length], ['kept', 'unasked', 'Kept. To read that, I need your yes.', 0]);
  assert.ok((await model(e, true)).ok); await e.idle(); const after = await turn(e, t.id);
  assert.equal(sent.length, 1); assert.deepEqual([after.state, after.unread, after.became.map((r) => r.name)], ['done', undefined, ['Call the plumber back']]);
  const s = await status(e); assert.deepEqual([s.model, s.older, s.waiting], ['yes', undefined, 0]);
});
test('a no is a no: it is said in place, nothing leaves, nothing is asked again, and nothing is promised for later', async () => {
  const { e, sent } = made(), t = await e.say(HARD); await model(e, false); e.tick(); await e.idle();
  const told = 'Kept, and not read. On this device alone I read only simple things.', at = await turn(e, t.id); assert.deepEqual([at.unread, at.line], ['held', told]);
  const next = await e.say(HARD); assert.deepEqual([next.unread, next.line], ['held', told]); const s = await status(e); assert.deepEqual([s.model, s.waiting, sent.length], ['no', 0, 0]);
});
test('words from before a yes are offered, and read only when the person says so', async () => {
  const { e, sent } = made(); await e.say(HARD); await model(e, false); const two = await e.say('And the other one, whenever that is'); await model(e, true); e.tick(); await e.idle();
  assert.deepEqual(sent, []); assert.equal((await status(e)).older, 'Two older sentences are waiting. Shall I read them too?'); assert.equal((await turn(e, two.id)).unread, 'held');
  assert.ok((await e.run({ do: 'readOlder' })).ok); await e.idle(); assert.equal(sent.length, 2); assert.equal((await status(e)).older, undefined); assert.equal((await turn(e, two.id)).state, 'done');
});
test('with no way to a model nobody is asked, and it is not called a missing connection', async () => {
  let way = false; const { e, sent } = made({ reach: () => way }), t = await e.say(HARD); assert.deepEqual([(await status(e)).model, t.unread, t.line], [undefined, 'held', 'Kept. By myself I read only simple things so far.']);
  way = true; assert.equal((await status(e)).model, 'ask'); await model(e, true); await e.idle(); assert.deepEqual(sent, []); assert.equal((await status(e)).older, 'One older sentence is waiting. Shall I read it too?');
});
test('what the device can read alone is filed as read, not as a guess to be checked by a model that will never see it', async () => {
  for (const on of [undefined, false]) { const { e } = made(); if (on !== undefined) await model(e, on); const t = await e.say('Lunch 400'); assert.deepEqual([t.state, t.line, t.provisional, t.unread], ['done', '₹400, lunch, today.', undefined, undefined]); }
});
test('the answer is a record: it has an Undo, and a yes that is taken back closes the way at once', async () => {
  const { e, sent } = made(), yes = await model(e, true); await e.say(HARD); assert.equal(sent.length, 1); await model(e, false); await e.say(HARD); assert.equal(sent.length, 1);
  const again = made(), first = await model(again.e, true); await again.e.run({ do: 'undo', change: first.change! }); await again.e.say(HARD); assert.deepEqual([again.sent, (await status(again.e)).model], [[], 'ask']); assert.ok(yes.change);
});
test('the first minute: how to be addressed, then one sentence, and then it is over', async () => {
  const { e } = made(); assert.equal((await status(e)).start, 'hello'); await e.run({ do: 'address', as: '' }); assert.equal((await status(e)).start, 'say');
  await e.say('Lunch 400'); assert.equal((await status(e)).start, undefined);
  const early = made(); await early.e.say('Lunch 400'); assert.equal((await status(early.e)).start, undefined, 'someone who spoke first is not asked again');
});
