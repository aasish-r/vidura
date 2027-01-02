// From a proven paper to records. Everything a paper changes is one list, for one change and one undo.
// Who is believed: the paper says how much, when, where and to whom. She says what it was for. A question is asked only when nothing can be filed without the answer.
import { type Day, type Effect, type Happening, type Id, type Rec, type Source, type Thing, balance, rescale, trust } from '@vidura/core';
import { past, shopKey, sort, type Past } from './categories.ts';
import { UNSORTED } from './unsorted.ts';
import { addDays, Draft, gap, balanceOf, leg, moves, reading, total, whole, type Known, type PaperKnown, type Spot } from './draft.ts';
import { atOf, best, fit, nameOf, onlySaid } from './match.ts';
import { noise } from './noise.ts';
import type { Due, Line, Paper, Statement } from './statement.ts';
import { alike, fold, tag } from './text.ts';
import { sortNames } from './names.ts';
import { banksIn } from './posts.ts';
import { nameFits } from './own.ts';
import { agreeing } from './whose.ts';
import { payers, turns } from './turn.ts';

/** A question without which the paper cannot be filed. `whose`: is this account hers? `which`: which of her accounts is it? `days`: is the first line from 3 April or 4 March? Each option has its `day`. `damaged`: the file does not match its own checksum, so its dates may be wrong: file it all the same? */
export interface Need { key: string; about: 'whose' | 'which' | 'days' | 'damaged'; kind: 'account' | 'card'; unit: string; ends?: string; issuer?: string; holder?: string; /** Of a mail: what its bank is called, and the mails that wait for the answer. */ bank?: string; of?: Id[]; options: { key: string; name?: string; day?: Day }[] }
/** By a need's key: the key of the option chosen: an account's id, 'new', 'mine', 'not mine', an order of days, 'file' or 'leave'. */
export type Answers = Record<string, string>;
export interface Filing {
  records: Rec[];                                                                      // commit these as one change. Empty while something is needed
  needs: Need[];
  counts: { lines: number; added: number; agreed: number; corrected: number; paid: number; unread: number };   // paid: something planned that has now happened. unread: lines or tables that proved nothing
  corrected: { id: Id; was: number; now: number; unit: string }[];                      // figures the paper changed, to be said once
  unsorted: { id: Id; payee: string; person?: true }[];                                 // no line known. A person's name is never sent to a model
  accounts: { id: Id; isNew: boolean }[];
  gaps: { account: Id; from: Day; to: Day }[];                                          // days that no paper covers, between this one and its neighbours. To be said, since a payment may be missing
  already?: true;                                                                       // this very file has been filed before
}
export const empty = (): Filing => ({ records: [], needs: [], counts: { lines: 0, added: 0, agreed: 0, corrected: 0, paid: 0, unread: 0 }, corrected: [], unsorted: [], accounts: [], gaps: [] });

/** `only`: what has to be asked first, and the balances it prints. No line is laid beside a payment for that, so it takes no time however long the paper is.
 *  What a paper would change. Pure: the same paper, records and answers give the same list, on every device. */
export function propose(given: Paper, k: PaperKnown, answers: Answers = {}, only?: 'questions'): Filing {
  let paper = given;
  const out = empty(), d = new Draft(k); if (!paper.id) return out;
  const before = k.s.recs.get(paper.id); if (before && !before.gone) return { ...out, already: true };
  if (!paper.ok) { if (paper.due) onlyDue(d, paper.id, paper.due, paper.ends, paper.issuer, answers, out); return finish(d, out, paper.id); }
  const s = paper.statements[0], ask = (about: 'days' | 'damaged', options: Need['options']): Filing => ({ ...out, needs: [{ key: `${about}:${paper.id}`, about, kind: s.kind === 'card' ? 'card' : 'account', unit: s.unit, ...(s.ends ? { ends: s.ends } : {}), options }] });
  if (paper.damaged && answers[`damaged:${paper.id}`] !== 'file') return answers[`damaged:${paper.id}`] ? out : ask('damaged', [{ key: 'file' }, { key: 'leave' }]);
  if (paper.either) {
    const one = paper.either.find((e) => e.order === answers[`days:${paper.id}`]);
    if (!one) return ask('days', paper.either.map((e) => ({ key: e.order, day: e.statements[0].lines[0]?.day ?? e.statements[0].from })));
    paper = { ...paper, statements: one.statements };
  }
  out.counts.unread = paper.skipped + paper.statements.reduce((n, s) => n + s.left, 0);
  const homes = paper.statements.map((s) => (s.kind === 'app' ? undefined : home(d, s, answers, out))); if (out.needs.length) return { ...empty(), needs: out.needs };
  oneEach(d); const seen = past(d); let filed = false;
  paper.statements.forEach((s, i) => {
    if (s.kind === 'app') { filed = only ? true : fromApp(d, s, paper.id, seen, out) || filed; return; }
    const account = homes[i]; if (!account) return; filed = true;                       // not hers: nothing is kept
    if (!only) fileLines(d, account, s.lines, { id: paper.id, as: 'statement', unit: s.unit, add: true }, seen, out);
    if (s.proof === 'balance' || s.kind === 'card') {
      if (!only) out.gaps.push(...gapsAround(d, account, s));
      if (!s.left && s.opening !== undefined) d.set(reading(d, account, addDays(s.from, -1), s.opening, s.unit, paper.id));
      if (s.closing !== undefined) d.set(reading(d, account, s.to, s.closing, s.unit, paper.id));
    }
    if (s.due && !only) bill(d, account, s.due, s.unit, { id: paper.id, as: 'statement', n: s.due.n }, s.to);
  });
  if (filed && !only) sortNames(d); return filed ? finish(d, out, paper.id) : out;
}
function finish(d: Draft, out: Filing, id: Id): Filing {
  if (out.needs.length) return { ...empty(), needs: out.needs };
  if (d.records().length) d.set({ id, role: 'file', name: 'Statement', state: 'done', ...d.base() });
  return { ...out, records: d.records() };
}

