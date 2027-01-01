// The whole engine beside a device that sends whatever it likes: it says once whose it was, every page still opens, and so does the app.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deflateRawSync, inflateRawSync } from 'node:zlib';
import { stampOf } from '@vidura/core';
import { rand } from '@vidura/crypto';
import { Account, decode, encode, MemoryStore, tagOf } from '@vidura/sync';
import { MemoryServer } from '@vidura/sync/memory';
import type { Status } from '../src/api.ts';
import { createEngine } from './ai.ts';
import type { Host, Joins } from '../src/host.ts';
import { own } from '../../../tools/safe/own-time.ts';
import { Finger, keyAt } from './finger.ts';
import { nodeSql, type NodeSql } from './node-sql.ts';

const NOON = Date.UTC(2026, 11, 17, 6, 30), json = (v: unknown) => new TextEncoder().encode(JSON.stringify(v));
const status = (e: Host): Promise<Status> => new Promise((done) => { const stop = e.status((s) => { queueMicrotask(() => { stop(); }); done(s); }); });
async function beside() {
  let time = NOON; const server = new MemoryServer(() => time), seeds = () => { const kept = new Map<string, Uint8Array>(); return { kept, load: async (w: string) => (kept.get(w) ?? null) as never, save: async (w: string, s: Uint8Array) => { kept.set(w, s); } }; }, wallet = seeds(), wait = async () => { await new Promise((r) => { setTimeout(r, 1); }); };
  const open = (sql: NodeSql) => createEngine({ clock: () => ++time, random: (n) => rand(n), zone: 'Asia/Kolkata', locale: 'en-IN', sql, joins: { base: 'https://app.example', host: 'app.example', name: 'Laptop', seeds: wallet as unknown as Joins['seeds'], transport: server.transport(), wait, clockwork: { now: () => time, random: () => 0.5, after: () => 0, cancel: () => {} }, post: async () => ({ no: 'resting' }), send: async () => ({ ok: true }) } as Joins });
  const sql = nodeSql(), e = open(sql); await e.run({ do: 'write', text: 'A note of mine' }); await e.keys({ step: 'invite', code: server.invite() }); await e.wake(); const f = new Finger(); await keyAt(f).lay(e);
  const other = await Account.open({ store: new MemoryStore(), seeds: seeds() as never, transport: server.transport(), host: 'app.example', wait }); await other.enterWithPasskey({ create: async () => null as never, get: async (input) => f.touch({ input }) as never }); let n = 0, k = 0;
  const send = async (plain: Uint8Array) => { n++; const r = await other.call('push', { items: [{ n, box: other.lock.seal({ at: 'box', dev: other.dev, n }, plain) }] }); assert.ok(!('no' in r)); }, pack = (v: unknown) => new Uint8Array([1, ...deflateRawSync(encode(v))]);
  const change = (ops: unknown) => json({ at: stampOf(time * 1000 + ++k, tagOf(other.dev)), by: 'me', ops });
  const read = async () => { let out = ''; for (let after = 0, head = 1; after < head;) { const r = await other.call('pull', { after, max: 100 }); assert.ok(!('no' in r) && !r.snap && r.rows.length); ({ head } = r); after = r.rows.at(-1)!.seq; for (const row of r.rows) out += (decode(inflateRawSync(other.lock.open({ at: 'box', dev: row.dev, n: row.n }, row.box).subarray(1))) as { changes: Uint8Array[] }).changes.map((c) => new TextDecoder().decode(c)).join('\n'); } return out; };
  return { e, sql, open, send, pack, change, read, other, later: (ms: number) => { time += ms; } };
}
const pages = async (e: Host) => { for (const [v, q] of [['day', { day: '2026-12-17' }], ['week', { day: '2026-12-17' }], ['bell', {}], ['tasks', {}], ['notes', {}], ['you', {}], ['devices', {}]] as const) await e.once(v as never, q as never); return (await e.once('notes', {})).items.map((x) => x.title).sort(); };

