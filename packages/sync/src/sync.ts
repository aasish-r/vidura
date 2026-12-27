// One device's side of the vault: take in what others wrote, send what was written here, fold the log when it is long.
// Nothing here runs on a timer (see loop.ts) and nothing here knows what a change means: it moves sealed parcels (see merge.ts).
import { NewerKey, RingError, TooNew, equal } from '@vidura/crypto';
import { type Account, Forgotten, Refused } from './account.ts';
import { decode, encode } from './cbor.ts';
import { type Box, CHANGES, type Fold, type Head, type Lost, NAMED, type Part, Unfit, boxIn, boxOut, partIn, partOut } from './format.ts';
import { type Merge, tagOf } from './merge.ts';
import { LIMITS, type Row, type Snap, type Why, isNo } from './protocol.ts';
import type { Sent, Store, Write } from './store.ts';

/** Something does not add up. Sync stops, nothing is deleted, and the app can say so. The next start looks once more, and so does `retry`. It is over when a round got to the end, and not before. */
export class Fault extends Error {
  readonly what: What; readonly at: Place | null;
  constructor(what: What, at: Place | null = null) { super(what); this.what = what; this.at = at; }
}
/** Where a box is that does not open: a row of the log, or a part of a snapshot. `dev`: whose. `to`: the person said to go on when the log was as long as this, and that holds for all of this device's up to there. */
export type Place = { seq: number; dev?: number; to?: number } | { snap: number; part: number };
/** A later version wrote this one, and `at` says where it lies: the person may go on without it, as without one that is broken. */
export class Newer extends TooNew { readonly at: Place; constructor(at: Place) { super('written by a newer Vidura'); this.at = at; } }
export type What =
  | 'withheld'      // the server left out a box, or handed them over in the wrong order
  | 'broken'        // a box does not open: changed, or put in another's place. The person may say to go on without it: `goOn`
  | 'rolled-back'   // the server knows less than it did
  | 'ring'          // the list of devices does not follow from the one we know
  | 'refused';      // for an hour the server has said that a request of ours breaks a rule. Before that it is only waited for: see REFUSED
/** The vault is full. Reading still works. */
export class Full extends Error {}
/** One change is too large to send. Files go through sendFile. */
export class TooBig extends Error {}
/** This change is not newer than one sent before. The others would take it for one they have, and its words would be lost everywhere. */
export class NotNewer extends Error {}

/** Boxes of one device, after the first number and up to the second. */
type Span = [number, number];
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
  forget: { at: number; mine: boolean; seq: number; help?: true } | null;    // something was forgotten and its bytes are still in the log. `help`: another device lacks what I have
  mark: Fold | null;                    // I folded, and have not told the others yet
  joining: { id: number; next: number; head: Head | null } | null;      // half-way through a snapshot
  /** After the same boxes, this device and another hold different records: a mistake of ours. Sync goes on, because stopping would
   *  only lose more, but this device no longer folds, so it can never make its version the only one. It is over when both hold the same again. */
  differs: boolean;
  trimmed: number;                      // when old values last left the undo history
  fault: What | null; bad: Place | null;
  refused: { from: number; at: number } | null;      // since when the server has plainly said no, and when it did last
  skip: Place | null;                   // the person said to go on without this one
  /** This device went on without these boxes. `seq`: the row of the last of them. `epoch`: the newest key epoch before the first. `snap`: part of the snapshot up to this row was
   *  lost, so it may lack a great deal, and never folds. `loose`: not even the numbers of the others' boxes are known. `from`: after a hole, or when
   *  it began to read again from the start: the box after which it has read each device's without a break. `spans`: what it had read before that.
   *  `kept`: another device said that it has these. `said`: what each of the others said that it lacks. */
  missing: { lost: Lost[]; seq: number; epoch: number; at: number; snap?: number; loose?: true; from?: Record<string, number>; spans?: Record<string, Span[]>; kept?: Lost[]; said?: Record<string, Lost[]>;
    /** Nobody has everything, so it is being put together: whose records are in mine, this device among them. */ pool?: number[] } | null;
  less: Record<string, number>;         // other devices that said that they lack part of a snapshot, and of which: the row where it ends
  ahead: number;                        // the records hold every row up to here, though the cursor went back to read a snapshot
  wants: boolean;                       // and has not asked the others yet to fold
  newer: Place | null;                  // the first thing here that only a later version can read
  odd: Record<string, number>;          // devices of which something was no box or no change, and since when. It counts as empty
  helped: Record<string, number>;       // when I last wrote everything down because this device asked, or when I am going to
  hasAt: number;                        // when I last wrote only to say what I have
  due: boolean; reread: number;         // the log is to be read again from the start, and when that was done last
  has: Lost[];                          // another device lacks these, I have them, and have not said so yet
  told: Lost[];                         // boxes of mine that somebody could not open: what I lacked was said again for each
}
const NEW: Meta = {
  dev: 0, n: 0, skew: 0, newest: '', cursor: 0, epoch: 0, read: {}, folded: 0, since: 0, forgets: false, forget: null, mark: null, joining: null, differs: false, trimmed: 0, fault: null, bad: null, refused: null, skip: null, missing: null, ahead: 0, wants: false, newer: null, odd: {}, helped: {}, hasAt: -Infinity, due: false, reread: -Infinity, has: [], told: [], less: {},
};