/** The days between this paper and the ones filed before and after it. Each paper left the balance it opened with and the one it closed with. */
function gapsAround(d: Draft, account: Id, s: Statement): Filing['gaps'] {
  const known = new Map<Id, Day[]>(); for (const h of d.k.s.haps()) if (h.act === 'reading' && h.effects.some((e) => e.thing === account)) for (const f of h.from ?? []) if (f.as === 'statement') known.set(f.id, [...(known.get(f.id) ?? []), h.when.day]);
  const papers = [...known.values()].map((days) => days.sort()).map((days) => ({ from: addDays(days[0], 1), to: days.at(-1)! })), before = papers.filter((p) => p.from <= s.from).map((p) => p.to).sort().at(-1), after = papers.filter((p) => p.to > s.to && p.from <= p.to).map((p) => p.from).sort()[0];
  return [...(before && addDays(before, 1) < s.from ? [{ account, from: addDays(before, 1), to: addDays(s.from, -1) }] : []), ...(after && after > addDays(s.to, 1) ? [{ account, from: addDays(s.to, 1), to: addDays(after, -1) }] : [])];
}

// ---- which account
const sameName = (a: string, b: string) => { const A = fold(a).split(' '), B = fold(b).split(' '); return A.some((x) => x.length > 2 && B.includes(x)); };
/** The account a paper is about. A new one is made without asking when the name on the paper is hers: she handed it over, and there is Undo. Undefined: not hers, or not known yet. What came by mail is settled in whose.ts. */
export function home(d: Draft, s: Statement, answers: Answers, out: Filing): Id | undefined {
  const kind = s.kind === 'card' ? 'loan' : 'account', key = `account:${tag([s.kind, s.issuer, s.ends, s.unit].join())}`, all = d.lines(kind, s.unit), said = answers[key];
  const take = (t: Thing) => { if (s.ends && !t.ends?.includes(s.ends)) d.set({ ...t, ends: [...(t.ends ?? []), s.ends] }); out.accounts.push({ id: t.id, isNew: false }); return t.id; };
  const byEnds = s.ends ? all.filter((t) => t.ends?.includes(s.ends!)) : []; if (byEnds.length === 1) return take(byEnds[0]);
  if (said === 'not mine') return undefined;
  const picked = all.find((t) => t.id === said); if (picked) return take(picked);
  const names = d.k.names ?? [d.thing(d.k.me)?.name ?? ''].filter(Boolean), need = (about: Need['about'], options: Need['options']) => { out.needs.push({ key, about, kind: s.kind === 'card' ? 'card' : 'account', unit: s.unit, ...(s.ends ? { ends: s.ends } : {}), ...(s.issuer ? { issuer: s.issuer } : {}), ...(s.holder ? { holder: s.holder } : {}), options }); return undefined; }; if (out.needs.some((n) => n.key === key)) return undefined;
  if (!said && s.holder && names.length && !names.some((n) => nameFits(n, s.holder!) !== 'no')) return need('whose', [{ key: 'mine' }, { key: 'not mine' }]);
  // An account whose name says another bank is never offered.
  const bank = d.k.pack.issuers.find((i) => i.id === s.issuer)?.name, other = (t: Thing) => { const all = bank ? banksIn(t.name, true) : []; return all.length > 0 && !all.some((x) => x.id === s.issuer || fold(bank!).startsWith(fold(x.name)) || fold(x.name).startsWith(fold(bank!))); };
  const could = byEnds.length ? byEnds : all.filter((t) => (!t.ends?.length || !s.ends) && !other(t));
  if (said !== 'new' && could.length) {
    const agree = agreeing(d, could, s.lines, s.unit); if (agree) return take(agree);
    const asked = s.kind === 'card' ? could.filter((t) => t.ends?.length || whole(d).cards.some((w) => fold(t.name).split(' ').includes(fold(w)))) : could;      // a car loan is owed too, and is no card
    if (asked.length) return need('which', [...asked.map((t) => ({ key: t.id, name: t.name })), { key: 'new' }, { key: 'not mine' }]);
  }
  const name = `${bank ?? 'Bank'} ${s.kind === 'card' ? 'card' : 'account'}`, taken = new Set([...d.things()].map((t) => t.name)); let free = name; for (let i = 2; taken.has(free); i++) free = `${name} ${i}`;
  const id = d.free(key); d.set({ id, role: 'line', name: free, ...d.base(), ...(s.ends ? { ends: [s.ends] } : {}), line: { unit: s.unit, shape: 'level', kind } }); out.accounts.push({ id, isNew: true }); return id;
}

