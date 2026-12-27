// What people share (docs/decisions/212), with real keys and the server in memory: three people and a tablet, one of them taken out, and what must not leave or come in.
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { type Rec, Store, type Thing } from '@vidura/core';
import { Forgotten, Removed } from '@vidura/sync';
import { MemoryServer } from '../../sync/src/memory.ts';
import { STEPS_TABLES } from './shelf-tables.ts';
import { LONGEST_TEXT, NotShared, readLink, SHARED, type Shelves, shelvesOf } from '../src/shelf.ts';
import { apart, dropped, TABLES } from '../src/shelf-sql.ts';
import { load, prepare } from '../src/saved.ts';
import type { Ctx } from '../src/views/types.ts';
import { nodeSql } from './node-sql.ts';

const BASE = 'https://app.example', DAY = 86_400_000, running = new Set<{ stop(): void }>(); after(() => { for (const s of running) s.stop(); });
class Town {
  codes = (): string | undefined => this.server.invite(1, ['shelf']); n = 0; time = 1_797_000_000_000; wire: { call: string; bytes: Uint8Array }[] = []; off = new Set<string>(); server = new MemoryServer(() => this.time);
  /** One device. `records`: the person's own vault, which their devices share here by sharing the store. */
  device(name: string, records = new Store(`own${name.length}x`.slice(0, 6), () => this.time), devices: { all: string[] } = { all: [] }) {
    const id = `d${this.n++}-${name}`, sql = nodeSql(); prepare(sql); devices.all.push(id); const transport = this.server.transport((call, bytes, after) => { if (this.off.has(id)) throw new (class extends Error {})('cut'); if (!after) this.wire.push({ call, bytes }); });
    const make = (): Shelves => { const s = shelvesOf({ sql, transport: async () => transport, host: 'app.example', clock: () => this.time, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', wait: async (ms) => { await new Promise((d) => { setTimeout(d, ms / 1000); }); }, clockwork: { now: () => this.time, random: () => 0.5, after: () => 0, cancel: () => {} },
      ctx: () => ({ w: { me: 'me' }, now: '2026-12-27T09:00', today: '2026-12-27', place: { kind: 'phone' }, f: { clock: (x: string) => x, day: (x: string) => x } }) as unknown as Ctx, own: () => records, code: async () => this.codes(), change: (work) => { work(records); }, refresh() {}, holders: () => ({ me: id, all: devices.all }) }); running.add(s); return s; };
    const d = { id, sql, records, devices, shelves: make(), again: async () => { d.shelves.stop(); d.shelves = make(); await d.shelves.start(); }, shelf: () => d.shelves.all()[0], names: () => d.shelf()?.items.map((i) => i.name).sort() ?? [], item: (n: string) => d.shelf().items.find((i) => i.name === n)! }; return d;
  }
  async round(...ds: Dev[]) { for (let i = 0; i < 3; i++) for (const d of ds) { this.time += 1000; await d.shelves.round(); } }
  async meet(from: Dev, to: Dev, name: string) {
    const { link, meeting } = await from.shelves.invite(from.shelf().id, BASE), [a, b] = await Promise.all([meeting, to.shelves.join(link, name)]); assert.equal(a.digits, b.digits); await Promise.all([a.yes(), b.yes()]); return link;
  }
}
type Dev = ReturnType<Town['device']>;
const family = async () => { const t = new Town(), meera = t.device('Meera'), arjun = t.device('Arjun'), kiran = t.device('Kiran'); await meera.shelves.make('The family', 'Meera'); await t.meet(meera, arjun, 'Arjun'); await t.meet(meera, kiran, 'Kiran'); await t.round(meera, arjun, kiran); return { t, meera, arjun, kiran, all: [meera, arjun, kiran] as const, sid: meera.shelf().id }; };

