// One way to write: a change. One way to go back: another change.
// A change is a list of whole-field writes under one stamp, so it lands everywhere or loses field by field, never torn.
// The merge rules are R1's (docs/research/r1.md): a clock that a wrong wall clock cannot fool, words that are never dropped, a final forget.
import { isThing, MINE, sound, tooNew, isWords, type Day, type Happening, type Id, type Rec, type Role, type Thing, type Wall } from './schema.ts';
import { holdsTaken, untaken } from './taken.ts';
import { addDays, dayNo, days, wall } from './time.ts';

/** 11 base-36 characters of (milliseconds x 1000 plus a counter), then the device's tag. Sorts as text, and is good until the year 2255. */
export type Stamp = string;
export const stampOf = (t: number, device: string): Stamp => t.toString(36).padStart(11, '0') + device;
/** A stamp that is no time counts as none: one such change must not set this device's clock for good. */
export const timeOf = (s: Stamp): number => { const t = parseInt(s.slice(0, 11), 36); return Number.isSafeInteger(t) ? t : 0; };
export const deviceOf = (s: Stamp): string => s.slice(11);

/** src: which change the value first came from, when it was put back by an undo. over: for words, the versions this one knowingly replaces; for `gone`, the ones it hides.
 * under: words written on a record that was already gone, and by which `gone`. They do not bring it back. */
/** The last four only on what a guest wrote, and written by this device: `wasAt`: under which stamp that stood there. `made`: nobody else had written on that record. `blank`: what stood there is not known. `also`: other versions of her words that it replaced. */
export interface Op { id: Id; f: string; v?: unknown; was?: unknown; src?: Stamp; wasSrc?: Stamp; over?: Stamp[]; under?: Stamp; made?: true; blank?: true; wasAt?: Stamp; also?: { v: unknown; src: Stamp }[] }
/** part: the audience this piece is locked for. old: its values have been dropped, so it can no longer be undone. */
/** got: it came from a guest, and when it arrived here, in milliseconds. This device writes it down for itself and tells nobody. */
export interface Change { at: Stamp; by: Id; from?: Id; undoes?: Stamp; say?: string; part?: Id; forget?: Id[]; old?: true; got?: number; ops: Op[] }

interface Version { at: Stamp; src: Stamp; v: unknown; under?: Stamp }
/** at: who wins. src: which change this VALUE first came from. more: other versions of a person's words, still standing. dead: replaced before they arrived.
 * hides: on `gone`, the words it knew of. Words from a device it had not heard from keep the record in sight. */
export interface Reg { at: Stamp; src: Stamp; more?: Version[]; dead?: Stamp[]; hides?: Stamp[]; under?: Stamp }
/** The registers of a record that one change wrote: its stamp, and the names of the fields with a space between. */
export type Written = [Stamp, string];
export interface Snapshot { recs: Rec[]; regs: [Id, Record<string, Reg>][]; forgotten: Id[]; seen: [string, Stamp][]; floor?: [string, Stamp][]; gaps?: Gap[] }
/** Changes that this device never got, though it has later ones: a box that did not open, `id`. They are those of device `d` after `from` and before `to`; without `to` none came later yet.
 *  `over`: words among them that someone has replaced since, as a later change says. Those are known to be gone. */
export interface Gap { id: string; d: string; from: Stamp; to?: Stamp; over?: string[] }
/** One version of one field. A stamp alone is not enough: one change may write many records. */
const wordAt = (at: Stamp, id: Id, f: string): string => `${at} ${id} ${f}`;
const inGap = (g: Gap, at: Stamp): boolean => g.d === deviceOf(at) && at > g.from && (!g.to || at < g.to);
/** What has been written since the last `drain`: which records, which entries of the log, and whether what this device has seen moved.
 * A snapshot can change no record and still move that. */
export interface Dirty { recs: Set<Id>; log: Set<string>; seen: boolean }
const keyOf = (c: Change) => c.part ? `${c.at}|${c.part}` : c.at;

/** The same text for the same value, whatever order its keys were written in. Absent is not null: a task nobody holds (null) is not a task that is not shared (absent). */
export const canon = (v: unknown): string => JSON.stringify(v, (_, x) =>
  x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).filter(([, y]) => y !== undefined).sort(([a], [b]) => (a < b ? -1 : 1))) : x) ?? 'absent';
const same = (a: unknown, b: unknown) => a === b || canon(a) === canon(b);
/** Every key of a change, a write or a register that holds stamps. */
const STAMPS = new Set(['at', 'undoes', 'src', 'wasSrc', 'over', 'under', 'dead', 'hides']);
const versionOf = (r: Reg, v: unknown): Version => ({ at: r.at, src: r.src, v, ...(r.under ? { under: r.under } : {}) });
/** Fields the index looks at. */
const INDEXED = new Set(['role', 'from', 'when', 'thing', 'effects']);
const drops = (f: string, v: unknown) => v === undefined || (v === null && f !== 'holder');

/** How long what stood somewhere before a change can be had back. */
export const UNDO_DAYS = 30;
/** Is this from one of these devices, or put back from one of theirs? */
const by = (x: { at: Stamp; src?: Stamp }, tags: ReadonlySet<string>): boolean => tags.has(deviceOf(x.at)) || (!!x.src && tags.has(deviceOf(x.src)));
type Own = (id: Id, f: string, rec: Record<string, unknown> | undefined) => boolean;
type Had = Map<string, { c: Change; o: Op }[]>;
/** How far ahead a guest's change may be dated and still wait for its day. What is later than that never comes. */
const AHEAD = 2 * 366 * 86_400_000, DAY = 86_400_000;
/** What is left of a change after that: that it was made, by whom, and which fields it wrote. No value. */
const slim = (c: Change): Change => ({ ...c, old: true, ops: c.ops.map(({ id, f }) => ({ id, f })) });
/**
 * The changes as a person may see them: one that is older than thirty days comes without its values, by its date and by nothing else, whether they have left the disk already or not.
 * Undo, a page and an export read here. The store itself, and everything that sends, merges or folds, reads `log`, as it lies there: two devices whose clocks differ must not work with two histories.
 *
 * What this device wrote since it was opened is not old, whatever its clock says. A phone that is set a month ahead by mistake can still undo what was said a minute ago.
 */
export class History {
  private log: ReadonlyMap<string, Change>; private wrote = new Map<Stamp, number>();
  /** The clock of the dates. */
  now: () => number;
  /** How long this has been open, in milliseconds, by something that nobody can set. Until somebody gives one it is the clock. */
  open: () => number;
  constructor(log: ReadonlyMap<string, Change>, now: () => number) { this.log = log; this.now = now; this.open = now; }
  /** Written here and now. */
  add(at: Stamp): void { this.wrote.set(at, this.open()); }
  moved(to: ReadonlyMap<Stamp, Stamp>): void { for (const [was, at] of to) { const n = this.wrote.get(was); if (n !== undefined) this.wrote.set(at, n); } }
  /** The stamp before which everything is old, by this clock. */
  static before(now: number): Stamp { const at = now - UNDO_DAYS * 86_400_000; return at > 0 ? stampOf(at * 1000, '') : ''; }
  isOld(c: Change, limit = History.before(this.now())): boolean { if (!c.old && c.got !== undefined) return c.got * 1000 < timeOf(limit); if (c.old || c.at >= limit) return !!c.old; const n = this.wrote.get(c.at); return n === undefined || this.open() - n >= UNDO_DAYS * 86_400_000; }
  get(k: string): Change | undefined { const c = this.log.get(k); return c && !c.old && this.isOld(c) ? slim(c) : c; }
  *entries(): Generator<[string, Change]> { const limit = History.before(this.now()); for (const [k, c] of this.log) yield [k, !c.old && this.isOld(c, limit) ? slim(c) : c]; }
  *values(): Generator<Change> { for (const [, c] of this.entries()) yield c; }
  [Symbol.iterator](): Generator<[string, Change]> { return this.entries(); }
}
/** The registers of every record. Measured with 50,000 records they were half of all that the engine held, because each field carried its stamp twice
 *  and nearly every record was written by one change, or by two. So a record at rest keeps its field names, in a list that all records of its shape
 *  share, and its stamps once. It is opened when it is asked for, and closed again by `rest`. */
