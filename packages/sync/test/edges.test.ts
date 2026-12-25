// The parts around the core: when to sync, the way to the server, the database, and the server's two decisions.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import * as fc from 'fast-check';
import { TooNew, b64, rand } from '@vidura/crypto';
import { newSession } from '@vidura/crypto/server';
import { boxIn, boxOut, partIn, partOut } from '../src/format.ts';
import { Copied, Forgotten, Refused, Removed } from '../src/account.ts';
import { decode, encode } from '../src/cbor.ts';
import { httpTransport, type Net } from '../src/http.ts';
import { type Clockwork, GAP, GATHER, Loop, type State } from '../src/loop.ts';
import { type Call, Offline, Outdated, Resting, SignedOut } from '../src/protocol.ts';
import { boxSum, takeFold, takePush } from '../src/server.ts';
import { MemoryStore, type Statement, type Store, type Write, sqlStore } from '../src/store.ts';
import { Fault, REFUSED, type Sync } from '../src/sync.ts';
import { World } from './world.ts';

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
  const hands = new Hands(), said: State[] = [], fake = { waiting: 0, cursor: 0, rounds: [] as number[], fails: null as Error | null, async round() { this.rounds.push(hands.t); if (this.fails) throw this.fails; this.waiting = 0; }, looks: [] as number[], retry() { this.looks.push(hands.t); } };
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
test('no state needs the page to be loaded again: each is looked at every quarter of an hour, however often the app is opened, and goes on when it can', async () => {
  for (const [e, state] of [[new Fault('rolled-back'), 'fault'], [new Fault('broken'), 'fault'], [new TypeError('ours'), 'fault'], [new Removed(), 'removed'], [new Forgotten(), 'forgotten'], [new Copied(), 'copy'], [new TooNew(), 'update'], [new Outdated(), 'update']] as const) {
    const { hands, fake, l, said } = loop(); fake.fails = e; await l.now(); assert.equal(l.status.state, state); fake.rounds = []; said.length = 0; l.work(); await hands.pass(GAP.most - 1); assert.deepEqual([fake.rounds, fake.looks], [[], []], state);
    await hands.pass(1); assert.deepEqual([fake.rounds, fake.looks], [[GAP.most], [GAP.most]], state); assert.ok(said.every((s) => s === state), 'what stands there does not flicker');
    for (let i = 0; i < 9; i++) { await hands.pass(300_000); await l.now(); } assert.deepEqual(fake.looks, [1, 2, 3, 4].map((i) => i * GAP.most), 'opening the app puts it off for nobody');
    fake.fails = null; await hands.pass(GAP.most); assert.equal(l.status.state, 'synced', `${state}: by itself`);
  }
});
test('what time does not cure is not tried again at once, and only one round runs at a time', async () => {
  const { hands, fake, l, none } = loop(); fake.fails = new TooNew(); await l.now(); assert.equal(l.status.state, 'update'); fake.fails = new Outdated(); fake.rounds = []; await l.now(); assert.equal(l.status.state, 'update'); l.work(); await hands.pass(GAP.most / 2); assert.equal(fake.rounds.length, 1);
  // A copy of the only device can join once there is a paper key, so this one is tried again.
  fake.fails = new Refused('lone'); await l.now(); assert.equal(l.status.state, 'lone'); fake.fails = null; await hands.pass(GAP.first); assert.equal(l.status.state, 'synced');
  fake.fails = null; fake.rounds = []; const all = [l.now(), l.now(), l.now()]; await Promise.all(all); assert.equal(fake.rounds.length, 2, 'the one running, and one more for whatever came meanwhile');
  l.heard(0); assert.equal(fake.rounds.length, 2); l.heard(1); await new Promise((d) => { setImmediate(d); }); assert.equal(fake.rounds.length, 3);
  none(); await l.now(); assert.equal(l.status.state, 'none'); l.stop(); l.work(); await hands.pass(1e6); assert.equal(fake.rounds.length, 3);
});