test('three people share a list: each sees all of it, from whom it is, and who has taken it', async () => {
  const { t, meera, arjun, kiran, all, sid } = await family(); for (const d of all) { assert.equal(d.shelf().name, 'The family'); assert.deepEqual(d.shelf().people.map((p) => p.name).sort(), ['Arjun', 'Kiran', 'Meera']); assert.equal(d.shelf().people.filter((p) => p.me).length, 1); }
  meera.shelves.add(sid, [{ role: 'task', name: 'Milk' }]); arjun.shelves.add(sid, [{ role: 'known', name: 'Car papers', text: 'In the blue folder' }]); await t.round(...all);
  for (const d of all) { assert.deepEqual(d.names(), ['Car papers', 'Milk']); assert.equal(d.item('Car papers').by?.name, 'Arjun'); assert.equal(d.item('Milk').by?.name, 'Meera'); assert.equal(d.item('Milk').holder, null); }
  const took = kiran.shelves.mark(sid, kiran.item('Milk').id, 'take'); await t.round(...all); assert.equal(meera.item('Milk').holder?.name, 'Kiran'); assert.equal(kiran.shelves.undo(took), true); await t.round(...all); assert.equal(arjun.item('Milk').holder, null);
  arjun.shelves.mark(sid, arjun.item('Milk').id, 'done'); await t.round(...all); assert.equal(kiran.item('Milk').done, true);
});
test('words that two write apart both stand, and nothing said without a connection is lost', async () => {
  const { t, meera, arjun, kiran, all, sid } = await family(); meera.shelves.add(sid, [{ role: 'known', name: 'Plumber', text: 'Asha knows him' }]); await t.round(...all);
  meera.shelves.edit(sid, meera.item('Plumber').id, { text: 'Comes on Monday' }); arjun.shelves.edit(sid, arjun.item('Plumber').id, { text: 'Comes on Tuesday' }); await kiran.again(); await arjun.again(); await t.round(...all);
  for (const d of all) { const x = d.item('Plumber'); assert.deepEqual([x.text, ...x.also ?? []].sort(), ['Comes on Monday', 'Comes on Tuesday']); }
});
test('whoever is taken out gets nothing new and keeps what was there; the others go on, also after a new start', async () => {
  const { t, meera, arjun, kiran, all, sid } = await family(); meera.shelves.add(sid, [{ role: 'task', name: 'Milk' }]); await t.round(...all);
  await arjun.shelves.takeOut(sid, arjun.shelf().people.find((p) => p.name === 'Kiran')!.id); meera.shelves.add(sid, [{ role: 'known', name: 'A present', text: 'for Kiran' }]); await t.round(...all);
  assert.deepEqual(kiran.names(), ['Milk']); assert.equal(kiran.shelf().over, 'out'); assert.throws(() => kiran.shelves.add(sid, [{ role: 'task', name: 'Bread' }]), NotShared); await kiran.again(); assert.deepEqual(kiran.names(), ['Milk']);
  for (const d of [meera, arjun]) { await d.again(); assert.deepEqual(d.names(), ['A present', 'Milk']); assert.deepEqual(d.shelf().people.map((p) => p.name).sort(), ['Arjun', 'Meera']); }
});
test('a second device of the same person comes in by itself, and goes from the shelf when it goes from their own vault', async () => {
  const { t, meera, arjun, all, sid } = await family(); arjun.shelves.add(sid, [{ role: 'task', name: 'Milk' }]); await t.round(...all);
  const tablet = t.device('Arjun', arjun.records, arjun.devices); await tablet.shelves.start(); await t.round(tablet, ...all); assert.deepEqual(tablet.names(), ['Milk']); assert.equal(tablet.shelf().people.length, 3); assert.equal(meera.shelf().people.find((p) => p.name === 'Arjun')!.devices.length, 2);
  tablet.shelves.add(sid, [{ role: 'task', name: 'Bread' }]); await t.round(tablet, ...all); assert.equal(meera.item('Bread').by?.name, 'Arjun');
  arjun.devices.all = arjun.devices.all.filter((x) => x !== tablet.id); await t.round(...all); assert.equal(meera.shelf().people.find((p) => p.name === 'Arjun')!.devices.length, 1); arjun.shelves.add(sid, [{ role: 'task', name: 'Later' }]); await t.round(...all); await tablet.shelves.round(); assert.ok(!tablet.names().includes('Later'));
  // The key that the lost one knew lets nobody in any more, and a new device of his comes in with the new one.
  const fresh = t.device('Arjun', arjun.records, arjun.devices); await fresh.shelves.start(); await t.round(fresh, ...all); assert.deepEqual(fresh.names(), ['Bread', 'Later', 'Milk']);
});
test('two devices that make a new key at the same moment end with one, and it opens', async () => {
  const { t, meera, arjun, kiran, all, sid } = await family(), out = (d: Dev, n: string) => d.shelves.takeOut(sid, d.shelf().people.find((p) => p.name === n)!.id);
  await t.meet(meera, t.device('Asha'), 'Asha'); await t.round(...all); await Promise.allSettled([out(meera, 'Kiran'), out(arjun, 'Asha')]); await t.round(...all); assert.deepEqual(meera.shelf().people.map((p) => p.name).sort(), ['Arjun', 'Meera']); assert.equal(kiran.shelf().over, 'out');
  t.time += DAY; for (const d of [meera, arjun]) { const next = t.device(d.shelf().people.find((p) => p.me)!.name, d.records, d.devices); await next.shelves.start(); await t.round(next, meera, arjun); assert.equal(next.shelf()?.people.length, 2); }
});
test('somebody who leaves keeps what was there, the others are rid of their devices, and with the last one the server has nothing', async () => {
  const { t, meera, arjun, kiran, all, sid } = await family(); meera.shelves.add(sid, [{ role: 'task', name: 'Milk' }]); await t.round(...all);
  await kiran.shelves.leave(sid); await t.round(...all); assert.equal(kiran.shelf().over, 'left'); assert.deepEqual(kiran.names(), ['Milk']); assert.deepEqual(meera.shelf().people.map((p) => p.name).sort(), ['Arjun', 'Meera']); arjun.shelves.add(sid, [{ role: 'task', name: 'Bread' }]); await t.round(...all); assert.deepEqual(kiran.names(), ['Milk']);
  await arjun.shelves.leave(sid); await t.round(...all); await meera.shelves.leave(sid); assert.equal([...t.server.spaces.values()].filter((s) => s.log.length).length, 0); void Removed; void Forgotten;
});
test('of a thing that is shared nothing but the seven fields leaves, and nothing readable reaches the server', async () => {
  const { t, meera, arjun, all, sid } = await family(), secret = 'nobody else reads this';
  const full = { id: 'own1', role: 'task', name: 'Buy a cake', text: 'With candles', state: 'open', due: { day: '2027-01-04' }, minutes: 30, holder: 'me', meant: 'me', by: 'me', via: 'read', from: [{ id: 's1', as: 'statement', words: secret }], about: secret, parent: secret, serves: secret, does: [{ thing: secret, kind: 'moves', n: 5 }], guessed: [secret], copyOf: secret, made: '2020-01-01T00:00', locked: secret, someWords: secret, door: secret } as unknown as Thing;
  meera.shelves.add(sid, [full]); await t.round(...all); const [n] = [1], store = load(apart(arjun.sql, n), () => t.time, () => 'x').store, got = [...store.things()].find((x) => x.name === 'Buy a cake')!;
  assert.deepEqual(Object.keys(got).sort(), [...SHARED.filter((f) => f !== 'meant'), 'by', 'id', 'made', 'via'].sort(), 'and whoever was meant elsewhere is meant by nobody here'); assert.notEqual(got.id, 'own1'); assert.equal(got.holder, null); assert.ok(!JSON.stringify([...store.log.entries()]).includes(secret));
  const door = (meera.records.find(`shelf:${sid}`) as unknown as { door: string }).door; assert.ok(door.length > 20); for (const w of t.wire) for (const x of ['cake', 'candles', 'family', 'Meera', secret, door]) assert.ok(!Buffer.from(w.bytes).includes(Buffer.from(x)), `${w.call}: ${x}`);
});
test('a change from a shelf, also a made-up one, changes that shelf and nothing else', async () => {
  const { t, meera, arjun, all, sid } = await family(); meera.records.commit('me', [{ id: 'own1', role: 'task', name: 'Mine alone', state: 'open', by: 'me', via: 'said' } as Rec]); const before = meera.records.face();
  // What a changed app could write: records that name hers, a second door, somebody else's name, no text at all.
  const one = load(apart(arjun.sql, 1), () => t.time, () => 'x').store, who = [...one.things('person')].find((p) => p.name === 'Meera')!.id; arjun.shelves.add(sid, [{ role: 'task', name: 'x' }]);
  const bad: Rec[] = [{ id: 'own1', role: 'task', name: 'Overwritten', by: who, via: 'said' }, { id: `shelf:${sid}`, role: 'service', name: 'x', by: who, via: 'said', over: 'out', door: 'x' }, { id: 'holder:x', role: 'service', name: 'x', by: who, via: 'said' }, { id: 'odd', role: 'task', name: 5, text: { a: 1 }, by: who, via: 'said' }, { id: 'long', role: 'note', name: 'n'.repeat(5000), text: 't‮'.repeat(9000), by: who, via: 'said' }] as unknown as Rec[];
  const inner = (arjun.shelves as unknown as { raw?: (sid: string, recs: Rec[]) => void }); assert.ok(inner.raw, 'a way in for this test alone'); inner.raw(sid, bad); await t.round(...all);
  assert.equal(meera.records.face(), before); assert.equal(meera.shelf().over, undefined); const long = meera.shelf().items.find((i) => i.id === 'long')!; assert.ok(long.name.length <= 200 && long.text!.length <= LONGEST_TEXT && !/‮/.test(long.text!)); assert.equal(meera.shelf().items.find((i) => i.id === 'own1')!.by?.name, 'Arjun', 'by its device, whatever it says'); assert.ok(!meera.shelf().items.some((i) => i.id === 'odd'));
});
test('the link says who asks, opens nothing by itself, and is good for one', async () => {
  const { t, meera, sid } = await family(), asha = t.device('Asha'), divya = t.device('Divya'), { link, meeting } = await meera.shelves.invite(sid, BASE); assert.deepEqual(readLink(link)!.offer, { from: 'Meera', shelf: 'The family', things: 0 }); assert.ok(link.indexOf('#') < link.indexOf('.', link.indexOf('#')) && !link.slice(0, link.indexOf('#')).includes('Meera'));
  const [a, b] = await Promise.all([meeting, asha.shelves.join(link, 'Asha')]); await assert.rejects(divya.shelves.join(link, 'Divya', AbortSignal.timeout(300))); const waits = b.yes(); waits.catch(() => {}); assert.deepEqual(asha.shelves.all(), []); await a.no(); await assert.rejects(waits); assert.deepEqual(asha.shelves.all(), []); await t.round(meera); assert.equal(meera.shelf().people.length, 3);
  for (const x of ['', 'x', 'https://app.example/with#', 'https://app.example/with#AAAA.AAAA', `${link}x`.replace(/#./, '#')]) assert.equal(readLink(x), undefined, x);
});
test('an invite that is used makes no shelf and leaves nothing behind, and what others would not be shown whole is refused', async () => {
  const t = new Town(), d = t.device('Meera'); t.codes = () => 'NOTACODE00'; await assert.rejects(d.shelves.make('x', 'Meera'), (e) => e instanceof NotShared && e.why === 'code'); assert.deepEqual(d.shelves.all(), []); assert.deepEqual(d.sql.all("SELECT name FROM sqlite_master WHERE name LIKE 'shelf%rec'"), []);
  t.codes = () => undefined; await assert.rejects(d.shelves.make('x', 'Meera'), (e) => e instanceof NotShared && e.why === 'full'); t.codes = () => t.server.invite(1, ['shelf']); const sid = await d.shelves.make('Home', 'Meera'); assert.throws(() => d.shelves.add(sid, [{ role: 'note', name: 'x', text: 'y'.repeat(LONGEST_TEXT + 1) }]), (e) => e instanceof NotShared && e.why === 'long'); assert.throws(() => d.shelves.add(sid, [{ role: 'note', name: ' ' }]), NotShared);
});
test('the tables of a shelf stand apart from the records: every one is named, and none of the two reaches the other', () => {
  const sql = nodeSql(), mine = load(sql, () => 1, () => 'aaaaaa'), its = apart(sql, 1); load(its, () => 1, () => 'bbbbbb'); assert.equal(mine.store.device, 'aaaaaa'); assert.equal(load(its, () => 1, () => 'cccccc').store.device, 'bbbbbb'); assert.equal(load(sql, () => 1, () => 'cccccc').store.device, 'aaaaaa');
  assert.deepEqual([...TABLES].sort(), STEPS_TABLES()); dropped(sql, 1); assert.deepEqual(sql.all("SELECT name FROM sqlite_master WHERE name LIKE 'shelf1%'"), []); assert.equal(load(sql, () => 1, () => 'cccccc').store.device, 'aaaaaa');
});
