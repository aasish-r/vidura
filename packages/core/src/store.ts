// One way to write: a change. One way to go back: another change.
// A change is a list of whole-field writes under one stamp, so it lands everywhere or loses field by field, never torn.
// The merge rules are R1's (docs/research/r1.md): a clock that a wrong wall clock cannot fool, words that are never dropped, a final forget.
import { isThing, MINE, sound, tooNew, isWords, type Day, type Happening, type Id, type Rec, type Role, type Thing, type Wall } from './schema.ts';
import { type Laid, type Lay, type Layer, joined, onTop, shown, stands, tooLong } from './guest.ts';
import { holdsTaken, untaken } from './taken.ts';
import { addDays, dayNo, days, wall } from './time.ts';

/** 11 base-36 characters of (milliseconds x 1000 plus a counter), then the device's tag. Sorts as text, and is good until the year 2255. */
export type Stamp = string;
export const stampOf = (t: number, device: string): Stamp => t.toString(36).padStart(11, '0') + device;
/** A stamp that is no time counts as none: one such change must not set this device's clock for good. */
export const timeOf = (s: Stamp): number => { const t = parseInt(s.slice(0, 11), 36); return Number.isSafeInteger(t) ? t : 0; };
export const deviceOf = (s: Stamp): string => s.slice(11);

/** src: which change the value first came from, when it was put back by an undo. over: for words, the versions this one knowingly replaces; for `gone`, the ones it hides.
 * under: words written on a record that was already gone, and by which `gone`. They do not bring it back.
 * ends: values of guests stood there, under these stamps, and this is the answer to them. back: the same without a word of her own: they are taken back. laid: a guest's value that her own Undo lays there again, and the stamp it had. */
export interface Op { id: Id; f: string; v?: unknown; was?: unknown; src?: Stamp; wasSrc?: Stamp; over?: Stamp[]; under?: Stamp; ends?: Stamp[]; back?: Stamp[]; laid?: Stamp }
/** part: the audience this piece is locked for. old: its values have been dropped, so it can no longer be undone. */
/** guest: a guest wrote it, so it goes into the second layer (guest.ts). got: when that came here, in milliseconds. */
export interface Change { at: Stamp; by: Id; from?: Id; undoes?: Stamp; say?: string; part?: Id; forget?: Id[]; old?: true; guest?: true; got?: number; /** What this device wrote as a guest, said once more as the person's. Nobody goes back on that. */ vouch?: true; ops: Op[] }

interface Version { at: Stamp; src: Stamp; v: unknown; under?: Stamp }
/** at: who wins. src: which change this VALUE first came from. more: other versions of a person's words, still standing. dead: replaced before they arrived.
 * hides: on `gone`, the words it knew of. Words from a device it had not heard from keep the record in sight. */
export interface Reg { at: Stamp; src: Stamp; more?: Version[]; dead?: Stamp[]; hides?: Stamp[]; under?: Stamp }
/** The registers of a record that one change wrote: its stamp, and the names of the fields with a space between. */
export type Written = [Stamp, string];
export interface Snapshot { recs: Rec[]; regs: [Id, Record<string, Reg>][]; forgotten: Id[]; seen: [string, Stamp][]; floor?: [string, Stamp][]; gaps?: Gap[]; /** The second layer, field by field. */ layer?: [Id, string, Lay][] }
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
const STAMPS = new Set(['at', 'undoes', 'src', 'wasSrc', 'over', 'under', 'dead', 'hides', 'ends', 'back', 'laid']);
const versionOf = (r: Reg, v: unknown): Version => ({ at: r.at, src: r.src, v, ...(r.under ? { under: r.under } : {}) });
type But = (id: Id, f: string, rec: Rec | undefined) => boolean;
/** Fields the index looks at. */
const INDEXED = new Set(['role', 'from', 'when', 'thing', 'effects']);
const drops = (f: string, v: unknown) => v === undefined || (v === null && f !== 'holder');

