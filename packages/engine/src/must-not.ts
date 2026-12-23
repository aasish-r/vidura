// What somebody must not have. It is never chosen from a list, never cut and never told alone (the lead's rule, 23 December 2026, docs/decisions/149): an answer names every line
// that stands for everybody who could be meant. It is no record of its own, only a way to look at what is there, and no model words it or leaves anything out.
// And "you have not told me" is said only when nothing at all is on record in which this person could be meant: these words are lists, and no list is whole.
import { fold, type Happening, type Id, isThing, type Rec, type Thing } from '@vidura/core';
import type { Query } from '@vidura/assistant';
import { outsider } from './answers/rows.ts';
import { doubts } from './apart.ts';
import { type Asked, called, says, unsettledFact } from './called.ts';
import { madeOf } from './made-of.ts';
import { L } from './lines.ts';
import { replyOf } from './reply.ts';
import type { Ctx } from './views/types.ts';
import { asksAllergy, bare, eases, hints, lifts, near, oneself, otherLetters, stuff, unsettled, warns, within } from './warning.ts';

/** Whose a line is: a person, `me`, somebody else who was never named (`he`), or nobody said (`any`). */
type Owner = Id | 'he' | 'any';
interface Line { id: Id; text: string; lifted: boolean; warn: boolean; fact?: true; at: string; of: Owner[]; own: string }
/** Somebody is named here whom nobody has on record: "Zoya is allergic to nuts", "give nuts to Zoya". */
const NAMED = /(?<=\p{Ll},? )\p{Lu}\p{Ll}+|^\p{Lu}\p{Ll}+(?= (?:is|has|ko|ki|ka|se|can|cannot|can't|must|gets|reacts|doesn't|does|was|should|may|never)(?!\p{L}))/gu, NO_NAME = /^(?:He|She|They|It|There|This|That|What|Who|Nobody|Everybody|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|January|February|March|April|May|June|July|August|September|October|November|December|I)$/;
const people = (c: Ctx, text: string): Id[] => c.s.things('person').filter((p) => p.id !== c.w.me && says(text, p.name)).map((p) => p.id);
/** From its own words, and from the sentence it came from. A "he" is somebody else, and never the one who speaks. */
export function ownersOf(c: Ctx, text: string, from: string, given?: Id): Owner[] {
  const about = unsettledFact(c, given) ? undefined : given; if (about && about !== c.w.me) return [about]; const named = people(c, text), all = named.length ? named : people(c, from); if (all.length) return all;
  const other = unsettled(text) || (!oneself(text) && unsettled(from)) || [text, from].some((t) => [...t.matchAll(NAMED)].some((m) => !NO_NAME.test(m[0]))), first = oneself(text) || oneself(from);
  return other ? (first && !unsettled(text) ? [c.w.me, 'he'] : ['he']) : first ? [c.w.me] : about ? (from.trim() ? [c.w.me, 'any'] : [c.w.me]) : given ? ['he'] : ['any'];
}
/** Somebody said since whose it is: "No, that is me." Then the sentence it came from has no say any more. */
const settledSince = (c: Ctx, t: Thing): boolean => (c.s.wrote(t.id, 'about') ?? '') > (c.s.wrote(t.id, 'role') ?? '');
const sentenceOf = (c: Ctx, r: Rec): string => (r.from ?? []).map((x) => c.s.get(x.id)).filter((h): h is Happening => !!h && !isThing(h) && h.act === 'said').map((h) => h.text ?? '').join('\n');
const ASKS = /^(?:what|which|who|whom|whose|when|where|why|how|is|are|am|was|were|does|do|did|can|could|may|should|shall|will|kya|kaun|kab|kahan|kis\p{L}*)(?!\p{L})/u, TAKES = /^(?:please )?(?:forget|delete|remove|bhool)(?!\p{L})/u;
/** Said, and not a question, not taken back, and not about a bad day. */
function told(c: Ctx, h: Happening, not?: Id): boolean {
  if (h.act !== 'said' || h.gone || !h.text?.trim() || h.id === not || outsider(c, h)) return false; const r = replyOf(h), t = bare(h.text.trim()), filed = !!r?.deeds?.length;
  if (r?.state === 'care' || r?.state === 'choosing' || t.endsWith('?') || TAKES.test(t) || r?.deeds?.some((d) => d.do === 'forget') || (r?.change && c.s.undone(r.change))) return false;
  // Something that was made of it is forgotten. If it was a fact, the words went with it. If it was a task beside the warning, the warning still stands.
  if (r?.lost && [1, 2, 3, 4, 5, 6].some((n) => c.s.forgotten.has(madeOf(h.id, 'known', n)))) return false;
  return filed || r?.state === 'asking' || r?.state === 'kept' || !!r?.waits || !r || !ASKS.test(t);
}
/** What was found out about a text, kept with its record: a record that changes is another object. After some years there are fifty thousand, and most are asked once. */
const seenAs = new WeakMap<Rec, { warn: boolean; lifted: boolean }>();
function judged(r: Rec, text: string): { warn: boolean; lifted: boolean } { let j = seenAs.get(r); if (!j) { const warn = warns(text); j = { warn, lifted: warn ? lifts(text) : eases(text) }; seenAs.set(r, j); } return j; }
/** The lines that warn, or take a warning back. With `also`: every other line too that this lets through. `not`: the sentence that asks. A sentence is one of them for as long as something of it stands in nothing that was made of it. */
function every(c: Ctx, not?: Id, also?: (text: string, about?: Id) => boolean): Line[] {
  const out: Line[] = [], extra = new Map<Id, Set<Id>>(), known = c.s.things('person').map((p) => p.name).join(' '); for (const d of doubts(c)) for (const t of d.all) { const s = extra.get(t.id) ?? new Set<Id>(); for (const p of d.owners ?? []) s.add(p); extra.set(t.id, s); }
  const push = (r: Rec, text: string, at: string, of: () => Owner[], own: string, j = judged(r, own), about?: Id) => { if (j.warn || j.lifted || also?.(own, about)) for (const p of new Set(of())) out.push({ id: r.id, text, at, of: [p], own, ...j, ...(isThing(r) && r.role === 'known' ? { fact: true as const } : {}) }); };
  for (const t of c.s.things('known')) {
    if (t.sealed || t.gone || (t.state === 'dropped' && !extra.has(t.id)) || outsider(c, t)) continue; const own = t.text && fold(t.text) !== fold(t.name) ? `${t.name}\n${t.text}` : t.name, j = judged(t, own); if (!j.warn && !j.lifted && !also) continue;
    const from = sentenceOf(c, t), of = t.about === c.w.me && settledSince(c, t) ? [c.w.me] : ownersOf(c, own, from, t.about), loose = of.includes('he') && !unsettled(own) && from; if (!j.warn && !j.lifted && !also!(own, t.about) && !of.some((p) => p === 'he' || p === 'any')) continue;
    for (const p of new Set<Owner>([...of, ...extra.get(t.id) ?? []])) out.push({ id: t.id, text: loose ? from.split('\n')[0] : called(c, t, p === 'he' || p === 'any' ? c.w.me : p) + (own !== t.name && !warns(t.name) ? `: ${t.text}` : ''), at: t.made ?? '', of: of.length > 1 && p === c.w.me && of.includes('any') ? ['any', p] : [p], own, ...j, fact: true });
  }
  for (const h of c.s.haps()) {
    if (h.act === 'do') { if (!h.thing && h.text && !h.gone && !h.sealed) { const j = judged(h, h.text); if ((j.warn || also?.(h.text, h.about)) && !outsider(c, h)) push(h, h.text, h.when.day, () => ownersOf(c, h.text!, '', h.about), h.text, j, h.about); } continue; }
    if (h.act !== 'said' || !h.text) continue; const text = h.text.trim(), j = judged(h, text); if (!j.warn && !also?.(text)) continue; if (!told(c, h, not)) continue;
    const made = (replyOf(h)?.deeds ?? []), names = `${known} ${made.map((d) => d.who?.name ?? '').join(' ')} ${(text.match(/\p{Lu}\p{Ll}+(?= (?:is|has|can|cannot|can't|must|gets|ko|se|ki)(?!\p{L}))/gu) ?? []).join(' ')}`, kept = c.s.witnessedBy(h.id).filter((r): r is Thing => isThing(r) && r.role === 'known'), words = (all: typeof made) => all.map((d) => `${d.what} ${d.gloss ?? ''}`), facts = made.filter((d) => d.do === 'remember' || d.do === 'correct');
    // A warning is held by a fact and by nothing else: a lunch with Kiran in the calendar tells nobody of his nuts.
    if (j.warn ? (kept.length || facts.length) && within(stuff(text.split(/\n+|(?<=[.!])\s+|, and | and (?=\p{Lu})/u).filter(warns).join(' '), names), stuff([...words(facts), ...kept.map((t) => `${t.name} ${t.text ?? ''}`)].join(' '), names)) : made.length > 0 && within(stuff(text, names), stuff(words(made).join(' '), names))) continue;
    push(h, text, h.when.start ?? h.when.day, () => ownersOf(c, text, ''), text, j);
  }
  for (const t of c.s.things('note')) if (!t.gone && !t.sealed && t.state !== 'dropped' && (judged(t, `${t.name}\n${t.text ?? ''}`).warn || also) && !outsider(c, t)) for (const l of (t.text ?? t.name).split(/\n+/)) if (l.trim()) { const warn = warns(l), j = { warn, lifted: warn && lifts(l) }; push(t, l.trim(), t.made ?? '', () => ownersOf(c, l, warn || unsettled(l) ? t.text ?? t.name : '', t.about), l, j); }
  // What stands on another page: a task, a lunch, a goal, by its own words.
  const seen = new Set(out.map((l) => l.id)); for (const t of c.s.things()) if (['task', 'rhythm', 'project', 'goal'].includes(t.role) && !t.gone && !t.sealed) { const own = [t.name, t.text].filter(Boolean).join('\n'); push(t, own, t.made ?? '', () => (outsider(c, t) ? [] : ownersOf(c, own, '', t.about)), own, undefined, t.about); }
  const from = (l: Line): boolean => !!l.fact || !(c.s.get(l.id)?.from ?? []).some((x) => seen.has(x.id) && x.id !== l.id); return out.filter(from);
}
export interface MustNot { warn: string[]; lifted: string[]; ids: Id[]; /** The bell asks about one of them. */ asked: boolean; /** Two of them have one name. */ twins?: { name: string; n: number }; /** No warning was seen, and there is something to look through. Whom it is about, as it was asked; `me`: oneself. */ look?: { who?: string; me?: true } }
const FOOD = /\b(?:eat|eats|food|drink|drinks|cook|serve|feed|kha|khana|lunch|dinner|breakfast|meal|snacks?|recipe|safe for)\w*\b/u, GIVE = /\b(?:give|have|has|take|bring|buy|order|make|bake|try|taste|add|put|ok|okay|fine|safe|good|allowed|let|de|du|dena|khila)\w*\b/u, MAY = /\b(?:can|could|may|should|shall|is|are|ok|okay|fine|safe|let|kya|sakt\w*|skt\w*)\b/u, PAST = /^(?:when|did|where|how much|how many|kab)\b/u;
const SELF = /(?<![\p{L}])(?:am i|i am|i'm|do i|have i|can i (?:eat|have|drink|take)|and i|and me|me and|or me|or i)(?![\p{L}])/u, MOST = 100;
/** Everything somebody must not have, for whoever could be meant. `as`: `handed` gives what an answer about something else has to carry along; `choice`: it is weighed whether to do it. undefined: this was not asked, or it has another answer. */
export function mustNot(c: Ctx, q: Pick<Query, 'said' | 'what'> & { money?: unknown }, who: Asked, as?: 'handed' | 'choice', not?: Id): MustNot | undefined {
  const whole = `${q.said} ${q.what}`, text = bare(whole), about = warns(whole), named = who.names.length > 0, unknown = named ? undefined : [...q.said.matchAll(/(?<=\p{L}[\p{L}'’]* )\p{Lu}\p{Ll}+/gu)].map((m) => m[0]).find((w) => !NO_NAME.test(w)), given = unknown ? [unknown] : who.names;
  // "Mummy" and "my son" are nobody's name, unless somebody stands on record by it. Whoever is on record could be meant.
  const names = given.filter((n) => !unsettled(n) || people(c, n).length > 0), he = !names.length && (given.length > 0 || unsettled(whole)), foreign = new Set(names.length ? c.s.things('person').filter((p) => p.id !== c.w.me && names.every((n) => otherLetters(p.name, n) && !otherLetters(p.name, p.name))).map((p) => p.id) : []);
  const me = names.length || he ? SELF.test(text) : oneself(whole) || /\b(?:my|mer[aei]|mis?|meus?|minhas?|mes|mie[i]?) (?:\w+ )?(?:all?er|intoler|food|diet)/u.test(text), all = !names.length && !he && !me, food = FOOD.test(text), offer = !PAST.test(text) && !q.money && (food || (GIVE.test(text) && (as === 'choice' || MAY.test(text))));
  if (!about && !offer && as !== 'handed') return undefined;
  const fits = (l: Line, sure: boolean): boolean => all || (names.length > 0 && (names.some((n) => says(l.own, n) || says(l.text, n)) || (sure && names.every((n) => otherLetters(l.own, n)) && (l.of[0] === 'any' || l.of[0] === 'he')))) || l.of.some((p) => {
    if (p === c.w.me) return me; if (p === 'any') return sure || !!l.fact || hints(l.own); if (p === 'he') return names.length > 0 || he;      // a "he" that nobody settled could be any of them, and is never oneself
    if (!c.s.find(p)) return names.length > 0 || he;                              // whoever it was is forgotten, and it is not one's own either
    return who.people.has(p) || foreign.has(p) || he;
  });
  const lines = every(c, not), asked = stuff(whole, names.join(' ')), order = (a: Line, b: Line) => Number(near(stuff(b.own), asked)) - Number(near(stuff(a.own), asked)) || (a.at < b.at ? 1 : a.at > b.at ? -1 : a.id < b.id ? -1 : 1);
  let hits = lines.filter((l) => (l.warn || l.lifted) && fits(l, true)).sort(order), hard = hits.filter((l) => l.warn && !l.lifted);
  // Offered or cooked for nobody in particular, or something else than food for somebody: only what it is about.
  if (!about && as !== 'handed' && (all || !food)) { const own = hard.filter((l) => near(stuff(l.own, names.join(' ')), asked)), person = as === 'choice' && names.length > 0 && /\b(?:give|feed|serve|cook|bake|order|make|bring|buy)\b/u.test(text); if (!own.length && !person) return undefined; if (!person) { hard = own; hits = hits.filter((l) => own.includes(l) || l.lifted); } }
  if (!hard.length) hits = hits.filter((l) => l.warn);                            // "can eat nuts" answers nothing by itself
  if (!hits.length) {
    if (as || !about || (!asksAllergy(whole) && !food)) return undefined;
    // Nothing was seen by its words. Now every line is looked at in which they could be meant.
    const could = (own: string, of?: Id): boolean => (of !== undefined && (who.people.has(of) || foreign.has(of) || (me && of === c.w.me))) || all || (names.length || he ? names.some((n) => says(own, n)) || (names[0] !== undefined && otherLetters(own, names[0])) || unsettled(own) || (he && NAMED.test(own)) : oneself(own)) || hints(own); NAMED.lastIndex = 0;
    const rest = every(c, not, could).filter((l) => fits(l, false) && !(all && !hints(l.own) && l.of[0] === 'any')).sort((a, b) => Number(hints(b.own)) - Number(hints(a.own)) || order(a, b)), ids = [...new Set(rest.map((l) => l.id))].slice(0, MOST);
    return { warn: [], lifted: [], ids, asked: false, ...(ids.length ? { look: me && !names.length ? { me: true as const } : names.length ? { who: names[0] } : {} } : {}) };
  }
  const tell = (ls: Line[]) => [...new Map(ls.map((l) => { const own = (!me || all || names.length > 0) && l.of[0] === c.w.me && !oneself(l.text) ? `${L.yourself}: ${l.text}` : l.text, out = own.replace(/[.\s]+$/, ''); return [out.toLowerCase(), out]; })).values()], ids = new Set(hits.map((l) => l.id));
  // Beside them stands what may be one in words that are on no list.
  if (!as && !all) for (const l of every(c, not, (own, of) => ((of !== undefined && who.people.has(of)) || names.some((n) => says(own, n))) && hints(own))) if (ids.size < MOST + hits.length && !l.warn && !l.lifted && hints(l.own) && fits(l, false) && l.of[0] !== 'any') ids.add(l.id);
  const twins = [...Map.groupBy([...who.people].map((id) => c.s.find(id)).filter((t): t is Thing => !!t && isThing(t)), (p) => fold(p.name)).values()].find((g) => g.length > 1);
  return { warn: tell(hard), lifted: tell(hits.filter((l) => l.lifted)), ids: [...ids], asked: doubts(c).some((d) => d.all.some((t) => ids.has(t.id))), ...(twins ? { twins: { name: twins[0].name, n: twins.length } } : {}) };
}
