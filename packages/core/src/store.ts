// One way to write: a change. One way to go back: another change.
// A change is a list of whole-field writes under one stamp, so it lands everywhere or loses field by field, never torn.
// The merge rules are R1's (docs/research/r1.md): a clock that a wrong wall clock cannot fool, words that are never dropped, a final forget.
import { isThing, MINE, WORDS, type Day, type Happening, type Id, type Rec, type Thing, type Wall } from './schema.ts';
import { addDays, dayNo, days, wall } from './time.ts';

/** 11 base-36 characters of (milliseconds x 1000 plus a counter), then the device's tag. Sorts as text, and is good until the year 2255. */
export type Stamp = string;
export const stampOf = (t: number, device: string): Stamp => t.toString(36).padStart(11, '0') + device;
export const timeOf = (s: Stamp): number => parseInt(s.slice(0, 11), 36);
export const deviceOf = (s: Stamp): string => s.slice(11);

/** src: which change the value first came from, when it was put back by an undo. over: for words, the versions this one knowingly replaces. */
export interface Op { id: Id; f: string; v?: unknown; was?: unknown; src?: Stamp; wasSrc?: Stamp; over?: Stamp[] }
/** part: the audience this piece is locked for. old: its values have been dropped, so it can no longer be undone. */
export interface Change { at: Stamp; by: Id; from?: Id; undoes?: Stamp; say?: string; part?: Id; forget?: Id[]; old?: true; ops: Op[] }

interface Version { at: Stamp; src: Stamp; v: unknown }
/** at: who wins. src: which change this VALUE first came from. more: other versions of a person's words, still standing. dead: replaced before they arrived. */
export interface Reg { at: Stamp; src: Stamp; more?: Version[]; dead?: Stamp[] }
export interface Snapshot { recs: Rec[]; regs: [Id, Record<string, Reg>][]; forgotten: Id[]; seen: [string, Stamp][] }

/** The same text for the same value, whatever order its keys were written in. Absent is not null: a task nobody holds (null) is not a task that is not shared (absent). */
export const canon = (v: unknown): string => JSON.stringify(v, (_, x) =>
  x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).filter(([, y]) => y !== undefined).sort(([a], [b]) => (a < b ? -1 : 1))) : x) ?? 'absent';
const same = (a: unknown, b: unknown) => a === b || canon(a) === canon(b);
/** Fields the index looks at. */
const INDEXED = new Set(['role', 'from', 'when', 'thing', 'effects']);
const drops = (f: string, v: unknown) => v === undefined || (v === null && f !== 'holder');

export class Store {
  recs = new Map<Id, Rec>();
  regs = new Map<Id, Record<string, Reg>>();
  log = new Map<string, Change>();
  forgotten = new Set<Id>();
  /** The newest stamp taken in from each device. Each device's changes arrive in order, so everything older has been seen too. */
  seen = new Map<string, Stamp>();
  readonly device: string;
  private last = 0;
  private readonly now: () => number;
  // Kept beside the records so that a day or a line is a lookup and not a walk through a whole life.
  private thingIds = new Set<Id>();
  private byDay = new Map<Day, Set<Id>>();
  private byThing = new Map<Id, Set<Id>>();
  private bySource = new Map<Id, Set<Id>>();

  /** device: this device's tag. now: the wall clock in milliseconds. */
  constructor(device = 'phone', now: () => number = Date.now) { this.device = device; this.now = now; }

  // ---------- reading
  get = (id: Id): Rec | undefined => { const r = this.recs.get(id); return r && !r.gone ? r : undefined; };
  /** The thing, or undefined. */
  find(id: Id | undefined): Thing | undefined { const r = id === undefined ? undefined : this.get(id); return r && isThing(r) ? r : undefined; }
  thing(id: Id): Thing { const t = this.find(id); if (!t) throw new Error('no such thing'); return t; }
  *things(): Generator<Thing> { for (const id of this.thingIds) { const r = this.recs.get(id)!; if (!r.gone) yield r as Thing; } }
  *haps(): Generator<Happening> { for (const r of this.recs.values()) if (!r.gone && !isThing(r)) yield r; }
  /** Every happening that is an occurrence of this thing, hangs on it, or has an effect on it. */
  touching(id: Id): Happening[] { return this.pick(this.byThing.get(id)) as Happening[]; }
  /** Every record this sentence, mail or note stands behind. */
  witnessedBy(source: Id): Rec[] { return this.pick(this.bySource.get(source)); }
  private pick(ids: Set<Id> | undefined): Rec[] { return [...ids ?? []].map((id) => this.recs.get(id)!).filter((r) => !r.gone); }