// ---- lines
interface As { id: Id | ((l: Line) => Id); as: Source['as']; unit: string; add: boolean; /** Most likely, and somebody has to look: it explains a payment that is there or makes a new one, and decides nothing. */ maybe?: true }               // add: may write a payment nobody has mentioned. Without it a line can only explain one
const idFor = (w: As, l: Line) => (typeof w.id === 'string' ? w.id : w.id(l));

/** Lines onto one account. Sure matches first, for all of them; then the ones where a single payment could fit; what is left is new. */
/** She has deleted or forgotten this very one: no paper and no mail brings it back. */
const off = (d: Draft, id: Id): boolean => d.k.s.forgotten.has(id) || !!d.k.s.recs.get(id)?.deleted;
export function fileLines(d: Draft, account: Id, lines: Line[], w: As, seen: Past, out: Filing): void {
  if (!lines.length) return;
  const days = lines.map((l) => l.day).sort(), pool = new Map(d.between(addDays(days[0], -8), addDays(days.at(-1)!, 36)).map((h) => [h.id, h])), used = new Set<Id>(), left = new Set(lines), mail = w.as === 'bank mail', free = (h: Happening) => mail || !used.has(h.id);      // a mail that comes twice finds the payment the first one made, and `fit` keeps the others apart
  const refsOf = new Set([...pool.values()].flatMap((h) => (h.from ?? []).flatMap((s) => (s.ref ? [s.ref] : [])))), odds = (h: Happening, l: Line) => { const has = (h.from ?? []).filter((s) => s.ref); return (l.ref && has.some((s) => s.ref === l.ref)) || (mail && l.at && h.from?.some((s) => s.as === w.as && s.at === atOf(l))) ? 0 : !has.length === !l.ref ? 1 : 2; };      // 0: the same number, or the bank's second mail about the same minute
  const agreeWith = (h: Happening, l: Line) => { const next = settle(d, h, l, account, w, seen, out); d.set(next); pool.set(h.id, next); used.add(h.id); left.delete(l); };
  const fits = (l: Line, want: 'yes' | 'maybe') => [...pool.values()].filter((h) => free(h) && !(w.maybe && h.state === 'planned') && gap(h.when.day, l.day) <= 36 && fit(d, h, l, account, w.unit, idFor(w, l), w.as) === want).sort((a, b) => odds(a, l) - odds(b, l) || Number(fold(nameOf(d, b)) === fold(l.payee)) - Number(fold(nameOf(d, a)) === fold(l.payee)) || Number(b.state === 'done') - Number(a.state === 'done') || gap(a.when.day, l.day) - gap(b.when.day, l.day));
  // What shares a number or a day is settled first, or a line of another day would take its place. Then the rest, from the oldest on.
  for (const close of [true, false]) for (const l of lines.toSorted((a, b) => Number(refsOf.has(b.ref!)) - Number(refsOf.has(a.ref!)) || a.day.localeCompare(b.day))) {
    if (!left.has(l)) continue; const h = fits(l, 'yes')[0]; if (h && (!close || h.when.day === l.day || !odds(h, l))) { agreeWith(h, l); continue; } if (close) continue;
    const half = w.maybe ? undefined : [...pool.values()].find((x) => !used.has(x.id) && otherHalf(d, x, l, account, w.unit)); if (half) { const next = complete(d, half, l, account, w); d.set(next); pool.set(half.id, next); used.add(half.id); left.delete(l); out.counts.agreed++; }
  }
  if (!w.maybe) for (const l of [...left]) { const h = fits(l, 'maybe'); if (h.length === 1 && [...left].filter((o) => fit(d, h[0], o, account, w.unit, idFor(w, o), w.as) === 'maybe').length === 1) agreeWith(h[0], l); }     // two could fit: kept apart
  if (w.as === 'statement') turns(d, [...pool.values()].filter((h) => h.state === 'planned' && !!h.slot && !!h.thing && !used.has(h.id)), left, account, w.unit, agreeWith);
  // Equal lines are numbered over the whole paper, so that the second tea is the second one on every paper and on every device. A mail is numbered by itself.
  out.counts.lines += lines.length; const count = new Map<string, number>(), what = (l: Line) => [account, l.day, l.n, w.unit, l.ref ?? shopKey(d, l.payee)].join('|'), nth = new Map(lines.map((l) => { const k = what(l), n = (count.get(k) ?? 0) + 1; count.set(k, n); return [l, mail && !l.ref ? l.at || idFor(w, l) : mail ? 1 : n]; }));
  if (w.add) for (const l of left) {
    const twin = mail ? fits(l, 'yes')[0] : undefined; if (twin) { agreeWith(twin, l); continue; }
    const id = `pay:${tag(`${what(l)}|${nth.get(l)}`)}`; if (d.get(id) || off(d, id)) { out.counts.agreed++; continue; }                                     // she has changed or forgotten this very entry since. Hers stands
    const h = { ...land(d, l, account, w, seen), id }; d.set(h); pool.set(h.id, h); used.add(h.id); out.counts.added++;
    if (h.effects.some((e) => e.thing === d.find(UNSORTED, w.unit))) out.unsorted.push({ id: h.id, payee: l.payee, ...(l.person ? { person: true } : {}) });
  }
}

