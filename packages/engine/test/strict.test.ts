// The whole engine beside a device that sends whatever it likes: it says once whose it was, every page still opens, and so does the app.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deflateRawSync } from 'node:zlib';
import { stampOf } from '@vidura/core';
import { rand } from '@vidura/crypto';
import { Account, encode, MemoryStore, tagOf } from '@vidura/sync';
import { MemoryServer } from '@vidura/sync/memory';
import type { Status } from '../src/api.ts';
import { createEngine, type Host, type Joins } from '../src/host.ts';
import { nodeSql, type NodeSql } from './node-sql.ts';

const NOON = Date.UTC(2026, 11, 17, 6, 30), json = (v: unknown) => new TextEncoder().encode(JSON.stringify(v));
const status = (e: Host): Promise<Status> => new Promise((done) => { const stop = e.status((s) => { queueMicrotask(() => { stop(); }); done(s); }); });
async function beside() {
  let time = NOON; const server = new MemoryServer(() => time), seeds = () => { const kept = new Map<string, Uint8Array>(); return { kept, load: async (w: string) => (kept.get(w) ?? null) as never, save: async (w: string, s: Uint8Array) => { kept.set(w, s); } }; }, wallet = seeds(), wait = async () => { await new Promise((r) => { setTimeout(r, 1); }); };
  const open = (sql: NodeSql) => createEngine({ clock: () => ++time, random: (n) => rand(n), zone: 'Asia/Kolkata', locale: 'en-IN', sql, joins: { base: 'https://app.example', host: 'app.example', name: 'Laptop', seeds: wallet as unknown as Joins['seeds'], transport: server.transport(), wait, clockwork: { now: () => time, random: () => 0.5, after: () => 0, cancel: () => {} }, post: async () => ({ no: 'resting' }), send: async () => ({ ok: true }) } as Joins });
  const sql = nodeSql(), e = open(sql); await e.run({ do: 'write', text: 'A note of mine' }); await e.keys({ step: 'invite', code: server.invite() }); await e.wake(); const { paper } = await e.keys({ step: 'paper' }); await e.keys({ step: 'wrote' });
  const other = await Account.open({ store: new MemoryStore(), seeds: seeds() as never, transport: server.transport(), host: 'app.example', wait }); await other.enterWithPaper(paper!); let n = 0, k = 0;
  const send = async (plain: Uint8Array) => { n++; const r = await other.call('push', { items: [{ n, box: other.lock.seal({ at: 'box', dev: other.dev, n }, plain) }] }); assert.ok(!('no' in r)); }, pack = (v: unknown) => new Uint8Array([1, ...deflateRawSync(encode(v))]);
  const change = (ops: unknown) => json({ at: stampOf(time * 1000 + ++k, tagOf(other.dev)), by: 'me', ops }); return { e, sql, open, send, pack, change, later: (ms: number) => { time += ms; } };
}
const pages = async (e: Host) => { for (const [v, q] of [['day', { day: '2026-12-17' }], ['week', { day: '2026-12-17' }], ['bell', {}], ['tasks', { side: 'personal' }], ['notes', {}], ['you', {}], ['devices', {}]] as const) await e.once(v as never, q as never); return (await e.once('notes', {})).items.map((x) => x.title).sort(); };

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
test('a newer Vidura is said to be one, and with one tap it goes on without that', async () => {
  const x = await beside(); await x.send(new Uint8Array([2, 1])); await x.send(new Uint8Array([2, 2])); await x.send(x.pack({ changes: [x.change([['theirs', [['role', 'note'], ['name', 'After it'], ['by', 'me'], ['via', 'said']]]])] })); await x.e.wake();
  const s = await status(x.e); assert.deepEqual([s.stopped, s.goOn], ['update', true]); assert.match(s.copy!, /A newer Vidura is needed.*go on without it, if you say so\.$/); const d = await x.e.keys({ step: 'goOn' }); assert.equal(d.ok, true); await x.e.wake(); assert.deepEqual([(await status(x.e)).stopped, (await status(x.e)).goOn], [undefined, undefined]); assert.ok((await pages(x.e)).includes('After it'));
});
