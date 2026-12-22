// A small world for the tests: one vault, several devices, a network that dies at any moment and clocks that are wrong.
// The keyring's history is made once, because wrapping keys is slow. Everything else is the real code: Sync, the locks, the server's decisions.
import { type Change, type Stamp, type Store as Core, type Thing, canon, packChange } from '@vidura/core';
import { type Bytes, Lock, type Ring, type Signed, add, apply, b64, create, holder, memberEntry, prove, remove } from '@vidura/crypto';
import { makeVaultId, newSession } from '@vidura/crypto/server';
import { boxIn, partIn } from '../src/format.ts';
import { decode } from '../src/cbor.ts';
import { MemoryServer, Space } from '../src/memory.ts';
import { type Merge, tagOf } from '../src/merge.ts';
import { type Call, type In, type No, Offline, type Out, SignedOut } from '../src/protocol.ts';
import { type Access, Sync } from '../src/sync.ts';
import { Disk } from './disk.ts';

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
  return { locks, changes, ids, start, holderOf: (i: number) => (i ? any : h) };
})();
export const LAST_KEY = history.locks.length - 1 - history.start;

/** A device's way in, with the ring's history at hand instead of worked out. */
class Seat implements Access {
  me: number; ringN: number; token = ''; readonly w: World; vault: Bytes;
  constructor(w: World, me: number, ringN: number) { this.w = w; this.me = me; this.ringN = ringN; this.vault = w.vault; }
  get dev(): number { return this.lock.ring.joined.get(history.ids[this.me])!; }
  get lock(): Lock { return history.locks[this.ringN]; }
  /** The ring's history holds more devices than a story does. Here those count that have been in it. */
  get asGuest(): Map<string, string> { return new Map(this.w.came.map((i) => [tagOf(this.lock.ring.joined.get(history.ids[i])!), this.w.proven.get(i) ?? ''])); }
  get proof(): string | undefined { return this.w.proven.get(this.me); }
  others(): number[] { return [...this.w.inside].filter((i) => i !== this.me).map((i) => this.lock.ring.joined.get(history.ids[i])!); }
  async call<K extends Call>(call: K, body: In<K>): Promise<Out<K> | No> {
    if (!this.token) this.token = this.w.signIn(history.ids[this.me]);
    const { token } = this, h = history.holderOf(this.me); return this.w.net.call(call, body, { token, prove: (c, b) => prove(h, token, c, b) });
  }
  async follow(n: number): Promise<void> { if (n > this.ringN) await this.refresh(); }
  async refresh(): Promise<void> { const r = await this.call('ring', { which: 'vault', after: this.ringN }) as { changes: Signed[] }; this.ringN += r.changes.length; }
  async renew(): Promise<void> { this.me = this.w.nextSpare++; this.token = ''; this.w.renewed++; }
}

export class Device {
  readonly w: World; readonly seat: Seat; readonly sync: Sync; readonly disk: Disk; readonly core: Core; readonly merge: Merge; skew = 0; early = 0; heardEarly = () => {};
  constructor(w: World, seat: Seat, disk = new Disk(), skew = 0) {
    this.w = w; this.seat = seat; this.disk = disk; this.skew = skew;
    ({ core: this.core, merge: this.merge } = disk.open(tagOf(seat.dev), () => this.sync.now(), w.partSize));
    this.sync = new Sync({ store: disk, merge: this.merge, account: seat, now: () => w.time + this.skew, onEarly: () => { this.early++; this.heardEarly(); } });
    // A difference heals by itself, so whoever looks only at the end would miss a false alarm on the way. Every state that reaches the disk is looked at.
    const write = disk.write.bind(disk); disk.write = (x) => { const m = x.slots?.sync; if (m && (decode(m) as { differs: boolean }).differs) w.differed++; write(x); };
  }
  /** The app is closed, and opened again with what the disk has. */
  reopened(): Device { return new Device(this.w, this.seat, this.disk, this.skew); }
  sent(c: Change): Change { if (c.at) this.sync.add([{ at: c.at, change: packChange(c) }], !!c.forget); return c; }
  /** Write fields of one note, made if need be. */
  put(id: string, fields: Partial<Thing>): Change { return this.sent(this.core.commit('me', [{ ...(this.core.find(id) ?? { id, role: 'note', name: `${id}, as ${this.core.device} named it`, by: 'me', via: 'said' }), ...fields }])); }
  forget(id: string): Change { return this.sent(this.core.forget(id, 'me')); }
  undo(at: Stamp): Change { return this.sent(this.core.undo(at, 'me').change); }
  /** The words on a note that nobody has replaced, by the stamp each was written under. */
  words(id: string, f = 'text'): Record<Stamp, unknown> { const top = this.core.regs.get(id)?.[f]; return top?.at ? Object.fromEntries([[top.at, (this.core.recs.get(id) as unknown as Record<string, unknown>)[f]], ...this.core.versions(id, f).map((v) => [v.at, v.v])]) : {}; }
  texts(id: string): unknown[] { return Object.values(this.words(id)); }
  /** Run something on a network that dies at call number `at`, before or after the server has acted on it. */
  async on(cut: Cut | null, what: (s: Sync) => Promise<unknown>): Promise<void> {
    this.w.cut = cut ? { ...cut } : null;
    try { await what(this.sync); } catch (e) { if (!(e instanceof Offline)) throw e; } finally { this.w.cut = null; }
  }
}
export interface Cut { at: number; after: boolean }

