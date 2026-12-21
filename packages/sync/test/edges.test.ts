// The parts around the core: when to sync, the way to the server, the database, and the server's two decisions.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import * as fc from 'fast-check';
import { TooNew, rand } from '@vidura/crypto';
import { newSession } from '@vidura/crypto/server';
import { boxIn, boxOut, partIn, partOut, readRec, recBytes } from '../src/format.ts';
import { decode, encode } from '../src/cbor.ts';
import { httpTransport, type Net } from '../src/http.ts';
import { type Clockwork, GAP, GATHER, Loop, type State } from '../src/loop.ts';
import { type Call, Offline, Resting, SignedOut } from '../src/protocol.ts';
import { boxSum, takeFold, takePush } from '../src/server.ts';
import { type Sql, type Store, type Write, sqlStore } from '../src/store.ts';
import type { Sync } from '../src/sync.ts';
import { World, face } from './world.ts';

/** Time that only moves when told to. */
class Hands implements Clockwork {
  t = 0; timers: { at: number; f: () => void }[] = []; now = () => this.t; random = () => 1;
  after(ms: number, f: () => void) { const x = { at: this.t + ms, f }; this.timers.push(x); return x; }
  cancel(x: unknown) { this.timers = this.timers.filter((y) => y !== x); }
  async pass(ms: number) {
    const end = this.t + ms;
    for (;;) { const x = this.timers.sort((a, b) => a.at - b.at)[0]; if (!x || x.at > end) break; this.timers.shift(); this.t = x.at; x.f(); await new Promise((d) => { setImmediate(d); }); }
    this.t = end;
  }
}
/** A sync that only counts how often it was asked, and fails as told. */
function loop() {
  const hands = new Hands(), said: State[] = [], fake = { waiting: 0, cursor: 0, rounds: [] as number[], fails: null as Error | null, async round() { this.rounds.push(hands.t); if (this.fails) throw this.fails; this.waiting = 0; } };
  let vault = true; const l = new Loop(fake as unknown as Sync, () => vault, (s) => said.push(s.state), hands);
  return { hands, said, fake, l, none: () => { vault = false; } };
}
test('work is gathered for two seconds from the first change, not from the last', async () => {
  const { hands, fake, l, said } = loop(); await l.now(); fake.rounds = [];
  fake.waiting = 1; l.work(); for (let i = 0; i < 3; i++) { await hands.pass(900); l.work(); }
  assert.deepEqual(fake.rounds, [GATHER]); assert.equal(said.at(-1), 'waiting'); assert.equal(l.status.last, GATHER);
});
test('a resting server is asked less and less often, changes do not hurry it, and opening the app does', async () => {
  const { hands, fake, l } = loop(); fake.fails = new Offline(); await l.now(); fake.rounds = [];
  await hands.pass(3_600_000); const gaps = fake.rounds.map((t, i) => t - (fake.rounds[i - 1] ?? 0));
  assert.deepEqual(gaps.slice(0, 4), [2000, 4000, 8000, 16000]); assert.equal(gaps.at(-1), GAP.most); assert.ok(fake.rounds.length < 15); assert.equal(l.status.state, 'offline');
  fake.rounds = []; l.work(); l.heard(9); await hands.pass(10_000); assert.equal(fake.rounds.length, 0);
  fake.fails = new Resting(7_200_000); await l.now(); assert.equal(l.status.state, 'resting'); fake.rounds = []; await hands.pass(7_100_000); assert.equal(fake.rounds.length, 0, 'it said when to come back');
  fake.fails = null; await hands.pass(200_000); assert.equal(fake.rounds.length, 1); assert.equal(l.status.state, 'synced');
});
test('what time does not cure is not tried again by itself, and only one round runs at a time', async () => {
  const { hands, fake, l, none } = loop(); fake.fails = new TooNew(); await l.now(); assert.equal(l.status.state, 'update'); l.work(); await hands.pass(1e8); assert.equal(fake.rounds.length, 1);
  fake.fails = null; fake.rounds = []; const all = [l.now(), l.now(), l.now()]; await Promise.all(all); assert.equal(fake.rounds.length, 2, 'the one running, and one more for whatever came meanwhile');
  l.heard(0); assert.equal(fake.rounds.length, 2); l.heard(1); await new Promise((d) => { setImmediate(d); }); assert.equal(fake.rounds.length, 3);
  none(); await l.now(); assert.equal(l.status.state, 'none'); l.stop(); l.work(); await hands.pass(1e6); assert.equal(fake.rounds.length, 3);
});