/** How long what stood somewhere before a change can be had back. */
export const UNDO_DAYS = 30;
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
  isOld(c: Change, limit = History.before(this.now())): boolean { if (c.vouch) return true; if (!c.old && c.got !== undefined) return c.got * 1000 < timeOf(limit); if (c.old || c.at >= limit) return !!c.old; const n = this.wrote.get(c.at); return n === undefined || this.open() - n >= UNDO_DAYS * 86_400_000; }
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
  /** What guests wrote, on top of the person's own. `recs` holds what is shown; while something lies on a record, her own stands in `below`. */
  layer = new Map<Id, Layer>();
  below = new Map<Id, Rec>();
  /** Is this device a guest itself? Then what it writes goes into the second layer here too, as everywhere else. */
  guest?: () => boolean;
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
  /** Not those that a guest left so: they stand in the list of what it changed, and nobody is asked to forget them. */
  aside(): Rec[] { return [...new Set([...this.odd, ...this.left.keys()])].filter((id) => !this.laidOn(id)).map((id) => this.recs.get(id)).filter((r): r is Rec => !!r && !r.gone && this.hidden(r)); }
  private laidOn(id: Id): boolean { const l = this.layer.get(id), regs = l && this.regs.get(id); return !!l && [...l].some(([f, x]) => stands(f, x, regs?.[f]).length > 0); }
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
  versions(id: Id, f: string): { at: Stamp; v: unknown }[] {
    const reg = this.regs.get(id)?.[f], more = (reg?.more ?? []).map(({ at, v }) => ({ at, v })), all = isWords(f) ? stands(f, this.layer.get(id)?.get(f), reg) : []; if (!all.length) return more;
    // Every word that stands, hers and theirs, but for the one that is shown and those that a guest's knew of and replaced.
    const every = [...(reg?.at ? [{ at: reg.at, v: this.own(id)?.[f] }] : []), ...more, ...all.map(({ at, v }) => ({ at, v }))].sort((a, b) => (a.at < b.at ? 1 : -1)), over = new Set(all.flatMap((g) => g.over ?? []));
    return every.slice(1).filter((x) => !over.has(x.at));
  }

  /** The change this value was written by. */
  wrote(id: Id, f: string): Stamp | undefined { return this.topOf(id, f)?.at ?? this.regs.get(id)?.[f]?.at; }
  /** Her own record, below whatever a guest laid on it. */
  private own(id: Id): Record<string, unknown> | undefined { return (this.layer.has(id) ? this.below.get(id) : this.recs.get(id)) as unknown as Record<string, unknown> | undefined; }
  /** What a guest wrote in this field, if that is what is shown. */
  private topOf(id: Id, f: string): Laid | undefined { return onTop(f, this.layer.get(id)?.get(f), this.regs.get(id)?.[f]); }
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
      for (const f of keys) if (f !== 'id' && !same(old[f], neu[f])) {
        const top = this.topOf(r.id, f), own = regs?.[f], standing = top ? stands(f, this.layer.get(r.id)?.get(f), own) : [];
        if (this.guest?.()) { ops.push({ id: r.id, f, v: neu[f], was: old[f], ...(isWords(f) ? { over: top ? [top.at, ...top.over ?? []].slice(0, 100) : own?.at ? [own.at] : [] } : f === 'gone' && neu[f] ? { over: this.standing(r.id).map((x) => x.at).slice(0, 200) } : {}) }); continue; }
        ops.push({ id: r.id, f, v: neu[f], was: top ? this.own(r.id)?.[f] : old[f], ...(standing.length ? { ends: standing.map((x) => x.at) } : {}), ...(regs?.[f] ? { wasSrc: regs[f].src } : {}), ...(isWords(f) ? { ...(own ? { over: [...new Set([own.at, ...this.known(own, top?.over)])] } : {}), ...(neu.gone ? this.under(r.id) : {}) } : f === 'gone' && neu[f] ? { over: this.standing(r.id).map((x) => x.at) } : {}) });
      }
    }
    const c: Change = { at: ops.length ? this.stamp() : '', by, ...meta, ...(this.guest?.() ? { guest: true as const } : {}), ops }; this.receive(c); return c;
  }

  /** Which of these stamps are versions of her words that stand here. */
  private known(reg: Reg, over: Stamp[] | undefined): Stamp[] { return over ? [reg.at, ...(reg.more ?? []).map((x) => x.at)].filter((at) => over.includes(at)) : []; }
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
    const reg = this.regs.get(id)?.[f], g = stands(f, this.layer.get(id)?.get(f), reg), all = reg?.at ? [reg.at, ...(reg.more ?? []).map((m) => m.at)] : [];
    const c: Change = this.guest?.() ? { at: this.stamp(), by, guest: true, ops: [{ id, f, v, was: (this.recs.get(id) as unknown as Record<string, unknown>)[f], over: [...all, ...g.map((x) => x.at)].slice(0, 200) }] } : { at: this.stamp(), by, ops: [{ id, f, v, was: this.own(id)?.[f], ...(reg ? { wasSrc: reg.src } : {}), over: all, ...(g.length ? { ends: g.map((x) => x.at) } : {}) }] }; this.receive(c); return c;
  }

  /** The same door for my own changes and everyone else's. Any order, any number of times, same result. Returns the records it touched. */
  receive(c: Change): Set<Id> {
    const touched = new Set<Id>(), key = keyOf(c);
    // A change that changes nothing is nobody's: were its stamp remembered here, and not by the device that made it, the next real change
    // under that stamp would be taken for one already here, and its words lost.
    if (!c.ops.length && !c.forget && !c.undoes) return touched;
    if (c.guest) return this.lay([c]);
    this.last = Math.max(this.last, timeOf(c.at));
    if (this.log.has(key) || c.at <= (this.floor.get(deviceOf(c.at)) ?? '') || this.echo(c)) return touched;
    if (c.at > (this.seen.get(deviceOf(c.at)) ?? '')) { for (const g of this.gaps) if (g.d === deviceOf(c.at) && !g.to) g.to = c.at; this.seen.set(deviceOf(c.at), c.at); this.dirty.seen = true; }
    if (c.forget) { for (const id of c.forget) { this.erase(id); touched.add(id); } for (const id of this.untake(deviceOf(c.at) !== this.device)) touched.add(id); }
    let same = true; const ops: Op[] = [];
    for (const o of c.ops) { const x = this.forgotten.has(o.id) ? undefined : this.cleanOp(o, deviceOf(c.at) !== this.device); if (x) ops.push(x); if (x !== o) same = false; }
    this.log.set(key, same ? c : { ...c, ops }); this.dirty.log.add(key); this.note(key, c); this.stale(false);                 // also when every write in it lost: it is in the log all the same
    this.atOnce(() => { for (const o of ops) { this.answer(c, o); if (!o.back && !o.laid) this.apply(c.at, o); touched.add(o.id); this.dirty.recs.add(o.id); } });
    this.regs.rest(); return touched;
  }
  /** What guests wrote. It goes into the second layer and nowhere else: it moves no clock, forgets nothing and undoes nothing. */
  lay(all: Change[]): Set<Id> {
    const touched = new Set<Id>();
    for (const c of all) {
      const mine = deviceOf(c.at) === this.device, ops: Op[] = []; if (mine) { this.last = Math.max(this.last, timeOf(c.at)); if (c.at > (this.seen.get(this.device) ?? '')) { this.seen.set(this.device, c.at); this.dirty.seen = true; } }
      for (const o of c.ops) if (!this.forgotten.has(o.id)) { const x = this.cleanOp(o, false); ops.push(x); touched.add(x.id); this.layOn(x.id, x.f, { g: { [deviceOf(c.at)]: { at: c.at, v: x.v, ...(x.over ? { over: x.over } : {}), got: this.now() } } }); }
      if (!this.log.has(c.at)) { const kept = { ...c, got: this.now(), ops }; this.log.set(c.at, kept); this.dirty.log.add(c.at); this.note(c.at, kept); }
    }
    for (const id of touched) this.show(id); return touched;
  }
  private layOn(id: Id, f: string, x: Lay): void {
    let l = this.layer.get(id); if (!l) { l = new Map(); this.layer.set(id, l); const r = this.recs.get(id); if (r) this.below.set(id, r); }
    l.set(f, joined(l.get(f), x));
  }
  /** An op of hers that says something about the second layer. */
  private answer(c: Change, o: Op): void {
    const upto = o.ends ?? o.back; if (!upto && !o.laid) return;
    // What was dated ahead lies in its old place again, and that has to be opened. Everything else gets a place under her stamp, above whatever she wrote meanwhile.
    const early = !!o.laid && o.laid > c.at, at = early ? o.laid! : c.at; this.layOn(o.id, o.f, o.laid ? { ...(early ? { open: [[at, c.at]] } : {}), g: { [deviceOf(at)]: { at, v: o.v, ...(o.over ? { over: o.over } : {}), got: this.now(), again: true } } } : { shut: upto!.map((u): [Stamp, Stamp] => [u, c.at]) }); this.show(o.id);
  }
  /** Without the values that have ended: all of them, or those that came before this. */
  private light(id: Id, f: string, x: Lay, before = Infinity): Lay {
    const now = new Set(stands(f, x, this.regs.get(id)?.[f])); if (!x.g || !Object.values(x.g).some((g) => g.v !== undefined && g.got < before && !now.has(g))) return x;
    return { ...x, g: Object.fromEntries(Object.entries(x.g).map(([tag, g]) => [tag, g.got < before && !now.has(g) ? { at: g.at, got: g.got } : g])) };
  }
  /** While much is written at once: the records that are to be worked out when it is done, each once. */
  private later?: Set<Id>;
  private atOnce(work: () => void): void { if (this.later) { work(); return; } const ids = new Set<Id>(); this.later = ids; try { work(); } finally { this.later = undefined; for (const id of ids) this.show(id); } }
  /** Works out what is shown of a record on which something lies. */
  private show(id: Id): void {
    if (this.later) { this.later.add(id); return; } const l = this.layer.get(id); if (!l) return; const r = shown(this.below.get(id), id, l, this.regs.get(id), this.standing(id).map((x) => x.at)), old = this.recs.get(id); this.dirty.recs.add(id);
    if (r) this.put(r, old); else if (old) { this.stale(); this.unindex(old); this.recs.delete(id); this.thingIds.delete(id); this.odd.delete(id); this.left.delete(id); }
  }
  /** The records in which something of a guest's stands, and when the newest of it came. `but`: what is not to be counted. */
  standsOf(but?: But): Map<Id, number> {
    const out = new Map<Id, number>();
    for (const [id, l] of this.layer) {
      const regs = this.regs.get(id), rec = this.recs.get(id), own = this.below.get(id); if (rec?.gone && (own?.gone || !own)) continue;      // taken out by herself, or made and taken out again by them
      for (const [f, x] of l) for (const g of stands(f, x, regs?.[f])) if (!but?.(id, f, rec) && g.got > (out.get(id) ?? -1)) out.set(id, g.got);
    }
    return out;
  }
  /** Ends the second layer, all of it, in as few changes as hold it. `back`: the records that are hers again. `left`: what a guest made and she has worked on since. It stays, or her work would hang on nothing. */
  takeBack(by: Id, but?: But): { changes: Change[]; back: Id[]; left: Id[] } {
    const back: Id[] = [], left: Id[] = [], changes: Change[] = []; let ops: Op[] = [];
    const done = () => { if (ops.length) { const c: Change = { at: this.stamp(), by, ops }; ops = []; this.receive(c); changes.push(c); } };
    for (const id of this.standsOf(but).keys()) {
      const regs = this.regs.get(id), rec = this.recs.get(id), own = this.below.get(id) as unknown as Record<string, unknown> | undefined;
      if (own && !own.role && !own.act && Object.keys(own).some((f) => f !== 'id' && f !== 'gone')) {
        // What hides her work, or stands over it, goes all the same.
        left.push(id); for (const [f, x] of this.layer.get(id)!) { const all = stands(f, x, regs?.[f]); if (all.length && (f === 'gone' || own[f] !== undefined)) ops.push({ id, f, back: all.map((g) => g.at) }); } continue;
      }
      for (const [f, x] of this.layer.get(id)!) { const all = stands(f, x, regs?.[f]); if (all.length && !but?.(id, f, rec)) ops.push({ id, f, back: all.map((g) => g.at) }); }
      back.push(id); if (ops.length > 4000) done();
    }
    done(); return { changes, back, left };
  }
  /** This device was used alone and comes in as a guest: what it has goes into the second layer, here as on every other device. Answers with what is to be sent. What it had forgotten stays forgotten here. */
  begins(all: Change[]): Change[] {
    const out = all.map(({ forget: _, old: __, ...c }): Change => ({ ...c, guest: true, ops: c.ops.map(({ id, f, v, over }) => ({ id, f, v, ...(over ? { over: over.slice(0, 200) } : {}) })) })).filter((c) => c.ops.length);
    // A value that is too long keeps out the change that holds it. So it goes by itself, and takes nothing along.
    const used = new Set(out.map((c) => c.at)); for (const c of [...out]) { const long = c.ops.filter((o) => tooLong(o.v)); if (!long.length || long.length === c.ops.length) continue; c.ops = c.ops.filter((o) => !tooLong(o.v)); let t = timeOf(c.at), at = c.at; while (used.has(at)) at = stampOf(++t, deviceOf(c.at)); used.add(at); out.push({ ...c, at, ops: long }); }
    out.sort((a, b) => (a.at < b.at ? -1 : 1));
    for (const [id, r] of this.recs) { this.unindex(r); this.dirty.recs.add(id); } for (const k of this.log.keys()) this.dirty.log.add(k);
    this.stale(); this.recs.clear(); this.regs = new Registers(); this.log.clear(); this.thingIds.clear(); this.odd.clear(); this.left.clear(); this.made.clear(); this.undoings.clear(); this.lay(out); return out;
  }
  /** Does something of this device's own still lie there as a guest's? */
  laidHere(): boolean { return [...this.layer].some(([id, l]) => [...l].some(([f, x]) => stands(f, x, this.regs.get(id)?.[f]).some((g) => this.mine(g)))); }
  /** Written by this device while it was a guest. What her Undo laid there again is under her stamp and a guest's all the same. */
  private mine(g: Laid): boolean { return !g.again && deviceOf(g.at) === this.device; }
  /** This device is no guest any more: what it wrote as one is the person's, and it says so. */
  vouch(by: Id): Change[] {
    const changes: Change[] = []; let ops: Op[] = [], size = 0; const done = () => { if (ops.length) { const c: Change = { at: this.stamp(), by, vouch: true, ops }; ops = []; size = 0; this.receive(c); changes.push(c); } }, bytes = new TextEncoder();
    for (const [id, l] of [...this.layer]) for (const [f, x] of [...l]) {
      const reg = this.regs.get(id)?.[f], all = stands(f, x, reg), g = all.find((y) => this.mine(y)); if (!g) continue; const op: Op = { id, f, v: g.v, ends: isWords(f) ? [g.at] : all.filter((y) => y.at <= g.at).map((y) => y.at), ...(isWords(f) ? { over: reg?.at ? this.known(reg, g.over) : [] } : f === 'gone' && g.v ? { over: this.standing(id).map((y) => y.at) } : {}) };
      // By the bytes: a letter of Hindi has three. A change that is too large would be refused, and with it everything.
      const n = bytes.encode(JSON.stringify(op)).length; if (size && size + n > 400_000) done(); ops.push(op); size += n;
    }
    done(); return changes;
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
    for (const [id, regs] of this.regs) { const rec = this.own(id);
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
    const now = this.own(o.id)?.[o.f], over = new Set(o.over ?? []), dead = new Set(cur?.dead ?? []);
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
  private under(id: Id): { under?: Stamp } { return this.own(id)?.gone && this.regs.get(id)?.gone ? { under: this.regs.get(id)!.gone.at } : {}; }
  /** `gone` is worked out from the registers and never merged as a value, so it comes out the same in whatever order the changes arrive. */
  private hide(id: Id): void {
    const reg = this.regs.get(id)?.gone, hides = reg?.hides, gone = !!hides && this.standing(id).every((x) => hides.includes(x.at) || x.under === reg.at);
    const own = this.own(id); if (gone !== !!own?.gone || !own || this.layer.has(id)) this.write(id, 'gone', gone || undefined);
  }
  private write(id: Id, f: string, v: unknown): void {
    if (this.layer.has(id)) { const b = { ...(this.below.get(id) ?? { id }) } as Record<string, unknown>; if (drops(f, v)) delete b[f]; else b[f] = v; this.below.set(id, b as unknown as Rec); this.show(id); return; }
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
    if (this.guest?.() || parts[0].guest) return this.undoLaid(at, by, parts.flatMap((x) => x.ops));
    // What she took back, or wrote over, was a guest's. It lies there again, as a guest's.
    const again = parts.flatMap((x) => x.ops).flatMap((o): Op[] => { const l = this.layer.get(o.id)?.get(o.f)?.g, done = o.ends ?? o.back, g = done && l && Object.values(l).filter((x) => done.includes(x.at) && x.v !== undefined).sort((x, y) => (x.at < y.at ? 1 : -1))[0]; if (o.laid) return [{ id: o.id, f: o.f, back: [o.laid > at ? o.laid : at] }]; return g ? [{ id: o.id, f: o.f, v: g.v, laid: g.at, ...(g.over ? { over: g.over } : {}) }] : []; });
    const every = parts.flatMap((x) => x.ops).filter((o) => !o.back && !o.laid), all = every.filter((o) => !this.newer(o.id)), ops: Op[] = [], kept: Op[] = every.filter((o) => this.newer(o.id)), src = (id: Id, f: string) => this.regs.get(id)?.[f]?.src;
    const made = new Set(all.filter((o) => (o.f === 'role' || o.f === 'act') && o.was === undefined && o.wasSrc === undefined && !o.ends).map((o) => o.id));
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
    ops.push(...again); const change: Change = { at: this.stamp(), by, undoes: at, ops }; this.receive(change); return { change, kept };
  }
  /** The same in the second layer. She ends what a guest's change laid there; a guest lays there what stood before. */
  private undoLaid(at: Stamp, by: Id, all: Op[]): { change: Change; kept: Op[] } {
    const kept: Op[] = [], ops: Op[] = [], guest = !!this.guest?.(), made = new Set(guest ? all.filter((o) => (o.f === 'role' || o.f === 'act') && o.was === undefined && o.wasSrc === undefined).map((o) => o.id) : []);
    // What the change had made is taken out as a whole, and not emptied.
    for (const id of made) if (this.recs.has(id)) ops.push({ id, f: 'gone', v: true, over: [...new Set([...this.standing(id).map((x) => x.at), ...[...this.layer.get(id) ?? []].filter(([f]) => isWords(f)).flatMap(([f, x]) => stands(f, x, this.regs.get(id)?.[f]).map((g) => g.at))])].slice(0, 200) });
    for (const o of all) {
      if (made.has(o.id)) continue;
      const reg = this.regs.get(o.id)?.[o.f], all2 = stands(o.f, this.layer.get(o.id)?.get(o.f), reg), top = all2.find((g) => g.at >= (reg?.at ?? '')); if (guest ? (top?.at ?? reg?.at) !== at : !all2.some((g) => g.at === at)) { kept.push(o); continue; }
      ops.push(guest ? { id: o.id, f: o.f, v: o.was, was: o.v, ...(isWords(o.f) ? { over: [at, ...top?.over ?? []].slice(0, 200) } : {}) } : { id: o.id, f: o.f, back: [at] });
    }
    const change: Change = { at: this.stamp(), by, undoes: at, ...(guest ? { guest: true as const } : {}), ops }; this.receive(change); return { change, kept };
  }

  /**
   * Forget is not undo. The words go from the record, from every old change that carried them (each op holds the value before it), and from
   * anything that arrives later. Only the id stays, so nothing brings it back. A known line whose id is made from its source is not learned again.
   */
  forget(ids: Id | Id[], by: Id): Change { const c: Change = { at: this.stamp(), by, forget: [ids].flat(), ops: [] }; this.receive(c); return c; }
  private erase(id: Id): void {
    this.stale(); this.forgotten.add(id); this.dirty.recs.add(id); this.unindex(this.recs.get(id)); this.recs.delete(id); this.regs.delete(id); this.layer.delete(id); this.below.delete(id); this.thingIds.delete(id); this.odd.delete(id); this.left.delete(id);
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
    for (const [id, l] of this.layer) {
      let hit = false; const own = this.below.get(id) as unknown as Record<string, unknown> | undefined;
      if (own) for (const f in own) if (holdsTaken(f)) { const left = this.clean(f, own[f], false); if (left !== own[f]) { this.below.set(id, { ...this.below.get(id)!, [f]: left } as unknown as Rec); hit = true; } }
      for (const [f, x] of l) if (x.g && holdsTaken(f)) for (const [tag, g] of Object.entries(x.g)) { const v = this.clean(f, g.v, false); if (v !== g.v) { x.g[tag] = { ...g, v }; hit = true; } }
      if (hit) { this.show(id); out.push(id); }
    }
    for (const r of this.recs.values()) {
      if (this.layer.has(r.id)) continue;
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
    const limit = stampOf(before * 1000, ''), out: Change[] = [];
    // What a guest wrote and she has answered since is kept as long as an Undo can want it.
    for (const [id, l] of this.layer) for (const [f, x] of l) { const now = this.light(id, f, x, before); if (now !== x) { l.set(f, now); this.dirty.recs.add(id); } }
    for (const [k, c] of this.log) if (!c.old && (c.at < limit || c.got !== undefined) && this.history.isOld(c, limit)) { if (out.length >= most) break; const less = slim(c); this.log.set(k, less); this.dirty.log.add(k); out.push(less); }
    return out;
  }

  // ---------- moving a whole life
  /** Her own records, and the second layer beside them. What has ended in it goes without its value. */
  snapshot(): Snapshot { return { ...(this.layer.size ? { layer: [...this.layer].flatMap(([id, l]) => [...l].map(([f, x]): [Id, string, Lay] => [id, f, this.light(id, f, x)])) } : {}), recs: [...[...this.recs.values()].filter((r) => !this.layer.has(r.id)), ...this.below.values()], regs: [...this.regs], forgotten: [...this.forgotten], seen: [...this.seen], ...(this.gaps.length ? { gaps: structuredClone(this.gaps) } : {}) }; }
  /** Start from what this device had saved. */
  restore(s: Omit<Snapshot, 'regs' | 'layer'> & { regs: [Id, Record<string, Reg> | Written][]; layers?: [Id, [string, Lay][], Rec | null][] }, log: Change[] = []): void {
    this.layer = new Map((s.layers ?? []).map(([id, l]) => [id, new Map(l)])); this.below = new Map((s.layers ?? []).flatMap(([id, , r]) => (r ? [[id, r] as const] : [])));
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
        const mineNow = this.own(id)?.[f];
        const a: Version[] = cur?.at ? [versionOf(cur, mineNow), ...(cur.more ?? [])] : [], b: Version[] = r.at ? [versionOf(r, v), ...(r.more ?? [])] : [];
        const left = [...a.filter((x) => b.some((y) => y.at === x.at) || !had(theirs, x.at, wordAt(x.at, id, f))), ...b.filter((y) => !a.some((x) => x.at === y.at) && !had(mine, y.at, wordAt(y.at, id, f)) && !this.halfway?.has(wordAt(y.at, id, f)))].sort((x, y) => (x.at < y.at ? 1 : -1));
        const [top, ...more] = left; if (!top) continue;
        my[f] = { at: top.at, src: top.src, ...(top.under ? { under: top.under } : {}), ...(more.length ? { more } : {}) }; this.write(id, f, top.v); touched.add(id);
      }
      if (my.gone) this.hide(id);
    }
    this.atOnce(() => { for (const [id, f, x] of s.layer ?? []) if (!this.forgotten.has(id)) { this.layOn(id, f, x); this.show(id); touched.add(id); } });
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
    for (const l of this.layer.values()) for (const [f, x] of l) { const two = (u: [Stamp, Stamp][]) => u.map(([p, q]): [Stamp, Stamp] => [n(p), n(q)]); l.set(f, { ...(x.g ? { g: Object.fromEntries(Object.values(x.g).map((g) => { const y = all(g); return [deviceOf(y.at), y]; })) } : {}), ...(x.shut ? { shut: two(x.shut) } : {}), ...(x.open ? { open: two(x.open) } : {}) }); }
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
    const more = [...new Set([...this.regs].flatMap(([id, regs]) => Object.entries(regs).filter(([f, r]) => r.more || this.layer.get(id)?.has(f)).map(([f]) => `${id}\n${f}`)))].map((k) => k.split('\n')).map(([id, f]) => [id, f, this.versions(id, f).map((m) => m.v)] as const).filter(([id, , v]) => v.length && this.get(id)).sort((a, b) => (canon(a) < canon(b) ? -1 : 1));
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
