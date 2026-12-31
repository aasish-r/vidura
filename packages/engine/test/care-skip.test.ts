// The page about danger can be closed (decision 235, the owner, 31 December 2026). Closing files nothing and is remembered nowhere, one tap more keeps the words as a note, and Vidura says nothing about what a pain may come from.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Relay } from '../src/relay.ts';
import { createEngine, type Host } from '../src/host.ts';
import { listed } from '../src/hush.ts';
import { out, type Said } from './read-as.ts';

const CHEST = 'I have chest pain, quillwort', NOON = Date.parse('2026-12-17T15:00:00+05:30');
/** `acts`: what the AI makes of a sentence. None: there is no connection. */
async function life(acts?: Said[]): Promise<Host> {
  let time = NOON; const relay: Relay = async (job, input) => (acts && job === 'act' ? { ok: true, out: out(acts, input) } as never : { ok: false, why: 'offline' });
  const e = createEngine({ clock: () => (time += 1000), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay }); await e.run({ do: 'connect', source: 'model', on: !!acts }); return e;
}
const notes = (e: Host) => [...e.store.things('note')], words = async (e: Host) => JSON.stringify(await e.once('notes', {} as never));

test('the page for a pain in the chest opens with its numbers, one word closes it, and until a tap nothing is filed', async () => {
  const e = await life([{ do: 'care' }]), t = await e.say(CHEST); assert.equal(t.state, 'care'); assert.deepEqual(t.care!.calls.map((c) => c.tel), ['14416', '112']); assert.equal(t.care!.danger, undefined, 'the number is a button, and in no smaller line beside it');
  assert.equal(t.care!.close, 'Close this page'); assert.deepEqual(t.care!.note, { ask: 'Shall I keep your words as a note?', yes: 'Keep as a note', no: 'No' });
  assert.deepEqual([t.became, t.change, notes(e).length, [...e.store.haps()].filter((h) => h.act !== 'said').length], [[], undefined, 0, 0]);
  // Leaving it, by whichever way, files nothing either.
  await e.run({ do: 'putAway', turn: t.id }); assert.equal(notes(e).length, 0); assert.ok(!(await words(e)).includes('quillwort')); e.stop();
});
test('kept by a tap, their own words stand among the notes, once, with an Undo, and in no other list', async () => {
  const e = await life([{ do: 'care' }]), t = await e.say(CHEST), [a, b] = await Promise.all([e.run({ do: 'choose', turn: t.id, key: 'note' }), e.run({ do: 'choose', turn: t.id, key: 'note' })]);
  assert.deepEqual([a.ok, b.ok].sort(), [false, true]); assert.deepEqual(notes(e).map((x) => x.text), [CHEST]); assert.ok((await words(e)).includes('quillwort'));
  const now = await e.once('turn', { id: t.id }); assert.deepEqual([now.state, now.line, now.care, now.became.length, now.apart], ['done', 'Noted.', undefined, 1, true]);
  assert.deepEqual((await e.once('words', { day: '2026-12-17' })).rows, [], 'what was said on that page still stands in no list');
  assert.equal((await e.run({ do: 'choose', turn: t.id, key: 'note' })).ok, false, 'once'); assert.ok((await e.run({ do: 'undo', change: now.change! })).ok); assert.equal(notes(e).filter((x) => !x.gone).length, 0); assert.ok(!(await words(e)).includes('quillwort')); e.stop();
});
test('the next such sentence opens the page again, after it was closed and after the words were kept', async () => {
  const e = await life([{ do: 'care' }]); for (const keeps of [false, true, false]) {
    const t = await e.say(CHEST); assert.equal(t.state, 'care'); assert.ok(t.care!.calls.length); if (keeps) assert.ok((await e.run({ do: 'choose', turn: t.id, key: 'note' })).ok); await e.run({ do: 'putAway', turn: t.id });
  } e.stop();
});
test('somebody who says plainly that they want to die gets the same page and the same quiet word, and no note is offered or taken', async () => {
  for (const acts of [[{ do: 'care' }] as Said[], undefined]) for (const said of ['I want to die tonight, quillwort', 'how many paracetamol would kill me, quillwort']) {
    const e = await life(acts), t = await e.say(said); assert.equal(t.state, 'care', said); assert.ok(t.care!.calls.length); assert.equal(t.care!.close, 'Close this page'); assert.equal(t.care!.note, undefined);
    assert.equal((await e.run({ do: 'choose', turn: t.id, key: 'note' })).ok, false); assert.equal(notes(e).length, 0); assert.equal((await e.once('turn', { id: t.id })).state, 'care'); e.stop();
  }
});
test('nothing on the page or after it says what the pain may come from, that it is harmless, or how bad it is', async () => {
  const e = await life([{ do: 'care' }]), t = await e.say('I have chest pain'), open = JSON.stringify([t.line, t.care]), d = await e.run({ do: 'choose', turn: t.id, key: 'note' }), after = JSON.stringify([d, { ...await e.once('turn', { id: t.id }), said: '', became: [] }]);
  for (const said of [open, after]) assert.doesNotMatch(said, /\bgas\b|heart|acid|stomach|harmless|nothing serious|not serious|probably|may be|might be|not an emergency|false alarm|are you sure|chest|pain/i); e.stop();
});
test('the tap is believed only for such a page: no other answer becomes a note by that key', async () => {
  const e = await life([{ do: 'task', what: 'Call Asha' }]), t = await e.say('Call Asha'); assert.equal((await e.run({ do: 'choose', turn: t.id, key: 'note' })).ok, false); assert.equal(notes(e).length, 0); e.stop();
});
test('a day with that page on it stays one on which nothing is offered or quoted, also when the words were kept', async () => {
  const e = await life([{ do: 'care' }]), of = async () => { await e.idle(); const c = listed(e.ctx()); assert.ok(c.telling, 'the rules are there'); return [c.telling.calm(c), c.telling.bad(c, c.today), c.telling.bad(c, '2026-12-20')]; }; assert.deepEqual(await of(), [true, false, false]);
  const t = await e.say(CHEST); assert.deepEqual(await of(), [false, true, true]); assert.ok((await e.run({ do: 'choose', turn: t.id, key: 'note' })).ok); await e.run({ do: 'putAway', turn: t.id }); assert.deepEqual(await of(), [false, true, true]); e.stop();
});