test('over HTTP: one address per call, no ids in it, and every way of failing has its name', async () => {
  const w = new World(), seen: { url: string; init: RequestInit }[] = []; let status = 200, body: Uint8Array | null = null;
  const net: Net = { fetch: async (url, init) => {
    seen.push({ url: String(url), init: init! }); const call = String(url).split('/').pop() as Call;
    const token = new Headers(init!.headers).get('authorization')?.slice(7), out = body ?? encode(await w.server.handle(call, decode(new Uint8Array(init!.body as Uint8Array)), token));
    return new Response(status === 200 ? new Uint8Array(out) : null, { status, headers: { 'retry-after': '90' } });
  } };
  const t = httpTransport('https://app.example', net), token = w.signIn([...w.space.rings.vault.ring!.members.keys()][0]);
  assert.deepEqual(await t.call('pull', { after: 0, max: 1 }, token), { head: 0, now: w.time, ring: w.space.rings.vault.ring!.n, rows: [] });
  assert.equal(seen[0].url, 'https://app.example/v1/pull'); assert.equal(seen[0].init.credentials, 'omit'); assert.equal(seen[0].init.method, 'POST');
  assert.deepEqual(await t.call('find', { name: rand(16) }), { no: 'unknown' }); assert.equal(new Headers(seen[1].init.headers).get('authorization'), null);
  status = 401; await assert.rejects(t.call('pull', { after: 0, max: 1 }, token), SignedOut);
  for (status of [429, 503]) await assert.rejects(t.call('pull', { after: 0, max: 1 }, token), (e) => e instanceof Resting && e.after === 90_000);
  status = 500; await assert.rejects(t.call('pull', { after: 0, max: 1 }, token), Offline);
  status = 200; body = new TextEncoder().encode('<html>Welcome to the hotel'); await assert.rejects(t.call('pull', { after: 0, max: 1 }, token), Offline);
  net.fetch = async () => { throw new TypeError('no network'); }; await assert.rejects(t.call('pull', { after: 0, max: 1 }, token), Offline);
});
test('a socket carries its token outside the address, and says when there is a new box', () => {
  const made: { url: string; protocols: string[]; sent: string[]; onopen?: () => void; onmessage?: (e: { data: ArrayBuffer }) => void; closed?: true; close(): void }[] = [], heard: number[] = [];
  const WebSocket = class { url: string; protocols: string[]; sent: string[] = []; constructor(url: string, protocols: string[]) { this.url = url; this.protocols = protocols; made.push(this as never); } send(s: string) { this.sent.push(s); } close() { made[0].closed = true; } };
  const { token } = newSession(new Uint8Array(32).fill(7)), stop = httpTransport('https://app.example', { fetch, WebSocket: WebSocket as never }).listen!(token, (l) => heard.push(l.head));
  assert.equal(made[0].url, 'wss://app.example/v1/live'); assert.deepEqual(made[0].protocols, ['vidura.1', token.split('.')[0]]);
  assert.deepEqual(made[0].sent, []); made[0].onopen!(); assert.deepEqual(made[0].sent, [token]);
  made[0].onmessage!({ data: new Uint8Array(encode({ head: 7 })).buffer }); made[0].onmessage!({ data: new ArrayBuffer(3) }); assert.deepEqual(heard, [7]); stop(); assert.ok(made[0].closed);
});

const sqlite = (fail: { now: boolean } = { now: false }): Sql & { db: DatabaseSync } => {
  const db = new DatabaseSync(':memory:');
  return { db, all: (sql, args = []) => db.prepare(sql).all(...args as never[]) as never,
    transaction(list) { db.exec('BEGIN'); try { for (const x of list) db.prepare(x.sql).run(...(x.args ?? []) as never[]); if (fail.now) throw new Error('the disk is full'); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; } } };
};
test('the SQL store does what the memory store does, and the app\'s own tables move with it or not at all', async () => {
  const fail = { now: false }, seen: Write[] = [], db = sqlite(fail); db.db.exec('CREATE TABLE mine (s TEXT)');
  const also = (w: Write) => { seen.push(w); return (w.applied ?? []).map((c) => ({ sql: 'INSERT INTO mine VALUES (?)', args: [c.s] })); };
  let first = true; const w = new World((): Store => { if (!first) return sqlStore(sqlite()); first = false; return sqlStore(db, also); }), [a, b, c] = w.devices;
  await fc.assert(fc.asyncProperty(fc.array(fc.tuple(fc.nat(2), fc.constantFrom('r1', 'r2', 'r3', 'é'), fc.nat(5), fc.option(fc.record({ at: fc.nat(5), after: fc.boolean() }))), { maxLength: 12 }), async (steps) => {
    for (const [i, r, what, cut] of steps) {
      const D = w.devices[i]; w.time += 1000;
      if (what === 0) D.do([{ k: 'keep', r, f: 'body', v: { some: ['words', r] }, over: Object.keys(D.words(r)) }], { by: 'me' });
      else if (what === 1) D.do([{ k: 'set', r, f: 'x', v: undefined }]);
      else if (what < 4) D.do([{ k: 'set', r, f: 'x', v: steps.length }, { k: 'set', r, f: 'y', v: null }]);
      else if (what === 4) await D.on(cut, (x) => x.push()); else await D.on(cut, async (x) => { await x.pull(); await x.fold(); });
    }
    await w.settle(); assert.equal(face(a.store), face(b.store)); assert.equal(face(b.store), face(c.store)); assert.equal(a.sync.sum, c.sync.sum); assert.equal(a.sync.differs, false);
  }), { numRuns: 60 });
  const count = () => db.all<{ n: number }>('SELECT count(*) AS n FROM mine')[0].n, before = count(), sum = a.sync.sum; assert.ok(before > 10); assert.ok(seen.some((x) => x.applied?.some((y) => (y.x as { by: string })?.by === 'me')));
  fail.now = true; assert.throws(() => a.do([{ k: 'set', r: 'r9', f: 'x', v: 1 }]), /disk/); fail.now = false; assert.equal(count(), before); assert.equal(a.sync.sum, sum); assert.equal(a.rec('r9'), undefined);
});