class Registers {
  private readonly all = new Map<Id, Record<string, Reg> | Resting>();
  private readonly shapes = new Map<string, readonly string[]>();
  private readonly open = new Set<Id>();
  constructor(from: Iterable<[Id, Record<string, Reg> | Written]> = []) {
    const known = new Map<string, readonly string[]>();
    for (const [id, r] of from) if (Array.isArray(r)) {
      let names = known.get(r[1]); if (!names) { const own = r[1].split(' '), key = own.join(); names = this.shapes.get(key) ?? own; this.shapes.set(key, names); known.set(r[1], names); }
      this.all.set(id, new Resting(names, r[0]));
    } else this.all.set(id, this.close(r));
  }
  get size(): number { return this.all.size; }
  /** What comes back may be changed only after it was put in with `set`. */
  get(id: Id): Record<string, Reg> | undefined { const r = this.all.get(id); return r instanceof Resting ? r.regs() : r; }
  set(id: Id, r: Record<string, Reg>): void { this.all.set(id, r); this.open.add(id); }
  has(id: Id): boolean { return this.all.has(id); }
  delete(id: Id): void { this.all.delete(id); this.open.delete(id); }
  *[Symbol.iterator](): Generator<[Id, Record<string, Reg>]> { for (const [id, r] of this.all) yield [id, r instanceof Resting ? r.regs() : r]; }
  rest(): void { for (const id of this.open) { const r = this.all.get(id); if (r && !(r instanceof Resting)) this.all.set(id, this.close(r)); } this.open.clear(); }
  private close(r: Record<string, Reg>): Record<string, Reg> | Resting {
    const names = Object.keys(r), at = names.map((f) => r[f].at); if (!names.length || names.some((f) => Object.keys(r[f]).length !== 2 || r[f].src !== r[f].at)) return r;      // put back by an undo, or words with another version: as it is
    const key = names.join(), shape = this.shapes.get(key) ?? names; if (shape === names) this.shapes.set(key, names); return new Resting(shape, at.every((x) => x === at[0]) ? at[0] : at);
  }
}
class Resting {
  private readonly names: readonly string[];
  private readonly at: Stamp | Stamp[];
  constructor(names: readonly string[], at: Stamp | Stamp[]) { this.names = names; this.at = at; }
  regs(): Record<string, Reg> { const out: Record<string, Reg> = {}; for (let i = 0; i < this.names.length; i++) { const at = typeof this.at === 'string' ? this.at : this.at[i]; out[this.names[i]] = { at, src: at }; } return out; }
}

/** The fields that name another record. */
const NAMES = new Set(['id', 'thing', 'parent', 'serves', 'about', 'holder', 'with', 'replaces', 'copyOf', 'instead', 'of']);
/** The same record, where some others have another id now. Words are never touched. */
function renamed<T>(x: T, now: (id: Id) => Id): T {
  if (Array.isArray(x)) return x.map((y) => renamed(y, now)) as T; if (!x || typeof x !== 'object') return x;
  return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, typeof v === 'string' ? NAMES.has(k) ? now(v) : v : renamed(v, now)])) as T;
}
/** Is this the record with that name: `address`, or the one that took its place after it was forgotten. */
export const goesBy = (id: Id | undefined, name: Id): boolean => id === name || (!!id && id.startsWith(`${name}~`));

export class Store {
  recs = new Map<Id, Rec>();
  regs = new Registers();
  /** Every change, as it lies there. What a person is shown of it is `history`. */
  log = new Map<string, Change>();
  history: History;
  forgotten = new Set<Id>();
  /** The newest stamp taken in from each device. Each device's changes arrive in order, so everything older has been seen too. */
  seen = new Map<string, Stamp>();
  /** What came inside a snapshot. A change from before it is already in the records, and its words may since have been replaced: it is not taken in twice. */
  floor = new Map<string, Stamp>();
  /** The holes in `seen`. Without them this device would say that it had read words, and replaced them, that it never had. */
  gaps: Gap[] = [];
  /** While another device's state is only half here: the versions of words replaced meanwhile. A later piece, or a newer state that
   *  takes its place, still holds them, and must not bring them back. */
  halfway?: Set<string>;
  device: string;
  private last = 0;
  private dirty: Dirty = { recs: new Set(), log: new Set(), seen: false };
  private readonly now: () => number;
  // Kept beside the records so that a day or a line is a lookup and not a walk through a whole life.
  private thingIds = new Set<Id>();
  private byDay = new Map<Day, Set<Id>>();
  private byThing = new Map<Id, Set<Id>>();
  private bySource = new Map<Id, Set<Id>>();
  /** The changes each sentence made, and the ones that undid a change, by their key in the log. */
  private made = new Map<Id, string[]>();
  private undoings = new Map<Stamp, string[]>();
  /** Stretches asked for since the last write. Weighing a week asks for the same ones hundreds of times. */
  private asked = new Map<string, Happening[]>();
  private lists = new Map<Role | undefined, Thing[]>();
  private sums = new Map<string, unknown>();
  /** `lists`: a thing was written. A happening leaves the lists of things as they are. */
  private stale(lists = true): void { this.asked.clear(); if (lists) this.lists.clear(); this.sums.clear(); }
  /** Something worked out from the records alone, kept until the next write. What comes back is shared, so it is never changed. */
  once<T>(what: string, work: () => T): T { if (!this.sums.has(what)) this.sums.set(what, work()); return this.sums.get(what) as T; }

  /** What must be true of a record written here. Set by whoever knows the day. What another device wrote comes in all the same, or the devices would differ. */
  rule?: (r: Rec, get: (id: Id) => Rec | undefined) => string[];
  /** device: this device's tag. now: the wall clock in milliseconds. Both are handed in: the core reads no clock. */
  constructor(device: string, now: () => number) { this.device = device; this.now = now; this.history = new History(this.log, now); }

