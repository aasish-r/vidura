// Facts that two devices corrected apart from each other. A correction puts a new line in the place of the old one, so two of them leave two lines, and both would be used as if
// both were true. Which one is right, only the person knows: the bell asks, and until then an answer says both (#75, number 10).
import { fold, type Id, type Rec, type Thing } from '@vidura/core';
import { called } from './called.ts';
import { L } from './lines.ts';
import type { Ctx } from './views/types.ts';

export const VERSIONS = 'versions', BOTH = 'both';
const root = (c: Ctx, t: Thing): Id => { const seen = new Set<Id>([t.id]); let at = t; while (at.replaces && !seen.has(at.replaces)) { seen.add(at.replaces); const was = c.s.find(at.replaces); if (!was) return at.replaces; at = was; } return at.id; };
/** Every line that stands more than once, by the line that all of them come from. In one order on every device. */
export function apart(c: Ctx): Map<Id, Thing[]> {
  const live = c.s.things('known').filter((t) => t.replaces && t.state !== 'dropped' && !t.sealed), by = Map.groupBy(live, (t) => root(c, t));
  for (const [id, all] of by) if (new Set(all.map((t) => fold(t.name))).size < 2) by.delete(id); else all.sort((a, b) => (a.id < b.id ? -1 : 1));
  return by;
}
export const askApart = (c: Ctx) => [...apart(c)].map(([id, all]) => ({ id: `${VERSIONS}:${id}`, title: L.apart, asks: { paper: id, key: VERSIONS, text: L.apartAsk, options: [...all.map((t) => ({ key: t.id, label: called(c, t) })), { key: BOTH, label: L.apartBoth }] } }));
/** What to write once it was said. The others stay as history. With "both" each stands by itself, and nobody asks again. */
export function settled(c: Ctx, id: Id, option: string): Rec[] {
  const all = apart(c).get(id) ?? []; if (option === BOTH) return all.map((t) => ({ ...t, replaces: undefined }) as unknown as Thing);
  return all.some((t) => t.id === option) ? all.filter((t) => t.id !== option).map((t) => ({ ...t, state: 'dropped' as const, closed: c.now })) : [];
}
