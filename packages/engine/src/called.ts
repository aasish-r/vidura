// Whose a fact is. "Allergic to peanuts" says nothing without the name, and with the wrong one it is dangerous.
import { fold, type Id, isThing, type Rec, type Thing } from '@vidura/core';
import { L } from './lines.ts';
import type { Ctx } from './views/types.ts';
import { warns } from './warning.ts';

const WORD = /[\p{L}\p{M}]+/gu, tokens = (s: unknown): string[] => (typeof s === 'string' ? s.match(WORD) : null) ?? [], words = (s: string): string[] => tokens(s).map(plain);
/** People use the same few thousand words, and to fold one costs more than to look it up. */
const FOLDED = new Map<string, string>(); function plain(w: string): string { let f = FOLDED.get(w); if (f === undefined) { if (FOLDED.size > 20_000) FOLDED.clear(); f = fold(w); FOLDED.set(w, f); } return f; }
/** Could these two names be one person? "Kiran" and "Kiran Rao" could, "Kiran Rao" and "Kiran Shah" could not. */
export const same = (a: string, b: string): boolean => { const [x, y] = [words(a), words(b)].sort((p, q) => p.length - q.length); return x.length > 0 && x.every((w) => y.includes(w)); };
/** Does this text speak of somebody who could have that name? "Kiran Shah" is not Kiran Rao, and "Kiran" alone may be. */
export const says = (text: string, name: string): boolean => {
  const all = tokens(text), own = words(name), [first] = own; if (!first) return false;
  return all.some((w, i) => plain(w) === first && (own.length === 1 || i + 1 >= all.length || own.includes(plain(all[i + 1])) || !/^\p{Lu}/u.test(all[i + 1])));
};
/** About a sentence, and so about whoever was meant in it: nobody has said who. */
export const unsettledFact = (c: Pick<Ctx, 's'>, of: Id | undefined): boolean => { const r = of ? c.s.get(of) : undefined; return !!r && !isThing(r) && r.act === 'said'; };
/** What is known, with the name of whom it is about where its own words leave that out. A person who was forgotten has no name any more, and what was known of them is nobody else's. */
export function called(c: Pick<Ctx, 's' | 'w'>, t: Thing, of: Id | undefined = t.about, name = c.s.find(of)?.name): string {
  if (t.role !== 'known' || !of || of === c.w.me || unsettledFact(c, of)) return t.name; if (name === undefined) return `${L.someoneGone}: ${t.name}`; const p = c.s.find(of);
  return (!p || p.role === 'person') && !words(`${t.name} ${t.text ?? ''}`).join(' ').includes(words(name).join(' ')) ? `${name}: ${t.name}` : t.name;
}

/** The same in a list on a page, where "She gardens on her balcony" stands as it was said. A warning always has its name. */
export const listed = (c: Ctx, t: Thing): string => (/^(?:she|he|they)(?![\p{L}])/iu.test(t.name) && !warns(`${t.name} ${t.text ?? ''}`) ? t.name : called(c, t));

/** Words with a capital and 's that are no name. */
const NOT = new Set(['what', 'who', 'when', 'where', 'how', 'it', 'that', 'there', 'here', 'let', 'he', 'she', 'today', 'tomorrow', 'yesterday', 'tonight']);
/** Whom a question is about. `people`: everybody on record who could be meant. `names`: what a record has to say, or be about, to be theirs; also for somebody nobody told me of. `rest`: everybody else on record. */
export interface Asked { people: Set<Id>; names: string[]; rest: string[] }
/** "Asha's birthday" names somebody, on record or not. */
const whoseIn = (text: string): string[] => [...text.matchAll(/(?<!\p{L})(\p{Lu}[\p{L}\p{M}]+(?: \p{Lu}[\p{L}\p{M}]+)*)['’]s(?!\p{L})/gu)].map((m) => m[1]).filter((n) => !NOT.has(n.toLowerCase()));
export function askedAbout(c: Ctx, q: { what: string; said: string; who?: { id?: Id; name: string } }): Asked {
  const all = c.s.things('person').filter((p) => p.id !== c.w.me), text = `${q.what} ${q.said}`, own = whoseIn(text);
  const given = q.who?.id ? c.s.find(q.who.id) : undefined, names = [...new Set([...(q.who ? [q.who.name] : []), ...(given ? [given.name] : []), ...own])];
  // A name in the question counts too, where the reader left it out. Of two Kirans both are meant, unless the question says which.
  const people = all.filter((p) => p.id === given?.id || names.some((n) => same(p.name, n)) || says(text, p.name));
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
  return (!!of && (of === c.w.me ? isThing(r) && r.role === 'known' : c.s.find(of)?.role === 'person')) || a.rest.some((n) => says(text, n)) || whoseIn(text).length > 0;
};
/** One name in place of another, as whole words, also before 's. As it is written: somebody is called Will, and "will carry a pen" is not about the name. */
export const renamed = (text: string, was: string, now: string): string => { const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), one = (t: string, a: string, b: string) => t.replace(new RegExp(`(?<![\\p{L}\\p{M}])${esc(a)}(?![\\p{L}\\p{M}])`, 'gu'), () => b), [first] = was.split(/\s+/);
  // "Will carry a pen" begins with a verb, and "Will is late" with a name.
  const verb = WORDS_TOO.test(first) && new RegExp(`^${esc(first)} (?!(?:is|has|was|had|and|will|can|must|does|did|likes?|loves?|wants?|needs?|eats?)(?![\\p{L}]))`, 'u').exec(text)?.[0] || ''; return verb + one(one(text.slice(verb.length), was, now), first, now); };
const WORDS_TOO = /^(?:Will|May|Mark|Bill|Hope|Grant|Chase|Rob|Sue|Drew|Pat|Art|Joy|Grace|Rose|Dawn|Faith|Sunny|Frank)$/;
/** The same, when it was the person themselves: "Asha is allergic to nuts" becomes "Allergic to nuts". */
export const mine = (text: string, was: string): string => { const [first] = was.split(/\s+/), t = [`${was} is `, `${first} is `, `${was} has `, `${first} has `].reduce((s, a) => (s.startsWith(a) ? s.slice(a.length) : s), text), out = renamed(t, was, 'me').replace(/(?<![\p{L}\p{M}])me['’]s(?!\p{L})/gu, 'my'); return out.charAt(0).toUpperCase() + out.slice(1); };
