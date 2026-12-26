// A question about the records: what was said, spent, taken or read in a stretch of days. Fetched when one is asked (turns.ts), because most openings ask none.
import { addDays, type Day, dow, fold, type Happening, history, type Id, isMoney, isTask, isThing, noDay, nextBucket, pick, type Rec, sameDose, spending, standing, terms, type Thing, goesBy, livedOn } from '@vidura/core';
import type { DoseSeen, Found, Looked, Query, Sum, Unread } from '@vidura/assistant';
import { saysOwed } from '@vidura/assistant/owing';
import { ofDay } from './answers/drawing.ts';
import { cameTo, inCalendar, nameOf, nextDay, outsider, strip } from './answers/rows.ts';
import { replyOf } from './reply.ts';
import { standingText } from './answers/standing.ts';
import { spoken, } from './format.ts';
import { L } from './lines.ts';
import { hourOf } from './doses.ts';
import type { Ctx } from './views/types.ts';
import { best, dayOf, type Hit, hit, notFor, search } from './look.ts';
import { near as alike, bodily, oneself, stuff } from './warning.ts';
import { mustNot, offers, tastes } from './must-not.ts';
import { doubts } from './apart.ts';
import { askedAbout, called, others, theirs } from './called.ts';
import { asTitle } from './commands.ts';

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
  if (q.spent) return { found: q.spent.length ? [] : sumNotes(c, q.said, a, until, out, given, not), sums: q.spent.flatMap((p) => spentOn(c, p)), missing };
  const words = (from: Found['from'][], fits: (r: Rec) => boolean = () => true) => { for (const h of best(what || q.said, search(c, what || q.said, { from, ...(not ? { not } : {}) })).filter((x) => !out.has(x.r.id) && fits(x.r) && !others(c, who, x.r)).filter((x) => !given || (x.at >= a && x.at <= b)).slice(0, 30)) found.push({ id: h.r.id, at: h.at, from: h.from, text: textOf(h), ...by(h.r), ...event(h.r) }); };
  /** An event's name was written by somebody else, perhaps. It is shown here, and a model never hears it (#140). */
  const event = (r: Rec): { theirs?: string } => (!isThing(r) && inCalendar(r) && nameOf(c.s, r) ? { theirs: nameOf(c.s, r) } : {});
  /** A fact is never told without the name of whom it is about. */
  /** The name of a note is the beginning of its words, cut off when they are long, and with a large letter. It is not said twice: half of a row of words would no longer be seen as one. */
  const once = (s: string): string => { const [first, ...rest] = s.split('\n'), all = rest.join('\n').trim(); return (first.endsWith('…') ? all.toLowerCase().startsWith(first.slice(0, -1).trim().toLowerCase()) : asTitle(all.split('\n')[0].trim(), first)) ? all : s; };
  const textOf = (h: Hit): string => { const t = h.r; return isThing(t) && t.role === 'known' ? called(c, t) + (t.text && fold(t.text) !== fold(t.name) ? ` / ${t.text.replace(/\n+/g, ' / ')}` : '') : once(h.text).replace(/\n+/g, ' / '); };
  const by = (r: Rec): Pick<Found, 'by'> => { const o = outsider(c, r); return o ? { by: o.who ? `from ${o.who}` : 'shared with them' } : {}; };
  const row = (h: Happening): Found => ({ id: h.id, at: h.when.day, from: 'record', text: [h.when.start && c.f.clock(h.when.start), nameOf(c.s, h), h.state === 'done' && cameTo(c, h)].filter(Boolean).join(', '), ...event(h) });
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
      if (coming) { sums.push({ value: spoken(c.f, coming.when.day, c.today), kind: 'a day', covers: nameOf(c.s, coming), of: [coming.id], ...event(coming) }); found.push(row(coming)); }
      else if (h && WHEN.test(all)) { sums.push({ value: spoken(c.f, h.when.day, c.today), kind: 'a day', covers: `the last time: ${nameOf(c.s, h)}`, of: [h.id], ...event(h) }); found.push(row(h)); }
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
/** What was told for a plan, each currency by itself: two are never added up (packages/core/src/resting.ts). */
function spentOn(c: Ctx, p: { id: Id; name: string }): Sum[] {
  const by = new Map<string, number>(); for (const h of c.s.touching(p.id)) if (h.state === 'done') for (const e of h.effects) if (e.thing === p.id && e.kind === 'serves' && isMoney(e.unit)) by.set(e.unit, (by.get(e.unit) ?? 0) + e.n!);
  return [...by].map(([unit, n]) => ({ value: c.f.money(n, unit), kind: 'an amount', covers: p.name, of: [p.id] }));
}
/** The notes with a figure in them that a question for a sum may be about: those that share a word with it, and where it names nothing, those of its days. Which of them is money, nobody claims. */
const NAMES_NOTHING = /^(?:spen[dt]|spending|cost|costs|paid|pay|money|expenses?|budget|balance|bank|account|owes?|owed|owing|still|total|far|altogether|this|month|months|week|year|today|yesterday|january|february|march|april|may|june|july|august|september|october|november|december|kharch\p{L}*|paisa|paise|kitn\p{L}|mahine|mahina|hafte|aaj|kal|\p{N}+)$/u;
function sumNotes(c: Ctx, said: string, a: Day, b: Day, out: Set<Id>, given: boolean, not?: Id): Found[] {
  const of = terms(said).filter((w) => w.length > 2 && !NAMES_NOTHING.test(w)).map(fold), has = (t: Thing) => { const own = terms(t.text ?? t.name).map(fold); return of.some((w) => own.some((o) => o === w || (w.length > 4 && o.length > 4 && (o.startsWith(w) || w.startsWith(o))))); };
  // A payment from before stands on its own page, with its sum. One that belongs to a plan is told with the plan.
  const old = !of.length ? [] : [...c.s.haps()].filter((h) => h.act === 'do' && h.state === 'done' && !h.gone && !h.sealed && !out.has(h.id) && h.effects.some((e) => e.kind === 'moves' && isMoney(e.unit)) && !h.effects.some((e) => e.kind === 'serves') && has({ name: nameOf(c.s, h) } as Thing) && (!given || (h.when.day >= a && h.when.day <= b))).sort((x, y) => (x.when.day < y.when.day ? 1 : -1)).slice(0, 30).map((h) => ({ id: h.id, at: h.when.day, from: 'record' as const, text: nameOf(c.s, h) }));
  return [...old, ...c.s.things('note').filter((t) => !t.gone && !t.sealed && !t.with && !out.has(t.id) && t.id !== not && t.state !== 'dropped' && /\p{N}/u.test(t.text ?? t.name) && (!of.length || has(t)) && ((of.length && !given) || (dayOf(c, t) >= a && dayOf(c, t) <= b))).slice(0, 30).map((t) => ({ id: t.id, at: dayOf(c, t), from: 'note' as const, text: t.text ?? t.name }))];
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
    const r = replyOf(h), at = h.when.start!.slice(11), day = h.when.day, text = h.text!; if (r?.state === 'asking') return [{ at, day, text, asked: 'open' as const }]; if (r?.beside && r.state === 'done') return [{ at, day, text, asked: 'left' as const }]; if (r?.state === 'kept' && !r.waits && r.of?.length) return [{ at, day, text, asked: 'left' as const }];   // it was asked about, and the answer was "Leave it" or "No"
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
  if (t.target) sums.push({ value: `${c.f.amount(t.target.value, u, { decimals: t.decimals })} by ${spoken(c.f, t.target.by, c.today)}`, kind: 'a reading', covers: `the target of ${t.name}`, of: [t.id] });
  if (held || !o.given) return;
  const ps = history(c.s, t, 'day', o.a, o.b), vs = ps.filter((p) => p.v !== null).map((p) => p.v!); if (o.b > c.today || o.a > c.today) return;
  if (vs.length) {
    const v = t.line!.shape === 'sum' ? vs.reduce((x, y) => x + y, 0) : t.line!.shape === 'max' ? Math.max(...vs) : t.line!.shape === 'level' ? vs.at(-1)! : Math.round(vs.reduce((x, y) => x + y, 0) / vs.length);
    sums.push({ value: c.f.amount(v, u, { decimals: t.decimals }), kind, covers: `${t.name}, ${o.said}${t.line!.shape === 'mean' && vs.length > 1 ? `, on average over ${vs.length} days with a reading` : t.line!.shape === 'max' ? ', the best' : ''}`, of: [t.id] });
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