/**
 * What two devices wrote beside one payment while they were apart, and only the later one of the two stands: who told of it is one field. What the other one had added is looked up in the history, where each write says what it replaced,
 * and is given back: a line of a statement that stands nowhere else would be a payment that nobody knows of any more. What somebody has taken off since, or forgotten, does not come back.
 */
function given(d: Draft): Map<Id, Source[]> {
  interface Write { was: Source[]; now: Source[]; over?: string }
  const { s } = d.k, all = new Map<Id, Map<string, Write>>(), out = new Map<Id, Source[]>();
  for (const c of s.history.fresh()) if (!c.undoes) for (const o of c.ops) if (o.f === 'from' && !o.src && !s.forgotten.has(o.id)) { const w: Write = { was: (o.was ?? []) as Source[], now: (o.v ?? []) as Source[], ...(o.wasSrc ? { over: o.wasSrc } : {}) }, had = all.get(o.id); if (had) had.set(c.at, w); else all.set(o.id, new Map([[c.at, w]])); }
  if (![...all.values()].some((w) => w.size > 1)) return out;
  // A mail speaks of one payment. Where it stands beside another by now, that is the one.
  const told = new Set([...s.haps()].flatMap((h) => (h.from ?? []).flatMap((x) => (x.as === 'bank mail' ? [x.id] : []))));
  for (const [id, writes] of all) {
    if (writes.size < 2) continue; const h = d.get(id); if (!h || h.gone || !('act' in h) || h.act !== 'do' || h.state !== 'done' || h.with) continue;
    // What stands now, and all that led to it. Whatever stood there once was seen, and whoever took it off meant it.
    const stands = new Set<string>(), seen = new Set((h.from ?? []).map((x) => x.id)); for (let at = s.regs.get(id)?.from?.src; at && !stands.has(at); at = writes.get(at)?.over) { stands.add(at); const w = writes.get(at); for (const x of [...w?.now ?? [], ...w?.was ?? []]) seen.add(x.id); }
    const under = new Set([...writes.values()].map((w) => w.over)), more: Source[] = [];
    for (const [at, w] of writes) {
      if (stands.has(at) || under.has(at) || s.undone(at)) continue; let first = w; const been = new Set([at]); while (first.over && !stands.has(first.over) && writes.has(first.over) && !been.has(first.over)) { been.add(first.over); first = writes.get(first.over)!; }
      const old = new Set(first.was.map((x) => x.id)); for (const x of w.now) if (x.at !== undefined && !old.has(x.id) && !seen.has(x.id) && !told.has(x.id) && !s.forgotten.has(x.id) && !s.recs.get(x.id)?.gone) { seen.add(x.id); more.push(x); }
    }
    if (more.length) out.set(id, more);
  }
  return out;
}
/** What the bank said of a payment, as the line it was. */
const lineBy = (s: Source, n: number, payee: string): Line => ({ day: s.at!.slice(0, 10), n, words: s.words ?? '', payee, kind: 'spend', ...(s.ref ? { ref: s.ref } : {}), ...(s.at!.length > 10 ? { at: s.at!.slice(11) } : {}) });

/**
 * Two devices that read at the same time, before either had heard of the other, can write one payment twice: a mail stands in two records, or a mail in one and the statement's line for it in another.
 * Whoever reads next puts them together. What a person said or a statement printed stays, and the one that only a mail made goes.
 */
