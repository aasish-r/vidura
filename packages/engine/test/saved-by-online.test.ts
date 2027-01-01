// The version that people have writes a life at each run, and ours opens it (proposal 063, #9 and #117). Every other test writes and reads with the same code, so a change to both sides passes there.
// Here everything on the older disk has to be read, and not only what a person sees: a device that forgets what it has taken in gives no error.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from './old-act.ts';
import { load, reading } from '../src/saved.ts';
import { createOwn } from './ai.ts';
import { nodeSql } from './node-sql.ts';
import { online, type Version, version } from './version.ts';

const old = await version(online()), ours: Version = { engine: await import('../src/host.ts'), core: await import('@vidura/core'), at: '' };
const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m }), DAY = 86_400_000;
type Store = InstanceType<Version['core']['Store']>;
/** Everything a store holds, in one order. The log with each of its changes, the old ones that only say which fields they wrote too. */
const all = (s: Store) => {
  const { recs, regs, forgotten, seen, floor, gaps } = s.snapshot(), by = <T>(xs: T[] | undefined) => (xs ?? []).map((x) => ours.core.canon(x)).sort();
  return { recs: by(recs), regs: by(regs), forgotten: by(forgotten), seen: by(seen), floor: by(floor), gaps: by(gaps), log: by([...s.log]), device: s.device };
};
async function life() {
  let now = Date.parse('2026-11-02T10:00:00+05:30'), acts: Act[] = [], tablet: object | undefined; const sql = nodeSql(), other = nodeSql();
  const make = (on: typeof sql) => createOwn({ clock: () => ++now, random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', sql: on, relay: async (job: string) => (job === 'act' && tablet ? { ok: true, out: { acts: [tablet], sure: true } } : job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'late' }) as never }, old.engine.createEngine);
  const e = make(sql), b = make(other), say = async (x: typeof e, words: string, ...as: Act[]) => { acts = as; now += DAY; x.tick(); const t = await x.say(words); await x.idle(); return t; };
  await say(e, 'Lunch with Asha 400', A('spend', { what: 'Lunch with Asha', amount: '400' })); tablet = { do: 'task', medicine: 'yes', name: 'BP tablet', every: 'day', times: ['21:00'] }; await say(e, 'Remind me to take my BP tablet every day at 9 pm'); tablet = undefined;
  await say(e, 'Yoga every Friday at 7 am', A('event', { what: 'yoga', day: 'fri', time: '07:00', repeat: 'weekly' })); await say(e, 'Remember that Kiran likes tea', A('remember', { what: 'likes tea', who: 'Kiran' })); await say(e, 'Milk 60', A('spend', { what: 'Milk', amount: '60' }));
  assert.ok((await e.run({ do: 'write', text: 'A note that goes' })).ok); const note = e.store.things('note').find((t) => /goes/.test(t.name + (t.text ?? '')))!; assert.ok(note); assert.ok((await e.run({ do: 'forget', id: note.id })).ok);
  // Six weeks: the log is written in its shorter form, which happens after thirty days and not before.
  now += 42 * DAY; e.tick(); await e.ready(async () => {}); for (let i = 0; i < 20; i++) { await e.idle(); await new Promise((r) => { setTimeout(r, 60); }); if (sql.all<{ n: number }>(`SELECT count(*) AS n FROM log WHERE instr(body, '"wrote":[')`)[0].n) break; }
  const today = new Date(now + 5.5 * 3_600_000).toISOString().slice(0, 10), dose = e.store.between(today, today).find((h) => h.thing && /bp/i.test(e.store.find(h.thing)?.name ?? '')); if (dose) assert.ok((await e.run({ do: 'tick', id: dose.id, done: true })).ok);
  await say(b, 'Rice 90', A('spend', { what: 'Rice', amount: '90' })); e.store.join(b.store.snapshot()); assert.ok((await e.run({ do: 'write', text: 'After the two met' })).ok); await e.idle();
  return { e, b, sql, dose, stop() { e.stop(); b.stop(); } };
}

test('everything that the version online wrote on the disk is read by ours, and nothing else', async () => {
  const l = await life(), was = all(l.e.store as never); l.e.stop();
  const n = (like: string) => l.sql.all<{ n: number }>(`SELECT count(*) AS n FROM ${like}`)[0].n;
  // What the comparison would say nothing about, if the life had none of it.
  assert.ok(l.dose, 'a dose was ticked'); assert.ok(n(`log WHERE instr(body, '"wrote":[')`) > 3, 'the log has its short form'); assert.ok(n("rec WHERE stamps LIKE '[%'") > 3, 'and so have the stamps'); assert.equal(was.forgotten.length > 0, true); assert.ok(was.seen.length >= 2, 'two devices are known');
  const now = all(load(l.sql, Date.now, () => 'nobody').store); for (const k of Object.keys(was) as (keyof typeof was)[]) assert.deepEqual(now[k], was[k], k);
  const g = reading(l.sql); for (;;) { const x = g.next(); if (x.done) { assert.equal(x.value.recs.length, was.recs.length); break; } } l.stop();
});
test('what the version online sends is opened by ours: a change, a box, a part, and a snapshot with the same sum', async () => {
  const l = await life(), s = l.e.store, theirs = old.core.mergeOf(s), changes = [...s.log.values()]; assert.ok(changes.length > 5);
  for (const c of changes) assert.equal(ours.core.canon(ours.core.openChange(old.core.packChange(c))), old.core.canon(old.core.openChange(old.core.packChange(c))));
  const wrap = await import(`${old.at}/packages/sync/src/format.ts`) as typeof import('../../sync/src/format.ts'), open = await import('../../sync/src/format.ts'), box = { changes: changes.slice(0, 5).map((c) => old.core.packChange(c)), fold: { upto: 3, face: theirs.face(), lost: [[2, 7]] as [number, number][] }, has: [[1, 4]] as [number, number][] };
  assert.deepEqual(await open.boxIn(await wrap.boxOut(box)), box); const parts = theirs.parts('2026-12-20'), part = { head: { face: theirs.face(), read: { 3: 3 } }, body: parts[0] }; assert.deepEqual(await open.partIn(await wrap.partOut(part)), part);
  const mine = new ours.core.Store('mine', Date.now), m = ours.core.mergeOf(mine); for (const p of parts) m.join(p); assert.equal(m.face(), theirs.face()); assert.deepEqual(new Map(mine.seen), new Map(s.seen)); l.stop();
});
