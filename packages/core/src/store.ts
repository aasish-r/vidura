// One way to write: a change. One way to go back: another change.
// A change is a list of whole-field writes under one stamp, so it lands everywhere or loses field by field, never torn.
// The merge rules are R1's (docs/research/r1.md): a clock that a wrong wall clock cannot fool, words that are never dropped, a final forget.
import { isThing, sound, standsAs, tooNew, isWords, writtenAs, type Day, type Happening, type Id, type Rec, type Role, type Thing, type Wall } from './schema.ts';
import { crowded } from './shape.ts';
import { holdsTaken, untaken } from './taken.ts';
import { addDays, dayNo, days, wall } from './time.ts';
import { isUndone, overUndos } from './undone.ts';

/** 11 base-36 characters of (milliseconds x 1000 plus a counter), then the device's tag. Sorts as text, and is good until the year 2255. */
export type Stamp = string;
export const stampOf = (t: number, device: string): Stamp => t.toString(36).padStart(11, '0') + device;
/** A stamp that is no time counts as none: one such change must not set this device's clock for good. */
export const timeOf = (s: Stamp): number => { const t = parseInt(s.slice(0, 11), 36); return Number.isSafeInteger(t) ? t : 0; };
export const deviceOf = (s: Stamp): string => s.slice(11);
/** Another's time counts up to ten years past now. The end moves on with the time itself, so nobody can name the last one before it, and nobody can walk the others towards the end of all times step by step:
 *  clocks that stand ahead wait there, and each change is far less than the time that passes. `SURE`: a device whose clock has stopped is not further back than this. In millionths of a second. */
const AHEAD = 10 * 365.25 * 86_400e6, SURE = Date.UTC(2026, 11, 1) * 1000;
/** Something written here that these records did not take. */
export class NotKept extends Error { override name = 'NotKept'; }

/** src: which change the value first came from, when it was put back by an undo. over: for words, the versions this one knowingly replaces; for `gone`, the ones it hides.
 * under: words written on a record that was already gone, and by which `gone`. They do not bring it back. */
export interface Op { id: Id; f: string; v?: unknown; was?: unknown; src?: Stamp; wasSrc?: Stamp; over?: Stamp[]; under?: Stamp }
/** part: nobody writes it (decision 212), and a change that has it is taken like any other. old: its values have been dropped, so it can no longer be undone. */
export interface Change { at: Stamp; by: Id; from?: Id; undoes?: Stamp; say?: string; part?: Id; forget?: Id[]; old?: true; ops: Op[] }

/** `Change.say` of what `agree` writes. It is no act of anybody: no page tells of it, and no Undo reaches for it. */
export const EVENED = 'evened';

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
/** The gaps of two devices, once one has taken in all that the other had: what neither of them has read. Were it what either of them missed, a word that one had read and
 *  replaced would count as never read, and come back from a third. Each says how far it has read, and past that it knows nothing. */
export function bothLack(a: { seen: Map<string, Stamp>; gaps: Gap[] }, b: { seen: Map<string, Stamp>; gaps: Gap[] }, over: Iterable<string> = []): Gap[] {
  let room = PIECES; const out = new Map<string, Gap>(), of = (x: Gap[]) => { const m = new Map<string, Gap[]>(); for (const g of x) { const l = m.get(g.d); if (l) l.push(g); else m.set(g.d, [g]); } return m; }, all = [of(a.gaps), of(b.gaps)] as const;
  const add = (g: Gap, from: Stamp, to?: Stamp) => { if (to && from >= to) return; const { over: _, to: __, ...x } = g; out.set(`${g.id} ${g.d} ${from} ${to ?? ''}`, { ...x, from, ...(to ? { to } : {}) }); };
  for (const [mine, theirs, other] of [[all[0], all[1], b], [all[1], all[0], a]] as const) for (const [d, gs] of mine) {
    const more = theirs.get(d) ?? []; if (gs.length * more.length > room) { for (const g of gs) add(g, g.from, g.to); continue; } room -= gs.length * more.length;      // nobody honest has so many. Then a word may come back, and none is lost
    const lacks: { from: Stamp; to?: Stamp }[] = [...more, { from: other.seen.get(d) ?? '' }];
    for (const g of gs) for (const x of lacks) add(g, g.from > x.from ? g.from : x.from, !g.to ? x.to : !x.to || g.to < x.to ? g.to : x.to);
  }
  return spread([...out.values()], [...a.gaps, ...b.gaps].flatMap((g) => g.over ?? []).concat([...over]));
}
/** The same gaps, and in each the words of these that lie in it: in every one, because one of them may be closed before the other. One that lies in none, since its gap was closed below it, goes along with the first.
 *  All together they become at most `PIECES` more than were said. Past that each word is kept once, in the first gap of its device: then it may come back when that gap closes, and none is lost. */
function spread(gaps: Gap[], words: string[]): Gap[] {
  const at = new Map<string, Gap[]>(), gone = new Map<string, Set<string>>(), bare = gaps.map(({ over: _, ...g }): Gap => g); let room = PIECES;
  for (const g of bare) { const l = at.get(g.d); if (l) l.push(g); else at.set(g.d, [g]); }
  for (const w of words) { const d = deviceOf(w.slice(0, w.indexOf(' '))), l = gone.get(d); if (l) l.add(w); else gone.set(d, new Set([w])); }
  for (const [d, all] of gone) {
    const its = at.get(d), loose = new Set(all); if (!its) continue;
    if (its.length * all.size <= room) { room -= its.length * all.size; for (const g of its) { const w = [...all].filter((x) => inGap(g, x.slice(0, x.indexOf(' ')))); if (w.length) g.over = w; for (const x of w) loose.delete(x); } }
    if (loose.size) its[0].over = [...its[0].over ?? [], ...loose];
  }
  return bare;
}
/** So much may gaps and the words in them grow when they are laid beside each other. No person comes near it. */
const PIECES = 10_000;
/** What has been written since the last `drain`: which records, which entries of the log, and whether what this device has seen moved.
 * A snapshot can change no record and still move that. */
export interface Dirty { recs: Set<Id>; log: Set<string>; seen: boolean }

/** The same text for the same value, whatever order its keys were written in. Absent is not null: a task nobody holds (null) is not a task that is not shared (absent). */
export const canon = (v: unknown): string => JSON.stringify(v, (_, x) =>
  x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).filter(([, y]) => y !== undefined).sort(([a], [b]) => (a < b ? -1 : 1))) : x) ?? 'absent';
const same = (a: unknown, b: unknown) => a === b || canon(a) === canon(b);
/** Every key of a change, a write or a register that holds stamps. */
const STAMPS = new Set(['at', 'undoes', 'src', 'wasSrc', 'over', 'under', 'dead', 'hides']);
/** What one field may hold, so that it always fits into one piece of a snapshot: the text that is shown, and beside it older versions while all of them together have this many bytes, and no more than so
 *  many. No person comes near it. `dead`: stamps that were replaced before they came, the newest of them. A device that makes them up would else fill a record without end. */
const KEPT = { bytes: 1_000_000, versions: 200, dead: 1000 } as const;
const inText = new TextEncoder(), sizes = new WeakMap<Version, number>();
/** Kept with the version, which is never changed: a text with two hundred of them would else be measured whole for each word that is added. */
const inBytes = (x: Version): number => { let n = sizes.get(x); if (n === undefined) { n = inText.encode(JSON.stringify(x.v) ?? '').length; sizes.set(x, n); } return n; };
/** The newest first. */
const within = (all: Version[]): Version[] => { if (all.length < 2) return all; let sum = inBytes(all[0]), n = 1; for (; n < all.length && n < KEPT.versions; n++) { sum += inBytes(all[n]); if (sum > KEPT.bytes) break; } return n < all.length ? all.slice(0, n) : all; };
const versionOf = (r: Reg, v: unknown): Version => ({ at: r.at, src: r.src, v, ...(r.under ? { under: r.under } : {}) });
/** Fields the index looks at. */
const INDEXED = new Set(['did', 'lasts', 'role', 'from', 'when', 'thing', 'effects', 'parent', 'about', 'with', 'holder', 'serves', 'does', 'members']);
const drops = (f: string, v: unknown) => v === undefined || (v === null && f !== 'holder');
/** Words that are null are words that were taken away, wherever they stand: or a device that got them first would keep another nothing than one that got them later. */
const wordsOf = (x: Version): Version => (x.v === null ? { ...x, v: undefined } : x);

/** How long what stood somewhere before a change can be had back. */
export const UNDO_DAYS = 30;
/** And how long something that a person deleted can be brought back (docs/decisions/258). A medicine keeps the thirty days. */
export const BACK_DAYS = 1;
/** `Change.say` of a forgetting that nobody asked for: the days in which it could be brought back were over. Whoever had brought it back, and was not heard, keeps it (`spared`). */
export const TIMED = 'timed';
/** What is left of a change after that: that it was made, by whom, and which fields it wrote. No value. */
const slim = (c: Change): Change => ({ ...c, old: true, ops: c.ops.map(({ id, f }) => ({ id, f })) });
/** What is left of the log on the disk: changes that can no longer be undone, all of them up to `upto`. `rest` reads them, `step` a part of them, and says whether that was the last. */
export interface Later { upto: string; step(): boolean; rest(): Change[] }
/**
 * Every change, by its key. After some years nearly all of them are too old to be undone and say only which fields they wrote, and no page of today asks for
 * them. So they may come later: whoever asks for one of them, or walks through all, finds them here, because the asking fetches them. In between nothing about
 * them can be wrong, only slower.
 */