  /**
   * Everything on days a..b: stored happenings, plus rhythm occurrences nobody has touched yet.
   * Leaving one out for good is state 'skipped', never `gone`: gone means "as if never touched", so the rule shows it again.
   */
  between(a: Day, b: Day): Happening[] {
    const out: Happening[] = [];
    if (dayNo(b) - dayNo(a) < this.byDay.size) for (let d = a; d <= b; d = addDays(d, 1)) out.push(...this.pick(this.byDay.get(d)) as Happening[]);
    else for (const [d, ids] of this.byDay) if (d >= a && d <= b) out.push(...this.pick(ids) as Happening[]);
    for (const t of this.things()) if (t.role === 'rhythm' && t.state !== 'dropped' && t.rule)
      for (const d of days(t.rule, a, b)) if (!this.get(occ(t.id, d))) out.push(occurrence(t, d));
    return out.sort((x, y) => (x.when.start ?? x.when.day).localeCompare(y.when.start ?? y.when.day) || (x.id < y.id ? -1 : 1));
  }

  /** Other versions of a person's words that two devices wrote without seeing each other, newest first. */
  versions(id: Id, f: string): { at: Stamp; v: unknown }[] { return (this.regs.get(id)?.[f]?.more ?? []).map(({ at, v }) => ({ at, v })); }

  // ---------- writing
  /** t = max(last + 1, wall clock). So an edit made after seeing another always wins, even when a clock is a year out. */
  private stamp(): Stamp { this.last = Math.max(this.last + 1, this.now() * 1000); return stampOf(this.last, this.device); }

  /** Write records as they should now be. Only the fields that differ become ops. */
  commit(by: Id, next: (Rec | { id: Id; gone: true })[], meta: { from?: Id; say?: string } = {}): Change {
    const ops: Op[] = [];
    for (const r of next) {
      const old = (this.recs.get(r.id) ?? {}) as Record<string, unknown>, neu = r as unknown as Record<string, unknown>, regs = this.regs.get(r.id);
      const keys = 'gone' in r && Object.keys(r).length === 2 ? ['gone'] : new Set([...Object.keys(old), ...Object.keys(neu)]);
      for (const f of keys) if (f !== 'id' && !same(old[f], neu[f])) ops.push({ id: r.id, f, v: neu[f], was: old[f], ...(regs?.[f] ? { wasSrc: regs[f].src } : {}), ...(WORDS.has(f) && regs?.[f] ? { over: [regs[f].at] } : {}) });
    }
    const c: Change = { at: this.stamp(), by, ...meta, ops }; this.receive(c); return c;
  }

  /** Settle two versions of a person's words: this text stands, and every other version is knowingly replaced. */
  settle(by: Id, id: Id, f: string, v: unknown): Change {
    const reg = this.regs.get(id)![f], was = (this.recs.get(id) as unknown as Record<string, unknown>)[f];
    const c: Change = { at: this.stamp(), by, ops: [{ id, f, v, was, wasSrc: reg.src, over: [reg.at, ...(reg.more ?? []).map((m) => m.at)] }] }; this.receive(c); return c;
  }