/** A device with its own loop in a world whose server takes nothing of one call for a while, as one does that is older than the page. */
async function refusing(call: string) {
  const w = new World(), a = w.devices[0], hands = new Hands(), start = w.time; let no = true; a.put('one', { text: 'one' }); await a.sync.round();
  const real = a.seat.call.bind(a.seat); let tries = 0; a.seat.call = (async (c: Call, body: never) => { w.time = start + hands.t; if (c === call) { tries++; if (no) return { no: 'bad' }; } return real(c, body); }) as never;
  // A round is real encryption and takes as long as the machine needs. The clock goes on when it is through, or a busy machine sees another hour than a quiet one.
  let going = 0; const round = a.sync.round.bind(a.sync); a.sync.round = async () => { going++; try { return await round(); } finally { going--; } };
  const l = new Loop(a.sync, () => true, () => {}, hands), hear = async (ms: number) => { for (let left = ms; left > 0; left -= 60_000) { await hands.pass(Math.min(left, 60_000)); w.time = start + hands.t; do await new Promise((d) => { setTimeout(d, 2); }); while (going); } };
  return { w, a, l, hear, fits: () => { no = false; }, tries: () => tries };
}
test('a plain no is waited for, and goes by itself: for an hour nothing is called wrong, and nothing is lost', async () => {
  for (const call of ['push', 'pull']) {
    const { w, a, l, hear, fits, tries } = await refusing(call); a.put('two', { text: 'two' }); await l.now(); assert.deepEqual([l.status.state, a.sync.refused, a.sync.fault], ['waiting', true, null], call); assert.ok(a.sync.waiting);
    await hear(50 * 60_000); assert.deepEqual([l.status.state, a.sync.fault], ['waiting', null], call); assert.ok(tries() > 5 && tries() < 15, `${tries()}`);
    fits(); await hear(GAP.most); assert.deepEqual([l.status.state, a.sync.refused, a.sync.waiting], ['synced', false, 0], call); const n = w.fresh(); await n.sync.round(); assert.deepEqual(n.texts('two'), ['two']); l.stop();
  }
});
test('after an hour of it the no is called what it is, is still tried every quarter of an hour, and goes by itself all the same', async () => {
  const { w, a, l, hear, fits, tries } = await refusing('push'); a.put('two', { text: 'two' }); await l.now(); await hear(REFUSED.hour + GAP.most); assert.deepEqual([l.status.state, l.status.what, a.sync.fault], ['fault', 'refused', 'refused']);
  const had = tries(); await hear(2 * 3_600_000); assert.equal(tries() - had, 8); assert.equal(l.status.state, 'fault'); fits(); await hear(GAP.most); assert.deepEqual([l.status.state, a.sync.fault, a.sync.refused], ['synced', null, false]); const n = w.fresh(); await n.sync.round(); assert.deepEqual(n.texts('two'), ['two']); l.stop();
});
test('two refusals on two days are not an hour of them, also after the app was closed, and a clock that is set back starts anew', async () => {
  const w = new World(), a = w.devices[0], day = async (d: typeof a, ms: number) => { w.time += ms; const real = d.seat.call; d.seat.call = (async (c: Call, b: never) => (c === 'push' ? { no: 'bad' } : real.call(d.seat, c as never, b))) as never; await assert.rejects(d.sync.round(), Refused); d.seat.call = real; return d.sync.fault; };
  a.put('x', { text: 'x' }); assert.equal(await day(a, 0), null); const b = a.reopened(); assert.equal(await day(b, 86_400_000), null); assert.equal(await day(b, -7_200_000), null); assert.equal(await day(b, 60_000), null); await b.sync.round(); assert.equal(b.sync.refused, false);
});