  // ---------- reading
  get = (id: Id): Rec | undefined => { const r = this.recs.get(this.next(id)); return r && !r.gone && !this.hidden(r) ? r : undefined; };
  /** Records that cannot be worked out. No page and no sum has them, so that one of them never takes a page with it. They are kept, they are synced, and the bell names them. */
  private odd = new Set<Id>();
  private left = new Map<Id, Rec>();
  /** What a trial leaves out, while the record is looked for that a page fails on. */
  private blind?: Set<Id>;
  private hidden(r: Rec): boolean { return this.odd.has(r.id) || this.left.get(r.id) === r || !!this.blind?.has(r.id); }
  aside(): Rec[] { return [...new Set([...this.odd, ...this.left.keys()])].map((id) => this.recs.get(id)).filter((r): r is Rec => !!r && !r.gone && this.hidden(r)); }
  /** Leave this one out from now on, until it is written anew. */
  leave(id: Id): void { const r = this.recs.get(id); if (r) { this.left.set(id, r); this.stale(); } }
  /** What comes out when these are not there. */
  without<T>(ids: Iterable<Id>, work: () => T): T { this.blind = new Set(ids); this.stale(); try { return work(); } finally { this.blind = undefined; this.stale(); } }
  private judge(r: Rec): void { if (r.gone || sound(r)) this.odd.delete(r.id); else this.odd.add(r.id); }
  /** It is there, and only a newer Vidura can read it. No page finds it, so a page may want to make it afresh, and a paper that is read again would. Neither may:
   *  `commit` leaves it out and `undo` leaves it alone, and it is whole when this one is updated. */
  newer(id: Id): boolean { const r = this.recs.get(id); return !!r && !r.gone && tooNew(r); }
  /** Where a record with this name stands, or would be made. A forgotten id never comes back, so what is said again after it takes the next one:
   *  `address`, then `address~2`. Whoever asks for `address` gets the one that is there now. See docs/decisions/063. */
  next(id: Id): Id { if (!this.forgotten.has(id)) return id; const base = id.replace(/~\d+$/, ''); let n = +(id.match(/~(\d+)$/)?.[1] ?? 1), x = id; while (this.forgotten.has(x)) x = `${base}~${++n}`; return x; }
  /** The thing, or undefined. */
  find(id: Id | undefined): Thing | undefined { const r = id === undefined ? undefined : this.get(id); return r && isThing(r) ? r : undefined; }
  thing(id: Id): Thing { const t = this.find(id); if (!t) throw new Error('no such thing'); return t; }
  /** Every thing, or every thing of one role. The lists are kept until the next write: one page asks for them dozens of times. */
  things(role?: Role): readonly Thing[] {
    let known = this.lists.get(role); if (known) return known;
    known = role ? this.things().filter((t) => t.role === role) : [...this.thingIds].map((id) => this.recs.get(id) as Thing).filter((t) => !t.gone && !this.hidden(t)); this.lists.set(role, known); return known;
  }
  *haps(): Generator<Happening> { for (const r of this.recs.values()) if (!r.gone && !isThing(r) && !this.hidden(r)) yield r; }
  /** Every happening that is an occurrence of this thing, hangs on it, or has an effect on it. */
  touching(id: Id): Happening[] { return this.pick(this.byThing.get(this.next(id))) as Happening[]; }
  /** Every record this sentence, mail or note stands behind. */
  witnessedBy(source: Id): Rec[] { return this.pick(this.bySource.get(this.next(source))); }
  private pick(ids: Set<Id> | undefined): Rec[] { return [...ids ?? []].map((id) => this.recs.get(id)!).filter((r) => !r.gone && !this.hidden(r)); }

  /**
   * Everything on days a..b: stored happenings, plus rhythm occurrences nobody has touched yet.
   * Leaving one out for good is state 'skipped', never `gone`: gone means "as if never touched", so the rule shows it again.
   */
  between(a: Day, b: Day): Happening[] {
    const key = `${a}${b}`, known = this.asked.get(key); if (known) return [...known]; const out: Happening[] = [];
    if (dayNo(b) - dayNo(a) < this.byDay.size) for (let d = a; d <= b; d = addDays(d, 1)) out.push(...this.pick(this.byDay.get(d)) as Happening[]);
    else for (const [d, ids] of this.byDay) if (d >= a && d <= b) out.push(...this.pick(ids) as Happening[]);
    for (const t of this.things('rhythm')) if (t.state !== 'dropped' && t.rule)
      for (const d of days(t.rule, a, b)) { const r = this.recs.get(this.next(occ(t.id, d))); if (!r || r.gone || !('act' in r)) out.push(occurrence(t, d)); }
    const at = (h: Happening) => h.when.start ?? h.when.day; out.sort((x, y) => (at(x) < at(y) ? -1 : at(x) > at(y) ? 1 : x.id < y.id ? -1 : 1));
    if (this.asked.size > 500) this.asked.clear(); this.asked.set(key, out); return [...out];
  }

  /** Other versions of a person's words that two devices wrote without seeing each other, newest first. */
  versions(id: Id, f: string): { at: Stamp; v: unknown }[] { return (this.regs.get(id)?.[f]?.more ?? []).map(({ at, v }) => ({ at, v })); }

  /** The change this value was written by. */
  wrote(id: Id, f: string): Stamp | undefined { return this.regs.get(id)?.[f]?.at; }
  /** The changes that wrote this record, oldest first: when it was made, changed, taken back. */
  writes(name: Id): readonly Stamp[] { const id = this.next(name); return this.once(`writes ${id}`, () => { const out: Stamp[] = []; for (const c of this.log.values()) if (c.ops.some((o) => o.id === id)) out.push(c.at); return out.sort(); }); }

  /** What this sentence, mail or note changed, in the order it came. Undoing something is not counted. */
  causedBy(source: Id): Change[] { return (this.made.get(source) ?? []).map((k) => this.log.get(k)!); }
  undone(at: Stamp): boolean { return this.undoings.has(at); }
  private note(key: string, c: Change): void {
    const add = (m: Map<string, string[]>, k: string) => { const had = m.get(k); if (had) had.push(key); else m.set(k, [key]); };
    if (c.undoes) add(this.undoings, c.undoes); else if (c.from) add(this.made, c.from);
  }

  // ---------- writing
  /** t = max(last + 1, wall clock). So an edit made after seeing another always wins, even when a clock is a year out. */
  private stamp(): Stamp { this.last = Math.max(this.last + 1, this.now() * 1000); const at = stampOf(this.last, this.device); this.history.add(at); return at; }

  /** Write records as they should now be. Only the fields that differ become ops. When nothing differs, `at` is empty: no stamp is taken,
   *  nothing is written, and there is nothing to send. */
  commit(by: Id, wanted: (Rec | { id: Id; gone: true })[], meta: { from?: Id; say?: string } = {}): Change {
    const next = this.again(wanted).filter((r) => !this.newer(r.id)); this.hold(next); const ops: Op[] = [];
    // A record named twice counts once, as it was named last. Two writes of one field under one stamp would end differently on different devices.
    for (const r of new Map(next.map((x) => [x.id, x])).values()) {
      const old = (this.recs.get(r.id) ?? {}) as Record<string, unknown>, neu = r as unknown as Record<string, unknown>, regs = this.regs.get(r.id);
      const keys = 'gone' in r && Object.keys(r).length === 2 ? ['gone'] : new Set([...Object.keys(old), ...Object.keys(neu)]);
      for (const f of keys) if (f !== 'id' && !same(old[f], neu[f])) ops.push({ id: r.id, f, v: neu[f], was: old[f], ...(regs?.[f] ? { wasSrc: regs[f].src } : {}), ...(isWords(f) ? { ...(regs?.[f] ? { over: [regs[f].at] } : {}), ...(neu.gone ? this.under(r.id) : {}) } : f === 'gone' && neu[f] ? { over: this.standing(r.id).map((x) => x.at) } : {}) });
    }
    const c: Change = { at: ops.length ? this.stamp() : '', by, ...meta, ops }; this.receive(c); return c;
  }

