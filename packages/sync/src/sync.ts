// One device's side of the vault: take in what others wrote, send what was written here, fold the log when it is long.
// Nothing here runs on a timer (see loop.ts) and nothing here knows what a record means.
import { NewerKey, RingError, TooNew, equal } from '@vidura/crypto';
import type { Account } from './account.ts';
import { decode, encode } from './cbor.ts';
import { type Box, type Fold, type Part, type PartHead, boxIn, boxOut, changeBytes, partIn, partOut, readChange, recBytes } from './format.ts';
import { type Change, type Op, type Rec, type Stamp, type Sum, alike, join, merge, minus, plus, rename, stampOf, sumOf, tagOf, tick, timeOf } from './merge.ts';
import { LIMITS, type Row, type Snap, isNo } from './protocol.ts';
import type { Sent, Store, Write } from './store.ts';

/** Something does not add up. Sync stops, nothing is deleted, and the app can say so. Kept until `retry`. */
export class Fault extends Error {
  readonly what: What;
  constructor(what: What) { super(what); this.what = what; }
}
export type What =
  | 'withheld'      // the server left out a box, or handed them over in the wrong order
  | 'broken'        // a box does not open: changed, or put in another's place
  | 'rolled-back'   // the server knows less than it did
  | 'ring'          // the list of devices does not follow from the one we know
  | 'refused';      // the server says a request of ours breaks a rule
/** The vault has gone: "Forget everything" was said on another device. */
export class Forgotten extends Error {}
/** The vault is full. Reading still works. */
export class Full extends Error {}
/** One change is too large to send. Files go through sendFile. */
export class TooBig extends Error {}

interface Meta {
  dev: number;                          // the number I write under
  n: number;                            // boxes made
  t: number;                            // the clock: later than any stamp written or read
  skew: number;                         // server time minus mine, in ms
  acked: Stamp;                         // my newest stamp that the server has
  last: Stamp;                          // my newest stamp that is in a box
  cursor: number;                       // the newest row taken in
  epoch: number;                        // the newest key epoch seen in the log. It never goes back
  seen: Record<string, Stamp>;          // per device, the newest stamp taken in
  read: Record<string, number>;         // per device, the number of the last box taken in
  sum: Sum; sums: [seq: number, sum: Sum][];
  folded: number; since: number;        // where the last snapshot ends, and how many bytes came after it
  forget: { at: number; mine: boolean; seq: number } | null;    // something was forgotten and its bytes are still in the log
  mark: Fold | null;                    // I folded, and have not told the others yet
  /** Half-way through a snapshot. `over`: versions replaced here meanwhile, which later parts must not bring back. */
  joining: { id: number; next: number; head: PartHead | null; sum: Sum; count: number; over: Stamp[] } | null;
  /** After the same boxes, this device and another hold different records: a mistake of ours. Sync goes on, because stopping would
   *  only lose more, but this device no longer folds, so it can never make its version the only one. */
  differs: boolean;
  fault: What | null;
}
const NEW: Meta = {
  dev: 0, n: 0, t: 0, skew: 0, acked: '', last: '', cursor: 0, epoch: 0, seen: {}, read: {}, sum: [0, 0], sums: [], folded: 0, since: 0,
  forget: null, mark: null, joining: null, differs: false, fault: null,
};

/** When to fold, and how much to put in one box and one part (before squeezing). */
export const FOLD = { boxes: 1000, bytes: 2_000_000, mine: 10 * 60_000, others: 86_400_000 } as const;
const BOX_TEXT = 256_000, PART_TEXT = 700_000, CHANGE_MAX = 1_000_000, SUMS = 64, MARGIN = 5_000, AT_ONCE = 5_000;

/** What Sync needs of an account: its number, the key, and a way to the server. */
export type Access = Pick<Account, 'dev' | 'vault' | 'lock' | 'call' | 'follow' | 'refresh' | 'renew'>;

export interface Options {
  store: Store; account: Access;
  /** Wall clock in milliseconds. May be wrong: see tick(). */
  now: () => number;
  /** True for records today's screen needs. They go in part 0, so that a new phone can draw its Day before the rest arrives. */
  early?: (id: string, rec: Rec) => boolean;
  /** A new device has part 0. */
  onEarly?: () => void;
  /** Something was written here and waits to be sent. */
  onWork?: () => void;
  /** For tests: smaller parts. */
  partText?: number;
}