test('over HTTP: one address per call, no ids in it, and every way of failing has its name', async () => {
  const w = new World(), seen: { url: string; init: RequestInit }[] = []; let status = 200, body: Uint8Array | null = null;
  const net: Net = { fetch: async (url, init) => {
    seen.push({ url: String(url), init: init! }); const call = String(url).split('/').pop() as Call;
    const h = new Headers(init!.headers), token = h.get('authorization')?.slice(7), out = body ?? encode(await w.server.handle(call, new Uint8Array(init!.body as Uint8Array), { token, proof: h.get('x-proof') ?? undefined }));
    return new Response(status === 200 ? new Uint8Array(out) : null, { status, headers: { 'retry-after': '90' } });
  } };
  const t = httpTransport('https://app.example', net), token = w.signIn([...w.space.rings.vault.ring!.members.keys()][0]);
  assert.deepEqual(await t.call('pull', { after: 0, max: 1 }, token), { head: 0, now: w.time, ring: w.space.rings.vault.ring!.n, rows: [] });
  assert.equal(seen[0].url, 'https://app.example/v1/pull'); assert.equal(seen[0].init.credentials, 'omit'); assert.equal(seen[0].init.method, 'POST');
  assert.deepEqual(await t.call('find', { name: rand(16) }), { no: 'unknown' }); assert.equal(new Headers(seen[1].init.headers).get('authorization'), null);
  // A call that writes carries a signature over its own bytes; one that reads does not.
  const as = { token, prove: (call: string, b: Uint8Array) => `${call} ${b.length}` }; assert.deepEqual(await t.call('silence', { dev: 1 }, as), { no: 'proof' }); const sent = seen[2].init;
  assert.equal(new Headers(sent.headers).get('x-proof'), `silence ${(sent.body as Uint8Array).length}`); await t.call('pull', { after: 0, max: 1 }, as); assert.equal(new Headers(seen[3].init.headers).get('x-proof'), null);
  status = 401; await assert.rejects(t.call('pull', { after: 0, max: 1 }, token), SignedOut);
  for (status of [429, 503]) await assert.rejects(t.call('pull', { after: 0, max: 1 }, token), (e) => e instanceof Resting && e.after === 90_000);
  status = 410; await assert.rejects(t.call('pull', { after: 0, max: 1 }, token), Outdated);
  status = 500; await assert.rejects(t.call('pull', { after: 0, max: 1 }, token), Offline);
  status = 200; body = new TextEncoder().encode('<html>Welcome to the hotel'); await assert.rejects(t.call('pull', { after: 0, max: 1 }, token), Offline);
  net.fetch = async () => { throw new TypeError('no network'); }; await assert.rejects(t.call('pull', { after: 0, max: 1 }, token), Offline);
});
test('a first request that the runtime ended is sent again by itself, three times at most, and nothing else is', async () => {
  const ends = (n: number, status = 502, headers = {}) => { const seen: Uint8Array[] = []; return { seen, t: httpTransport('https://app.example', { fetch: async (_, init) => { seen.push(new Uint8Array(init!.body as Uint8Array)); return seen.length <= n ? new Response(null, { status, headers }) : new Response(new Uint8Array(encode({ no: 'code' }))); } }) }; };
  const begin = { code: 'ABCDEFGHJK', ring: [], sealed: [] }, two = ends(2); assert.deepEqual(await two.t.call('begin', begin), { no: 'code' }); assert.equal(two.seen.length, 3); assert.deepEqual(two.seen[2], two.seen[0], 'the very same bytes');
  const three = ends(3, 503); await three.t.call('begin', begin); assert.equal(three.seen.length, 4); const four = ends(4); await assert.rejects(four.t.call('begin', begin), Offline); assert.equal(four.seen.length, 4);
  const rest = ends(9, 503, { 'retry-after': '60' }); await assert.rejects(rest.t.call('begin', begin), Resting); assert.equal(rest.seen.length, 1, 'whoever asks for a rest gets it');
  const push = ends(9); await assert.rejects(push.t.call('push', { items: [] }), Offline); assert.equal(push.seen.length, 1, 'later the loop waits longer each time');
});
test('a socket carries its token as the first message, never in the address, and a dead one is found out', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  class Fake { url: string; protocols: string[]; readyState = 1; sent: string[] = []; closed = false; onopen = () => {}; onclose = () => {}; onmessage = (_: { data: unknown }) => {}; constructor(url: string, protocols: string[]) { this.url = url; this.protocols = protocols; made.push(this); } send(x: string) { this.sent.push(x); } close() { this.closed = true; } }
  const made: Fake[] = [], heard: number[] = [], vault = new Uint8Array(32).fill(251), { token } = newSession(rand(32), vault); let ended = 0;
  const line = () => httpTransport('https://app.example', { fetch, WebSocket: Fake as never }).listen!(token, (l) => heard.push(l.head), () => { ended++; });
  const stop = line(), [a] = made; a.onopen(); assert.equal(a.url, 'wss://app.example/v1/live'); assert.deepEqual(a.protocols, ['vidura.1', b64(vault)]); assert.deepEqual(a.sent, [token]);
  a.onmessage({ data: new Uint8Array(encode({ head: 7 })).buffer }); a.onmessage({ data: new ArrayBuffer(3) }); assert.deepEqual(heard, [7]);
  t.mock.timers.tick(45_000); assert.equal(a.sent.at(-1), 'p'); a.onmessage({ data: 'p' }); t.mock.timers.tick(45_000); assert.equal(ended, 0);
  stop(); a.onclose(); assert.ok(a.closed); assert.equal(ended, 0, 'closed from here');
  line(); made[1].onclose(); assert.equal(ended, 1); line(); t.mock.timers.tick(90_000); assert.equal(ended, 2, 'nothing came back'); assert.ok(made[2].closed);
});

