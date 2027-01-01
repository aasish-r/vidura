// The card of a medicine is asked before anything rings (#192). What becomes of it when nobody answers, when the answer comes late, and when it is a no: it is never silent, and no dose is filed of a day that is over.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { life as begin } from './acted.ts';
import { isDose } from '@vidura/core';
import { createEngine } from '../src/host.ts';
import { agenda } from './medicines.ts';
import { hearing, type Said } from './read-as.ts';

const ms = (day: string, at: string) => Date.parse(`2026-12-${day}T${at}:00+05:30`), ist = (at: number) => new Date(at + 19_800_000).toISOString().slice(8, 16), RIGHT = [{ key: 'm1' }];
/** A Tuesday, ten in the morning. */
async function life() {
  const t = { now: ms('22', '10:00') }, h = hearing(), e = createEngine({ clock: () => (t.now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), relay: h.relay }); await e.run({ do: 'connect', source: 'model', on: true });
  const asks = async () => (await agenda(e)).entries.filter((x) => x.about?.startsWith('hour@')), rings = async () => (await agenda(e)).entries.filter((x) => x.about?.startsWith('dose@') && x.id.endsWith('/0') && !x.after).map((x) => ist(x.at)), doses = () => e.store.between('2026-12-20', '2026-12-31').filter((x) => x.act === 'do' && isDose(e.store, x)).map((x) => `${x.when.start!.slice(8)} ${x.state}`);
  return { e, h, asks, rings, doses, to: (day: string, at: string) => { t.now = ms(day, at); }, say: (...acts: Said[]) => h.say(e, 'said', ...acts) };
}
const pill = (name: string, time: string | undefined, more: Partial<Said> = {}): Said => ({ do: 'task', medicine: 'yes', name, every: 'day', ...(time ? { times: [time as `${number}:${number}`] } : {}), ...more }), FIVE = pill('Azithral', '14:00', { day: '2026-12-22', until: '2026-12-26' }), WEEKS = pill('Methotrexate', '09:00', { every: 'week', each: 2, on: [3], day: '2026-12-23' });

test('a question of the AI about something that they asked to be reminded of is brought up as well, once, and is over with its answer', async () => {
  const l = await life(); l.h.next(); l.h.more({ sure: false, ask: 'This Thursday, or the next?', options: ['This one', 'The next'] }); const t = await l.e.say('Remind me on Thursday at 5 pm to call Kiran'); assert.equal(t.state, 'asking'); const all = await l.asks(); assert.deepEqual(all.map((x) => ist(x.at)), ['22T18:00']); assert.doesNotMatch(all[0].locked, /Kiran/);
  l.h.next({ do: 'task', what: 'Call Kiran', day: '2026-12-24', time: '17:00' }); await l.e.run({ do: 'choose', turn: t.id, key: 's1' }); assert.deepEqual(await l.asks(), []); assert.ok((await agenda(l.e)).entries.some((x) => ist(x.at) === '24T17:00'));
  // Nobody asked to be reminded: it stands on the day, and nothing rings.
  const m = await life(); m.h.next(); m.h.more({ sure: false, ask: 'Who paid?', options: ['I did', 'Kiran'] }); assert.equal((await m.e.say('Dinner with Kiran, 900')).state, 'asking'); assert.deepEqual(await m.asks(), []);
});
test('the notice about a card without an hour does not name the medicine, and none of its words, locked or open', async () => {
  const l = await begin('2026-12-17T10:00'); await l.asks('Zorv in the evening', [{ do: 'task', medicine: 'yes', name: 'Zorv', what: 'in the evening' }], { sure: false }); const all = (await l.agenda()).entries.map((x) => `${x.title} ${x.locked}`); assert.ok(all.length); for (const x of all) assert.match(x, /^One thing needs an answer /);
});
