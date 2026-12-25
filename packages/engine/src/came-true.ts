// Did the costs that Vidura named come true? Read from the records on this device whenever somebody looks. Nothing is written for it, nothing leaves, and no model is told.
// Switched off: `looksBack` in host.ts. No page shows it yet.
import { grief, saysMedicine, tender, type Weighed } from '@vidura/assistant';
import { came, mayLook, type Came, type Future, type Happening, type Id, type Named, named } from '@vidura/core';
import { replyOf } from './reply.ts';
import type { Ctx } from './views/types.ts';

/** A thing with a name of its own can still be about food, the body or drinking: "Lunch with Kiran", "Dentist". It is not looked at (#83). The list is short and misses languages; routines are out by what they are, whatever they are called. */
const OURS_NOT = /(?<!\p{L})(?:breakfast|lunch\p{L}*|dinner|supper|brunch|meals?|food|eat\p{L}*|cook\p{L}*|snacks?|diet\p{L}*|weigh\p{L}*|calor\p{L}*|drink\p{L}*|beers?|wines?|bar|pub|gym|run|running|workout|yoga|walk|swim\p{L}*|doctors?|dentist|hospital|clinic|scan|blood|x-?ray|test results?|therap\p{L}*|check-?up|funeral|khana|nashta|daru|sharab|aspatal|almuerzo|cena|comida|desayuno|m[eé]dico|dentista|almo[cç]o|jantar|d[eé]jeuner|d[iî]ner|m[eé]decin|essen|mittagessen|abendessen|arzt\p{L}*|zahnarzt\p{L}*|pranzo)(?!\p{L})/iu;
export const plainName = (name: string): boolean => !OURS_NOT.test(name) && !saysMedicine(name);
const nameOf = (c: Ctx, id: Id): string | undefined => { const r = c.s.get(id); return r && 'role' in r ? r.name : c.s.find((r as Happening | undefined)?.thing)?.name ?? (r as Happening | undefined)?.text; };
/** Which of the costs of an everyday choice one may look at later. Of a hard day, a death or an illness nothing is noted at all. */
export const toLookAt = (c: Ctx, said: string, f: Future): Named[] => (grief(said) || tender(said) ? [] : named(c.s, f).filter((x) => plainName(nameOf(c, x.id) ?? '')));

export interface LookedAt { turn: Id; asked: string; name: string; cost: Named; came: Came }
/** Every cost that was named at a choice that was taken, and what became of it. A choice that was taken back is as if it had not been. */
export function lookBack(c: Ctx): LookedAt[] {
  const out: LookedAt[] = [];
  for (const h of c.s.haps()) {
    if (h.act !== 'said') continue; const r = replyOf(h); if (!r?.named || !r.change || c.s.undone(r.change)) continue;
    for (const cost of r.named) { if (!mayLook(c.s, cost.id)) continue; const name = nameOf(c, cost.id); if (name && plainName(name)) out.push({ turn: h.id, asked: h.text ?? '', name, cost, came: came(c.s, cost, c.today, r.change) }); }
  }
  return out;
}
/** How often a kind of cost came as it was said, of those that are known. What is not known is in neither number. */
export function tally(all: LookedAt[]): Partial<Record<Named['k'], { yes: number; less: number; more: number }>> {
  const by: Partial<Record<Named['k'], { yes: number; less: number; more: number }>> = {};
  for (const x of all) if (x.came !== 'unknown') { const n = by[x.cost.k] ?? { yes: 0, less: 0, more: 0 }; n[x.came]++; by[x.cost.k] = n; }
  return by;
}
/** Kinds that need not be said first: at least three are known, and more than half did not have to be. Money is not among them: what something costs is always said. */
export function oftenLess(all: LookedAt[]): Set<string> {
  const out = new Set<string>(), by = tally(all);
  for (const k of ['moved', 'unplaced', 'late', 'shorter', 'skipped'] as const) { const n = by[k]; if (n && n.yes + n.less + n.more >= 3 && n.less * 2 > n.yes + n.less + n.more) out.add(k); }
  return out;
}
/** The facts a sentence is made of, without those kinds. The card shows them all the same, and the sentence says that there is more below. When nothing else would be left to say, everything stays: a choice never looks free that is not. */
export function sayLess(x: Weighed, kinds: Set<string>): Weighed {
  const out = new Set(x.facts.filter((f) => f.side === 'yes' && kinds.has(f.kind)).map((f) => f.id)); if (!out.size || !x.facts.some((f) => f.side === 'yes' && !out.has(f.id))) return x;
  return { ...x, facts: x.facts.filter((f) => !out.has(f.id)), ways: x.ways.map((w) => ({ ...w, moves: w.moves.filter((id) => !out.has(id)) })), less: true };
}
