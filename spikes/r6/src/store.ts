// One way to write: a change. One way to go back: another change.
// A change is a list of whole-field writes under one stamp, so it lands everywhere or loses field by field, never torn.
import { isThing, MINE, type Day, type Happening, type Id, type Rec, type Thing, type Wall } from './schema.ts';
import { days, wall } from './time.ts';

export interface Op { id: Id; f: string; v: unknown; was: unknown; src?: string; wasSrc?: string }
export interface Change { at: string; by: Id; from?: Id; undoes?: string; say?: string; part?: Id; forget?: Id[]; ops: Op[] }   // part: the audience this piece is locked for
interface Reg { at: string; src: string }            // at: who wins. src: which change this VALUE first came from

const same = (a: unknown, b: unknown) => a === b || canon(a) === canon(b);
export const canon = (v: unknown): string => JSON.stringify(v, (_, x) =>
  x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).filter(([, y]) => y !== undefined).sort(([a], [b]) => (a < b ? -1 : 1))) : x) ?? 'absent';   // absent is not null: a task nobody holds (null) is not a task that is not shared (absent)

export class Store {
  recs = new Map<Id, Rec>(); regs = new Map<Id, Record<string, Reg>>(); log = new Map<string, Change>(); forgotten = new Set<Id>();
  private last = 0; private n = 0;
  device: string; now: () => number;
  constructor(device = 'phone', now: () => number = Date.now) { this.device = device; this.now = now; }

  /** Hybrid logical clock: never goes back, sorts as text, ties broken by device. */
  stamp(seen = 0): string {
    const t = Math.max(this.now(), this.last, seen);
    this.n = t === this.last ? this.n + 1 : 0; this.last = t;
    return `${String(t).padStart(15, '0')}.${String(this.n).padStart(5, '0')}.${this.device}`;
  }
  get = (id: Id): Rec | undefined => { const r = this.recs.get(id); return r && !r.gone ? r : undefined; };
  thing(id: Id): Thing { const r = this.get(id); if (!r || !isThing(r)) throw new Error('no such thing: ' + id); return r; }
  *things(): Generator<Thing> { for (const r of this.recs.values()) if (!r.gone && isThing(r)) yield r; }
  *haps(): Generator<Happening> { for (const r of this.recs.values()) if (!r.gone && !isThing(r)) yield r; }

  /** Write records as they should now be. Only the fields that differ become ops. */
  commit(by: Id, next: (Rec | { id: Id; gone: true })[], meta: { from?: Id; say?: string } = {}): Change {
    const at = this.stamp(), ops: Op[] = [];
    for (const r of next) {
      const old = (this.recs.get(r.id) ?? {}) as Record<string, unknown>, neu = r as unknown as Record<string, unknown>;
      const keys = 'gone' in r && Object.keys(r).length === 2 ? ['gone'] : new Set([...Object.keys(old), ...Object.keys(neu)]);
      for (const f of keys) if (f !== 'id' && !same(old[f], neu[f])) ops.push({ id: r.id, f, v: neu[f], was: old[f], wasSrc: this.regs.get(r.id)?.[f]?.src });
    }
    const c: Change = { at, by, ...meta, ops }; this.receive(c); return c;
  }

  /** The same door for my own changes and everyone else's. Any order, any number of times, same result. */
  receive(c: Change): void {
    const key = c.part ? `${c.at}|${c.part}` : c.at;
    if (this.log.has(key) || (c.part && this.log.get(c.at)?.part === undefined && this.log.has(c.at) && !this.log.get(c.at)!.ops.every((o) => !c.ops.some((x) => x.id === o.id && x.f === o.f)))) return;   // my own change, back from the shared log
    if (c.forget) { for (const id of c.forget) this.forgotten.add(id); for (const x of this.log.values()) x.ops = x.ops.filter((o) => !this.forgotten.has(o.id)); for (const id of c.forget) { this.recs.delete(id); this.regs.delete(id); } }
    if (c.ops.some((o) => this.forgotten.has(o.id))) c = { ...c, ops: c.ops.filter((o) => !this.forgotten.has(o.id)) };
    this.log.set(key, c); this.last = Math.max(this.last, +c.at.slice(0, 15));
    for (const o of c.ops) {
      const regs = this.regs.get(o.id) ?? {}; this.regs.set(o.id, regs);
      if (regs[o.f] && regs[o.f].at >= c.at) continue;
      regs[o.f] = { at: c.at, src: o.src ?? c.at };
      const r = { ...(this.recs.get(o.id) ?? { id: o.id }) } as Record<string, unknown>;
      if (o.v === undefined || o.v === null && o.f !== 'holder') delete r[o.f]; else r[o.f] = o.v;
      this.recs.set(o.id, r as unknown as Rec);
    }
  }

