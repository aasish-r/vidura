// The rules that hold whatever is done: money balances, two pages never disagree, nothing unseen is a zero, and every change is one undo.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import { canon, type Happening, type Rec, type Store, Store as Records, wrong } from '@vidura/core';
import type { Command } from '../src/api.ts';
import { demoEngine } from '../src/demo.ts';
import { createEngine } from './ai.ts';
import type { Host } from '../src/host.ts';
import { nodeSql, onDisk, whole } from './node-sql.ts';
import { ALL } from './every-view.ts';
import { stands } from './stands.ts';

const sound = (s: Store) => { const bad = [...s.recs.values()].filter((r) => !r.gone).flatMap((r) => wrong(r, s.get, '2026-12-17').map((w) => `${r.id}: ${w}`)); assert.deepEqual(bad, []); };
const rupees = (t: string | undefined): number => Math.round(Number((t ?? '').replace(/[^\d.]/g, '')) * 100);
/** Everything that two pages both show, compared. */
async function agree(e: Host): Promise<void> {
  const money = await e.once('track', { page: 'money' }), all = await e.once('entries', { line: 'spending' }), card = money.groups.flatMap((g) => g.cards).find((x) => x.id === 'spending');
  if (card) {
    const total = rupees(card.value.replace(/ in .*/, '')); assert.equal(rupees(/^(\S+) is/.exec(all.line!)![1]), total, 'Track and the entries'); assert.equal(card.bars!.reduce((n, b) => n + rupees(b.text), 0), total, 'the bars and their total');
    assert.equal(all.groups.flatMap((g) => g.rows).reduce((n, r) => n + rupees(r.right), 0), total, 'the rows and their total'); assert.equal(Number(/these (\d+)|this (one)/.exec(all.line!)![1] ?? 1), all.groups.flatMap((g) => g.rows).length);
    for (const b of card.bars!) { const t = [...e.store.things()].find((x) => x.line?.kind === 'spend' && x.name === b.label)!; assert.equal(rupees(/^(\S+) is/.exec((await e.once('entries', { line: t.id })).line!)![1]), rupees(b.text), b.label); }
  }
  const goals = await e.once('track', { page: 'goals' }), fund = goals.groups.flatMap((g) => g.cards).find((x) => x.id === 'fund'), own = await e.once('line', { id: 'fund' }), have = (await e.once('haveOwe', {})).have.find((r) => r.id === 'fund');
  if (fund) { assert.ok(own.text.startsWith(fund.value), `${own.text} ${fund.value}`); if (have) assert.equal(have.right, fund.value); const goa = await e.once('goal', { id: 'goa' }); if (goa.title) assert.equal(goa.cards.find((x) => x.id === 'fund')!.value, fund.value); if (own.kinds && card) assert.deepEqual(own.kinds, card.bars); }
  await sameEverywhere(e);
  for (const r of (await e.once('haveOwe', {})).have) assert.ok((await e.once('line', { id: r.id })).text.startsWith(r.right!), `${r.name}: ${r.right} in the list, and on its own page ${(await e.once('line', { id: r.id })).text}`);
  let bell = -1; e.status((s) => { bell = s.bell; })(); const b = await e.once('bell', {}); if (bell >= 0) assert.equal(bell, b.tasks.length + b.questions.filter((q) => !q.decided).length, 'the bell and its page');
  const day = await e.once('day', { day: e.ctx().today }), week = await e.once('week', { day: e.ctx().today }), loose = Number(/(\d+) without/.exec(day.rest?.next?.text ?? '')?.[1] ?? 0); assert.equal(week.noDay.count, loose, 'the week and the day count the same things without a day');
  const w = await e.once('tasks', { filter: 'tag:work' }), p = await e.once('tasks', {}); assert.deepEqual(w.filters, p.filters); const known = await e.once('notes', {}), list = await e.once('notes', { filter: 'tag:memory' }), n = (await e.once('you', {})).groups[0].rows[0].right!; if (known.kept) assert.ok(String(known.kept.name).startsWith(n), `${known.kept.name}, ${n}`); assert.equal((list.memories?.rows ?? []).filter((r) => !r.id.startsWith('counted:')).length, +(n.match(/^\d+/)?.[0] ?? 0), 'the page You and the list count the same');
}
/** Track and every page under it. A line's figure is one figure: on Track, on its goal, in what is had and owed, on its own page and at the end of its drawing. */
async function sameEverywhere(e: Host): Promise<void> {
  const pages = await Promise.all((['goals', 'money', 'body', 'time'] as const).map((page) => e.once('track', { page }))), own = await e.once('haveOwe', {}), held = new Map([...own.have, ...own.owe].map((r) => [r.id, r.right!])), first = await e.once('track', {});
  for (const t of [first, ...pages]) assert.deepEqual(t.pages, ['goals', 'money', 'body', 'time'], 'the four words always stand there (#184)');
  const onTrack = new Map<string, string>(), cards = pages.flatMap((t) => t.groups.flatMap((g) => g.cards)).filter((k) => k.go.to === 'line' && k.go.id === k.id);
  for (const k of cards) {
    const line = await e.once('line', { id: k.id }), figure = k.name === 'Put away' ? k.note! : k.value; assert.equal(onTrack.get(k.id) ?? figure, figure, `${k.name} on two pages`); onTrack.set(k.id, figure);
    if (!k.empty && !/none noted/.test(figure)) assert.ok(line.text.toLowerCase().includes(figure.toLowerCase()), `${k.name}: ${figure} on Track, and on its own page ${line.text}`);
    if (k.name === 'Put away') { if (k.drawing) assert.ok(k.value.startsWith(k.drawing.lived.flat().at(-1)!.value), `Put away: ${k.value} above the line, and at its end ${k.drawing.lived.flat().at(-1)!.value}`); }
    else if (held.has(k.id) && k.drawing) { const end = k.drawing.lived.flat().at(-1)!; assert.equal(end.value.replace(/ left$/, ''), held.get(k.id), `${k.name}: the end of its drawing`); assert.equal(line.drawing!.lived.flat().at(-1)!.value, end.value); assert.equal(line.list[0]?.value ?? end.value, end.value); }
  }
  for (const g of pages[0].groups) {
    // A line with an aim and no goal over it leads to its own page, and a goal without a line has a lane that waits.
    if (g.go!.to !== 'goal') { assert.deepEqual(g.cards.map((k) => k.go), [g.go]); continue; } if (g.cards.every((k) => k.empty && k.id.startsWith('none:'))) { assert.deepEqual((await e.once('goal', { id: (g.go as { id: string }).id })).cards, []); continue; }
    const own = await e.once('goal', { id: (g.go as { id: string }).id }); assert.deepEqual(own.cards.map((k) => [k.id, k.value, k.aim]), g.cards.map((k) => [k.id, k.value, k.aim]), `${g.name} on Track and on its own page`);
    const spent = own.given.find((r) => r.id === 'money'), all = await e.once('entries', { line: (g.go as { id: string }).id }), rows = all.groups.flatMap((x) => x.rows);
    if (spent) { assert.equal(rupees(spent.right!.split(', ')[0].replaceAll(',', '')), rows.reduce((n, r) => n + rupees(r.right), 0), `${g.name}: what was spent on it`); assert.equal(Number(/(\d+) entr/.exec(spent.right!)![1]), rows.length); assert.equal(rupees(/^(\S+) is/.exec(all.line!)![1]), rows.reduce((n, r) => n + rupees(r.right), 0)); } else assert.equal(rows.length, 0);
  }
  const body = pages[2], health = await e.once('health', {}); for (const r of body.coming) assert.deepEqual(health.coming.find((x) => x.id === r.id), r); const papers = body.rows.find((r) => r.name === 'Papers'); if (papers) assert.equal(papers.right, String(health.papers.length));
}
test('a deposit ticked before its day is done today, on all five places, and is not asked for again; a tick taken off puts its day back', async () => {
  for (const id of ['dep1', 'dep3']) {
    const e = demoEngine(), planned = e.store.get(id) as Happening; await e.run({ do: 'tick', id, done: true }); sound(e.store); await agree(e);
    const goals = (await e.once('track', { page: 'goals' })).groups.flatMap((g) => g.cards).find((x) => x.id === 'fund')!.value, have = (await e.once('haveOwe', {})).have, n = planned.effects.find((x) => x.thing === 'fund')!.n! / 100; assert.equal(rupees(goals) / 100, 74_000 + n); assert.equal(rupees(have.find((r) => r.id === 'account')!.right) / 100, 48_200 - n);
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
