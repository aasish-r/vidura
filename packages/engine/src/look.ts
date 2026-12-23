// Looking things up: by word, by date and by line. The page that finds things and the answer to a question both look here, so they find the same.
import { addDays, type Day, dayNo, dow, fold, type Happening, history, type Id, isMoney, isTask, isThing, match, noDay, near, nextBucket, pick, rank, type Rec, sameDose, doseName, spending, standing, terms, type Thing, goesBy, livedOn } from '@vidura/core';
import type { DoseSeen, Found, Looked, Query, Sum, Unread } from '@vidura/assistant';
import { saysOwed } from '@vidura/assistant/owing';
import { near as alike, bodily, oneself, stuff } from './warning.ts';
import { mustNot, offers, tastes } from './must-not.ts';
import { doubts } from './apart.ts';
import { askedAbout, called, others, says, theirs } from './called.ts';
import { ofDay } from './answers/drawing.ts';
import { cameTo, nameOf, nextDay, outsider, strip } from './answers/rows.ts';
import { replyOf } from './reply.ts';
import { standingText } from './answers/track.ts';
import { spoken, upper } from './format.ts';
import { L } from './lines.ts';
import { searchable } from './saved.ts';
import { hourOf } from './doses.ts';
import type { Ctx } from './views/types.ts';

export interface Hit { r: Rec; at: Day; from: Found['from']; text: string; fold: string; day: Day; score: number }
const dayOf = (c: Ctx, r: Rec): Day => isThing(r) ? r.made ? livedOn(c.w, r.made) : c.today : r.when.day;
/** What may be found. Words that brought up the care page are never quoted back, and what a person only asked is not something they told. */
function kindOf(r: Rec): Hit['from'] | undefined {
  if (r.gone || r.sealed) return undefined;
  if (!isThing(r)) return r.act === 'said' ? (r.reply?.state === 'care' || r.text?.trim().endsWith('?') ? undefined : 'said') : r.act === 'reading' || r.act === 'answer' ? undefined : r.text ? 'record' : undefined;
  if (r.role === 'known' && r.state === 'dropped') return undefined;            // replaced or taken back: history, and never used
  return r.role === 'note' ? 'note' : r.role === 'known' ? 'known' : ['question', 'service', 'side', 'card'].includes(r.role) ? undefined : 'record';
}
const hit = (c: Ctx, r: Rec): Hit | undefined => { const from = kindOf(r), text = from && searchable(r); if (!text) return undefined; const day = dayOf(c, r); return { r, at: day, day, from, text, fold: fold(text), score: 0 }; };

/** Every record that holds one of the words, best first. With a database its index names the candidates; without one every record is read. The answer is the same. */
export function search(c: Ctx, words: string, o: { from?: Hit['from'][]; not?: Id } = {}): Hit[] {
  const ws = terms(words).map((w) => [w, fold(w)] as const), m = match(words), long = ws.filter(([w, f]) => [...w].length >= 3 || f.length >= 3);
  const ids = (q: string) => c.sql!.all<{ id: Id }>('SELECT rec.id FROM words JOIN rec ON rec.n = words.rowid WHERE words MATCH ?', [q]).map((x) => c.s.get(x.id));
  const take = (rs: Iterable<Rec | undefined>, fits: (h: Hit) => boolean): Hit[] => { const out: Hit[] = []; for (const r of rs) { const h = r && r.id !== o.not ? hit(c, r) : undefined; if (h && (!o.from || o.from.includes(h.from)) && fits(h)) out.push(h); } return out; };
  const holds = (h: Hit) => { const t = h.text.toLowerCase(); return long.length ? long.some(([w, f]) => ([...w].length >= 3 && t.includes(w)) || (f.length >= 3 && h.fold.includes(f))) : ws.some(([w]) => (t.match(/[\p{L}\p{M}\p{N}]+/gu) as string[] | null ?? []).includes(w)); };
  let found = take(c.sql && m.fts ? ids(m.fts) : [...c.s.things(), ...c.s.haps()], holds);
  if (!found.length) { const q = near(words); if (q) found = take(c.sql ? ids(q) : [...c.s.things(), ...c.s.haps()], (h) => ws.some(([, f]) => f.length >= 5 && share(f, h.fold) >= 0.6)); }
  // A fact is found by the name of whom it is about as well, though its own words leave it out.
  const had = new Set(found.map((h) => h.r.id)), of = new Set(c.s.things('person').filter((p) => p.id !== c.w.me && says(words, p.name)).map((p) => p.id)); if (of.size) found.push(...take(c.s.things('known').filter((t) => of.has(t.about ?? '') && !had.has(t.id)), () => true).map((h) => ({ ...h, text: called(c, h.r as Thing), fold: fold(called(c, h.r as Thing)) })));
  // The same words from the same day in the same order on every device.
  return rank(words, found.sort((a, b) => (a.r.id < b.r.id ? -1 : 1)));
}
/** How much of a word is there, in pieces of three letters. One wrong letter in a long word still finds it. */
const share = (w: string, text: string): number => { const g = Array.from({ length: w.length - 2 }, (_, i) => w.slice(i, i + 3)); return g.filter((x) => text.includes(x)).length / g.length; };
/** Only the ones that hold at least half as many of the asked words as the best one does. Four words asked and one found is not an answer beside four found. */
export function best(words: string, hits: Hit[]): Hit[] { const ws = terms(words).map((w) => [w, fold(w)] as const), n = (h: Hit) => ws.filter(([w, f]) => h.text.toLowerCase().includes(w) || (f.length > 2 && h.fold.includes(f))).length, most = Math.max(0, ...hits.map(n)); return hits.filter((h) => n(h) >= Math.max(1, Math.ceil(most / 2))); }

