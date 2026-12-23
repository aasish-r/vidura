// The dearest honest requests, each as large as our own rules let it be, on the real Workers in the local runtime: `node workers/shared/tools/heaviest.ts`.
// The time is that of the whole runtime's process, so the page's function, the vault's Worker, its database and the relay count together. That is more than any
// of them takes alone, which is right for a limit that nobody honest may ever meet. Not in CI: it needs a quiet machine. The limits stand in the wrangler.jsonc of both.
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { add, apply, create, holder, Lock, memberEntry, prove, rand, remove, signIn } from '@vidura/crypto';
import { nextRing } from '@vidura/crypto/server';
import { type Call, type In, isNo, LIMITS, type Out, type Pass } from '@vidura/sync/protocol';
import { httpTransport } from '../../../packages/sync/src/http.ts';
import { invites } from '../test/lives.ts';
import { folder, HERE, service, type Service, tidy } from '../test/service.ts';

const HOST = 'vidura-app.pages.dev', disk = folder('heaviest'), seen: Record<string, number[]> = {};
const note = (name: string, ms: number): void => { seen[name] ??= []; seen[name].push(ms); };
const spent = (pid: string): number => readdirSync(`/proc/${pid}/task`).reduce((n, t) => { try { return n + Number(readFileSync(`/proc/${pid}/task/${t}/schedstat`, 'utf8').split(' ')[0]); } catch { return n; } }, 0);
/** Only the runtimes that this process started. */
const runtimes = (): string[] => { try { return execFileSync('pgrep', ['-P', String(process.pid), '-x', 'workerd'], { encoding: 'utf8' }).split('\n').filter(Boolean); } catch { return []; } };
const model = () => ({ id: 'msg_test', type: 'message', role: 'assistant', model: 'x', stop_reason: 'end_turn', stop_sequence: null, usage: { input_tokens: 10, output_tokens: 10, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 }, content: [{ type: 'text', text: '{"words":["tap"]}' }] });
let s: Service, pid = '';
const start = async () => { const old = new Set(runtimes()); s = await service(HERE, { disk, version: 'abcdef1', model, vars: { FILES: 'r2' } }); pid = runtimes().find((p) => !old.has(p))!; };
const keep = (name: string, ms: number) => { const all = seen[name] ?? []; all.push(ms); seen[name] = all; };
async function cost<T>(name: string, f: () => Promise<T>): Promise<T> { const from = spent(pid), r = await f(); await new Promise((d) => { setTimeout(d, 60); }); keep(name, (spent(pid) - from) / 1e6); return r; }

await start();
const [code] = await invites(s, 1), h = await holder(), g = await create(h), net = () => httpTransport(s.url);
const call = async <K extends Call>(k: K, body: In<K>, as?: Pass): Promise<Out<K>> => { const r = await net().call(k, body, as); if (isNo(r)) throw new Error(`${k}: ${r.no}`); return r as Out<K>; };
const { vault } = await cost('make a vault, the first request of a new Worker', () => call('begin', { code, ring: [g.op], sealed: [] }));
const enter = async (): Promise<Pass> => { const { challenge } = await call('challenge', { vault }), { token } = await call('session', { vault, key: h.signPub, challenge, sig: signIn(h, HOST, vault, challenge) }); return { token, prove: (c, b) => prove(h, token, c, b) }; };
let me = await enter(), n = 0, state = g.state; const lock = new Lock(g.state, g.key), box = (size: number, at = ++n) => ({ n: at, box: lock.seal({ at: 'box', dev: 0, n: at }, rand(size)) });
// Somebody with a passkey may fill a whole vault; somebody with one device only a little of it.
const p = await holder(); const change = await add(state, h, g.me, g.key, memberEntry(state.ring, p, 'passkey')); await cost('let a holder in', () => call('ringAdd', { vault: [change], sealed: [] }, me)); state = apply(state, change);
const most = Array.from({ length: LIMITS.push }, () => box(38_000));
await cost('push: 100 boxes, near 4 MB', () => call('push', { items: most }, me));
for (let i = 0; i < 5; i++) await cost('push: 100 small boxes', () => call('push', { items: Array.from({ length: 100 }, () => box(1_000)) }, me));
for (let i = 0; i < 5; i++) await cost('pull: 1 MB', () => call('pull', { after: i * 20, max: LIMITS.pull }, me));
const part = lock.seal({ at: 'box', dev: 0, n: 1 }, new Uint8Array(1_000_000).fill(7)), file = rand(16);
for (let i = 0; i < 5; i++) await cost('a part of a file, the largest', () => call('filePut', { file, i, parts: 5, box: part }, me));
for (let i = 0; i < 5; i++) await cost('the same, read', () => call('fileGet', { file, i }, me));
await cost('forget a file', () => call('fileDrop', { files: [file] }, me));
await call('endpoint', { url: 'https://fcm.googleapis.com/fcm/send/x' }, me);
await cost('200 reminders, the largest', () => call('remind', { set: Array.from({ length: LIMITS.reminders }, (_, i) => ({ id: i, at: Math.ceil(Date.now() / 300_000) * 300 + 86_400, body: rand(LIMITS.reminder) })), drop: [] }, me));
const { tickets } = await cost('50 tickets', () => call('tickets', { kind: 'read' }, me));
const ask = (question: string, ticket: string) => fetch(`${s.url}/v1/ask`, { method: 'POST', body: JSON.stringify({ job: 'widen_search', version: 1, input: { question }, ticket }) }).then((r) => r.text());
await cost('the relay: the first question of a new Worker', () => ask('that tap', tickets[0])); for (let i = 1; i < 6; i++) await cost('the relay: a question', () => ask('that tap', tickets[i]));
for (let i = 0; i < 3; i++) await cost('the relay: 64 KB that is no question', () => ask('x'.repeat(63_800), tickets[9]));
await s.stop();

