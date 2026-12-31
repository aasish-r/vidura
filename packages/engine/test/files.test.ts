// Files have their home at the server, locked (#127): whole engines with databases of their own, and a server in memory.
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { newLinkSecret } from '@vidura/crypto';
import { FILE_TEXT, Offline, type Seeds } from '@vidura/sync';
import { MemoryServer } from '@vidura/sync/memory';
import type { Files } from '../src/files.ts';
import { fileName, PART, SAID } from '../src/files-far.ts';
import { createEngine } from './ai.ts';
import { L } from '../src/lines.ts';
import { meeting } from './meeting.ts';
import { nodeSql, type NodeSql } from './node-sql.ts';

const wallet = (): Seeds => { const kept = new Map<string, Uint8Array>(); return { load: async (w) => (kept.get(w) ?? null) as never, save: async (w, s) => { kept.set(w, s); } }; }, DAY = 86_400_000;
const page = (n: number, seed = 1) => { const b = new Uint8Array(n); for (let i = 0, x = seed; i < n; i++) { x = (x * 1103515245 + 12345) & 0x7fffffff; b[i] = x >> 16; } return b; };
const open: { stop(): void }[] = []; after(() => { for (const e of open) e.stop(); });
/** Without the difference: that of two large files is more than a test can hold. */
const alike = (a: Uint8Array | undefined, b: Uint8Array) => { assert.ok(a && Buffer.from(a).equals(Buffer.from(b)), `not the same: ${a?.length} and ${b.length}`); };
const pause = (n: number) => new Promise((r) => { setTimeout(r, n); });
class Town {
  constructor() { town = this; }
  now = Date.UTC(2026, 11, 17, 6); server = new MemoryServer(() => this.now); m = meeting(); calls: string[] = [];
  /** Asked before a call goes out, by the name of the device. Throwing `Offline` cuts it. */
  before: (who: string, call: string) => void | Promise<void> = () => {};
  async device(name: string, o: { sql?: NodeSql; seeds?: Seeds; room?: number; files?: boolean } = {}) {
    const real = this.server.transport((call, _, done) => { this.m.heard(call, done); }), sql = o.sql ?? nodeSql(), seeds = o.seeds ?? wallet();
    const transport = { ...real, call: (async (c: string, b: never, as: never) => { await this.before(name, c); if (c.startsWith('file')) this.calls.push(`${name} ${c}`); return real.call(c as 'filePut', b, as); }) as unknown as typeof real.call };
    const e = createEngine({ clock: () => ++this.now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', sql, files: o.files ?? true, ...(o.room === undefined ? {} : { room: o.room }) }); open.push(e);
    const v = await e.vault({ seeds, host: 'app.example', transport, wait: this.m.waits(), clockwork: { now: () => this.now, random: () => 0.5, after: () => 0, cancel: () => {} } }); return { name, e, v, sql, seeds };
  }
  parts(id: string) { const f = [...this.server.spaces.values()][0]?.files.get(Buffer.from(fileName(id)).toString('base64url')); return f && [...f.boxes.keys()].length; }
  get files() { return [...this.server.spaces.values()][0]?.files.size ?? 0; }
}
type Dev = Awaited<ReturnType<Town['device']>>;
/** Until nothing moves any more: rounds, and what the files do beside them. */
const quiet = async (...ds: Dev[]) => { for (let i = 0; i < 4; i++) for (const d of ds) { await d.v.go().catch(() => {}); await d.e.idle(); await pause(8); } };
const until = async (what: () => unknown, why: string, ...ds: Dev[]) => { for (let i = 0; i < 60; i++) { if (await what()) return; town!.now += 5000; await quiet(...ds); } assert.fail(why); }; let town: Town | undefined;
async function pair(o: { room?: number; files?: boolean } = {}) {
  const t = new Town(), a = await t.device('a', o), b = await t.device('b', o); await a.v.account.begin(t.server.invite()); await a.v.go(); await a.v.account.newPaper(); await a.v.account.wroteDown();
  const secret = newLinkSecret(), [old, fresh] = await Promise.all([a.v.account.linkOther(secret), b.v.account.linkHere(secret)]); await Promise.all([old.letIn(), fresh.come()]); await quiet(a, b); return { t, a, b };
}
const hand = async (d: Dev, bytes: Uint8Array, name = 'ladder.png') => { const got = await d.e.run({ do: 'file', name, type: 'image/png', bytes, here: { to: 'notes' } }); assert.ok(got.ok, got.line); return { id: d.e.store.things('file').find((f) => f.name === name)!.id, change: got.change! }; };
const where = async (d: Dev, id: string) => { const f = d.e.store.find(id)!; return (await d.e.once('note', { id: f.parent! })).files.find((x) => x.id === id)?.where; };
const has = (d: Dev, id: string) => d.sql.all('SELECT 1 FROM file WHERE id = ?', [id]).length > 0, take = (d: Dev, id: string) => d.e.run({ do: 'open', id }), cloud = (d: Dev, id: string) => d.e.store.find(id)?.cloud === true;

test('a part is as long here as where it is sent', () => { assert.equal(PART, FILE_TEXT); const _: Files | undefined = undefined; assert.equal(_, undefined); });
test('a file that was handed over goes out by itself, locked, and opens on the other device; each says where it is', async () => {
  const { t, a, b } = await pair(), bytes = page(2.4 * PART), { id } = await hand(a, bytes); assert.notEqual(await where(a, id), 'kept', 'nothing is said before it is so');
  await until(() => cloud(a, id) && cloud(b, id), 'it never went', a, b); assert.equal(t.parts(id), 3); assert.equal(await where(a, id), 'kept'); assert.equal(await where(b, id), 'kept'); assert.equal(has(b, id), false, 'it comes when somebody wants it');
  const got = await take(b, id); assert.ok(got.ok, got.line); alike(got.file!.bytes, bytes); assert.equal(got.file!.name, 'ladder.png'); assert.ok(has(b, id));
  t.calls.length = 0; await take(b, id); assert.deepEqual(t.calls, [], 'the second time it is here'); const stored = [...[...t.server.spaces.values()][0].files.values()][0]; for (const box of stored.boxes.values()) assert.equal(Buffer.from(box).includes(Buffer.from(bytes.subarray(0, 64))), false);
});
test('what lay on a device before it had an account goes out too, and until then it says that it is here only', async () => {
  const t = new Town(), a = await t.device('a'), { id } = await hand(a, page(5000)); assert.equal(await where(a, id), 'only'); await quiet(a); assert.equal(t.files, 0);
  await a.v.account.begin(t.server.invite()); await until(() => cloud(a, id), 'it never went', a); assert.equal(t.parts(id), 1);
});
test('it goes on where it stopped: without a connection, and after the app was closed halfway', async () => {
  const { t, a, b } = await pair(); let left = 2; t.before = (who, call) => { if (who === 'a' && call === 'filePut' && left-- <= 0) throw new Offline('cut'); }; const bytes = page(4.2 * PART), { id } = await hand(a, bytes);
  await until(() => t.parts(id) === 2, 'two parts', a); await quiet(a, b); assert.equal(cloud(a, id), false); assert.equal(await where(b, id), 'elsewhere'); assert.equal((await take(b, id)).line, L.noBytes);
  // A part is on its way and nobody answers: nothing waits for it.
  let go: (() => void) | undefined; t.before = (who, call) => (who === 'a' && call === 'filePut' ? new Promise<void>((_, no) => { go = () => { no(new Offline('cut')); }; }) : undefined); await until(() => go, 'it never tried again', a);
  assert.equal(await Promise.race([a.e.run({ do: 'write', text: 'Said meanwhile' }).then((d) => d.ok), pause(20_000).then(() => 'it waits for the file')]), true); go!(); a.e.stop(); t.before = () => {}; t.calls.length = 0;
  const again = await t.device('a', { sql: a.sql, seeds: a.seeds }); await until(() => cloud(again, id) && cloud(b, id), 'it never went on', again, b); assert.equal(t.calls.filter((x) => x === 'a filePut').length, 3, 'only what was missing'); alike((await take(b, id)).file?.bytes, bytes);
});
test('without a connection it says so, and a file that is elsewhere says that it cannot be reached now', async () => {
  const { t, a, b } = await pair(), first = await hand(a, page(3000)); await until(() => cloud(b, first.id), 'the first', a, b); t.before = () => { throw new Offline('cut'); }; await quiet(a, b);
  const { id } = await hand(a, page(4000, 7), 'second.png'); await quiet(a); assert.equal(await where(a, id), 'waiting'); assert.equal((await take(b, first.id)).line, SAID.offline); assert.ok(cloud(b, first.id), 'no answer is no missing part');
});
test('a server that does not answer is not asked again and again', async () => {
  const { t, a } = await pair(); let n = 0; t.before = (_, call) => { if (call === 'filePut') { n++; throw new Offline('cut'); } }; await hand(a, page(2000)); for (let i = 0; i < 30; i++) { t.now += 1000; await quiet(a); } assert.ok(n >= 3 && n <= 6, `${n} in half a minute`);
});
test('no room: it is said, it stays here, and it goes once there is room', async () => {
  const t = new Town(), a = await t.device('a'); await a.v.account.begin(t.server.invite()); await quiet(a); const { id } = await hand(a, page(6 * PART)); await until(async () => await where(a, id) === 'lone', 'it says why', a); assert.ok(has(a, id)); assert.equal(cloud(a, id), false);
  await a.v.account.newPaper(); await a.v.account.wroteDown(); await quiet(a); assert.equal(cloud(a, id), false, 'not asked again at once'); t.now += 3_700_000; await until(() => cloud(a, id), 'an hour later', a); assert.equal(t.parts(id), 6);
});
test('the key changes between two parts: the rest goes under the new one, and all of it opens', async () => {
  const { t, a, b } = await pair(), bytes = page(3.5 * PART); let n = 0; const was = a.v.account.lock.epoch;
  t.before = async (who, call) => { if (who === 'a' && call === 'filePut' && ++n === 3) { t.before = () => {}; await b.v.account.newPaper(); await b.v.account.wroteDown(); const old = b.v.account.holders.find((h) => h.kind === 'paper'); if (old && b.v.account.lock.epoch === was) await b.v.account.remove([old.id]).catch(() => {}); } };
  const { id } = await hand(a, bytes); await until(() => cloud(a, id) && cloud(b, id), 'it never went', a, b); assert.ok(a.v.account.lock.epoch > was, 'the key did change'); alike((await take(b, id)).file?.bytes, bytes);
});
test('forgotten on one device while the other sends: nothing stays at the server, whoever hears of it first', async () => {
  const { t, a, b } = await pair(); let cut = true; t.before = (who, call) => { if (cut && who === 'a' && call === 'filePut' && t.files) throw new Offline('cut'); }; const { id } = await hand(a, page(3.1 * PART)); await until(() => t.parts(id) === 1 && b.e.store.find(id), 'half of it', a, b);
  const note = b.e.store.find(id)!.parent!; assert.ok((await b.e.run({ do: 'forget', id: note })).ok); assert.ok(b.e.store.forgotten.has(id)); await b.v.go(); cut = false; await until(() => !t.files && !has(a, id), 'it stays there', a, b); await quiet(a, b); assert.equal(t.files, 0); assert.deepEqual(a.sql.all("SELECT k FROM kept WHERE k LIKE 'file:%'"), []);
});
test('forgotten on a device that never had it: it goes at the server, also when the app is closed in that moment', async () => {
  const { t, a, b } = await pair(), { id } = await hand(a, page(2000)); await until(() => cloud(b, id), 'there', a, b); a.e.stop(); t.before = (who, call) => { if (who === 'b' && call === 'fileDrop') throw new Offline('cut'); };
  await b.e.run({ do: 'forget', id: b.e.store.find(id)!.parent! }); await quiet(b); assert.equal(t.files, 1); b.e.stop(); t.before = () => {}; const again = await t.device('b', { sql: b.sql, seeds: b.seeds }); await until(() => !t.files, 'it stays there', again);
});
test('Undo takes it back for as long as it can be undone itself, and after that it goes everywhere', async () => {
  const { t, a, b } = await pair(), { id, change } = await hand(a, page(2000)); await until(() => cloud(b, id), 'there', a, b); const u = await a.e.run({ do: 'undo', change }); assert.ok(u.ok, u.line); assert.equal(u.line, undefined, 'that it lies at the server is no change of theirs'); await quiet(a, b); assert.equal(t.files, 1); assert.equal((await take(b, id)).ok, false);
  assert.ok((await a.e.run({ do: 'undo', change: u.change! })).ok); await quiet(a, b); alike((await take(b, id)).file?.bytes, page(2000)); const last = a.e.store.regs.get(id)!.gone?.at; await a.e.run({ do: 'undo', change }); assert.notEqual(a.e.store.regs.get(id)!.gone?.at, last); await quiet(a, b);
  t.now += 32 * DAY; await until(() => !t.files && !has(a, id) && !has(b, id), 'it stays', a, b); t.calls.length = 0; await quiet(a, b); assert.deepEqual(t.calls, [], 'and once is enough');
});
test('the picture of a deleted note: Undo opens it again on both, and when that is over it goes everywhere', async () => {
  const { t, a, b } = await pair(), { id } = await hand(a, page(2000)); await until(() => cloud(b, id), 'there', a, b); const note = b.e.store.find(id)!.parent!, d = await b.e.run({ do: 'delete', id: note }); assert.ok(d.ok, d.line); await quiet(a, b); assert.equal(t.files, 1); for (const x of [a, b]) assert.equal((await take(x, id)).ok, false);
  assert.ok((await b.e.run({ do: 'undo', change: d.change! })).ok); await quiet(a, b); for (const x of [a, b]) alike((await take(x, id)).file?.bytes, page(2000)); await b.e.run({ do: 'delete', id: note }); await quiet(a, b); t.now += 32 * DAY; await until(() => !t.files && !has(a, id) && !has(b, id), 'it stays', a, b);
});
test('one that is taken back before it went does not go', async () => {
  const { t, a } = await pair(); t.before = (_, call) => { if (call === 'filePut') throw new Offline('cut'); }; const { change } = await hand(a, page(2000)); await quiet(a); assert.equal(t.files, 0); await a.e.run({ do: 'undo', change }); t.before = () => {}; t.calls.length = 0;
  for (let i = 0; i < 3; i++) { t.now += 600_000; await quiet(a); } assert.deepEqual([t.files, t.calls], [0, []], 'also when the wait after the try that failed is over');
});
test('over the limit the one used longest ago leaves this device, and only after it was read back; it opens all the same', async () => {
  const { t, a, b } = await pair({ room: 9000 }), one = await hand(a, page(5000, 1), 'one.png'), two = await hand(a, page(5000, 2), 'two.png'); await until(() => cloud(a, one.id) && cloud(a, two.id), 'both', a, b); await quiet(a); assert.ok(has(a, one.id) && has(a, two.id), 'nothing of today goes');
  t.now += 2 * DAY; await take(a, one.id); t.calls.length = 0; await until(() => !has(a, two.id), 'it stays', a); assert.ok(has(a, one.id)); assert.ok(t.calls.includes('a fileGet'), 'read back first'); assert.equal(await where(a, two.id), 'kept'); alike((await take(a, two.id)).file?.bytes, page(5000, 2));
});
test('one that is not whole at the server never leaves the device that has it, and is sent again', async () => {
  const { t, a, b } = await pair({ room: 1000 }), bytes = page(2.2 * PART), { id } = await hand(a, bytes); await until(() => cloud(b, id), 'there', a, b); const f = [...[...t.server.spaces.values()][0].files.values()][0]; f.boxes.delete(1);
  t.now += 2 * DAY; const seen: boolean[] = []; t.before = () => { seen.push(has(a, id)); }; await until(() => t.parts(id) === 3 && cloud(a, id), 'it is not mended', a, b); assert.ok(seen.every(Boolean), 'it was here all the time'); alike((await take(b, id)).file?.bytes, bytes);
});
test('a part is missing where somebody opens it: that is said, and a device that has it sends it again', async () => {
  for (const spoil of [(m: Map<number, Uint8Array>) => m.delete(1), (m: Map<number, Uint8Array>) => m.get(1)!.fill(7, 60, 90)]) {
    const { t, a, b } = await pair(), bytes = page(2.2 * PART), { id } = await hand(a, bytes); await until(() => cloud(b, id), 'there', a, b); spoil([...[...t.server.spaces.values()][0].files.values()][0].boxes as Map<number, Uint8Array> as never);
    assert.equal((await take(b, id)).line, SAID.broken); assert.equal(has(b, id), false); await until(() => cloud(b, id), 'nobody sends it', b, a); alike((await take(b, id)).file?.bytes, bytes);
  }
});
test('with the switch off no file goes out, and nothing is said of a cloud; what another device had sent opens here all the same, and is forgotten there', async () => {
  const { t, a, b } = await pair({ files: false }), { id } = await hand(a, page(2000)); for (let i = 0; i < 3; i++) { t.now += 600_000; await quiet(a, b); } assert.deepEqual([t.files, t.calls], [0, []]); assert.deepEqual([await where(a, id), await where(b, id)], [undefined, undefined]); alike((await take(a, id)).file?.bytes, page(2000));
  a.e.stop(); const on = await t.device('a', { sql: a.sql, seeds: a.seeds }); await until(() => cloud(b, id), 'the one with the switch on sends it', on, b); assert.equal(await where(b, id), 'kept'); alike((await take(b, id)).file?.bytes, page(2000));
  await b.e.run({ do: 'forget', id: b.e.store.find(id)!.parent! }); await until(() => !t.files, 'it stays there', b);
});
test('a paper that lies at the server alone is fetched when it is to be read once more, and without a connection that is said', async () => {
  const { t, a, b } = await pair(), { id } = await hand(a, page(2000)); await until(() => cloud(b, id), 'there', a, b); t.before = () => { throw new Offline('cut'); }; assert.equal((await b.e.run({ do: 'read', id })).line, SAID.offline); assert.equal(has(b, id), false);
  t.before = () => {}; await b.e.run({ do: 'read', id }); assert.ok(has(b, id), 'it was fetched for it');
});
