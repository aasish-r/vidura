// Everything in the bell can be taken off it, alone or all at once (the owner, 31 December: "Allow dismissing notifications", 1 January: "Ability to remove notifications I asked for but does not seem to exist").
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Rec } from '@vidura/core';
import type { Out } from '../src/api.ts';
import type { Host } from '../src/host.ts';
import type { Agenda } from '../src/phone.ts';
import { createEngine } from './ai.ts';
import { begun } from './begun.ts';
import { nodeSql } from './node-sql.ts';
import { linked, rings, D, town } from './town.ts';

const life = async () => { const { e } = await begun(), me = e.ctx().w.me, put = (...r: Rec[]) => e.change(() => e.store.commit(me, r)), bill = (day: string) => put({ id: 'bill', role: 'task', name: 'Gas bill', by: me, via: 'said', state: 'open', due: { day } }); bill('2026-12-30');
  const ask = (id: string, of: string) => put({ id, role: 'question', name: `About ${of}`, by: 'vidura', via: 'worked', state: 'open', question: { kind: 'other', of, ways: [{ label: 'Keep it' }, { label: 'Leave it' }] } } as Rec); return { e, me, put, bill, ask, bell: () => e.once('bell', {}), n: () => e.once('bell', {}).then((v) => v.tasks.length + v.questions.length) }; };

test('a task that is taken off the bell stays a task, Undo brings it back, and another last day asks again', async () => {
  const l = await life(), row = (await l.bell()).tasks.find((r) => r.name === 'Gas bill')!; assert.ok(row.off); const d = await l.e.run({ do: 'dismiss', keys: row.off! }); assert.ok(d.change); assert.equal(await l.n(), 0); assert.equal(l.e.store.thing('bill').state, 'open');
  await l.e.run({ do: 'undo', change: d.change! }); assert.equal(await l.n(), 1); await l.e.run({ do: 'dismiss', keys: row.off! }); assert.equal(await l.n(), 0); l.bill('2026-12-31'); assert.equal(await l.n(), 1);
});
/** What a life can have waiting, beside tasks: a question about a tablet, and two facts that cannot both be right. */
const full = async () => {
  const l = await life(), { me, put, e } = l, who = { by: me, via: 'said' as const };
  put({ id: 'dose', role: 'line', name: 'Metformin', ...who, line: { unit: 'dose', shape: 'sum' } } as Rec, { id: 'pill', role: 'rhythm', name: 'Metformin', ...who, state: 'open', serves: 'dose', rule: { freq: 'day', from: '2026-12-28', at: '20:00' }, does: [{ thing: 'dose', kind: 'reads', n: 1, unit: 'dose' }] } as Rec);
  put({ id: 'amma', role: 'person', name: 'Amma', ...who } as Rec, { id: 'yes', role: 'known', name: 'Amma is allergic to nuts', about: 'amma', ...who } as Rec, { id: 'no', role: 'known', name: 'Amma is not allergic to nuts', about: 'amma', ...who } as Rec);
  put({ id: 'q-pill', role: 'question', name: 'Metformin: with food?', by: 'vidura', via: 'worked', state: 'open', question: { kind: 'other', of: 'pill', expires: '2026-12-29T18:00', ways: [{ label: 'Keep it' }, { label: 'Leave it' }] } } as Rec);
  return l;
};
const agenda = (e: Host) => new Promise<Agenda>((y) => { const stop = e.agenda((a) => { y(a); queueMicrotask(() => { stop(); }); }); }), rung = async (e: Host) => (await agenda(e)).entries.map((x) => `${x.id} ${x.at}`).sort();
const all = (v: Out<'bell'>) => [...v.notice?.off ?? [], ...v.told?.rows.flatMap((r) => r.off ?? []) ?? [], ...v.questions.flatMap((q) => q.off ?? []), ...v.tasks.flatMap((t) => t.off ?? [])];
const count = (e: Host) => new Promise<number>((y) => { const stop = e.status((s) => { y(s.bell); queueMicrotask(() => { stop(); }); }); });