  /** What a person says or does again after it was forgotten is new, and takes the next id, with whatever names it in the same change. What a source brings
   *  again (a mail, a statement, the phone, something worked out about them) stays forgotten and is left out, so a change without ops says that nothing was kept. */
  private again(wanted: (Rec | { id: Id; gone: true })[]): (Rec | { id: Id; gone: true })[] {
    if (!this.forgotten.size) return wanted;
    const anew = (r: Rec | { id: Id; gone: true }) => !r.gone && (('via' in r && (r.via === 'said' || r.via === 'sent')) || ('act' in r && r.act === 'do' && r.via === 'worked')), to = new Map(wanted.filter((r) => this.forgotten.has(r.id) && anew(r)).map((r) => [r.id, this.next(r.id)]));
    // A new record that names a forgotten one means the one that stands there now. What was written before keeps what it named.
    const now = (id: Id) => to.get(id) ?? (this.forgotten.has(id) && this.get(id) ? this.next(id) : id), only = (id: Id) => to.get(id) ?? id;
    return wanted.filter((r) => !this.forgotten.has(r.id) || to.has(r.id)).map((r) => (r.gone ? r : renamed(r, this.recs.has(r.id) ? only : now)));
  }

  /** Nothing is written if one of the records would break a rule that it kept until now. What was broken before, by another device, can still be changed. */
  private hold(next: (Rec | { id: Id; gone: true })[]): void {
    if (!this.rule) return; const { rule } = this, by = new Map(next.map((r) => [r.id, r])), had = (id: Id) => this.get(id), will = (id: Id) => { const r = by.get(id); return !r ? had(id) : r.gone ? undefined : r as Rec; };
    for (const id of by.keys()) { const r = will(id), old = had(id); if (!r) continue; const before = new Set(old && rule(old, had)), bad = rule(r, will).filter((w) => !before.has(w)); if (bad.length) throw new Error(`not written: ${bad.length} rules would be broken`); }
  }

  /** Settle two versions of a person's words: this text stands, and every other version is knowingly replaced. */
  settle(by: Id, id: Id, f: string, v: unknown): Change {
    const reg = this.regs.get(id)![f], was = (this.recs.get(id) as unknown as Record<string, unknown>)[f];
    const c: Change = { at: this.stamp(), by, ops: [{ id, f, v, was, wasSrc: reg.src, over: [reg.at, ...(reg.more ?? []).map((m) => m.at)] }] }; this.receive(c); return c;
  }

  /** The same door for my own changes and everyone else's. Any order, any number of times, same result. Returns the records it touched. */
  receive(c: Change): Set<Id> {
    const touched = new Set<Id>(), key = keyOf(c);
    // A change that changes nothing is nobody's: were its stamp remembered here, and not by the device that made it, the next real change
    // under that stamp would be taken for one already here, and its words lost.
    if (!c.ops.length && !c.forget && !c.undoes) return touched;
    this.last = Math.max(this.last, timeOf(c.at));
    if (this.log.has(key) || c.at <= (this.floor.get(deviceOf(c.at)) ?? '') || this.echo(c)) return touched;
    if (c.at > (this.seen.get(deviceOf(c.at)) ?? '')) { for (const g of this.gaps) if (g.d === deviceOf(c.at) && !g.to) g.to = c.at; this.seen.set(deviceOf(c.at), c.at); this.dirty.seen = true; }
    if (c.forget) { for (const id of c.forget) { this.erase(id); touched.add(id); } for (const id of this.untake(deviceOf(c.at) !== this.device)) touched.add(id); }
    let same = true; const ops: Op[] = [];
    for (const o of c.ops) { const x = this.forgotten.has(o.id) ? undefined : this.cleanOp(o, deviceOf(c.at) !== this.device); if (x) ops.push(x); if (x !== o) same = false; }
    this.log.set(key, same ? c : { ...c, ops }); this.dirty.log.add(key); this.note(key, c); this.stale(false);                 // also when every write in it lost: it is in the log all the same
    for (const o of ops) { this.apply(c.at, o); touched.add(o.id); this.dirty.recs.add(o.id); }
    this.regs.rest(); return touched;
  }
  /** Everything written since the last time, once. Whoever keeps the records on disk asks after each change. */
  /** My own changes since the last `drain` that came after this stamp. Only what the log holds may be sent. */
  written(after: Stamp): Change[] { return [...this.dirty.log].map((k) => this.log.get(k)).filter((c): c is Change => !!c && !c.old && c.at > after && deviceOf(c.at) === this.device).sort((a, b) => (a.at < b.at ? -1 : 1)); }
  /**
   * The records as if they had just been written, for a device that was used alone and now joins a vault. The old log cannot be sent: values older than
   * a month have left it, and what was replaced or forgotten since has no business leaving the device. Each value keeps its stamp, so nothing is reordered.
   */
  retold(): Change[] {
    const at = new Map<Stamp, Change>(), of = (s: Stamp): Change => at.get(s) ?? at.set(s, { at: s, by: this.log.get(s)?.by ?? '', old: true, ops: [] }).get(s)!;
    for (const [id, regs] of this.regs) { const rec = this.recs.get(id) as unknown as Record<string, unknown> | undefined;
      for (const [f, r] of Object.entries(regs)) {
        if (!r.at) continue; const op = (x: Version | Reg, v: unknown): Op => ({ id, f, v, ...(x.src === x.at ? {} : { src: x.src }), ...(x.under ? { under: x.under } : {}) });
        if (f === 'gone') of(r.at).ops.push({ ...op(r, r.hides ? true : undefined), ...(r.hides ? { over: r.hides } : {}) });
        else { of(r.at).ops.push(op(r, rec?.[f])); for (const m of r.more ?? []) of(m.at).ops.push(op(m, m.v)); }
      } }
    for (const c of this.log.values()) if (c.forget) of(c.at).forget = c.forget;
    return [...at.values()].sort((a, b) => (a.at < b.at ? -1 : 1));
  }
  drain(): Dirty { const d = this.dirty; this.dirty = { recs: new Set(), log: new Set(), seen: false }; return d; }
  /** My own change, back from the shared log: a piece of something this device already holds whole. */
  private echo(c: Change): boolean {
    const whole = c.part ? this.log.get(c.at) : undefined;
    return !!whole && !whole.part && c.ops.every((o) => whole.ops.some((x) => x.id === o.id && x.f === o.f));
  }
  private apply(at: Stamp, o: Op): void {
    const regs = this.regs.get(o.id) ?? {}, cur = regs[o.f], mine: Version = { at, src: o.src ?? at, v: o.v, ...(o.under ? { under: o.under } : {}) };
    this.regs.set(o.id, regs);
    if (o.f === 'gone') { if (!cur || cur.at < at) { regs.gone = { at, src: mine.src, ...(o.v ? { hides: o.over ?? [] } : {}) }; this.hide(o.id); } return; }
    if (!isWords(o.f)) { if (!cur || cur.at < at) { regs[o.f] = { at, src: mine.src }; this.write(o.id, o.f, o.v); } return; }
    // Words: every version stands until someone who had it in front of them replaces it. The newest one is shown.
    const now = (this.recs.get(o.id) as unknown as Record<string, unknown> | undefined)?.[o.f], over = new Set(o.over ?? []), dead = new Set(cur?.dead ?? []);
    const standing: Version[] = cur?.at ? [versionOf(cur, now), ...(cur.more ?? [])] : [];
    if (this.halfway) for (const s of over) this.halfway.add(wordAt(s, o.id, o.f));
    for (const g of this.gaps) for (const s of over) { const word = wordAt(s, o.id, o.f); if (inGap(g, s) && !g.over?.includes(word)) { g.over = [...g.over ?? [], word]; this.dirty.seen = true; } }
    for (const s of over) if (!standing.some((x) => x.at === s)) dead.add(s);
    if (!dead.delete(at)) standing.push(mine);
    const left = standing.filter((x) => !over.has(x.at)).sort((a, b) => (a.at < b.at ? 1 : -1)), [top, ...more] = left;
    regs[o.f] = { at: top?.at ?? '', src: top?.src ?? '', ...(top?.under ? { under: top.under } : {}), ...(more.length ? { more } : {}), ...(dead.size ? { dead: [...dead].sort() } : {}) };
    this.write(o.id, o.f, top?.v); this.hide(o.id);
  }
  /** Every version of a person's words that stands on this record. */
  private standing(id: Id): { at: Stamp; src: Stamp; under?: Stamp }[] { return Object.entries(this.regs.get(id) ?? {}).flatMap(([f, r]) => isWords(f) && r.at ? [r, ...(r.more ?? [])] : []); }
  private under(id: Id): { under?: Stamp } { return this.recs.get(id)?.gone ? { under: this.regs.get(id)!.gone.at } : {}; }
  /** `gone` is worked out from the registers and never merged as a value, so it comes out the same in whatever order the changes arrive. */
  private hide(id: Id): void {
    const reg = this.regs.get(id)?.gone, hides = reg?.hides, gone = !!hides && this.standing(id).every((x) => hides.includes(x.at) || x.under === reg.at);
    if (gone !== !!this.recs.get(id)?.gone || !this.recs.has(id)) this.write(id, 'gone', gone || undefined);
  }
  private write(id: Id, f: string, v: unknown): void {
    const old = this.recs.get(id), r = { ...(old ?? { id }) } as Record<string, unknown>;
    if (drops(f, v)) delete r[f]; else r[f] = v;
    if (INDEXED.has(f)) this.put(r as unknown as Rec, old); else { this.stale(isThing(r as unknown as Rec)); this.recs.set(id, r as unknown as Rec); this.judge(r as unknown as Rec); }
  }