export function oneEach(d: Draft): void {
  const paid = () => d.between(addDays(d.k.today, -400), addDays(d.k.today, 2)).filter((h) => h.act === 'do' && h.state === 'done' && !h.with), byMail = (s: Source) => s.as === 'bank mail' && s.at !== undefined, only = (h: Happening) => !!h.from?.length && h.via === 'read' && h.from.every(byMail);
  const bare = (h: Happening) => !h.from?.some((y) => y.at !== undefined);
  const back = [...given(d)].flatMap(([id, more]) => more.map((x) => ({ id, x }))), holds = (h: Happening, x: Source) => !!h.from?.some((y) => y.id === x.id);
  const loose = new Map<Id, Id>(), first = new Map<Id, Happening>(), join = (at: Happening, h: Happening) => { const to = (d.get(at.id) ?? at) as Happening, have = new Set((to.from ?? []).map((s) => s.id)), next = { ...to, from: [...(to.from ?? []), ...(h.from ?? []).filter((s) => !have.has(s.id))] }; d.drop(h.id); d.set(next); for (const s of next.from) first.set(s.id, next); return next; };
  for (const h of paid().sort((a, b) => Number(only(a)) - Number(only(b)) || a.id.localeCompare(b.id))) for (const s of (h.from ?? []).filter(byMail)) { const to = first.get(s.id); if (!to) { first.set(s.id, h); continue; } if (to.id === h.id) continue; if (only(h)) { join(to, h); break; }
    // Both hold something else as well, so they are two payments: the mail stays with the one a statement printed, and the other is free for a mail of its own.
    const now = d.get(h.id) as Happening, strong = (x: Happening) => x.from!.some((y) => y.as === 'statement'), [keep, give] = strong(now) && !strong(to) ? [now, d.get(to.id) as Happening] : [to, now]; const next = { ...give, from: give.from!.filter((x) => x.id !== s.id) }; d.set(next); loose.set(next.id, s.id); first.set(s.id, keep);
  }
  // What the other device had written beside a payment is given back. A number says whose it is. Without one it goes to that payment, unless another mail has taken that place, then to one that it fits, and else it is a payment of its own.
  for (const { id, x } of [...back].sort((a, b) => Number(!!b.x.ref) - Number(!!a.x.ref))) {
    const all = paid(), was = d.isDropped(id) ? undefined : all.find((h) => h.id === id), like = was ?? d.k.s.get(id) as Happening | undefined, held = like?.effects.find((e) => e.kind === 'moves' && e.unit && d.isHeld(e.thing)); if (!like || !held) continue;
    const l = lineBy(x, Math.sign(held.n!) * (x.n ?? Math.abs(held.n!)), nameOf(d, like)), unit = held.unit!, fits = (h: Happening) => !holds(h, x) && fit(d, h, l, held.thing, unit, x.id, x.as) === 'yes';
    const to = (x.ref && all.find((h) => !holds(h, x) && h.from?.some((y) => y.ref === x.ref))) || (was && (bare(was) || fits(was)) ? was : all.filter(fits).sort((a, b) => gap(a.when.day, l.day) - gap(b.when.day, l.day))[0]); if (to) { d.set({ ...to, from: [...to.from ?? [], x], ...(bare(to) && to.when.day !== l.day ? { when: { day: l.day } } : {}) }); continue; }
    const made = `pay:${tag(`${id}|${x.id}|${x.at}`)}`; if (!d.get(made) && !off(d, made)) d.set({ id: made, act: 'do', state: 'done', ...d.base([x]), text: nameOf(d, like), when: { day: l.day }, effects: rescale(like.effects, Math.abs(l.n), unit) });
  }
  /** The payment `k` that a paper or a mail made is hers. */
  const hers = (h: Happening, k: Happening) => {
    const held = k.effects.find((e) => e.kind === 'moves' && e.unit && d.isHeld(e.thing)); if (!held) return;
    d.drop(k.id); d.set({ ...h, from: [...h.from ?? [], ...k.from!.filter((x) => !holds(h, x))], when: bare(h) && k.when.day !== h.when.day ? k.when : h.when, effects: rescale(h.effects, Math.abs(held.n!), held.unit!).map((e) => (e.kind === 'moves' && Math.sign(e.n!) === Math.sign(held.n!) && d.isHeld(e.thing) ? { ...held } : e)) });
  };
  const apart = new Set(back.map((x) => x.id)), lone = paid(), booked = new Map(lone.filter((h) => (loose.has(h.id) || h.from?.some((s) => s.as === 'statement')) && !h.from!.some(byMail)).map((h) => [h.id, h]));
  // A turn of something that repeats goes by its own name, "Salary", and the paper says who paid.
  if (booked.size) for (const h of lone.filter((x) => only(x) || (apart.has(x.id) && x.from!.some(byMail) && !x.from!.some((s) => s.as === 'statement'))).sort((a, b) => a.when.day.localeCompare(b.when.day) || a.id.localeCompare(b.id))) for (const e of h.effects) {
    if (e.kind !== 'moves' || !e.unit || !d.isHeld(e.thing)) continue; const s = h.from!.find(byMail)!, l = lineBy(s, e.n!, only(h) ? nameOf(d, h) : s.words ?? nameOf(d, h));
    const to = [...booked.values()].filter((b) => (only(h) || !onlySaid(b)) && leg(b, e.thing, e.unit!) === e.n && [nameOf(d, b), ...payers(d, b)].some((x) => alike(x, l.payee, noise(d))) && fit(d, b, l, e.thing, e.unit!, s.id, 'bank mail') === 'yes').sort((a, b) => Number(onlySaid(a)) - Number(onlySaid(b)) || gap(a.when.day, l.day) - gap(b.when.day, l.day))[0]; if (to) { if (only(h)) join(to, h); else hers(h, to); booked.delete(to.id); break; }
  }
  // Nothing is left that hers could be, besides the payment whose mail it had: so that is the one, and it was never two.
  for (const [id, mail] of loose) { const h = d.get(id) as Happening, k = d.isDropped(id) || !onlySaid(h) ? undefined : paid().find((x) => x.id !== id && x.via === 'read' && x.from?.some((y) => y.id === mail) && !x.from.some((y) => y.as === 'said' || y.as === 'note')); if (k) hers(h, k); }
}

