// What somebody must not have. It is never chosen from a list, never cut and never told alone (the lead's rule, 23 December 2026, docs/decisions/149): an answer names every line
// that stands for everybody who could be meant. It is no record of its own, only a way to look at what is there, and no model words it or leaves anything out.
// And "you have not told me" is said only when nothing at all is on record in which this person could be meant: these words are lists, and no list is whole.
import { fold, type Happening, type Id, isThing, type Rec, type Thing } from '@vidura/core';
import type { Query } from '@vidura/assistant';
import { outsider } from './answers/rows.ts';
import { doubts } from './apart.ts';
import { type Asked, called, says, unsettledFact } from './called.ts';
import { hides, hushed, unlisted } from './hush.ts';
import { madeOf } from './made-of.ts';
import { L } from './lines.ts';
import { replyOf } from './reply.ts';
import type { Ctx } from './views/types.ts';
import { askish, asksAllergy, bare, bodily, dish, eases, grave, hands, hints, holds, letters, lifts, maybeDish, near, ofMine, oneself, otherLetters, serves, stuff, unsettled, warns, within } from './warning.ts';

/** Whose a line is: a person, `me`, somebody else who was never named (`he`), or nobody said (`any`). */
type Owner = Id | 'he' | 'any';
interface Line { id: Id; text: string; lifted: boolean; warn: boolean; fact?: true; at: string; of: Owner[]; own: string }
/** Somebody is named here whom nobody has on record: "Zoya is allergic to nuts", "give nuts to Zoya". */
const NAMED = /(?<=\p{Ll},? )\p{Lu}\p{Ll}+|^\p{Lu}\p{Ll}+(?= and (?:I|me)(?!\p{L})| (?:is|has|ko|ki|ka|se|can|cannot|can't|must|gets|reacts|doesn't|does|was|should|may|never)(?!\p{L}))/gu, NO_NAME = /^(?:He|She|They|It|There|This|That|What|Who|Nobody|Everybody|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|January|February|March|April|May|June|July|August|September|October|November|December|I)$/;
const people = (c: Ctx, text: string): Id[] => c.s.things('person').filter((p) => p.id !== c.w.me && says(text, p.name)).map((p) => p.id);
/** Whom it is filed for, from its own words and from the sentence it came from. A "he" is somebody else, and never the one who speaks. */
export function filedFor(c: Ctx, text: string, from: string, given?: Id): Owner[] {
  const about = unsettledFact(c, given) ? undefined : given; if (about && about !== c.w.me) return [about]; const named = people(c, text), all = named.length ? named : people(c, from); if (all.length) return all;
  const other = unsettled(text) || (!oneself(text) && unsettled(from)) || [text, from].some((t) => [...t.matchAll(NAMED)].some((m) => !NO_NAME.test(m[0]))), first = oneself(text) || oneself(from);
  return other ? (first && !unsettled(text) ? [c.w.me, 'he'] : ['he']) : first ? [c.w.me] : about ? (from.trim() ? [c.w.me, 'any'] : [c.w.me]) : given ? ['he'] : ['any'];
}
/** Whom it could stand for. What is filed as mine, and what comes from a sentence with "I" or "me" in it, is always mine too, whoever is named beside me: "My brother and I are allergic to nuts". */
export function ownersOf(c: Ctx, text: string, from: string, given?: Id): Owner[] {
  const of = filedFor(c, text, from, given); return !of.includes(c.w.me) && (given === c.w.me || oneself(text) || oneself(from)) ? [...of, c.w.me] : of;
}
/** Somebody said since whose it is: "No, that is me." Then the sentence it came from has no say any more. */
const settledSince = (c: Ctx, t: Thing): boolean => (c.s.wrote(t.id, 'about') ?? '') > (c.s.wrote(t.id, 'role') ?? '');
const sentenceOf = (c: Ctx, r: Rec): string => (r.from ?? []).map((x) => c.s.get(x.id)).filter((h): h is Happening => !!h && !isThing(h) && h.act === 'said').map((h) => h.text ?? '').join('\n');
const ASKS = /^(?:what|which|who|whom|whose|when|where|why|how|is|are|am|was|were|does|do|did|can|could|may|should|shall|will|kya|kaun|kab|kahan|kis\p{L}*)(?!\p{L})/u, TAKES = /^(?:please )?(?:forget|delete|remove|bhool)(?!\p{L})/u;
/** Said, and it tells something. */
function told(c: Ctx, h: Happening, not?: Id): boolean {
  return h.id !== not && standing(c, h) && tells(c, h);
}
/** It was said, whatever it was taken for: with a question mark, answered with care, or lost in a choice. It tells nothing for certain, and nobody may say that there is nothing. A question that holds nothing but itself is none. */
function heard(c: Ctx, h: Happening, names: string): boolean {
  const r = replyOf(h); return standing(c, h) && holds(h.text!, names) && (r?.state !== 'care' || warns(h.text!) || bodily(h.text!));
}
/** Said, and neither undone nor forgotten. */
function standing(c: Ctx, h: Happening): boolean {
  if (h.act !== 'said' || h.gone || !h.text?.trim() || outsider(c, h)) return false; const r = replyOf(h);
  if (TAKES.test(bare(h.text.trim())) || r?.deeds?.some((d) => d.do === 'forget') || (r?.change && c.s.undone(r.change))) return false;
  // Something that was made of it is forgotten. If it was a fact, the words went with it. If it was a task beside the warning, the warning still stands.
  return !(r?.lost && [1, 2, 3, 4, 5, 6].some((n) => c.s.forgotten.has(madeOf(h.id, 'known', n))));
}
/** And it says something: no question, and not about a bad day. */
function tells(c: Ctx, h: Happening): boolean {
  const r = replyOf(h), t = bare(h.text!.trim()), filed = !!r?.deeds?.length; if (r?.state === 'care' || r?.state === 'choosing' || t.endsWith('?')) return false;
  return filed || r?.state === 'asking' || r?.state === 'kept' || !!r?.waits || !r || !ASKS.test(t);
}
/** What was found out about a text, kept with its record: a record that changes is another object. After some years there are fifty thousand, and most are asked once.
 *  So it is a number and no object, and whether a text takes a warning back is looked at only where that is asked: both were most of the wait for an answer. */
