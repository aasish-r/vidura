// A question about the records: what was said, spent, taken or read in a stretch of days. Fetched when one is asked (turns.ts), because most openings ask none.
import { addDays, type Day, dow, fold, type Happening, history, type Id, isMoney, isTask, isThing, nameThen, noDay, nextBucket, pick, type Rec, sameDose, spending, standing, stoodAs, terms, type Thing, goesBy, livedOn, memories, keptForThem, DIARY, isDiary, tagKey } from '@vidura/core';
import type { DoseSeen, Found, Looked, Query, Sum, Unread } from '@vidura/assistant';
import { spentOn } from './answers/paid.ts';
import { saysOwed } from '@vidura/assistant/owing';
import { ofDay } from './answers/drawing.ts';
import { cameTo, inCalendar, nameOf, nextDay, outsider } from './answers/rows.ts';
import { replyOf } from './reply.ts';
import { standingText } from './answers/standing.ts';
import { spoken, } from './format.ts';
import { L } from './lines.ts';
import { hourOf } from './doses.ts';
import type { Ctx } from './views/types.ts';
import { asWords, best, dayOf, type Hit, hit, notFor, search } from './look.ts';
import { near as alike, bodily, oneself, stuff } from './warning.ts';
import { mustNot, offers, tastes } from './must-not.ts';
import { doubts } from './apart.ts';
import { fitsTo } from './own-days.ts';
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
/** Asked for an hour or a day, without the word "when". */
const HOUR = /\b(?:what time|(?:what|which) day|kitne baje|kis din)\b|eppudu|कब|ఎప్పుడు/i;
/** A word for all that stands on a day, and no thing by its name. */
const WHOLE = /^(?:(?:my|the|any|all) )*(?:plans?|day|week|calendar|schedule|agenda|meetings?|appointments?|events?|tasks?|things?(?: to do)?|anything|something|due|deadlines?|commitments?)$/i;
const SPEND = /\b(spen[dt]|spending|kharch\w*|paid|cost|expenses?)\b/i, WHEN = /\b(when|last time|how long (ago|since)|kab)\b/i, FREE = /\b(free|khali|space|gap)\b/i, WAITED = /\b(waited|waiting|longest|oldest|pending|forgotten)\b/i, OPEN = /\b(have|on|plan(ned)?|happening|coming|due|kya hai)\b/i;

