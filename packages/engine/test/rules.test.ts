// The rules that hold whatever is done: money balances, two pages never disagree, nothing unseen is a zero, and every change is one undo.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import { canon, type Happening, type Rec, type Store, Store as Records, wrong } from '@vidura/core';
import type { Command } from '../src/api.ts';
import { demoEngine } from '../src/demo.ts';
import { createEngine, type Host } from '../src/host.ts';
import { nodeSql, onDisk, whole } from './node-sql.ts';
import { ALL } from './every-view.ts';
import { stands } from './stands.ts';

const sound = (s: Store) => { const bad = [...s.recs.values()].filter((r) => !r.gone).flatMap((r) => wrong(r, s.get, '2026-12-17').map((w) => `${r.id}: ${w}`)); assert.deepEqual(bad, []); };
const rupees = (t: string | undefined): number => Math.round(Number((t ?? '').replace(/[^\d.]/g, '')) * 100);
/** Everything that two pages both show, compared. */
async function agree(e: Host): Promise<void> {
  const fund = (await e.once('track', {})).groups.flatMap((g) => g.cards).find((x) => x.id === 'fund'); if (fund) { assert.ok((await e.once('line', { id: 'fund' })).text.startsWith(fund.value), fund.value); assert.equal((await e.once('goal', { id: 'goa' })).cards.find((x) => x.id === 'fund')!.value, fund.value); }
  await sameEverywhere(e);
  let bell = -1; e.status((s) => { bell = s.bell; })(); const b = await e.once('bell', {}); if (bell >= 0) assert.equal(bell, b.tasks.length + b.questions.filter((q) => !q.decided).length, 'the bell and its page');
  const day = await e.once('day', { day: e.ctx().today }), week = await e.once('week', { day: e.ctx().today }), loose = Number(/(\d+) without/.exec(day.rest?.next?.text ?? '')?.[1] ?? 0); assert.equal(week.noDay.count, loose, 'the week and the day count the same things without a day');
  const w = await e.once('tasks', { side: 'work' }), p = await e.once('tasks', { side: 'personal' }); assert.deepEqual(w.counts, p.counts); const known = await e.once('known', {}); assert.equal((await e.once('you', {})).groups[0].rows[0].right, known.groups.length ? known.note.split('.')[0] : '0 things');
}
/** Track and every page under it. A line's figure is one figure: on Track, on its goal, on its own page and at the end of its drawing. */
async function sameEverywhere(e: Host): Promise<void> {
  const track = await e.once('track', {});
  for (const k of track.groups.flatMap((g) => g.cards)) {
    const line = await e.once('line', { id: k.id }); if (!k.tooFew && !/none noted/.test(k.value)) assert.ok(line.text.toLowerCase().includes(k.value.toLowerCase()), `${k.name}: ${k.value} on Track, and on its own page ${line.text}`); else if (k.tooFew) assert.equal(line.text, k.tooFew);
    if (k.drawing && line.drawing) assert.equal(line.drawing.lived.flat().at(-1)!.value, k.drawing.lived.flat().at(-1)!.value);
  }
  for (const g of track.groups) { const own = await e.once('goal', { id: (g.go as { id: string }).id }); assert.deepEqual(own.cards.map((k) => [k.id, k.value, k.aim]), g.cards.map((k) => [k.id, k.value, k.aim]), `${g.name} on Track and on its own page`); }
  // What somebody counts stands there as it was read last, and on its own page that reading is the newest.
  for (const r of track.rows.filter((x) => x.go?.to === 'line' && x.note && !x.id.startsWith('card:'))) { const all = (await e.once('line', { id: r.id })).list; if (all.length && all.every((x) => !/^week of|^[A-Z][a-z]+$/.test(x.when))) assert.ok(all.some((x) => x.value.includes(r.right!)), `${r.name}: ${r.right} on Track, and on its page ${JSON.stringify(all.slice(0, 3))}`); }
}
test('a deposit ticked before its day is done today, on every page, and is not asked for again; a tick taken off puts its day back', async () => {
  for (const id of ['dep1', 'dep3']) {
    const e = demoEngine(), planned = e.store.get(id) as Happening; await e.run({ do: 'tick', id, done: true }); sound(e.store); await agree(e);
    const goals = (await e.once('track', {})).groups.flatMap((g) => g.cards).find((x) => x.id === 'fund')!.value, account = (await e.once('line', { id: 'account' })).text, n = planned.effects.find((x) => x.thing === 'fund')!.n! / 100; assert.equal(rupees(goals) / 100, 74_000 + n); assert.equal(rupees(/^\S+(?=, )/.exec(account)![0]) / 100, 48_200 - n);
    assert.deepEqual([(e.store.get(id) as Happening).when, (e.store.get(id) as Happening).slot], [{ day: '2026-12-17', start: '2026-12-17T16:42' }, planned.when.day]);
    await e.run({ do: 'tick', id, done: false }); assert.deepEqual([(e.store.get(id) as Happening).when, (e.store.get(id) as Happening).slot, (e.store.get(id) as Happening).state], [planned.when, undefined, 'planned']); 
  }
});
test('a tick taken off gives back the hour too, of something moved as well', async () => {
  const e = demoEngine(); await e.run({ do: 'move', id: 'dep1', day: '2026-12-30', at: '19:00' }); const was = (e.store.get('dep1') as Happening).when; assert.equal(was.start, '2026-12-30T19:00'); await e.run({ do: 'tick', id: 'dep1', done: true }); await e.run({ do: 'tick', id: 'dep1', done: false }); assert.deepEqual((e.store.get('dep1') as Happening).when, was);
});
test('a run and a tablet ticked before their day are done now, the rule does not ask again, and one undo puts the day back', async () => {
  for (const id of ['vitaminday@2026-12-20', 'guitar@2026-12-18']) {
    const e = demoEngine(), day = id.slice(-10), on = () => e.store.between(day, day).filter((h) => h.id === id), was = on()[0]; assert.ok(was); const d = await e.run({ do: 'tick', id, done: true }); assert.ok(d.ok); assert.deepEqual(on(), []); assert.equal((e.store.get(id) as Happening).when.day, '2026-12-17'); assert.equal((e.store.get(id) as Happening).slot, day);
    await e.run({ do: 'undo', change: d.change! }); assert.deepEqual(on().map((h) => [h.when, h.state]), [[was.when, 'planned']]); await e.run({ do: 'tick', id, done: true }); await e.run({ do: 'tick', id, done: false }); assert.deepEqual(on().map((h) => [h.when, h.slot, h.state]), [[was.when, was.slot, 'planned']]);
  }
});
test('nothing is written as done on a day that has not come, whoever proposes it; what another device wrote so can still be changed', async () => {
  const e = demoEngine(), at = (day: string): Happening => ({ id: 'odd', act: 'do', by: 'meera', via: 'read', state: 'done', text: 'Paid', when: { day }, effects: [] }), before = e.store.face();
  assert.throws(() => e.change(() => e.store.commit('meera', [at('2026-12-19')]))); assert.equal(e.store.face(), before); e.change(() => e.store.commit('meera', [at('2026-12-18')]));                  // a day of slack, for time zones
  const other = new Records('laptop', () => Date.UTC(2026, 11, 17, 12)), theirs = { ...at('2026-12-25'), id: 'theirs' }; e.store.receive(other.commit('meera', [theirs])); e.change(() => e.store.commit('meera', [{ ...theirs, text: 'Paid the plumber' }])); assert.ok((await e.run({ do: 'edit', id: 'theirs', set: { day: '2026-12-16' } })).ok);
});
/** Any command on anything, sensible or not. */
const command = (s: Store) => {
  const ids = [...s.recs.keys()].filter((k) => !/^h\d/.test(k)).concat(['h24', 'h25', 'h27', 'h32', 'vitaminday@2026-12-20', 'guitar@2026-12-18', 'nobody']), id = fc.constantFrom(...ids), day = fc.constantFrom('2026-12-16', '2026-12-17', '2026-12-18', '2026-12-22', '2027-01-04');
  const any: fc.Arbitrary<Command>[] = [
    fc.record({ do: fc.constant('tick' as const), id, done: fc.boolean() }), fc.record({ do: fc.constant('move' as const), id, day: fc.oneof(day, fc.constant(null)), at: fc.constantFrom('07:15', '12:00', '23:30') }), fc.record({ do: fc.constant('forget' as const), id: fc.constantFrom('lunch', 'electricity', 'garden', 'weight', 'goa', 'flights', 'h25', 'shopping', 'amma') }),
    fc.record({ do: fc.constant('edit' as const), id, set: fc.oneof(fc.record({ amount: fc.integer({ min: -5, max: 9_000_000 }) }), fc.record({ minutes: fc.integer({ min: 0, max: 2000 }) }), fc.record({ into: fc.constantFrom('food', 'travel', 'account') }), fc.record({ day }), fc.record({ due: fc.oneof(fc.record({ day }), fc.constant(null)) }), fc.record({ text: fc.string() })) }),
    fc.record({ do: fc.constant('answer' as const), id: fc.constantFrom('q-hotstar', 'step2', 'places'), key: fc.constantFrom('way:0', 'way:1', 'stop', 'keep') }), fc.record({ do: fc.constant('place' as const), ids: fc.constant('all' as const), from: fc.constant('2026-12-17'), to: fc.constant('2026-12-20') }),
    fc.record({ do: fc.constant('always' as const), id, on: fc.boolean() }), fc.record({ do: fc.constant('write' as const), text: fc.string({ maxLength: 30 }) }), fc.record({ do: fc.constant('address' as const), as: fc.constantFrom('', 'sir', 'Meera') }),
  ]; return fc.oneof(...any);
};
test('whatever is done, in any order: money balances, pages agree, every page can be drawn, and each change is one undo', async () => {
  const start = demoEngine().store.snapshot(), life = () => { const s = new Records('phone', () => Date.UTC(2026, 11, 17, 11, 12)); s.join(start); return s; };
  await fc.assert(fc.asyncProperty(fc.array(command(life()), { minLength: 1, maxLength: 7 }), async (cs) => {
    const e = demoEngine({ records: life() });
    for (const c of cs) {
      const before = e.store.face(), d = await e.run(c); sound(e.store);
      if (d.change && c.do !== 'forget') { const after = e.store.face(), u = await e.run({ do: 'undo', change: d.change }); assert.equal(e.store.face(), before, `${canon(c)} is not one undo`); await e.run({ do: 'undo', change: u.change! }); assert.equal(e.store.face(), after, 'and the undo can be undone'); }
      else if (!d.change && c.do !== 'forget') assert.equal(e.store.face(), before, `${canon(c)} wrote something and did not say so`);
    }
    await agree(e); for (const [v, ins] of ALL) if (v !== 'planned') for (const i of ins) { const out = canon(await e.once(v, i as never)); assert.ok(!/undefined|NaN|Infinity/.test(out), v); }
  }), { numRuns: Number(process.env.RUNS ?? 200) });
});
test('nothing that was not seen is a zero: with readings taken away at random, no page says 0 for them', async () => {
  const start = demoEngine().store.snapshot(); await fc.assert(fc.asyncProperty(fc.integer({ min: 0, max: 100 }), fc.integer(), async (keep, seed) => {
    const s = new Records('phone', () => Date.UTC(2026, 11, 17, 11, 12)); s.join(start); let x = seed >>> 0; const next = () => { x = (Math.imul(x, 1_664_525) + 1_013_904_223) >>> 0; return x / 2 ** 32; };
    s.commit('meera', [...s.things()].filter((t) => t.line?.start === 0).map((t) => { const { start: _, ...line } = t.line!; return { ...t, line }; }));       // in this test nobody gave a first figure
    s.commit('meera', [...s.haps()].filter((h) => h.effects.length && h.act === 'do' && next() * 100 >= keep).map((h) => ({ id: h.id, gone: true as const }))); const e = demoEngine({ records: s });
    for (const [v, ins] of ALL) for (const i of ins) { const out = canon(await e.once(v, i as never)), at = /"(right|value|text|sleptBefore)":"(₹0|0m|0h|0 kg|0 km|0)( [^"]*)?"/.exec(out); assert.equal(at?.[0], undefined, `${v} ${canon(i)}`); }
  }), { numRuns: Number(process.env.RUNS ?? 12) });
});
test('fields and roles this version does not know survive the disk, and a change beside them', async () => {
  const sql = nodeSql(), open = () => createEngine({ sql, clock: () => Date.UTC(2026, 11, 17, 11, 12), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN' }), e = open();
  const odd = [{ id: 'z1', role: 'aura', name: 'From later', by: 'me', via: 'said', shine: { deep: [1, 2] } }, { id: 'z2', role: 'task', name: 'Known role', by: 'me', via: 'said', state: 'open', weather: 'rain' }, { id: 'z3', act: 'hum', by: 'me', via: 'said', state: 'done', when: { day: '2026-12-17', moon: 'full' }, effects: [{ thing: 'z1', kind: 'glows', n: 3, unit: 'lm' }], pitch: 440 }] as unknown as Rec[]; e.change(() => e.store.commit('me', odd));
  await e.run({ do: 'tick', id: 'z2', done: true }); for (const [v, ins] of ALL) for (const i of ins) await e.once(v, i as never); const again = open(); assert.equal(onDisk(sql), whole(again.store)); assert.deepEqual(again.store.get('z1'), odd[0]); assert.deepEqual(again.store.get('z3'), odd[2]); assert.equal((again.store.get('z2') as unknown as { weather: string }).weather, 'rain'); assert.match(stands(again), /"weather":"rain"/);
});
