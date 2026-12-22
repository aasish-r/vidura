// One device's side of the vault: take in what others wrote, send what was written here, fold the log when it is long.
// Nothing here runs on a timer (see loop.ts) and nothing here knows what a change means: it moves sealed parcels (see merge.ts).
import { NewerKey, RingError, TooNew, equal } from '@vidura/crypto';
import { type Account, Forgotten } from './account.ts';
import { decode, encode } from './cbor.ts';
import { type Box, type Fold, type Head, type Part, boxIn, boxOut, partIn, partOut } from './format.ts';
import { type Merge, tagOf } from './merge.ts';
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
/** The vault is full. Reading still works. */
export class Full extends Error {}
/** One change is too large to send. Files go through sendFile. */
export class TooBig extends Error {}
/** This change is not newer than one sent before. The others would take it for one they have, and its words would be lost everywhere. */
export class NotNewer extends Error {}

interface Meta {
  dev: number;                          // the number I write under
  n: number;                            // boxes made
  skew: number;                         // server time minus mine, in ms
  newest: string;                       // the stamp of the last change given to add
  cursor: number;                       // the newest row taken in
  epoch: number;                        // the newest key epoch seen in the log. It never goes back
  read: Record<string, number>;         // per device, the number of the last box taken in
  folded: number; since: number;        // where the last snapshot ends, and how many bytes came after it
  forgets: boolean;                     // a change that waits to be boxed is a forget
  forget: { at: number; mine: boolean; seq: number } | null;    // something was forgotten and its bytes are still in the log
  mark: Fold | null;                    // I folded, and have not told the others yet
  joining: { id: number; next: number; head: Head | null } | null;      // half-way through a snapshot
  /** After the same boxes, this device and another hold different records: a mistake of ours. Sync goes on, because stopping would
   *  only lose more, but this device no longer folds, so it can never make its version the only one. */
  differs: boolean;
  trimmed: number;                      // when old values last left the undo history
  fault: What | null;
}
const NEW: Meta = {
  dev: 0, n: 0, skew: 0, newest: '', cursor: 0, epoch: 0, read: {}, folded: 0, since: 0, forgets: false, forget: null, mark: null, joining: null, differs: false, trimmed: 0, fault: null,
};

/** When to fold. */
export const FOLD = { boxes: 1000, bytes: 2_000_000, mine: 10 * 60_000, others: 86_400_000 } as const;
/** The most one change may hold, in bytes. Cut an import of thousands of rows into several changes. */
export const CHANGE_MAX = 1_000_000;
/** How long the undo history keeps old values. */
export const UNDO = 30 * 86_400_000;
const BOX_TEXT = 256_000, MARGIN = 5_000, AT_ONCE = 5_000;

/** What Sync needs of an account: its number, the key, and a way to the server. */
export type Access = Pick<Account, 'dev' | 'vault' | 'lock' | 'call' | 'follow' | 'refresh' | 'renew'>;

export interface Options {
  store: Store; merge: Merge; account: Access;
  /** Wall clock in milliseconds. May be wrong: see Sync.now. */
  now: () => number;
  /** A new device has part 0, which is enough to draw today. The rest follows. */
  onEarly?: () => void;
  /** Something was written here and waits to be sent. */
  onWork?: () => void;
}

