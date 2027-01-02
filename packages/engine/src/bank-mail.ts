// What was read in bank mails, on its way to the records. The mails themselves never come here: only what each one says happened, its id, and the one sentence it stands in.
// One reading is one change. An account that a bank writes about to this person's own address is theirs (docs/decisions/275). Where several could be meant, the question shows the payments, and until the answer nothing of them counts.
import { type Happening, type Id, isThing, livedOn, type Rec, toCheck, wallAt, isMemory, type Thing } from '@vidura/core';
import { byName } from '@vidura/money/payee-id';
import type { Answers, Loose, MailBox as ReadBox, MailTold as Told, Need } from '@vidura/money';
import { nameOf } from './answers/rows.ts';
import type { Asks, Done, MailOf } from './api.ts';
import { boxOf, mailOf as behind, mailsOf } from './behind.ts';
import { spoken, upper } from './format.ts';
import { L } from './lines.ts';
import { M } from './mail-lines.ts';
import { currencyOf } from './place.ts';
import { keep, type Statement } from './saved.ts';
import type { Ctx } from './views/types.ts';
import type { MailAt, MailNow, Missing } from './views/you.ts';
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
  /** From mails that do not say which account, and the question about them. `of`: which mails. A question from before 1 January 2027 has none, and is worked out anew. */
  waiting: Told[]; needs: Pick<Need, 'key' | 'kind' | 'ends' | 'bank' | 'of' | 'options'>[]; answers: Answers;
  /** Which bank an account is at, by its own mails. Where payments without a number went, by the key of the question, with every account they stood on. The keys that are to be asked again. And what is left out by an answer, by its name. */
  banks?: Record<Id, string>; loose?: Record<string, Loose & { was?: Id[] }>; ask?: string[]; /** Accounts that the mails were the first to tell of, and when they were added. */ made?: { id: Id; at: number }[]; apartFrom?: Record<string, string>;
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
  /** How the bank writes the person's own name, from the head of its mails: a payment to that name is no spending (own.ts). */
  name?: string;
  /** The address of each mailbox that was read here, as Google gave it, with the ids of the mails found in it: "Open the mail" names it, so that the right account opens (the owner, 2 January 2027). It is in no record, goes to no other device, and goes when mail is stopped. */
  boxes?: Record<string, string[]>;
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
const CHECK = 'check:', AGAIN = 'again:', THEIRS = 'theirs:', BACK = 'back:', PLACE = 'place:', BILL = 'bill:', ENDED = 'ended', LEFT = 'left', IDS = 5000, WAITING = 1500, SHOWN = 3, REST = 40;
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
const changed = (c: Ctx, h: Happening): boolean => { const by = c.s.regs.get(h.id); return !!by && ['when', ...(byName(h.effects) ? [] : ['effects']), 'text', 'thing', 'state', 'about'].some((f) => by[f] && by[f].src !== by.act?.src && by[f].src !== by.from?.src); };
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
  /** Names that are the person's own: the one on their record, and the one they want to be called by. */
  const known = (rules: Rules, c: Ctx) => ({ s: c.s, me: c.w.me, pack: rules.packFor(currencyOf(c.s, o.locale, o.zone)), today: c.today, now: c.now, names: [c.s.find(c.w.me)?.name ?? '', c.address, k.name ?? ''].filter((x) => x && !/^(?:me|you|sir|madam|ma['’]am)$/i.test(x)) });
  /** Files what is new, with what waited, as one change, and adds it to the reading it is a piece of. */
  const file = (rules: Rules, news: Told[], counts: Pick<ReadBox, 'others' | 'opened' | 'name'>, more: Partial<MailKept>, sum: Sum, also: Statement[] = [], goesOn = false, place?: { id: Id; is: string }): Done & { sum: Sum } => {
    if (counts.name) k = { ...k, name: counts.name }; const waits = [...k.waiting, ...sum.app], facts = [...waits, ...news.filter((f) => !waits.some((w) => w.id === f.id))], c = o.ctx(), before = k, wrote = more.wrote ?? k.wrote ?? {}, owed = 'owed' in more ? more.owed : k.owed, out = rules.sendersOf(Object.keys(owed ?? {})), silent = theirs(rules, c).filter((x) => !wrote[x.id] && !out.some((y) => y.id === x.id)).map((x) => x.name), by = new Map(sum.by); for (const x of facts) if (x.is === 'unread') by.set(wrote[x.issuer] ?? '', (by.get(wrote[x.issuer] ?? '') ?? 0) + 1);
    const answers = more.answers ?? k.answers, again = (k.ask ?? []).flatMap((key) => k.loose?.[key] ?? []), f = rules.proposeMail(facts, known(rules, c), answers, { more: goesOn, banks: k.banks ?? {}, again, ...(place ? { place } : {}) }), held = new Set(f.held), alone = new Set(f.alone), apart = f.apart - sum.app.length;
    try {
      return o.change(() => {
        const ch = f.records.length ? c.s.commit(c.w.me, f.records) : undefined, all = ch?.ops.length ? [...sum.all, ch.at] : sum.all, next: Sum = { ...sum, n: sum.n + 1, added: sum.added + f.counts.added, maybe: sum.maybe + f.maybe, here: sum.here + f.counts.agreed + f.counts.corrected, unread: sum.unread + f.counts.unread, apart: sum.apart + apart, by, app: facts.filter((x) => alone.has(x.id)), all };
        return { ok: true, sum: next, ...(all.length ? { change: all.at(-1)! } : {}), line: [M.filed(next.added, next.here, next.unread, next.apart, [...by]), next.maybe ? M.check(next.maybe) : '', goesOn ? '' : M.waiting(facts.filter((x) => held.has(x.id) && x.is === 'entry').length, next.added > 0)].filter(Boolean).join(' ') };
      }, (d) => [save({ ...k, ...more, silent, ...(out.length ? { owed: owed!, unsought: out.map((x) => x.name) } : { owed: undefined, unsought: undefined }), waiting: facts.filter((x) => held.has(x.id)).slice(-WAITING), needs: f.needs.map(({ key, kind, ends, bank, of, options }) => ({ key, kind, ...(ends ? { ends } : {}), ...(bank ? { bank } : {}), of: of ?? [], options })), banks: f.banks, ...(f.made.length ? { made: [...(k.made ?? []).filter((x) => !f.made.includes(x.id)), ...f.made.map((id) => ({ id, at: o.clock() }))] } : {}), loose: looseNow(f.loose, answers), ask: (k.ask ?? []).filter((key) => !answers[key]),
        ...gaveNow(facts, wrote), unread: k.unread + f.counts.unread, apart: k.apart + apart, others: k.others + counts.others, ...(k.opened === undefined ? {} : { opened: k.opened + counts.opened }), added: k.added + f.counts.added, ...(d.sum.all.length > sum.all.length ? { last: { change: d.change!, at: o.clock(), added: d.sum.added }, reading: d.sum.all } : {}) }), ...also]);
    } catch (e) { k = before; throw e; }
  };
  /** The step that gave up, by the name of the bank: numbers, and no word of a mail. */
  const gaveNow = (facts: Told[], wrote: Record<string, string>): Pick<MailKept, 'gave'> => {
    const gave = Object.fromEntries(Object.entries(k.gave ?? {}).map(([bank, x]) => [bank, { ...x }])); for (const x of facts) if (x.is === 'unread') { const name = wrote[x.issuer] ?? '', why = x.why ?? 'form', bank = gave[name] ?? {}; gave[name] = { ...bank, [why]: (bank[why] ?? 0) + 1 }; } return Object.keys(gave).length ? { gave } : {};
  };
  /** Where the payments without a number stand by now. The account they stood on before is kept as well: an Undo may have brought them back to it. */
  const looseNow = (now: Record<string, Loose>, answers: Answers): NonNullable<MailKept['loose']> => {
    const all = Object.fromEntries(Object.entries(k.loose ?? {}).filter(([key]) => answers[key] !== 'not mine')); for (const [key, x] of Object.entries(now)) { const old = all[key]; all[key] = { ...x, of: [...new Set([...old?.of ?? [], ...x.of])].slice(-IDS / 10), ...(old ? { was: [...new Set([...old.was ?? [], old.at])] } : {}) }; } return all;
  };
  /** The payments that a question is about, the newest first: those that wait, or those that stand somewhere and are asked about again. */
  const about = (c: Ctx, of: Id[], bank: string): { text: string; mail: MailOf | null }[] => {
    const ids = new Set(of), seen = new Set<Id>(), line = (day: string, n: number, unit: string, who: string, back: string, mail: MailOf | undefined) => ({ day, mail: mail ?? null, text: M.paid(c.f.money(Math.abs(n), unit), n < 0 ? 'to' : 'from', who === bank ? '' : who, spoken(c.f, day, c.today), back) });
    const waits = k.waiting.flatMap((x) => { if (!ids.has(x.id) || seen.has(x.id) || x.is === 'unread') return []; seen.add(x.id); return x.is === 'entry' ? [x.line.foreign ? line(x.line.day, x.line.foreign.n, x.line.foreign.unit, x.line.payee, '', behind(c, x.id, x.line.words)) : line(x.line.day, x.line.n, x.unit, x.line.payee, '', behind(c, x.id, x.line.words))] : [line(x.day, -x.money.n, x.money.unit, x.payee, x.is === 'bill' ? M.isBill : M.toCome, behind(c, x.id, x.words))]; });
    const there = [...c.s.haps()].flatMap((h) => { const s = h.from?.find((y) => ids.has(y.id) && !seen.has(y.id)), e = h.effects.find((y) => y.kind === 'moves' && ['account', 'loan'].includes(c.s.find(y.thing)?.line?.kind ?? '')); return s && e ? [line(h.when.day, e.n!, e.unit!, nameOf(c.s, h), '', behind(c, s.id, s.words) ?? mailsOf(c, h)[0])] : []; });
    return [...waits, ...there].sort((a, b) => b.day.localeCompare(a.day));
  };
  /** Some lines of it with the mail behind each, and the others behind a tap. */
  const listed = (all: ReturnType<typeof about>): Pick<Asks, 'shown' | 'mails' | 'rest'> => { const rest = all.slice(SHOWN), texts = (xs: typeof all) => xs.map((x) => x.text), mails = all.slice(0, SHOWN + REST).map((x) => x.mail); return { shown: texts(all.slice(0, SHOWN)), ...(mails.some(Boolean) ? { mails } : {}), ...(rest.length ? { rest: { label: M.others(rest.length), rows: [...texts(rest.slice(0, REST)), ...(rest.length > REST ? [M.older(rest.length - REST)] : [])] } } : {}) }; };
  /** All that is asked about the mail, in the order in which it is asked: one at a time, and the next one where somebody took the first off the bell. */
  const questions = (c: Ctx): { id: Id; title: string; asks: Asks; mark?: string }[] => {
    const on = mailOn(c), at = (ms: number) => spoken(c.f, livedOn(c.w, wallAt(Math.floor(ms / 60_000), c.w.zone)), c.today), ask = (key: string, title: string, text: string, options: Asks['options'], mark?: number, mail?: MailOf) => ({ ...(mark === undefined ? {} : { mark: String(mark) }), id: MAIL_ASKS, title, asks: { paper: MAIL_ASKS, key, text, ...(key.startsWith(CHECK) ? { of: [key.slice(CHECK.length)] } : {}), ...(mail ? { mails: [mail] } : {}), options } });
    if (k.left) return [ask(LEFT, M.stopped, M.whatOf, [{ key: 'keep', label: M.keepThem }, { key: 'forget', label: M.takeOut }])];
    if (!on) return [];
    const needs = k.needs.filter((n) => n.of).map((n) => {
      const all = about(c, n.of!, n.bank ?? ''), again = !!k.ask?.includes(n.key), q = ask(n.key, M.which(n.kind, all.length, n.bank ?? '', n.ends), [M.wroteOf(n.bank ?? '', all.length, n.ends), again ? M.standNow(all.length) : M.notYet(all.length)].join(' '), n.options.map((x) => ({ key: x.key, label: x.key === 'new' ? M.another(x.name ?? '') : x.key === 'not mine' ? M.leaveOut(all.length) : x.name ?? x.key })));
      return { ...q, asks: { ...q.asks, ...listed(all), note: M.holds(n.bank ?? '', n.ends) } };
    });
    const x = [...c.s.haps()].filter(toCheck).sort((a, b) => b.when.day.localeCompare(a.when.day) || a.id.localeCompare(b.id));
    const likely = x.map((h, i) => { const sum = h.effects.find((e) => e.kind === 'moves' && e.n! > 0), left = x.length - 1 - i; return ask(`${CHECK}${h.id}`, [nameOf(c.s, h) || M.payment, sum && c.f.money(sum.n!, sum.unit!), spoken(c.f, h.when.day, c.today)].filter(Boolean).join(', '), `${M.likely} ${left ? M.more(left) : ''}`.trim(), [{ key: 'right', label: M.right }, { key: 'wrong', label: M.wrong }], undefined, mailsOf(c, h)[0]); });
    return [...needs, ...places(c).map(({ t, of, key, title, text, lines, options }) => ({ id: MAIL_ASKS, title, mark: t.id, asks: { paper: MAIL_ASKS, key, text, ...lines, options, note: M.placeHolds, of } })), ...likely, ...(k.ended && !k.ended.said ? [ask(ENDED, M.ended(at(k.ended.at)), M.endedHow, [{ key: 'ok', label: M.endedOk }], k.ended.at)] : [])];
  };
  /** What stands under their own name at a place that they have not named yet. */
  const places = (c: Ctx) => [...c.s.things('line')].filter((t) => t.id.startsWith(PLACE) && t.state === 'waiting').flatMap((t) => {
    const hs = [...c.s.touching(t.id)].filter((h) => h.state === 'done').sort((a, b) => b.when.day.localeCompare(a.when.day)); if (!hs.length) return [];
    // Where it does not stand on the place itself, the name is only a part of theirs, and it is asked whether that is them.
    const sure = hs.some((h) => h.effects.some((e) => e.thing === t.id && e.kind === 'moves')), held = (h: Happening) => h.effects.find((e) => e.kind === 'moves' && e.thing !== t.id && ['account', 'loan'].includes(c.s.find(e.thing)?.line?.kind ?? '')), out = hs.some((h) => (held(h)?.n ?? 0) < 0), all = about(c, hs.flatMap((h) => h.from?.[0]?.id ?? []), ''), own = new Set(hs.map((h) => held(h)?.thing));
    const theirs = [...c.s.things('line')].filter((x) => !x.with && x.state !== 'dropped' && !x.about && !own.has(x.id) && ((x.line?.kind === 'account' && !x.id.startsWith(PLACE)) || (!out && !t.text && x.line?.kind === 'fund' && x.id.startsWith(PLACE)))).slice(0, 4);
    const says = (what: string) => (sure ? upper(what) : M.itsMe(what, out));
    return [{ t, of: hs.slice(0, SHOWN).map((h) => h.id), key: t.id, title: sure ? M.place(all.length, out) : M.isItYou(nameOf(c.s, hs[0])), text: [t.text ? M.placeAt(t.text, all.length, out) : M.noPlace(all.length, out), sure ? M.notCounted(all.length, out) : M.tillThen(all.length, out)].join(' '), lines: listed(all),
      // Money that came back from an investment which they have named already: that one stands here, and "an investment" beside it would be the same answer twice.
      options: [...theirs.map((x) => ({ key: x.id, label: says(M.myOwn(x.name)) })), { key: 'own', label: says(M.placeIs.own) }, ...(theirs.some((x) => x.line?.kind === 'fund') ? [] : [{ key: 'invest', label: says(M.placeIs.invest) }]), { key: 'other', label: sure ? M.placeIs.other(out) : M.placeIs.nobody }] }];
  });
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
      const open = questions(c).find((q) => q.asks.key.startsWith(PLACE) || k.needs.some((n) => n.key === q.asks.key)), outs = leftOut(c), made = (k.made ?? []).flatMap((x) => { const t = o.clock() - x.at < 3 * DAY * 1000 ? c.s.find(x.id) : undefined; return t && t.state !== 'dropped' ? [{ id: t.id, name: t.name }] : []; }).sort((a, b) => a.name.localeCompare(b.name)), none = on && !k.none ? missing(k) : undefined, stopped = !on || k.none ? '' : k.ended ? `${M.endedWhy} ${M.kept}` : k.part !== undefined ? [M.stop[k.why ?? 'time'], M.goesOn, k.unsought && k.why !== 'search' ? M.notSought(k.unsought) : ''].filter(Boolean).join(' ') : k.unsought ? `${M.notSought(k.unsought)} ${M.askAgain}` : '', why = on && !k.none && !(far && o.clock() - far.at < STILL) ? nothing(c) : '';
      return { note: note(c, on), ...(none ? { missing: none } : {}), ...(stopped ? { stopped } : {}), ...(why ? { nothing: why } : {}), ...(on && !k.none && (k.again !== undefined || (k.gained?.n && o.clock() - k.gained.at < 3 * DAY * 1000)) ? { news: k.gained && k.again === undefined ? M.better(k.gained.n) : M.looksAgain } : {}), ...(on && k.none ? { offer: M.offer([...c.s.haps()].some((h) => h.from?.some(ofMail))) } : {}), ...(on && open ? { waits: open.title, asked: M.asks(k.needs.filter((n) => n.of).length + places(c).length), asks: open.asks } : {}), ...(outs.length && on ? { outs } : {}), ...(made.length && on ? { made: { text: M.made(made.length), accounts: made } } : {}), ...(on && far && o.clock() - far.at < STILL ? { far: { read: far.read, ...(far.of === undefined ? {} : { of: far.of }) } } : {}), ...(on && k.looked && Object.keys(k.wrote ?? {}).length && older() ? { older: true as const } : {}) };
    },
    on: () => mailOn(o.ctx()), state: () => k, /** A reading goes on: what a later mail may answer is not asked. */ reading: (): boolean => !!far && o.clock() - far.at < STILL,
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
      const more: Partial<MailKept> = { have: seenNow(r), ...boxesNow(r), wrote, ...(whole && r.wrote ? { looked: true as const } : {}), ...(whole ? { after: Math.floor(Math.min(r.from, at) / 1000) - 86_400 } : !gone ? { part: at, ...(r.why ? { why: r.why } : {}) } : {}), ...(r.failed?.length ? { hard: r.failed } : {}), ...(r.read === undefined ? {} : { owed: r.left }) };
      // Before it is filed: filing draws every page anew, and they say how far it is.
      const was = k, before = far; far = r.more && r.read !== undefined ? { read: r.read, ...(r.of === undefined ? {} : { of: r.of }), at } : undefined; k = { ...rest, ...(gone ? { ended: was.ended ?? { at } } : {}) };
      let d: ReturnType<typeof file>; try { d = file(rules, r.facts, r, more, sum, also(), !!r.more); } catch (e) { k = was; far = before; throw e; }
      // Everything was looked at once more, and came to its end: how much more it was is said, here and on the page for some days.
      if (whole && k.again !== undefined) { const { again, ...now } = k; o.change(() => {}, () => [save({ ...now, gained: { n: Math.max(0, k.added - again!), at } })]); } const better = whole && was.again !== undefined && k.gained?.n ? M.better(k.gained.n) : '';
      now = r.more ? d.sum : undefined; if (!r.more) log(rules, r); const told = (better && [better, d.sum.maybe ? M.check(d.sum.maybe) : ''].filter(Boolean).join(' ')) || [first && Object.keys(wrote).length ? M.theyWrote(Object.values(wrote)) : '', d.line, first ? missing(k)?.line : ''].filter(Boolean).join(' ') || (whole && !k.unsought ? M.nothingNew : '');
      const { sum: ____, ...said } = d; return { ...said, line: [told, whole ? (k.unsought ? `${M.notSought(k.unsought)} ${M.askAgain}` : sum.n || sum.was || was.unsought ? M.toTheEnd : '') : gone ? M.endedHow : r.more ? '' : `${M.stop[r.why ?? 'time']} ${M.goesOn}`].filter(Boolean).join(' ') };
    }),
    answer: (key: string, option: string): Promise<Done> => inTurn(async () => {
      if (key.startsWith(CHECK)) { const d = option === 'right' || option === 'wrong' ? o.change(() => checked(o.ctx(), key.slice(CHECK.length), option === 'right')) : { ok: false }, next = question(o.ctx()); return { ...d, ...(d.ok && next ? { asks: next.asks } : {}) }; }
      if (key === ENDED) { if (k.ended) { const next = { ...k, ended: { ...k.ended, said: true as const } }; o.change(() => {}, () => [save(next)]); } return { ok: true }; }
      if (key === LEFT) { if (!k.left) return { ok: false }; const d = option === 'forget' ? takeOut() : { ok: true }; o.change(() => {}, () => [save(EMPTY())]); return d; }
      if (key.startsWith(AGAIN)) { const at = key.slice(AGAIN.length); if (!k.loose?.[at]) return { ok: false }; const { [at]: _, ...answers } = k.answers, rules = await load(), was = k; k = { ...k, ask: [...new Set([...k.ask ?? [], at])] }; try { file(rules, [], { others: 0, opened: 0 }, { answers }, sumOf()); } catch (e) { k = was; throw e; } const next = questions(o.ctx()).find((q) => q.asks.key === at); return { ok: true, ...(next ? { asks: { ...next.asks, title: next.title } } : {}) }; }
      if (key.startsWith(PLACE)) { const t = o.ctx().s.find(key); if (!t?.line) return { ok: false }; const rules = await load(), d = file(rules, [], { others: 0, opened: 0 }, {}, sumOf(), [], false, { id: key, is: option }); if (!d.change) return { ok: false }; const next = questions(o.ctx()).find((q) => (option === 'again' ? q.asks.key === key : q.asks.key.startsWith(PLACE))); return { ok: true, change: d.change, ...(option === 'again' ? {} : { line: option === 'invest' ? M.nowInvest : option === 'other' ? M.nowCounts : M.nowOwn }), ...(next ? { asks: { ...next.asks, title: next.title } } : {}) }; }
      if (key.startsWith(BILL)) { const rules = await load(), c = o.ctx(), d = new rules.Draft(known(rules, c)); rules.notBill(d, key.slice(BILL.length), { id: `tap:${c.id()}`, at: c.now }); return o.change(() => { const ch = c.s.commit(c.w.me, d.records()); return ch.ops.length ? { ok: true, change: ch.at, line: M.noBill } : { ok: false }; }); }
      if (key.startsWith(THEIRS)) return theirsNot(key.slice(THEIRS.length)); if (key.startsWith(BACK)) return takeBack(key.slice(BACK.length));
      const n = k.needs.find((x) => x.key === key); if (!n || !n.options.some((x) => x.key === option)) return { ok: false };
      const rules = await load(), d = file(rules, [], { others: 0, opened: 0 }, { answers: { ...k.answers, [key]: option }, ...(option === 'not mine' ? { apartFrom: { ...k.apartFrom, [key]: M.noNumber(n.bank ?? '', n.ends) } } : {}) }, sumOf()), next = question(o.ctx());
      return option === 'not mine' ? { ok: true, ...(d.change ? { change: d.change } : {}), line: M.notYours(n.bank ?? '', n.ends), ...(next ? { asks: next.asks } : {}) } : { ok: true, ...(d.change ? { change: d.change } : {}), line: d.sum.added ? d.line ?? '' : M.saidSo, ...(next ? { asks: next.asks } : {}) };
    }),
    /** What waited under a question of an older version is worked out at once, and not with the next reading. */
    settle: (): Promise<unknown> => inTurn(async () => { unlearn(); if (!mailOn(o.ctx()) || !k.needs.some((n) => !n.of)) return; const rules = await load(); file(rules, [], { others: 0, opened: 0 }, {}, sumOf()); }),
    /** On the page of an account: which mails without a number are counted there, and the way out where it is not theirs. */
    at(c: Ctx, t: Thing): MailAt | undefined {
      if (!mailOn(c) || t.state === 'dropped') return undefined; const on = c.s.touching(t.id), rows: MailAt['rows'] = [];
      if (t.id.startsWith(PLACE)) return t.state === 'waiting' ? undefined : { rows: [{ key: t.id, option: 'again', text: [t.line?.kind === 'fund' ? M.investIs : t.state === 'done' ? M.otherIs : M.ownIs, M.placeHeld].join(' '), label: M.askAnew }] };
      for (const [key, x] of Object.entries(k.loose ?? {})) { const ids = new Set(x.of), n = on.filter((h) => h.from?.some((s) => ids.has(s.id))).length; if (n && !k.ask?.includes(key)) rows.push({ key: `${AGAIN}${key}`, option: 'again', text: M.countedHere(x.g.name, n, x.g.ends), label: M.askAnew }); }
      if (t.via === 'read' && on.some(onlyMail) && !on.some((h) => h.from?.some((s) => s.as === 'statement' || s.as === 'said'))) rows.push({ key: `${THEIRS}${t.id}`, option: 'not mine', text: M.fromMails, label: M.notMine });
      return rows.length ? { rows } : undefined;
    },
    /** On the page of a payment: that it is taken for a card's bill, whether it is counted, and the way out. */
    pay(c: Ctx, h: Happening): MailAt | undefined {
      const to = h.effects.find((e) => e.kind === 'moves' && e.n! > 0), from = h.effects.find((e) => e.kind === 'moves' && e.n! < 0), t = c.s.find(to?.thing), is = (x: string) => !!t && new RegExp(`^(?:line:)?${x}(?:[-~]|$)`).test(t.id), counted = is('card-bills'); if (h.state !== 'done' || !h.from?.length || !h.from.every(ofMail) || c.s.find(from?.thing)?.line?.kind !== 'account' || !(counted || is('card-payments') || (t?.line?.kind === 'loan' && !t.about && t.ends?.length))) return undefined;
      return { rows: [{ key: `${BILL}${h.id}`, option: 'not', text: counted ? M.billCounts : M.billNot, label: M.wasElse }] };
    },
    /** In which mailbox it was read. */ box: (gmail: string): string | undefined => (mailOn(o.ctx()) ? boxOf(k.boxes, gmail) : undefined), unlearn,
    /** The bell asks the first of them that was not taken off it. */ open: questions,
    /** It is connected, anew or again: nothing of an earlier leave is held against it. */
    began(): Pick<Done, 'asks'> { const { ended: _, left: __, none: ___, ...rest } = k; o.change(() => {}, () => [save(rest)]); return {}; },
    /** It is stopped. What waited for an answer goes, and what was filed is asked about. */
    stopped(): Pick<Done, 'asks' | 'line'> { now = year = far = undefined; const some = [...o.ctx().s.haps()].some((h) => h.from?.some(ofMail)); o.change(() => {}, () => [save({ ...EMPTY(), ...(some ? { left: true as const } : {}) })]); const asks = question(o.ctx())?.asks; return { line: M.stopped, ...(asks ? { asks } : {}) }; },
    takeOut: (): Done => takeOut(),
    clear() { k = EMPTY(); now = year = far = undefined; },
  };
  /** Accounts that are not theirs, and mails that an answer left out. Each can be taken in again. */
  function leftOut(c: Ctx): NonNullable<MailNow['outs']> {
    return [...[...c.s.things('line')].filter((t) => t.state === 'dropped' && t.via === 'read' && t.id.startsWith('account:') && !t.with).map((t) => ({ key: `${BACK}${t.id}`, text: M.isOut(t.name), label: M.isMine })), ...Object.entries(k.apartFrom ?? {}).filter(([key]) => k.answers[key] === 'not mine').map(([key, name]) => ({ key: `${BACK}${key}`, text: M.isOut(name), label: M.askAnew }))];
  }
  /** The account is somebody else's: it goes with all that only its mails told, as one change, and stays away on every device. */
  function theirsNot(id: Id): Done {
    const c = o.ctx(), t = c.s.find(id); if (!t?.line || t.via !== 'read' || t.state === 'dropped') return { ok: false }; const all = [...c.s.touching(id)].filter(onlyMail);
    return o.change(() => { const ch = c.s.commit(c.w.me, [...all.map((h) => ({ id: h.id, gone: true as const })), { ...t, state: 'dropped' as const, closed: c.now }]); return { ok: true, change: ch.at, line: M.wentOut(t.name, all.length) }; });
  }
  function takeBack(id: string): Done {
    const c = o.ctx(), t = c.s.find(id); if (t?.state === 'dropped') { const { state: _, closed: __, ...r } = t; return o.change(() => { const ch = c.s.commit(c.w.me, [r]); return { ok: true, change: ch.at, line: M.inAgain }; }); }
    if (k.answers[id] !== 'not mine') return { ok: false }; const { [id]: _, ...answers } = k.answers, { [id]: __, ...apartFrom } = k.apartFrom ?? {}; o.change(() => {}, () => [save({ ...k, answers, apartFrom })]); return { ok: true, line: M.askedNext };
  }
  /** Each from the earlier of the two days. 0 is the last 90 days. */
  function earliest(a: Record<string, number> = {}, b: Record<string, number>): Record<string, number> { const day = (n: number) => n || Math.floor(o.clock() / 1000) - STRETCH; return { ...a, ...Object.fromEntries(Object.entries(b).map(([d, n]) => [d, d in a ? Math.min(day(a[d]), day(n)) : n])) }; }
  /** What was read before the address was kept is taken to lie in the first mailbox that gives its own. */
  function boxesNow(r: MailRead): Pick<MailKept, 'boxes'> {
    const at = r.me; if (typeof at !== 'string' || at.length > 320 || !/^[^\s@]+@[^\s@]+$/.test(at)) return {}; const ids = (r.facts as { id: Id }[]).map((f) => f.id.replace(/^mail:/, '')), old = k.boxes ? k.boxes[at] ?? [] : k.have;
    return { boxes: { ...k.boxes, [at]: [...new Set([...old, ...ids])].slice(-IDS) } };
  }
  /** Mail was stopped on another device. Then the address goes here too. */
  function unlearn(): void { if (!k.boxes || mailOn(o.ctx())) return; const { boxes: _, ...rest } = k; o.change(() => {}, () => [save(rest)]); }
  function namesIn(r: MailRead): Record<string, string> { return Object.fromEntries(Object.entries(r.wrote ?? {}).map(([id, x]) => [id, x.name])); }
  function seenNow(r: MailRead): string[] { return [...new Set([...k.have, ...r.seen])].slice(-IDS); }
  /** Why it stopped, and what Google said on the way: kinds and counts, on this device and nowhere else. */
  function log(rules: Rules, r: MailRead): void { const what = rules.mailLog(r); if (what) o.note?.(what); }
  /** One stretch of the past, or a piece of it. It says nothing of what comes next: a bill or a notice from last spring is no news, and only what was paid counts. */
  async function past(r: MailRead, from: number): Promise<Done> {
    const rules = await load(); if (!mailOn(o.ctx())) return { ok: false };
    // A few that did not come are asked for once more at once: the same stretch comes again, and what was seen is passed over.
    const broke = r.end !== 'all' && !r.more && !(r.why === 'some' && r.failed?.length), sum = year ?? sumOf(), { hard: _, ...rest } = k, was = k; k = rest;
    let d: ReturnType<typeof file>; try { d = file(rules, r.facts.filter((f) => f.is !== 'coming' && f.is !== 'bill'), r, { have: seenNow(r), ...boxesNow(r), wrote: { ...k.wrote, ...namesIn(r) }, ...(r.end === 'all' ? { back: from } : {}), ...(r.left ? { owed: earliest(k.owed, r.left) } : {}), ...(r.failed?.length ? { hard: r.failed } : {}) }, sum, [], !!r.more); } catch (e) { k = was; throw e; }
    if (!r.more) log(rules, r); const full = k.waiting.length > ENOUGH, more = !broke && !full && !!older(); year = more ? d.sum : undefined;
    return { ok: true, ...(!more && d.change ? { change: d.change } : {}), line: [d.line, broke ? M.stop[r.why ?? 'time'] : '', broke || (full && older()) ? M.restLater : '', !more && k.unsought && !(broke && r.why === 'search') ? M.notSought(k.unsought) : ''].filter(Boolean).join(' ') || M.nothingOlder, ...(more ? { more: true as const } : {}) };
  }
  /** What came from mails alone goes, as one change. What a statement or the person also told stays, without the mail behind it. */
  function takeOut(): Done {
    const c = o.ctx(), ops: ((Rec | { id: Id; gone: true }))[] = [...c.s.haps()].filter((h) => h.from?.some(ofMail)).map((h: Happening) => (onlyMail(h) && !changed(c, h) ? { id: h.id, gone: true as const } : { ...h, from: h.from!.filter((s) => !ofMail(s)) }));
    return o.change(() => { const ch = c.s.commit(c.w.me, ops); return { ok: true, ...(ch.ops.length ? { change: ch.at } : {}), line: M.tookOut(ops.length) }; });
  }
}