test('a question about a tablet can be taken off as well: the tablet rings on, the question still has its own reminder, and it can be answered from the closed list', async () => {
  const l = await full(), before = await rung(l.e); assert.ok(before.some((x) => x.startsWith('dose@')), 'it rings at all'); assert.ok(before.some((x) => x.startsWith('q-pill/')), 'and so does the question');
  const v = await l.bell(), q = v.questions.find((x) => x.id === 'q-pill')!; assert.match(v.foot!, /a medicine still rings/); assert.ok((await l.e.run({ do: 'dismiss', keys: q.off! })).ok); const after = await l.bell(); assert.ok(!after.questions.some((x) => x.id === 'q-pill')); assert.deepEqual(await rung(l.e), before);
  assert.deepEqual(after.away!.map((x) => x.id), ['q-pill']); assert.equal(after.away![0].futures.length, 2); assert.ok((await l.e.run({ do: 'answer', id: 'q-pill', key: 'way:0' })).ok); assert.equal((await l.bell()).away, undefined); assert.equal(l.e.store.thing('q-pill').state, 'done');
});
test('everything goes in one press and comes back with one Undo, no record but the marks has changed, and the number on the bell goes with it', async () => {
  const l = await full(), v = await l.bell(), records = () => [...l.e.store.recs.values()].filter((r) => !r.id.startsWith('off:')).map((r) => JSON.stringify(r)).sort(), before = records(), rings = await rung(l.e), n = await count(l.e);
  assert.deepEqual(v.questions.map((q) => q.id).sort(), ['q-pill', 'versions:apart:no+yes']); assert.ok([...v.questions, ...v.tasks].every((x) => x.off?.length), 'each has its button'); assert.equal(n, 3);
  const d = await l.e.run({ do: 'dismiss', keys: all(v) }); assert.ok(d.ok && d.change); const now = await l.bell(); assert.deepEqual([now.questions, now.tasks, now.line, await count(l.e)], [[], [], 'Nothing needs you today.', 0]); assert.deepEqual(records(), before); assert.deepEqual(await rung(l.e), rings);
  assert.ok((await l.e.run({ do: 'undo', change: d.change! })).ok); assert.deepEqual(await l.bell(), v); assert.equal(await count(l.e), n);
});
test('two facts that were put away ask again when one of them changes, and not before', async () => {
  const l = await full(), its = async () => (await l.bell()).questions.find((q) => q.asks?.key === 'versions'); await l.e.run({ do: 'dismiss', keys: (await its())!.off! }); assert.equal(await its(), undefined); l.put({ ...l.e.store.thing('yes'), name: 'Amma is allergic to all nuts' }); assert.ok(await its());
});
test('a question that was answered today can be taken off, and the answer stays', async () => {
  const l = await life(); l.ask('q1', 'bill'); await l.e.run({ do: 'answer', id: 'q1', key: 'way:0' }); const q = (await l.bell()).questions.find((x) => x.decided)!; assert.ok((await l.e.run({ do: 'dismiss', keys: q.off! })).ok); assert.deepEqual((await l.bell()).questions, []); assert.equal(l.e.store.thing('q1').state, 'done');
});
test('the line on top is taken off here alone, stays off after a restart, and comes back when the same thing happens once more', async () => {
  const sql = nodeSql(); let notice: string | undefined = 'No copy since Monday.'; const make = () => createEngine({ clock: () => Date.parse('2026-12-28T09:00:00+05:30'), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', sql, place: () => ({ kind: 'web', ...(notice ? { notice } : {}) }) }); let e = make();
  const line = async () => (await e.once('bell', {})).notice, d = await e.run({ do: 'dismiss', keys: (await line())!.off }); assert.ok(d.ok); assert.equal(await line(), undefined); assert.ok(![...e.store.recs.keys()].some((id) => id.startsWith('off:')), 'nothing of it goes to another device');
  e.stop(); e = make(); await count(e); await e.idle(); assert.equal(await line(), undefined, 'after a restart'); assert.ok((await e.run({ do: 'undo', change: d.change! })).ok); assert.ok(await line()); await e.run({ do: 'dismiss', keys: (await line())!.off }); assert.equal(await line(), undefined);
  notice = undefined; e.tick(); await count(e); await e.idle(); notice = 'No copy since Monday.'; e.tick(); assert.ok(await line(), 'it happened again'); e.stop();
});
test('that medicines end here can be taken off: they ring on until it was read, and the day still says it', async () => {
  const before = await full(), e = createEngine({ clock: () => Date.parse('2026-12-28T09:00:00+05:30'), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', medicines: false }); e.change(() => { e.store.join(before.e.store.snapshot()); }); await e.run({ do: 'ringing', ring: 'yes' });
  const v = await e.once('bell', {}), rings = (await rung(e)).filter((x) => x.startsWith('dose@')); assert.match(v.notice!.text, /I go on ringing until you tap here/); assert.ok(rings.length); await e.run({ do: 'dismiss', keys: v.notice!.off }); assert.equal((await e.once('bell', {})).notice, undefined); assert.deepEqual((await rung(e)).filter((x) => x.startsWith('dose@')), rings);
  assert.ok((await e.once('day', { day: '2026-12-28' })).asks?.some((a) => a.id === 'stops:medicines')); e.stop();
});
test('what was cleared on one device is cleared on the other, and does not come back with the next copying', async () => {
  const t = await town(2); await t.link(); const [a, b] = t.e, me = a.ctx().w.me; a.change(() => a.store.commit(me, [{ id: 'bill', role: 'task', name: 'Gas bill', by: me, via: 'said', state: 'open', due: { day: '2026-12-18' } } as Rec])); await t.meet(); assert.equal((await b.once('bell', {})).tasks.length, 1);
  await a.run({ do: 'dismiss', keys: (await a.once('bell', {})).tasks[0].off! }); await t.meet(); await t.meet(); for (const e of t.e) assert.deepEqual((await e.once('bell', {})).tasks, []); t.stop();
});
test('a medicine that was said on two devices: the line goes and comes back on both, and it still rings once', async () => {
  const t = await linked(0), [a, b] = t.e, its = async (e: Host) => (await e.once('bell', {})).questions.filter((q) => q.asks?.key === 'both'), before = await rings(a, D), [q] = await its(a); assert.ok(before.length); assert.match((await a.once('bell', {})).foot!, /a medicine still rings/);
  const d = await a.run({ do: 'dismiss', keys: q.off! }); await t.meet(); for (const e of t.e) { assert.deepEqual(await its(e), []); assert.deepEqual(await rings(e, D), before); } assert.ok((await a.run({ do: 'undo', change: d.change! })).ok); await t.meet(); for (const e of t.e) assert.equal((await its(e)).length, 1);
  await b.run({ do: 'dismiss', keys: (await its(b))[0].off! }); const [away] = (await b.once('bell', {})).away!; assert.ok((await b.run({ do: 'paper', paper: away.asks!.paper, key: away.asks!.key, option: 'two' })).ok, 'it can still be answered'); assert.equal((await b.once('bell', {})).away, undefined); t.stop();
});
/** A page with one line of each kind: what is on every device, and what is only here. */
const mixed = async () => { const e = createEngine({ clock: () => Date.parse('2026-12-28T09:00:00+05:30'), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', sql: nodeSql(), place: () => ({ kind: 'web', notice: 'No copy since Monday.' }) }), me = e.ctx().w.me;
  e.change(() => { e.store.commit(me, [{ id: 'bill', role: 'task', name: 'Gas bill', by: me, via: 'said', state: 'open', due: { day: '2026-12-30' } } as Rec]); }); return { e, me }; };
test('one Undo for what is here and what is everywhere', async () => {
  const { e } = await mixed(), v = await e.once('bell', {}), d = await e.run({ do: 'dismiss', keys: [...v.notice!.off, ...v.tasks[0].off!] }), now = await e.once('bell', {}); assert.deepEqual([now.notice, now.tasks], [undefined, []]); assert.ok((await e.run({ do: 'undo', change: d.change! })).ok); assert.deepEqual(await e.once('bell', {}), v); assert.equal((await e.run({ do: 'undo', change: d.change! })).ok, false, 'once'); e.stop();
});
test('marks that came from elsewhere count for nothing here', async () => {
  const { e, me } = await mixed(), off = (await e.once('bell', {})).notice!.off; e.change(() => { e.store.commit(me, off.map((k) => ({ id: `off:${k}`, role: 'service', name: 'bell', by: me, via: 'said', state: 'done' }) as Rec)); }); assert.ok((await e.once('bell', {})).notice); e.stop();
});
test('only what stands there can be named', async () => { const l = await life(); for (const key of ['', 'eight', 'apart:pan', 'told', 'task:nobody:', 'here:told:1:1:add::x', 'here:notice:x']) assert.equal((await l.e.run({ do: 'dismiss', keys: [key] })).ok, false, key); assert.equal((await l.e.run({ do: 'dismiss', keys: [] })).ok, false); });
