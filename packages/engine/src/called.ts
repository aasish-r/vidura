// Whose a fact is. "Allergic to peanuts" says nothing without the name, and with the wrong one it is dangerous.
import { fold, type Id, isThing, type Rec, type Thing } from '@vidura/core';
import type { Ctx } from './views/types.ts';

const words = (s: string): string[] => (s.match(/[\p{L}\p{M}]+/gu) ?? []).map(fold);
/** Does this text say that name, whole or by its first word? */
export const says = (text: string, name: string): boolean => { const all = words(text), [first] = words(name); return !!first && all.includes(first); };
/** What is known, with the name of whom it is about where its own words leave that out. */
export function called(c: Ctx, t: Thing): string { const p = t.role === 'known' && t.about !== c.w.me ? c.s.find(t.about) : undefined; return p?.role === 'person' && !says(`${t.name} ${t.text ?? ''}`, p.name) ? `${p.name}: ${t.name}` : t.name; }

/** Words with a capital and 's that are no name. */
const NOT = new Set(['what', 'who', 'when', 'where', 'how', 'it', 'that', 'there', 'here', 'let', 'he', 'she', 'today', 'tomorrow', 'yesterday', 'tonight']);
/** Whom a question is about. `people`: those on record. `names`: what a record has to say, or be about, to be theirs; also for somebody nobody told me of. */
export interface Asked { people: Set<Id>; names: string[]; /** Everybody else on record. */ rest: string[] }
export function askedAbout(c: Ctx, q: { what: string; said: string; who?: { id?: Id; name: string } }): Asked {
  const all = c.s.things('person').filter((p) => p.id !== c.w.me), text = q.what || q.said, own = [...`${q.what} ${q.said}`.matchAll(/(?<!\p{L})(\p{Lu}[\p{L}\p{M}]+)['’]s(?!\p{L})/gu)].map((m) => m[1]).filter((n) => !NOT.has(n.toLowerCase()));
  const names = [...new Set([...(q.who ? [q.who.name] : []), ...own])], given = q.who?.id ? c.s.find(q.who.id) : undefined;
  const people = given ? [given, ...all.filter((p) => own.some((n) => says(p.name, n)))] : all.filter((p) => (names.length ? names : []).some((n) => fold(p.name) === fold(n) || (words(n).length === 1 && says(p.name, n))) || (!q.who && says(text, p.name)));
  return { people: new Set(people.map((p) => p.id)), rest: all.filter((p) => !people.includes(p)).map((p) => p.name), names: [...new Set([...names, ...people.map((p) => p.name)])] };
}
/** Whom a record is about: itself, or the thing it is a day of. */
const aboutOf = (c: Ctx, r: Rec): Id | undefined => r.about ?? (isThing(r) ? undefined : c.s.find(r.thing)?.about);
const textOf = (c: Ctx, r: Rec): string => isThing(r) ? `${r.name} ${r.sealed ? '' : r.text ?? ''}` : `${r.text ?? ''} ${c.s.find(r.thing)?.name ?? ''}`;
/** Is it theirs? By whom it is about, or by its own words. Where nobody was asked about, everything is. */
export const theirs = (c: Ctx, a: Asked, r: Rec): boolean => !a.names.length || a.people.has(aboutOf(c, r) ?? '') || a.names.some((n) => says(textOf(c, r), n));
/** Is it somebody else's? About them, or naming them and not the one who was asked about. What names nobody is left in: "The call about the flat went well" may well be the answer. */
export const others = (c: Ctx, a: Asked, r: Rec): boolean => {
  if (theirs(c, a, r)) return false; const of = aboutOf(c, r), text = textOf(c, r);
  return (!!of && (of === c.w.me ? isThing(r) && r.role === 'known' : c.s.find(of)?.role === 'person')) || a.rest.some((n) => says(text, n));
};
/** One name in place of another, as whole words, also before 's. */
export const renamed = (text: string, was: string, now: string): string => { const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), one = (t: string, a: string, b: string) => t.replace(new RegExp(`(?<![\\p{L}\\p{M}])${esc(a)}(?![\\p{L}\\p{M}])`, 'giu'), () => b), [first] = was.split(/\s+/); return one(one(text, was, now), first, now); };