test('a box and a part from a newer Vidura are kept shut, not guessed at', async () => {
  const b = await boxOut({ changes: [{ s: '000000000010000', ops: [{ k: 'set', r: 'r', f: 'f', v: 1 }], x: { by: 'me' } }], fold: { upto: 3, sum: [1, 2] } });
  assert.deepEqual(await boxIn(b), { changes: [{ s: '000000000010000', ops: [{ k: 'set', r: 'r', f: 'f', v: 1 }], x: { by: 'me' } }], fold: { upto: 3, sum: [1, 2] } });
  b[0] = 2; await assert.rejects(boxIn(b), TooNew);
  const odd = encode([[['000000000010000', [[7, 'r', 'a new kind of write']]]], null]), z = new Uint8Array(await new Response(new Blob([new Uint8Array(odd)]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
  await assert.rejects(boxIn(new Uint8Array([1, ...z])), TooNew);
  const p = await partOut({ recs: [['r', { gone: true, set: {}, keep: {} }]] }); assert.deepEqual(await partIn(p), { recs: [['r', { gone: true, set: {}, keep: {} }]] }); p[0] = 9; await assert.rejects(partIn(p), TooNew);
});
test('a record is written small and comes back the same', async () => {
  const at = fc.constantFrom('000000000010000', '000000000020001', '000000000030002'), v = fc.oneof(fc.nat(), fc.string(), fc.constant(null), fc.constant(undefined)), name = fc.constantFrom('a', 'b', 'c');
  await fc.assert(fc.property(fc.dictionary(name, fc.tuple(at, v), { noNullPrototype: true }), fc.dictionary(name, fc.dictionary(at, v, { minKeys: 1, noNullPrototype: true }), { noNullPrototype: true }), (set, keep) => {
    // A version whose words are undefined cannot be: a sentence that was taken away is simply not listed.
    for (const m of Object.values(keep) as Record<string, unknown>[]) for (const k of Object.keys(m)) m[k] ??= '';
    assert.deepEqual(readRec(recBytes('id', { set: set as never, keep })), ['id', { set, keep }]);
  }), { numRuns: 1000 });
});

test('the server: which boxes to store', async () => {
  const box = (epoch: number, x = 0) => { const b = new Uint8Array(302).fill(x); b.set([1, 1, 0, 0, 0, epoch]); return b; }, item = async (n: number, epoch = 1, x = n) => ({ n, box: box(epoch, x), sum: await boxSum(box(epoch, x)) });
  const [one, two, three, other, old] = await Promise.all([item(1), item(2), item(3), item(2, 1, 9), item(3, 0)]), at2 = { lastN: 2, lastSum: two.sum };
  assert.deepEqual(takePush(undefined, 1, [one, two]), { from: 0 }); assert.deepEqual(takePush(at2, 1, [one, two, three]), { from: 2 });
  assert.deepEqual(takePush(at2, 1, [one, two]), { from: 2 }, 'all here already'); assert.deepEqual(takePush(at2, 5, [one, two]), { from: 2 }, 'even under an old key');
  assert.equal((takePush(at2, 1, [one]) as { no: string }).no, 'copy'); assert.equal((takePush(at2, 1, [other]) as { no: string }).no, 'copy');
  assert.deepEqual(takePush(undefined, 1, [two]), { no: 'gap', lastN: 0 }); assert.deepEqual(takePush(at2, 1, [old]), { no: 'old-key', lastN: 2, epoch: 1 });
  assert.deepEqual(takePush(undefined, 1, [one, three]), { no: 'bad' }); assert.deepEqual(takePush(at2, 1, [{ ...three, box: new Uint8Array(302) }]), { no: 'bad' });
  assert.equal(takeFold(5, 2, 4, 1), null); assert.deepEqual(takeFold(5, 4, 4, 1), { no: 'behind' }); assert.deepEqual(takeFold(5, 0, 6, 1), { no: 'bad' }); assert.deepEqual(takeFold(5, 0, 5, 0), { no: 'bad' });
});