const sqlite = (fail: { now: boolean }) => {
  const db = new DatabaseSync(':memory:');
  return { db, all: <T>(sql: string, args: unknown[] = []) => db.prepare(sql).all(...args as never[]) as T[],
    transaction(list: Statement[]) { db.exec('BEGIN'); try { for (const x of list) db.prepare(x.sql).run(...(x.args ?? []) as never[]); if (fail.now) throw new Error('the disk is full'); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; } } };
};
test('the SQL store does what the memory store does, and the records move with it or not at all', async () => {
  const b = fc.uint8Array({ minLength: 1, maxLength: 6 });
  const write: fc.Arbitrary<Write> = fc.record({ slots: fc.dictionary(fc.constantFrom('a', 'b'), fc.option(b), { noNullPrototype: true }), took: fc.nat(3), pend: fc.array(b, { maxLength: 3 }), done: fc.nat(12), boxes: fc.array(b, { maxLength: 2 }).map((l) => l.map((box) => ({ n: 0, box }))) }, { requiredKeys: [] });
  await fc.assert(fc.property(fc.array(write, { maxLength: 12 }), (writes) => {
    const memory = new MemoryStore(), fail = { now: false }, db = sqlite(fail); db.db.exec('CREATE TABLE mine (s TEXT)'); const sql = sqlStore(db.all, (mine) => db.transaction([...mine, { sql: 'INSERT INTO mine VALUES (?)', args: ['a record'] }])); let n = 0;
    const state = (s: Store) => ({ a: s.slot('a'), b: s.slot('b'), pending: s.pending(), two: s.pending(2), boxes: s.boxes(), one: s.boxes(1), waiting: s.waiting() });
    for (const [i, w] of writes.entries()) {
      for (const x of w.boxes ?? []) x.n = ++n;
      const before = state(sql); fail.now = true; assert.throws(() => sql.write(w), /disk/); assert.deepEqual(state(sql), before); fail.now = false;
      memory.write(w); sql.write(w); assert.deepEqual(state(sql), state(memory)); assert.equal(db.all('SELECT * FROM mine').length, i + 2);
    }
  }), { numRuns: 200 });
});

test('a box and a part from a newer Vidura are kept shut, not guessed at', async () => {
  const box = { changes: [new Uint8Array([1, 2]), new Uint8Array()], forgets: true, fold: { upto: 3, face: 'a1' } }, b = await boxOut(box);
  assert.deepEqual(await boxIn(b), box); b[0] = 2; await assert.rejects(boxIn(b), TooNew);
  const part = { head: { face: 'a1', read: { 3: 9 } }, body: new Uint8Array([7]) }, p = await partOut(part); assert.deepEqual(await partIn(p), part); p[0] = 9; await assert.rejects(partIn(p), TooNew);
});

test('the server: which boxes to store', async () => {
  const box = (epoch: number, x = 0) => { const b = new Uint8Array(302).fill(x); b.set([1, 1, 0, 0, 0, epoch]); return b; }, item = async (n: number, epoch = 1, x = n) => ({ n, box: box(epoch, x), sum: await boxSum(box(epoch, x)) });
  const [one, two, three, other, old] = await Promise.all([item(1), item(2), item(3), item(2, 1, 9), item(3, 0)]), at2 = { lastN: 2, lastSum: two.sum };
  assert.deepEqual(takePush(undefined, 1, [one, two]), { from: 0 }); assert.deepEqual(takePush(at2, 1, [one, two, three]), { from: 2 });
  assert.deepEqual(takePush(at2, 1, [one, two]), { from: 2 }, 'all here already'); assert.deepEqual(takePush(at2, 5, [one, two]), { from: 2 }, 'even under an old key');
  assert.equal((takePush(at2, 1, [one]) as { no: string }).no, 'copy'); assert.equal((takePush(at2, 1, [other]) as { no: string }).no, 'copy');
  assert.deepEqual(takePush(undefined, 1, [two]), { no: 'gap', lastN: 0 }); assert.deepEqual(takePush(at2, 1, [old]), { no: 'old-key', lastN: 2, epoch: 1 });
  assert.deepEqual(takePush(undefined, 1, [one, three]), { no: 'bad' }); assert.deepEqual(takePush(at2, 1, [{ ...three, box: new Uint8Array(302) }]), { no: 'bad' });
  assert.equal(takeFold(5, 2, 4, 1, 0), null); assert.deepEqual(takeFold(5, 4, 4, 1, 0), { no: 'behind' }); assert.deepEqual(takeFold(5, 0, 6, 1, 0), { no: 'bad' }); assert.deepEqual(takeFold(5, 0, 5, 0, 0), { no: 'bad' });
});
test('a round that comes back after the end asks nothing of a store that may be closed, and says nothing more', async () => {
  for (const ends of ['well', 'badly']) {
    let come = () => {}, closed = false; const said: string[] = [], cable = new Promise<void>((ok, no) => { come = () => { if (ends === 'well') ok(); else no(new Offline('cut')); }; });
    const sync = { get waiting() { if (closed) throw new Error('the store is closed'); return 0; }, round: () => cable } as unknown as ConstructorParameters<typeof Loop>[0];
    const loop = new Loop(sync, () => true, (s) => { said.push(s.state); }), going = loop.now(); loop.stop(); closed = true; come(); await going; assert.deepEqual(said, ['working'], ends);
  }
});