  /** The same door for my own changes and everyone else's. Any order, any number of times, same result. Returns the records it touched. */
  receive(c: Change): Set<Id> {
    const touched = new Set<Id>(), key = c.part ? `${c.at}|${c.part}` : c.at;
    this.last = Math.max(this.last, timeOf(c.at));
    if (this.log.has(key) || this.echo(c)) return touched;
    if (c.at > (this.seen.get(deviceOf(c.at)) ?? '')) this.seen.set(deviceOf(c.at), c.at);
    if (c.forget) for (const id of c.forget) { this.erase(id); touched.add(id); }
    const ops = c.ops.filter((o) => !this.forgotten.has(o.id));
    this.log.set(key, ops.length === c.ops.length ? c : { ...c, ops });
    for (const o of ops) { this.apply(c.at, o); touched.add(o.id); }
    return touched;
  }
  /** My own change, back from the shared log: a piece of something this device already holds whole. */
  private echo(c: Change): boolean {
    const whole = c.part ? this.log.get(c.at) : undefined;
    return !!whole && !whole.part && c.ops.every((o) => whole.ops.some((x) => x.id === o.id && x.f === o.f));
  }
  private apply(at: Stamp, o: Op): void {
    const regs = this.regs.get(o.id) ?? {}, cur = regs[o.f], mine: Version = { at, src: o.src ?? at, v: o.v };
    this.regs.set(o.id, regs);
    if (!WORDS.has(o.f)) { if (!cur || cur.at < at) { regs[o.f] = { at, src: mine.src }; this.write(o.id, o.f, o.v); } return; }
    // Words: every version stands until someone who had it in front of them replaces it. The newest one is shown.
    const now = (this.recs.get(o.id) as unknown as Record<string, unknown> | undefined)?.[o.f], over = new Set(o.over ?? []), dead = new Set(cur?.dead ?? []);
    const standing: Version[] = cur?.at ? [{ at: cur.at, src: cur.src, v: now }, ...(cur.more ?? [])] : [];
    for (const s of over) if (!standing.some((x) => x.at === s)) dead.add(s);
    if (!dead.delete(at)) standing.push(mine);
    const left = standing.filter((x) => !over.has(x.at)).sort((a, b) => (a.at < b.at ? 1 : -1)), [top, ...more] = left;
    regs[o.f] = { at: top?.at ?? '', src: top?.src ?? '', ...(more.length ? { more } : {}), ...(dead.size ? { dead: [...dead].sort() } : {}) };
    this.write(o.id, o.f, top?.v);
  }
  private write(id: Id, f: string, v: unknown): void {
    const old = this.recs.get(id), r = { ...(old ?? { id }) } as Record<string, unknown>;
    if (drops(f, v)) delete r[f]; else r[f] = v;
    if (INDEXED.has(f)) this.put(r as unknown as Rec, old); else this.recs.set(id, r as unknown as Rec);
  }

  /**
   * Undo = a new change that puts back every field this change still owns. A field written since, by anyone, is left
   * alone and named, so nobody's later work is lost. A record the change made is marked gone, not half-emptied.
   */
  undo(at: Stamp, by: Id): { change: Change; kept: Op[] } {
    const parts = [...this.log].filter(([k]) => k === at || k.startsWith(at + '|')).map(([, x]) => x);   // one sentence may live in two logs; it is still one undo
    if (!parts.length || parts.some((p) => p.old || p.forget)) throw new Error('nothing to undo');
    const all = parts.flatMap((x) => x.ops), ops: Op[] = [], kept: Op[] = [], src = (id: Id, f: string) => this.regs.get(id)?.[f]?.src;
    const made = new Set(all.filter((o) => (o.f === 'role' || o.f === 'act') && o.was === undefined && o.wasSrc === undefined).map((o) => o.id));
    const back = (id: Id, f: string, v: unknown, was: unknown, more: Partial<Op>) => ops.push({ id, f, v, was, ...more, ...(WORDS.has(f) ? { over: [this.regs.get(id)![f].at] } : {}) });
    for (const id of made) {
      const touched = all.filter((o) => o.id === id && src(id, o.f) !== at);
      if (touched.length) kept.push(...touched); else back(id, 'gone', true, undefined, { wasSrc: src(id, 'gone') });
    }
    for (const o of all) {
      if (made.has(o.id)) continue;
      if (src(o.id, o.f) !== (o.src ?? at)) kept.push(o);                      // o.src: undoing an undo
      else back(o.id, o.f, o.was, o.v, { src: o.wasSrc ?? '0', wasSrc: o.src ?? at });
    }
    const change: Change = { at: this.stamp(), by, undoes: at, ops }; this.receive(change); return { change, kept };
  }

  /**
   * Forget is not undo. The words go from the record, from every old change that carried them (each op holds the value before it), and from
   * anything that arrives later. Only the id stays, so nothing brings it back. A known line whose id is made from its source is not learned again.
   */
  forget(ids: Id | Id[], by: Id): Change { const c: Change = { at: this.stamp(), by, forget: [ids].flat(), ops: [] }; this.receive(c); return c; }
  private erase(id: Id): void {
    this.forgotten.add(id); this.unindex(this.recs.get(id)); this.recs.delete(id); this.regs.delete(id); this.thingIds.delete(id);
    for (const [k, x] of this.log) if (x.ops.some((o) => o.id === id)) this.log.set(k, { ...x, ops: x.ops.filter((o) => o.id !== id) });
  }