  /**
   * Undo = a new change that puts back every field this change still owns. A field written since, by anyone, is left
   * alone and named, so nobody's later work is lost. A record the change made is marked gone, not half-emptied.
   */
  undo(at: Stamp, by: Id): { change: Change; kept: Op[] } {
    const parts = [...this.log].filter(([k]) => k === at || k.startsWith(at + '|')).map(([, x]) => x);   // one sentence may live in two logs; it is still one undo
    if (!parts.length || parts.some((p) => p.old || p.forget)) throw new Error('nothing to undo');
    const every = parts.flatMap((x) => x.ops), all = every.filter((o) => !this.newer(o.id)), ops: Op[] = [], kept: Op[] = every.filter((o) => this.newer(o.id)), src = (id: Id, f: string) => this.regs.get(id)?.[f]?.src;
    const made = new Set(all.filter((o) => (o.f === 'role' || o.f === 'act') && o.was === undefined && o.wasSrc === undefined).map((o) => o.id));
    const back = (id: Id, f: string, v: unknown, was: unknown, more: Partial<Op>) => ops.push({ id, f, v, was, ...(isWords(f) ? { over: [this.regs.get(id)![f].at], ...this.under(id) } : f === 'gone' && v ? { over: this.standing(id).map((x) => x.at) } : {}), ...more });
    for (const id of made) {
      const touched = all.filter((o) => o.id === id && src(id, o.f) !== at);
      if (touched.length) kept.push(...touched); else back(id, 'gone', true, undefined, { wasSrc: src(id, 'gone'), over: this.standing(id).filter((x) => x.src === at).map((x) => x.at) });
    }
    for (const o of all) {
      if (made.has(o.id)) continue;
      if (src(o.id, o.f) !== (o.src ?? at)) kept.push(o);                      // o.src: undoing an undo
      else back(o.id, o.f, o.was, o.v, { src: o.wasSrc ?? '0', wasSrc: o.src ?? at });
    }
    const change: Change = { at: this.stamp(), by, undoes: at, ops }; this.receive(change); return { change, kept };
  }

  /**
   * What a guest wrote (docs/decisions/140), after `fromGuest` has read it. What stood there before is what stood HERE, before any guest, and is written down with the change now. Its thirty
   * days run from its arrival. A guest never stands beside or behind a guest: of theirs only the newest counts, whatever they say, so there is never more than one to take back.
   */
  guest(c: Change, guests: ReadonlySet<string>): Set<Id> {
    this.release(); const early = timeOf(c.at) - this.now() * 1000;
    if (early > DAY * 1000) { if (early < AHEAD * 1000 && this.held.length < 1000 && !this.held.some((h) => h.c.at === c.at)) { this.held.push({ c, guests: [...guests] }); this.dirty.seen = true; } return new Set(); }
    const ops: Op[] = [];
    for (const o of c.ops) {
      const regs = this.regs.get(o.id), cur = regs?.[o.f], all = cur?.at ? [cur, ...(cur.more ?? [])] : [], theirs = all.filter((x) => by(x, guests)), hers = all.filter((x) => !by(x, guests));
      if (theirs.some((x) => x.at >= c.at)) continue;
      const op: Op = { ...o, ...(isWords(o.f) && theirs.length ? { over: [...new Set([...o.over ?? [], ...theirs.map((x) => x.at)])] } : {}) };
      const last = theirs[0] && this.opAt(theirs[0].at, o.id, o.f), rec = this.recs.get(o.id) as unknown as Record<string, unknown> | undefined;
      if (hers.length) { const [top, ...more] = hers, killed = more.filter((x) => op.over?.includes(x.at)) as Version[]; op.was = o.f === 'gone' ? !!(top as Reg).hides || undefined : top === cur ? rec?.[o.f] : (top as Version).v; op.wasSrc = top.src; op.wasAt = top.at; if (killed.length) op.also = killed.map(({ v, src }) => ({ v, src })); }
      else if (theirs.length) { if (last && !this.log.get(theirs[0].at)!.old) { op.was = last.was; if (last.wasSrc) op.wasSrc = last.wasSrc; if (last.wasAt) op.wasAt = last.wasAt; if (last.also) op.also = last.also; if (last.blank) op.blank = true; } else op.blank = true; }
      if (!regs || !Object.values(regs).some((r) => [r, ...(r.more ?? [])].some((x) => x.at && !by(x, guests)))) op.made = true;
      ops.push(op);
    }
    return this.receive({ ...c, got: this.now(), ops });
  }
  private opsOf = new WeakMap<Change, Map<string, Op>>();
  /** One write of a change that may hold very many. */
  private opAt(at: Stamp, id: Id, f: string): Op | undefined { const c = this.log.get(at); if (!c) return undefined; let all = this.opsOf.get(c); if (!all) { all = new Map(c.ops.map((o) => [`${o.id} ${o.f}`, o])); this.opsOf.set(c, all); } return all.get(`${id} ${f}`); }
  /** Changes of a guest whose clock is more than a day ahead. They wait for their day, so that nobody moves this device's clock, and so that two devices end with the same. */
  held: { c: Change; guests: string[] }[] = [];
  private release(): void { const due = this.held.filter((h) => timeOf(h.c.at) - this.now() * 1000 <= DAY * 1000); if (!due.length) return; this.held = this.held.filter((h) => !due.includes(h)); this.dirty.seen = true; for (const h of due) this.guest(h.c, new Set(h.guests)); }