export class Sync {
  #o: Options; #meta: Meta; #ready: Promise<void> | null = null;
  constructor(o: Options) { this.#o = o; this.#meta = this.#kept(); }
  #kept(): Meta { const kept = this.#o.store.slot('sync'); return kept ? { ...NEW, ...decode(kept) as Meta } : { ...structuredClone(NEW), dev: this.#o.account.dev }; }
  /** A write that sync's part was in has failed, and the records were read from the disk again. So is what sync remembers. */
  reread(): void { this.#meta = this.#kept(); }
  get #store(): Store { return this.#o.store; }
  get #merge(): Merge { return this.#o.merge; }
  get #account(): Access { return this.#o.account; }

  /** The time, put right by the server once it has been heard. Give the core this clock: then edits made on two devices that did not
   *  see each other are ordered as they happened. */
  now(): number { return Math.floor(this.#o.now()) + this.#meta.skew; }

  /** These changes were made here: they are in the records already, and this is how they are sent. When this returns, records and
   *  parcels are on the disk. Works offline, and before there is a vault. `at` is the change's stamp: each must be above the one before,
   *  also after a restart with the clock set back, so a change that changed nothing, which has none, is refused too.
   *  `forgets`: one is a forget, so the log must be folded soon. */
  add(changes: { at: string; change: Uint8Array }[], forgets = false): void {
    let { newest } = this.#meta;
    for (const { at, change } of changes) {
      if (change.length > CHANGE_MAX) throw new TooBig('one change is too large');
      if (at <= newest) throw new NotNewer('a change must be newer than the last');
      newest = at;
    }
    this.#save({ newest, ...(forgets ? { forgets: true, forget: { at: this.#o.now(), mine: true, seq: 0 } } : {}) }, { pend: changes.map((c) => c.change) });
    this.#o.onWork?.();
  }

  /** Changes and boxes the server does not have yet. */
  get waiting(): number { return this.#store.waiting(); }
  get fault(): What | null { return this.#meta.fault; }
  /** This device disagrees with another about the records. Worth telling us about, if the person agrees. */
  get differs(): boolean { return this.#meta.differs; }
  get cursor(): number { return this.#meta.cursor; }
  /** Has the first download finished? Until then only part 0 is sure to be here. */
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
      const now = this.#o.now();
      if (Math.abs(now - this.#meta.trimmed) > 86_400_000) { this.#merge.trim(now - UNDO); this.#save({ trimmed: now }); }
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
    const boxed: Box[] = [];
    for (const b of this.#store.boxes()) boxed.push(await this.#open(b.n, this.#meta.dev, b.box));
    // From here on nothing waits, so nothing can be written in between.
    const pending = this.#store.pending(), pend = this.#merge.renumber(tagOf(dev), [...boxed.flatMap((b) => b.changes), ...pending]);
    this.#save({ dev, n: 0, forgets: this.#meta.forgets || boxed.some((b) => b.forgets) }, { took: pending.length, pend, done: Number.MAX_SAFE_INTEGER });
  }

  // ---- sending ----

  /** Everything written since the last box goes into a new one: about two seconds of work, or as much as fits. */
  async #box(): Promise<void> {
    for (;;) {
      const all = this.#store.pending(AT_ONCE), { mark, forgets } = this.#meta, changes: Uint8Array[] = [];
      if (!all.length && !mark) return;
      for (let size = 0; changes.length < all.length && size < BOX_TEXT;) { size += all[changes.length].length; changes.push(all[changes.length]); }
      const n = this.#meta.n + 1, box = await this.#seal(n, { changes, ...(forgets ? { forgets } : {}), ...(mark ? { fold: mark } : {}) });
      // More may have been written during the locking, a forget too, so what is left is asked now.
      this.#save({ n, mark: null, forgets: this.#meta.forgets && this.#store.pending(changes.length + 1).length > changes.length }, { took: changes.length, boxes: [{ n, box }] });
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
      if (!isNo(r)) { this.#save({}, { done: items[items.length - 1].n }); this.#clock(r.now); await this.#account.follow(r.ring); tries = 0; continue; }
      if (++tries > 5) throw new Fault('refused');
      if (r.no === 'old-key') await this.#relock(r.lastN ?? 0);
      else if (r.no === 'copy') { await this.#account.renew(); await this.settle(); await this.#box(); }
      else if (r.no === 'full') throw new Full('the vault is full');
      else if (r.no === 'unknown') throw new Forgotten('the vault has gone');
      else throw new Fault(r.no === 'gap' ? 'rolled-back' : 'refused');
    }
  }
  /** The key changed. What arrived under the old one is dropped here, and the rest is locked again under the new one, with the same numbers. */
  async #relock(lastN: number): Promise<void> {
    await this.#account.refresh();
    const again: Sent[] = [];
    for (const { n, box } of this.#store.boxes()) if (n > lastN) again.push({ n, box: await this.#seal(n, await this.#open(n, this.#meta.dev, box)) });
    this.#save({}, { done: Number.MAX_SAFE_INTEGER, boxes: again });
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
    // Look at every row first. The merge takes in all of them or none, because it cannot give anything back.
    const m = structuredClone(this.#meta), told = new Map(opened.flatMap((b) => (b.fold ? [[b.fold.upto, b.fold.face] as const] : [])));
    let { cursor, epoch } = m; const read = { ...m.read };
    for (const i of opened.keys()) {
      const { seq, dev, n, box } = rows[i], e = this.#epoch(box);
      if (seq !== cursor + 1 || n !== (read[dev] ?? 0) + 1 || e < epoch) throw new Fault('withheld');
      cursor = seq; read[dev] = n; epoch = e;
    }
    let taken = 0, done = 0, waiting = this.#store.waiting();
    const receive = (upTo: number) => { this.#merge.receive(opened.slice(taken, upTo).flatMap((b) => b.changes)); taken = upTo; };
    // A device that folded said what its records looked like after one row. Right after that row we look at ours.
    const compare = (at: number) => {
      const face = told.get(m.cursor);
      if (face === undefined || !this.#clean(m, waiting)) return;
      receive(at); if (this.#merge.face() !== face) m.differs = true;
    };
    compare(0);
    for (const [i, b] of opened.entries()) {
      const { seq, dev, n, box } = rows[i];
      m.cursor = seq; m.read[dev] = n; m.epoch = this.#epoch(box); m.since += box.length;
      if (dev === m.dev && own.some((x) => x.n === n)) { done = n; waiting--; }   // our answer was lost, but the box arrived
      if (b.forgets) m.forget = { at: m.forget?.at ?? this.#o.now(), mine: m.forget?.mine ?? false, seq };
      if (b.fold) Object.assign(m, this.#folded(m, b.fold.upto));
      compare(i + 1);
    }
    receive(opened.length);
    if (opened.length) this.#save(m, done ? { done } : {});
    if (copied) { await this.#account.renew(); await this.settle(); }
  }
  /** Do my records hold what the log holds, and nothing else? Only then can they be compared, or stand in for it. */
  #clean(m: Meta, waiting: number): boolean { return !waiting && !m.mark && !m.joining && (m.read[m.dev] ?? 0) === m.n; }
  #epoch(box: Uint8Array): number { return new DataView(box.buffer, box.byteOffset).getUint32(2); }
  /** What a snapshot up to `upto` settles. */
  #folded(m: Meta, upto: number): Pick<Meta, 'folded' | 'since' | 'forget'> {
    return { ...(upto > m.folded ? { folded: upto, since: 0 } : { folded: m.folded, since: m.since }), forget: m.forget?.seq && m.forget.seq <= upto ? null : m.forget };
  }

  /** Merge a snapshot into what is here. It never replaces: unsent work stays. Picks up where it stopped if the connection drops. */
  async #join(snap: Snap): Promise<void> {
    // Whether I am a copy must be known first. A copy's own unsent work would look as if the other device had seen it, and what that
    // device wrote before it would count as replaced. Sending settles it: the server compares the boxes.
    if (this.#store.boxes(1).length) { try { await this.push(); } catch (e) { if (!(e instanceof Full)) throw e; } }
    if (this.#meta.joining?.id !== snap.id) this.#save({ joining: { id: snap.id, next: 0, head: null } });
    for (;;) {
      const { joining } = this.#meta, i = joining!.next;
      if (i === snap.parts) break;
      const r = await this.#account.call('part', { snap: snap.id, i });
      if (isNo(r)) { if (r.no === 'gone') return; throw new Fault('refused'); }      // replaced meanwhile: the next pull says by what
      const p = await this.#newer(() => this.#openPart(snap, i, r.box)), head = p.head ?? joining!.head, epoch = this.#epoch(r.box);
      if (!head || epoch < this.#meta.epoch) throw new Fault('withheld');
      if ((head.read[this.#meta.dev] ?? 0) > this.#meta.n) { await this.#account.renew(); await this.settle(); }     // boxes under my number that I never made
      this.#merge.join(p.body);
      this.#save({ epoch, joining: { id: snap.id, next: i + 1, head } });
      if (i === 0 && snap.parts > 1) this.#o.onEarly?.();
    }
    const m = structuredClone(this.#meta), head = m.joining!.head!;
    for (const [k, n] of Object.entries(head.read)) m.read[k] = Math.max(n, m.read[k] ?? 0);
    m.cursor = snap.upto; m.joining = null; Object.assign(m, this.#folded(m, snap.upto));
    if (this.#clean(m, this.waiting)) { m.forget = null; if (this.#merge.face() !== head.face) m.differs = true; }
    this.#save(m);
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
    const m = this.#meta;
    if (m.differs || !this.#clean(m, this.waiting) || m.cursor <= m.folded) return false;
    // Everything is read in one go, before the first wait, so that nothing written meanwhile can be half inside.
    const { cursor: upto, read } = m, face = this.#merge.face(), parts = this.#merge.parts().map((body, i): Part => (i ? { body } : { head: { face, read }, body }));
    const lock = this.#account.lock, start = await this.#account.call('foldStart', { upto, parts: parts.length });
    if (isNo(start)) {
      if (start.no === 'behind') this.#save(this.#folded(this.#meta, upto));   // someone was first, or our answer was lost
      return false;
    }
    for (const [i, p] of parts.entries()) {
      const r = await this.#account.call('foldPart', { snap: start.snap, i, box: lock.seal({ at: 'part', upto, i, parts: parts.length }, await partOut(p)) });
      if (isNo(r)) { if (r.no === 'old-key') await this.#account.refresh(); return false; }
    }
    if (isNo(await this.#account.call('foldEnd', { snap: start.snap }))) return false;
    this.#save({ ...this.#folded(this.#meta, upto), mark: { upto, face } });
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