// ---- A question about the records

/** The days a question is about, and how they are said. */
function stretch(c: Ctx, q: Query): { a: Day; b: Day; said: string; given: boolean } {
  const w = q.when, today = c.today, day = (d: Day) => spoken(c.f, d, today), first = `${today.slice(0, 8)}01`;
  if (w.day) return { a: w.day, b: w.untilDay ?? w.day, said: w.untilDay ? `${day(w.day)} to ${day(w.untilDay)}` : day(w.day), given: true };
  if (w.week) { const mon = addDays(today, -((dow(today) + 6) % 7)); return { a: w.week, b: addDays(w.week, 6), said: w.week === mon ? 'this week' : w.week === addDays(mon, -7) ? 'last week' : `the week of ${day(w.week)}`, given: true }; }
  if (w.month) { const a = `${w.month}-01`; return { a, b: addDays(nextBucket(a, 'month'), -1), said: c.f.month(a, { long: true }), given: true }; }
  return { a: first, b: today, said: `${c.f.month(today, { long: true })} so far`, given: false };
}
const SPEND = /\b(spen[dt]|spending|kharch\w*|paid|cost|expenses?)\b/i, WHEN = /\b(when|last time|how long (ago|since)|kab)\b/i, FREE = /\b(free|khali|space|gap)\b/i, WAITED = /\b(waited|waiting|longest|oldest|pending|forgotten)\b/i, OPEN = /\b(have|on|plan(ned)?|happening|coming|due|kya hai)\b/i;

