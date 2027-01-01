// What was read in bank mails, on its way to the records. The mails themselves never come here: only what each one says happened, its id, and the one sentence it stands in.
// Known accounts are filed at once, one reading as one change. An account nobody has confirmed is asked about first, and until then nothing of it counts.
import { type Happening, type Id, isThing, livedOn, type Rec, toCheck, wallAt, isMemory } from '@vidura/core';
import type { Answers, MailBox as ReadBox, MailTold as Told, Need } from '@vidura/money';
import { nameOf } from './answers/rows.ts';
import type { Asks, Done } from './api.ts';
import { spoken } from './format.ts';
import { L } from './lines.ts';
import { M } from './mail-lines.ts';
import { PAPER } from './paper-lines.ts';
import { currencyOf } from './place.ts';
import { keep, type Statement } from './saved.ts';
import type { Ctx } from './views/types.ts';
import type { MailNow, Missing } from './views/you.ts';
import { checked } from './deleting.ts';
import { mended } from './mail-ended.ts';
import { EYES } from '@vidura/money/eyes';

/** `from`: when this reading began, in milliseconds. A long one comes in pieces, each with the same `from`, and all but the last say `more`. */
export interface MailRead extends Omit<ReadBox, 'end'> { end: ReadBox['end'] | 'none'; from: number; /** A stretch of the past, and where it began, in seconds. */ back?: number; /** Nothing was asked, because the last one was a moment ago. */ skipped?: true }
/** Kept on this device and nowhere else, locked like everything on its disk. No word of a mail but the sentences in `waiting`, and these go when the question is answered. */
export interface MailKept {
  /** The next reading asks for what came after this, in seconds. Left out: the last 90 days. */
  after?: number;
  /** So far back every mail was looked at, in seconds. Left out: as far as the first reading goes. */
  back?: number;
  /** Ids of mails that were looked at, the newest last, so that none is asked for twice. */
  have: string[];
  /** From accounts that are still to be confirmed, and the question about them. */
  waiting: Told[]; needs: Pick<Need, 'key' | 'about' | 'kind' | 'ends' | 'issuer' | 'options'>[]; answers: Answers;
  /** Since it was connected: mails that proved nothing, payments that only an app has told of, and mails to another address. */
  unread: number; apart: number; others: number; added: number;
  /** Which reader looked at them. Left out: the first. */
  eyes?: number;
  /** They are being looked at once more, because the reader has learned: how many entries there were before. And how many more there were at the end. */
  again?: number; gained?: { n: number; at: number };
  /** For each bank, which step gave up, and how often. */
  gave?: Record<string, Record<string, number>>;
  /** How many were opened, all from a bank, a card or a payment app. Left out where the first of them were read before this was counted (1 January 2027). */
  opened?: number;
  /** Who has written since it was connected, by their id on the list of banks. */
  wrote?: Record<string, string>;
  /** The mailbox was looked through to the end at least once. Before that nothing is said of a bank that did not write. */
  looked?: true;
  /** Banks that stand in the records and have not written, by name. */
  silent?: string[];
  last?: { change: string; at: number; added: number };
  /** The changes that one reading made, piece by piece: one Undo takes all of them back. */
  reading?: string[];
  /** A reading has begun and has not come to the end: since when. */
  part?: number;
  /** What stopped that reading. Left out: nothing said so, as when the page was closed. */
  why?: NonNullable<ReadBox['why']>;
  /** Ids that Google did not hand over the last time, although it gave all others. */
  hard?: string[];
  /** Whose mail Google would not search for, each from when on, in seconds. The next reading asks for it again. And what these banks are called. */
  owed?: Record<string, number>; unsought?: string[];
  /** Google's leave has gone without a word from the person: when, and whether it was said. */
  ended?: { at: number; said?: true };
  /** Mail is on for all devices, and nobody has said yes to it on this phone. Nothing has ended, and no other device is touched by it. */
  none?: true;
  /** It was stopped, and what becomes of its entries was not answered yet. */
  left?: true;
}
const EMPTY = (): MailKept => ({ have: [], waiting: [], needs: [], answers: {}, unread: 0, apart: 0, others: 0, added: 0, opened: 0, eyes: EYES });
/** What was looked at by an older reader is looked at once more, from the mailbox itself, by itself. The entries stay, and a mail that made one makes no second: each carries the id of its mail. What was counted is counted anew. Nobody's mail is owed from a later day on: all of them are asked for from the first. */
const anew = (k: MailKept): MailKept => {
  if ((k.eyes ?? 1) >= EYES) return k; if (!k.have.length) return { ...k, eyes: EYES };
  const { after: _, back: __, hard: ___, gave: ____, gained: _____, owed: ______, unsought: _______, ...rest } = k; return { ...rest, eyes: EYES, have: [], unread: 0, apart: 0, others: 0, opened: 0, again: k.again ?? k.added };
};
/** The name under which its questions stand in the bell. host.ts knows it too. */
const MAIL_ASKS = 'mail';
const CHECK = 'check:', ENDED = 'ended', LEFT = 'left', IDS = 5000, WAITING = 1500;
/** How far back mail is read when somebody asks for it (#186), and in which stretches: each is one change, and one change has an end. In seconds. */
const DAY = 86_400, YEAR = 365 * DAY, STRETCH = 90 * DAY, FIRST = 80 * DAY;
/** So many payments may wait for an answer about their account. Then the past waits too, because more would be thrown away. */
const ENOUGH = 500;
/** A reading that has not handed over a piece for so long is not said to go on. Google's longest wait is two minutes. */
const STILL = 5 * 60_000;