  /** Every write of these records, field by field, the newest first. The whole history is gone through once. */
  private had(ids: ReadonlySet<Id>): Had {
    const out: Had = new Map(); for (const c of this.history.values()) for (const o of c.ops) if (ids.has(o.id)) { const k = `${o.id} ${o.f}`, list = out.get(k); if (list) list.push({ c, o }); else out.set(k, [{ c, o }]); }
    for (const list of out.values()) list.sort((a, b) => (a.c.at < b.c.at ? 1 : -1)); return out;
  }
  /** What stood in this field before a guest wrote there. Nothing: not known here any more. */
  private before(id: Id, f: string, tags: ReadonlySet<string>, had: Had): { v: unknown; at: Stamp; src?: Stamp; also?: { v: unknown; src: Stamp }[] } | undefined {
    let first: Op | undefined; const undone = new Set<Stamp>();
    for (const { c, o } of had.get(`${id} ${f}`) ?? []) {
      const guest = tags.has(deviceOf(c.at)); if (undone.has(c.at)) continue;
      if (guest) { if (c.old) { if (!first) return undefined; break; } first ??= o; continue; }
      // Hers, and its words have left the history. A guest's may still stand below it: words can be replaced by some that are dated earlier.
      if (c.old) { if (first) break; continue; }
      // She went back herself, and what came back was a guest's. What she had taken back does not count either.
      if (by({ at: c.at, src: o.src ?? c.at }, tags)) { if (c.undoes) undone.add(c.undoes); continue; }
      return { v: o.v, at: c.at, src: o.src ?? c.at, ...(first?.also ? { also: first.also } : {}) };
    }
    return first && !first.blank && !(first.wasSrc && tags.has(deviceOf(first.wasSrc))) ? { v: first.was, at: first.wasAt ?? '', ...(first.wasSrc ? { src: first.wasSrc } : {}), ...(first.also ? { also: first.also } : {}) } : undefined;
  }
  /** Did guests make this record, and has nobody else ever written on it? */
  private theirOwn(id: Id, tags: ReadonlySet<string>, had: Had): 'made' | 'worked on' | undefined {
    // Taking it out, or taking away what they had written there, is no work of hers on it.
    const regs = this.regs.get(id) ?? {}, rec = this.recs.get(id) as unknown as Record<string, unknown> | undefined; let made = false, hers = Object.entries(regs).some(([f, r]) => f !== 'gone' && ((r.at && !by(r, tags) && rec?.[f] !== undefined) || (r.more ?? []).some((x) => !by(x, tags) && x.v !== undefined)));
    for (const f of new Set([...Object.keys(regs), 'role', 'act'])) for (const { c, o } of had.get(`${id} ${f}`) ?? []) { if (tags.has(deviceOf(c.at))) made ||= !!o.made; else hers ||= f !== 'gone' && (!!c.old || (o.v !== undefined && !by({ at: c.at, src: o.src }, tags))); }
    return !made ? undefined : hers ? 'worked on' : 'made';
  }
  /** The records in which something of these devices stands now, and the newest stamp of theirs in each. `own`: what is not to be counted. */
  standsOf(tags: ReadonlySet<string>, own?: Own): Map<Id, Stamp> {
    const out = new Map<Id, Stamp>(), gone = new Set<Id>(); if (!tags.size) return out;
    for (const [id, regs] of this.regs) {
      const rec = this.recs.get(id) as unknown as Record<string, unknown> | undefined;
      if (rec?.gone) { if (regs.gone?.at && !by(regs.gone, tags)) continue; gone.add(id); }                                // taken out by somebody else since: nothing of theirs is to be seen
      for (const f in regs) for (const x of [regs[f], ...(regs[f].more ?? [])]) if (x.at && by(x, tags) && !own?.(id, f, rec) && x.at > (out.get(id) ?? '')) out.set(id, x.at);
    }
    // Made and taken out again by themselves.
    if (gone.size) { const had = this.had(gone); for (const id of gone) if (this.theirOwn(id, tags, had) === 'made') out.delete(id); }
    return out;
  }
  /** Puts back what stood before these devices wrote, all of it, in as few changes as hold it. What somebody else has written since stays. `back`: the records that are as they were. `left`:
   *  those that are not, wholly or in part, because somebody has worked on what these made, or because this device does not know what stood there. */
  takeBack(tags: ReadonlySet<string>, me: Id, own?: Own): { changes: Change[]; left: Id[]; back: Id[] } {
    const left = new Set<Id>(), back: Id[] = [], changes: Change[] = [], beside: Op[] = [], outAgain: Op[] = []; let ops: Op[] = [], size = 0;
    const send = (list: Op[]) => { if (list.length) { const c: Change = { at: this.stamp(), by: me, ops: list }; this.receive(c); changes.push(c); } };
    const done = () => { send(ops); ops = []; size = 0; }, all = this.standsOf(tags, own), had = this.had(new Set(all.keys()));
    for (const id of all.keys()) {
      const regs = this.regs.get(id)!, rec = (this.recs.get(id) ?? {}) as unknown as Record<string, unknown>, one: Op[] = [], made = this.theirOwn(id, tags, had), named = own && Object.keys(regs).some((f) => own(id, f, rec)); let touched = false;
      if (this.newer(id) && !by(regs.format ?? { at: '', src: '' }, tags)) { left.add(id); continue; }
      if (made === 'made' && !named) { if (!rec.gone) one.push({ id, f: 'gone', v: true, was: undefined, ...(regs.gone ? { wasSrc: regs.gone.src } : {}), over: this.standing(id).map((x) => x.at) }); }
      else if (made === 'worked on' && !named) { left.add(id); continue; }
      else {
        // She had taken it out, and only a word of theirs keeps it in sight.
        const out = regs.gone?.hides && !by(regs.gone, tags) && this.standing(id).every((x) => by(x, tags) || regs.gone.hides!.includes(x.at) || x.under === regs.gone.at) ? { under: regs.gone.at } : undefined;
        for (const [f, r] of Object.entries(regs)) {
          const bad = [r, ...(r.more ?? [])].filter((x) => x.at && by(x, tags)); if (!bad.length || own?.(id, f, rec)) continue;
          // Of a person's words every version is kept, so what stood there may stand there still, beside theirs.
          const stands = !by(r, tags) ? { v: rec[f], src: r.src, at: r.at } : (r.more ?? []).find((x) => !by(x, tags)), known = this.before(id, f, tags, had), still = stands && known && known.at > stands.at ? undefined : stands, b = still ?? known;
          if (!b) { left.add(id); continue; }
          // What she had taken out is taken out again last, when her own words stand there, so that it hides them too.
          if (f === 'gone' && b.v) { outAgain.push({ id, f, v: true, was: rec[f], src: b.src ?? '0', wasSrc: r.src }); touched = true; continue; }
          const words = isWords(f); for (const x of words ? known?.also ?? [] : []) if (x.v !== b.v) beside.push({ id, f, v: x.v, src: x.src, ...out });
          one.push({ id, f, v: b.v, was: rec[f], src: b.src ?? '0', wasSrc: r.src, ...(words ? { over: [...new Set([r.at, ...bad.map((x) => x.at), ...(still ? [still.at] : [])])], ...(out ?? this.under(id)) } : {}) });
        }
      }
      if (!left.has(id) && (one.length || touched)) back.push(id);
      const n = JSON.stringify(one).length; if (size && size + n > 500_000) done(); ops.push(...one); size += n;
    }
    // Her other versions of the same words come first, so that the newest one stands on top. What takes theirs away comes after it.
    const main = ops; ops = []; send(beside); ops = main; done(); send(outAgain.map((o) => ({ ...o, over: this.standing(o.id).map((x) => x.at) }))); return { changes, left: [...left], back };
  }