/** The end of a payment that was not known: the side this line speaks about, resting on something that is no account of hers. */
const waiting = (d: Draft, h: Happening, l: Line) => h.effects.find((e) => e.kind === 'moves' && Math.sign(e.n!) === Math.sign(l.n) && !d.isHeld(e.thing));
/** The other end of money that only moved. It needs proof: the same reference, or one paper that says "card payment" while the other says "payment received". */
function otherHalf(d: Draft, h: Happening, l: Line, account: Id, unit: string): boolean {
  if (h.act !== 'do' || h.state !== 'done' || h.with || leg(h, account, unit) !== 0 || total(h, unit) !== Math.abs(l.n) || gap(h.when.day, l.day) > 5) return false;
  const open = waiting(d, h, l); if (!open) return false;
  return (!!l.ref && (h.from ?? []).some((s) => s.ref === l.ref)) || (l.kind === 'card-payment' && (open.thing === d.find('card-payments', unit) || (open.thing === d.find('card-bills', unit) && h.effects.every((e) => e.kind !== 'uses' || e.thing === account))));
}
const complete = (d: Draft, h: Happening, l: Line, account: Id, w: As): Happening => { const open = waiting(d, h, l)!; return { ...h, effects: h.effects.map((e) => (e === open ? { ...e, thing: account } : e)), from: [...(h.from ?? []), sourceOf(l, w)] }; };

const sourceOf = (l: Line, w: As): Source => ({ id: idFor(w, l), as: w.as, ...(w.maybe ? { maybe: true as const } : {}), ...(l.about && l.foreign ? { n: Math.abs(l.foreign.n), unit: l.foreign.unit } : { n: Math.abs(l.n) }), ...(l.ref ? { ref: l.ref } : {}), ...(w.as === 'bank mail' || w.as === 'statement' ? { at: atOf(l) } : {}), words: l.words });

/** One more witness to a payment already written. Field by field: the strongest witness gives the figure, the day and the account; what it was for stays hers. */
function settle(d: Draft, h: Happening, l: Line, account: Id, w: As, seen: Past, out: Filing): Happening {
  const src = sourceOf(l, w), n = Math.abs(l.n), was = total(h, w.unit), here = leg(h, account, w.unit), wins = !w.maybe && (h.state === 'planned' || trust(w.as) >= best(h)), about = (h.from ?? []).some((s) => s.unit && s.unit !== w.unit);
  const next: Happening = { ...h, state: 'done', from: [...(h.from ?? []), src] };
  if (h.state === 'planned') out.counts.paid++; else if (here === l.n || was === n || about || !wins) out.counts.agreed++; else { out.counts.corrected++; out.corrected.push({ id: h.id, was, now: n, unit: w.unit }); }
  if (wins && here !== l.n) {
    if (!was) next.effects = atHome(d, h, land(d, l, account, w, seen).effects, w.unit);                                                                      // only dollars were known until now
    else {
      const sign = Math.sign(l.n), scaled = rescale(h.effects, n, w.unit), side = scaled.filter((e) => e.kind === 'moves' && Math.sign(e.n!) === sign), from = side.find((e) => d.isHeld(e.thing)) ?? side[0];
      next.effects = side.length === 1 || side.every((e) => d.isHeld(e.thing)) ? [{ ...from, thing: account, n: l.n }, ...scaled.filter((e) => !side.includes(e))] : scaled.map((e) => (e === from ? { ...e, thing: account } : e));
    }
  }
  // A mail names the day it happened; a statement may print the day it was booked. So a day from a mail is kept, and one she said or planned gives way.
  if (wins && !(h.from ?? []).some((s) => s.as === 'bank mail' || s.as === 'app' || s.as === 'statement')) next.when = { ...h.when, day: l.day, ...(h.when.start && h.when.day !== l.day ? { start: undefined } : {}) };
  if (!next.text && !h.thing) next.text = l.payee;
  const loose = d.find(UNSORTED, w.unit), found = loose && l.n < 0 && next.effects.some((e) => e.thing === loose) ? sort(d, l.payee, w.unit, seen) : undefined;
  if (found) next.effects = next.effects.map((e) => (e.thing === loose ? { ...e, thing: found.line } : e));
  const task = h.thing ? d.thing(h.thing) : undefined; if (h.state === 'planned' && task?.role === 'task' && task.state === 'open') d.set({ ...task, state: 'done' });      // the bill's task ticks itself
  return next;
}