export class Log extends Map<string, Change> {
  private later: Later | undefined;
  /** Called with everything, in order, when the rest has come. */
  private come: () => void = () => {};
  wait(later: Later, come: () => void): void { this.later = later; this.come = come; }
  /** Could there still be one with this key, or an older one, on the disk? */
  lacks(k: string): boolean { return !!this.later && k <= this.later.upto; }
  /** Is a part of it still on the disk? */
  get waits(): boolean { return !!this.later; }
  /** Those that are here, without asking for the rest. */
  here(): [string, Change][] { return [...super.entries()]; }
  whole(): this {
    const { later } = this; if (!later) return this; this.later = undefined;
    let old: Change[]; try { old = later.rest(); } catch (e) { this.later = later; throw e; }
    const had = [...super.entries()], all = old.map((c): [string, Change] => [c.at, c]);
    // As if everything had been read at once: up to `upto` in the order of the keys, and the others as they came.
    const first = [...all, ...had.filter(([k]) => k <= later.upto)].sort(([a], [b]) => (a < b ? -1 : 1)); super.clear();
    for (const [k, c] of first) super.set(k, c); for (const [k, c] of had) if (k > later.upto) super.set(k, c);
    this.come(); return this;
  }
  /** A piece of the rest, in a quiet moment. true: everything is here. */
  step(): boolean { if (this.later && !this.later.step()) return false; this.whole(); return true; }
  private at(k: string): this { return this.lacks(k) ? this.whole() : this; }
  override get(k: string): Change | undefined { this.at(k); return super.get(k); }
  override has(k: string): boolean { this.at(k); return super.has(k); }
  override set(k: string, c: Change): this { this.at(k); return super.set(k, c); }
  override delete(k: string): boolean { this.at(k); return super.delete(k); }
  override get size(): number { this.whole(); return super.size; }
  override entries(): MapIterator<[string, Change]> { this.whole(); return super.entries(); }
  override keys(): MapIterator<string> { this.whole(); return super.keys(); }
  override values(): MapIterator<Change> { this.whole(); return super.values(); }
  override forEach(f: (c: Change, k: string, m: Map<string, Change>) => void): void { this.whole(); super.forEach(f); }
  override [Symbol.iterator](): MapIterator<[string, Change]> { return this.entries(); }
}
/**
 * The changes as a person may see them: one that is older than thirty days comes without its values, by its date and by nothing else, whether they have left the disk already or not.
 * Undo, a page and an export read here. The store itself, and everything that sends, merges or folds, reads `log`, as it lies there: two devices whose clocks differ must not work with two histories.
 *
 * What this device wrote since it was opened is not old, whatever its clock says. A phone that is set a month ahead by mistake can still undo what was said a minute ago.
 */
export class History {
  private log: Log; private wrote = new Map<Stamp, number>();
  /** The clock of the dates. */
  now: () => number;
  /** How long this has been open, in milliseconds, by something that nobody can set. Until somebody gives one it is the clock. */
  open: () => number;
  constructor(log: Log, now: () => number) { this.log = log; this.now = now; this.open = now; }
  /** Thirty days have gone by since this stamp, also where this device wrote it under a clock that has been moved since. */
  past(at: Stamp, days = UNDO_DAYS): boolean { const n = this.wrote.get(at); return n === undefined || this.open() - n >= days * 86_400_000; }
  /** Written here and now. */
  add(at: Stamp): void { this.wrote.set(at, this.open()); }
  moved(to: ReadonlyMap<Stamp, Stamp>): void { for (const [was, at] of to) { const n = this.wrote.get(was); if (n !== undefined) this.wrote.set(at, n); } }
  /** The stamp before which everything is old, by this clock. */
  static before(now: number, days = UNDO_DAYS): Stamp { const at = now - days * 86_400_000; return at > 0 ? stampOf(at * 1000, '') : ''; }
  isOld(c: Change, limit = History.before(this.now())): boolean { return !!c.old || (c.at < limit && this.past(c.at)); }
  get(k: string): Change | undefined { const c = this.log.get(k); return c && !c.old && this.isOld(c) ? slim(c) : c; }
  /** Those that can still be undone. What is on the disk is not needed for it. */
  *fresh(): Generator<Change> { const limit = History.before(this.now()); for (const [, c] of this.log.here()) if (!this.isOld(c, limit)) yield c; }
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
  /** When this field was written. For one stamp no record of all of them is made. */
  at(id: Id, f: string): Stamp | undefined { const r = this.all.get(id); return r instanceof Resting ? r.of(f) : r?.[f]?.at; }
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
  of(f: string): Stamp | undefined { const i = this.names.indexOf(f); return i < 0 ? undefined : typeof this.at === 'string' ? this.at : this.at[i]; }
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
/** What others stand on: a person, a group, a place, a goal, a counted line. The first sentence that needs one makes it, and later ones only name it. Taken off with the first, it left them pointing at nothing: a debt with nobody, a payment
 *  from no account. So one that an Undo or a better answer took off stays as long as anything that stands leans on it, and goes with the last.
 *  A task, an appointment and what repeats are not among them: an Undo of a tablet ends its ringing, whatever hangs on it. */
const FRAMES = new Set<Role | undefined>(['person', 'group', 'goal', 'project', 'line']);
/** Only planned, and nothing without the thing it is planned for. */
const plan = (h: Happening): boolean => h.act === 'do' && h.state === 'planned' && !h.text && !!h.thing;
/** What goes with a deleted thing, whichever device wrote it: its hours, done or not, and what was said on it. Money that moved has moved, and stays. */
const hangsOn = (h: Happening): boolean => h.act !== 'said' && (h.state === 'planned' || !listed(h.effects).some((e) => e?.kind === 'moves'));
/** Which records stand under a name or a day. Nearly every name has one record, so one is kept as it is and only several make a set: fifty thousand records made a hundred thousand sets each time the app opened. */
class Under<K extends string> {
  private readonly all = new Map<K, Id | Set<Id>>();
  get size(): number { return this.all.size; }
  get(k: K): Iterable<Id> | undefined { const x = this.all.get(k); return typeof x === 'string' ? [x] : x; }
  add(k: K, id: Id): void { const x = this.all.get(k); if (x === undefined) this.all.set(k, id); else if (typeof x !== 'string') x.add(id); else if (x !== id) this.all.set(k, new Set([x, id])); }
  delete(k: K, id: Id): void { const x = this.all.get(k); if (x === id) this.all.delete(k); else if (x !== undefined && typeof x !== 'string' && x.delete(id) && !x.size) this.all.delete(k); }
  *[Symbol.iterator](): Generator<[K, Iterable<Id>]> { for (const [k, x] of this.all) yield [k, typeof x === 'string' ? [x] : x]; }
}
/**
 * Who stands under whom, as it is written. A record can be damaged: a thing that is written under itself, or two under each other. Every one that such a circle goes through stands on its own, under nothing, on every device alike.
 * What was written stays as it is, and one that stands under something in the circle stays there. So whoever walks from a thing to its parent comes to an end, and needs no thought of its own.
 */
class Ups {
  private readonly up = new Map<Id, Id>();
  private readonly under = new Map<Id, number>();
  /** Those that a circle goes through. */
  readonly round = new Set<Id>();
  /** Answers with those for which it is no longer as it was: in a circle now, or not any more. */
  set(id: Id, parent: unknown): Set<Id> {
    const old = this.up.get(id), now = typeof parent === 'string' ? parent : undefined, other = new Set<Id>(); if (old === now) return other;
    if (this.round.has(id)) for (let x = id; !other.has(x); x = this.up.get(x)!) { other.add(x); this.round.delete(x); }
    if (old !== undefined) { const n = this.under.get(old)! - 1; if (n) this.under.set(old, n); else this.under.delete(old); }
    if (now === undefined) { this.up.delete(id); return other; } this.up.set(id, now); this.under.set(now, (this.under.get(now) ?? 0) + 1);
    // Only one that something stands under can close a circle. Otherwise a long chain would be walked along for each that is added at its end.
    if (!this.under.has(id)) return other; const way = new Set([id]); let x: Id | undefined = now; while (x !== undefined && !way.has(x)) { way.add(x); x = this.up.get(x); }
    if (x === id) for (const y of way) { this.round.add(y); other.add(y); } return other;
  }
}
/** What a record names besides what it happens to and what it moves: those are found by `byThing`. */
function named(r: Rec, mark: (id: Id | null | undefined) => void): void {
  mark(r.about); mark(r.with); if (!isThing(r)) return; mark(r.parent); mark(r.holder); mark(r.serves);
  for (const x of listed(r.does)) mark(x?.thing); for (const x of listed(r.members)) mark(x);
}
/** A record can come from elsewhere with anything in it (`odd`). What is no list names nobody. */
const listed = <T>(x: readonly T[] | undefined): readonly T[] => (Array.isArray(x) ? x : []);

interface Laid { recs: Map<Id, Record<string, unknown>>; indexed: Set<Id>; hide: Set<Id>; forgot: { ids: Id[]; theirs: boolean }[] }
const laid = (): Laid => ({ recs: new Map(), indexed: new Set(), hide: new Set(), forgot: [] });
export class Store {
  /** Every record as it stands: see `standsAs`. No way up from one thing to the next ever comes back to where it began (`Ups`). */
  recs = new Map<Id, Rec>();
  /** Those few that are written otherwise than they stand, as they are written. That is what goes to the disk and to other devices. */
  private raw = new Map<Id, Rec>();
  /** A record as it is written. */
  asWritten(id: Id): Rec | undefined { return this.raw.get(id) ?? this.recs.get(id); }
  /** Notes how it is written, and gives how it stands. */
  private stand(r: Rec): Rec {
    // Another one in the circle stands otherwise as soon as this one is written, and it is put there again.
    for (const id of this.ups.set(r.id, (r as Thing).parent)) { const x = id !== r.id && this.asWritten(id); if (x) this.put(this.place(x)); }
    return this.place(r);
  }
  private place(r: Rec): Rec { let now = standsAs(r); if (this.ups.round.has(r.id)) { const { parent: _, ...own } = now as Thing; now = own as Rec; } if (now === r) this.raw.delete(r.id); else this.raw.set(r.id, r); return now; }
  /** One that stands on its own because of a circle has no parent to show. Whoever changes something else on it has not taken away what is written. */
  private upAsWritten(next: Rec, was: Rec | undefined): Rec { const up = this.ups.round.has(next.id) && (next as Thing).parent === undefined && (was as Thing | undefined)?.parent; return up ? { ...next, parent: up } as Rec : next; }
  private readonly ups = new Ups();
  regs = new Registers();
  /** Every change, as it lies there. What a person is shown of it is `history`. */
  log = new Log();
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
  private byDay = new Under<Day>();
  private byThing = new Under<Id>();
  private bySource = new Under<Id>();
  private byName = new Under<Id>();
  /** Taken off, by the registers alone. Whether it is gone hangs on what leans on it (`FRAMES`). */
  private off = new Set<Id>();
  /** The changes each sentence made, and the ones that undid a change, by their key in the log. */
  private made = new Map<Id, string[]>();
  private undoings = new Map<Stamp, string[]>();
  /** Which of them are taken back, as far as somebody has asked since the last Undo came. */
  private back = new Map<string, boolean>();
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
  private hidden(r: Rec): boolean { return this.odd.has(r.id) || this.left.get(r.id) === r || !!this.blind?.has(r.id) || this.idle(r); }
  /** Still planned, for something that was taken back. It had been moved, or ticked and opened again, so the Undo left it alone: a row without a name, and a tablet that rang for nothing. It stands again when its thing does. */
  private idle(r: Rec): boolean { if (isThing(r) || !r.thing) return false; const t = this.recs.get(r.thing); return (plan(r) && this.ended(t)) || (hangsOn(r) && !!t?.gone && !!t.deleted); }
  /** Deleted, and up again: a device that had not heard of it wrote a word in it, or ticked it. */
  upAgain(): Id[] { const out: Id[] = []; for (const r of this.recs.values()) if (r.deleted && !r.gone && !tooNew(r)) out.push(r.id); return out; }
  /** Takes these off once more, over everything that stands in them now. It belongs to the change that deleted them, so the one Undo still brings all of it back, with what was written since. An older version, which knows nothing of `deleted`, follows. */
  takeOffAgain(by: Id): void {
    const ops: Op[] = this.upAgain().map((id) => { const regs = this.regs.get(id)!; return { id, f: 'gone', v: true, src: regs.deleted.src, ...(regs.gone ? { wasSrc: regs.gone.src } : {}), over: this.standing(id).map((x) => x.at) }; });
    if (ops.length) this.receive({ at: this.stamp(ops), by, say: EVENED, ops });
  }
  /** Taken back, or something that repeats and was stopped. */
  private ended(t: Rec | undefined): boolean { return !!t && (!!t.gone || (isThing(t) && t.role === 'rhythm' && t.state === 'dropped')); }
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
  /** The hours of this thing that were taken off it. */
  takenOff(id: Id): Happening[] { return [...this.byThing.get(this.next(id)) ?? []].map((x) => this.recs.get(x)).filter((r): r is Happening => !!r?.gone && !r.deleted && !isThing(r) && r.thing === id); }
  /** Every record this sentence, mail or note stands behind. */
  witnessedBy(source: Id): Rec[] { return this.pick(this.bySource.get(this.next(source))); }
  private pick(ids: Iterable<Id> | undefined): Rec[] { return [...ids ?? []].map((id) => this.recs.get(id)!).filter((r) => !r.gone && !this.hidden(r)); }