  /**
   * Forget is not undo. The words go from the record, from every old change that carried them (each op holds the value before it), and from
   * anything that arrives later. Only the id stays, so nothing brings it back. A known line whose id is made from its source is not learned again.
   */
  forget(ids: Id | Id[], by: Id): Change { const c: Change = { at: this.stamp(), by, forget: [ids].flat(), ops: [] }; this.receive(c); return c; }
  private erase(id: Id): void {
    this.stale(); this.forgotten.add(id); this.dirty.recs.add(id); this.unindex(this.recs.get(id)); this.recs.delete(id); this.regs.delete(id); this.thingIds.delete(id); this.odd.delete(id); this.left.delete(id);
    for (const [k, x] of this.log) if (x.ops.some((o) => o.id === id)) { this.log.set(k, { ...x, ops: x.ops.filter((o) => o.id !== id) }); this.dirty.log.add(k); }
  }

  /** Records whose words turned up here after they had been forgotten, or in something of mine that others may have by now. Who keeps the locked copy small and clean has to hear of the forget once more. */
  private owed = new Set<Id>();
  /** These were forgotten here, and nobody has been told yet. */
  owe(ids: Iterable<Id>): void { for (const id of ids) this.owed.add(id); }
  owes(): Id[] { const ids = [...this.owed]; this.owed.clear(); return ids; }
  private clean(f: string, v: unknown, owe: boolean): unknown { return this.forgotten.size && holdsTaken(f) ? untaken(f, v, (id) => this.forgotten.has(id), (id) => { if (owe) this.owed.add(id); }) : v; }
  private cleanOp(o: Op, owe: boolean): Op { if (!holdsTaken(o.f)) return o; const v = this.clean(o.f, o.v, owe), was = this.clean(o.f, o.was, owe); return v === o.v && was === o.was ? o : { ...o, ...(o.v === undefined ? {} : { v }), ...(o.was === undefined ? {} : { was }) }; }
  /** Something was forgotten: its words go from every question that took it along, now and in the history. Returns those sentences. `theirs`: another device said so. */
  private untake(theirs: boolean): Id[] {
    const out: Id[] = [];
    for (const r of this.recs.values()) {
      // Not asked whether it is a sentence: what made it one may still be on its way from another device.
      let next: Record<string, unknown> | undefined;
      for (const f in r) { if (!holdsTaken(f)) continue; const v = (r as unknown as Record<string, unknown>)[f], left = this.clean(f, v, theirs && deviceOf(this.regs.get(r.id)?.[f]?.at ?? '') === this.device); if (left !== v) { next ??= { ...r }; next[f] = left; } }
      if (next) { this.recs.set(r.id, next as unknown as Rec); this.dirty.recs.add(r.id); out.push(r.id); }
    }
    for (const [k, x] of this.log) { const ops = x.ops.map((o) => this.cleanOp(o, false)); if (ops.some((o, i) => o !== x.ops[i])) { this.log.set(k, { ...x, ops }); this.dirty.log.add(k); } }
    this.stale(); return out;
  }

  /** Old values leave the undo history. What stays says which fields a sentence changed, and no longer what they held. Returns the changes it emptied, `most` of them at the most. */
  trim(before: number, most = Infinity): Change[] {
    this.release(); const limit = stampOf(before * 1000, ''), out: Change[] = [];
    for (const [k, c] of this.log) if (!c.old && (c.at < limit || c.got !== undefined) && this.history.isOld(c, limit)) { if (out.length >= most) break; const less = slim(c); this.log.set(k, less); this.dirty.log.add(k); out.push(less); }
    return out;
  }

  // ---------- moving a whole life
  snapshot(): Snapshot { return { recs: [...this.recs.values()], regs: [...this.regs], forgotten: [...this.forgotten], seen: [...this.seen], ...(this.gaps.length ? { gaps: structuredClone(this.gaps) } : {}) }; }
  /** Start from what this device had saved. */
  restore(s: Omit<Snapshot, 'regs'> & { regs: [Id, Record<string, Reg> | Written][] }, log: Change[] = []): void {
    for (const r of s.recs) { this.unindex(this.recs.get(r.id)); this.recs.set(r.id, r); this.index(r, true); this.judge(r); }
    this.stale();
    this.regs = new Registers(s.regs); this.forgotten = new Set(s.forgotten); this.seen = new Map(s.seen); this.floor = new Map(s.floor); this.gaps = structuredClone(s.gaps ?? []);
    for (const c of log) { const key = keyOf(c); this.log.set(key, c); this.note(key, c); }
    for (const at of this.seen.values()) this.last = Math.max(this.last, timeOf(at));
  }
  /**
   * Take in another device's whole state, or a part of it, without losing anything that state has not seen. Returns the records it touched.
   * `before`: what this device had seen before the first part. While parts are missing, `seen` must not move, or a word in a later part
   * would look like one that was replaced here. See `mergeOf`.
   */
  join(s: Snapshot, before?: Map<string, Stamp>): Set<Id> {
    const touched = new Set<Id>(), theirs = new Map(s.seen), mine = before ?? this.seen, gaps = new Map([[theirs, s.gaps ?? []], [mine, this.gaps]]);
    // Words in a gap that a later change replaced are known to be gone, also by one who has read nothing else from that device.
    const had = (seen: Map<string, Stamp>, at: Stamp, word: string) => gaps.get(seen)!.some((g) => g.over?.includes(word)) || (at <= (seen.get(deviceOf(at)) ?? '') && !gaps.get(seen)!.some((g) => inGap(g, at)));
    const news = s.forgotten.filter((id) => !this.forgotten.has(id)); for (const id of news) { this.erase(id); touched.add(id); }
    if (news.length) for (const id of this.untake(true)) touched.add(id);
    const recs = new Map(s.recs.map((r) => [r.id, r as unknown as Record<string, unknown>]));
    for (const [id, regs] of s.regs) {
      if (this.forgotten.has(id)) continue;
      const my = this.regs.get(id) ?? {}; this.regs.set(id, my);
      for (const [f, r] of Object.entries(regs)) {
        const v = this.clean(f, recs.get(id)?.[f], true), cur = my[f];
        if (!isWords(f)) { if (!cur || cur.at < r.at) { my[f] = r; if (f !== 'gone') this.write(id, f, v); touched.add(id); } continue; }
        // A version missing on one side was replaced there if that side had seen it, and is new otherwise.
        const mineNow = (this.recs.get(id) as unknown as Record<string, unknown> | undefined)?.[f];
        const a: Version[] = cur?.at ? [versionOf(cur, mineNow), ...(cur.more ?? [])] : [], b: Version[] = r.at ? [versionOf(r, v), ...(r.more ?? [])] : [];
        const left = [...a.filter((x) => b.some((y) => y.at === x.at) || !had(theirs, x.at, wordAt(x.at, id, f))), ...b.filter((y) => !a.some((x) => x.at === y.at) && !had(mine, y.at, wordAt(y.at, id, f)) && !this.halfway?.has(wordAt(y.at, id, f)))].sort((x, y) => (x.at < y.at ? 1 : -1));
        const [top, ...more] = left; if (!top) continue;
        my[f] = { at: top.at, src: top.src, ...(top.under ? { under: top.under } : {}), ...(more.length ? { more } : {}) }; this.write(id, f, top.v); touched.add(id);
      }
      if (my.gone) this.hide(id);
    }
    this.regs.rest(); this.dirty.seen = true; if (!before) this.saw(theirs, s.gaps);
    for (const id of touched) this.dirty.recs.add(id);
    return touched;
  }
  /** The next changes of these devices are lost to this one. */
  lack(id: string, devices: string[]): void {
    for (const d of devices) if (d !== this.device && !this.gaps.some((g) => g.id === id && g.d === d)) this.gaps.push({ id, d, from: this.seen.get(d) ?? '' });
    this.dirty.seen = true;
  }
  /** Only these are still lacking: the others came with a snapshot. */
  lacking(ids: string[]): void { this.gaps = this.gaps.filter((g) => ids.includes(g.id)); this.dirty.seen = true; }
  /** Every change up to these stamps has been taken in, device by device, but for `gaps`. */
  saw(theirs: Iterable<[string, Stamp]>, gaps: Gap[] = []): void {
    this.dirty.seen = true;
    for (const g of gaps) { const own = this.gaps.find((x) => x.id === g.id && x.d === g.d); if (own) { own.to ??= g.to; if (g.over) own.over = [...new Set([...own.over ?? [], ...g.over])]; } else if (g.d !== this.device) this.gaps.push(structuredClone(g)); }
    for (const [d, at] of theirs) { for (const m of [this.seen, this.floor]) if (at > (m.get(d) ?? '')) m.set(d, at); this.last = Math.max(this.last, timeOf(at)); }
  }