/** `not`: the sentence that asks. */
export function look(c: Ctx, q: Query, not?: Id): Looked & { ask?: Thing['ask'] } {
  let ask: Thing['ask']; const out = notFor(c, q.said), found: Found[] = [], sums: Sum[] = [], missing: string[] = [], { a, b, said, given } = stretch(c, q), what = [q.what, q.who?.name].filter(Boolean).join(' '), who = askedAbout(c, q), all = `${q.said} ${q.what}`, until = b < c.today ? b : c.today;
  const words = (from: Found['from'][], fits: (r: Rec) => boolean = () => true) => { for (const h of best(what || q.said, search(c, what || q.said, { from, ...(not ? { not } : {}) })).filter((x) => !out.has(x.r.id) && fits(x.r) && !others(c, who, x.r)).filter((x) => !given || (x.at >= a && x.at <= b)).slice(0, 30)) found.push({ id: h.r.id, at: h.at, from: h.from, text: textOf(h), ...by(h.r) }); };
  /** A fact is never told without the name of whom it is about. */
  const textOf = (h: Hit): string => { const t = h.r; return isThing(t) && t.role === 'known' ? called(c, t) + (t.text && fold(t.text) !== fold(t.name) ? ` / ${t.text.replace(/\n+/g, ' / ')}` : '') : h.text.replace(/\n+/g, ' / '); };
  const by = (r: Rec): Pick<Found, 'by'> => { const o = outsider(c, r); return o ? { by: o.who ? `from ${o.who}` : 'shared with them' } : {}; };
  const row = (h: Happening): Found => ({ id: h.id, at: h.when.day, from: 'record', text: [h.when.start && c.f.clock(h.when.start), nameOf(c.s, h), h.state === 'done' && cameTo(c, h)].filter(Boolean).join(', ') });
  // What somebody must not have is worked out before anything else, and answered with nothing beside it.
  const never = q.took ? undefined : mustNot(c, q, who, undefined, not);
  if (never) { for (const id of never.ids) { const r = c.s.get(id), h = r && isThing(r) && r.role === 'known' ? { at: dayOf(c, r), from: 'known' as const, text: called(c, r) } : r && (hit(c, r) ?? { at: dayOf(c, r), from: 'record' as const, text: isThing(r) ? r.name : r.text ?? '' }); if (r && h) found.push({ id, at: h.at, from: h.from, text: h.text.replace(/\n+/g, ' / ') }); } return { found, sums, missing, never }; }
  // Whatever else is asked: a warning that stands for somebody who could be meant is told before the model's line, word for word (`must`). Before a day or a sum that was worked out here only when the question itself names food, a medicine or the body: "When did Kiran last eat nuts?"
  const body = bodily(all), along = who.names.length || body || (oneself(all) && (q.do === 'ask_known' || (offers(q.said) && tastes(q.said)))) ? mustNot(c, q, who, 'handed', not) : undefined, before = (): Pick<Looked, 'must'> => (along?.warn.length && (body || (!found.length && !sums.length && offers(q.said)) || (found.length && !(q.do === 'ask_records' && sums.length))) ? { must: along.warn } : {});
  if (q.do === 'ask_words') {
    words(['said', 'note']); words(['known'], (r) => !isThing(r) || !r.always); if (!found.length) words(['record']);
    // A line came from a sentence that may name nothing: "Make it 1.2 lakh." It is part of what was said.
    for (const f of found.filter((x) => x.from === 'known').slice(0, 5)) for (const x of (c.s.find(f.id)?.from ?? [])) { const r = c.s.get(x.id), h = r && !out.has(x.id) && x.id !== not && !found.some((y) => y.id === x.id) ? hit(c, r) : undefined; if (h?.from === 'said' && (!given || (h.at >= a && h.at <= b))) found.push({ id: h.r.id, at: h.at, from: h.from, text: h.text.replace(/\n+/g, ' / '), ...by(h.r) }); }
  }
  else if (q.do === 'ask_known') {
    // What is about them, whatever its words are: most facts do not say the name again.
    for (const t of c.s.things('known')) if (who.people.has(t.about ?? '') && t.state !== 'dropped' && !t.sealed && !out.has(t.id)) { const h = hit(c, t); if (h) found.push({ id: t.id, at: h.at, from: 'known', text: textOf(h), ...by(t) }); }
    const had = new Set(found.map((f) => f.id)); words(['known', 'note'], (r) => !had.has(r.id));
    // Thirty go into an answer: what they must not have, then what fits the question, then the newest. By the day alone thirty small things would hide an allergy.
    const first = new Set(along?.ids ?? []), fit = new Set(q.what ? best(q.what, found.map((f) => ({ r: c.s.get(f.id)!, at: f.at, day: f.at, from: f.from, text: f.text, fold: fold(f.text), score: 0 }))).map((h) => h.r.id) : []), rank = (f: Found) => (first.has(f.id) ? 0 : fit.has(f.id) ? 1 : 2);
    if (found.length > 30) found.splice(0, found.length, ...found.sort((x, y) => rank(x) - rank(y) || (x.at + x.id < y.at + y.id ? 1 : -1)).slice(0, 30));
  }
  else {
    const lines = c.s.things('line').filter((t) => !t.with && t.state !== 'dropped' && t.name); if (q.took) { return { found, sums, missing, dose: doses(c, { ...q, took: q.took }, lines, not) }; }
    const m = pick(c.s, q.what, lines.filter((t) => t.line!.unit === 'dose')); if ('one' in m) { doseDays(c, m.one, sums); return { found, sums, missing, ...before() }; }
    if (debts(c, q, lines, sums)) return { found, sums, missing, ...before() };
    const p = pick(c.s, q.what || q.said, lines.filter((t) => t.line!.unit !== 'dose')), line = 'one' in p ? p.one : undefined, money = SPEND.test(all);
    if (line) ask = { of: line.line!.shape === 'sum' ? (line.line!.unit === 'count' ? 'count' : 'sum') : 'level', thing: line.id, per: line.line!.shape === 'sum' ? 'month' : 'week' };
    if (line && line.line!.kind !== 'spend') lineSums(c, line, { a, b: until, said, given }, sums, missing);
    else if (money || line) spendSums(c, goesBy(line?.id, 'spending') ? undefined : line, q, { a, b: until, said }, sums, found, row);
    else if (FREE.test(all) && given) { for (let d = a < c.today ? c.today : a; d <= b && sums.length < 7; d = addDays(d, 1)) sums.push({ value: strip(c, d).spoken.replace(/ free$/, ''), kind: 'a length of time', covers: `free on ${c.f.day(d, { long: true })}, outside sleep, work and what is planned` }); }
    else if (WAITED.test(all)) for (const t of noDay(c.s, c.w.me, c.today).filter((t) => t.made).sort((x, y) => (x.made! < y.made! ? -1 : 1)).slice(0, 3)) found.push({ id: t.id, at: livedOn(c.w, t.made!), from: 'record', text: `${t.name}. No day yet` });
    else {
      const coming = q.what && WHEN.test(all) && !PASSED.test(q.said) ? next(c, what, (r) => theirs(c, who, r)) : undefined, h = q.what && !coming ? last(c, q.what, (r) => theirs(c, who, r)) : undefined;
      if (coming) { sums.push({ value: spoken(c.f, coming.when.day, c.today), kind: 'a day', covers: nameOf(c.s, coming), of: [coming.id] }); found.push(row(coming)); }
      else if (h && WHEN.test(all)) { sums.push({ value: spoken(c.f, h.when.day, c.today), kind: 'a day', covers: `the last time: ${nameOf(c.s, h)}`, of: [h.id] }); found.push(row(h)); }
      else if (given && (OPEN.test(all) || !q.what)) for (const x of c.s.between(a, b).filter((x) => x.act === 'do' && x.state !== 'skipped' && nameOf(c.s, x) && !goesBy(c.s.find(x.thing)?.serves, 'sleep')).slice(0, 30)) found.push(row(x));
      else { words(['record', 'said', 'note', 'known']); for (const f of found.slice(0, 5)) { const t = c.s.find(f.id), d = t && isTask(t) ? nextDay(c, t)?.when.day ?? t.due?.day : undefined; if (d) f.text += `, ${spoken(c.f, d, c.today)}`; } }
    }
  }
  // Asked about them at large, also in what was said, or about the very thing: it is among what an answer is made of, whatever was cut.
  if (along?.warn.length && (q.do === 'ask_known' || (q.do === 'ask_words' && !stuff(q.what, who.names.join(' ')).length) || alike(stuff(`${q.said} ${q.what}`, who.names.join(' ')), along.warn.flatMap((w) => stuff(w, who.names.join(' ')))))) for (const id of along.ids) { const r = c.s.get(id); if (r && !found.some((f) => f.id === id)) found.push({ id, at: dayOf(c, r), from: isThing(r) ? r.role === 'known' ? 'known' : r.role === 'note' ? 'note' : 'record' : r.act === 'said' ? 'said' : 'record', text: isThing(r) ? called(c, r) : r.text ?? '' }); }
  // Thirty are shown and handed on. The oldest of the others make room, and never a warning.
  if (along?.warn.length && found.length > 30) { const keep = new Set(along.ids); let over = found.length - 30; found.sort((x, y) => (x.at + x.id < y.at + y.id ? -1 : 1)); found.splice(0, found.length, ...found.filter((f) => keep.has(f.id) || over-- <= 0)); }
  const two = doubts(c).find((d) => d.is !== 'whose' && d.all.some((t) => found.some((f) => f.id === t.id)))?.all;
  found.sort((x, y) => (x.at + x.id < y.at + y.id ? -1 : 1)); return { found, sums, missing, ...(ask ? { ask } : {}), ...(two ? { apart: two.map((t) => called(c, t)) } : {}), ...before() };
}
/** Who owes whom. About one person it is that person's or nothing: "How much does Arjun owe me?" is never answered with what Kiran owes. True: it was such a question. */
function debts(c: Ctx, q: Query, lines: Thing[], sums: Sum[]): boolean {
  if (!saysOwed(q.said)) return false; const people = c.s.things('person').filter((p) => p.id !== c.w.me), bare = terms([q.what, q.who?.name].filter(Boolean).join(' ')).filter((w) => !saysOwed(w) && !/^(?:how|much|money|who|what|me|i|do|does|to|still|all|everyone|everybody|anyone|anybody|paise?|kitn[aei]|total)$/.test(w)).join(' ');
  const p = q.who?.id ? c.s.find(q.who.id) : bare ? (() => { const x = pick(c.s, bare, people); return 'one' in x ? x.one : undefined; })() : undefined, all = lines.filter((t) => t.line!.kind === 'loan' && t.about && c.s.find(t.about)?.role === 'person');
  if (!p && bare && !q.who) return false; if (!p && q.who) return true;           // somebody nobody told me about: nothing is found, and nobody else is named
  for (const t of p ? all.filter((x) => x.about === p.id) : all) { const at = standing(c.s, t, c.today), who = c.s.find(t.about)!.name; if (at && (p || at.v)) sums.push({ value: c.f.money(Math.abs(at.v), t.line!.unit), kind: 'an amount', covers: at.v < 0 ? L.whatIOwe(who) : L.whatOwesMe(who), of: [t.id] }); }
  return !!p || sums.length > 0;
}
/** Did I take it? Every dose around the days that are asked about, and every mark, also one on a day when nothing was due. Nothing is concluded here: the words are in assistant/dose-asked.ts. */
function doses(c: Ctx, q: Query & { took: NonNullable<Query['took']> }, lines: Thing[], not?: Id): DoseSeen {
  const all = lines.filter((t) => t.line!.unit === 'dose'), line = (h: Happening) => all.find((t) => c.s.find(h.thing)?.serves === t.id || h.effects.some((e) => e.thing === t.id && h.state === 'done'));
  // A mark without an hour was made when it was said, and that tells two of them apart.
  const took = (h: Happening) => h.when.start ?? h.from?.map((x) => c.s.get(x.id)).map((r) => (r && !isThing(r) && r.act === 'said' ? r.when.start : undefined)).find(Boolean), of = (h: Happening): DoseSeen['doses'] => {
    if (h.act !== 'do') return []; const t = line(h), loose = !t && h.state === 'done' && !h.thing && !h.effects.length && !!h.text; if (!t && !loose) return []; const at = t && hourOf(c.s.find(h.thing), h);
    return [{ name: t ? t.name : h.text!, day: (at?.slice(0, 10) ?? h.when.day) as Day, state: h.state, ...(at ? { at } : {}), ...(h.state === 'done' && took(h) ? { took: took(h)! } : {}), ...(loose ? { loose: true as const } : {}) }];
  }, sorted = (x: DoseSeen['doses']) => x.sort((a, b) => ((a.at ?? a.took ?? a.day) < (b.at ?? b.took ?? b.day) ? -1 : 1));
  if (q.took.last) { const had = sorted(c.s.between(addDays(c.today, -400), addDays(c.today, 1)).filter((h) => h.state === 'done').flatMap(of)), last = had.filter((x, i) => !had.slice(i + 1).some((y) => sameDose(x.name, y.name))), from = last.map((x) => x.day).sort()[0]; return { doses: last, last: true, open: notRead(c, last.length === all.length && from ? from : addDays(c.today, -14), not) }; }
  const days = [...q.took.days].sort(); return { doses: sorted(c.s.between(addDays(days[0], -1), addDays(days.at(-1)!, 1)).flatMap(of)), open: notRead(c, days[0], not) };
}
/** What was said since that day, on any device, and was not read, was kept as words only, or waits for an answer to a question. Whether it speaks of a tablet is for the rules that read sentences (assistant/said-open.ts). */
function notRead(c: Ctx, since: Day, not?: Id): Unread[] {
  return c.s.between(since < c.today ? since : c.today, c.today).filter((h) => h.act === 'said' && h.id !== not && !!h.text && !!h.when.start && !outsider(c, h)).flatMap((h) => {
    const r = replyOf(h), at = h.when.start!.slice(11), day = h.when.day, text = h.text!; if (r?.state === 'asking') return [{ at, day, text, asked: 'open' as const }]; if (r?.state === 'kept' && !r.waits && r.of?.length) return [{ at, day, text, asked: 'left' as const }];   // it was asked about, and the answer was "Leave it" or "No"
    return !r || r.waits || r.state === 'reading' || (r.state === 'kept' && !r.change) || (r.deeds?.length && r.deeds.every((d) => d.do === 'words' || d.do === 'note')) ? [{ at, day, text }] : [];
  });
}
/** A medicine asked about on a day it is not due: when it was last marked, and when it is next due. */
function doseDays(c: Ctx, t: Thing, sums: Sum[]): void {
  const had = c.s.touching(t.id).filter((h) => h.state === 'done').map((h) => h.when.day).sort().at(-1), next = c.s.between(c.today, addDays(c.today, 40)).find((h) => h.state === 'planned' && c.s.find(h.thing)?.serves === t.id)?.when.day;
  if (had) sums.push({ value: spoken(c.f, had, c.today), kind: 'a day', covers: `the last time ${t.name} was marked as taken`, of: [t.id] }); if (next) sums.push({ value: spoken(c.f, next, c.today), kind: 'a day', covers: `when ${t.name} is next due`, of: [t.id] });
}
/** What a line's own figure is a figure of. A balance has the day it was read, a last reading its day, and the rest their stretch: none of them is simply "today". */
function asItStands(c: Ctx, t: Thing): string {
  const at = standing(c.s, t, c.today)!; switch (at.is) {
    case 'balance': return ofDay(c, at);
    case 'last': return L.readOn(spoken(c.f, at.day, c.today));
    case 'mean': return L.latelyIs;
    case 'best': return L.bestIs;
    case 'total': return L.monthIs;
  }
}
interface Over { a: Day; b: Day; said: string; given?: boolean }
/** A line over a stretch, by the line's own way of adding up. Days without data are named and never counted as nothing. */
function lineSums(c: Ctx, t: Thing, o: Over, sums: Sum[], missing: string[]): void {
  const u = t.line!.unit, held = ['account', 'loan', 'fund'].includes(t.line!.kind ?? ''), kind = isMoney(u) ? 'an amount' as const : u === 'min' ? 'a length of time' as const : u === 'count' ? 'a count' as const : 'a reading' as const;
  const now = standingText(c, t); if (now && (!o.given || held)) sums.push({ value: now, kind, covers: `${t.name}, ${asItStands(c, t)}`, of: [t.id] });
  if (t.target) sums.push({ value: `${c.f.amount(t.target.value, u)} by ${spoken(c.f, t.target.by, c.today)}`, kind: 'a reading', covers: `the target of ${t.name}`, of: [t.id] });
  if (held || !o.given) return;
  const ps = history(c.s, t, 'day', o.a, o.b), vs = ps.filter((p) => p.v !== null).map((p) => p.v!); if (o.b > c.today || o.a > c.today) return;
  if (vs.length) {
    const v = t.line!.shape === 'sum' ? vs.reduce((x, y) => x + y, 0) : t.line!.shape === 'max' ? Math.max(...vs) : t.line!.shape === 'level' ? vs.at(-1)! : Math.round(vs.reduce((x, y) => x + y, 0) / vs.length);
    sums.push({ value: c.f.amount(v, u), kind, covers: `${t.name}, ${o.said}${t.line!.shape === 'mean' && vs.length > 1 ? `, on average over ${vs.length} days with a reading` : t.line!.shape === 'max' ? ', the best' : ''}`, of: [t.id] });
  }
  if (t.line!.shape !== 'sum' && t.line!.shape !== 'max') for (const p of ps.filter((p) => p.v === null).slice(0, 7)) missing.push(spoken(c.f, p.day, c.today));
}
function spendSums(c: Ctx, kind: Thing | undefined, q: Query, o: Over, sums: Sum[], found: Found[], row: (h: Happening) => Found): void {
  const s = spending(c.s, o.a, o.b), one = kind && s.by.find((x) => x.t.id === kind.id);
  if (kind && kind.line!.unit !== s.unit) { lineSums(c, kind, o, sums, []); return; }
  if (kind) { if (one) sums.push({ value: c.f.money(one.v, one.t.line!.unit), kind: 'an amount', covers: `spent on ${kind.name.toLowerCase()}, ${o.said}`, of: [kind.id] }); }
  else if (q.what && !/^(money|total|all|everything|this|in all)?$/i.test(q.what.replace(SPEND, '').trim())) {                        // a shop or a person, by name
    const hs = c.s.between(o.a, o.b).filter((h) => h.state === 'done' && h.effects.some((e) => e.kind === 'moves')), byName = new Set(search(c, q.what, { from: ['record'] }).map((h) => h.r.id)), of = hs.filter((h) => byName.has(h.id) || (!!q.who?.id && h.about === q.who.id)), units = new Map<string, number>();
    for (const h of of) for (const e of h.effects) if (e.kind === 'moves' && c.s.find(e.thing)?.line?.kind === 'spend') units.set(e.unit!, (units.get(e.unit!) ?? 0) + e.n!);
    for (const [u, n] of units) sums.push({ value: c.f.money(n, u), kind: 'an amount', covers: `${q.what}, ${o.said}` }); if (of.length) sums.push({ value: String(of.length), kind: 'a count', covers: `entries that make it up` }); found.push(...of.slice(-10).map(row)); return;
  } else if (s.total !== null) { sums.push({ value: c.f.money(s.total, s.by[0].t.line!.unit), kind: 'an amount', covers: `spent in all, ${o.said}` }); for (const x of s.by.slice(0, 3)) sums.push({ value: c.f.money(x.v, x.t.line!.unit), kind: 'an amount', covers: `of that, ${x.t.name.toLowerCase()}`, of: [x.t.id] }); }
  for (const [u, n] of s.other) if (!kind) sums.push({ value: c.f.money(n, u), kind: 'an amount', covers: `spent in ${u}, ${o.said}, not in the total` });
}
/** The last time something was done, by the name of the thing or by its own words. */
const last = (c: Ctx, words: string, fits: (r: Rec) => boolean): Happening | undefined => {
  const p = pick(c.s, words), hs = 'one' in p && fits(p.one) ? c.s.touching(p.one.id).filter((h) => h.state === 'done' && h.act === 'do') : []; if (hs.length) return hs.sort((x, y) => ((x.when.start ?? x.when.day) < (y.when.start ?? y.when.day) ? -1 : 1)).at(-1);
  const done = best(words, search(c, words, { from: ['record'] })).map((h) => h.r).filter((r): r is Happening => !isThing(r) && r.act === 'do' && r.state === 'done' && fits(r)); return done.sort((x, y) => (x.when.day < y.when.day ? -1 : 1)).at(-1);
};
/** "When is Amma's birthday?" asks for a day that comes, if there is one. */
const PASSED = /\b(was|were|did|last|ago|since|have|has|had|tha|thi|kiya|gaya)\b/i;
const next = (c: Ctx, words: string, fits: (r: Rec) => boolean): Happening | undefined => {
  const all = best(words, search(c, words, { from: ['record'] })).map((h) => h.r).filter(fits).flatMap((r) => (isThing(r) ? (isTask(r) || r.role === 'rhythm') && r.state !== 'done' && r.state !== 'dropped' ? [nextDay(c, r)] : [] : r.act === 'do' && r.state === 'planned' ? [r] : [])).filter((h) => !!h && h.when.day >= c.today) as Happening[];
  return all.sort((x, y) => ((x.when.start ?? x.when.day) < (y.when.start ?? y.when.day) ? -1 : 1))[0];
};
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
  if (among === 'known') return choose(s.things().filter((t) => (t.role === 'known' || t.role === 'note') && t.state !== 'dropped' && !t.sealed)).map((t) => ({ id: t.id, name: t.name }));
  if (among === 'entry') {
    const hs = s.between(addDays(c.today, -60), c.today).filter((h) => h.act === 'do' && h.state === 'done' && nameOf(s, h)).reverse(); return choose(hs.map((h) => asThing(h.id, nameOf(s, h)))).slice(0, 5).map((t) => ({ id: t.id, name: t.name, ...note((s.get(t.id) as Happening | undefined)?.when.day) }));
  }
  const things = s.things().filter((t) => (isTask(t) || t.role === 'rhythm' || t.role === 'goal' || t.role === 'project') && t.state !== 'done' && t.state !== 'dropped' && !goesBy(t.serves, 'sleep'));
  // A plan with words of its own, or a meeting from a calendar, is meant by name as well.
  const loose = s.between(c.today, addDays(c.today, 30)).filter((h) => h.act === 'do' && h.state === 'planned' && !h.thing && h.text), day = (id: Id) => { const t = s.find(id), h = t ? nextDay(c, t) : loose.find((x) => x.id === id); return h?.when.day; };
  return choose([...things, ...loose.map((h) => asThing(h.id, h.text!))]).map((t) => ({ id: t.id, name: t.name, ...note(day(t.id)) }));
}