  /** What was written down for days a..b, in no order. Without the days of a rule that nobody has touched. */
  stored(a: Day, b: Day): Happening[] {
    const out: Happening[] = [];
    if (dayNo(b) - dayNo(a) < this.byDay.size) for (let d = a; d <= b; d = addDays(d, 1)) out.push(...this.pick(this.byDay.get(d)) as Happening[]);
    else for (const [d, ids] of this.byDay) if (d >= a && d <= b) out.push(...this.pick(ids) as Happening[]);
    return out;
  }

  /**
   * Everything on days a..b: stored happenings, plus rhythm occurrences nobody has touched yet.
   * Leaving one out for good is state 'skipped', never `gone`: gone means "as if never touched", so the rule shows it again.
   */
  between(a: Day, b: Day): Happening[] {
    const key = `${a}${b}`, known = this.asked.get(key); if (known) return [...known]; const out = this.stored(a, b);
    const only = this.hoursOnly(a, b), behind = (t: Thing | undefined, d: Day): boolean => t?.give === 'hold' && !!only.get(d) && !only.get(d)!.has(t.id);
    if (only.size) for (let i = out.length; i--;) if (out[i].state === 'planned' && behind(this.find(out[i].thing), out[i].when.day)) out.splice(i, 1);
    for (const t of this.things('rhythm')) if (t.state !== 'dropped' && t.rule)
      for (const d of days(t.rule, a, b)) { if (behind(t, d)) continue; const r = this.recs.get(this.next(occ(t.id, d))); if (!r || r.gone) out.push(occurrence(t, d)); }
    const at = (h: Happening) => h.when.start ?? h.when.day; out.sort((x, y) => (at(x) < at(y) ? -1 : at(x) > at(y) ? 1 : x.id < y.id ? -1 : 1));
    if (this.asked.size > 500) this.asked.clear(); this.asked.set(key, out); return [...out];
  }

  /** The days of a..b that have hours of work of their own (`forDays`), each with the things that hold there. What was said last holds, and all of one sentence together. Every page and every plan asks `between`, so this is the only place that decides it. */
  hoursOnly(a: Day, b: Day): Map<Day, Set<Id>> {
    const out = new Map<Day, Set<Id>>(), by = new Map<Day, Id>(), key = (t: Thing) => `${t.made ?? ''} ${t.id}`;
    for (const t of this.things('rhythm').filter((x) => x.forDays && x.give === 'hold' && x.state !== 'dropped' && x.rule).sort((x, y) => (key(x) < key(y) ? -1 : 1))) for (const d of days(t.rule!, a, b)) if (by.get(d) === t.forDays) out.get(d)!.add(t.id); else { by.set(d, t.forDays!); out.set(d, new Set([t.id])); }
    return out;
  }
  /** All hours of work of that day that are still to come, also the usual ones that wait behind hours for this day only. Whoever takes the day off takes off both, or Undo of the one would bring work back onto it. */
  hoursOf(d: Day): Happening[] {
    const all = new Map(this.stored(d, d).filter((h) => this.find(h.thing)?.give === 'hold').map((h) => [h.id, h]));
    for (const t of this.things('rhythm')) if (t.give === 'hold' && t.state !== 'dropped' && t.rule && days(t.rule, d, d).length) { const id = this.next(occ(t.id, d)), r = this.recs.get(id); if (!r || r.gone) all.set(id, occurrence(t, d)); }
    return [...all.values()].filter((h) => h.state === 'planned');
  }

  /** Other versions of a person's words that two devices wrote without seeing each other, newest first. */
  versions(id: Id, f: string): { at: Stamp; v: unknown }[] { return (this.regs.get(id)?.[f]?.more ?? []).map(({ at, v }) => ({ at, v })); }

  /** The change this value was written by. */
  wrote(id: Id, f: string): Stamp | undefined { return this.regs.at(id, f); }
  /** The changes that wrote this record, oldest first: when it was made, changed, taken back. */
  writes(name: Id): readonly Stamp[] { const id = this.next(name); return this.once(`writes ${id}`, () => { const out: Stamp[] = []; for (const c of this.log.values()) if (c.ops.some((o) => o.id === id)) out.push(c.at); return out.sort(); }); }

  /** What this sentence, mail or note changed, in the order it came. Undoing something is not counted. */
  causedBy(source: Id): Change[] {
    // What a sentence changed came after the sentence. So one that is newer than all that is still on the disk need not wait for that.
    const regs = Object.values(this.regs.get(source) ?? {}); if (!regs.length || regs.some((r) => this.log.lacks(r.at))) this.log.whole();
    return (this.made.get(source) ?? []).map((k) => this.log.get(k)!);
  }
  /** Taken back, and that was not taken back itself. */
  undone(at: Stamp): boolean { return overUndos(at, (x) => { if (this.log.lacks(x)) this.log.whole(); return this.undoings.get(x) ?? []; }, isUndone, true, this.back); }
  private noted(): void { this.made.clear(); this.undoings.clear(); this.back.clear(); for (const [k, c] of this.log) this.note(k, c); }
  private note(key: string, c: Change): void {
    const add = (m: Map<string, string[]>, k: string) => { const had = m.get(k); if (had) had.push(key); else m.set(k, [key]); };
    if (c.undoes) { add(this.undoings, c.undoes); this.back.clear(); } else if (c.from) add(this.made, c.from);
  }