/** Changes being taken in, held apart until they are written in one step. */
class Draft {
  meta: Meta; recs = new Map<string, Rec>(); applied: Change[] = [];
  readonly store: Store;
  constructor(store: Store, meta: Meta) { this.store = store; this.meta = structuredClone(meta); }
  rec(id: string): Rec | undefined { return this.recs.get(id) ?? this.store.rec(id); }
  put(id: string, r: Rec): void {
    const old = this.rec(id);
    if (old === r) return;
    if (old) this.meta.sum = minus(this.meta.sum, sumOf(id, old));
    this.meta.sum = plus(this.meta.sum, sumOf(id, r));
    this.recs.set(id, r);
  }
  apply(c: Change): void {
    const m = this.meta, tag = c.s.slice(11);
    if (c.s <= (m.seen[tag] ?? '')) return;          // known: a retry, our own echo, or already inside a snapshot
    m.seen[tag] = c.s; m.t = Math.max(m.t, timeOf(c.s));
    for (const op of c.ops) {
      this.put(op.r, merge(this.rec(op.r), c.s, op));
      if (op.k === 'keep' && m.joining) m.joining.over.push(...op.over);
    }
    this.applied.push(c);
  }
  write(more: Write = {}): Meta {
    this.store.write({ ...more, slots: { ...more.slots, sync: encode(this.meta) }, recs: [...this.recs], ...(this.applied.length ? { applied: this.applied } : {}) });
    return this.meta;
  }
}
const forgets = (c: Change) => c.ops.some((o) => o.k === 'forget');

export class Sync {
  #o: Options; #meta: Meta; #ready: Promise<void> | null = null;
  constructor(o: Options) {
    this.#o = o;
    const kept = o.store.slot('sync');
    this.#meta = kept ? decode(kept) as Meta : { ...structuredClone(NEW), dev: o.account.dev };
  }
  get #store(): Store { return this.#o.store; }
  get #account(): Access { return this.#o.account; }
  #draft(): Draft { return new Draft(this.#store, this.#meta); }

