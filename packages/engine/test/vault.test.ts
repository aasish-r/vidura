// Two engines with real files and one server in memory: the same records on both, what was forgotten nowhere, and nothing lost on the way.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import { mergeOf, packChange, Store } from '@vidura/core';
import { newLinkSecret } from '@vidura/crypto';
import { Offline, type Seeds, tagOf } from '@vidura/sync';
import { MemoryServer } from '@vidura/sync/memory';
import { createEngine } from './ai.ts';
import type { Host } from '../src/host.ts';
import { nodeSql, onDisk, whole, type NodeSql } from './node-sql.ts';
import { forgetAll } from './twice.ts';

const wallet = (): Seeds => { const kept = new Map<string, Uint8Array>(); return { load: async (w) => (kept.get(w) ?? null) as never, save: async (w, s) => { kept.set(w, s); }, prove: async () => 'yes' }; };
class Town {
  time = Date.UTC(2026, 11, 17, 11, 12); server = new MemoryServer(() => this.time); cut = false; bytes: Uint8Array[] = [];
  transport = this.server.transport((_, b) => { this.bytes.push(b); if (this.cut) throw new Offline('cut'); });
  engine(sql?: NodeSql): Host { return createEngine({ clock: () => (this.time += 1000), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', ...(sql ? { sql } : {}) }); }
  vault(e: Host, seeds: Seeds) { return e.vault({ seeds, transport: this.transport, host: 'app.example', clockwork: { now: () => this.time, random: () => 0.5, after: () => 0, cancel: () => {} }, wait: async (ms) => { await new Promise((d) => { setTimeout(d, ms / 1000); }); } }); }
}
type Vault = Awaited<ReturnType<Town['vault']>>;
const link = async (from: Vault, to: Vault) => { const secret = newLinkSecret(), [old, fresh] = await Promise.all([from.account.linkOther(secret), to.account.linkHere(secret)]); assert.equal(old.digits, fresh.digits); await Promise.all([old.letIn(), fresh.come()]); };
const notes = async (e: Host) => (await e.once('notes', {})).items.map((n) => n.title).sort(), write = (e: Host, text: string, id?: string) => e.run({ do: 'write', text, ...(id ? { id } : {}) }), sync = async (e: Host) => new Promise((done) => { const stop = e.status((s) => { stop(); done(s.sync); }); });
/** A phone that was used alone for a while, and then a vault with a second device in it, also used alone before. */
async function two(sql: { a?: NodeSql; b?: NodeSql } = { a: nodeSql(), b: nodeSql() }) {
  const t = new Town(), a = t.engine(sql.a), b = t.engine(sql.b), seeds = { a: wallet(), b: wallet() }; await write(a, 'Said long before', 'old'); await write(a, 'A secret that was forgotten', 'gone'); await a.run({ do: 'forget', id: 'gone' }); await write(b, 'Laptop, alone');
  const va = await t.vault(a, seeds.a); assert.equal(await sync(a), 'none'); await va.account.begin(t.server.invite()); await va.go(); assert.equal(await sync(a), 'synced'); await va.account.newPaper(); await va.account.wroteDown();
  const vb = await t.vault(b, seeds.b); await link(va, vb); await vb.go(); await va.go(); return { t, a, b, va, vb, seeds, sql };
}

test('two devices that were used alone end with both lives, on screen and on disk', async () => {
  const { a, b, va, vb, sql } = await two(); assert.deepEqual([a.store.device, b.store.device], [tagOf(va.account.dev), tagOf(vb.account.dev)], 'each writes under the number it was given'); assert.deepEqual(await notes(a), ['Laptop, alone', 'Said long before']); assert.deepEqual(await notes(b), await notes(a)); assert.equal(a.store.face(), b.store.face()); assert.equal(onDisk(sql.a!), whole(a.store)); assert.equal(onDisk(sql.b!), whole(b.store));
});
test('the same without a database', async () => { const { a, b, va, vb } = await two({}); await write(b, 'And one more'); await vb.go(); await va.go(); assert.deepEqual(await notes(a), ['And one more', 'Laptop, alone', 'Said long before']); assert.equal(a.store.face(), b.store.face()); });
test('a change, an undo and a forget on one are on the other after one round, and a page that shows it is drawn again', async () => {
  const { a, b, va, vb } = await two(); let drawn: string[] = []; b.watch('notes', {}, (n) => { drawn = n.items.map((x) => x.title); }); const w = await write(a, 'Rain on the roof'); await va.go(); await vb.go(); assert.ok(drawn.includes('Rain on the roof'));
  await b.run({ do: 'undo', change: w.change! }); await vb.go(); await va.go(); assert.ok(!(await notes(a)).includes('Rain on the roof')); await a.run({ do: 'forget', id: 'old' }); await va.go(); await vb.go(); assert.deepEqual(drawn, ['Laptop, alone']); assert.equal(b.store.get('old'), undefined); assert.equal(a.store.face(), b.store.face());
});
test('without a connection everything goes on, and is sent later; what is said before the keys are there is sent too', async () => {
  const { t, a, b, va, vb, seeds, sql } = await two(); t.cut = true; await write(a, 'In the lift'); await va.go(); assert.equal(await sync(a), 'offline'); va.stop();
  const again = t.engine(sql.a); await write(again, 'Before the keys'); t.cut = false; const v = await t.vault(again, seeds.a); await v.go(); await vb.go(); for (const x of ['In the lift', 'Before the keys']) assert.ok((await notes(b)).includes(x), x); assert.equal(again.store.face(), b.store.face());
});
test('a disk that fails while a parcel is written: neither the words nor the parcel are there, and sync goes on', async () => {
  const { a, b, va, vb, sql } = await two(), real = sql.a!.transaction.bind(sql.a); sql.a!.step = (s) => { if (/sync_pending/.test(s)) throw new Error('full'); }; assert.equal((await write(a, 'Never kept')).ok, false); delete sql.a!.step; sql.a!.transaction = real; assert.ok((await write(a, 'Kept')).ok); await va.go(); await vb.go(); assert.deepEqual(await notes(b), ['Kept', 'Laptop, alone', 'Said long before']); assert.equal(a.store.face(), b.store.face());
  sql.b!.step = () => { throw new Error('full'); }; await write(a, 'For the other'); await va.go(); await vb.go(); delete sql.b!.step; assert.ok(!(await notes(b)).includes('For the other')); await vb.go(); assert.ok((await notes(b)).includes('For the other') || (await sync(b)) !== 'synced', 'it does not say synced when it is not');
});
test('a write that failed, and then a clock set back: the next words are kept and sent', async () => {
  const { t, a, b, va, vb, sql } = await two(); t.time += 86_400_000; sql.a!.step = (s) => { if (/sync_pending/.test(s)) throw new Error('full'); }; assert.equal((await write(a, 'Never kept')).ok, false); delete sql.a!.step;
  t.time -= 86_400_000; assert.ok((await write(a, 'Kept')).ok); await va.go(); await vb.go(); assert.deepEqual(await notes(b), ['Kept', 'Laptop, alone', 'Said long before']); assert.equal(a.store.face(), b.store.face());
});
test('forget everything takes the copy on the server first, and says so when it cannot be reached', async () => {
  const { t, a, vb, b } = await two(); t.cut = true; const no = await forgetAll(a); assert.equal(no.ok, false); assert.match(no.line!, /nothing is forgotten yet/); assert.equal((await notes(a)).length, 2); t.cut = false; assert.ok((await forgetAll(a)).ok); await vb.go(); let s: unknown; b.status((x) => { s = x.stopped; }); await Promise.resolve(); assert.equal(s, 'forgotten'); assert.equal((await notes(b)).length, 2, 'this device still has its own, and the app asks');
});
test('nothing readable reaches the server', async () => { const { t, va, vb } = await two(); va.stop(); vb.stop(); const all = t.bytes.map((b) => Buffer.from(b).toString('latin1')).join(''); for (const w of ['Said long', 'forgotten', 'Laptop', 'Laptop, alone']) assert.ok(!all.includes(w), w); });
test('a life told again from its records is the same life, whatever was done to it, and holds nothing that was replaced or forgotten', async () => {
  const id = fc.constantFrom('a', 'b', 'c'), act = fc.oneof(fc.record({ k: fc.constant('put' as const), id, text: fc.string({ minLength: 1, maxLength: 6 }), side: fc.constantFrom('work', 'home') }), fc.record({ k: fc.constant('gone' as const), id }), fc.record({ k: fc.constant('undo' as const), n: fc.nat(9) }), fc.record({ k: fc.constant('forget' as const), id }), fc.record({ k: fc.constant('trim' as const) }));
  await fc.assert(fc.asyncProperty(fc.array(act, { maxLength: 15 }), async (acts) => {
    let now = 1_797_000_000_000; const s = new Store('alone1', () => now += 1000), undone = new Set<string>();
    for (const x of acts) { if (x.k === 'put') { if (!s.forgotten.has(x.id)) { const { gone: _, ...old } = (s.recs.get(x.id) ?? {}) as Record<string, unknown>; s.commit('me', [{ role: 'note', by: 'me', via: 'said', ...old, id: x.id, name: x.text, text: x.text, parent: x.side } as never]); } } else if (x.k === 'gone') { if (s.get(x.id)) s.commit('me', [{ id: x.id, gone: true }]); } else if (x.k === 'forget') { if (s.recs.has(x.id)) s.forget(x.id, 'me'); } else if (x.k === 'trim') s.trim(now); else { const c = [...s.log.values()].filter((l) => !l.old && !l.forget && !undone.has(l.at)).at(-1 - x.n); if (c) { undone.add(c.at); s.undo(c.at, 'me'); } } }
    const m = mergeOf(s), out = m.renumber(tagOf(3), s.retold().map(packChange)), other = new Store('other1', () => now), mo = mergeOf(other); mo.receive(out); assert.equal(mo.face(), m.face()); assert.equal(other.face(), s.face());
  }), { numRuns: Number(process.env.RUNS ?? 300) });
});