  // ---------- writing
  /** t = max(last + 1, wall clock). So an edit made after seeing another always wins, even when a clock is a year out. */
  /** `over`: what is written over. Its time may have lain too far ahead when it came, and not any more. */
  private stamp(over: Op[] = []): Stamp { for (const o of over) if (!isWords(o.f)) this.last = Math.max(this.last, this.heard(this.regs.get(o.id)?.[o.f]?.at ?? '')); this.last = Math.max(this.last + 1, this.now() * 1000); const at = stampOf(this.last, this.device); this.history.add(at); return at; }
  /** What a time moves my own clock to. Another's counts up to ten years from now only: one that names the last time there is would leave no later one for anybody. My own always counts, or an app
   *  that is opened again gives one stamp to two changes. */
  private heard(at: Stamp): number { const t = timeOf(at); return deviceOf(at) === this.device || t <= Math.max(this.now() * 1000, SURE) + AHEAD ? t : 0; }
  /** A change of my own. One that would not be taken is not made: whoever asked for it hears so, and is never told that it is kept. */
  private keep(c: Change): Change {
    const lost = (o: Op) => !isWords(o.f) && (this.regs.get(o.id)?.[o.f]?.at ?? '') >= c.at;
    if (c.at && (!Number.isSafeInteger(parseInt(c.at.slice(0, 11), 36)) || this.log.has(c.at) || c.at <= (this.floor.get(this.device) ?? '') || c.ops.some(lost))) throw new NotKept('no later time is left for this');
    this.receive(c); return c;
  }