  /**
   * Undo = a new change that puts back every field this change still owns. A field written since, by anyone, is left
   * alone and named, so nobody's later work is lost. A record the change made is marked gone, not half-emptied.
   */
  undo(at: string, by: Id): { change: Change; kept: Op[] } {
    const parts = [...this.log].filter(([k]) => k === at || k.startsWith(at + '|')).map(([, x]) => x); if (!parts.length) throw new Error('nothing to undo');
    const c = { ops: parts.flatMap((x) => x.ops) };                             // one sentence may live in two logs; it is still one undo
    const now = this.stamp(), ops: Op[] = [], kept: Op[] = [];
    const made = new Set(c.ops.filter((o) => (o.f === 'role' || o.f === 'act') && o.was === undefined && o.wasSrc === undefined).map((o) => o.id));
    for (const id of made) {
      const mine = c.ops.filter((o) => o.id === id), touched = mine.filter((o) => this.regs.get(id)?.[o.f]?.src !== at);
      if (touched.length) kept.push(...touched);
      else ops.push({ id, f: 'gone', v: true, was: undefined, wasSrc: this.regs.get(id)?.gone?.src });
    }
    for (const o of c.ops) {
      if (made.has(o.id)) continue;
      if (this.regs.get(o.id)?.[o.f]?.src !== (o.src ?? at)) { kept.push(o); continue; }   // o.src: undoing an undo
      ops.push({ id: o.id, f: o.f, v: o.was, was: o.v, src: o.wasSrc ?? '0', wasSrc: o.src ?? at });
    }
    const change: Change = { at: now, by, undoes: at, ops }; this.receive(change); return { change, kept };
  }

  /**
   * Forget is not undo. The words go from the record, from every old change that carried them (each op holds the value before it), and from
   * anything that arrives later. Only the id stays, so nothing brings it back. A known line whose id is made from its source is not learned again.
   */
  forget(id: Id, by: Id): Change { const c: Change = { at: this.stamp(), by, forget: [id], ops: [] }; this.receive(c); return c; }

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

  /** What a person would see: records without the ones that are gone. Two devices agree when these are equal. */
  face(): string { return canon([...this.recs.values()].filter((r) => !r.gone).sort((a, b) => (a.id < b.id ? -1 : 1))); }

  /** Everything on days a..b: stored happenings, plus rhythm occurrences nobody has touched yet.
   *  Leaving one out for good is state 'skipped', never `gone`: gone means "as if never touched", so the rule shows it again. */
  between(a: Day, b: Day): Happening[] {
    const out: Happening[] = [], taken = new Set<string>();
    for (const h of this.haps()) { if (h.slot && h.thing) taken.add(h.id); if (h.when.day >= a && h.when.day <= b) out.push(h); }
    for (const t of this.things()) if (t.role === 'rhythm' && t.state !== 'dropped' && t.rule)
      for (const d of days(t.rule, a, b)) if (!taken.has(occ(t.id, d))) out.push(occurrence(t, d));
    return out.sort((x, y) => (x.when.start ?? x.when.day).localeCompare(y.when.start ?? y.when.day));
  }
}

/** The same id on every device, so two phones that touch Tuesday's guitar touch one record. */
export const occ = (rhythm: Id, slot: Day) => `${rhythm}@${slot}`;
export function occurrence(t: Thing, d: Day): Happening {
  const r = t.rule!;
  return { id: occ(t.id, d), act: 'do', by: t.by, via: t.via, thing: t.id, slot: d, state: 'planned', ...(t.with ? { with: t.with } : {}), effects: t.does ?? [],
    when: { day: d, ...(r.at ? { start: wall(d, r.at) as Wall } : {}), ...(r.minutes ? { minutes: r.minutes } : {}), ...(r.zone ? { zone: r.zone } : {}) } };
}
