// What the language model is given about a choice (R4's `weigh`): facts with ids, sides and kinds. It returns ids; code fills in the values.
import { isThing, type Id, type Thing } from './schema.ts';
import type { Store } from './store.ts';
import type { Cost, Future } from './futures.ts';
import { fold, terms } from './search.ts';

export interface Fact { id: string; side: 'yes' | 'no'; kind: Cost['k']; about?: Id; value?: { n: number; unit: string } | { at: string }; text: string; /** The name of an event in the person's calendar that stands in `text`. Somebody else may have written it, so a model is only told that there is something (#140). */ theirs?: string }
/** The currency of an account or a fund: its own, else that of the person's first account. XXX is ISO 4217 for "no currency". */
export const currencyOf = (s: Store) => (id: Id): string => {
  const own = s.get(id), line = own && isThing(own) ? own.line : undefined; if (line) return line.unit;
  for (const t of s.things()) if (t.line?.kind === 'account') return t.line.unit;
  return 'XXX';
};
/** What cannot be undone comes first, then what a person set for themselves, then what only moves. Smallest things first would bury the point. */
const ORDER: Cost['k'][] = ['below', 'sleep', 'clash', 'late', 'fund', 'less', 'unplaced', 'moved', 'skipped', 'shorter', 'without'];
export const weighty = (costs: Cost[]): Cost[] => [...costs].sort((a, b) => ORDER.indexOf(a.k) - ORDER.indexOf(b.k));
/** The facts of a side stand in the order of `weighty`, so the third fact is the third cost. Text here is plain and unstyled; names are masked by the caller before anything leaves the phone. `unitOf`: `currencyOf` the person's own store. */
export function facts(go: Future, no: Future, unitOf: (id: Id) => string): { facts: Fact[]; ways: { id: string; moves: string[] }[] } {
  const out: Fact[] = []; let n = 0; const add = (side: 'yes' | 'no', c: Cost) => {
    const id = `F${++n}`, about = 'id' in c ? { about: c.id } : {}, val: Pick<Fact, 'value'> = c.k === 'moved' ? { value: { at: c.to.start ?? c.to.day } } : c.k === 'fund' || c.k === 'less' ? { value: { n: c.n, unit: (c.k === 'fund' ? c.unit : undefined) ?? unitOf(c.id) } } : c.k === 'sleep' ? { value: { n: c.minutes, unit: 'min' } } : c.k === 'below' ? { value: { n: c.n, unit: unitOf(c.account) } } : c.k === 'shorter' ? { value: { n: c.from - c.to, unit: 'min' } } : {};
    const text = c.k === 'moved' ? `${c.name}, moved to {${id}}` : c.k === 'fund' ? `{${id}} from ${c.name}` : c.k === 'less' ? `{${id}} less for ${c.name}` : c.k === 'sleep' ? `{${id}} of sleep` : c.k === 'shorter' ? `${c.name} is shorter by {${id}}` : c.k === 'skipped' ? `${c.name}, this time` : c.k === 'unplaced' ? `${c.name} has no day again` : c.k === 'late' ? `${c.name} would be late` : c.k === 'clash' ? `${c.name} is at the same hour` : c.k === 'below' ? `the account would be short by {${id}}` : c.name;
    out.push({ id, side, kind: c.k, ...about, ...val, text }); };
  for (const [side, f] of [['yes', go], ['no', no]] as const) for (const c of weighty(f.costs)) add(side, c);
  return { facts: out, ways: go.fits ? [{ id: 'W1', moves: out.filter((f) => f.side === 'yes' && ['moved', 'skipped'].includes(f.kind)).map((f) => f.id) }] : [] };
}

/** Which open thing does "the call" mean? Give it only the words for the thing, not the whole sentence. One, none, or an honest "these could all be it". Never a guess when two are level. */
export function pick(s: Store, words: string, among: Thing[] = s.things().filter((t) => ['task', 'rhythm', 'line', 'goal', 'project', 'question'].includes(t.role) && t.state !== 'done' && t.state !== 'dropped')): { one: Thing } | { many: Thing[] } | { none: true } {
  const w = terms(words).map(fold); if (!w.length) return { none: true };
  const score = (t: Thing) => { const all = fold(t.name).split(/[^a-z0-9]+/).filter(Boolean); return w.reduce((n, x) => n + (all.includes(x) ? 1 : x.length > 3 && all.some((y) => y.startsWith(x) || (y.length > 3 && x.startsWith(y))) ? 0.7 : 0), 0) / w.length; };
  const hit = among.map((t) => ({ t, p: score(t) })).filter((x) => x.p >= 0.5).sort((a, b) => b.p - a.p); if (!hit.length) return { none: true };
  const top = hit.filter((x) => x.p === hit[0].p); return top.length === 1 ? { one: top[0].t } : { many: top.map((x) => x.t) };
}