/** `not`: the sentence that asks. */
export function look(c: Ctx, q: Query, not?: Id): Looked & { ask?: Thing['ask'] } {
  let ask: Thing['ask'], noSuch = false; const out = notFor(c, q.said), found: Found[] = [], sums: Sum[] = [], missing: string[] = [], { a, b, said, given } = stretch(c, q), what = [q.what, q.who?.name].filter(Boolean).join(' '), who = askedAbout(c, q), all = `${q.said} ${q.what}`, until = b < c.today ? b : c.today;
  if (q.spent) return { found: [], sums: q.spent.flatMap((p) => spentOn(c, p)), missing };
  // A figure of the body is somebody's: "What was Arjun's haemoglobin?" is never answered with their own, nor with the line that holds it.
  const far = !!q.who && q.who.id !== c.w.me, ofBody = (t: Thing): boolean => t.page === 'body' && t.role === 'line', mine = (r: Rec): boolean => far && isThing(r) && ofBody(r) && !theirs(c, who, r);
  const words = (from: Found['from'][], fits: (r: Rec) => boolean = () => true) => { for (const h of best(what || q.said, search(c, what || q.said, { from, ...(not ? { not } : {}) })).filter((x) => !out.has(x.r.id) && fits(x.r) && !mine(x.r) && !others(c, who, x.r)).filter((x) => !given || (x.at >= a && x.at <= b)).slice(0, 30)) found.push({ id: h.r.id, at: h.at, from: h.from, text: textOf(h), ...by(h.r), ...event(h.r) }); };
  /** An event's name was written by somebody else, perhaps. It is shown here, and a model never hears it (#140). */
  const event = (r: Rec): { theirs?: string } => (!isThing(r) && inCalendar(r) && nameOf(c.s, r) ? { theirs: nameOf(c.s, r) } : {});
  /** A fact is never told without the name of whom it is about. */
  /** The name of a note is the beginning of its words, cut off when they are long, and with a large letter. It is not said twice: half of a row of words would no longer be seen as one. */
  const once = (s: string): string => { const [first, ...rest] = s.split('\n'), all = rest.join('\n').trim(); return (first.endsWith('…') ? all.toLowerCase().startsWith(first.slice(0, -1).trim().toLowerCase()) : asTitle(all.split('\n')[0].trim(), first)) ? all : s; };
  const textOf = (h: Hit): string => { const t = h.r; return keptForThem(t) ? called(c, t) + (t.text && fold(t.text) !== fold(t.name) ? ` / ${t.text.replace(/\n+/g, ' / ')}` : '') : once(h.text).replace(/\n+/g, ' / '); };
  const by = (r: Rec): Pick<Found, 'by'> => { const o = outsider(c, r); return o ? { by: o.who ? `from ${o.who}` : 'shared with them' } : {}; };
  const row = (h: Happening): Found => ({ id: h.id, at: h.when.day, from: 'record', text: [h.when.start && c.f.clock(h.when.start), nameOf(c.s, h), h.state === 'done' && cameTo(c, h)].filter(Boolean).join(', '), ...event(h) });
  // What somebody must not have is worked out before anything else, and answered with nothing beside it.
  const never = q.took ? undefined : mustNot(c, q, who, undefined, not);
  if (never) { for (const id of never.ids) { const r = c.s.get(id), h = r && keptForThem(r) ? { at: dayOf(c, r), from: 'known' as const, text: called(c, r) } : r && (hit(c, r) ?? { at: dayOf(c, r), from: 'record' as const, text: isThing(r) ? r.name : r.text ?? '' }); if (r && h) found.push({ id, at: h.at, from: h.from, text: h.text.replace(/\n+/g, ' / ') }); } return { found, sums, missing, never }; }
  // Whatever else is asked: a warning that stands for somebody who could be meant is told before the model's line, word for word (`must`). Before a day or a sum that was worked out here only when the question itself names food, a medicine or the body: "When did Kiran last eat nuts?"
  const body = bodily(all), along = who.names.length || body || (oneself(all) && (q.do === 'ask_known' || (offers(q.said) && tastes(q.said)))) ? mustNot(c, q, who, 'handed', not) : undefined, before = (): Pick<Looked, 'must'> => (along?.warn.length && (body || (!found.length && !sums.length && offers(q.said)) || (found.length && !(q.do === 'ask_records' && sums.length))) ? { must: along.warn } : {});
  // Their diary: the notes that have the tag, and of the time before there were any what they said and nothing else came of. The newest thirty, where no days were said.
  if (q.do === 'ask_words' && q.about === 'diary' && (!q.what || tagKey(q.what) === tagKey(DIARY))) {
    const notes = c.s.things('note').filter((t) => isDiary(t) && !t.with), all = [...notes, ...c.s.haps()].filter((r) => r.id !== not && !out.has(r.id) && (isThing(r) || (r.by === c.w.me && !r.with && asWords(r) && !c.s.witnessedBy(r.id).length))).flatMap((r) => hit(c, r) ?? []).filter((h) => (h.from === 'said' || h.from === 'note') && (!given || (h.at >= a && h.at <= b)));
    found.push(...all.sort((x, y) => (x.at + x.r.id < y.at + y.r.id ? 1 : -1)).slice(0, 30).map((h) => ({ id: h.r.id, at: h.at, from: h.from, text: textOf(h) })));
  }
  else if (q.do === 'ask_words') {
    words(['said', 'note']); words(['known'], (r) => !isThing(r) || !r.always); if (!found.length) words(['record']);
    // A line came from a sentence that may name nothing: "Make it 1.2 lakh." It is part of what was said.
    for (const f of found.filter((x) => x.from === 'known').slice(0, 5)) for (const x of (c.s.find(f.id)?.from ?? [])) { const r = c.s.get(x.id), h = r && !out.has(x.id) && x.id !== not && !found.some((y) => y.id === x.id) ? hit(c, r) : undefined; if (h?.from === 'said' && (!given || (h.at >= a && h.at <= b))) found.push({ id: h.r.id, at: h.at, from: h.from, text: h.text.replace(/\n+/g, ' / '), ...by(h.r) }); }
  }
  else if (q.do === 'ask_known') {
    // What is about them, whatever its words are: most facts do not say the name again.
    for (const t of memories(c.s)) if (who.people.has(t.about ?? '') && t.state !== 'dropped' && !out.has(t.id)) { const h = hit(c, t); if (h) found.push({ id: t.id, at: h.at, from: 'known', text: textOf(h), ...by(t) }); }
    const had = new Set(found.map((f) => f.id)); words(['known', 'note'], (r) => !had.has(r.id));
    // Thirty go into an answer: what they must not have, then what fits the question, then the newest. By the day alone thirty small things would hide an allergy.
    const first = new Set(along?.ids ?? []), fit = new Set(q.what ? best(q.what, found.map((f) => ({ r: c.s.get(f.id)!, at: f.at, day: f.at, from: f.from, text: f.text, fold: fold(f.text), score: 0 }))).map((h) => h.r.id) : []), rank = (f: Found) => (first.has(f.id) ? 0 : fit.has(f.id) ? 1 : 2);
    if (found.length > 30) found.splice(0, found.length, ...found.sort((x, y) => rank(x) - rank(y) || (x.at + x.id < y.at + y.id ? 1 : -1)).slice(0, 30));
  }
  else {
    const lines = c.s.things('line').filter((t) => !t.with && t.state !== 'dropped' && t.name); if (q.took) { return { found, sums, missing, dose: doses(c, { ...q, took: q.took }, lines, not) }; }
    const m = pick(c.s, q.what, lines.filter((t) => t.line!.unit === 'dose')); if ('one' in m) { doseDays(c, m.one, sums); return { found, sums, missing, ...before() }; }
    if (q.about === 'came') { cameIn(c, q, { a, b: until, said, given }, sums, found, row); return { found, sums, missing, ...before() }; }
    if (debts(c, q, lines, sums)) return { found, sums, missing, ...before() };
    const plain = lines.filter((t) => t.line!.unit !== 'dose'), own = plain.filter((t) => !mine(t) && (far || !ofBody(t) || !t.about || t.about === c.w.me)), first = pick(c.s, q.what || q.said, own), p = far || 'one' in first ? first : pick(c.s, q.what || q.said, plain), line = 'one' in p ? p.one : undefined, money = q.about ? q.about === 'spent' : SPEND.test(all), asksWhen = q.about ? q.about === 'when' || q.about === 'last' : WHEN.test(all), passed = q.about ? q.about === 'last' : PASSED.test(q.said), free = q.about ? q.about === 'free' : FREE.test(all);
    if (line) ask = { of: line.line!.shape === 'sum' ? (line.line!.unit === 'count' ? 'count' : 'sum') : 'level', thing: line.id, per: line.line!.shape === 'sum' ? 'month' : 'week' };
    if (line && line.line!.kind !== 'spend') lineSums(c, line, { a, b: until, said, given }, sums, missing);
    else if (money || line) spendSums(c, goesBy(line?.id, 'spending') ? undefined : line, q, { a, b: until, said }, sums, found, row);
    // Whole days that are not over are told whole, from the page of the day, and no hour is called free that nobody can know of (own-days.ts, #153).
    // The next time of one thing is told from the days as well: the day on which something was written down is not the day on which it is.
    else if (q.about === 'when' && q.what && best(what || q.what, search(c, what || q.what, { from: ['record'] })).some((x) => theirs(c, who, x.r))) return { found, sums, missing, plan: { ask: 'when', what: q.who?.name && !fold(q.what).includes(fold(q.who.name)) ? `${q.what} with ${q.who.name}` : q.what, from: given ? a : c.today, to: given ? b : c.today, ...(given ? { named: true as const } : {}) } };
    else if (given && b >= c.today && (q.about ? ['free', 'day', 'due'].includes(q.about) : free || !q.what || WHOLE.test(q.what))) return { found, sums, missing, plan: { ask: free ? 'free' : (q.about ? q.about === 'due' : /\bdue\b/i.test(all)) ? 'due' : 'day', from: a < c.today ? c.today : a, to: b, ...(b > a ? { week: true as const } : {}) } };
    else if (!q.about && WAITED.test(all)) for (const t of noDay(c.s, c.w.me, c.today).filter((t) => t.made).sort((x, y) => (x.made! < y.made! ? -1 : 1)).slice(0, 3)) found.push({ id: t.id, at: livedOn(c.w, t.made!), from: 'record', text: `${t.name}. No day yet` });
    else {
      // "When is the call with Kiran?" asks for that call. One with Asha has a word in common, and its day would be an untrue answer (#153).
      const asked = what && (asksWhen || (!q.about && HOUR.test(q.said))) ? fitsTo(what) : undefined, is = (r: Rec): boolean => theirs(c, who, r) && (!asked || asked([isThing(r) ? r.name : nameOf(c.s, r), isThing(r) ? c.s.find(r.about)?.name : ''].filter(Boolean).join(' ')));
      const coming = q.what && asksWhen && !passed ? next(c, what, is) : undefined, h = q.what && !coming ? last(c, q.what, (r) => is(r)) : undefined;
      if (coming) { sums.push({ value: spoken(c.f, coming.when.day, c.today), kind: 'a day', covers: nameOf(c.s, coming), of: [coming.id], ...event(coming) }); found.push(row(coming)); }
      else if (h && asksWhen) { sums.push({ value: spoken(c.f, h.when.day, c.today), kind: 'a day', covers: `the last time: ${nameOf(c.s, h)}`, of: [h.id], ...event(h) }); found.push(row(h)); }
      else if (given && ((q.about ? q.about === 'day' : OPEN.test(all)) || !q.what)) for (const x of c.s.between(a, b).filter((x) => x.act === 'do' && x.state !== 'skipped' && nameOf(c.s, x) && !goesBy(c.s.find(x.thing)?.serves, 'sleep')).slice(0, 30)) found.push(row(x));
      else {
        // Only what has the whole name is handed on as an entry or as said. A note or a fact may know the day in other words.
        words(['record', 'said', 'note', 'known'], asked ? (r) => (isThing(r) ? r.role === 'note' : false) || (asked(isThing(r) ? [r.name, c.s.find(r.about)?.name].filter(Boolean).join(' ') : r.act === 'said' ? r.text ?? '' : nameOf(c.s, r))) : undefined); noSuch = !!asked && !passed && !found.some((f) => { const r = c.s.get(f.id); return !!r && asked(isThing(r) ? [r.name, r.text].filter(Boolean).join(' ') : r.act === 'said' ? r.text ?? '' : nameOf(c.s, r)); });
        for (const f of found.slice(0, 5)) { const t = c.s.find(f.id), d = t && isTask(t) ? nextDay(c, t)?.when.day ?? t.due?.day : undefined; if (d) f.text += `, ${spoken(c.f, d, c.today)}`; } }
    }
  }
  // Asked about them at large, also in what was said, or about the very thing: it is among what an answer is made of, whatever was cut.
  if (along?.warn.length && (q.do === 'ask_known' || (q.do === 'ask_words' && !stuff(q.what, who.names.join(' ')).length) || alike(stuff(`${q.said} ${q.what}`, who.names.join(' ')), along.warn.flatMap((w) => stuff(w, who.names.join(' ')))))) for (const id of along.ids) { const r = c.s.get(id); if (r && !found.some((f) => f.id === id)) found.push({ id, at: dayOf(c, r), from: isThing(r) ? keptForThem(r) ? 'known' : r.role === 'note' ? 'note' : 'record' : r.act === 'said' ? 'said' : 'record', text: isThing(r) ? called(c, r) : r.text ?? '' }); }
  // Thirty are shown and handed on. The oldest of the others make room, and never a warning.
  if (along?.warn.length && found.length > 30) { const keep = new Set(along.ids); let over = found.length - 30; found.sort((x, y) => (x.at + x.id < y.at + y.id ? -1 : 1)); found.splice(0, found.length, ...found.filter((f) => keep.has(f.id) || over-- <= 0)); }
  const two = doubts(c).find((d) => d.is !== 'whose' && d.all.some((t) => found.some((f) => f.id === t.id)))?.all;
  found.sort((x, y) => (x.at + x.id < y.at + y.id ? -1 : 1)); return { found, sums, missing, ...(noSuch ? { noSuch: true as const } : {}), ...(ask ? { ask } : {}), ...(two ? { apart: two.map((t) => called(c, t)) } : {}), ...before() };
}
/** Who owes whom. About one person it is that person's or nothing: "How much does Arjun owe me?" is never answered with what Kiran owes. "Who has not paid me?" comes as `owes me`, and names nobody whom they owe. True: it was such a question. */
function debts(c: Ctx, q: Query, lines: Thing[], sums: Sum[]): boolean {
  const mine = q.what === 'owes me'; if (q.about ? q.about !== 'owed' : !mine && !saysOwed(q.said)) return false; const people = c.s.things('person').filter((p) => p.id !== c.w.me), bare = terms([q.what, q.who?.name].filter(Boolean).join(' ')).filter((w) => !saysOwed(w) && !/^(?:how|much|money|who|what|me|i|do|does|to|still|all|everyone|everybody|anyone|anybody|paise?|kitn[aei]|total)$/.test(w)).join(' ');
  const p = q.who?.id ? c.s.find(q.who.id) : bare ? (() => { const x = pick(c.s, bare, people); return 'one' in x ? x.one : undefined; })() : undefined, all = lines.filter((t) => t.line!.kind === 'loan' && t.about && c.s.find(t.about)?.role === 'person');
  if (!p && bare && !q.who) return false; if (!p && q.who) return true;           // somebody nobody told me about: nothing is found, and nobody else is named
  for (const t of p ? all.filter((x) => x.about === p.id) : all) { const at = standing(c.s, t, c.today), who = c.s.find(t.about)!.name; if (at && (at.v || (p && !q.about)) && (!mine || at.v > 0)) sums.push({ value: c.f.money(Math.abs(at.v), t.line!.unit), kind: 'an amount', covers: at.v < 0 ? L.whatIOwe(who) : L.whatOwesMe(who), of: [t.id] }); }
  return !!p || !!q.about || sums.length > 0;
}
/** "How much has Priya paid me altogether?" What came in, from one person or for one thing, also what somebody gave back. With no days named it is all there is. */
function cameIn(c: Ctx, q: Query, o: Over, sums: Sum[], found: Found[], row: (h: Happening) => Found): void {
  const who = q.who ? c.s.find(q.who.id) : undefined; if (q.who && !who) return;           // somebody nobody told me about
  const named = q.what && !who ? new Set(search(c, q.what, { from: ['record'] }).map((h) => h.r.id)) : undefined, hs = c.s.between(o.given ? o.a : '0000-01-01' as Day, o.b).filter((h) => h.act === 'do' && h.state === 'done' && (!named || named.has(h.id)) && (!who || h.about === who.id || h.effects.some((e) => c.s.find(e.thing)?.about === who.id)));
  const units = new Map<string, number>(), of: Happening[] = []; for (const h of hs) { let had = false; for (const e of h.effects) { const l = c.s.find(e.thing)?.line; if (e.kind === 'moves' && e.n! < 0 && (l?.kind === 'income' || l?.kind === 'loan')) { units.set(e.unit!, (units.get(e.unit!) ?? 0) + Math.abs(e.n!)); had = true; } } if (had) of.push(h); }
  for (const [u, n] of units) sums.push({ value: c.f.money(n, u), kind: 'an amount', covers: `${L.cameFrom(who?.name ?? q.what)}${o.given ? `, ${o.said}` : ''}` }); if (of.length > 1) sums.push({ value: String(of.length), kind: 'a count', covers: 'entries that make it up' }); found.push(...of.slice(-10).map(row));
}
/** Did I take it? Every dose around the days that are asked about, and every mark, also one on a day when nothing was due. Nothing is concluded here: the words are in assistant/road-answers.ts. */
function doses(c: Ctx, q: Query & { took: NonNullable<Query['took']> }, lines: Thing[], not?: Id): DoseSeen {
  const all = lines.filter((t) => t.line!.unit === 'dose'), line = (h: Happening) => all.find((t) => c.s.find(h.thing)?.serves === t.id || h.effects.some((e) => e.thing === t.id && h.state === 'done'));
  // A mark without an hour was made when it was said, and that tells two of them apart.
  const took = (h: Happening) => h.when.start ?? h.from?.map((x) => c.s.get(x.id)).map((r) => (r && !isThing(r) && r.act === 'said' ? r.when.start : undefined)).find(Boolean), of = (h: Happening): DoseSeen['doses'] => {
    if (h.act !== 'do') return []; const t = line(h), loose = !t && h.state === 'done' && !h.thing && !h.effects.length && !!h.text; if (!t && !loose) return []; const at = t && hourOf(stoodAs(c.s, h), h), was = t && nameThen(c.s, h);
    return [{ name: t ? t.name : h.text!, ...(t && was && !sameDose(was, t.name) ? { was } : {}), day: (at?.slice(0, 10) ?? h.when.day) as Day, state: h.state, ...(at ? { at } : {}), ...(h.state === 'done' && took(h) ? { took: took(h)! } : {}), ...(loose ? { loose: true as const } : {}) }];
  }, sorted = (x: DoseSeen['doses']) => x.sort((a, b) => ((a.at ?? a.took ?? a.day) < (b.at ?? b.took ?? b.day) ? -1 : 1));
  if (q.took.last) { const had = sorted(c.s.between(addDays(c.today, -400), addDays(c.today, 1)).filter((h) => h.state === 'done').flatMap(of)), last = had.filter((x, i) => !had.slice(i + 1).some((y) => sameDose(x.name, y.name))), from = last.map((x) => x.day).sort()[0]; return { doses: last, last: true, open: notRead(c, last.length === all.length && from ? from : addDays(c.today, -14), not) }; }
  const days = [...q.took.days].sort(); return { doses: sorted(c.s.between(addDays(days[0], -1), addDays(days.at(-1)!, 1)).flatMap(of)), open: notRead(c, days[0], not) };
}
/** What was said since that day, on any device, and was not read, was kept as words only, or waits for an answer to a question. Whether it speaks of a tablet is not decided here. */
function notRead(c: Ctx, since: Day, not?: Id): Unread[] {
  return c.s.between(since < c.today ? since : c.today, c.today).filter((h) => h.act === 'said' && h.id !== not && !!h.text && !!h.when.start && !outsider(c, h)).flatMap((h): Unread[] => {
    const r = replyOf(h); if (r?.tried) return []; const at = h.when.start!.slice(11), day = h.when.day, text = h.text!; if (r?.state === 'asking') return [{ at, day, text, asked: 'open' as const }]; if (r?.beside && r.state === 'done') return [{ at, day, text, asked: 'left' as const }]; if (r?.state === 'kept' && !r.waits && r.of?.length) return [{ at, day, text, asked: 'left' as const }];   // it was asked about, and the answer was "Leave it" or "No"
    return !r || r.waits || r.state === 'reading' || (r.state === 'kept' && !r.change) || (r.deeds?.length && r.deeds.every((d) => d.do === 'words' || d.do === 'note')) ? [{ at, day, text, ...(r?.deeds?.length ? { words: true as const } : {}) }] : [];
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
  else if (t.wanted !== undefined) sums.push({ value: c.f.amount(t.wanted, u, { decimals: t.decimals }), kind: 'an amount', covers: `the target of ${t.name}, with no day said for it`, of: [t.id] });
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