const seenAs = new WeakMap<Rec, number>(), WARNS = 1, LOOKED = 2, LIFTS = 4;
const warned = (r: Rec, text: string): boolean => { let n = seenAs.get(r); if (n === undefined) { n = warns(text) ? WARNS : 0; seenAs.set(r, n); } return (n & WARNS) > 0; };
function judged(r: Rec, text: string): { warn: boolean; lifted: boolean } {
  const warn = warned(r, text); let n = seenAs.get(r)!; if (!(n & LOOKED)) { n |= LOOKED | ((warn ? lifts(text) : eases(text)) ? LIFTS : 0); seenAs.set(r, n); } return { warn, lifted: (n & LIFTS) > 0 };
}
/** Whose records were looked through. */
const looked = new WeakSet<Ctx>();
/** The lines that warn, or take a warning back. With `also`: every other line too that this lets through. `not`: the sentence that asks. `loosely`: also what was only asked or said on a bad day, as no warning; `self`: the sentence that asks too. A sentence is one of them for as long as something of it stands in nothing that was made of it. */
function every(c: Ctx, not?: Id, also?: (text: string, about?: Id) => boolean, loosely?: { names: string; self: boolean }): Line[] {
  looked.add(c); const out: Line[] = [], extra = new Map<Id, Set<Id>>(), known = c.s.things('person').map((p) => p.name).join(' '); for (const d of doubts(c)) for (const t of d.all) { const s = extra.get(t.id) ?? new Set<Id>(); for (const p of d.owners ?? []) s.add(p); extra.set(t.id, s); }
  const push = (r: Rec, text: string, at: string, of: () => Owner[], own: string, j = judged(r, own), about?: Id) => { if (j.warn || j.lifted || also?.(own, about)) for (const p of new Set(of())) out.push({ id: r.id, text, at, of: [p], own, ...j, ...(isThing(r) && r.role === 'known' ? { fact: true as const } : {}) }); };
  for (const t of c.s.things('known')) {
    if (t.sealed || t.gone || (t.state === 'dropped' && !extra.has(t.id)) || outsider(c, t)) continue; const own = t.text && fold(t.text) !== fold(t.name) ? `${t.name}\n${t.text}` : t.name, j = judged(t, own); if (!j.warn && !j.lifted && !also) continue;
    const from = sentenceOf(c, t), of = t.about && settledSince(c, t) && !unsettledFact(c, t.about) ? [t.about] : ownersOf(c, own, from, t.about), loose = of.includes('he') && !unsettled(own) && from; if (!j.warn && !j.lifted && !also!(own, t.about) && !of.some((p) => p === 'he' || p === 'any')) continue; const his = !!t.about && t.about !== c.w.me && !unsettledFact(c, t.about) && !oneself(own);
    for (const p of new Set<Owner>([...of, ...extra.get(t.id) ?? []])) out.push({ id: t.id, text: (loose || (his && p === c.w.me)) && from ? from.split('\n')[0] : called(c, t, p === 'he' || p === 'any' ? c.w.me : p) + (own !== t.name && !warns(t.name) ? `: ${t.text}` : ''), at: t.made ?? '', of: of.length > 1 && p === c.w.me && of.includes('any') ? ['any', p] : [p], own, ...j, fact: true });
  }
  for (const h of c.s.haps()) {
    if (h.act === 'do') { if (!h.thing && h.text && !h.gone && !h.sealed && (warned(h, h.text) || also?.(h.text, h.about)) && !outsider(c, h)) { const j = judged(h, h.text); push(h, h.text, h.when.day, () => ownersOf(c, h.text!, '', h.about), h.text, j, h.about); } continue; }
    if (h.act !== 'said' || !h.text) continue; const text = h.text.trim(); if (!warned(h, text) && !also?.(text)) continue; const j = judged(h, text); if (!told(c, h, not)) { if (loosely && (loosely.self || h.id !== not) && also?.(text) && heard(c, h, loosely.names)) push(h, text, h.when.start ?? h.when.day, () => ownersOf(c, text, ''), text, { warn: false, lifted: false }); continue; }
    const made = (replyOf(h)?.deeds ?? []), names = `${known} ${made.map((d) => d.who?.name ?? '').join(' ')} ${(text.match(/\p{Lu}\p{Ll}+(?= (?:is|has|can|cannot|can't|must|gets|ko|se|ki)(?!\p{L}))/gu) ?? []).join(' ')}`, kept = c.s.witnessedBy(h.id).filter((r): r is Thing => isThing(r) && r.role === 'known'), words = (all: typeof made) => all.map((d) => `${d.what} ${d.gloss ?? ''}`), facts = made.filter((d) => d.do === 'remember' || d.do === 'correct');
    // A warning is held by a fact and by nothing else: a lunch with Kiran in the calendar tells nobody of his nuts.
    if (j.warn ? (kept.length || facts.length) && within(stuff(text.split(/\n+|(?<=[.!])\s+|, and | and (?=\p{Lu})/u).filter(warns).join(' '), names), stuff([...words(facts), ...kept.map((t) => `${t.name} ${t.text ?? ''}`)].join(' '), names)) : made.length > 0 && within(stuff(text, names), stuff(words(made).join(' '), names))) {
      // "Amma and I are allergic to nuts", filed for Amma, and hers was put right since: what is mine in it stands in no fact any more. The same the other way round.
      // Or hers turned out to be Arjun's: mine stays mine, unless I had spoken of nobody but me.
      const moved = kept.filter((t) => t.state !== 'dropped' && settledSince(c, t)); if (j.warn && oneself(text) && kept.length && kept.every((t) => !unsettledFact(c, t.about) && (t.state === 'dropped' || moved.includes(t))))
        push(h, text, h.when.start ?? h.when.day, () => { const of = ownersOf(c, text, ''); return !moved.length ? of.filter((p) => !kept.some((t) => t.about === p)) : of.length > 1 && !moved.some((t) => t.about === c.w.me) ? [c.w.me] : []; }, text, j);
      continue;
    }
    push(h, text, h.when.start ?? h.when.day, () => ownersOf(c, text, ''), text, j);
  }
  for (const t of c.s.things('note')) if (!t.gone && !t.sealed && t.state !== 'dropped' && (warned(t, `${t.name}\n${t.text ?? ''}`) || also) && !outsider(c, t)) for (const l of (t.text ?? t.name).split(/\n+/)) if (l.trim()) { const warn = warns(l), j = { warn, lifted: warn && lifts(l) }; push(t, l.trim(), t.made ?? '', () => ownersOf(c, l, warn || unsettled(l) ? t.text ?? t.name : '', t.about), l, j); }
  // What stands on another page: a task, a lunch, a goal, by its own words.
  const seen = new Set(out.map((l) => l.id)); for (const t of c.s.things()) if (['task', 'rhythm', 'project', 'goal'].includes(t.role) && !t.gone && !t.sealed) { const own = [t.name, t.text].filter(Boolean).join('\n'); push(t, own, t.made ?? '', () => (outsider(c, t) ? [] : ownersOf(c, own, '', t.about)), own, undefined, t.about); }
  const from = (l: Line): boolean => !!l.fact || !(c.s.get(l.id)?.from ?? []).some((x) => seen.has(x.id) && x.id !== l.id); return out.filter(from);
}
export interface MustNot { warn: string[]; lifted: string[]; ids: Id[]; /** The bell asks about one of them. */ asked: boolean; /** Two of them have one name. */ twins?: { name: string; n: number }; /** No warning was seen, and there is something to look through. Whom it is about, as it was asked; `me`: oneself. */ look?: { who?: string; me?: true }; /** The look is worth more than weighing: something there may be a warning. */ likely?: true; /** The warning has no word of what was asked. It stands before the weighing and not in place of it; `idle`: only where there is nothing to weigh. */ beside?: 'said' | 'idle'; /** Several were asked about, and of these no warning is on record. `look`: there is something to look through. */ others?: { who?: string; look: boolean }[]; /** Something that is not shown may speak of one. Then nobody says that nothing was told. */ unsure?: true; /** Something was named that none of the warnings names. What is in it nobody here can know, and that is said. */ inside?: true }
const FOOD = /\b(?:eat|eats|food|drink|drinks|cook|serve|feed|kha|khana|lunch|dinner|breakfast|meal|snacks?|recipe|safe for)\w*\b/u, GIVE = /\b(?:give|have|has|take|bring|buy|order|make|bake|try|taste|add|put|ok|okay|fine|safe|good|allowed|let|de|du|dena|khila)\w*\b/u, MAY = /\b(?:can|could|may|should|shall|is|are|ok|okay|fine|safe|let|kya|sakt\w*|skt\w*)\b/u, PAST = /^(?:when|did|where|how much|how many|kab)\b/u;
const SELF = /(?<![\p{L}])(?:am i|i am|i'm|do i|have i|can i (?:eat|have|drink|take)|and i|and me|me and|or me|or i)(?![\p{L}])/u, BESIDE = /(?<![\p{L}])(?:and i|and me|me and|or me|or i)(?![\p{L}])/u, MOST = 100;
/** Somebody is about to eat or try something, by the verb alone: "Should I try the omelette?" No list knows every dish. */
export const tastes = (text: string): boolean => /\b(?:eat|try|taste|drink|have (?!to\b|time\b|an? (?:meeting|call|look|word|chat)\b))|\b(?:okay|ok|fine|safe|good|allowed) for me\b/u.test(bare(text));
/** Is it asked whether somebody may have something? */
export const offers = (text: string): boolean => { const t = bare(text); return !PAST.test(t) && MAY.test(t) && (GIVE.test(t) || FOOD.test(t)); };
/** What is named, without the verb that hands it over: "get Kiran a cake" is about a cake. */
const verbless = (what: string): string => what.replace(/(?<!\p{L})(?:order|serv|shar|surpris|prepar|fetch|pack|treat|roast|fry|gift|grill|deliver|courier|grab|feed|cook|bak|buy)(?:e|b?ing)?(?!\p{L})/giu, ' ');
/** What was named, or the sentence where the reading names nothing. */
const thing = (q: Pick<Query, 'said' | 'what'>): string => verbless(stuff(q.what).length ? q.what : q.said);
/** Everything somebody must not have, for whoever could be meant. `as`: `handed` gives what an answer about something else has to carry along; `choice`: it is weighed whether to do it; `task`: it is filed as something to do; `unread`: no model read it, and the record is shown all the same; `own`: a medicine of one's own is filed, and `what` is its name. undefined: this was not asked, or it has another answer. */
export function mustNot(c: Ctx, q: Pick<Query, 'said' | 'what'> & { money?: unknown }, who: Asked, as?: 'handed' | 'choice' | 'task' | 'unread' | 'own', not?: Id): MustNot | undefined {
  if (as === 'own') return ownDose(c, q.what, q.said, not);
  const n = among(c, q, who, as, not), all = unlisted(c); if (all === c || as === 'handed' || as === 'task') return n;
  // A sentence that opened the care page is in no list and is not quoted here (hush.ts). That it may speak of an allergy is said all the same, without its words.
  // Only such a sentence can change the answer. Nearly nobody has one, and then nobody waits for a second look through everything.
  if (!looked.has(c) || !hides(all)) return n;
  const m = among(all, q, who, as, not); if (!m?.ids.some((id) => hushed(all.s.get(id)))) return n;
  return { ...(n ?? { warn: [], lifted: [], ids: [], asked: false }), unsure: true, ...(m.likely ? { likely: true as const } : {}) };
}
/** What stands in the names of many medicines and is the name of none. */
const KIND = /^(?:tab(?:let)?s?|pills?|capsules?|caps?|medicines?|syrup|drops?|injections?|doses?|vitamins?|acid|sugar|day|night|morning|evening|daily|forte|plus)$/u;
/** Whose a dose is, by its own part of the sentence: "Papa's Aspirin", "Give Divya Aspirin", "Papa takes Aspirin", "Aspirin for Grandma". "Penicillin every day, Amma said so" is mine. */
const GIVES = /(?<!\p{L})(?:giv(?:e|ing)(?! me(?!\p{L}))|feed|remind (?!me(?!\p{L}))|dena|dedo|dijiye|khila\w*|pila\w*|dar(?!\p{L})|darle|dale|donner|donne|geben|gib|dare|dai|minister\w*)|दे|खिला|पिला|ఇవ్|கொடு/u, TAKER = /(?<!\p{L})\p{Lu}\p{L}+ (?:takes|needs|has to|must|should|ko|ki|ka|ke)(?!\p{L})|(?<!\p{L})for (?!me(?!\p{L}))(?:my )?\p{Lu}\p{Ll}/u, TO = /\p{Script=Tamil}க்கு|(?:కు|కి)(?!\p{L})/u;
const theirDose = (name: string, said: string): boolean => {
  const words = stuff(name).filter((w) => !KIND.test(w)), part = said.split(/[,.;!?\n]+\s*|\s(?:and|aur|y|e|et|und)\s/u).filter((p) => near(stuff(p), words)).join(' ') || said;
  return /['’]s? /u.test(name) || GIVES.test(bare(part)) || TAKER.test(part) || TO.test(part) || unsettled(part);
};
/** One's own medicine: only a warning that names it, and that is mine or was told of nobody. "BP tablet" and "iron tablets" are not one, and neither are Vitamin D and Vitamin B12. */
function ownDose(c: Ctx, name: string, said: string, not?: Id): MustNot | undefined {
  if (theirDose(name, said)) return undefined;
  const words = stuff(name).filter((w) => !KIND.test(w) && w.length > 1), whole = ` ${bare(name)} `, names = (own: string): boolean => near(stuff(own), words) || ` ${bare(own).replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')} `.includes(whole);
  const hits = every(c, not).filter((l) => l.warn && !l.lifted && l.of.some((p) => p === c.w.me || p === 'any') && names(l.own)), others = people(c, said).length > 0;
  return hits.length ? { warn: [...new Set(hits.map((l) => `${others && !oneself(l.text) ? `${L.yourself}: ` : ''}${l.text.replace(/[.\s]+$/, '')}`))], lifted: [], ids: [...new Set(hits.map((l) => l.id))], asked: false } : undefined;
}
function among(c: Ctx, q: Pick<Query, 'said' | 'what'> & { money?: unknown }, who: Asked, as?: 'handed' | 'choice' | 'task' | 'unread' | 'own', not?: Id): MustNot | undefined {
  const each = as === 'handed' ? [] : apiece(q, who, c); if (each.length < 2) return ofOne(c, q, who, as, not);
  // "What are Asha and Kiran allergic to?" Each is looked at alone, or the one with a warning would hide that of the other nothing was seen.
  const found = each.map((g) => ({ g, n: ofOne(c, q, g, as, not, g.self) })), told = found.flatMap((x) => (x.n ? [{ ...x, n: x.n }] : [])); if (!told.length) return undefined;
  const all = (k: 'warn' | 'lifted' | 'ids'): string[] => [...new Set(told.flatMap((x) => x.n[k]))], twins = told.find((x) => x.n.twins)?.n.twins, likely = told.some((x) => x.n.likely), whole = told.filter((x) => x.n.warn.length), beside = !likely && whole.length > 0 && whole.every((x) => x.n.beside), idle = beside && whole.every((x) => x.n.beside === 'idle');
  return { warn: all('warn'), lifted: all('lifted'), ids: all('ids'), asked: told.some((x) => x.n.asked), ...(twins ? { twins } : {}), ...(likely ? { likely: true as const } : {}), ...(beside ? { beside: idle ? 'idle' as const : 'said' as const } : {}), ...(told.some((x) => x.n.inside) ? { inside: true as const } : {}), others: told.filter((x) => !x.n.warn.length && !x.n.lifted.length).map((x) => ({ ...(x.g.self ? {} : { who: x.g.names[0] }), look: !!x.n.look })) };
}
/** A warning was told, and a medicine it names rings already, for the one it was told of (#123). Which ones: that they ring on is said, and whether they stop is the person's to say. */
export function ringsStill(c: Ctx, said: string, who: Id | undefined, rings: { id: Id; name: string }[]): Id[] {
  const part = said.split(/[.;!?\n]+\s*|\s(?:and|aur) (?=(?:i|my|remind|take|call|please)(?!\p{L}))/iu).filter((p) => warns(p) && !lifts(p)).join(' '); if (!part || askish(said)) return [];
  const of = ownersOf(c, part, '', who), words = stuff(part); return rings.filter((m) => { const t = c.s.find(m.id), about = t && isThing(t) ? t.about ?? c.w.me : c.w.me, name = about === c.w.me ? '' : c.s.find(about)?.name ?? ''; return (of.includes(about) || (about === c.w.me && of.includes('any'))) && stuff(m.name, name).some((w) => !KIND.test(w) && w !== 'oil' && words.some((y) => w === y || (Math.min(w.length, y.length) > 3 && (y.startsWith(w) || w.startsWith(y))))); }).map((m) => m.id);
}
/** Somebody who is asked about and whom nobody has on record. */
const stranger = (said: string): string | undefined => [...said.matchAll(/(?<=\p{L}[\p{L}'’]* )\p{Lu}\p{Ll}+/gu)].map((m) => m[0]).find((w) => !NO_NAME.test(w));
const AND = /(\p{Lu}[\p{L}\p{M}]+)(?=(?:,| and| or| aur| ya| y| o| e| et| ou| und| oder| &) \p{Lu}\p{Ll})|(?<=\p{Lu}[\p{L}\p{M}]+(?:,| and| or| aur| ya| y| o| e| et| ou| und| oder| &) )(\p{Lu}[\p{L}\p{M}]+)/gu;
/** Everybody who was asked about, one by one, by the name as it was asked: "Kiran" is one, though two of that name are on record. */
function apiece(q: Pick<Query, 'said' | 'what'>, who: Asked, c: Ctx): (Asked & { self: boolean })[] {
  const text = ` ${(bare(q.said).match(/[\p{L}\p{M}]+/gu) ?? []).join(' ')} `, by = new Map<string, string[]>(), loose: string[] = [];
  for (const n of who.names) { const ws = bare(n).match(/[\p{L}\p{M}]+/gu) ?? []; let k = ws.length; while (k > 0 && !text.includes(` ${ws.slice(0, k).join(' ')} `)) k--; if (k) { const key = ws.slice(0, k).join(' '); by.set(key, [...by.get(key) ?? [], n]); } else loose.push(n); }
  for (const m of q.said.matchAll(AND)) { const n = m[0]; if (!NO_NAME.test(n) && ![...by.keys()].some((k) => k.split(' ').includes(bare(n)))) by.set(bare(n), [n]); }
  if (!by.size && !loose.length) { const n = stranger(q.said); if (n) by.set(bare(n), [n]); }
  const people = c.s.things('person').filter((p) => who.people.has(p.id)), groups = [...by.values()].map((names, i) => { const own = i ? names : [...names, ...loose]; return { names: own, rest: who.rest, self: false, people: new Set(people.filter((p) => own.some((n) => n === p.name || (names.includes(n) && says(p.name, n) && !people.some((o) => o.name === n)))).map((p) => p.id)) }; });
  return groups.length && SELF.test(bare(q.said)) ? [...groups, { names: [], people: new Set<Id>(), rest: who.rest, self: true }] : groups;
}
function ofOne(c: Ctx, q: Pick<Query, 'said' | 'what'> & { money?: unknown }, who: Asked, as?: 'handed' | 'choice' | 'task' | 'unread' | 'own', not?: Id, self?: boolean): MustNot | undefined {
  const whole = `${q.said} ${q.what}`, text = bare(whole), about = warns(whole), named = who.names.length > 0, unknown = named || self ? undefined : stranger(q.said), given = unknown ? [unknown] : who.names;
  // "Mummy" and "my son" are nobody's name, unless somebody stands on record by it. Whoever is on record could be meant.
  const names = given.filter((n) => !unsettled(n) || people(c, n).length > 0), letter = as === 'unread' && !names.length && !self && otherLetters(q.said, 'a') && bodily(q.said), he = letter || (!self && !names.length && (given.length > 0 || unsettled(whole))), foreign = new Set(names.length ? c.s.things('person').filter((p) => p.id !== c.w.me && names.every((n) => otherLetters(p.name, n) && !otherLetters(p.name, p.name))).map((p) => p.id) : []);
  const me = self !== undefined ? self : letter ? oneself(whole) : names.length || he ? (as === 'handed' ? BESIDE : SELF).test(text) : oneself(whole) || /\b(?:my|mer[aei]|mis?|meus?|minhas?|mes|mie[i]?) (?:\w+ )?(?:all?er|intoler|food|diet)/u.test(text), all = !names.length && !he && !me, food = FOOD.test(text), offer = !PAST.test(text) && (!q.money || (as === 'choice' && (dish(whole) || bodily(whole)))) && (food || (GIVE.test(text) && (as === 'choice' || MAY.test(text))) || (as === 'choice' && (((names.length > 0 || he) && hands(whole)) || dish(whole) || bodily(whole))));
  if (!about && !offer && as !== 'handed' && as !== 'task' && as !== 'unread') return undefined;
  // Told and not asked, or something to do for nobody: none of it is answered below, so nobody looks through fifty thousand records first. "Lunch 400" waited an eighth of a second for that, and half a second on a slow phone.
  if (as === 'task' ? !names.length && !he : as === 'unread' && !(askish(q.said) || (serves(q.said) && !warns(q.said)))) return undefined;
  const other = (own: string): boolean => names.length > 0 && !names.some((n) => says(own, n)) && who.rest.some((n) => n.includes(' ') && says(own, n)), byLetters = (own: string): boolean => (names.some((n) => letters(own, n)) && !other(own)) || (me && ofMine(own));
  const fits = (l: Line, sure: boolean): boolean => all || (!sure && byLetters(l.own)) || (names.length > 0 && (names.some((n) => says(l.own, n) || says(l.text, n)) || (sure && names.every((n) => otherLetters(l.own, n)) && (l.of[0] === 'any' || l.of[0] === 'he')))) || l.of.some((p) => {
    if (p === c.w.me) return me; if (p === 'any') return sure || !!l.fact || hints(l.own); if (p === 'he') return names.length > 0 || he;      // a "he" that nobody settled could be any of them, and is never oneself
    if (!c.s.find(p)) return names.length > 0 || he;                              // whoever it was is forgotten, and it is not one's own either
    return who.people.has(p) || foreign.has(p) || he;
  });
  const lines = every(c, not), asked = stuff(whole, names.join(' ')), order = (a: Line, b: Line) => Number(near(stuff(b.own), asked)) - Number(near(stuff(a.own), asked)) || (a.at < b.at ? 1 : a.at > b.at ? -1 : a.id < b.id ? -1 : 1);
  let beside: 'said' | 'idle' | undefined, hits = lines.filter((l) => (l.warn || l.lifted) && fits(l, true)).sort(order), hard = hits.filter((l) => l.warn && !l.lifted);
  const plain = as === 'choice' && !food && !bodily(whole) && !dish(whole) && !maybeDish(thing(q), [...names, ...who.rest].join(' ')), person = (as === 'choice' || as === 'task') && !plain && names.length > 0 && (as === 'task' ? serves(whole) || (hands(whole) && (dish(whole) || bodily(whole))) : hands(whole) || dish(whole));
  // Something to do for somebody: it is filed all the same, and the warning is said once under it, where it is about food or about that very thing.
  if (as === 'task') { const eats = food || bodily(whole) || maybeDish(q.what, [...names, ...who.rest].join(' ')); hard = hard.filter((l) => near(stuff(l.own, names.join(' ')), asked) || (eats && person)); if (!hard.length) return undefined; hits = hard; }
  // Nobody read it. Whoever is named in a question or in something to do, together with what may be food: in doubt it is shown. "He" and oneself need a word of it.
  if (as === 'unread') {
    const eats = food || bodily(whole), may = (names.length ? eats || maybeDish(q.said, [...names, ...who.rest].join(' ')) : he ? eats : me && (eats || tastes(text))); if (!may) { hard = hard.filter((l) => near(stuff(l.own, names.join(' ')), asked)); if (!hard.length) return undefined; }
    hits = hard;                                                                 // none: then what may be one in words that are on no list is looked for below
  }
  if (as === 'handed' && all) { hard = hard.filter((l) => near(stuff(l.own), asked)); hits = hard; if (!hard.length) return undefined; }
  // Offered or cooked for nobody in particular, or something else than food for somebody: only what it is about.
  if (!about && as !== 'handed' && as !== 'task' && as !== 'unread' && (all || !food)) { const own = hard.filter((l) => near(stuff(l.own, names.join(' ')), asked)); if (!person) {
    if (own.length || !hard.length) { hard = own; hits = hits.filter((l) => own.includes(l) || l.lifted); }
    // A warning stands, and it has no word of what was asked: "peanuts" and "the Thai place". Then nobody says that none was seen. It goes before the answer (`handed`), or before the weighing.
    else if (!as) return undefined;
    else if (all && !food && !bodily(text)) return undefined;
    else if (plain) return undefined;                                            // "Should I take Kiran to the airport?"
    else if (me && !names.length && !tastes(text) && !bodily(whole) && !maybeDish(q.what || q.said, who.rest.join(' '))) return undefined;      // "Should I take the late train?"
    else beside = !all && (names.length > 0 || he || tastes(text)) ? 'said' : 'idle';
  } }
  // It has a price: the warning is told first, and what it costs is weighed all the same.
  if (as === 'choice' && q.money && hard.length) beside = 'said';
  if (!hard.length) hits = hits.filter((l) => l.warn);                            // "can eat nuts" answers nothing by itself
  // Now every line is looked at in which they could be meant, by the letters of the name with any ending, or by an "I", "me" or "my", whatever it was taken for.
  const could = (own: string, of?: Id): boolean => (of !== undefined && (who.people.has(of) || foreign.has(of) || (me && of === c.w.me))) || all || byLetters(own) || (names.length > 0 || he ? (names[0] !== undefined && otherLetters(own, names[0])) || unsettled(own) || (he && [...own.matchAll(NAMED)].length > 0) : false) || hints(own);
  const mayWarn = (l: Line): boolean => hints(l.own) || warns(l.own), loosely = { names: who.names.join(' '), self: !as };
  if (!hits.length) {
    if (as === 'handed' || as === 'task' || (!about && !offer && as !== 'unread') || (!as && about && !asksAllergy(whole) && !food)) return undefined;
    const rest = every(c, not, could, loosely).filter((l) => fits(l, false) && !(all && !mayWarn(l) && l.of[0] === 'any')).sort((a, b) => Number(mayWarn(b)) - Number(mayWarn(a)) || order(a, b)), bites = (l: Line): boolean => near(stuff(l.own, names.join(' ')), asked);
    // Weighing, or a question about one food: only what may be a warning stands in its way. For oneself nearly every sentence has an "I" in it, so it has to be about the body, or about that very thing.
    const likely = rest.some((l) => l.id !== not && (names.length > 0 || he ? (grave(l.own) && (food || person || as === 'unread')) || (mayWarn(l) && bites(l)) : me && mayWarn(l) && bites(l)));
    // A taxi, a bike or a job: where nothing seen may be a warning, nobody speaks of allergies.
    if (plain && !about && !likely) return undefined;
    // A question that names no warning leads here, and stands below only where nothing else does.
    const asking = (l: Line): boolean => l.text.trim().endsWith('?') && !mayWarn(l), lines = rest.some((l) => !asking(l)) ? rest.filter((l) => !asking(l)) : rest;
    const seen = about ? lines : as ? lines.filter((l) => names.length > 0 || he || bodily(l.own) || mayWarn(l) || bites(l)) : lines; if (as === 'unread' ? !likely : !about && (!as ? !likely : !seen.length)) return undefined;
    const ids = [...new Set(seen.map((l) => l.id))].slice(0, MOST);
    return { warn: [], lifted: [], ids, asked: false, ...(likely ? { likely: true as const } : {}), ...(ids.length ? { look: me && !names.length ? { me: true as const } : names.length ? { who: names[0] } : {} } : {}) };
  }
  const tell = (ls: Line[]) => [...new Map(ls.map((l) => { const own = (!me || all || names.length > 0) && l.of[0] === c.w.me && !oneself(l.text) ? `${L.yourself}: ${l.text}` : l.text, out = own.replace(/[.\s]+$/, ''); return [out.toLowerCase(), out]; })).values()], ids = new Set(hits.map((l) => l.id));
  // Beside them stands what may be one in words that are on no list.
  if (!as && !all) for (const l of every(c, not, (own, of) => ((of !== undefined && who.people.has(of)) || byLetters(own)) && (hints(own) || warns(own)), { ...loosely, self: false })) if (ids.size < MOST + hits.length && !l.warn && !l.lifted && mayWarn(l) && fits(l, false) && l.of[0] !== 'any') ids.add(l.id);
  const twins = [...Map.groupBy([...who.people].map((id) => c.s.find(id)).filter((t): t is Thing => !!t && isThing(t)), (p) => fold(p.name)).values()].find((g) => g.length > 1);
  // "Should I get Kiran a cake?" The warning names peanuts and the question a cake. Whether there are any in it nobody here knows. That is said, and no guess is made.
  const inside = !about && as !== 'task' && (as !== 'handed' || (!all && offers(q.said))) && hard.length > 0 && (person || food || dish(whole) || tastes(text) || as === 'unread') && !hard.some((l) => near(stuff(l.own, names.join(' ')), asked)) && maybeDish(thing(q), [...names, ...who.rest].join(' '));
  return { warn: tell(hard), lifted: tell(hits.filter((l) => l.lifted)), ids: [...ids], ...(inside ? { inside: true as const } : {}), asked: doubts(c).some((d) => d.all.some((t) => ids.has(t.id))), ...(beside ? { beside } : {}), ...(twins ? { twins: { name: twins[0].name, n: twins.length } } : {}) };
}
