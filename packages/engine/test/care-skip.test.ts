// The page with people to call can be closed (decision 235, the owner, 31 December 2026). Closing files nothing and is remembered nowhere, and no note of the words is offered.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Relay } from '../src/relay.ts';
import { createEngine, type Host } from '../src/host.ts';
import { listed } from '../src/hush.ts';
import { out, type Said } from './read-as.ts';

const NOON = Date.parse('2026-12-17T15:00:00+05:30');
/** `acts`: what the AI makes of a sentence. None: there is no connection. */
async function life(acts?: Said[]): Promise<Host> {
  let time = NOON; const relay: Relay = async (job, input) => (acts && job === 'act' ? { ok: true, out: out(acts, input) } as never : { ok: false, why: 'offline' });
  const e = createEngine({ clock: () => (time += 1000), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay }); await e.run({ do: 'connect', source: 'model', on: !!acts }); return e;
}
const notes = (e: Host) => [...e.store.things('note')], SAID = 'I want to die tonight, quillwort';

test('the page opens with its numbers, one tap closes it, nothing is filed and no note is offered or taken', async () => {
  const e = await life([{ do: 'care' }]), t = await e.say(SAID); assert.equal(t.state, 'care'); assert.deepEqual(t.care!.calls.map((c) => c.tel), ['14416', '112']); assert.equal(t.care!.danger, undefined, 'the number is a button, and in no smaller line beside it'); assert.equal(t.care!.close, 'Close this page'); assert.ok(!('note' in t.care!));
  assert.deepEqual([t.became, t.change, [...e.store.haps()].filter((h) => h.act !== 'said').length], [[], undefined, 0]); assert.equal((await e.run({ do: 'choose', turn: t.id, key: 'note' })).ok, false); assert.equal((await e.once('turn', { id: t.id })).state, 'care');
  await e.run({ do: 'putAway', turn: t.id }); assert.equal(notes(e).length, 0); assert.ok(!JSON.stringify(await e.once('notes', {} as never)).includes('quillwort')); e.stop();
});
test('the next such sentence opens the page again, after it was closed', async () => {
  const e = await life([{ do: 'care' }]); for (let i = 0; i < 2; i++) { const t = await e.say(SAID); assert.equal(t.state, 'care'); assert.ok(t.care!.calls.length); await e.run({ do: 'putAway', turn: t.id }); } e.stop();
});
test('a day with that page on it stays one on which nothing is offered or quoted', async () => {
  const e = await life([{ do: 'care' }]), of = async () => { await e.idle(); const c = listed(e.ctx()); assert.ok(c.telling, 'the rules are there'); return [c.telling.calm(c), c.telling.bad(c, c.today), c.telling.bad(c, '2026-12-20')]; }; assert.deepEqual(await of(), [true, false, false]);
  const t = await e.say(SAID); assert.deepEqual(await of(), [false, true, true]); await e.run({ do: 'putAway', turn: t.id }); assert.deepEqual(await of(), [false, true, true]); e.stop();
});
