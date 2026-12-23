// What somebody must not have. It is never chosen from a list, never cut and never told alone (the lead's rule, 23 December 2026, docs/decisions/149): an answer names every line
// that stands for everybody who could be meant. It is no record of its own, only a way to look at the facts there are, and no model words it or leaves anything out.
import { fold, type Id, isThing, type Thing } from '@vidura/core';
import type { Query } from '@vidura/assistant';
import { doubts } from './apart.ts';
import { type Asked, called, says } from './called.ts';
import { outsider } from './answers/rows.ts';
import { L } from './lines.ts';
import { replyOf } from './reply.ts';
import { asksAllergy, bare, lifts, warns } from './warning.ts';
import type { Ctx } from './views/types.ts';

const FOOD = /\b(?:eat|eats|food|drink|drinks|cook|serve|kha|khana|safe for)\w*\b/u, ME = /(?<![\p{L}'])(?:am i|i am|i'm|my|mine|i|me|mujhe|mujhko|mer[aei]|main|yo|mis?|eu|meus?|minhas?|ich|mich|mir|je|moi|mes|io|mie[i]?|मुझे|मैं|मेरी|मेरा)(?![\p{L}'])/u;

/** One line. `of`: whose it is, or could be. None: it does not say. */
interface Line { id: Id; text: string; lifted: boolean; at: string; of: (Id | undefined)[]; own?: string }
function every(c: Ctx): Line[] {
  const out: Line[] = [], open = doubts(c), extra = new Map<Id, Set<Id | undefined>>(); for (const d of open) for (const t of d.all) { const s = extra.get(t.id) ?? new Set(); for (const p of d.owners ?? []) s.add(p); extra.set(t.id, s); }
  for (const t of c.s.things('known')) {
    if (t.sealed || t.gone || (t.state === 'dropped' && !extra.has(t.id)) || outsider(c, t)) continue; const words = `${t.name}\n${t.text ?? ''}`; if (!warns(words)) continue;
    const of = [...new Set([t.about, ...extra.get(t.id) ?? []])], at = t.made ?? ''; for (const p of of) out.push({ id: t.id, text: called(c, t, p) + (t.text && fold(t.text) !== fold(t.name) && !warns(t.name) ? `: ${t.text}` : ''), lifted: lifts(t.name) && lifts(words), at, of: [p], own: words });
  }
  // What stands in a note, or was said and never filed, was told all the same.
  const loose = (id: Id, at: string, about: Id | undefined, text: string) => { for (const l of text.split(/\n+|(?<=[.!])\s+/)) if (l.trim() && !l.trim().endsWith('?') && warns(l)) { const named = c.s.things('person').filter((p) => p.id !== c.w.me && says(l, p.name)).map((p) => p.id); out.push({ id, text: l.trim(), lifted: lifts(l), at, of: named.length ? named : [about], own: l }); } };
  for (const t of c.s.things('note')) if (!t.sealed && !t.gone && t.state !== 'dropped' && !outsider(c, t)) loose(t.id, t.made ?? '', t.about, t.text ?? t.name);
  for (const h of c.s.haps()) if (h.act === 'said' && !h.gone && h.text && !outsider(c, h)) { const r = replyOf(h); if (r?.state !== 'care' && !r?.change && (!r?.deeds?.length || r.deeds.every((d) => d.do === 'words')) && r?.state !== 'asking' && r?.state !== 'choosing') loose(h.id, h.when.start ?? h.when.day, undefined, h.text); }
  return out;
}
export interface MustNot { warn: string[]; lifted: string[]; ids: Id[]; /** The bell asks about one of them. */ asked: boolean; /** Two of them have one name. */ twins?: { name: string; n: number } }
/** All else that is known of them, for the list below: "nobody told me" may not hide a line that these words do not know. */
const factsOf = (c: Ctx, who: Asked, me: boolean): Id[] => c.s.things('known').filter((t) => t.state !== 'dropped' && !t.sealed && !t.gone && ((!!t.about && who.people.has(t.about)) || (me && t.about === c.w.me))).sort((a, b) => ((a.made ?? '') + a.id < (b.made ?? '') + b.id ? 1 : -1)).map((t) => t.id);
/** Everything somebody must not have, for whoever could be meant. `anyway`: also where the question asks for something else about them. undefined: nothing was asked about that, or nothing is known. */
export function mustNot(c: Ctx, q: Pick<Query, 'said' | 'what'>, who: Asked, anyway = false): MustNot | undefined {
  const text = bare(`${q.said} ${q.what}`), about = warns(`${q.said} ${q.what}`), food = who.names.length > 0 && FOOD.test(text); if (!about && !food && !anyway) return undefined;
  const me = ME.test(text) && (!who.names.length || /(?<![\p{L}])(?:am i|i am|and i|and me|me and|or me|or i)(?![\p{L}])/u.test(text)), all = !who.names.length && !me, known = (id: Id | undefined) => !!id && (id === c.w.me || !!c.s.find(id));
  const fits = (l: Line): boolean => all || l.of.some((p) => {
    if (p === undefined) return true;                                            // nobody said whose it is
    if (p === c.w.me) return me; if (!known(p)) return who.names.length > 0;     // whoever it was is forgotten: it may be the one who is asked about, and it is never one's own
    return who.people.has(p);
  }) || (who.names.length > 0 && who.names.some((n) => says(l.own ?? l.text, n)));
  const asked = new Set((text.match(/[\p{L}\p{M}]{3,}/gu) ?? []).map(fold)), near = (l: Line) => (fold(l.text).match(/[\p{L}\p{M}]{3,}/gu) ?? []).filter((w) => asked.has(w)).length;
  const mineToo = !me || who.names.length > 0 || all, lines = every(c).filter(fits).sort((a, b) => near(b) - near(a) || (a.at < b.at ? 1 : a.at > b.at ? -1 : a.id < b.id ? -1 : 1)); if (!lines.length) return !anyway && asksAllergy(`${q.said} ${q.what}`) ? { warn: [], lifted: [], ids: factsOf(c, who, me), asked: false } : undefined;
  const told = (ls: Line[]) => [...new Map(ls.map((l) => { const own = mineToo && l.of.length === 1 && l.of[0] === c.w.me ? `${L.yourself}: ${l.text}` : l.text; return [`${own}`.toLowerCase(), own.replace(/[.\s]+$/, '')]; })).values()], ids = new Set(lines.map((l) => l.id));
  const people = [...who.people].map((id) => c.s.find(id)).filter((t): t is Thing => !!t && isThing(t)), by = [...Map.groupBy(people, (p) => fold(p.name)).values()].find((g) => g.length > 1);
  return { warn: told(lines.filter((l) => !l.lifted)), lifted: told(lines.filter((l) => l.lifted)), ids: [...ids], asked: doubts(c).some((d) => d.all.some((t) => ids.has(t.id))), ...(by ? { twins: { name: by[0].name, n: by.length } } : {}) };
}