test('what cannot be read is left out, the bell says once whose it was, and copying goes on', async () => {
  const x = await beside(); await x.send(x.pack({ changes: [json(5)] })); await x.send(x.pack(7)); await x.send(x.pack({ changes: [x.change([['theirs', [['role', 'note'], ['name', 'After it'], ['by', 'me'], ['via', 'said']]]])] })); await x.e.wake(); await x.e.wake();
  const s = await status(x.e); assert.deepEqual([s.stopped, s.sync], [undefined, 'synced']); assert.deepEqual(await pages(x.e), ['A note of mine', 'After it']); const rows = () => x.e.once('bell', {}).then((b) => (b.told?.rows ?? []).filter((r) => /cannot read/.test(r.name))); assert.equal((await rows()).length, 1); assert.match((await rows())[0].note ?? '', /left it out, on every device/);
  await x.send(x.pack(7)); x.later(15 * 86_400_000); await x.e.wake(); assert.equal((await rows()).length, 0, 'and not again every day');
});
test('odd values under good names: every page opens, and the app too', async () => {
  const x = await beside(); const fields = ['role', 'act', 'name', 'text', 'told', 'when', 'rule', 'does', 'line', 'needs', 'locked', 'format', 'effects', 'from', 'due', 'target', 'question', 'ask', 'file', 'reply', 'moves', 'state', 'thing', 'parent', 'made', 'sent_a', 'made2028']; let i = 0;
  for (const v of [5, 'x', null, [], {}, [null], [{}], true, '2026-12-17', { day: 5 }]) await x.send(x.pack({ changes: [x.change([...fields.map((f) => [`odd${i++}`, [['role', 'task'], ['name', 'n'], ['by', 'me'], ['via', 'said'], [f, v]].filter(([g], at, all) => all.findLastIndex(([h]) => h === g) === at)]), ...fields.map((f) => [`hap${i++}`, [['act', 'do'], ['by', 'me'], ['via', 'said'], ['state', 'done'], ['when', { day: '2026-12-17' }], ['effects', []], [f, v]].filter(([g], at, all) => all.findLastIndex(([h]) => h === g) === at)])])] }));
  await x.e.wake(); assert.equal((await status(x.e)).stopped, undefined); assert.ok((await pages(x.e)).includes('A note of mine')); assert.ok((await x.e.run({ do: 'write', text: 'Another' })).ok); x.e.stop(); const again = x.open(x.sql); assert.ok((await pages(again)).includes('Another')); await again.wake(); assert.equal((await status(again)).sync, 'synced');
});
for (const far of [Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER - 1, 2 ** 52 - 1]) test(`what is answered with ok is kept, also after another named ${far} as its time`, async () => {
  const x = await beside(); await x.send(x.pack({ changes: [json({ at: stampOf(far, tagOf(x.other.dev)), by: 'me', ops: [['theirs', [['role', 'note'], ['name', 'Theirs'], ['by', 'me'], ['via', 'said']]]] })] })); await x.e.wake(); let e = x.e;
  const said: string[] = []; for (const t of ['One', 'Two', 'Three', 'Four']) { if (t === 'Three') { e.stop(); e = x.open(x.sql); } if ((await e.run({ do: 'write', text: t })).ok) said.push(t); await e.wake(); }
  assert.deepEqual(said, ['One', 'Two', 'Three', 'Four']); assert.equal((await status(e)).stopped, undefined); const have = await pages(e); for (const t of said) assert.ok(have.includes(t), t); e.stop(); assert.deepEqual(await pages(x.open(x.sql)), have);
  const got = await x.read(); for (const t of said) assert.ok(got.includes(`"${t}"`), `${t} is on the way to the others: ${got.slice(0, 900)}`);
});
test('a task that somebody dated past every time: what cannot be kept is not answered with ok, and the app opens', async () => {
  const x = await beside(), task = (fields: unknown[], at?: string) => json({ at: at ?? stampOf(NOON * 1000, tagOf(x.other.dev)), by: 'me', ops: [['task', fields]] });
  await x.send(x.pack({ changes: [task([['role', 'task'], ['name', 'Call the bank'], ['by', 'me'], ['via', 'said'], ['made', '2026-12-17T10:00']])] })); await x.send(x.pack({ changes: [task([['state', 'open']], stampOf(Number.MAX_SAFE_INTEGER, tagOf(x.other.dev)))] })); await x.e.wake();
  let heard: unknown; const done = await x.e.run({ do: 'tick', id: 'task', done: true }).catch((e: unknown) => { heard = e; return { ok: false }; }); assert.equal(done.ok, false, 'nothing of it is there, so nobody is told so'); if (heard) assert.match(String(heard), /NotKept/); assert.doesNotMatch(await x.read(), /"done"/);
  assert.ok((await x.e.run({ do: 'write', text: 'And on' })).ok); await x.e.wake(); assert.equal((await status(x.e)).sync, 'synced'); x.e.stop(); assert.ok((await pages(x.open(x.sql))).includes('And on'));
});
test('a newer Vidura is said to be one, and with one tap it goes on without that', async () => {
  const x = await beside(); await x.send(new Uint8Array([2, 1])); await x.send(new Uint8Array([2, 2])); await x.send(x.pack({ changes: [x.change([['theirs', [['role', 'note'], ['name', 'After it'], ['by', 'me'], ['via', 'said']]]])] })); await x.e.wake();
  const s = await status(x.e); assert.deepEqual([s.stopped, s.goOn], ['update', true]); assert.match(s.copy!, /A newer Vidura is needed.*go on without it, if you say so\.$/); const d = await x.e.keys({ step: 'goOn' }); assert.equal(d.ok, true); await x.e.wake(); assert.deepEqual([(await status(x.e)).stopped, (await status(x.e)).goOn], [undefined, undefined]); assert.ok((await pages(x.e)).includes('After it'));
});
test('boxes that are small and hold much: the engine takes them in without standing still, every page opens, and a sentence is answered as before', async () => {
  const x = await beside(), lots = <T>(n: number, f: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => f(i)), took = async (what: string, most: number) => { const from = own(); await x.e.wake(); assert.equal((await status(x.e)).stopped, undefined); assert.deepEqual(await pages(x.e), ['A note of mine']); const ms = own() - from; assert.ok(ms < most, `${what}: ${Math.round(ms)} ms of work`); };
  // Written by hand: a list that says how long it is, and that many empty changes.
  const empty = Buffer.alloc(1_500_014, 0x40); empty.set([0xa1, 0x67, ...Buffer.from('changes'), 0x9a, 0, 0x16, 0xe3, 0x60]); for (let i = 0; i < 4; i++) await x.send(new Uint8Array([1, ...deflateRawSync(empty)])); await took('empty changes', 3000);
  for (let i = 0; i < 3; i++) await x.send(x.pack({ changes: lots(5000, (j) => x.change([['odd', [['text', `${j % 9}`]]]])) })); await took('one text', 25_000);
  await x.send(x.pack({ changes: lots(4000, (i) => x.change([['odd', lots(20, (j) => [`f${i}_${j}`, 1])]])) })); await took('one record', 25_000);
  await x.send(x.pack({ changes: lots(5000, (i) => json({ ...JSON.parse(new TextDecoder().decode(x.change([]))), forget: [`gone${i}`] })) })); await took('much that is forgotten', 25_000);
  assert.ok((await x.e.run({ do: 'write', text: 'Another' })).ok); x.e.stop(); assert.ok((await pages(x.open(x.sql))).includes('Another'));
});