  /** Old values leave the undo history. What stays says which fields a sentence changed, and no longer what they held. Returns the changes it emptied. */
  trim(before: number): Change[] {
    const limit = stampOf(before * 1000, ''), out: Change[] = [];
    for (const [k, c] of this.log) if (!c.old && c.at < limit) { const slim: Change = { ...c, old: true, ops: c.ops.map(({ id, f }) => ({ id, f })) }; this.log.set(k, slim); out.push(slim); }
    return out;
  }

  // ---------- moving a whole life
  snapshot(): Snapshot { return { recs: [...this.recs.values()], regs: [...this.regs], forgotten: [...this.forgotten], seen: [...this.seen] }; }
  /** Start from what this device had saved. */
  restore(s: Snapshot, log: Change[] = []): void {
    for (const r of s.recs) this.put(r);
    this.regs = new Map(s.regs); this.forgotten = new Set(s.forgotten); this.seen = new Map(s.seen);
    for (const c of log) this.log.set(c.part ? `${c.at}|${c.part}` : c.at, c);
    for (const at of this.seen.values()) this.last = Math.max(this.last, timeOf(at));
  }
  /** Take in another device's whole state without losing anything that state has not seen. Returns the records it touched. */
  join(s: Snapshot): Set<Id> {
    const touched = new Set<Id>(), theirs = new Map(s.seen), had = (seen: Map<string, Stamp>, at: Stamp) => at <= (seen.get(deviceOf(at)) ?? '');
    for (const id of s.forgotten) if (!this.forgotten.has(id)) { this.erase(id); touched.add(id); }
    const recs = new Map(s.recs.map((r) => [r.id, r as unknown as Record<string, unknown>]));
    for (const [id, regs] of s.regs) {
      if (this.forgotten.has(id)) continue;
      const my = this.regs.get(id) ?? {}; this.regs.set(id, my);
      for (const [f, r] of Object.entries(regs)) {
        const v = recs.get(id)?.[f], cur = my[f];
        if (!WORDS.has(f)) { if (!cur || cur.at < r.at) { my[f] = r; this.write(id, f, v); touched.add(id); } continue; }
        // A version missing on one side was replaced there if that side had seen it, and is new otherwise.
        const mineNow = (this.recs.get(id) as unknown as Record<string, unknown> | undefined)?.[f];
        const a: Version[] = cur?.at ? [{ at: cur.at, src: cur.src, v: mineNow }, ...(cur.more ?? [])] : [], b: Version[] = r.at ? [{ at: r.at, src: r.src, v }, ...(r.more ?? [])] : [];
        const left = [...a.filter((x) => b.some((y) => y.at === x.at) || !had(theirs, x.at)), ...b.filter((y) => !a.some((x) => x.at === y.at) && !had(this.seen, y.at))].sort((x, y) => (x.at < y.at ? 1 : -1));
        const [top, ...more] = left; if (!top) continue;
        my[f] = { at: top.at, src: top.src, ...(more.length ? { more } : {}) }; this.write(id, f, top.v); touched.add(id);
      }
    }
    for (const [d, at] of theirs) { if (at > (this.seen.get(d) ?? '')) this.seen.set(d, at); this.last = Math.max(this.last, timeOf(at)); }
    return touched;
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
  private put(r: Rec, old = this.recs.get(r.id)): void { this.unindex(old); this.recs.set(r.id, r); this.index(r, true); }
  private unindex(r: Rec | undefined): void { if (r) this.index(r, false); }
  private index(r: Rec, on: boolean): void {
    const mark = (m: Map<string, Set<Id>>, k: string | undefined) => { if (k === undefined) return; const s = m.get(k); if (on) (s ?? m.set(k, new Set()).get(k)!).add(r.id); else if (s?.delete(r.id) && !s.size) m.delete(k); };
    for (const w of r.from ?? []) mark(this.bySource, w.id);
    if (isThing(r)) { this.thingIds.add(r.id); return; }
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
