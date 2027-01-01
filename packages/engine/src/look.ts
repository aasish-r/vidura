// Looking things up: by word, by date and by line. The page that finds things and the answer to a question both look here, so they find the same.
import { addDays, type Day, dayNo, fold, type Happening, type Id, isTask, isThing, match, near, pick, rank, type Rec, terms, type Thing, goesBy, livedOn, unanswered, memories, isMemory, keptForThem } from '@vidura/core';
import type { Found, } from '@vidura/assistant';
import { nameOf, nextDay, outsider, } from './answers/rows.ts';
import { called, says } from './called.ts';
import { replyOf } from './reply.ts';
import { spoken, upper } from './format.ts';
import { searchable } from './saved.ts';
import { paysOf } from './pays.ts';
import type { Ctx } from './views/types.ts';

export interface Hit { r: Rec; at: Day; from: Found['from']; text: string; fold: string; day: Day; score: number }
export const dayOf = (c: Ctx, r: Rec): Day => isThing(r) ? r.made ? livedOn(c.w, r.made) : c.today : r.when.day;
/** What may be found. Words that brought up the care page are not among the records that come here (hush.ts). What a person only asked is not something they told. */
function kindOf(r: Rec): Hit['from'] | undefined {
  if (r.gone || r.sealed) return undefined;
  if (!isThing(r)) return r.act === 'said' ? (r.text?.trim().endsWith('?') ? undefined : 'said') : r.act === 'reading' || r.act === 'answer' ? undefined : r.text ? 'record' : undefined;
  if (isMemory(r) && (r.state === 'dropped' || r.quiet)) return undefined;            // replaced or taken back: history, and never used
  return keptForThem(r) ? 'known' : r.role === 'note' ? 'note' : r.role === 'known' ? undefined : ['question', 'service', 'card'].includes(r.role) ? undefined : 'record';
}
/** The sentences that a memory stands on which is not to be brought up. What they say is not brought up either: they stay where they were said, and no answer and no request takes them. */
export const unspoken = (c: Ctx): ReadonlySet<Id> => c.s.once('unspoken', () => { const out = new Set<Id>(), seen = new Set<Id>(); for (const q of memories(c.s)) if (q.quiet && q.state !== 'dropped') for (let t: Thing | undefined = q; t && !seen.has(t.id); t = c.s.find(t.replaces)) { seen.add(t.id); for (const x of t.from ?? []) out.add(x.id); } return out; });
export const hit = (c: Ctx, r: Rec): Hit | undefined => { if ((!isThing(r) && unanswered(r)) || unspoken(c).has(r.id)) return undefined; const from = kindOf(r), text = from && searchable(r); if (!text) return undefined; const day = dayOf(c, r); return { r, at: day, day, from, text, fold: fold(text), score: 0 }; };

/** Every record that holds one of the words, best first. With a database its index names the candidates; without one every record is read. The answer is the same. */
export function search(c: Ctx, words: string, o: { from?: Hit['from'][]; not?: Id } = {}): Hit[] {
  const ws = terms(words).map((w) => [w, fold(w)] as const), m = match(words), long = ws.filter(([w, f]) => [...w].length >= 3 || f.length >= 3);
  const ids = (q: string) => c.sql!.all<{ id: Id }>('SELECT rec.id FROM words JOIN rec ON rec.n = words.rowid WHERE words MATCH ?', [q]).map((x) => c.s.get(x.id));
  const take = (rs: Iterable<Rec | undefined>, fits: (h: Hit) => boolean): Hit[] => { const out: Hit[] = []; for (const r of rs) { const h = r && r.id !== o.not ? hit(c, r) : undefined; if (h && (!o.from || o.from.includes(h.from)) && fits(h)) out.push(h); } return out; };
  const holds = (h: Hit) => { const t = h.text.toLowerCase(); return long.length ? long.some(([w, f]) => ([...w].length >= 3 && t.includes(w)) || (f.length >= 3 && h.fold.includes(f))) : ws.some(([w]) => (t.match(/[\p{L}\p{M}\p{N}]+/gu) as string[] | null ?? []).includes(w)); };
  let found = take(c.sql && m.fts ? ids(m.fts) : [...c.s.things(), ...c.s.haps()], holds);
  if (!found.length) { const q = near(words); if (q) found = take(c.sql ? ids(q) : [...c.s.things(), ...c.s.haps()], (h) => ws.some(([, f]) => f.length >= 5 && share(f, h.fold) >= 0.6)); }
  // A fact is found by the name of whom it is about as well, though its own words leave it out.
  const had = new Set(found.map((h) => h.r.id)), of = new Set(c.s.things('person').filter((p) => p.id !== c.w.me && says(words, p.name)).map((p) => p.id)); if (of.size) found.push(...take(memories(c.s).filter((t) => of.has(t.about ?? '') && !had.has(t.id)), () => true).map((h) => ({ ...h, text: called(c, h.r as Thing), fold: fold(called(c, h.r as Thing)) })));
  // The same words from the same day in the same order on every device.
  return rank(words, found.sort((a, b) => (a.r.id < b.r.id ? -1 : 1)));
}
/** How much of a word is there, in pieces of three letters. One wrong letter in a long word still finds it. */
const share = (w: string, text: string): number => { const g = Array.from({ length: w.length - 2 }, (_, i) => w.slice(i, i + 3)); return g.filter((x) => text.includes(x)).length / g.length; };
/** Only the ones that hold at least half as many of the asked words as the best one does. Four words asked and one found is not an answer beside four found. */
export function best(words: string, hits: Hit[]): Hit[] { const ws = terms(words).map((w) => [w, fold(w)] as const), n = (h: Hit) => ws.filter(([w, f]) => h.text.toLowerCase().includes(w) || (f.length > 2 && h.fold.includes(f))).length, most = Math.max(0, ...hits.map(n)); return hits.filter((h) => n(h) >= Math.max(1, Math.ceil(most / 2))); }