// A vault as large as it may ever be, laid down by hand: 90 MB in boxes of 1 KB, and 8 MB of changes to its rings.
const at = readdirSync(disk, { recursive: true }).map(String).filter((f) => f.endsWith('.sqlite')).map((f) => path.join(disk, f)).find((f) => { const db = new DatabaseSync(f, { readOnly: true }); try { return (db.prepare("SELECT count(*) AS c FROM sqlite_master WHERE name = 'log'").get() as { c: number }).c && (db.prepare('SELECT count(*) AS c FROM log').get() as { c: number }).c; } finally { db.close(); } })!;
{ const small = box(1000, 1).box, db = new DatabaseSync(at); db.exec('BEGIN'); const put = db.prepare('INSERT INTO log(seq, dev, n, box) VALUES(?, 0, ?, ?)'), top = (db.prepare('SELECT max(seq) AS s FROM log').get() as { s: number }).s; for (let i = 1; i <= 86_000; i++) put.run(top + i, n + i, small); n += 86_000; db.prepare('UPDATE device SET last_n = ? WHERE dev = 0').run(n); db.exec('COMMIT'); db.close(); }
await start(); me = await cost('sign in to a full vault that slept', enter);
await cost('pull: 1 MB in 1,000 boxes', () => call('pull', { after: 1000, max: LIMITS.pull }, me));
const { snap } = await cost('fold: begin, over 86,000 boxes', () => call('foldStart', { upto: n - 100, parts: 2 }, me));
for (let i = 0; i < 2; i++) await cost('fold: a part', () => call('foldPart', { snap, i, box: part }, me));
await cost('fold: end, and 86,000 boxes go', () => call('foldEnd', { snap }, me));
await cost('forget everything', () => call('erase', { sure: true }, me)); await s.stop(); tidy();

// Changes to a ring, as the server checks them: a removal that leaves 31 of 32 holders, sixteen in one request (eight for each ring). Here on Node, whose engine is the same.
let full = g.state; const others = []; for (let i = 0; i < 31; i++) { const o = await holder(), m = memberEntry(full.ring, o, 'device'); full = apply(full, await add(full, h, g.me, g.key, m)); others.push(m.id); }
const gone = (await remove(full, h, g.me, g.key, [others[0]])).op; await nextRing(full, gone);
for (let i = 0; i < 9; i++) { const from = process.cpuUsage(); for (let k = 0; k < 16; k++) await nextRing(full, gone); const u = process.cpuUsage(from); keep('sixteen of the largest changes to a ring', (u.user + u.system) / 1000); }
for (const [name, all] of Object.entries(seen)) { const o = [...all].sort((a, b) => a - b); process.stdout.write(`${name.padEnd(52)} ${o[o.length >> 1].toFixed(1).padStart(8)} ms in the middle, ${o.at(-1)!.toFixed(1).padStart(8)} at most, of ${o.length}\n`); }
process.exit(0);