/** A plain no is mostly a server that is a few minutes older than this page, and goes by itself. When it has been so for an hour, it is called a fault, and still tried.
 *  `apart`: two that lie further from each other belong to two different days. */
export const REFUSED = { hour: 3_600_000, apart: 1_800_000 } as const;

/** When to fold. */
export const FOLD = { boxes: 1000, bytes: 2_000_000, mine: 10 * 60_000, others: 86_400_000 } as const;
/** A device that asks for everything to be written down again gets it at once, and then no more often than this, whatever it says. `read`: how often one may read all of it again because of what another said. */
export const HELP = { fold: 4 * 3_600_000, read: 10 * 60_000 } as const;
/** The most one change may hold, in bytes. Cut an import of thousands of rows into several changes. */
export const CHANGE_MAX = 1_000_000;
/** How long the undo history keeps old values. */
export const UNDO = 30 * 86_400_000;
/** The name of a lost box among the records, and that of a lost part of a snapshot. */
const nameOf = ([dev, n]: Lost): string => `${dev}:${n}`, PART = 'part', among = (all: Lost[] | undefined, x: Lost): boolean => {
  if (!all || all.length < 20) return !!all?.some((y) => y[0] === x[0] && y[1] === x[1]);
  let set = LISTS.get(all); if (!set) { set = new Set(all.map(nameOf)); LISTS.set(all, set); } return set.has(nameOf(x));      // these lists are never changed, only replaced
};
const LISTS = new WeakMap<Lost[], Set<string>>();
/** It lacks part of a snapshot, and nothing has been put together yet. Such a device writes nothing down for the others. */
const holed = (m: Meta): boolean => !!m.missing?.snap && !m.missing.pool, inside = (some: number[] | undefined, all: number[] | undefined): boolean => (some ?? []).every((d) => !!all?.includes(d));
const BOX_TEXT = 256_000, MARGIN = 5_000;
/** So much of what others sent is held open at a time. A box of a few KB can hold 4 MB, and one answer some thousand boxes. The rest of the answer waits its turn, and what is taken in is written down before it. */
export const TOGETHER = 8_000_000;

