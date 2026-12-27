// Small things that a page said and that were not so: the minute, the evening at noon, a month that nobody lived here.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createOwn as createEngine } from './ai.ts';
import { hands, type Told } from './hands.ts';
import { everyMinute, toNextMinute } from '../src/minute.ts';

const life = (from: string) => { let now = Date.parse(`${from}:00+05:30`); const h = hands(), e = createEngine({ clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: h.relay }); return { e, say: (words: string, a: Told) => { h.hear(a); return e.say(words); }, to: (t: string) => { now = Date.parse(`${t}:00+05:30`); } }; };
test('the page turns with the clock, wherever in a minute it was opened, and a minute that fails does not stop it', () => {
  for (const s of [0, 1, 30_000, 59_000, 59_999]) { const at = Date.UTC(2026, 11, 17, 6, 46) + s, turn = at + toNextMinute(at); assert.equal(Math.floor(turn / 60_000), Math.floor(at / 60_000) + 1); assert.ok(turn % 60_000 < 100, `${s}: ${turn % 60_000} ms late`); }
  let now = Date.UTC(2026, 11, 17, 6, 46, 48), due: (() => void) | undefined; const seen: number[] = []; everyMinute(() => { seen.push(now % 60_000); if (seen.length === 2) throw new Error('once'); }, { now: () => now, wait: (f, ms) => { due = f; now += ms; } });
  for (let i = 0; i < 4; i++) { const f = due!; const at = now; try { f(); } catch { /* the second one */ } assert.ok(now > at); } assert.equal(seen.length, 4);
});
test('nothing is waiting: at noon it is the rest of the day that is free, in the evening the evening, and at night nothing is given away', async () => {
  for (const [at, line] of [['09:40', 'Nothing is waiting. The evening is yours.'], ['12:16', 'Nothing is waiting. The rest of the day is yours.'], ['16:59', 'Nothing is waiting. The rest of the day is yours.'], ['17:00', 'Nothing is waiting. The evening is yours.'], ['23:30', 'Nothing is waiting.']] as const) {
    const { e, say, to } = life('2026-12-17T08:00'); await say('Remind me to call the bank at 9 am', { do: 'task', what: 'Call the bank', in: 0, time: '09:00' }); to('2026-12-18T08:00'); await say('Remind me to pay the milkman at 8:30 am', { do: 'task', what: 'Pay the milkman', in: 0, time: '08:30' }); to(`2026-12-18T${at}`); const [t] = e.store.things('task').filter((x) => /milk/i.test(x.name)); await e.run({ do: 'tick', id: t.id, done: true }); assert.equal((await e.once('day', { day: '2026-12-18' })).line, line, at); e.stop();
  }
});
test('nothing is set beside a month ago before there was one, and then it is', async () => {
  const { e, say, to } = life('2026-12-01T10:00'); await say('Remind me to call the bank', { do: 'task', what: 'Call the bank' }); to('2026-12-03T10:00'); assert.doesNotMatch((await e.once('tasks', { side: 'personal' })).line ?? '', /month/); to('2027-01-05T10:00'); await say('Remind me to call Asha', { do: 'task', what: 'Call Asha' }); assert.match((await e.once('tasks', { side: 'personal' })).line!, /One more than a month ago/);
});