  /** Write records as they should now be. Only the fields that differ become ops. When nothing differs, `at` is empty: no stamp is taken,
   *  nothing is written, and there is nothing to send. */
  commit(by: Id, wanted: (Rec | { id: Id; gone: true })[], meta: { from?: Id; say?: string } = {}): Change {
    const next = this.again(wanted).filter((r) => !this.newer(r.id)).map((r) => this.renamed.size && 'reply' in r && r.reply ? { ...r, reply: this.renumbered(r.reply) } : r); this.hold(next); const ops: Op[] = [];
    // A record named twice counts once, as it was named last. Two writes of one field under one stamp would end differently on different devices.
    for (const r of new Map(next.map((x) => [x.id, x])).values()) {
      const lies = this.asWritten(r.id), old = (lies ?? {}) as Record<string, unknown>, neu = (r.gone ? 'role' in r ? writtenAs(r as Rec, lies) : r : this.upAsWritten(writtenAs(r as Rec, lies), lies)) as unknown as Record<string, unknown>, regs = this.regs.get(r.id);
      const keys = 'gone' in r && Object.keys(r).length === 2 ? ['gone'] : new Set([...Object.keys(old), ...Object.keys(neu)]);
      // What this sentence had made was replaced (`agree`), and is written again: every field of it anew. Those that are the same would else belong to the change that was replaced, and go with it (#86, row 38). Not after an Undo: the one before it would no longer find its own.
      const anew = !!old.gone && !neu.gone && this.log.get(regs?.gone?.at ?? '')?.say === EVENED;
      for (const f of keys) if (f !== 'id' && (!same(old[f], neu[f]) || (anew && neu[f] !== undefined))) ops.push({ id: r.id, f, v: neu[f], ...(anew && f !== 'gone' ? {} : { was: old[f], ...(regs?.[f] ? { wasSrc: regs[f].src } : {}) }), ...(isWords(f) ? { ...(regs?.[f] ? { over: f === 'tagWords' || f === 'linkWords' ? [regs[f].at, ...(regs[f].more ?? []).map((m) => m.at)] : [regs[f].at] } : {}), ...(neu.gone ? this.under(r.id) : {}) } : f === 'gone' && neu[f] ? { over: this.standing(r.id).map((x) => x.at) } : {}) });
    }
    const c: Change = { at: ops.length ? this.stamp(ops) : '', by, ...meta, ops }; return this.keep(c);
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

  /** Settle two versions of a person's words: this text stands, and every other version is knowingly replaced. A new set of tags does so by itself (`commit`): whoever takes one off has seen them all. */
  settle(by: Id, id: Id, f: string, v: unknown, say?: string): Change { return this.settleAll(by, id, { [f]: v }, say); }
  /** Several fields of one record, as one change with one Undo. */
  settleAll(by: Id, id: Id, set: Record<string, unknown>, say?: string): Change {
    const regs = this.regs.get(id)!, rec = this.recs.get(id) as unknown as Record<string, unknown>;
    const ops = Object.entries(set).map(([f, v]): Op => { const reg = regs[f]; return { id, f, v, was: rec[f], ...(reg ? { wasSrc: reg.src, over: [reg.at, ...(reg.more ?? []).map((m) => m.at)] } : {}) }; });
    return this.keep({ at: this.stamp(), by, ...(say ? { say } : {}), ops });
  }

  /** One field as it should be when what two devices wrote is put together. `src`: the change whose Undo takes it back from here. It is no act of anybody, so no Undo reaches for it by itself. `undoes`: it is written because this change was taken back. Taken off, it names all that stands in it, or that would hold it up (`commit`). `evened`: false where a person's own word is only written once more, and nobody may take it for something that was put together. */
  restate(by: Id, id: Id, f: string, v: unknown, src: Stamp, undoes?: Stamp, evened = true): Change {
    const rec = this.asWritten(id)!; this.hold([{ ...rec, [f]: v } as Rec]); const c: Change = { at: this.stamp(), by, ...(undoes ? { undoes } : {}), ...(evened ? { say: EVENED } : {}), ops: [{ id, f, v, was: (rec as unknown as Record<string, unknown>)[f], src, wasSrc: this.regs.get(id)![f].src, ...(f === 'gone' && v ? { over: this.standing(id).map((x) => x.at) } : {}) }] }; this.receive(c); return c;
  }

  /** The same for many fields at once, also of a record that is not there yet. Each value keeps the change it comes from. */
  restateAll(by: Id, set: { id: Id; f: string; v: unknown; src: Stamp }[]): void {
    const by_ = new Map<Id, Record<string, unknown>>(), ops: Op[] = set.map(({ id, f, v, src }) => { const old = (this.asWritten(id) ?? {}) as Record<string, unknown>, reg = this.regs.get(id)?.[f]; by_.set(id, { ...old, id, ...by_.get(id), [f]: v }); return { id, f, v, src, ...(old[f] === undefined ? {} : { was: old[f] }), ...(reg ? { wasSrc: reg.src, ...(isWords(f) ? { over: [reg.at] } : {}) } : {}) }; });
    this.hold([...by_.values()] as unknown as Rec[]); if (ops.length) this.receive({ at: this.stamp(), by, say: EVENED, ops });
  }

  /** The same door for my own changes and everyone else's. Any order, any number of times, same result. Returns the records it touched. */
  receive(c: Change): Set<Id> { return this.receiveAll([c]); }
  /** Many at once, as they come in one box: the same as one after the other, and each record is laid down once. */
  receiveAll(all: readonly Change[]): Set<Id> {
    if (all.some((c) => c.forget)) this.log.whole();           // it walks through every old change. If those cannot be had, nothing has been changed yet
    const touched = new Set<Id>(), at = laid(); this.laying = at;
    try { for (const c of all) this.take(c, touched); } finally { this.laying = undefined; this.lay(at, touched); }
    return touched;
  }
  /** While changes are taken in: the records as they are becoming, those whose place in the index moves, those that may be gone or back, and what was forgotten.
   *  Each record is laid down once at the end, however many writes it got. Copied for each of them, the fields of one record cost their square, and a few thousand small changes stopped a device for minutes. */
  private laying: Laid | undefined;
  private lay(at: Laid, touched: Set<Id>): void {
    if (at.forgot.length) this.erase(at.forgot.flatMap((x) => x.ids));
    for (const [id, w] of at.recs) if (!this.forgotten.has(id)) this.set(id, w, at.indexed.has(id));
    // Only now: a sentence of this very lump may have taken along what was forgotten in it.
    for (const theirs of [true, false]) if (at.forgot.some((x) => x.theirs === theirs)) for (const id of this.untake(theirs)) touched.add(id);
    for (const id of at.hide) if (!this.forgotten.has(id)) this.hide(id);
    for (const id of this.lean()) { touched.add(id); this.dirty.recs.add(id); }
    this.regs.rest();
  }
  private take(c: Change, touched: Set<Id>): void {
    // A change that changes nothing is nobody's: were its stamp remembered here, and not by the device that made it, the next real change
    // under that stamp would be taken for one already here, and its words lost.
    if (!c.ops.length && !c.forget && !c.undoes) return;
    this.last = Math.max(this.last, this.heard(c.at));
    if (this.log.has(c.at) || c.at <= (this.floor.get(deviceOf(c.at)) ?? '')) return;
    if (c.at > (this.seen.get(deviceOf(c.at)) ?? '')) { for (const g of this.gaps) if (g.d === deviceOf(c.at) && !g.to) g.to = c.at; this.seen.set(deviceOf(c.at), c.at); this.dirty.seen = true; }
    // What goes now may be mine and name what a change before it in this lump has forgotten: that has to be said again, and soon nobody can see it here any more.
    if (c.forget && this.laying!.forgot.some((x) => x.theirs)) for (const id of c.forget) this.owe(id);
    if (c.forget) { const theirs = deviceOf(c.at) !== this.device; this.laying!.forgot.push({ ids: c.forget, theirs }); for (const id of c.forget) { if (theirs && c.say === TIMED) this.spare(id); this.forgotten.add(id); this.blank(id); touched.add(id); if (theirs) this.late.add(id); } }
    let same = true; const ops: Op[] = [];
    for (const o of c.ops) { const x = this.forgotten.has(o.id) ? undefined : this.cleanOp(o, deviceOf(c.at) !== this.device); if (x) ops.push(x); if (x !== o) same = false; }
    this.log.set(c.at, same ? c : { ...c, ops }); this.dirty.log.add(c.at); this.note(c.at, c); this.stale(false);                 // also when every write in it lost: it is in the log all the same
    for (const o of ops) { this.apply(c.at, o); touched.add(o.id); this.dirty.recs.add(o.id); }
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
  private apply(at: Stamp, o: Op): void {
    const regs = this.regs.get(o.id) ?? {}, cur = regs[o.f], mine: Version = { at, src: o.src ?? at, v: o.v, ...(o.under ? { under: o.under } : {}) };
    this.regs.set(o.id, regs);
    if (o.f === 'gone') { if (!cur || cur.at < at) { regs.gone = { at, src: mine.src, ...(o.v ? { hides: o.over ?? [] } : {}) }; this.hide(o.id); } return; }
    // Something forgotten in the same box may stand in what is written over here, and was mine.
    if (this.laying?.forgot.length && cur && holdsTaken(o.f) && deviceOf(cur.at) === this.device) this.clean(o.f, this.becoming(o.id)?.[o.f], this.laying.forgot.some((x) => x.theirs));
    if (!isWords(o.f)) { if (!cur || cur.at < at) { regs[o.f] = { at, src: mine.src }; this.write(o.id, o.f, o.v); if (o.f === 'did' || o.f === 'role') this.hide(o.id); } return; }      // a kind that others lean on may be gone and still stand, any other not
    // Words: every version stands until someone who had it in front of them replaces it. The newest one is shown.
    mine.v ??= undefined;
    const now = this.becoming(o.id)?.[o.f], over = new Set(o.over ?? []), dead = new Set(cur?.dead ?? []);
    const standing: Version[] = cur?.at ? [versionOf(cur, now), ...(cur.more ?? [])] : [];
    if (this.halfway) for (const s of over) this.halfway.add(wordAt(s, o.id, o.f));
    if (this.gaps.length) this.replaced([...over].map((s) => wordAt(s, o.id, o.f)));
    for (const s of over) if (!standing.some((x) => x.at === s)) dead.add(s);
    if (!dead.delete(at)) standing.push(mine);
    const left = within(standing.filter((x) => !over.has(x.at)).sort((a, b) => (a.at < b.at ? 1 : -1))), [top, ...more] = left;
    regs[o.f] = { at: top?.at ?? '', src: top?.src ?? '', ...(top?.under ? { under: top.under } : {}), ...(more.length ? { more } : {}), ...(dead.size ? { dead: [...dead].sort().slice(-KEPT.dead) } : {}) };
    this.write(o.id, o.f, top?.v); this.hide(o.id);
  }
  /** Every version of a person's words that stands on this record, and that it was done. */
  private standing(id: Id): { at: Stamp; src: Stamp; under?: Stamp }[] { return Object.entries(this.regs.get(id) ?? {}).flatMap(([f, r]) => (isWords(f) || (f === 'did' && (this.asWritten(id) as Happening | undefined)?.did)) && r.at ? [r, ...(r.more ?? [])] : []); }
  private under(id: Id): { under?: Stamp } { return this.recs.get(id)?.gone ? { under: this.regs.get(id)!.gone.at } : {}; }
  private taken(id: Id): boolean { const reg = this.regs.get(id)?.gone, hides = reg?.hides; return !!hides && this.standing(id).every((x) => hides.includes(x.at) || x.under === reg.at); }
  /** Taken off by the registers, whether or not something still leans on it. Two devices compare this, and not what they show: an older version knows nothing of leaning, and holds the same all the same. */
  isOff(id: Id): boolean { return this.off.has(id); }
  /** `gone` is worked out from the registers and never merged as a value, so it comes out the same in whatever order the changes arrive. */
  private hide(id: Id): void {
    if (this.laying) { this.laying.hide.add(id); return; } const gone = this.taken(id);
    if (gone) this.off.add(id); else this.off.delete(id);
    if (gone !== !!this.recs.get(id)?.gone || !this.recs.has(id)) this.write(id, 'gone', gone || undefined);
  }
  /** Somebody gave it another sum, day or place after the sentence that made it was taken back. From then on it is theirs, and stays without anything that leans on it. An Undo of that change puts the older source back, and it is not theirs any more. */
  private changedSince(id: Id): boolean { const regs = this.regs.get(id); return !!regs?.gone && Object.entries(regs).some(([f, r]) => f !== 'gone' && r.src > regs.gone.at); }
  /** What was taken off and is leaned on by something that stands, or by something that is leaned on itself. Worked out anew from nothing each time and never sent, so it comes out the same on every device. */
  private lean(): Set<Id> {
    const changed = new Set<Id>(), frames = new Set([...this.off].filter((id) => FRAMES.has((this.recs.get(id) as Thing | undefined)?.role))), up = new Set<Id>(), list: Id[] = []; if (!frames.size) return changed;
    // What each happening stands on, worked out once: it may name thousands, and each of them asks.
    const on = new Map<Id, Set<unknown>>(), of = (h: Happening) => { let x = on.get(h.id); if (!x) { x = new Set<unknown>([h.thing, h.about, h.with, ...listed(h.effects).filter((e) => e?.kind !== 'uses').map((e) => e?.thing)]); on.set(h.id, x); } return x; };
    // What is only planned for something that was taken back is shown nowhere (`idle`), so it holds nothing up either, but for that very thing. It does once the thing is up itself.
    const waits = (h: Happening) => plan(h) && this.off.has(h.thing!) && !up.has(h.thing!);
    const stands = (by: Id, id: Id) => { const r = this.recs.get(by); return !!r && by !== id && !this.off.has(by) && (isThing(r) || (of(r).has(id) && (r.thing === id || !waits(r)))); };
    const leaned = (id: Id) => { for (const m of [this.byName, this.byThing]) for (const by of m.get(id) ?? []) if (stands(by, id)) return true; return false; };
    // First those that something standing leans on. Then each of them once, and only what it names itself: walked over again and again, a long chain cost its square, at every change.
    const add = (id: unknown) => { if (frames.has(id as Id) && !up.has(id as Id)) { up.add(id as Id); list.push(id as Id); } };
    for (const id of frames) if (this.changedSince(id) || leaned(id)) add(id);
    for (let id = list.pop(); id !== undefined; id = list.pop()) {
      named(this.recs.get(id)!, add);
      for (const by of this.byThing.get(id) ?? []) { const h = this.recs.get(by) as Happening | undefined; if (h?.thing === id && plan(h) && !this.off.has(by)) for (const x of of(h)) add(x); }      // what was waiting for it
    }
    for (const id of frames) if (up.has(id) === !!this.recs.get(id)?.gone) { this.write(id, 'gone', up.has(id) ? undefined : true); changed.add(id); }
    return changed;
  }
  private write(id: Id, f: string, v: unknown): void {
    const at = this.laying, half = at?.recs.get(id), w = half ?? { ...(this.asWritten(id) ?? { id }) } as Record<string, unknown>;
    if (drops(f, v)) delete w[f]; else w[f] = v;
    if (!at) this.set(id, w, INDEXED.has(f)); else { if (!half) at.recs.set(id, w); if (INDEXED.has(f)) at.indexed.add(id); }
  }
  private set(id: Id, w: Record<string, unknown>, indexed: boolean): void {
    const old = this.recs.get(id), r = this.stand(w as unknown as Rec); if (indexed) this.put(r, old); else { this.stale(isThing(r)); this.recs.set(id, r); this.judge(r); }
  }
  /** A record as it is becoming, or as it stands. */
  private becoming(id: Id): Record<string, unknown> | undefined { return this.laying?.recs.get(id) ?? this.recs.get(id) as unknown as Record<string, unknown> | undefined; }

  /**
   * Undo = a new change that puts back every field this change still owns. A field written since, by anyone, is left
   * alone and named, so nobody's later work is lost. A record the change made is marked gone, not half-emptied.
   */
  undo(at: Stamp, by: Id): { change: Change; kept: Op[] } {
    const c = this.log.get(at); if (!c || c.old || c.forget) throw new Error('nothing to undo');
    const every = c.ops, all = every.filter((o) => !this.newer(o.id)), ops: Op[] = [], kept: Op[] = every.filter((o) => this.newer(o.id)), src = (id: Id, f: string) => this.regs.get(id)?.[f]?.src;
    const made = new Set(all.filter((o) => (o.f === 'role' || o.f === 'act') && o.was === undefined && o.wasSrc === undefined).map((o) => o.id));
    const back = (id: Id, f: string, v: unknown, was: unknown, more: Partial<Op>) => ops.push({ id, f, v, was, ...(isWords(f) ? { over: [this.regs.get(id)![f].at], ...this.under(id) } : f === 'gone' && v ? { over: this.standing(id).map((x) => x.at) } : {}), ...more });
    for (const id of made) {
      const touched = all.filter((o) => o.id === id && src(id, o.f) !== at);
      // Somebody else has marked it as done, before they heard of this: then it stays, and so does what was planned.
      const marked = this.regs.get(id)?.did, theirs = marked && marked.src !== at && (this.asWritten(id) as Happening | undefined)?.did;
      if (theirs) kept.push(...all.filter((o) => o.id === id)); else if (touched.length) { kept.push(...touched); const mine = all.find((o) => o.id === id && o.f === 'did'); if (mine && marked?.src === at) back(id, 'did', undefined, mine.v, { wasSrc: at }); } else back(id, 'gone', true, undefined, { wasSrc: src(id, 'gone'), over: this.standing(id).filter((x) => x.src === at).map((x) => x.at) });
    }
    for (const o of all) {
      if (made.has(o.id)) continue;
      if (src(o.id, o.f) !== (o.src ?? at)) kept.push(o);                      // o.src: undoing an undo
      // It had been taken off, this change brought it back, and words were written in it since: it stays, as with one that was made by this change.
      else if (o.f === 'gone' && o.was && this.standing(o.id).some((x) => x.src !== at && x.at > at)) kept.push(o);
      else back(o.id, o.f, o.was, o.v, { src: o.wasSrc ?? '0', wasSrc: o.src ?? at });
    }
    const now = this.stamp(ops);
    // What is taken off again is taken off with everything this very change puts back into it, or an old "done" would lift it out.
    const change: Change = { at: now, by, undoes: at, ops: ops.map((o) => (o.f === 'gone' && o.v ? { ...o, over: [...o.over ?? [], now] } : o)) }; return { change: this.keep(change), kept };
  }
  /** Is anything of this change still in the records? What `agree` took off is not, though nobody took it back. */
  holds(at: Stamp): boolean { return !!this.log.get(at)?.ops.some((o) => this.regs.get(o.id)?.[o.f]?.src === at && !this.off.has(o.id)); }
  /** Did this change take something off that is off to this day because of it? Nothing of it is in the records, and yet there is something to put back. */
  removes(at: Stamp): boolean { return !!this.log.get(at)?.ops.some((o) => o.f === 'gone' && !!o.v && this.regs.get(o.id)?.gone?.src === at); }

  /**
   * Two devices worked on one sentence before they had met, and both wrote. Only what `stands` says is to stay: every field that another of the sentence's changes
   * holds gets what a standing one gave it, or what was there before; a record that no standing one made is gone, unless somebody has worked on it since.
   * It says what the records should be and not what to turn back, so two devices may do it at once, in any order, and once more changes nothing.
   * `stands` is asked for each record: of a sentence about a medicine and some milk, an answer about the medicine leaves the milk with the change that made it.
   * Each value keeps the change it comes from, so an Undo of the one that stands still takes everything back.
   */
  agree(source: Id, stands: (c: Change, id: Id) => boolean, by: Id): Change | undefined {
    const all = this.causedBy(source), evened = all.filter((c) => c.say === EVENED), theirs = all.filter((c) => c.say !== EVENED); if (all.some((c) => c.old)) return undefined;
    const last = [...theirs].sort((a, b) => (a.at < b.at ? 1 : -1)), mine = new Set(evened.map((c) => c.at)), every = new Set(all.map((c) => c.at)), ops: Op[] = [];
    const makes = (cs: Change[], id: Id) => cs.some((c) => c.ops.some((o) => o.id === id && (o.f === 'role' || o.f === 'act') && o.was === undefined && o.wasSrc === undefined));
    for (const id of new Set(all.flatMap((c) => c.ops.map((o) => o.id)))) {
      const keep = last.filter((c) => stands(c, id)), rest = [...last.filter((c) => !keep.includes(c)), ...evened], from = new Set(rest.map((c) => c.at)); if (!rest.some((c) => c.ops.some((o) => o.id === id))) continue;
      const regs = this.regs.get(id), rec = this.asWritten(id) as unknown as Record<string, unknown> | undefined; if (!regs || !rec || this.forgotten.has(id) || this.newer(id)) continue;
      // Taken off by an evening, or by an Undo of another device's answer that does not stand: the one that stands made it too, and has not been taken back.
      const made = makes(keep, id), off = this.off.has(id), took = off ? this.log.get(regs.gone.src)?.undoes : undefined, evenedOut = off && (from.has(regs.gone.src) || (made && !!took && from.has(took)));
      if (off && !evenedOut) continue;                                     // a person took it back
      // What was evened out comes back only with an answer that stands and had made it. A device that knows it from a snapshot does not know who made it, and then it stays off.
      if (!made && (evenedOut || makes(theirs, id))) {
        if (!off && Object.entries(regs).every(([f, r]) => f === 'gone' || !r.src || r.src === '0' || every.has(r.src) || mine.has(r.at))) { const by = keep.find((c) => c.ops.some((o) => o.id === id && o.f === 'gone' && !!o.v)); ops.push({ id, f: 'gone', v: true, ...(by ? { src: by.at } : {}), over: this.standing(id).map((x) => x.at) }); } continue;
      }
      if (evenedOut) ops.push({ id, f: 'gone', was: true, wasSrc: regs.gone.src });
      for (const [f, r] of Object.entries(regs)) {
        if (f === 'gone') continue; const good = keep.flatMap((c) => c.ops.filter((o) => o.id === id && o.f === f).map((o) => ({ v: o.v, src: c.at })))[0];
        const first = theirs.flatMap((c) => c.ops.filter((o) => o.id === id && o.f === f).map((o) => ({ at: c.at, v: o.was, src: o.wasSrc ?? '0' }))).sort((a, b) => (a.at < b.at ? -1 : 1))[0], want = good ?? { v: first?.v, src: first?.src ?? '0' };
        // Written by one that does not stand, or put back by an evening that knew of another answer.
        const off = (x: { at: Stamp; src: Stamp }) => from.has(x.src) || (mine.has(x.at) && x.src === (first?.src ?? '0') && x.src !== want.src);
        if (!isWords(f)) { if (off(r)) ops.push({ id, f, v: want.v, was: rec[f], src: want.src, wasSrc: r.src }); continue; }
        const now = [versionOf(r, rec[f]), ...(r.more ?? [])].filter((x) => x.at), bad = now.filter(off), [top] = now.filter((x) => !off(x)); if (!bad.length) continue;
        ops.push({ id, f, v: top ? top.v : want.v, was: rec[f], src: top ? top.src : want.src, wasSrc: r.src, over: [...bad, ...(top ? [top] : [])].map((x) => x.at) });
      }
    }
    // Said once by this device, and nobody has done anything to the sentence or that record since: another version that knows other rules is not corrected in turn, or the two never stop (proposal 050).
    const own = evened.filter((c) => deviceOf(c.at) === this.device), since = (at: Stamp, id: Id) => { for (const [k, c] of this.log) if (k > at && c.say !== EVENED && c.ops.some((o) => o.id === id || o.id === source)) return true; return false; };
    const left = ops.filter((o) => { const had = own.findLast((c) => c.ops.some((x) => x.id === o.id && x.f === o.f && same([x.v, x.src], [o.v, o.src]))); return !had || since(had.at, o.id); });
    if (!left.length || crowded(left)) return undefined; const change: Change = { at: this.stamp(ops), by, from: source, say: EVENED, ops: left }; return this.keep(change);
  }

  /**
   * Forget is not undo. The words go from the record, from every old change that carried them (each op holds the value before it), and from
   * anything that arrives later. Only the id stays, so nothing brings it back. A known line whose id is made from its source is not learned again.
   */
  forget(ids: Id | Id[], by: Id, say?: string): Change {
    const all = new Set([ids].flat()); for (const id of this.leavings({ of: all })) all.add(id);
    const c: Change = { at: this.stamp(), by, ...(say ? { say } : {}), forget: [...all], ops: [] }; return this.keep(c);
  }
  /**
   * Records that were taken back and still hold their words, though nobody is ever to see them again. An Undo keeps the words, because it can be undone itself. That ends
   * - when all that stands behind the record is forgotten (`of`: is being forgotten right now), if it had been taken back by then. Whoever forgets a sentence means also what it had made,
   *   on whichever device that was, and what is not there to be seen cannot be forgotten by hand;
   * - when the taking back is older than `before`, and can itself not be undone any more.
   * What somebody can still see stays, as ever: a payment is not gone because the sentence is. So does what something in sight hangs on, such as the account of another payment.
   * What a person deleted goes when its days are over, whatever still names it.
   * A day of something that still runs stays as well, as long as that does.
   * And what a source brought (a statement, a calendar) does not go by its age: it would never come back, also when somebody hands the same paper over again.
   */
  leavings(o: { of?: ReadonlySet<Id>; before?: Stamp; /** The same as a time, for what a person deleted: that goes after its own days. */ now?: number } = {}): Id[] {
    const gone = [...this.recs.values()].filter((r) => r.gone && !this.newer(r.id)), out = new Set<Id>(), named = (id: Id) => [...this.byThing.get(id) ?? []].some((x) => !this.recs.get(x)?.gone), now = (id: Id) => !!o.of?.has(id) || out.has(id);
    // The history is walked through only when something here may have to go: after some years most of it is still on the disk.
    let forgot: Map<Id, Stamp> | undefined; const at = (id: Id): Stamp => { if (!forgot) { forgot = new Map(); for (const c of this.log.values()) for (const x of c.forget ?? []) if ((forgot.get(x) ?? '') < c.at) forgot.set(x, c.at); } return forgot.get(id) ?? ''; };
    // A day of something that still runs keeps its name, however long ago a mark on it was taken back. A forgotten name is one that nobody can write under any more, and the day may be marked again, also by a device that has not heard of any of this: a tablet that was taken would ring once more.
    const runs = (r: Rec): boolean => { const t = 'slot' in r && r.slot && r.thing ? this.recs.get(r.thing) : undefined; return !!t && !t.gone; };
    const makers = (r: Rec): Id[] => { if (r.from?.length) return r.from.map((x) => x.id); const w = this.wrote(r.id, 'role' in r ? 'role' : 'act'), from = w && this.log.get(w)?.from; return from ? [from] : []; };
    for (let more = true; more;) {                                              // what is forgotten may have stood behind something else
      more = false;
      for (const r of gone) {
        if (out.has(r.id) || o.of?.has(r.id) || (!r.deleted && named(r.id))) continue;
        const off = this.regs.get(r.id)?.gone?.at ?? '', by = makers(r), all = by.length > 0 && by.every((id) => now(id) || this.forgotten.has(id)) && by.some((id) => now(id) || at(id) > off);
        const old = !runs(r) && (r.deleted ? o.now !== undefined && this.isOver(r, o.now) : !!o.before && off < o.before && this.history.past(off)) && (r.deleted || ['said', 'sent'].includes(r.via) || ('act' in r && r.act === 'do' && r.via === 'worked'));
        if (all || old) { out.add(r.id); more ||= all; }
        // With what was deleted go the hours that another device wrote on it, and the mail it was read from: the next reading would write it down again.
        if (old && r.deleted) { for (const x of this.byThing.get(r.id) ?? []) { const h = this.recs.get(x); if (h && !isThing(h) && h.thing === r.id && hangsOn(h)) out.add(x); } for (const x of r.from ?? []) if (x.id.startsWith('mail:')) out.add(x.id); }
      }
    }
    return [...out];
  }
  /** All of a list at once: the history is gone through one time, however long the list is. */
  private erase(ids: Id[]): void {
    this.stale(); const gone = new Set(ids);
    for (const id of gone) { this.forgotten.add(id); this.dirty.recs.add(id); this.unindex(this.recs.get(id)); this.recs.delete(id); this.raw.delete(id); this.regs.delete(id); this.thingIds.delete(id); this.off.delete(id); this.odd.delete(id); this.left.delete(id); }
    for (const id of gone) for (const x of this.ups.set(id, undefined)) { const r = this.asWritten(x); if (r) this.put(this.place(r)); }
    for (const [k, x] of this.log) if (x.ops.some((o) => gone.has(o.id))) {
      // What deleted something that is nowhere any more can be undone no more, and not in part either: nobody would hear that only the rest came back.
      const over = x.ops.some((o) => o.f === 'deleted' && o.v === true && gone.has(o.id)), y = over ? slim(x) : x; this.log.set(k, { ...y, ops: y.ops.filter((o) => !gone.has(o.id)) }); this.dirty.log.add(k);
    }
  }

  /** What this sentence had changed in other records and was taken back, or evened out, keeps its values in the history for an Undo. With the sentence they go. */
  private blank(source: Id): void {
    for (const k of this.made.get(source) ?? []) { const c = this.log.get(k)!, back = this.undoings.get(c.at) ?? []; if (back.length || c.say === EVENED) for (const x of [k, ...back]) { const y = this.log.get(x)!; if (!y.old) { this.log.set(x, slim(y)); this.dirty.log.add(x); } } }
  }

  /** Records whose words turned up here after they had been forgotten, or in something of mine that others may have by now. Who keeps the locked copy small and clean has to hear of the forget once more. */
  private owed = new Set<Id>();
  /** Forgotten elsewhere, and heard of here just now. */
  private late = new Set<Id>();
  owes(): Id[] {
    // What this device took back before it had heard counts as taken back before, whatever the two clocks say. Nobody else can know that it had not heard.
    const late = this.late.size ? this.leavings({ of: this.late }).filter((id) => deviceOf(this.regs.get(id)?.gone?.at ?? '') === this.device) : [];
    const ids = [...new Set([...this.owed, ...late])]; this.owed.clear(); this.late.clear(); return ids;
  }
  private owe(id: Id): void { for (const [f, v] of Object.entries(this.becoming(id) ?? {})) if (holdsTaken(f) && deviceOf(this.regs.get(id)?.[f]?.at ?? '') === this.device) this.clean(f, v, true); }
  private clean(f: string, v: unknown, owe: boolean): unknown { return this.forgotten.size && holdsTaken(f) ? untaken(f, v, (id) => this.forgotten.has(id), (id) => { if (owe) this.owed.add(id); }) : v; }
  private cleanOp(o: Op, owe: boolean): Op { if (!holdsTaken(o.f)) return o; const v = this.clean(o.f, o.v, owe), was = this.clean(o.f, o.was, owe); return v === o.v && was === o.was ? o : { ...o, ...(o.v === undefined ? {} : { v }), ...(o.was === undefined ? {} : { was }) }; }
  /** Something was forgotten: its words go from every question that took it along, now and in the history. Returns those sentences. `theirs`: another device said so. */
  private untake(theirs: boolean): Id[] {
    const out: Id[] = [];
    for (const r of this.recs.values()) {
      // Not asked whether it is a sentence: what made it one may still be on its way from another device.
      let next: Record<string, unknown> | undefined;
      for (const f in r) { if (!holdsTaken(f)) continue; const v = (r as unknown as Record<string, unknown>)[f], left = this.clean(f, v, theirs && deviceOf(this.regs.get(r.id)?.[f]?.at ?? '') === this.device); if (left !== v) { next ??= { ...r }; next[f] = left; const w = this.raw.get(r.id); if (w) this.raw.set(r.id, { ...w, [f]: left } as Rec); } }
      if (next) { this.recs.set(r.id, next as unknown as Rec); this.dirty.recs.add(r.id); out.push(r.id); }
    }
    for (const [k, x] of this.log) { const ops = x.ops.map((o) => this.cleanOp(o, false)); if (ops.some((o, i) => o !== x.ops[i])) { this.log.set(k, { ...x, ops }); this.dirty.log.add(k); } }
    this.stale(); return out;
  }

  /** Old values leave the undo history. What stays says which fields a sentence changed, and no longer what they held. Returns the changes it emptied, `most` of them at the most. */
  trim(before: number, most = Infinity): Change[] {
    const limit = stampOf(before * 1000, ''), out: Change[] = [];
    // What is still on the disk is old already.
    for (const [k, c] of this.log.here()) if (!c.old && c.at < limit && this.history.isOld(c, limit)) { if (out.length >= most) break; const less = slim(c); this.log.set(k, less); this.dirty.log.add(k); out.push(less); }
    return out;
  }

  // ---------- moving a whole life
  snapshot(): Snapshot { return { recs: [...this.recs.keys()].map((id) => this.asWritten(id)!), regs: [...this.regs], forgotten: [...this.forgotten], seen: [...this.seen], ...(this.gaps.length ? { gaps: structuredClone(this.gaps) } : {}) }; }
  /** Start from what this device had saved. */
  restore(s: Omit<Snapshot, 'regs'> & { regs: [Id, Record<string, Reg> | Written][] }, log: Change[] = [], later?: Later): void {
    for (const x of s.recs) { const r = this.stand(x); this.unindex(this.recs.get(r.id)); this.recs.set(r.id, r); this.index(r, true); this.judge(r); }
    this.stale();
    this.regs = new Registers(s.regs); this.forgotten = new Set(s.forgotten); this.seen = new Map(s.seen); this.floor = new Map(s.floor); this.gaps = structuredClone(s.gaps ?? []);
    for (const c of log) { this.log.set(c.at, c); this.note(c.at, c); }
    if (later) this.log.wait(later, () => { this.noted(); });
    // Also for what an earlier version took away from under others: it is there again at once, and not only at the next change.
    this.off = new Set(s.recs.flatMap((r) => r.gone || (isThing(r) && FRAMES.has(r.role) && this.taken(r.id)) ? [r.id] : [])); for (const id of this.lean()) this.dirty.recs.add(id);
    for (const at of this.seen.values()) this.last = Math.max(this.last, this.heard(at));
  }
  /**
   * Take in another device's whole state, or a part of it, without losing anything that state has not seen. Returns the records it touched.
   * `before`: what this device had seen before the first part. While parts are missing, `seen` must not move, or a word in a later part
   * would look like one that was replaced here. See `mergeOf`.
   */
  join(s: Snapshot, before?: Map<string, Stamp>): Set<Id> {
    const touched = new Set<Id>(), theirs = new Map(s.seen), mine = before ?? this.seen, gaps = new Map([[theirs, s.gaps ?? []], [mine, this.gaps]]), over = new Map([...gaps].map(([seen, g]) => [seen, new Set(g.flatMap((x) => x.over ?? []))]));
    // Words in a gap that a later change replaced are known to be gone, also by one who has read nothing else from that device.
    const had = (seen: Map<string, Stamp>, at: Stamp, word: string) => over.get(seen)!.has(word) || (at <= (seen.get(deviceOf(at)) ?? '') && !gaps.get(seen)!.some((g) => inGap(g, at)));
    const news = s.forgotten.filter((id) => !this.forgotten.has(id)); if (news.length) { this.log.whole(); for (const id of news) if ((theirs.get(this.device) ?? '') < (this.wrote(id, 'gone') ?? '')) this.spare(id); this.erase(news); }      // as in `receive`: first everything is here, and then it is changed
    for (const id of news) { this.blank(id); touched.add(id); this.late.add(id); }
    if (news.length) for (const id of this.untake(true)) touched.add(id);
    const recs = new Map(s.recs.map((r) => [r.id, r as unknown as Record<string, unknown>]));
    const at = laid(); this.laying = at;                        // each record once, as in `receive`
    try { for (const [id, regs] of s.regs) {
      if (this.forgotten.has(id)) continue;
      const my = this.regs.get(id) ?? {}; this.regs.set(id, my);
      for (const [f, r] of Object.entries(regs)) {
        const v = this.clean(f, recs.get(id)?.[f], true), cur = my[f];
        if (!isWords(f)) { if (!cur || cur.at < r.at) { my[f] = r; if (f !== 'gone') this.write(id, f, v); touched.add(id); } continue; }
        // A version missing on one side was replaced there if that side had seen it, and is new otherwise.
        const mineNow = (this.recs.get(id) as unknown as Record<string, unknown> | undefined)?.[f];
        const a: Version[] = cur?.at ? [versionOf(cur, mineNow), ...(cur.more ?? [])] : [], b: Version[] = r.at ? [versionOf(r, v), ...(r.more ?? [])].map(wordsOf) : [];
        const left = [...a.filter((x) => b.some((y) => y.at === x.at) || !had(theirs, x.at, wordAt(x.at, id, f))), ...b.filter((y) => !a.some((x) => x.at === y.at) && !had(mine, y.at, wordAt(y.at, id, f)) && !this.halfway?.has(wordAt(y.at, id, f)))].sort((x, y) => (x.at < y.at ? 1 : -1));
        const [top, ...more] = within(left); if (!top) continue;
        my[f] = { at: top.at, src: top.src, ...(top.under ? { under: top.under } : {}), ...(more.length ? { more } : {}) }; this.write(id, f, top.v); touched.add(id);
      }
      if (my.gone) this.hide(id);
    } } finally { this.laying = undefined; this.lay(at, touched); }
    this.dirty.seen = true; if (!before) this.saw(theirs, s.gaps);
    for (const id of touched) this.dirty.recs.add(id);
    return touched;
  }
  /** A dose, or what counts one, as it is written and also when it is gone. */
  private ofDose(r: Rec | undefined): boolean {
    const doses = (x: Happening['effects'] | undefined) => listed(x).some((e) => e?.unit === 'dose'), raw = (id: Id | undefined) => (id === undefined ? undefined : this.recs.get(id)); if (!r) return false; if (!isThing(r)) return doses(r.effects) || (!!r.thing && this.ofDose(raw(r.thing)));
    return r.line?.unit === 'dose' || doses(r.does) || (raw(r.serves) as Thing | undefined)?.line?.unit === 'dose';
  }
  /** How many days this can be brought back after it was deleted. What went together with a medicine stays as long as that. */
  private daysOf(r: Rec): number { const at = this.wrote(r.id, 'deleted'), with_ = at ? this.log.get(at)?.ops : undefined; return this.ofDose(r) || with_?.some((o) => o.f === 'deleted' && this.ofDose(this.recs.get(o.id))) ? UNDO_DAYS : BACK_DAYS; }
  /** Deleted, and the days in which it can be brought back are over at `now`. */
  private isOver(r: Rec, now: number): boolean { const at = this.wrote(r.id, 'gone') ?? '', days = this.daysOf(r); return !!r.gone && !!r.deleted && at < History.before(now, days) && this.history.past(at, days); }
  /** This change can be undone no more: it is too old, or it deleted something whose days are over, whether the words have left the disk already or not. */
  tooLate(at: Stamp): boolean { const c = this.log.lacks(at) ? undefined : this.log.get(at); return !!c && (!!c.old || c.ops.some((o) => { const r = o.f === 'deleted' && o.v === true ? this.recs.get(o.id) : undefined; return !!r && this.isOver(r, this.history.now()); })); }

  /** Brought back here, while another device that had not heard of it forgot it because its day was over. As they stood, by the id they had. */
  spared = new Map<Id, Rec>();
  private spare(id: Id): void { const r = this.asWritten(id), g = this.regs.get(id)?.gone; if (r && !this.recs.get(id)?.gone && g && !g.hides && deviceOf(g.at) === this.device) this.spared.set(id, r); }
  /** They stand under the next id from now on, because a forgotten one never comes back: to be written by whoever keeps the disk. `to`: what each is called now. */
  anew(): { recs: Rec[]; to: Map<Id, Id> } {
    const all = [...this.spared.values()], of = (id: Id): Id => { const [base, day] = id.split('@'); return day && this.forgotten.has(base) ? `${this.next(base)}@${day}` : this.next(id); }, to = new Map(all.map((r) => [r.id, of(r.id)])); this.spared.clear();
    return { recs: all.map((r) => renamed(r, (id) => to.get(id) ?? id)), to };
  }

  /** The next changes of these devices are lost to this one. */
  lack(id: string, devices: string[]): void {
    for (const d of devices) if (d !== this.device && !this.gaps.some((g) => g.id === id && g.d === d)) this.gaps.push({ id, d, from: this.seen.get(d) ?? '' });
    this.dirty.seen = true;
    this.learn();
  }
  /** Only these are still lacking: the others came with a snapshot. */
  lacking(ids: string[]): void { this.gaps = this.gaps.filter((g) => ids.includes(g.id)); this.dirty.seen = true; }
  /** A gap that opens learns which of its words are known to be replaced: in the part of a snapshot that came first, or in another gap, which may close before it. Without that, another device takes this one for one that never had them (#102). */
  private learn(): void { this.gaps = spread(this.gaps, [...this.halfway ?? [], ...this.gaps.flatMap((g) => g.over ?? [])]); }
  /** Someone replaced these words, each as `wordAt` writes it: every gap that they lie in remembers it, and only the first once there are many (`spread`). */
  private replaced(all: string[]): void {
    let kept = 0; for (const g of this.gaps) kept += g.over?.length ?? 0;
    for (const word of all) {
      const at = word.slice(0, word.indexOf(' ')), its = this.gaps.filter((g) => inGap(g, at)); if (!its.length) continue; const many = kept + its.length > PIECES; if (many && its.some((g) => g.over?.includes(word))) continue;
      for (const g of many ? its.slice(0, 1) : its) if (!g.over?.includes(word)) { if (g.over) g.over.push(word); else g.over = [word]; kept++; this.dirty.seen = true; }
    }
  }
  /** Every change up to these stamps has been taken in, device by device, but for `gaps`. */
  saw(theirs: Iterable<[string, Stamp]>, gaps: Gap[] = []): void {
    this.dirty.seen = true;
    if (gaps.length || this.gaps.length) this.gaps = bothLack(this, { seen: new Map(theirs), gaps }, this.halfway).filter((g) => g.d !== this.device);
    for (const [d, at] of theirs) { for (const m of [this.seen, this.floor]) if (at > (m.get(d) ?? '')) m.set(d, at); this.last = Math.max(this.last, this.heard(at)); }
  }

  /** Changes that got another number while this was open, by the one they had. A page that was drawn before, or an answer that is just being made, still says that one. */
  private renamed = new Map<Stamp, Stamp>();
  /** The number that this change has now. */
  numberOf(at: Stamp): Stamp { return this.renamed.get(at) ?? at; }
  private renumbered<T>(x: T): T { return (typeof x === 'string' ? this.numberOf(x) : Array.isArray(x) ? x.map((y) => this.renumbered(y)) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, this.renumbered(v)])) : x) as T; }
  /**
   * This device has a new tag: it is a restored backup of another, or it was used alone and now joins a vault. The other device goes on
   * writing under the old one, so what nobody has seen yet moves to the new tag, or two different changes could carry one stamp.
   * `unsent`: my changes the server does not have, oldest first. They come back as they must now be sent.
   */
  renumber(device: string, unsent: Change[]): Change[] {
    this.log.whole();                                                             // before anything is changed: a disk that fails here must not leave half of it renumbered
    const old = this.device, to = new Map(unsent.map((c) => [c.at, c.at.slice(0, 11) + device])), n = (s: Stamp) => to.get(s) ?? s;
    for (const [was, at] of this.renamed) this.renamed.set(was, n(at)); for (const [was, at] of to) this.renamed.set(was, at);
    const all = <T extends object>(x: T): T => Object.fromEntries(Object.entries(x).map(([k, v]) => [k, STAMPS.has(k) ? (Array.isArray(v) ? v.map(n) : n(v as Stamp)) : v])) as T;
    // An answer names the changes that came of its sentence. With the old numbers there, nothing said before the vault answered could be taken back, and no question under it answered.
    const change = (c: Change): Change => ({ ...all(c), ops: c.ops.map((o) => o.f === 'reply' ? this.renumbered(all(o)) : all(o)) });
    this.device = device; this.dirty.seen = true; this.history.moved(to);
    for (const id of new Set(unsent.flatMap((c) => c.ops.map((o) => o.id)))) {
      const regs = this.regs.get(id); if (!regs) continue;
      this.regs.set(id, Object.fromEntries(Object.entries(regs).map(([f, r]) => [f, { ...all(r), ...(r.more ? { more: r.more.map(all) } : {}) }]))); this.dirty.recs.add(id);
      const rec = this.recs.get(id); if (rec && 'reply' in rec && rec.reply) this.recs.set(id, { ...rec, reply: this.renumbered(rec.reply) });
    }
    for (const [k, c] of [...this.log]) if (to.has(c.at)) { const x = change(c); this.stale(false); this.log.delete(k); this.log.set(x.at, x); this.dirty.log.add(k).add(x.at); }
    this.regs.rest(); this.noted();
    let had = this.floor.get(old) ?? ''; for (const c of this.log.values()) if (deviceOf(c.at) === old && c.at > had) had = c.at;
    if (had) this.seen.set(old, had); else this.seen.delete(old);
    const last = unsent.at(-1); if (last) this.seen.set(device, n(last.at));
    return unsent.map(change);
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
    const mark = <K extends string>(m: Under<K>, k: K | undefined) => { if (k === undefined) return; if (on) m.add(k, r.id); else m.delete(k, r.id); };
    // What came from outside may have any shape: `judge` leaves it out of every page, and until then nothing here falls over it.
    const each = <T extends object>(v: T[] | undefined): T[] => (Array.isArray(v) ? v.filter((x) => !!x && typeof x === 'object') : []);
    for (const w of each(r.from)) mark(this.bySource, w.id);
    named(r, (id) => { if (typeof id === 'string') mark(this.byName, id); });
    if (isThing(r)) { this.thingIds.add(r.id); return; }
    this.thingIds.delete(r.id);   // its kind may have changed
    // A happening can arrive field by field, so any of these may still be missing.
    mark(this.byDay, r.when?.day); mark(this.byThing, r.thing); for (const e of each(r.effects)) mark(this.byThing, e.thing);
  }
}

/** The same id on every device, so two phones that touch Tuesday's guitar touch one record. */
export const occ = (rhythm: Id, slot: Day) => `${rhythm}@${slot}`;
export function occurrence(t: Thing, d: Day): Happening {
  const r = t.rule!;
  return { id: occ(t.id, d), act: 'do', by: t.by, via: t.via, thing: t.id, slot: d, state: 'planned', ...(t.with ? { with: t.with } : {}), effects: t.does ?? [],
    when: { day: d, ...(r.at ? { start: wall(d, r.at) as Wall } : {}), ...(r.minutes ? { minutes: r.minutes } : {}), ...(r.zone ? { zone: r.zone } : {}) } };
}