/** Only its dollars were known, and now the paper prints what it cost here. What they said it was for stays. One that was shared with somebody stays as it is: they owe dollars. */
function atHome(d: Draft, h: Happening, now: Effect[], unit: string): Effect[] {
  const abroad = h.effects.filter((e) => e.kind === 'moves'), sum = abroad.reduce((n, e) => n + Math.max(0, e.n!), 0), here = now.reduce((n, e) => n + (e.kind === 'moves' ? Math.max(0, e.n!) : 0), 0); if (!sum) return now; if (abroad.length > 2) return h.effects;
  const was = d.thing(abroad.find((e) => d.isSpend(e.thing))?.thing ?? ''), own = was && [...d.things('line')].find((t) => t.line!.kind === 'spend' && t.line!.unit === unit && !t.with && fold(t.name) === fold(was.name) && t.id !== d.find(UNSORTED, unit));
  return [...now.map((e) => (own && e.kind === 'moves' && d.isSpend(e.thing) ? { ...e, thing: own.id } : e)), ...h.effects.filter((e) => e.kind === 'serves').map((e) => ({ ...e, n: Math.round(e.n! / sum * here), unit }))];
}

/** A payment nobody had mentioned: where the other end of the money is. Moving money between her own places is never spending. */
function land(d: Draft, l: Line, account: Id, w: As, seen: Past): Happening {
  // Paid abroad, with no rate for the day: it stands in its own money, on the lines of home, and is in no total of home.
  const { n: signed, unit } = l.n || !l.foreign ? { n: l.n, unit: w.unit } : l.foreign;
  const n = Math.abs(signed), out = signed < 0, at = (s: Spot) => d.line(s, w.unit), base: Happening = { id: '', act: 'do', state: 'done', ...d.base([sourceOf(l, w)]), text: l.kind === 'interest' && /^int\b/i.test(l.payee) ? 'Interest' : l.payee, when: { day: l.day }, effects: [] };
  if (!n) return base;
  const make = (other: Id, more: Partial<Happening> = {}): Happening => ({ ...base, effects: out ? moves(account, other, n, unit) : moves(other, account, n, unit), ...more });
  const mine = ownAccount(d, l, account, w.unit); if (mine) return make(mine);
  switch (l.kind) {
    case 'card-payment': { const cards = d.lines('loan', w.unit).filter((t) => t.id !== account && (l.ends ? t.ends?.includes(l.ends) : t.ends?.length)); return make(out && cards.length === 1 ? cards[0].id : at('card-payments')); }
    case 'cash': return make(at('cash'));                                                                                                                    // how much of it is left is not known, and is never shown
    case 'save': { const funds = [...d.things()].filter((t) => t.line?.kind === 'fund' && t.line.unit === w.unit && !t.with && alike(t.name, l.words, noise(d))); return make(funds.length === 1 ? funds[0].id : at('put-away')); }
    // Part of an instalment is interest, so it is not taken off what is owed. The loan's own statement says what is left.
    case 'loan': { const loans = d.lines('loan', w.unit).filter((t) => !t.ends?.length && alike(t.name, l.words, new Set([...noise(d), 'loan', 'emi']))); if (loans.length !== 1) return make(at('loan-payments')); const id = d.free(`paid:${loans[0].id}`); if (!d.get(id)) d.set({ id, role: 'line', name: `Paid on ${loans[0].name}`, serves: loans[0].id, ...d.base(), line: { unit: w.unit, shape: 'sum' } }); return make(id); }
    case 'emi-made': return make(at('instalments'));                                                                                                         // the purchase counted on its own day
    case 'emi-paid': { const plan = d.thing(at('instalments'))!, owed = -balanceOf(d, plan); return make(unit === w.unit && owed >= n ? plan.id : at('outside')); }
    case 'salary': return make(at('salary')); case 'interest': return make(out ? at('charges') : at('interest'));
    case 'fee': return make(at('charges')); case 'cashback': return make(at('cashback'));
    case 'refund': {
      const buy = d.between(addDays(l.day, -120), l.day).filter((h) => h.state === 'done' && h.act === 'do' && total(h, unit) >= n && h.effects.some((e) => e.kind === 'moves' && e.n! > 0 && d.isSpend(e.thing)) && alike(nameOf(d, h), l.payee, noise(d))).sort((a, b) => Number(total(b, unit) === n) - Number(total(a, unit) === n) || b.when.day.localeCompare(a.when.day))[0];
      const bought = buy?.effects.find((e) => e.kind === 'moves' && e.n! > 0 && d.isSpend(e.thing)), line = bought?.thing ?? sort(d, l.payee, w.unit, seen)?.line ?? at(UNSORTED), h = make(line); return buy ? { ...h, effects: [...h.effects, { thing: buy.id, kind: 'uses' }] } : h;   // never income
    }
    case 'receive': { const owes = [...d.things()].find((t) => t.id.startsWith('owed:') && t.about && t.line?.unit === unit && sameName(d.thing(t.about)?.name ?? '', l.payee) && balanceOf(d, t) >= n); const h = make(owes?.id ?? at('money-in')); return owes ? { ...h, effects: [...h.effects, { thing: owes.id, kind: 'uses' }] } : h; }
    default: {
      const owed = l.kind === 'spend' ? owedTo(d, l, n, unit) : undefined; if (owed) { const h = make(owed.id); return { ...h, effects: [...h.effects, { thing: owed.id, kind: 'uses' }] }; }
      return make(sort(d, l.payee, w.unit, seen)?.line ?? at(UNSORTED));
    }
  }
}
/** What she owes to whoever was paid here, and was owing by that day: what it was for was counted when it was lent. Only where nobody else on record goes by that name. "Kiran Stores" may be a shop, so more than the bare name has to come with the very sum. */
function owedTo(d: Draft, l: Line, n: number, unit: string): Thing | undefined {
  const who = [...d.things('person')].filter((t) => t.id !== d.k.me && sameName(t.name, l.payee)); if (who.length !== 1) return undefined;
  const t = [...d.things('line')].find((x) => x.id.startsWith('owed:') && x.about === who[0].id && x.line!.unit === unit && x.state !== 'dropped'), owes = t ? -balanceOf(d, t) : 0; if (!t || owes < n || -(balance(d.k.s, t, l.day) ?? 0) < n) return undefined;
  const name = fold(who[0].name).split(' '); return owes === n || fold(l.payee).split(' ').every((x) => name.includes(x)) ? t : undefined;
}
/** One of her own accounts, named by its number at the other end. Her name there is not enough, and neither is an equal amount. */
function ownAccount(d: Draft, l: Line, account: Id, unit: string): Id | undefined {
  if (!['spend', 'receive'].includes(l.kind)) return undefined;
  // The same four figures at two banks: what stands in the sentence is then the account that the mail is about.
  const own = d.thing(account)?.ends ?? [], hits = d.lines('account', unit).filter((t) => t.id !== account && t.ends?.some((e) => !own.includes(e) && (l.ends === e || new RegExp(`(?:[Xx*]+|ending |a/c )${e}(?!\\d)`, 'i').test(l.words)))); return hits.length === 1 ? hits[0].id : undefined;
}