type Rules = typeof import('./mail-rules.ts');
/** Which banks do they have? Those in the name of an account or a card, and those in a fact that speaks of a bank. Nobody else's. */
const theirs = (rules: Rules, c: Ctx): { id: string; name: string }[] => {
  const all = [...c.s.things()].filter((t) => t.state !== 'dropped' && !t.sealed && !t.with).flatMap((t) => t.role === 'line' && (t.line?.kind === 'account' || t.line?.kind === 'loan') ? rules.banksIn(t.name, true) : isMemory(t) && (!t.about || t.about === c.w.me) && /\b(?:bank|account|card|salary)\b/i.test(`${t.name} ${t.text ?? ''}`) ? rules.banksIn(`${t.name} ${t.text ?? ''}`) : []);
  return [...new Map(all.map((x) => [x.id, x])).values()];
};
/** What is said of a mailbox in which a bank is missing, and what helps, the first way first. Nothing while they all write. */
function missing(k: MailKept): Missing | undefined {
  if (!k.looked) return undefined; const none = !Object.keys(k.wrote ?? {}).length && !k.unsought, silent = k.silent ?? []; if (!none && !silent.length) return undefined;
  return { line: [silent.length ? M.noneFrom(silent) : M.none, none && k.others ? M.elsewhere : ''].filter(Boolean).join(' '), ways: [{ key: 'address', text: M.giveAddress(silent) }, { key: 'paper', text: M.orPaper }, { key: 'say', text: M.orSay }] };
}
export interface Post {
  ctx(): Ctx; locale: string; zone: string; clock(): number;
  change<T>(work: () => T, more?: (out: T) => Statement[]): T;
  /** A line for the log on this device. */
  note?(what: string): void;
  kept(): MailKept | undefined;
  rules?(): Promise<Rules>;
}
/** Is a record there because of a mail, and of nothing else? `mail:` is how the id of every mail begins. */
const ofMail = (s: { id: Id }) => s.id.startsWith('mail:');
export const onlyMail = (r: Rec): boolean => !isThing(r) && r.via === 'read' && !!r.from?.length && r.from.every(ofMail);
/** Did somebody change it since? What a mail writes, it writes together with the mail it comes from. */
const changed = (c: Ctx, h: Happening): boolean => { const by = c.s.regs.get(h.id); return !!by && ['when', 'effects', 'text', 'thing', 'state', 'about'].some((f) => by[f] && by[f].src !== by.act?.src && by[f].src !== by.from?.src); };
const mailOn = (c: Ctx): boolean => { const t = c.s.find('reads:mail'); return !!t && t.state !== 'dropped'; };