  /**
   * This device has a new tag: it is a restored backup of another, or it was used alone and now joins a vault. The other device goes on
   * writing under the old one, so what nobody has seen yet moves to the new tag, or two different changes could carry one stamp.
   * `unsent`: my changes the server does not have, oldest first. They come back as they must now be sent.
   */
  renumber(device: string, unsent: Change[]): Change[] {
    const old = this.device, to = new Map(unsent.map((c) => [c.at, c.at.slice(0, 11) + device])), n = (s: Stamp) => to.get(s) ?? s;
    const all = <T extends object>(x: T): T => Object.fromEntries(Object.entries(x).map(([k, v]) => [k, STAMPS.has(k) ? (Array.isArray(v) ? v.map(n) : n(v as Stamp)) : v])) as T;
    const change = (c: Change): Change => ({ ...all(c), ops: c.ops.map(all) });
    this.device = device; this.dirty.seen = true; this.history.moved(to);
    for (const id of new Set(unsent.flatMap((c) => c.ops.map((o) => o.id)))) {
      const regs = this.regs.get(id); if (!regs) continue;
      this.regs.set(id, Object.fromEntries(Object.entries(regs).map(([f, r]) => [f, { ...all(r), ...(r.more ? { more: r.more.map(all) } : {}) }]))); this.dirty.recs.add(id);
    }
    for (const [k, c] of [...this.log]) if (to.has(c.at)) { const x = change(c); this.stale(false); this.log.delete(k); this.log.set(keyOf(x), x); this.dirty.log.add(k).add(keyOf(x)); }
    this.regs.rest(); this.made.clear(); this.undoings.clear(); for (const [k, c] of this.log) this.note(k, c);
    let had = this.floor.get(old) ?? ''; for (const c of this.log.values()) if (deviceOf(c.at) === old && c.at > had) had = c.at;
    if (had) this.seen.set(old, had); else this.seen.delete(old);
    const last = unsent.at(-1); if (last) this.seen.set(device, n(last.at));
    return unsent.map(change);
  }

  /**
   * One change, cut up for sending: a piece per audience, each to be locked with that audience's key. All pieces keep the one stamp.
   * The shared pieces carry no sentence and no wording, and never where I filed the thing. Sharing something for the first time sends all of it.
   */
  wire(c: Change): Change[] {
    const parts = new Map<Id | undefined, Op[]>(), put = (a: Id | undefined, o: Op) => (parts.get(a) ?? parts.set(a, []).get(a)!).push(o);
    for (const o of c.ops) {
      const r = this.recs.get(o.id)!; if (MINE.has(o.f) || !r.with) { put(undefined, o); continue; }
      if (o.f === 'with' && o.v) for (const [f, v] of Object.entries(r)) { if (f !== 'id' && f !== 'with' && !MINE.has(f) && !c.ops.some((x) => x.id === o.id && x.f === f)) put(r.with, { id: o.id, f, v, was: undefined }); }
      put(r.with, o);
    }
    if (!parts.has(undefined)) parts.set(undefined, []);
    return [...parts].map(([a, ops]) => a === undefined ? { ...c, ops } : { at: c.at, by: c.by, ...(c.undoes ? { undoes: c.undoes } : {}), part: a, ops });
  }

  /** What a person would see: records without the ones that are gone, and any second version of their words. Two devices agree when these are equal. */
  face(): string {
    const more = [...this.regs].flatMap(([id, regs]) => Object.entries(regs).filter(([, r]) => r.more && this.get(id)).map(([f, r]) => [id, f, r.more!.map((m) => m.v)])).sort((a, b) => (canon(a) < canon(b) ? -1 : 1));
    return canon([[...this.recs.values()].filter((r) => !r.gone).sort((a, b) => (a.id < b.id ? -1 : 1)), more]);
  }

  // ---------- the index
  private put(r: Rec, old = this.recs.get(r.id)): void { this.stale(isThing(r) || (!!old && isThing(old))); this.unindex(old); this.recs.set(r.id, r); this.index(r, true); this.judge(r); }
  private unindex(r: Rec | undefined): void { if (r) this.index(r, false); }
  private index(r: Rec, on: boolean): void {
    const mark = (m: Map<string, Set<Id>>, k: string | undefined) => { if (k === undefined) return; const s = m.get(k); if (on) (s ?? m.set(k, new Set()).get(k)!).add(r.id); else if (s?.delete(r.id) && !s.size) m.delete(k); };
    for (const w of r.from ?? []) mark(this.bySource, w.id);
    if (isThing(r)) { this.thingIds.add(r.id); return; }
    this.thingIds.delete(r.id);   // its kind may have changed
    // A happening can arrive field by field, so any of these may still be missing.
    mark(this.byDay, r.when?.day); mark(this.byThing, r.thing); for (const e of r.effects ?? []) mark(this.byThing, e.thing);
  }
}

/** The same id on every device, so two phones that touch Tuesday's guitar touch one record. */
export const occ = (rhythm: Id, slot: Day) => `${rhythm}@${slot}`;
export function occurrence(t: Thing, d: Day): Happening {
  const r = t.rule!;
  return { id: occ(t.id, d), act: 'do', by: t.by, via: t.via, thing: t.id, slot: d, state: 'planned', ...(t.with ? { with: t.with } : {}), effects: t.does ?? [],
    when: { day: d, ...(r.at ? { start: wall(d, r.at) as Wall } : {}), ...(r.minutes ? { minutes: r.minutes } : {}), ...(r.zone ? { zone: r.zone } : {}) } };
}
