// A small world for the tests: one vault, several devices, a network that dies at any moment and clocks that are wrong.
// The keyring's history is made once, because wrapping keys is slow. Everything else is the real code: Sync, the locks, the server's decisions.
import { type Bytes, Lock, type Ring, type Signed, add, apply, b64, create, holder, memberEntry, remove } from '@vidura/crypto';
import { makeVaultId, newSession } from '@vidura/crypto/server';
import { MemoryServer, Space } from '../src/memory.ts';
import type { Change, Op, Rec, Stamp } from '../src/merge.ts';
import { type Call, type In, type No, Offline, type Out, SignedOut } from '../src/protocol.ts';
import { MemoryStore, type Store } from '../src/store.ts';
import { type Access, Sync } from '../src/sync.ts';

const SPARES = 14, REKEYS = 5;
/** Member 0 to 13 are devices. Every later step takes one other holder out, which changes the key. */
const history = await (async () => {
  const h = await holder(), g = await create(h), locks = [new Lock(g.state, g.key)], changes: Signed[] = [g.op], ids = [g.me], extra: string[] = [];
  let s: Ring = g.state, key = g.key;
  const put = (o: Signed) => { s = apply(s, o); changes.push(o); locks.push(new Lock(s, key)); };
  const any = await holder();
  for (let i = 1; i < SPARES + REKEYS; i++) { const m = memberEntry(s.ring, any, 'device'); put(await add(s, h, g.me, key, m)); (i < SPARES ? ids : extra).push(m.id); }
  const start = locks.length - 1;
  for (const id of extra) { const r = await remove(s, h, g.me, key, [id]); key = r.key; put(r.op); }
  return { locks, changes, ids, start };
})();
export const LAST_KEY = history.locks.length - 1 - history.start;

/** A device's way in, with the ring's history at hand instead of worked out. */
class Seat implements Access {
  me: number; ringN: number; token = ''; readonly w: World; vault: Bytes;
  constructor(w: World, me: number, ringN: number) { this.w = w; this.me = me; this.ringN = ringN; this.vault = w.vault; }
  get dev(): number { return this.lock.ring.joined.get(history.ids[this.me])!; }
  get lock(): Lock { return history.locks[this.ringN]; }
  async call<K extends Call>(call: K, body: In<K>): Promise<Out<K> | No> {
    if (!this.token) this.token = this.w.signIn(history.ids[this.me]);
    return this.w.net.call(call, body, this.token);
  }
  async follow(n: number): Promise<void> { if (n > this.ringN) await this.refresh(); }
  async refresh(): Promise<void> { const r = await this.call('ring', { which: 'vault', after: this.ringN }) as { changes: Signed[] }; this.ringN += r.changes.length; }
  async renew(): Promise<void> { this.me = this.w.nextSpare++; this.token = ''; this.w.renewed++; }
}

export class Device {
  readonly w: World; readonly seat: Seat; readonly sync: Sync; store: Store; skew = 0; early = 0;
  constructor(w: World, seat: Seat, store: Store) {
    this.w = w; this.seat = seat; this.store = store;
    this.sync = new Sync({ store, account: seat, now: () => w.time + this.skew, partText: 120, early: (id) => id === 'r1', onEarly: () => { this.early++; } });
  }
  rec(id: string): Rec | undefined { return this.store.rec(id); }
  do(ops: Op[], x?: unknown): Change { return this.sync.do(ops, x); }
  words(r: string): Record<Stamp, unknown> { return this.rec(r)?.keep.body ?? {}; }
  /** Run something on a network that dies at call number `at`, before or after the server has acted on it. */
  async on(cut: Cut | null, what: (s: Sync) => Promise<unknown>): Promise<void> {
    this.w.cut = cut ? { ...cut } : null;
    try { await what(this.sync); } catch (e) { if (!(e instanceof Offline)) throw e; } finally { this.w.cut = null; }
  }
}
export interface Cut { at: number; after: boolean }

export class World {
  time = 1_797_000_000_000; server = new MemoryServer(() => this.time); space = new Space(); vault: Bytes; cut: Cut | null = null; nextSpare = 3; renewed = 0;
  sent: { call: Call; bytes: Bytes }[] = [];
  net = this.server.transport((call, bytes, after) => {
    if (!after) this.sent.push({ call, bytes });
    if (this.cut && this.cut.after === after && this.cut.at-- <= 0) throw new Offline('cut');
  });
  devices: Device[];
  readonly makeStore: () => Store;
  constructor(makeStore: () => Store = () => new MemoryStore()) {
    this.makeStore = makeStore;
    this.setKey(0); this.vault = makeVaultId(this.server.secret, history.locks[0].ring.ring);
    this.server.spaces.set(b64(this.vault), this.space);
    this.devices = [0, 1, 2].map((i) => this.join(i));
  }
  key = 0;
  setKey(k: number): void { this.key = k; const n = history.start + k; this.space.rings.vault = { ring: history.locks[n].ring, changes: history.changes.slice(0, n + 1) }; }
  rekey(): void { if (this.key < LAST_KEY) this.setKey(this.key + 1); }
  signIn(member: string): string {
    if (!this.space.rings.vault.ring!.members.has(member)) throw new SignedOut('removed');
    const s = newSession(this.vault); this.space.sessions.set(b64(s.keep), { member, until: Infinity }); return s.token;
  }
  join(i: number, store = this.makeStore()): Device { return new Device(this, new Seat(this, i, history.start), store); }
  /** A brand-new device, which sees only what the server has. */
  fresh(): Device { return this.join(this.nextSpare++); }
  /** Everyone sends and reads until nothing moves. */
  async settle(): Promise<void> { for (let i = 0; i < 3; i++) for (const d of this.devices) { await d.sync.push(); await d.sync.pull(); } }
  /** Everything the server holds, opened with the newest key: what a thief with every key would find. */
  async everything(): Promise<string> {
    const { boxIn, partIn } = await import('../src/format.ts'), lock = history.locks[history.start + this.key], out: unknown[] = [];
    for (const r of this.space.log) out.push(await boxIn(lock.open({ at: 'box', dev: r.dev, n: r.n }, r.box)));
    for (const s of this.space.snaps) for (const [i, b] of s.boxes) out.push(await partIn(lock.open({ at: 'part', upto: s.upto, i, parts: s.parts }, b)));
    return JSON.stringify(out);
  }
}
/** The same records, whatever order they were built in. Checked in full here, and not through the checksum, which is itself under test. */
export function face(d: Store | Map<string, Rec>): string {
  const sort = (v: unknown): unknown => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).filter(([, x]) => !(x && typeof x === 'object' && !Array.isArray(x) && !Object.keys(x).length)).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => [k, sort(x)])) : v;
  return JSON.stringify([...(d instanceof Map ? d : d.recs())].sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, r]) => [k, sort(r)]));
}