/** What the pieces of one reading brought together. `app`: what a payment app alone has told so far. The bank's word on it may come in the next piece. `was`: the reading before had not come to the end. */
interface Sum { from?: number; n: number; added: number; maybe: number; here: number; unread: number; apart: number; by: Map<string, number>; app: Told[]; all: string[]; was: boolean }
export function mailOf(o: Post) {
  let k = anew(mended(o.kept() ?? EMPTY())), line: Promise<unknown> = Promise.resolve(); const save = (next: MailKept): Statement => { k = next; return keep('mail', next); };
  /** One after the other: two readings at once would each file what the other has just filed. */
  const inTurn = <T>(work: () => Promise<T>): Promise<T> => { const p = line.then(work, work); line = p.catch(() => {}); return p; };
  const sumOf = (from?: number): Sum => ({ ...(from === undefined ? {} : { from }), n: 0, added: 0, maybe: 0, here: 0, unread: 0, apart: 0, by: new Map(), app: [], all: [], was: k.part !== undefined });
  /** The reading that is under way, and the one of the year before. */
  let now: Sum | undefined, year: Sum | undefined;
  /** How far the one under way is, by its last piece, and when that came. */
  let far: { read: number; of?: number; at: number } | undefined;
  /** Files what is new, with what waited, as one change, and adds it to the reading it is a piece of. */
  const file = (rules: Rules, news: Told[], counts: Pick<ReadBox, 'others' | 'opened'>, more: Partial<MailKept>, sum: Sum, also: Statement[] = []): Done & { sum: Sum } => {
    const waits = [...k.waiting, ...sum.app], facts = [...waits, ...news.filter((f) => !waits.some((w) => w.id === f.id))], c = o.ctx(), before = k, wrote = more.wrote ?? k.wrote ?? {}, owed = 'owed' in more ? more.owed : k.owed, out = rules.sendersOf(Object.keys(owed ?? {})), silent = theirs(rules, c).filter((x) => !wrote[x.id] && !out.some((y) => y.id === x.id)).map((x) => x.name), by = new Map(sum.by); for (const x of facts) if (x.is === 'unread') by.set(wrote[x.issuer] ?? '', (by.get(wrote[x.issuer] ?? '') ?? 0) + 1);
    const f = rules.proposeMail(facts, { s: c.s, me: c.w.me, pack: rules.packFor(currencyOf(c.s, o.locale, o.zone)), today: c.today, now: c.now }, more.answers ?? k.answers), held = new Set(f.held), alone = new Set(f.alone), apart = f.apart - sum.app.length;
    try {
      return o.change(() => {
        const ch = f.records.length ? c.s.commit(c.w.me, f.records) : undefined, all = ch?.ops.length ? [...sum.all, ch.at] : sum.all, next: Sum = { ...sum, n: sum.n + 1, added: sum.added + f.counts.added, maybe: sum.maybe + f.maybe, here: sum.here + f.counts.agreed + f.counts.corrected, unread: sum.unread + f.counts.unread, apart: sum.apart + apart, by, app: facts.filter((x) => alone.has(x.id)), all };
        return { ok: true, sum: next, ...(all.length ? { change: all.at(-1)! } : {}), line: [M.filed(next.added, next.here, next.unread, next.apart, [...by]), next.maybe ? M.check(next.maybe) : ''].filter(Boolean).join(' ') };
      }, (d) => [save({ ...k, ...more, silent, ...(out.length ? { owed: owed!, unsought: out.map((x) => x.name) } : { owed: undefined, unsought: undefined }), waiting: facts.filter((x) => held.has(x.id)).slice(-WAITING), needs: f.needs.map(({ key, about, kind, ends, issuer, options }) => ({ key, about, kind, ...(ends ? { ends } : {}), ...(issuer ? { issuer: facts.flatMap((x) => (x.is !== 'unread' && x.issuer === issuer ? [x.name] : []))[0] ?? '' } : {}), options })),
        ...gaveNow(facts, wrote), unread: k.unread + f.counts.unread, apart: k.apart + apart, others: k.others + counts.others, ...(k.opened === undefined ? {} : { opened: k.opened + counts.opened }), added: k.added + f.counts.added, ...(d.sum.all.length > sum.all.length ? { last: { change: d.change!, at: o.clock(), added: d.sum.added }, reading: d.sum.all } : {}) }), ...also]);
    } catch (e) { k = before; throw e; }
  };
  /** The step that gave up, by the name of the bank: numbers, and no word of a mail. */
  const gaveNow = (facts: Told[], wrote: Record<string, string>): Pick<MailKept, 'gave'> => {
    const gave = Object.fromEntries(Object.entries(k.gave ?? {}).map(([bank, x]) => [bank, { ...x }])); for (const x of facts) if (x.is === 'unread') { const name = wrote[x.issuer] ?? '', why = x.why ?? 'form', bank = gave[name] ?? {}; gave[name] = { ...bank, [why]: (bank[why] ?? 0) + 1 }; } return Object.keys(gave).length ? { gave } : {};
  };
  /** All that is asked about the mail, in the order in which it is asked: one at a time, and the next one where somebody took the first off the bell. */
  const questions = (c: Ctx): { id: Id; title: string; asks: Asks; mark?: string }[] => {
    const on = mailOn(c), at = (ms: number) => spoken(c.f, livedOn(c.w, wallAt(Math.floor(ms / 60_000), c.w.zone)), c.today), ask = (key: string, title: string, text: string, options: Asks['options'], mark?: number) => ({ ...(mark === undefined ? {} : { mark: String(mark) }), id: MAIL_ASKS, title, asks: { paper: MAIL_ASKS, key, text, options } });
    if (k.left) return [ask(LEFT, M.stopped, M.whatOf, [{ key: 'keep', label: M.keepThem }, { key: 'forget', label: M.takeOut }])];
    if (!on) return [];
    const needs = k.needs.map((n) => ask(n.key, M.wrote(n.issuer ?? ''), n.about === 'whose' ? PAPER.whose(n.kind, n.ends) : PAPER.which(n.kind, n.ends), n.options.map((x) => ({ key: x.key, label: x.name ?? PAPER.option[x.key] ?? x.key }))));
    const x = [...c.s.haps()].filter(toCheck).sort((a, b) => b.when.day.localeCompare(a.when.day) || a.id.localeCompare(b.id));
    const likely = x.map((h, i) => { const sum = h.effects.find((e) => e.kind === 'moves' && e.n! > 0), left = x.length - 1 - i; return ask(`${CHECK}${h.id}`, [nameOf(c.s, h) || M.payment, sum && c.f.money(sum.n!, sum.unit!), spoken(c.f, h.when.day, c.today)].filter(Boolean).join(', '), `${M.likely} ${left ? M.more(left) : ''}`.trim(), [{ key: 'right', label: M.right }, { key: 'wrong', label: M.wrong }]); });
    return [...needs, ...likely, ...(k.ended && !k.ended.said ? [ask(ENDED, M.ended(at(k.ended.at)), M.endedHow, [{ key: 'ok', label: M.endedOk }], k.ended.at)] : [])];
  };
  const question = (c: Ctx) => questions(c)[0] as ReturnType<typeof questions>[number] | undefined;
  /** Why mails were looked at and nothing stands on the page of money, from what this device counts anyway. Not while an account waits for an answer: that is said already. What was taken out is found by the mail's id: a record that is gone keeps it. */
  const nothing = (c: Ctx): string => {
    if (k.added || k.again !== undefined || k.needs.length || !k.have.length) return ''; const ids = new Set(k.have.map((x) => `mail:${x}`)), gone = new Set([...ids].filter((x) => c.s.forgotten.has(x))), here = new Set<string>();
    for (const r of c.s.recs.values()) if (!isThing(r)) for (const s of r.from ?? []) if (ids.has(s.id)) (r.gone ? gone : here).add(s.id);
    return M.nothingBecause({ seen: ids.size, out: [...gone].filter((x) => !here.has(x)).length, here: here.size, unread: k.unread, apart: k.apart, others: k.others, ...(k.opened === undefined ? {} : { opened: k.opened }) });
  };
  /** So many payments were found and wait until somebody says whose the account is. */
  const held = (): number => k.waiting.filter((x) => x.is === 'entry' && !x.app).length;
  const note = (c: Ctx, on: boolean): string => {
    const day = (ms: number) => spoken(c.f, livedOn(c.w, wallAt(Math.floor(ms / 60_000), c.w.zone)), c.today); if (!on) return L.mailNote;
    return k.none ? M.noneNote : k.ended ? M.endedNote(day(k.ended.at)) : k.part !== undefined ? M.partNote(k.added, day(k.part)) : !k.added && held() ? M.found(held()) : k.last ? M.readOn(k.added, day(k.last.at)) : k.after !== undefined ? (Object.keys(k.wrote ?? {}).length ? M.lastSeen : M.lastRead)(day((k.after + 86_400) * 1000)) : L.mailNote;
  };
  /** The stretch before what was read, or none when a year is read. The first reading asks for 90 days, and this begins ten days later than that: what was looked at is not opened twice. */
  const older = (): { after: number; before: number } | undefined => {
    const now = o.clock() / 1000, end = Math.floor(now - YEAR), before = Math.floor(k.back ?? now - FIRST); return before - end < DAY ? undefined : { after: Math.max(end, before - STRETCH), before };
  };
  const load = async () => (o.rules ?? (() => import('./mail-rules.ts')))();
  return {
    /** What the next reading has to know: from when on, and which mails were looked at already. */
    since: () => ({ ...(k.after === undefined ? {} : { after: k.after }), have: k.have, ...(k.hard?.length ? { hard: k.hard } : {}), ...(k.owed ? { left: k.owed } : {}) }),
    /** The same for the past year, stretch by stretch. */
    older: () => { const s = mailOn(o.ctx()) ? older() : undefined; return s && { ...s, have: k.have, ...(k.hard?.length ? { hard: k.hard } : {}) }; },
    /** What came of it so far, in the place of what it would read. */
    row(c: Ctx, on: boolean): MailNow {
      const none = on && !k.none ? missing(k) : undefined, stopped = !on || k.none ? '' : k.ended ? `${M.endedWhy} ${M.kept}` : k.part !== undefined ? [M.stop[k.why ?? 'time'], M.goesOn, k.unsought && k.why !== 'search' ? M.notSought(k.unsought) : ''].filter(Boolean).join(' ') : k.unsought ? `${M.notSought(k.unsought)} ${M.askAgain}` : '', why = on && !k.none && !(far && o.clock() - far.at < STILL) ? nothing(c) : '';
      return { note: note(c, on), ...(none ? { missing: none } : {}), ...(stopped ? { stopped } : {}), ...(why ? { nothing: why } : {}), ...(on && !k.none && (k.again !== undefined || (k.gained && o.clock() - k.gained.at < 3 * DAY * 1000)) ? { news: k.gained && k.again === undefined ? M.better(k.gained.n) : M.looksAgain } : {}), ...(on && k.none ? { offer: M.offer([...c.s.haps()].some((h) => h.from?.some(ofMail))) } : {}), ...(on && k.needs.length ? { waits: held() ? M.wait(held(), !!k.added) : M.asks, asks: { ...question(c)!.asks, text: `${question(c)!.title} ${question(c)!.asks.text}` } } : {}), ...(on && far && o.clock() - far.at < STILL ? { far: { read: far.read, ...(far.of === undefined ? {} : { of: far.of }) } } : {}), ...(on && k.looked && Object.keys(k.wrote ?? {}).length && older() ? { older: true as const } : {}) };
    },
    on: () => mailOn(o.ctx()), state: () => k,
    /** One reading. `also` goes in the same transaction: that this fact was seen. */
    take: (r: MailRead, also: () => Statement[] = () => []): Promise<Done> => inTurn(async () => {
      if (r.back !== undefined) return past(r, r.back);
      const rules = await load();
      if (!mailOn(o.ctx())) { o.change(() => {}, also); return { ok: false }; }                                            // it was stopped, or everything was forgotten, while it was being read
      if (r.skipped) { o.change(() => {}, also); return { ok: true }; }                                                   // nothing was asked, so what was said of the last one still holds
      // No leave is an end only where there was one. The phone says which it is, and one that ends before anything was ever read here did not begin here.
      if (!r.why && (r.end === 'none' || (r.end === 'ended' && mended({ ...k, ended: { at: 0 } }).none))) { const { ended: _, part: __, why: ___, ...rest } = k; now = far = undefined; o.change(() => {}, () => [...also(), save({ ...rest, none: true })]); return { ok: true }; }
      // Google turned down a question in the middle. Whether the leave is over is only known when the phone asks for it anew, and it may be that this mailbox is closed to every app.
      const gone = r.end === 'ended' && !r.why, at = o.clock(), whole = r.end === 'all', { ended: _, part: __, hard: ___, why: _____, none: ______, ...rest } = k, first = whole && !k.looked, wrote = { ...k.wrote, ...namesIn(r) }, sum = now?.from === r.from ? now : sumOf(r.from);
      // `after` is a day over: a mail may be on its way for hours. Between two pieces it stays where it was, so a reading that breaks off looks at the whole time again and passes over what it has seen.
      const more: Partial<MailKept> = { have: seenNow(r), wrote, ...(whole && r.wrote ? { looked: true as const } : {}), ...(whole ? { after: Math.floor(Math.min(r.from, at) / 1000) - 86_400 } : !gone ? { part: at, ...(r.why ? { why: r.why } : {}) } : {}), ...(r.failed?.length ? { hard: r.failed } : {}), ...(r.read === undefined ? {} : { owed: r.left }) };
      // Before it is filed: filing draws every page anew, and they say how far it is.
      const was = k, before = far; far = r.more && r.read !== undefined ? { read: r.read, ...(r.of === undefined ? {} : { of: r.of }), at } : undefined; k = { ...rest, ...(gone ? { ended: was.ended ?? { at } } : {}) };
      let d: ReturnType<typeof file>; try { d = file(rules, r.facts, r, more, sum, also()); } catch (e) { k = was; far = before; throw e; }
      // Everything was looked at once more, and came to its end: how much more it was is said, here and on the page for some days.
      if (whole && k.again !== undefined) { const { again, ...now } = k; o.change(() => {}, () => [save({ ...now, gained: { n: Math.max(0, k.added - again!), at } })]); } const better = whole && was.again !== undefined ? M.better(k.gained?.n ?? 0) : '';
      now = r.more ? d.sum : undefined; if (!r.more) log(rules, r); const told = (better && [better, d.sum.maybe ? M.check(d.sum.maybe) : ''].filter(Boolean).join(' ')) || [first && Object.keys(wrote).length ? M.theyWrote(Object.values(wrote)) : '', d.line, first ? missing(k)?.line : ''].filter(Boolean).join(' ') || (whole && !k.unsought ? M.nothingNew : '');
      const { sum: ____, ...said } = d; return { ...said, line: [told, whole ? (k.unsought ? `${M.notSought(k.unsought)} ${M.askAgain}` : sum.n || sum.was || was.unsought ? M.toTheEnd : '') : gone ? M.endedHow : r.more ? '' : `${M.stop[r.why ?? 'time']} ${M.goesOn}`, k.needs.length ? M.asks : ''].filter(Boolean).join(' ') };
    }),
    answer: (key: string, option: string): Promise<Done> => inTurn(async () => {
      if (key.startsWith(CHECK)) { const d = option === 'right' || option === 'wrong' ? o.change(() => checked(o.ctx(), key.slice(CHECK.length), option === 'right')) : { ok: false }, next = question(o.ctx()); return { ...d, ...(d.ok && next ? { asks: next.asks } : {}) }; }
      if (key === ENDED) { if (k.ended) { const next = { ...k, ended: { ...k.ended, said: true as const } }; o.change(() => {}, () => [save(next)]); } return { ok: true }; }
      if (key === LEFT) { if (!k.left) return { ok: false }; const d = option === 'forget' ? takeOut() : { ok: true }; o.change(() => {}, () => [save(EMPTY())]); return d; }
      const n = k.needs[0]; if (!n || n.key !== key || !n.options.some((x) => x.key === option)) return { ok: false };
      const rules = await load(), d = file(rules, [], { others: 0, opened: 0 }, { answers: { ...k.answers, [key]: option } }, sumOf()), next = question(o.ctx());
      return option === 'not mine' ? { ok: true, line: M.notYours, ...(next ? { asks: next.asks } : {}) } : { ok: true, ...(d.change ? { change: d.change } : {}), ...(d.sum.added ? { line: d.line ?? '' } : {}), ...(next ? { asks: next.asks } : {}) };
    }),
    /** The bell asks the first of them that was not taken off it. */ open: questions,
    /** It is connected, anew or again: nothing of an earlier leave is held against it. */
    began(): Pick<Done, 'asks'> { const { ended: _, left: __, none: ___, ...rest } = k; o.change(() => {}, () => [save(rest)]); return {}; },
    /** It is stopped. What waited for an answer goes, and what was filed is asked about. */
    stopped(): Pick<Done, 'asks' | 'line'> { now = year = far = undefined; const some = [...o.ctx().s.haps()].some((h) => h.from?.some(ofMail)); o.change(() => {}, () => [save({ ...EMPTY(), ...(some ? { left: true as const } : {}) })]); const asks = question(o.ctx())?.asks; return { line: M.stopped, ...(asks ? { asks } : {}) }; },
    takeOut: (): Done => takeOut(),
    clear() { k = EMPTY(); now = year = far = undefined; },
  };
  /** Each from the earlier of the two days. 0 is the last 90 days. */
  function earliest(a: Record<string, number> = {}, b: Record<string, number>): Record<string, number> { const day = (n: number) => n || Math.floor(o.clock() / 1000) - STRETCH; return { ...a, ...Object.fromEntries(Object.entries(b).map(([d, n]) => [d, d in a ? Math.min(day(a[d]), day(n)) : n])) }; }
  function namesIn(r: MailRead): Record<string, string> { return Object.fromEntries(Object.entries(r.wrote ?? {}).map(([id, x]) => [id, x.name])); }
  function seenNow(r: MailRead): string[] { return [...new Set([...k.have, ...r.seen])].slice(-IDS); }
  /** Why it stopped, and what Google said on the way: kinds and counts, on this device and nowhere else. */
  function log(rules: Rules, r: MailRead): void { const what = rules.mailLog(r); if (what) o.note?.(what); }
  /** One stretch of the past, or a piece of it. It says nothing of what comes next: a bill or a notice from last spring is no news, and only what was paid counts. */
  async function past(r: MailRead, from: number): Promise<Done> {
    const rules = await load(); if (!mailOn(o.ctx())) return { ok: false };
    // A few that did not come are asked for once more at once: the same stretch comes again, and what was seen is passed over.
    const broke = r.end !== 'all' && !r.more && !(r.why === 'some' && r.failed?.length), sum = year ?? sumOf(), { hard: _, ...rest } = k, was = k; k = rest;
    let d: ReturnType<typeof file>; try { d = file(rules, r.facts.filter((f) => f.is !== 'coming' && f.is !== 'bill'), r, { have: seenNow(r), wrote: { ...k.wrote, ...namesIn(r) }, ...(r.end === 'all' ? { back: from } : {}), ...(r.left ? { owed: earliest(k.owed, r.left) } : {}), ...(r.failed?.length ? { hard: r.failed } : {}) }, sum); } catch (e) { k = was; throw e; }
    if (!r.more) log(rules, r); const full = k.waiting.length > ENOUGH, more = !broke && !full && !!older(); year = more ? d.sum : undefined;
    return { ok: true, ...(!more && d.change ? { change: d.change } : {}), line: [d.line, broke ? M.stop[r.why ?? 'time'] : '', broke || (full && older()) ? M.restLater : '', !more && k.unsought && !(broke && r.why === 'search') ? M.notSought(k.unsought) : '', k.needs.length ? M.asks : ''].filter(Boolean).join(' ') || M.nothingOlder, ...(more ? { more: true as const } : {}) };
  }
  /** What came from mails alone goes, as one change. What a statement or the person also told stays, without the mail behind it. */
  function takeOut(): Done {
    const c = o.ctx(), ops: ((Rec | { id: Id; gone: true }))[] = [...c.s.haps()].filter((h) => h.from?.some(ofMail)).map((h: Happening) => (onlyMail(h) && !changed(c, h) ? { id: h.id, gone: true as const } : { ...h, from: h.from!.filter((s) => !ofMail(s)) }));
    return o.change(() => { const ch = c.s.commit(c.w.me, ops); return { ok: true, ...(ch.ops.length ? { change: ch.at } : {}), line: M.tookOut(ops.length) }; });
  }
}
