// A record can be damaged. A thing that would stand under itself stands on its own, and every page opens, and so it is with changes that name each other.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deviceOf, type Id, mergeOf, packChange, type Rec, sideOf, stampOf, Store, type Thing, upwards } from '@vidura/core';
import { IST, meera, NOW } from '@vidura/core/demo';
import { comes, everyView } from '../src/answers/index.ts';
import { createEngine } from '../src/host.ts';
import { load, save } from '../src/saved.ts';
import { ALL } from './every-view.ts';
import { nodeSql } from './node-sql.ts';
import { own } from '../../../tools/safe/own-time.ts';

const START = Date.parse('2026-12-23T14:00:00+05:30');
async function life() { let now = START; const e = createEngine({ rules: true, clock: () => (now += 10), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN' }); await e.say('Remind me to take Metformin every day at 9 am'); await e.idle(); return e; }
test('a thing that would stand under itself stands on its own, and every page opens', { timeout: 20_000 }, async () => {
  for (const two of [false, true]) {
    const e = await life(), [t] = e.store.things('rhythm'), { rule } = e.store; e.store.rule = undefined; e.store.commit('me', [{ ...t, parent: two ? 'p2' : t.id }, { id: 'p2', role: 'task', name: 'Tiles', by: 'me', via: 'said', state: 'open', parent: t.id }]); e.store.rule = rule;
    assert.equal(sideOf(e.store, e.store.thing(t.id)), undefined); assert.equal([...upwards(e.store, e.store.thing(t.id))].length, 1, 'under nothing'); await e.once('week', { day: '2026-12-24' }); await e.once('known', {}); await e.once('tasks', { side: 'personal' }); assert.ok((await e.once('day', { day: '2026-12-24' })).title); e.stop();
  }
});
test('changes that name each other are looked at once, and every page opens; an Undo counts whatever its clock says', { timeout: 20_000 }, async () => {
  const e = await life(), dev = '0007', [a, b, c] = [1, 2, 3].map((n) => stampOf((START + 60_000) * 1000 + n, dev)), [t] = e.store.things('rhythm'), op = (f: string, v: unknown) => [{ id: t.id, f, v }]; assert.equal(deviceOf(a), dev);
  e.store.receive({ at: a, by: 'me', undoes: a, ops: op('name', 'Metformin') }); e.store.receive({ at: b, by: 'me', undoes: c, ops: op('rule', t.rule) }); e.store.receive({ at: c, by: 'me', undoes: b, ops: op('rule', t.rule) });
  for (const x of [a, b, c]) assert.equal(typeof e.store.undone(x), 'boolean'); { const early = stampOf((START - 60_000) * 1000, dev), it = e.store.wrote(t.id, 'role')!; e.store.receive({ at: early, by: 'me', undoes: it, ops: op('text', 'x') }); assert.equal(e.store.undone(it), true); } await e.once('day', { day: '2026-12-24' }); assert.equal((await e.say('Buy milk')).state, 'done'); await e.idle(); e.stop();
});

for (const order of ['from the front', 'from the back']) for (const round of [false, true]) test(`twenty thousand changes that take each other back, received ${order}${round ? ' and closed into a circle' : ''}: "undo" does what it says`, { timeout: 60_000 }, async () => {
  const N = 20_000, e = await life(), it = [...e.store.log.values()].find((c) => !c.undoes && c.ops.some((o) => o.f === 'rule'))!.at, at = (i: number) => stampOf((START + 60_000) * 1000 + i, '0007'), t = own();
  const all = Array.from({ length: N }, (_, i) => packChange({ at: at(i), by: 'me', undoes: i ? at(i - 1) : round ? at(N - 1) : it, ops: [] })); mergeOf(e.store).receive(order === 'from the back' ? all.reverse() : all); if (!round) assert.deepEqual([it, at(0), at(N - 1)].map((x) => e.store.undone(x)), [false, true, false]);
  assert.equal((await e.say('Buy bread')).state, 'done'); await e.idle(); assert.equal((await e.say('undo')).line, 'Back as it was: Buy bread.'); await e.idle(); assert.ok(!e.store.things('task').some((x) => /bread/i.test(x.name))); assert.ok((await e.once('day', { day: '2026-12-24' })).title); await e.once('bell', {}); assert.ok(own() - t < 5000); e.stop();
});

// Every page there is, from the engine's own list, with a whole life in which every single thing is damaged. It comes as bytes from another device, and is there again when the app is opened anew.
const at = () => NOW * 60_000, engine = (o: object) => createEngine({ rules: true, clock: at, random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: IST, locale: 'en-IN', me: 'meera', ...o });
const things = (s: Store) => [...s.recs.values()].filter((r): r is Thing => 'role' in r);
/** One of each kind stands with the next `n - 1` of its kind in a circle, and what is left over under the first of them. */
const circles = (s: Store, n: number): Rec[] => Object.values(Object.groupBy(things(s), (t) => t.role)).flatMap((all) => all!.map((t, i) => { const from = i - (i % n), whole = from + n <= all!.length; return { ...t, parent: whole ? all![from + ((i - from + 1) % n)].id : all![0].id }; }));
/** Across the kinds: a goal under a line under a task, and so on. */
const mixed = (s: Store): Rec[] => { const all = Object.values(Object.groupBy(things(s), (t) => t.role)).map((x) => x![0]); return all.map((t, i) => ({ ...t, parent: all[(i + 1) % all.length].id })); };
const NAMED = ['parent', 'serves', 'about', 'holder', 'with', 'replaces', 'copyOf'] as const, itself = (s: Store): Rec[] => things(s).map((t) => ({ ...t, ...Object.fromEntries(NAMED.map((f) => [f, t.id])) }) as unknown as Rec);
const received = (damage: (s: Store) => Rec[]) => { const mine = meera(), other = new Store('zzzz', at); other.join(mine.snapshot()); const c = other.commit('meera', damage(other)); assert.ok(c.ops.length); mergeOf(mine).receive([packChange(c)]); return mine; };
/** As somebody writes it who does not think of a circle. */
const simply = (s: Store, t: Thing): number => { let n = 0; for (let q: Thing | undefined = t; q; q = s.find(q.parent)) if (++n > 10_000) assert.fail(`no way up from ${t.id} ends`); return n; };
for (const [what, damage] of [['itself', (s: Store) => circles(s, 1)], ['one other', (s: Store) => circles(s, 2)], ['two others', (s: Store) => circles(s, 3)], ['things of every other kind', mixed], ['itself in every field that names another', itself]] as const) test(`every page opens when each thing stands under itself by way of ${what}, received and opened again`, { timeout: 60_000 }, async () => {
  await comes('ahead'); await comes('time'); assert.deepEqual([...new Set([...ALL.map(([v]) => v), 'ahead'])].sort(), Object.keys(everyView()).sort(), 'all of them');
  const got = received(damage), sql = nodeSql(), life = load(sql, at, () => 'aaaa'); life.store.join(got.snapshot()); save(sql, life);
  const acts = [{ do: 'choice', what: 'take on the Meridian website, 14 hours', gloss: '', who: '', amount: '', day: '', time: '', until: '2026-12-24', repeat: '' }], relay = async (job: string) => (job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'late' });
  for (const e of [engine({ records: got, relay }), engine({ sql, relay })]) {
    const { store } = e, all = things(store); assert.ok(all.length > 20); for (const t of all) simply(store, t); const byId = ['task', 'note', 'goal', 'line', 'device', 'fact'] as const;
    for (const [view, inputs] of ALL) for (const input of inputs) await assert.doesNotReject(async () => e.once(view, input as never), `${view} ${JSON.stringify(input)}`); for (const view of byId) for (const { id } of all) await assert.doesNotReject(async () => e.once(view as 'goal', { id }), `${view} ${id}`);
    await e.run({ do: 'connect', source: 'model', on: true }); const t = await e.say('Should I take on the Meridian website, 14 hours, due the 24th?'); assert.equal(t.shows?.view, 'ahead', 'a look ahead'); assert.ok((await e.once('ahead', { turn: t.id })).line); await e.once('ahead', { turn: 'none' }); await e.idle();
    assert.deepEqual([...(store as unknown as { left: Map<Id, Rec> }).left], [], 'and nothing was left out for it: a page that opens without what is on record is no page'); e.stop();
  }
});
test('who is in a circle stands under nothing, whoever is under one of them stays there, and all of it is as it was once one of them moves away; what is written is never touched', () => {
  const T = (id: Id, parent?: Id) => ({ id, role: 'task', name: id, by: 'me', via: 'said', state: 'open', ...(parent ? { parent } : {}) }) as Rec, up = (s: Store) => ['a', 'b', 'c', 'd'].map((id) => (s.get(id) as Thing).parent); let n = START;
  const s = new Store('0001', () => (n += 1000)), o = new Store('0002', () => n + 500), other = () => { mergeOf(o).receive([...s.log.values()].map(packChange)); return o; };
  s.commit('me', [T('a', 'b'), T('b', 'c'), T('c'), T('d', 'a')]); assert.deepEqual(up(s), ['b', 'c', undefined, 'a']); s.commit('me', [T('c', 'a')]); assert.deepEqual(up(s), [undefined, undefined, undefined, 'a']); assert.deepEqual(up(other()), up(s)); assert.equal((s.asWritten('a') as Thing).parent, 'b');
  s.commit('me', [{ ...s.get('a')!, name: 'Another name' } as Rec]); assert.equal((s.asWritten('a') as Thing).parent, 'b', 'another name does not take it away'); const again = new Store('0003', () => n); again.restore(structuredClone(s.snapshot())); assert.deepEqual(up(again), up(s)); assert.equal(mergeOf(again).face(), mergeOf(s).face());
  s.commit('me', [{ ...s.get('c')!, parent: 'x' } as Rec]); assert.deepEqual(up(s), ['b', 'c', 'x', 'a']); assert.deepEqual(up(other()), up(s)); s.commit('me', [T('c', 'a')]); assert.deepEqual(up(s).slice(0, 3), [undefined, undefined, undefined]); s.forget('b', 'me'); assert.deepEqual([(s.get('a') as Thing).parent, (s.get('c') as Thing).parent], ['b', 'a'], 'one of them was forgotten');
});
test('a walk up ends by itself as well, whatever it is given', () => { const t = (id: Id, parent: Id) => ({ id, role: 'task', parent }) as Thing, all = new Map([t('a', 'b'), t('b', 'a'), t('c', 'c')].map((x) => [x.id, x])), s = { find: (id?: Id) => all.get(id ?? '') } as unknown as Store; for (const [id, n] of [['a', 2], ['c', 1]] as const) assert.equal([...upwards(s, all.get(id))].length, n); });
test('a chain of twenty thousand costs little, from the top, from the bottom and in no order, and closed into a circle nobody stands under anybody', () => {
  const N = 20_000, ids = Array.from({ length: N }, (_, i) => i); for (const order of [ids, ids.toReversed(), ids.map((i) => (i * 7919) % N)]) { let n = START; const s = new Store('0001', () => (n += 1)), t = own(); s.commit('me', order.map((i) => ({ id: `t${i}`, role: 'task', name: 'x', by: 'me', via: 'said', state: 'open', parent: `t${(i + 1) % N}` })) as Rec[]); assert.ok(own() - t < 10_000); assert.ok(ids.every((i) => !(s.recs.get(`t${i}`) as Thing).parent)); }
});