/** What a person said was not for an answer. It is left out when the same is asked again: when at least three in five of its words are those of the first question. */
export function notFor(c: Ctx, said: string): Set<Id> {
  const now = new Set(terms(said).map(fold)), out = new Set<Id>(); if (!now.size) return out;
  for (const h of c.s.haps()) if (h.act === 'answer' && h.instead && h.thing && h.id.startsWith('not:')) { const q = c.s.get(h.instead), ws = q && !isThing(q) ? terms(q.text ?? '').map(fold) : []; if (ws.length && ws.filter((w) => now.has(w)).length >= 0.6 * Math.max(ws.length, now.size)) out.add(h.thing); }
  return out;
}
/** What a sentence became that is words and nothing else: no sum, no reading, no task. */
const WORDS = new Set(['words', 'note', 'remember']);
/** Kept as words, and read. One that still waits may be anything. */
const asWords = (h: Happening): boolean => { const r = replyOf(h); return !r || (!r.lost && !r.waits && (r.state === 'done' || r.state === 'kept') && (r.deeds?.length ? r.deeds.every((d) => WORDS.has(d.do)) : !r.line || r.state === 'kept')); };
/** Their own words after an earlier choice like this one: what they said about it later, not what they asked. Words of a bad day never come back, and without the rules that tell (telling.ts) nothing does. */
export function earlier(c: Ctx, words: string, not: Id, out: Set<Id> = new Set()): { id: Id; text: string } | undefined {
  const { telling } = c; if (!telling) return undefined;
  const h = best(words, search(c, words, { from: ['said'], not })).filter((x) => !isThing(x.r) && !outsider(c, x.r) && !out.has(x.r.id) && !x.text.includes('?') && x.text.length <= 280 && asWords(x.r) && x.at <= c.today && dayNo(c.today) - dayNo(x.at) <= 400).find((x) => telling.again(c, x.r as Happening)); return h && { id: h.r.id, text: h.text };
}
/** Things a sentence may mean by a name. `note` tells two of the same name apart by their day. */
export function named(c: Ctx, words: string, among: 'open' | 'entry' | 'known'): { id: Id; name: string; note?: string }[] {
  const s = c.s, note = (d: Day | undefined) => d ? { note: upper(spoken(c.f, d, c.today)) } : {}, asThing = (id: Id, name: string): Thing => ({ id, name, role: 'task', by: '', via: 'said' });
  const choose = (all: Thing[]) => {
    const p = pick(s, words, all); if (!('many' in p)) return 'one' in p ? [p.one] : [];
    const head = p.many.filter((t) => fold(t.name.split(':')[0]) === terms(words).map(fold).join(' ')); return head.length === 1 ? head : p.many;   // "the review" is "Review: Q4 plan", and not every thing with a review in it
  };
  if (among === 'known') {
    // Two facts in the same words are told apart by whom they are about, and what was said decides between them. What is forgotten does not come back, so no two of them may look alike.
    const all = choose(s.things().filter((t) => t.role === 'note' && t.state !== 'dropped' && !t.sealed)).map((t) => ({ ...t, name: called(c, t) })), fits = all.length > 1 ? choose(all) : all;
    return (fits.length ? fits : all).map((t, _, of) => ({ id: t.id, name: t.name, ...(t.made && of.some((x) => x !== t && x.name === t.name) ? note(livedOn(c.w, t.made)) : {}) }));
  }
  if (among === 'entry') {
    const hs = s.between(addDays(c.today, -60), c.today).filter((h) => h.act === 'do' && h.state === 'done' && nameOf(s, h)).reverse(); return choose(hs.map((h) => asThing(h.id, nameOf(s, h)))).slice(0, 5).map((t) => ({ id: t.id, name: t.name, ...note((s.get(t.id) as Happening | undefined)?.when.day) }));
  }
  const things = s.things().filter((t) => (isTask(t) || t.role === 'rhythm' || t.role === 'goal' || t.role === 'project') && t.state !== 'done' && t.state !== 'dropped' && !goesBy(t.serves, 'sleep'));
  // A plan with words of its own, or a meeting from a calendar, is meant by name as well.
  const loose = s.between(c.today, addDays(c.today, 30)).filter((h) => h.act === 'do' && h.state === 'planned' && !h.thing && h.text && !unanswered(h)), day = (id: Id) => { const t = s.find(id), h = t ? nextDay(c, t) : loose.find((x) => x.id === id); return h?.when.day; };
  const all = choose([...things, ...loose.map((h) => asThing(h.id, h.text!))]).map((t) => ({ id: t.id, name: t.name, ...note(day(t.id)) }));
  // Two rents on one day are told apart by what they cost.
  const cost = (id: Id) => { const t = s.find(id), p = t && paysOf(c, t); return p ? c.f.money(p.n, p.unit) : undefined; }, next = (id: Id) => s.between(c.today, addDays(c.today, 62)).find((h) => h.thing === id && h.act === 'do' && h.state === 'planned')?.when.day;
  return all.map((x) => { const p = all.some((y) => y !== x && y.name === x.name && y.note === x.note && cost(y.id) !== cost(x.id)) ? cost(x.id) : undefined; return p ? { ...x, note: [x.note ?? note(next(x.id)).note, p].filter(Boolean).join(', ') } : x; });
}