/** A payment app's lines. Each says which account it left. With no totals to prove them they may only explain a payment that shares their reference. */
function fromApp(d: Draft, s: Statement, id: Id, seen: Past, out: Filing): boolean {
  const accounts = d.lines('account', s.unit), refs = new Set(d.between(addDays(s.from, -5), addDays(s.to, 5)).flatMap((h) => (h.from ?? []).flatMap((x) => x.ref ?? []))); let any = false;
  for (const [ends, lines] of Map.groupBy(s.lines, (l) => l.ends)) {
    const own = ends ? accounts.filter((t) => t.ends?.includes(ends)) : [], account = own.length === 1 ? own[0].id : undefined;
    const known = lines.filter((l) => l.ref && refs.has(l.ref));
    if (account) { fileLines(d, account, s.proof === 'totals' ? lines : known, { id, as: 'app', unit: s.unit, add: s.proof === 'totals' }, seen, out); any = true; }
    if (!account || s.proof === 'none') out.counts.unread += lines.length - (account ? known.length : 0);
  }
  return any;
}

// ---- what is owed next
/** A card's bill on its day, below now: exact, because the bank printed it. Joined to the plan if there is one, and left out when it has been paid. */
export function bill(d: Draft, card: Id, due: Due, unit: string, src: Source, printed: Day): void {
  if (!due.by || due.n <= 0) return;
  const paid = d.between(addDays(printed, 1), d.k.today).filter((h) => h.state === 'done').reduce((n, h) => n + Math.max(0, leg(h, card, unit)), 0); if (paid >= due.n) return;
  const old = d.between(addDays(due.by, -10), addDays(due.by, 10)).find((h) => h.state === 'planned' && leg(h, card, unit) > 0);
  if (old) { if (!(old.from ?? []).some((s) => s.id === src.id)) d.set({ ...old, effects: rescale(old.effects, due.n, unit), when: { ...old.when, day: due.by }, from: [...(old.from ?? []), src] }); return; }
  if (due.by < d.k.today) return;
  const payer = d.between(addDays(d.k.today, -100), d.k.today).filter((h) => h.state === 'done' && leg(h, card, unit) > 0).sort((a, b) => b.when.day.localeCompare(a.when.day)).flatMap((h) => h.effects).find((e) => e.n! < 0 && d.thing(e.thing)?.line?.kind === 'account')?.thing, accounts = d.lines('account', unit);
  d.set({ id: `due:${card}:${due.by}`, act: 'do', state: 'planned', ...d.base([src]), text: 'Card bill', when: { day: due.by }, effects: moves(payer ?? (accounts.length === 1 ? accounts[0].id : d.line('card-payments', unit)), card, due.n, unit) });
}
/** A card statement whose lines did not add up can still say what is owed and when, if it says so plainly. */
function onlyDue(d: Draft, id: Id, due: Due, ends: string | undefined, issuer: string | undefined, answers: Answers, out: Filing): void {
  const card = home(d, { kind: 'card', unit: d.k.pack.unit, proof: 'none', from: d.k.today, to: d.k.today, lines: [], left: 0, ...(ends ? { ends } : {}), ...(issuer ? { issuer } : {}) }, answers, out);
  out.counts.unread++; if (card) bill(d, card, due, d.k.pack.unit, { id, as: 'statement', n: due.n }, addDays(due.by ?? d.k.today, -30));
}
