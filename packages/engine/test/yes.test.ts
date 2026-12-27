// Nothing said goes to a model before the person has said yes (the lead's ruling 4), and what was said before a yes is not covered by it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Act, say } from '@vidura/assistant';
import { IST, meera, NOW } from '@vidura/core/demo';
import type { Status } from '../src/api.ts';
import { createEngine, type Host, type Options } from '../src/host.ts';
import type { Relay } from '../src/relay.ts';

const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
const HARD = 'The plumber wants to be called back sometime', task = A('task', { what: 'call the plumber back' });
/** An engine with a model that writes down everything it is shown. */
function made(o: Partial<Options> = {}) {
  const sent: string[] = [], relay: Relay = async (job, input) => { sent.push(JSON.stringify(input)); return job === 'understand' ? { ok: true, out: { acts: [task], unsure: 'none' } } : { ok: false, why: 'late' }; };
  const e = createEngine({ rules: true, clock: () => NOW * 60_000, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: IST, locale: 'en-IN', relay, ...o });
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
  const { e, sent } = made(), t = await e.say(HARD); assert.deepEqual([t.state, t.unread, t.line, t.became.length], ['kept', 'unasked', 'I wrote that down under Notes. I do not understand it without help.', 0]);
  assert.ok((await model(e, true)).ok); await e.idle(); const after = await turn(e, t.id);
  assert.equal(sent.length, 1); assert.deepEqual([after.state, after.unread, after.became.map((r) => r.name)], ['done', undefined, ['Call the plumber back']]);
  const s = await status(e); assert.deepEqual([s.model, s.older, s.waiting], ['yes', undefined, 0]);
});
test('a sentence nobody will read can be made a task with one tap: their own words, no day, and an Undo', async () => {
  const { e, sent } = made(), t = await e.say(HARD); assert.equal((await e.run({ do: 'choose', turn: t.id, key: 'task' })).ok, false, 'while the question stands, the question is what stands there'); await model(e, false);
  assert.equal((await e.once('day', { day: '2026-12-17' })).waiting?.[0]?.held, true); const d = await e.run({ do: 'choose', turn: t.id, key: 'task' }); assert.ok(d.ok && d.change); const after = await turn(e, t.id);
  assert.deepEqual([after.state, after.unread, after.became.map((r) => r.name)], ['done', undefined, [HARD]]); assert.equal((await e.once('day', { day: '2026-12-17' })).waiting, undefined);
  await model(e, true); await e.idle(); assert.deepEqual(sent, [], 'it was dealt with, so it does not go later'); assert.ok((await e.run({ do: 'undo', change: d.change })).ok); assert.deepEqual((await turn(e, t.id)).became, []);
});
test('a kept sentence says why it waits now, and after thirty days it promises nothing', async () => {
  let now = NOW * 60_000, why: 'offline' | 'limit' = 'offline'; const e = made({ clock: () => now, relay: async () => ({ ok: false, why }) }).e, t = await e.say(HARD), line = async () => (await turn(e, t.id)).line!;
  assert.equal(await line(), 'I wrote that down under Notes. I do not understand it without help.'); await model(e, true); await e.idle(); assert.equal(await line(), 'Kept on this device. I will read it when there is a connection.');
  why = 'limit'; now += 2 * 3_600_000; e.tick(); await e.idle(); assert.match(await line(), /^Kept\. I will read it after \d/); const day = (await e.once('day', { day: '2026-12-17' })).waiting?.map((w) => w.note); assert.deepEqual(day, ['Kept. I will read it later.']);
  now += 31 * 864e5; e.tick(); await e.idle(); assert.equal(await line(), 'Kept as you said it, and not read.'); assert.deepEqual((await e.once('day', { day: '2026-12-17' })).waiting?.map((w) => w.note), ['kept, and not read']);
});
test('a no is a no: it is said in place, nothing leaves, nothing is asked again, and nothing is promised for later', async () => {
  const { e, sent } = made(), t = await e.say(HARD); await model(e, false); e.tick(); await e.idle();
  const told = 'I wrote that down under Notes. I did not understand it, so I have done nothing else.', at = await turn(e, t.id); assert.deepEqual([at.unread, at.line], ['held', told]);
  const next = await e.say(HARD); assert.deepEqual([next.unread, next.line], ['held', told]); const s = await status(e); assert.deepEqual([s.model, s.waiting, sent.length], ['no', 0, 0]);
});
test('words from before a yes are offered, and read only when the person says so', async () => {
  const { e, sent } = made(); await e.say(HARD); await model(e, false); const two = await e.say('And the other one, whenever that is'); await model(e, true); e.tick(); await e.idle();
  assert.deepEqual(sent, []); assert.equal((await status(e)).older, 'Two older sentences are waiting. Shall I read them too?'); assert.equal((await turn(e, two.id)).unread, 'held');
  assert.ok((await e.run({ do: 'readOlder' })).ok); await e.idle(); assert.equal(sent.length, 2); assert.equal((await status(e)).older, undefined); assert.equal((await turn(e, two.id)).state, 'done');
});
test('with no way to a model nobody is asked, and it is not called a missing connection', async () => {
  let way = false; const { e, sent } = made({ reach: () => way }), t = await e.say(HARD); assert.deepEqual([(await status(e)).model, t.unread, t.line], [undefined, 'held', 'I wrote that down under Notes. I did not understand it, so I have done nothing else.']);
  way = true; assert.equal((await status(e)).model, 'ask'); await model(e, true); await e.idle(); assert.deepEqual(sent, []); assert.equal((await status(e)).older, 'One older sentence is waiting. Shall I read it too?');
});
test('what the device can read alone is filed as read, not as a guess to be checked by a model that will never see it', async () => {
  for (const on of [undefined, false]) { const { e } = made(); if (on !== undefined) await model(e, on); const t = await e.say('Lunch 400'); assert.deepEqual([t.state, t.line, t.provisional, t.unread], ['done', 'Noted. I will count ₹400 under food.', undefined, undefined]); }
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
test('a no ends what waited before it: after a later yes it is offered, and does not go by itself', async () => {
  // Said with a yes and no connection, then a no, then a yes. With the same words on a second device that hears of the no by sync, and with a yes that is taken back in place of a no.
  const roads: ((e: Host, first: string, other: Host) => Promise<unknown>)[] = [
    async (e) => { await model(e, false); await model(e, true); },
    async (e, first) => { await e.run({ do: 'undo', change: first }); await model(e, true); },
    async (e, _, other) => { other.store.join(e.store.snapshot()); for (const c of e.store.log.values()) other.store.receive(c); await model(other, false); await model(other, true); for (const c of other.store.log.values()) e.store.receive(c); },
  ];
  for (const road of roads) {
    let up = false; const sent: string[] = [], relay: Relay = async (job, input) => { if (!up) return { ok: false, why: 'offline' }; sent.push(JSON.stringify(input)); return job === 'understand' ? { ok: true, out: { acts: [task], unsure: 'none' } } : { ok: false, why: 'late' }; };
    const { e } = made({ relay }), { e: other } = made(), first = await model(e, true), t = await e.say(HARD), l = await e.say('Lunch 400'); await road(e, first.change!, other); up = true; e.tick(); await e.idle();
    assert.deepEqual(sent, []); assert.equal((await status(e)).older, 'Two older sentences are waiting. Shall I read them too?'); assert.deepEqual([(await turn(e, t.id)).unread, (await turn(e, t.id)).line], ['held', 'I wrote that down under Notes. I did not understand it, so I have done nothing else.']); assert.equal((await turn(e, l.id)).provisional, undefined);
    await e.say(HARD); assert.equal(sent.length, 1, 'a new one is covered'); assert.doesNotMatch(sent[0], /Lunch/); await e.run({ do: 'readOlder' }); await e.idle(); assert.equal(sent.length, 3); assert.equal((await status(e)).older, undefined);
  }
});
test('a sentence said on one device after a no on another, which had not arrived, is offered after the next yes', async () => {
  const { e: other } = made({ clock: () => NOW * 60_000 - 3_600_000 }); await model(other, false); const { e, sent } = made(), t = await e.say(HARD); assert.equal(t.unread, 'unasked');
  for (const c of other.store.log.values()) e.store.receive(c); await model(e, true); e.tick(); await e.idle(); assert.deepEqual(sent, []); assert.equal((await status(e)).older, 'One older sentence is waiting. Shall I read it too?');
});
test('whatever the order of saying, yes, no, taking back, losing the connection and time, only what may leave leaves', async () => {
  for (let seed = 1; seed <= 60; seed++) {
    let x = seed * 7919, n = 0, up = true, at = NOW * 60_000; const rnd = (k: number) => { x = (x * 48271) % 2147483647; return x % k; };
    const may = new Map<string, boolean>(), wrong: string[] = []; let now: 'ask' | 'yes' | 'no' = 'ask', undo: string | undefined;
    const relay: Relay = async (job, input) => { if (now !== 'yes') wrong.push(`${job} while ${now}`); if (!up) return { ok: false, why: 'offline' }; if (job === 'understand') { const said = (input as { said: string }).said; if (!may.get(said)) wrong.push(said); } return job === 'understand' ? { ok: true, out: { acts: [task], unsure: 'none' } } : { ok: false, why: 'late' }; };
    const { e } = made({ relay, clock: () => at }), end = (asked: boolean) => { for (const [k, v] of may) if (v || !asked) may.set(k, false); };
    for (let i = 0; i < 40; i++) { const step = rnd(7); at += 61_000 * (1 + rnd(90));
      if (step < 2) { const words = `The plumber wants calling back, number ${'abcdefghijklmnopqrstuvwxyz'[n % 26]}${n++}`; may.set(words, now !== 'no'); await e.say(words); }
      else if (step === 2) { if (now !== 'yes') { if (now === 'no') end(false); now = 'yes'; } undo = (await model(e, true)).change ?? undo; }
      else if (step === 3) { end(false); now = 'no'; await model(e, false); undo = undefined; }
      else if (step === 4 && undo && now === 'yes') { const was = e.store.writes('reads:model').length; end(false); now = 'no'; await e.run({ do: 'undo', change: undo }); now = was === 1 ? 'ask' : 'no'; undo = undefined; }
      else if (step === 5) up = !up; else if (step === 6 && now === 'yes' && rnd(4) === 0) { for (const k of may.keys()) may.set(k, true); await e.run({ do: 'readOlder' }); }
      e.tick(); await e.idle(); assert.deepEqual(wrong, [], `seed ${seed}, step ${i}`); }
  }
});
test('what was not understood stands where the line says, before the yes and after the no, and nothing else came of it', async () => {
  const { e } = made(), at = async () => (await e.once('notes', {})).items.map((n) => n.title), rest = () => [...e.store.haps()].filter((h) => h.act !== 'said').length + e.store.things('task').length;
  const t = await e.say(HARD); assert.match(t.line!, /under Notes/); assert.deepEqual(await at(), [HARD]); assert.equal(rest(), 0);
  await model(e, false); assert.match((await turn(e, t.id)).line!, /under Notes\. .*nothing else/); assert.deepEqual(await at(), [HARD]); assert.equal(rest(), 0);
});
test('neither line says "kept" or "read", in any language: nobody knew what had been kept, or where', () => {
  const v = (lang: string, latin?: boolean) => ({ lang, latin }) as never;
  for (const [voice, none] of [[v('en'), /\b(kept|read)\b/i], [v('hi', true), /\b(rakh|padh)/i], [v('es'), /guardad|le[eí]/i], [v('pt'), /guardad|\bl[êe]/i], [v('fr'), /gard|\blire|\blu\b/i], [v('de'), /aufgehoben|\blese/i], [v('it'), /conserv|\blegg/i]] as const) for (const k of ['unasked', 'notReadHere'] as const) { const line = say(k, {}, voice); assert.match(line, /Notes/); assert.doesNotMatch(line, none); }
});
