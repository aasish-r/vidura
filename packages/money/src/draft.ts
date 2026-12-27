// What the records would look like. Everything is worked out on a draft laid over the store, and handed back as one list for one change.
import { balance, type Day, type Effect, type Happening, type Id, isThing, type Rec, type Store, type Thing } from '@vidura/core';
import { LINES, type LineId, type SaidPack } from './pack.ts';
import { fold } from './text.ts';

/** What this package may know: the records to read, who is asking, the pack and the day. It writes nothing. */
export interface Known { s: Store; me: Id; pack: SaidPack; today: Day }

/** Lines that hold what is not known yet: the other end of a card payment, money before Vidura. They have no kind, so no list of what she has or owes shows them. */
export const HOLDING = { cash: 'Cash taken out', 'put-away': 'Put away', 'card-payments': 'Card payments', 'loan-payments': 'Loan payments', outside: 'Before Vidura' } as const;
const INCOME = { salary: 'Salary', 'money-in': 'Money in', interest: 'Interest' } as const;
export type Spot = LineId | keyof typeof HOLDING | keyof typeof INCOME | 'instalments';

export class Draft {
  readonly k: Known; private put = new Map<Id, Rec>(); private dropped = new Set<Id>(); private spots = new Map<string, ReturnType<Draft['seek']>>();
  constructor(k: Known) { this.k = k; }
  get(id: Id): Rec | undefined { return this.put.get(id) ?? this.k.s.get(id); }
  thing(id: Id): Thing | undefined { const r = this.get(id); return r && isThing(r) ? r : undefined; }
  set(r: Rec): void { if (isThing(r)) this.spots.clear(); this.put.set(r.id, r); }
  /** An id to make something with. A forgotten one can never be used again, so a line she had forgotten and needs once more gets the next. */
  free(id: Id): Id { return this.k.s.next(id); }
  /** Two records that turned out to be one payment: this one goes. */
  drop(id: Id): void { this.put.delete(id); this.dropped.add(id); }
  records(): Rec[] { return [...this.put.values(), ...[...this.dropped].filter((id) => !this.put.has(id)).map((id) => ({ id, gone: true }) as unknown as Rec)]; }
  *things(role?: Thing['role']): Generator<Thing> { for (const t of this.k.s.things(role)) if (!this.put.has(t.id)) yield t; for (const r of this.put.values()) if (isThing(r) && (!role || r.role === role)) yield r; }
  /** Everything done or planned on these days, with what this draft has changed. */
  between(a: Day, b: Day): Happening[] {
    const all = new Map(this.k.s.between(a, b).map((h) => [h.id, h])); for (const r of this.put.values()) if (!isThing(r)) { if (r.when.day >= a && r.when.day <= b) all.set(r.id, r); else all.delete(r.id); }
    for (const id of this.dropped) all.delete(id); return [...all.values()];
  }
  base(from?: Happening['from']) { return { by: this.k.me, via: 'read' as const, ...(from ? { from } : {}) }; }

  lines(kind: 'account' | 'loan', unit: string): Thing[] { return [...this.things('line')].filter((t) => t.line?.kind === kind && t.line.unit === unit && !t.with && t.state !== 'dropped'); }
  /** The line money can land on. An existing one with that name is used, whoever made it. */
  find(spot: Spot, unit: string): Id | undefined { return this.look(spot, unit).there; }
  /** The same, and made now, in this change, if there is none. */
  line(spot: Spot, unit: string): Id {
    const { there, id, name, kind } = this.look(spot, unit); if (there) return there;
    const spend = kind === 'spend', top = this.free(unit === this.k.pack.unit ? 'spending' : `spending-${unit.toLowerCase()}`);
    if (spend && !this.get(top)) this.set({ id: top, role: 'line', name: 'Spending', page: 'money', ...this.base(), line: { unit, shape: 'sum', kind: 'spend' } });
    this.set({ id, role: 'line', name, ...this.base(), ...(spend ? { parent: top } : {}), line: { unit, shape: spend || kind === 'income' ? 'sum' : 'level', ...(kind ? { kind } : {}), ...(spot === 'instalments' ? { start: 0 } : {}) } }); return id;     // instalments: seen from their first day, so what is owed is known. Cash is not
  }
  /** Asked once for every payment there is, so an answer is kept until a line is written. */
  private look(spot: Spot, unit: string) { const k = `${spot} ${unit}`; let x = this.spots.get(k); if (!x) { x = this.seek(spot, unit); this.spots.set(k, x); } return x; }
  private seek(spot: Spot, unit: string) {
    const spend = spot in LINES, income = spot in INCOME, name = spend ? LINES[spot as LineId] : income ? INCOME[spot as keyof typeof INCOME] : spot === 'instalments' ? 'Owed in instalments' : HOLDING[spot as keyof typeof HOLDING];
    const kind = spend ? 'spend' as const : income ? 'income' as const : spot === 'instalments' ? 'loan' as const : undefined, fits = (t?: Thing) => t?.line && t.line.unit === unit && t.line.kind === kind && !t.with;
    const plain = unit === this.k.pack.unit ? spot : `${spot}-${unit.toLowerCase()}`, id = this.free(!this.get(plain) || fits(this.thing(plain)) ? plain : `line:${plain}`), there = fits(this.thing(id)) ? id : [...this.things('line')].find((t) => fold(t.name) === fold(name) && fits(t))?.id;
    return { there, id, name, kind };
  }
  isSpend(id: Id): boolean { return this.thing(id)?.line?.kind === 'spend'; }
}

/** Money from one place to another. What leaves equals what arrives. */
export const moves = (from: Id, to: Id, n: number, unit: string): Effect[] => [{ thing: from, kind: 'moves', n: -n, unit }, { thing: to, kind: 'moves', n, unit }];
const leg = (h: Happening, thing: Id, unit: string): number => h.effects.reduce((n, e) => (e.thing === thing && e.kind === 'moves' && e.unit === unit ? n + e.n! : n), 0);
/** What a line holds with what this draft has changed. */
export const balanceOf = (d: Draft, t: Thing) => (balance(d.k.s, t, d.k.today) ?? 0) + d.records().reduce((n, r) => ('role' in r ? n : n + leg(r, t.id, t.line!.unit) - (d.k.s.get(r.id) ? leg(d.k.s.get(r.id) as Happening, t.id, t.line!.unit) : 0)), 0);