/** What Sync needs of an account: its number, the key, and a way to the server. */
export type Access = Pick<Account, 'dev' | 'others' | 'vault' | 'lock' | 'call' | 'follow' | 'refresh' | 'renew'> & Partial<Pick<Account, 'finish'>>;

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
  #o: Options; /** Copying has stopped, and the next round looks whether it fits now: after every start, because an update may have mended it, and when the person asks. */ #look = false;
  #meta: Meta; #ready: Promise<void> | null = null;
  /** The day's allowance is used up, or there is no room beside the old snapshot: not before this time again. */
  #foldAfter = -Infinity;
  constructor(o: Options) { this.#o = o; this.#meta = this.#kept(); }
  #kept(): Meta { 
    const slot = this.#o.store.slot('sync'); if (!slot) return { ...structuredClone(NEW), dev: this.#o.account.dev };
    const kept = { ...structuredClone(NEW), ...decode(slot) as Meta };
    this.#look = !!kept.fault; return kept;
  }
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
  /** This device went on without something it could not open. It is whole again when another device has folded. */
  get lacks(): boolean { return !!this.#meta.missing; }
  /** Has the first download finished? Until then only part 0 is sure to be here. */
  get whole(): boolean { return !this.#meta.joining; }

  /** Everything there is to do, once: take in, send, take in what arrived meanwhile, fold if it is time. */
  async round(): Promise<void> {
    if (!this.#account.vault) return;
    if (this.#meta.fault && !this.#look) throw new Fault(this.#meta.fault, this.#meta.bad);
    try {
      await this.#account.finish?.(); await this.settle();
      if (this.#meta.due) { const m = structuredClone(this.#meta); if (this.#fromTheStart(m)) this.#save(m); }
      let head = await this.pull();
      if (this.#meta.missing?.pool) { const m = structuredClone(this.#meta); this.#together(m); if (!m.missing?.pool) this.#save(m); }       // the last one who was waited for has been taken out
      if (this.waiting || this.#meta.mark || this.#meta.wants || this.#says()) { await this.push(); head = await this.pull(); }
      if (head === this.#meta.cursor && this.foldDue() && (await this.fold())) { await this.push(); await this.pull(); }
      await this.#dropFiles();
      const now = this.#o.now();
      if (Math.abs(now - this.#meta.trimmed) > 86_400_000) { this.#merge.trim(now - UNDO); this.#save({ trimmed: now }); }
      if (this.#meta.fault || this.#meta.newer || this.#meta.refused) this.#save({ fault: null, bad: null, newer: null, refused: null });                    // it has been to the end of the log, and everything fits
    } catch (e) {
      if (e instanceof Newer) this.#save({ newer: e.at });
      const what = e instanceof Fault ? e.what : e instanceof RingError ? 'ring' as const : e instanceof Refused && e.why !== 'lone' && this.#longRefused() ? 'refused' as const : null;
      if (!what) throw e;
      this.#look = false; this.#save({ fault: what, bad: e instanceof Fault ? e.at : null });
      throw e instanceof Fault ? e : new Fault(what);
    }
  }
  /** Notes that the server said no, and says whether it has done so for an hour. */
  #longRefused(): boolean {
    const now = this.#o.now(), { refused: r } = this.#meta, from = r && now >= r.at && now - r.at <= REFUSED.apart ? r.from : now;
    this.#save({ refused: { from, at: now } }); return now - from >= REFUSED.hour;
  }
  /** The server says no at the moment, and nothing has been sent since then. */
  get refused(): boolean { return !!this.#meta.refused; }
  /** It is time to look again, or the person asked to. What stopped it is said until a round has found that all fits. */
  retry(): void { this.#look = true; }
  /** A box does not open, and the person said to go on without it. Nothing on this device is lost. The other devices are asked to write everything
   *  down afresh, and what was in that box comes with it if one of them has it. false: this is not that kind of fault. */
  goOn(): boolean {
    const { fault, bad, newer } = this.#meta, skip = fault === 'broken' ? bad : fault ? null : newer; if (!skip) return false;
    this.#save({ fault: null, bad: null, newer: null, skip }); return true;
  }
  /** What stops the copying is one place that can be left out, because it does not open or only a later version can read it. */
  get canGoOn(): boolean { const { fault, bad, newer } = this.#meta; return fault === 'broken' ? !!bad : !fault && !!newer; }
  /** Devices, by their number, that sent something which was no box or no change of ours, and when that was first met here. */
  get odd(): ReadonlyMap<number, number> { return new Map(Object.entries(this.#meta.odd).map(([d, at]) => [+d, at])); }
  /** Is there something to say about what I have, and long enough after the last time? */
  #says(m = this.#meta): boolean { return m.has.length > 0 && this.#o.now() - m.hasAt >= HELP.read; }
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
      const all = this.#store.pending(CHANGES), { mark, forgets, wants, missing, has } = this.#meta, changes: Uint8Array[] = [];
      if (!all.length && !mark && !wants && !this.#says()) return;
      // One change may be nearly as long as a box, so what has gathered before it goes alone.
      for (let size = 0; changes.length < all.length && size < BOX_TEXT && (!size || size + all[changes.length].length <= CHANGE_MAX);) { size += all[changes.length].length; changes.push(all[changes.length]); }
      const n = this.#meta.n + 1, box = await this.#seal(n, { changes, ...(forgets ? { forgets } : {}), ...(mark ? { fold: mark } : {}), ...(wants ? { wants: (missing?.lost ?? []).slice(-NAMED) } : {}), ...(wants && missing?.snap ? { lacksMore: missing.snap } : {}), ...(has.length ? { has } : {}) });
      // More may have been written during the locking, a forget too, so what is left is asked now.
      this.#save({ n, mark: null, wants: false, has: [], ...(has.length ? { hasAt: this.#o.now() } : {}), forgets: this.#meta.forgets && this.#store.pending(changes.length + 1).length > changes.length }, { took: changes.length, boxes: [{ n, box }] });
    }
  }
  async #seal(n: number, b: Box) { const plain = await boxOut(b); return this.#account.lock.seal({ at: 'box', dev: this.#meta.dev, n }, plain); }
  async #open(n: number, dev: number, box: Uint8Array, weighs?: (n: number) => void): Promise<Box> { return boxIn(this.#account.lock.open({ at: 'box', dev, n }, box), weighs); }

  async push(): Promise<void> {
    await this.settle(); await this.#box();
    for (let tries = 0; ;) {
      const items: Sent[] = []; let size = 0;
      for (const b of this.#store.boxes(LIMITS.push)) { size += b.box.length; if (size > LIMITS.body - 100_000) break; items.push(b); }
      if (!items.length) return;
      const r = await this.#account.call('push', { items: items.map(({ n, box }) => ({ n, box })) });
      if (!isNo(r)) { this.#save({}, { done: items[items.length - 1].n }); this.#clock(r.now); await this.#account.follow(r.ring); tries = 0; continue; }
      if (++tries > 5) throw new Refused(r.no);
      if (r.no === 'old-key') await this.#relock(r.lastN ?? 0);
      else if (r.no === 'copy') { await this.#account.renew(); await this.settle(); await this.#box(); }
      else if (r.no === 'full') throw new Full('the vault is full');
      else if (r.no === 'unknown') throw new Forgotten('the vault has gone');
      else if (r.no === 'gap') throw new Fault('rolled-back');
      else throw new Refused(r.no);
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
      if (isNo(r)) { if (r.no === 'unknown') throw new Forgotten('the vault has gone'); throw new Refused(r.no); }
      if (r.head < Math.max(cursor, this.#meta.ahead)) throw new Fault('rolled-back');
      this.#clock(r.now); await this.#account.follow(r.ring);
      const { skip } = this.#meta; if (skip && 'seq' in skip && skip.to === undefined) this.#save({ skip: { ...skip, to: r.head } });
      if (r.snap) { if (r.snap.upto <= cursor) throw new Fault('withheld'); await this.#join(r.snap); continue; }
      for (let rows = r.rows; rows.length;) rows = await this.#take(rows);
      if (this.#meta.cursor >= r.head) return r.head;
      if (!r.rows.length) throw new Fault('withheld');
    }
  }

  async #newer<T>(open: () => Promise<T>): Promise<T> {
    try { return await open(); } catch (e) {
      const said = (x: unknown) => (x instanceof TooNew || x instanceof Unfit ? x : new Fault('broken'));
      if (!(e instanceof NewerKey)) throw said(e);
      await this.#account.refresh();
      try { return await open(); } catch (x) { throw said(x); }
    }
  }

  /** Gives back what is left of them, when they are too much to be held at once. */
  async #take(rows: Row[]): Promise<Row[]> {
    let held = 0; const weighs = (n: number) => { held += n; }, opened: Box[] = [], own = rows.some((r) => r.dev === this.#meta.dev) ? this.#store.boxes() : [], { skip } = this.#meta, lost = new Set<number>(), mine = new Set<number>(), odd = new Set<number>(); let copied = false, /** How far the server's own snapshot goes, and whether it was asked: once for all of these boxes. */ there = this.#meta.folded, asked = false;
    for (const r of rows) {
      if (held > TOGETHER) break;
      const sent = r.dev === this.#meta.dev ? own.find((b) => b.n === r.n) : undefined;
      // A box under my number that I did not make: this device is a copy, or an old backup of one.
      if (r.dev === this.#meta.dev && (sent ? !equal(sent.box, r.box) : r.n > this.#meta.n)) { copied = true; break; }
      try {
        const { fold, lacksMore, ...box } = await this.#newer(() => this.#open(r.n, r.dev, r.box, weighs));
        // A device that says it folded is held to it. Were it believed, one that never did could keep everybody else from it, and what was forgotten would lie on the server for good.
        // The same for one that says which snapshot it could not read.
        if (!asked && Math.max(fold?.upto ?? 0, lacksMore ?? 0) > there) { asked = true; const now = await this.#account.call('pull', { after: 0, max: 1 }); if (!isNo(now)) there = now.snap?.upto ?? 0; }
        opened.push({ ...box, ...(fold && fold.upto <= there ? { fold } : {}), ...(lacksMore && lacksMore <= there ? { lacksMore } : {}) });
      } catch (e) {
        if (e instanceof Unfit) odd.add(r.dev);                                          // it opened, and is no box. That is so for every device, so nobody has to be asked
        else if (!(e instanceof Fault) && !(e instanceof TooNew)) throw e;
        else if (this.#has(this.#meta, [r.dev, r.n])) mine.add(r.seq);                   // I wrote it, or read it before, so nothing is lost here. The others need it again
        else if (skip && 'seq' in skip && (skip.seq === r.seq || (skip.dev === r.dev && r.seq > skip.seq && r.seq <= (skip.to ?? 0)))) lost.add(r.seq);
        else if (opened.length) break;                                                   // first what came before it
        else { const at = { seq: r.seq, dev: r.dev }; throw e instanceof TooNew ? new Newer(at) : new Fault('broken', at); }
        opened.push({ changes: [] });
      }
    }
    // Look at every row first. The merge takes in all of them or none, because it cannot give anything back.
    const m = structuredClone(this.#meta), told = new Map<number, string[]>(); for (const { fold: f } of opened) if (f && !f.lost?.length && !f.pool) told.set(f.upto, [...told.get(f.upto) ?? [], f.face]);
    let { cursor, epoch } = m; const read = { ...m.read };
    for (const i of opened.keys()) {
      const { seq, dev, n, box } = rows[i], e = lost.has(seq) ? epoch : this.#epoch(box);
      if (seq !== cursor + 1 || n !== (read[dev] ?? (m.missing?.loose ? n - 1 : 0)) + 1 || e < epoch) throw new Fault('withheld');
      cursor = seq; read[dev] = n; epoch = e;
    }
    let taken = 0, done = 0, waiting = this.#store.waiting(), again = false;
    const receive = (upTo: number) => { const all = opened.slice(taken, upTo).flatMap((b, i) => b.changes.map((c) => [c, rows[taken + i].dev] as const)); for (const i of this.#merge.receive(all.map(([c]) => c), all.map(([, d]) => tagOf(d)))) odd.add(all[i][1]); taken = upTo; };
    // A device that folded said what its records looked like after one row. Right after that row we look at ours.
    const compare = (at: number) => {
      const faces = told.get(m.cursor);
      if (!faces || m.missing || !this.#clean(m, waiting)) return;
      receive(at); m.differs = !faces.includes(this.#merge.face());      // one that says the same is enough: the other may only be saying so
    };
    compare(0);
    for (const [i, b] of opened.entries()) {
      const { seq, dev, n, box } = rows[i];
      if (lost.has(seq)) { receive(i); this.#merge.lack(nameOf([dev, n]), [tagOf(dev)]); this.#without(m, { seq, epoch: m.epoch, lost: [[dev, n]] }); } else m.epoch = this.#epoch(box);
      // Nobody told this device the numbers of the boxes before the hole. The first one it reads of each device says where its knowledge begins.
      if (m.missing?.from && m.read[dev] === undefined) m.missing.from = { ...m.missing.from, [dev]: n - 1 };
      m.cursor = seq; m.read[dev] = n; m.since += box.length;
      if (dev === m.dev && own.some((x) => x.n === n)) { done = n; waiting--; }   // our answer was lost, but the box arrived
      if (b.forgets) m.forget = { at: m.forget?.at ?? this.#o.now(), mine: m.forget?.mine ?? false, seq };
      const newer = !!b.fold && b.fold.upto > m.folded; if (b.fold) Object.assign(m, this.#folded(m, b.fold.upto));
      // Someone lacks a box that I have, or folded without it. So I write everything down once more, soon. So does one whose own box went bad.
      const asked = dev === m.dev ? [] : [...b.wants ?? [], ...b.fold?.lost ?? []].filter((x) => this.#has(m, x));
      // A box of mine that somebody could not open may have said what I lack. Nobody heard that, so I say it again, once for each such box.
      const unheard = asked.filter((x) => x[0] === m.dev && !among(m.told, x)); if (unheard.length) { m.told = [...m.told, ...unheard]; m.wants ||= !!m.missing; }
      m.has = [...m.has, ...asked.filter((x) => !among(m.has, x))].slice(-NAMED); if (dev !== m.dev) this.#heard(m, dev, b);
      if (mine.has(seq) || asked.length || (dev !== m.dev && b.lacksMore && !holed(m))) this.#help(m, mine.has(seq) ? m.dev : dev, seq);
      // Not when it is the very snapshot that I read already, with the hole in it: that would be read again for ever.
      if (newer && b.fold && dev !== m.dev && m.missing && b.fold.upto >= m.missing.seq && (m.missing.snap || m.missing.lost.some((x) => !among(b.fold!.lost, x)))) again = true;
      // It speaks of a snapshot that I never heard of: the word that it was made went bad, and whoever made it may have left. Until I have read it, each of us would wait for the other.
      if (dev !== m.dev && m.missing && (b.lacksMore ?? 0) > Math.max(m.folded, m.missing.snap ?? 0)) again = true;
      // Records are being put together, and mine are not among them, because the others took me for one that lacks something.
      if (newer && b.fold?.pool && dev !== m.dev && !b.fold.pool.includes(m.dev)) { m.missing ??= { lost: [], seq: b.fold.upto, epoch: 0, at: this.#o.now() }; again = true; }
      compare(i + 1);
    }
    receive(opened.length);
    // A device that has everything has written it down. Read from the start of that: merging what is here already changes nothing.
    if (again) m.due = true;
    this.#fromTheStart(m);
    for (const d of odd) if (!Object.hasOwn(m.odd, d)) m.odd = { ...m.odd, [d]: this.#o.now() };
    if (m.skip && 'seq' in m.skip && m.cursor >= (m.skip.to ?? m.skip.seq)) m.skip = null;
    if (opened.length) this.#save(m, done ? { done } : {});
    if (copied) { await this.#account.renew(); await this.settle(); }
    return held > TOGETHER && !copied && opened.length && this.#meta.cursor === rows[opened.length - 1].seq ? rows.slice(opened.length) : [];
  }
  /** Read the log again from its start, where somebody has written down what was missing here. Not more often than now and then: it is the whole copy each time, and another device's word is enough for it. */
  #fromTheStart(m: Meta): boolean {
    const now = this.#o.now(); if (!m.due || !m.missing || now - m.reread < HELP.read) { if (!m.missing) m.due = false; return false; }
    m.due = false; m.reread = now; m.ahead = Math.max(m.ahead, m.cursor); m.missing = { ...m.missing, spans: this.#spans(m), from: {} }; m.epoch = m.missing.epoch; m.cursor = 0; m.read = {}; return true;
  }
  /** Device `dev` lacks something that I have, so I write everything down once more: soon, and for one device no more often than `HELP.fold`. A second wish waits its turn and is not dropped. */
  #help(m: Meta, dev: number, seq: number): void {
    const now = this.#o.now(), last = m.helped[dev] ?? -Infinity, at = last > now ? last : Math.max(now, last + HELP.fold); m.helped = { ...m.helped, [dev]: at };
    if (at > now && m.forget && !m.forget.help) return;                 // it is written down before that, because something was forgotten
    m.forget = { at: m.forget?.help ? Math.min(m.forget.at, at) : at, mine: true, seq, help: true };
  }
  /** From here on this device lacks something. The first place counts: a snapshot has to reach beyond the last. */
  #without(m: Meta, x: { lost: Lost[]; seq: number; epoch: number; snap?: number; loose?: true }): void {
    m.missing = { ...m.missing, ...x, lost: [...m.missing?.lost ?? [], ...x.lost], seq: Math.max(x.seq, m.missing?.seq ?? 0), epoch: Math.min(x.epoch, m.missing?.epoch ?? x.epoch), at: this.#o.now() }; m.wants = true;
  }
  /** Did what was in this box come in here, or was it written here? */
  #has(m: Meta, x: Lost): boolean {
    if (x[0] === m.dev) return true;
    const { missing } = m; if (among(missing?.lost, x)) return false;
    return x[1] > (this.#from(m)[x[0]] ?? Infinity) && x[1] <= (m.read[x[0]] ?? 0) || !!missing?.spans?.[x[0]]?.some(([a, b]) => x[1] > a && x[1] <= b);
  }
  /** From where on I have read each device's boxes without a break. Before the first hole that is from the beginning. */
  #from(m: Meta): Record<string, number> { return m.missing?.from ?? (m.missing?.snap ? {} : Object.fromEntries(Object.keys(m.read).map((d) => [d, 0]))); }
  /** All that I have read, box by box, before I go to another place in the log. Said of too little, two devices wait for each other for good; said of too much, the others delete what nobody has. */
  #spans(m: Meta): Record<string, Span[]> {
    const all = { ...m.missing?.spans }, from = this.#from(m);
    for (const [d, to] of Object.entries(m.read)) {
      if (!(from[d] < to)) continue; let now: Span = [from[d], to]; const apart: Span[] = [];
      for (const x of all[d] ?? []) if (x[1] < now[0] || x[0] > now[1]) apart.push(x); else now = [Math.min(x[0], now[0]), Math.max(x[1], now[1])];
      all[d] = [...apart, now];
    }
    return all;
  }
  /** What another device said about the boxes that I lack. */
  #heard(m: Meta, dev: number, b: Box): void {
    if (b.lacksMore) m.less = { ...m.less, [dev]: b.lacksMore };
    if (!m.missing) return;
    const said = m.missing.said?.[dev] ?? [], more = [...b.wants ?? [], ...b.fold?.lost ?? []].filter((x) => !among(said, x));
    if (more.length) m.missing.said = { ...m.missing.said, [dev]: [...said, ...more].slice(-NAMED) };
    if (b.has) m.missing.kept = [...m.missing.kept ?? [], ...b.has.filter((x) => !among(m.missing!.kept, x))].slice(-NAMED);
  }
  /**
   * May I fold past the boxes that I lack? Folding takes them off the server, and a device that has not been here since could still open them.
   * So each of them is in the records of another device, or every other device in the ring has met it and could not open it either, and its person knows.
   */
  #past(m: Meta): boolean {
    const { missing } = m; if (!missing || missing.seq <= m.folded) return true;
    const others = this.#account.others(); return missing.lost.every((x) => among(missing.kept, x) || others.every((d) => among(missing.said?.[d], x)));
  }
  /** No device in the ring has everything: each has met this very hole and said so, and a day has passed. What one said of an earlier hole is no answer. Then somebody has to begin with what is there. */
  #nobody(m: Meta): boolean { return holed(m) && this.#o.now() - m.missing!.at >= FOLD.others && this.#account.others().every((d) => (m.less[d] ?? 0) >= m.missing!.snap!); }
  /** Everybody's records are in mine, so what is lacking now is with nobody. What was in a box that no one could open stays on the list. */
  #together(m: Meta): void {
    const { missing } = m; if (!missing?.pool || !inside(this.#account.others(), missing.pool)) return;
    const { snap: _, pool: __, loose: ___, spans: ____, from: _____, ...rest } = missing; m.missing = rest.lost.length ? rest : null;        // each has spoken since the hole, so its number is known
    this.#merge.lacking(rest.lost.map(nameOf));
  }
  /** Do my records hold what the log holds, and nothing else? Only then can they be compared, or stand in for it. */
  #clean(m: Meta, waiting: number): boolean { return !waiting && !m.mark && !m.joining && m.cursor >= m.ahead && (m.read[m.dev] ?? 0) === m.n; }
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
      if (isNo(r)) { if (r.no === 'gone') return; throw new Refused(r.no); }      // replaced meanwhile: the next pull says by what
      // A part that opens and is none is left out without asking: whoever still has everything hears of it and writes it down again.
      const without = () => { const m = structuredClone(this.#meta), spans = this.#spans(m); this.#merge.lack(`${PART}:${snap.upto}`, [...this.#account.lock.ring.joined.values()].map(tagOf)); this.#without(m, { lost: [], seq: snap.upto, epoch: m.epoch, snap: snap.upto, ...(joining!.head ? {} : { loose: true as const }) }); m.missing = { ...m.missing!, spans, from: {} }; m.joining = { ...m.joining!, next: i + 1 }; this.#save(m); };
      let p: Part;
      try { p = await this.#newer(() => this.#openPart(snap, i, r.box)); } catch (e) {
        const { skip } = this.#meta, at = { snap: snap.id, part: i }, goes = !!skip && 'snap' in skip && skip.snap === snap.id && skip.part <= i;
        if (!(e instanceof Unfit) && !(goes && (e instanceof Fault || e instanceof TooNew))) throw e instanceof TooNew ? new Newer(at) : e instanceof Fault ? new Fault('broken', at) : e;
        without(); continue;
      }
      const head = p.head ?? joining!.head, epoch = this.#epoch(r.box);
      if ((!head && !this.#meta.missing?.loose) || epoch < this.#meta.epoch) throw new Fault('withheld');
      if ((head?.read[this.#meta.dev] ?? 0) > this.#meta.n) { await this.#account.renew(); await this.settle(); }     // boxes under my number that I never made
      if (!this.#merge.join(p.body)) { without(); continue; }
      this.#save({ epoch, joining: { id: snap.id, next: i + 1, head } });
      if (i === 0 && snap.parts > 1) this.#o.onEarly?.();
    }
    const m = structuredClone(this.#meta), { head } = m.joining!, bad = m.missing?.snap === snap.upto, theirs = head?.lost ?? [], mine = m.missing, spans = this.#spans(m);
    // What they lack and I have stays here, and I write it down for all. What I lacked and they have has come.
    const help = theirs.some((x) => this.#has(m, x)), lost = [...theirs.filter((x) => !this.#has(m, x)), ...(mine?.lost ?? []).filter((x) => !among(theirs, x) && (bad || mine!.seq > snap.upto || (head?.read[x[0]] ?? 0) < x[1]))];
    if (head) for (const [k, n] of Object.entries(head.read)) m.read[k] = Math.max(n, m.read[k] ?? 0); else m.read = {};        // nobody can say which boxes were in it, not even which of mine
    // Everything is here again, unless this very snapshot has a hole in it or was made by a device that lacked something.
    if (bad) m.missing = { ...mine!, lost, from: { ...m.read } }; else if (!lost.length) { m.missing = null; m.wants = false; } else m.missing = { lost, seq: Math.max(snap.upto, mine?.seq ?? 0), epoch: Math.min(m.epoch, mine?.epoch ?? m.epoch), at: mine?.at ?? this.#o.now(), ...(mine?.said ? { said: mine.said } : {}), ...(mine?.kept ? { kept: mine.kept } : {}) };
    // It was put together from some of us. Mine go in as well, and whose were in mine: this device writes it down again, once.
    const pool = !bad && head?.pool ? [...new Set([...head.pool, ...mine?.pool ?? [], m.dev])] : null, add = !!pool && !inside(pool, head!.pool);
    if (pool) m.missing = { ...m.missing ?? { lost, seq: snap.upto, epoch: m.epoch, at: this.#o.now() }, snap: snap.upto, pool, spans, from: { ...m.read } };
    // A snapshot with a hole settles nothing: what I lacked before may have been in that very part.
    if (!bad && !pool) this.#merge.lacking(lost.map(nameOf));
    m.cursor = snap.upto; m.joining = null; m.skip = null; Object.assign(m, this.#folded(m, snap.upto));
    this.#together(m);
    if (help || add) this.#help(m, -1, snap.upto + 1);
    if (head && !theirs.length && !pool && !m.missing && this.#clean(m, this.waiting)) { m.forget = null; m.differs = this.#merge.face() !== head.face; }
    this.#save(m);
  }
  async #openPart(snap: Snap, i: number, box: Uint8Array): Promise<Part> { return partIn(this.#account.lock.open({ at: 'part', upto: snap.upto, i, parts: snap.parts }, box)); }

  // ---- folding: the only step that deletes ----

  foldDue(): boolean {
    const { cursor, folded, since, forget, missing } = this.#meta, now = this.#o.now(), waited = forget ? now - forget.at : 0;
    if (now < this.#foldAfter) return false;
    // Those who have what is missing here go first. When nobody can open it, the log is better without a box that stops every new device.
    if (this.#nobody(this.#meta)) return this.#past(this.#meta);
    if (!this.#past(this.#meta) || (missing && !missing.pool && !forget?.help && (missing.snap || now - missing.at < FOLD.others))) return false;
    return (!!missing && !missing.snap && missing.seq > folded && now - missing.at >= FOLD.others) || cursor - folded > FOLD.boxes || since > FOLD.bytes || (!!forget && waited >= (forget.mine ? FOLD.mine : FOLD.others));
  }
  /**
   * Write all records as a snapshot, which replaces the log up to here. This is also what makes a forgotten thing's bytes go.
   * Only when nothing of mine is waiting and I have read back all I sent, so that the snapshot is the log and nothing else.
   */
  async fold(): Promise<boolean> {
    const m = this.#meta;
    if (m.differs || !this.#clean(m, this.waiting) || m.cursor <= m.folded || (holed(m) && !this.#nobody(m)) || (m.missing && !this.foldDue())) return false;
    // Everything is read in one go, before the first wait, so that nothing written meanwhile can be half inside.
    const { cursor: upto, read } = m, then = structuredClone(m); if (then.missing?.snap) then.missing.pool = [...new Set([...then.missing.pool ?? [], m.dev])]; this.#together(then);
    const { missing } = then, left = { ...(missing ? { lost: missing.lost } : {}), ...(missing?.pool ? { pool: missing.pool } : {}) }, face = this.#merge.face(), parts = this.#merge.parts().map((body, i): Part => (i ? { body } : { head: { face, read, ...left }, body }));
    const lock = this.#account.lock, start = await this.#account.call('foldStart', { upto, parts: parts.length });
    if (isNo(start)) {
      if (start.no === 'behind') this.#save(this.#folded(this.#meta, upto));   // someone was first, or our answer was lost
      return this.#notNow(start.no);
    }
    for (const [i, p] of parts.entries()) {
      const r = await this.#account.call('foldPart', { snap: start.snap, i, box: lock.seal({ at: 'part', upto, i, parts: parts.length }, await partOut(p)) });
      if (isNo(r)) { if (r.no === 'old-key') await this.#account.refresh(); return this.#notNow(r.no); }
    }
    if (isNo(await this.#account.call('foldEnd', { snap: start.snap }))) return false;
    // What arrived meanwhile stands. Only what this snapshot settled is taken over.
    this.#save({ ...this.#folded(this.#meta, upto), mark: { upto, face, ...left }, ...(m.missing?.snap ? { missing } : {}) });
    return true;
  }
  /** Not folded. Another device was first, or the key changed, or it is too much for today: later. That a snapshot breaks a rule is a mistake of ours, and is shown:
   *  otherwise forgotten words would stay on the server, and nobody would know. */
  #notNow(why: Why): false {
    if (why === 'bad') throw new Refused(why);
    if (why === 'full') this.#foldAfter = this.#o.now() + 3_600_000;
    return false;
  }

  // ---- files ----

  /** Send a file under an id the app made (16 random bytes). Sending it again after a failure is safe. */
  async sendFile(file: Uint8Array, body: Uint8Array): Promise<void> {
    if (body.length > LIMITS.file) throw new TooBig('the file is too large');
    const parts = Math.max(1, Math.ceil(body.length / FILE_TEXT));
    for (let i = 0; i < parts; i++) await this.sendPart(file, i, parts, body.subarray(i * FILE_TEXT, (i + 1) * FILE_TEXT));
  }
  /** One part of a file, `FILE_TEXT` long but for the last. A part that is there already stays as it is. */
  async sendPart(file: Uint8Array, i: number, parts: number, text: Uint8Array): Promise<void> {
    for (let tries = 0; ; tries++) {
      const box = this.#account.lock.seal({ at: 'file', file, i, parts }, text), r = await this.#account.call('filePut', { file, i, parts, box });
      if (!isNo(r)) return;
      if (r.no === 'full') throw new Full('the vault is full');
      if (r.no !== 'old-key' || tries > 3) throw new Refused(r.no);
      await this.#account.refresh();                                      // the key has changed: this part again, under the new one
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
/** How much of a file goes into one part. */
export const FILE_TEXT = 2 ** 20 - 1;            // one byte of padding makes it exactly 1 MiB