  /** Write one change here. It is on this device when this returns, and is sent later. Works offline, and before there is a vault. */
  do(ops: Op[], x?: unknown): Change {
    const d = this.#draft(), m = d.meta;
    m.t = tick(m.t, this.#o.now() + m.skew);
    // Through bytes and back, so that this device holds exactly what the others will read.
    const bytes = changeBytes({ s: stampOf(m.t, m.dev), ops, ...(x === undefined ? {} : { x }) }), c = readChange(bytes);
    if (bytes.length > CHANGE_MAX) throw new TooBig('one change is too large');
    d.apply(c);
    if (forgets(c)) m.forget = { at: this.#o.now(), mine: true, seq: 0 };
    this.#meta = d.write({ pend: [c] });
    this.#o.onWork?.();
    return c;
  }

  /** Changes and boxes the server does not have yet. */
  get waiting(): number { return this.#store.waiting(); }
  get fault(): What | null { return this.#meta.fault; }
  /** This device disagrees with another about the records. Worth telling us about, if the person agrees. */
  get differs(): boolean { return this.#meta.differs; }
  /** This device's records, as one number. Two devices that have read the same rows and have nothing waiting agree on it. */
  get sum(): string { return this.#meta.sum.map((x) => x.toString(16).padStart(8, '0')).join(''); }
  get cursor(): number { return this.#meta.cursor; }
  /** Has the first download finished? Until then only what `early` chose is sure to be here. */
  get whole(): boolean { return !this.#meta.joining; }

  /** Everything there is to do, once: take in, send, take in what arrived meanwhile, fold if it is time. */
  async round(): Promise<void> {
    if (!this.#account.vault) return;
    if (this.#meta.fault) throw new Fault(this.#meta.fault);
    try {
      await this.settle();
      let head = await this.pull();
      if (this.waiting || this.#meta.mark) { await this.push(); head = await this.pull(); }
      if (head === this.#meta.cursor && this.foldDue() && (await this.fold())) { await this.push(); await this.pull(); }
      await this.#dropFiles();
    } catch (e) {
      const what = e instanceof Fault ? e.what : e instanceof RingError ? 'ring' as const : null;
      if (!what) throw e;
      this.#save({ fault: what });
      throw e instanceof Fault ? e : new Fault(what);
    }
  }
  /** The person asked to try again, or an update is supposed to have fixed it. */
  retry(): void { this.#save({ fault: null, differs: false }); }
  /** Stored first, believed second. If storage fails, this device goes on as if nothing had happened, which is true. */
  #save(change: Partial<Meta>, more: Write = {}): void {
    const next = { ...this.#meta, ...change };
    this.#store.write({ ...more, slots: { sync: encode(next) } });
    this.#meta = next;
  }

  /** If this device was given a new number (it joined another vault, or was a copy), its unsent work moves under it. */
  settle(): Promise<void> {
    this.#ready ??= this.#renumber().finally(() => { this.#ready = null; });
    return this.#ready;
  }
  async #renumber(): Promise<void> {
    const dev = this.#account.dev;
    if (dev === this.#meta.dev) return;
    const boxed: Change[] = [];
    for (const b of this.#store.boxes()) boxed.push(...(await this.#open(b.n, this.#meta.dev, b.box)).changes);
    // From here on nothing waits, so nothing can be written in between.
    const pending = this.#store.pending(), mine = [...boxed, ...pending], d = this.#draft(), m = d.meta, old = tagOf(m.dev);
    const to = new Map<Stamp, Stamp>(mine.map((c) => [c.s, c.s.slice(0, 11) + tagOf(dev)])), n = (s: Stamp) => to.get(s) ?? s;
    for (const id of new Set(mine.flatMap((c) => c.ops.map((o) => o.r)))) { const r = d.rec(id); if (r) d.put(id, rename(r, to)); }
    const again = mine.map((c): Change => ({ ...c, s: n(c.s), ops: c.ops.map((o) => o.k === 'keep' ? { ...o, over: o.over.map(n) } : o) }));
    if (m.acked) m.seen[old] = m.acked; else delete m.seen[old];
    if (again.length) m.seen[tagOf(dev)] = again[again.length - 1].s;
    if (m.joining) m.joining.over = m.joining.over.map(n);
    Object.assign(m, { dev, n: 0, acked: '', last: '' });
    this.#meta = d.write({ took: pending.length, pend: again, done: Number.MAX_SAFE_INTEGER, renamed: to });
  }

  // ---- sending ----

  /** Everything written since the last box goes into a new one: about two seconds of work, or as much as fits. */
  async #box(): Promise<void> {
    for (;;) {
      const all = this.#store.pending(AT_ONCE), mark = this.#meta.mark, changes: Change[] = [];
      if (!all.length && !mark) return;
      for (let size = 0; changes.length < all.length && size < BOX_TEXT;) { size += changeBytes(all[changes.length]).length; changes.push(all[changes.length]); }
      const n = this.#meta.n + 1, last = changes.at(-1)?.s ?? this.#meta.last;
      const box = await this.#seal(n, { changes, ...(mark ? { fold: mark } : {}) });
      this.#save({ n, last, mark: null }, { took: changes.length, boxes: [{ n, box, last }] });
    }
  }
  async #seal(n: number, b: Box) { const plain = await boxOut(b); return this.#account.lock.seal({ at: 'box', dev: this.#meta.dev, n }, plain); }
  async #open(n: number, dev: number, box: Uint8Array): Promise<Box> { return boxIn(this.#account.lock.open({ at: 'box', dev, n }, box)); }

  async push(): Promise<void> {
    await this.settle(); await this.#box();
    for (let tries = 0; ;) {
      const items: Sent[] = []; let size = 0;
      for (const b of this.#store.boxes(LIMITS.push)) { size += b.box.length; if (size > LIMITS.body - 100_000) break; items.push(b); }
      if (!items.length) return;
      const r = await this.#account.call('push', { items: items.map(({ n, box }) => ({ n, box })) });
      if (!isNo(r)) { this.#acked(items); this.#clock(r.now); await this.#account.follow(r.ring); tries = 0; continue; }
      if (++tries > 5) throw new Fault('refused');
      if (r.no === 'old-key') await this.#relock(r.lastN ?? 0);
      else if (r.no === 'copy') { await this.#account.renew(); await this.settle(); await this.#box(); }
      else if (r.no === 'full') throw new Full('the vault is full');
      else if (r.no === 'unknown') throw new Forgotten('the vault has gone');
      else throw new Fault(r.no === 'gap' ? 'rolled-back' : 'refused');
    }
  }
  #acked(boxes: Sent[]): void {
    const b = boxes[boxes.length - 1];
    this.#save({ acked: b.last }, { done: b.n });
  }
  /** The key changed. What arrived under the old one is dropped here, and the rest is locked again under the new one, with the same numbers. */
  async #relock(lastN: number): Promise<void> {
    await this.#account.refresh();
    const all = this.#store.boxes(), here = all.filter((b) => b.n <= lastN), again: Sent[] = [];
    for (const b of all.slice(here.length)) again.push({ ...b, box: await this.#seal(b.n, await this.#open(b.n, this.#meta.dev, b.box)) });
    this.#save({ acked: here.at(-1)?.last ?? this.#meta.acked }, { done: Number.MAX_SAFE_INTEGER, boxes: again });
  }
  #clock(server: number): void {
    const skew = Math.round(server - this.#o.now());
    if (Math.abs(skew - this.#meta.skew) > MARGIN) this.#save({ skew: Math.abs(skew) > MARGIN ? skew : 0 });
  }

  // ---- taking in ----

  /** Read to the end of the log. Gives back where that is. */
  async pull(): Promise<number> {
    await this.settle();
    for (;;) {
      const { cursor } = this.#meta, r = await this.#account.call('pull', { after: cursor, max: LIMITS.pull });
      if (isNo(r)) { if (r.no === 'unknown') throw new Forgotten('the vault has gone'); throw new Fault('refused'); }
      if (r.head < cursor) throw new Fault('rolled-back');
      this.#clock(r.now); await this.#account.follow(r.ring);
      if (r.snap) { if (r.snap.upto <= cursor) throw new Fault('withheld'); await this.#join(r.snap); continue; }
      if (r.rows.length) await this.#take(r.rows);
      if (this.#meta.cursor >= r.head) return r.head;
      if (!r.rows.length) throw new Fault('withheld');
    }
  }

  async #newer<T>(open: () => Promise<T>): Promise<T> {
    try { return await open(); } catch (e) {
      if (!(e instanceof NewerKey)) throw e instanceof TooNew ? e : new Fault('broken');
      await this.#account.refresh();
      try { return await open(); } catch { throw new Fault('broken'); }
    }
  }

  async #take(rows: Row[]): Promise<void> {
    const opened: Box[] = [], own = rows.some((r) => r.dev === this.#meta.dev) ? this.#store.boxes() : []; let copied = false;
    for (const r of rows) {
      const sent = r.dev === this.#meta.dev ? own.find((b) => b.n === r.n) : undefined;
      // A box under my number that I did not make: this device is a copy, or an old backup of one.
      if (r.dev === this.#meta.dev && (sent ? !equal(sent.box, r.box) : r.n > this.#meta.n)) { copied = true; break; }
      opened.push(await this.#newer(() => this.#open(r.n, r.dev, r.box)));
    }
    const d = this.#draft(), m = d.meta; let done = 0, waiting = this.#store.waiting();
    for (const [i, b] of opened.entries()) {
      const r = rows[i], epoch = this.#epoch(r.box);
      if (r.seq !== m.cursor + 1 || r.n !== (m.read[r.dev] ?? 0) + 1 || epoch < m.epoch) throw new Fault('withheld');
      for (const c of b.changes) d.apply(c);
      m.cursor = r.seq; m.read[r.dev] = r.n; m.epoch = epoch; m.since += r.box.length;
      const mine = r.dev === m.dev ? own.find((x) => x.n === r.n) : undefined;
      if (mine) { done = r.n; m.acked = mine.last; waiting--; }   // our answer was lost, but the box arrived
      if (b.changes.some(forgets)) m.forget = { at: m.forget?.at ?? this.#o.now(), mine: m.forget?.mine ?? false, seq: r.seq };
      if (b.fold) {
        const at = m.sums.find(([seq]) => seq === b.fold!.upto);
        if (at && !alike(at[1], b.fold.sum)) m.differs = true;
        Object.assign(m, this.#folded(m, b.fold.upto));
      }
      // Only now do these records come from the log and nothing else, so only now can they be compared.
      if (!waiting && !m.mark && (m.read[m.dev] ?? 0) === m.n) m.sums = [...m.sums.slice(1 - SUMS), [r.seq, m.sum]];
    }
    if (opened.length) this.#meta = d.write(done ? { done } : {});
    if (copied) { await this.#account.renew(); await this.settle(); }
  }
  #epoch(box: Uint8Array): number { return new DataView(box.buffer, box.byteOffset).getUint32(2); }
  /** What a snapshot up to `upto` settles. */
  #folded(m: Meta, upto: number): Pick<Meta, 'folded' | 'since' | 'forget'> {
    return { ...(upto > m.folded ? { folded: upto, since: 0 } : { folded: m.folded, since: m.since }), forget: m.forget?.seq && m.forget.seq <= upto ? null : m.forget };
  }

  /** Merge a snapshot into what is here. It never replaces: unsent work stays. Picks up where it stopped if the connection drops. */
  async #join(snap: Snap): Promise<void> {
    if (this.#meta.joining?.id !== snap.id)
      this.#meta = { ...this.#meta, joining: { id: snap.id, next: 0, head: null, sum: [0, 0], count: 0, over: this.#meta.joining?.over ?? [] } };
    while (this.#meta.joining!.next < snap.parts) {
      const i = this.#meta.joining!.next, r = await this.#account.call('part', { snap: snap.id, i });
      if (isNo(r)) { if (r.no === 'gone') return; throw new Fault('refused'); }      // replaced meanwhile: the next pull says by what
      const p = await this.#newer(() => this.#openPart(snap, i, r.box)), d = this.#draft(), m = d.meta, j = m.joining!;
      if (p.head) { j.head = p.head; m.t = Math.max(m.t, p.head.t); }
      if (!j.head || this.#epoch(r.box) < m.epoch) throw new Fault('withheld');
      const theirs = j.head.seen, over = new Set(j.over);
      for (const [id, rec] of p.recs) {
        j.sum = plus(j.sum, sumOf(id, rec)); j.count++;
        d.put(id, join(d.rec(id), rec, (s) => over.has(s) || s <= (m.seen[s.slice(11)] ?? ''), (s) => s <= (theirs[s.slice(11)] ?? '')));
      }
      j.next++; m.epoch = this.#epoch(r.box);
      this.#meta = d.write();
      if (i === 0 && snap.parts > 1) this.#o.onEarly?.();
    }
    const d = this.#draft(), m = d.meta, { head, sum, count } = m.joining!;
    if (!alike(sum, head!.sum) || count !== head!.count) m.differs = true;
    for (const [k, s] of Object.entries(head!.seen)) if (s > (m.seen[k] ?? '')) m.seen[k] = s;
    for (const [k, n] of Object.entries(head!.read)) m.read[k] = Math.max(n, m.read[k] ?? 0);
    m.cursor = snap.upto; m.joining = null; Object.assign(m, this.#folded(m, snap.upto));
    const clean = !this.waiting && !m.mark && (m.read[m.dev] ?? 0) === m.n;
    if (clean) {
      m.forget = null;
      if (!alike(m.sum, head!.sum)) m.differs = true;
      m.sums = [[m.cursor, m.sum]];
    }
    this.#meta = d.write();
  }
  async #openPart(snap: Snap, i: number, box: Uint8Array): Promise<Part> { return partIn(this.#account.lock.open({ at: 'part', upto: snap.upto, i, parts: snap.parts }, box)); }

  // ---- folding: the only step that deletes ----

  foldDue(): boolean {
    const { cursor, folded, since, forget } = this.#meta, waited = forget ? this.#o.now() - forget.at : 0;
    return cursor - folded > FOLD.boxes || since > FOLD.bytes || (!!forget && waited >= (forget.mine ? FOLD.mine : FOLD.others));
  }
  /**
   * Write all records as a snapshot, which replaces the log up to here. This is also what makes a forgotten thing's bytes go.
   * Only when nothing of mine is waiting and I have read back all I sent, so that the snapshot is the log and nothing else.
   */
  async fold(): Promise<boolean> {
    const m = this.#meta, limit = this.#o.partText ?? PART_TEXT;
    if (m.differs || m.joining || m.mark || this.waiting || (m.read[m.dev] ?? 0) !== m.n || m.cursor <= m.folded) return false;
    // All records are read in one go, before the first wait, so that nothing written meanwhile can be half inside.
    const first: Part['recs'] = [], rest: Part['recs'] = []; let sum: Sum = [0, 0];
    for (const [id, r] of this.#store.recs()) { (this.#o.early?.(id, r) ? first : rest).push([id, r]); sum = plus(sum, sumOf(id, r)); }
    if (!alike(sum, m.sum)) { this.#save({ differs: true }); return false; }   // what is stored is not what we took in: never fold that
    const head: PartHead = { t: m.t, seen: m.seen, read: m.read, sum, count: first.length + rest.length }, parts: Part[] = [{ head, recs: [] }];
    let size = 0;
    for (const group of [first, rest]) {
      for (const r of group) {
        const b = recBytes(...r).length;
        if (size && size + b > limit) { parts.push({ recs: [] }); size = 0; }
        parts[parts.length - 1].recs.push(r); size += b;
      }
      if (group === first && first.length && rest.length) { parts.push({ recs: [] }); size = 0; }
    }
    const { cursor: upto } = m, lock = this.#account.lock, start = await this.#account.call('foldStart', { upto, parts: parts.length });
    if (isNo(start)) {
      if (start.no === 'behind') this.#save(this.#folded(this.#meta, upto));   // someone was first, or our answer was lost
      return false;
    }
    for (const [i, p] of parts.entries()) {
      const r = await this.#account.call('foldPart', { snap: start.snap, i, box: lock.seal({ at: 'part', upto, i, parts: parts.length }, await partOut(p)) });
      if (isNo(r)) { if (r.no === 'old-key') await this.#account.refresh(); return false; }
    }
    if (isNo(await this.#account.call('foldEnd', { snap: start.snap }))) return false;
    this.#save({ ...this.#folded(this.#meta, upto), mark: { upto, sum } });
    return true;
  }

  // ---- files ----

  /** Send a file under an id the app made (16 random bytes). Sending it again after a failure is safe. */
  async sendFile(file: Uint8Array, body: Uint8Array): Promise<void> {
    if (body.length > LIMITS.file) throw new TooBig('the file is too large');
    const parts = Math.max(1, Math.ceil(body.length / FILE_TEXT));
    for (let i = 0; i < parts; i++) {
      const box = this.#account.lock.seal({ at: 'file', file, i, parts }, body.subarray(i * FILE_TEXT, (i + 1) * FILE_TEXT));
      const r = await this.#account.call('filePut', { file, i, parts, box });
      if (isNo(r)) { if (r.no === 'full') throw new Full('the vault is full'); throw new Fault('refused'); }
    }
  }
  /** null when it is not there: forgotten, or not sent yet by the other device. */
  async getFile(file: Uint8Array): Promise<Uint8Array | null> {
    const out: Uint8Array[] = [];
    for (let i = 0, parts = 1; i < parts; i++) {
      const r = await this.#account.call('fileGet', { file, i });
      if (isNo(r)) return null;
      parts = r.parts;
      out.push(await this.#newer(async () => this.#account.lock.open({ at: 'file', file, i, parts }, r.box)));
    }
    const all = new Uint8Array(out.reduce((n, b) => n + b.length, 0)); let at = 0;
    for (const b of out) { all.set(b, at); at += b.length; }
    return all;
  }
  /** Remembered until the server has done it, because the person was told it is gone. */
  dropFile(file: Uint8Array): void { this.#store.write({ slots: { drops: encode([...this.#drops(), file]) } }); this.#o.onWork?.(); }
  #drops(): Uint8Array[] { const b = this.#store.slot('drops'); return b ? decode(b) as Uint8Array[] : []; }
  async #dropFiles(): Promise<void> {
    const files = this.#drops().slice(0, 1000);
    if (!files.length || isNo(await this.#account.call('fileDrop', { files }))) return;
    const left = this.#drops().slice(files.length);
    this.#store.write({ slots: { drops: left.length ? encode(left) : null } });
  }
}
const FILE_TEXT = 2 ** 20 - 1;            // one byte of padding makes it exactly 1 MiB
