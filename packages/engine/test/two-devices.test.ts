// Two devices without a connection to each other, both used, and then they meet (#75: 5, 6, 14 and 34).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Agenda } from '../src/phone.ts';
import type { Host } from '../src/host.ts';
import { createOwn as createEngine } from './ai.ts';
import { type Says, signed } from './hears.ts';
import { nodeSql } from './node-sql.ts';

const at = (s: string) => Date.parse(`${s}:00+05:30`);
async function life() {
  let now = at('2026-12-17T10:00'), acts: Says[] | undefined; const sql = nodeSql();
  const make = (): Host => createEngine({ clock: () => ++now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', sql, relay: async (job, input) => (job === 'act' && acts ? { ok: true, out: { acts: signed(acts, input), sure: true } } : { ok: false, why: 'late' }) as never });
  let e = make(); await e.run({ do: 'connect', source: 'model', on: true });
  return { get e() { return e; }, at(s: string) { now = at(s); e.tick(); }, async say(s: string, ...as: Says[]) { acts = as.length ? as : undefined; const t = await e.say(s); await e.idle(); return t; }, async open() { await e.idle(); e.stop(); e = make(); await e.idle(); },
    rings: () => new Promise<Agenda>((y) => { const stop = e.agenda((x) => { y(x); queueMicrotask(() => { stop(); }); }); }), async day(d: string) { const x = await e.once('day', { day: d }); return [...x.above, ...x.today, ...x.below].map((r) => `${r.name} ${r.tick ?? ''}`.trim()); } };
}
type Life = Awaited<ReturnType<typeof life>>;
/** `first` is said on one, and both have it. */
async function pair(first: (a: Life) => Promise<unknown>) {
  const a = await life(), b = await life(); await first(a); b.e.store.join(a.e.store.snapshot());
  return { a, b, async meet(t: string) { const x = a.e.store.snapshot(), y = b.e.store.snapshot(); a.e.store.join(y); b.e.store.join(x); a.at(t); b.at(t); assert.equal(a.e.store.face(), b.e.store.face(), 'the same on both'); } };
}
const D = '2026-12-18', pill = (name: string, at: '07:00' | '09:00'): Says => ({ do: 'task', medicine: 'yes', name, times: [at], every: 'day' }), NINE: Says = { do: 'move', medicine: 'yes', of: 'Thyronorm', day: D, until: D, times: ['09:00'] }, dose = (l: Life) => l.e.store.between(D, D).find((h) => h.slot)!, thyronorm = (a: Life) => a.say('Remind me to take Thyronorm at 7 am every day', pill('Thyronorm', '07:00'));

for (const [what, plan, act] of [['moved', 'Move Thyronorm to 9 am today', NINE], ['left out', 'Skip Thyronorm today', { do: 'drop', medicine: 'yes', of: 'Thyronorm', day: D, until: D }]] as [string, string, Says][]) test(`a tablet taken on one device and ${what} on the other is taken, says so, and does not ring again`, async () => {
  const { a, b, meet } = await pair(thyronorm); b.at(`${D}T07:01`); assert.ok((await b.e.run({ do: 'tick', id: dose(b).id, done: true })).ok); a.at(`${D}T07:10`); await a.say(plan, act); await meet(`${D}T07:20`);
  for (const l of [a, b]) { assert.deepEqual(await l.day(D), ['Thyronorm done']); assert.ok((await l.rings()).entries.every((x) => !x.about?.startsWith(`dose@${D}`))); assert.match((await l.say('Did I take Thyronorm today?', { do: 'ask_records', kind: 'dose', of: 'Thyronorm', day: D })).line ?? '', /^Thyronorm, today, 0\d:\d\d: marked at 07:01/); await l.open(); assert.deepEqual(await l.day(D), ['Thyronorm done']); }
});
test('the ring that is on the screen already goes away when the other device says that it is taken', async () => {
  const { a, b, meet } = await pair(thyronorm); b.at(`${D}T07:01`); await b.e.run({ do: 'tick', id: dose(b).id, done: true }); a.at(`${D}T07:10`); await a.say('Move Thyronorm to 9 am today', NINE); a.at(`${D}T09:01`);
  const { about } = (await a.rings()).entries[0]; assert.ok(about!.startsWith(`dose@${D}T09:00#`)); await meet(`${D}T09:02`); const { over } = await a.rings(); assert.ok(over.includes(about!)); assert.ok(over.includes(`dose@${D}T07:00`));
});
test('and it does not take the ring of another tablet with it, which is due at that minute and still open', async () => {
  const { a, b, meet } = await pair(async (x) => { await thyronorm(x); await x.say('Remind me to take Metformin at 9 am every day', pill('Metformin', '09:00')); }); b.at(`${D}T07:01`); const mine = b.e.store.between(D, D).find((h) => h.when.start?.endsWith('07:00'))!; await b.e.run({ do: 'tick', id: mine.id, done: true });
  a.at(`${D}T07:10`); await a.say('Move Thyronorm to 9 am today', NINE); await meet(`${D}T09:01`); const { entries, over } = await a.rings(); assert.ok(!over.includes(`dose@${D}T09:00`)); assert.ok(entries[0].about!.startsWith(`dose@${D}T09:00#`)); assert.match(entries[0].title, /^Medicine, 09:00|^Tablet, 09:00/);
});
test('a dentist moved on one device and made longer on the other is on the new day, and longer', async () => {
  const { a, b, meet } = await pair((x) => x.say('Dentist on Saturday at 10 am', { do: 'event', what: 'Dentist', day: '2026-12-19', time: '10:00' })), id = a.e.store.between('2026-12-19', '2026-12-19')[0].id;
  b.at('2026-12-17T16:42'); await b.say('Move the dentist to Tuesday at 11 am', { do: 'move', of: 'Dentist', day: '2026-12-22', time: '11:00' }); a.at('2026-12-17T17:42'); assert.ok((await a.e.run({ do: 'edit', id, set: { minutes: 90 } })).ok); await meet('2026-12-17T18:00');
  for (const l of [a, b]) { const h = l.e.store.get(id)!; assert.deepEqual('when' in h && h.when, { day: '2026-12-22', start: '2026-12-22T11:00', minutes: 90 }); assert.deepEqual([await l.day('2026-12-19'), (await l.day('2026-12-22')).length], [[], 1]); }
});
test('a task done on Friday on one device and moved to Monday on the other is Friday’s, and Monday has nothing of it', async () => {
  const { a, b, meet } = await pair((x) => x.say('Call the bank tomorrow', { do: 'task', what: 'Call the bank', day: D })), { id } = a.e.store.things('task')[0];
  b.at(`${D}T10:00`); await b.e.run({ do: 'tick', id, done: true }); a.at(`${D}T11:00`); await a.e.run({ do: 'move', id, day: '2026-12-21', at: '15:00' }); await meet(`${D}T11:30`);
  for (const l of [a, b]) assert.deepEqual([await l.day(D), await l.day('2026-12-21')], [['Call the bank done'], []]);
  await a.e.run({ do: 'write', text: 'Whatever is said next writes all of it to the disk' }); await a.open(); assert.ok((await a.e.run({ do: 'tick', id, done: false })).ok); assert.deepEqual([await a.day(D), await a.day('2026-12-21')], [[], ['Call the bank']], 'and if it was not done after all, the plan holds');
});