export class World {
  time = 1_797_000_000_000; server = new MemoryServer(() => this.time); space = new Space(); vault: Bytes; cut: Cut | null = null; nextSpare = 3; renewed = 0; /** How often a device said that it differs from another. */ differed = 0;
  sent: { call: Call; bytes: Bytes }[] = [];
  net = this.server.transport((call, bytes, after) => {
    if (!after) this.sent.push({ call, bytes });
    if (this.cut && this.cut.after === after && this.cut.at-- <= 0) throw new Offline('cut');
  });
  /** Those who came in with an account alone. */ came: number[] = []; proven = new Map<number, string>();
  devices: Device[]; readonly partSize: number; readonly inside = new Set<number>();
  /** partSize 1: every record in a part of its own. */
  constructor(partSize = 1) {
    this.partSize = partSize;
    this.setKey(0); this.vault = makeVaultId(this.server.secret, history.locks[0].ring.ring);
    this.server.spaces.set(b64(this.vault), this.space);
    this.devices = [0, 1, 2].map((i) => this.join(i));
  }
  key = 0;
  setKey(k: number): void { this.key = k; const n = history.start + k; this.space.rings.vault = { ring: history.locks[n].ring, changes: history.changes.slice(0, n + 1) }; }
  rekey(): void { if (this.key < LAST_KEY) this.setKey(this.key + 1); }
  signIn(member: string): string {
    if (!this.space.rings.vault.ring!.members.has(member)) throw new SignedOut('removed');
    const s = newSession(this.server.secret, this.vault); this.space.sessions.set(b64(s.keep), { member, since: Infinity }); return s.token;
  }
  join(i: number, disk?: Disk): Device { this.inside.add(i); return new Device(this, new Seat(this, i, history.start), disk); }
  /** A brand-new device, which sees only what the server has. */
  fresh(): Device { return this.join(this.nextSpare++); }
  /** Everyone sends and reads until nothing moves. */
  async settle(): Promise<void> { for (let i = 0; i < 3; i++) for (const d of this.devices) { await d.sync.push(); await d.sync.pull(); } }
  /** Everything the server holds, opened with the newest key: what a thief with every key would find. */
  async everything(): Promise<string> {
    const lock = history.locks[history.start + this.key], out: Bytes[] = [];
    for (const r of this.space.log) out.push(...(await boxIn(lock.open({ at: 'box', dev: r.dev, n: r.n }, r.box))).changes);
    for (const s of this.space.snaps) for (const [i, b] of s.boxes) out.push((await partIn(lock.open({ at: 'part', upto: s.upto, i, parts: s.parts }, b))).body);
    return out.map((b) => new TextDecoder().decode(b)).join('\n');
  }
}
/** Everything a device knows: each field, who wrote it, every version of a person's words, what is out of sight and what is forgotten.
 *  Written out in full here, and not through face(), which is itself under test. */
export function all(core: Core): string {
  const recs = [...core.regs].map(([id, g]) => [id, core.recs.get(id), Object.entries(g).filter(([, r]) => r.at).map(([f, r]) => [f, r.at, r.src, r.more ?? []]).sort()]);
  return canon([recs.filter((r) => (r[2] as unknown[]).length).sort(), [...core.forgotten].sort()]);
}
