// What was read in bank mails, on its way to the records. The mails themselves never come here: only what each one says happened, its id, and the one sentence it stands in.
// Known accounts are filed at once, one reading as one change. An account nobody has confirmed is asked about first, and until then nothing of it counts.
import { type Happening, type Id, isThing, livedOn, type Rec, wallAt } from '@vidura/core';
import type { Answers, MailBox as ReadBox, MailTold as Told, Need } from '@vidura/money';
import type { Asks, Done } from './api.ts';
import { spoken } from './format.ts';
import { L } from './lines.ts';
import { M } from './mail-lines.ts';
import { PAPER } from './paper-lines.ts';
import { currencyOf } from './place.ts';
import { keep, type Statement } from './saved.ts';
import type { Ctx } from './views/types.ts';
import type { Missing } from './views/you.ts';

/** `from`: when this reading began, in milliseconds. */
export interface MailRead extends ReadBox { from: number; /** A stretch of the past, and where it began, in seconds. */ back?: number }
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
  /** Who has written since it was connected, by their id on the list of banks. */
  wrote?: Record<string, string>;
  /** The mailbox was looked through to the end at least once. Before that nothing is said of a bank that did not write. */
  looked?: true;
  /** Banks that stand in the records and have not written, by name. */
  silent?: string[];
  /** The last reading that wrote something, for its one undo. */
  last?: { change: string; at: number; added: number };
  /** Google's leave has gone without a word from the person: when, and whether it was said. */
  ended?: { at: number; said?: true };
  /** It was stopped, and what becomes of its entries was not answered yet. */
  left?: true;
}
const EMPTY = (): MailKept => ({ have: [], waiting: [], needs: [], answers: {}, unread: 0, apart: 0, others: 0, added: 0 });
/** The name under which its questions stand in the bell. host.ts knows it too. */
const MAIL_ASKS = 'mail';
const ENDED = 'ended', LEFT = 'left', IDS = 5000, WAITING = 1500;
/** How far back mail is read when somebody asks for it (#186), and in which stretches: each is one change, and one change has an end. In seconds. */
const DAY = 86_400, YEAR = 365 * DAY, STRETCH = 90 * DAY, FIRST = 80 * DAY;
/** So many payments may wait for an answer about their account. Then the past waits too, because more would be thrown away. */
const ENOUGH = 500;

type Rules = typeof import('./mail-rules.ts');
/** Which banks do they have? Those in the name of an account or a card, and those in a fact that speaks of a bank. Nobody else's. */
const theirs = (rules: Rules, c: Ctx): { id: string; name: string }[] => {
  const all = [...c.s.things()].filter((t) => t.state !== 'dropped' && !t.sealed && !t.with).flatMap((t) => t.role === 'line' && (t.line?.kind === 'account' || t.line?.kind === 'loan') ? rules.banksIn(t.name, true) : t.role === 'known' && (!t.about || t.about === c.w.me) && /\b(?:bank|account|card|salary)\b/i.test(`${t.name} ${t.text ?? ''}`) ? rules.banksIn(`${t.name} ${t.text ?? ''}`) : []);
  return [...new Map(all.map((x) => [x.id, x])).values()];
};
/** What is said of a mailbox in which a bank is missing, and what helps, the first way first. Nothing while they all write. */
function missing(k: MailKept): Missing | undefined {
  if (!k.looked) return undefined; const none = !Object.keys(k.wrote ?? {}).length, silent = k.silent ?? []; if (!none && !silent.length) return undefined;
  return { line: [silent.length ? M.noneFrom(silent) : M.none, none && k.others ? M.elsewhere : ''].filter(Boolean).join(' '), ways: [{ key: 'address', text: M.giveAddress(silent) }, { key: 'paper', text: M.orPaper }, { key: 'say', text: M.orSay }] };
}
export interface Post {
  ctx(): Ctx; locale: string; zone: string; clock(): number;
  change<T>(work: () => T, more?: (out: T) => Statement[]): T;
  kept(): MailKept | undefined;
  rules?(): Promise<Rules>;
}
/** Is a record there because of a mail, and of nothing else? `mail:` is how the id of every mail begins. */
const ofMail = (s: { id: Id }) => s.id.startsWith('mail:');
export const onlyMail = (r: Rec): boolean => !isThing(r) && r.via === 'read' && !!r.from?.length && r.from.every(ofMail);
/** Did somebody change it since? What a mail writes, it writes together with the mail it comes from. */
const changed = (c: Ctx, h: Happening): boolean => { const by = c.s.regs.get(h.id); return !!by && ['when', 'effects', 'text', 'thing', 'state', 'about'].some((f) => by[f] && by[f].src !== by.act?.src && by[f].src !== by.from?.src); };
const mailOn = (c: Ctx): boolean => { const t = c.s.find('reads:mail'); return !!t && t.state !== 'dropped'; };

export function mailOf(o: Post) {
  let k = o.kept() ?? EMPTY(), line: Promise<unknown> = Promise.resolve(); const save = (next: MailKept): Statement => { k = next; return keep('mail', next); };
  /** One after the other: two readings at once would each file what the other has just filed. */
  const inTurn = <T>(work: () => Promise<T>): Promise<T> => { const p = line.then(work, work); line = p.catch(() => {}); return p; };
  const file = (rules: Rules, facts: Told[], counts: Pick<ReadBox, 'others'>, more: Partial<MailKept>, also: Statement[] = []): Done & { added: number; counts: { added: number; here: number; unread: number; apart: number } } => {
    const c = o.ctx(), before = k, wrote = more.wrote ?? k.wrote ?? {}, silent = theirs(rules, c).filter((x) => !wrote[x.id]).map((x) => x.name), by = new Map<string, number>(); for (const x of facts) if (x.is === 'unread') by.set(wrote[x.issuer] ?? '', (by.get(wrote[x.issuer] ?? '') ?? 0) + 1); const f = rules.proposeMail(facts, { s: c.s, me: c.w.me, pack: rules.packFor(currencyOf(c.s, o.locale, o.zone)), today: c.today, now: c.now }, more.answers ?? k.answers), held = new Set(f.held);
    try {
      return o.change(() => {
        const ch = f.records.length ? c.s.commit(c.w.me, f.records) : undefined; const counts = { added: f.counts.added, here: f.counts.agreed + f.counts.corrected, unread: f.counts.unread, apart: f.apart }; return { ok: true, added: f.counts.added, counts, ...(ch?.ops.length ? { change: ch.at } : {}), line: M.filed(counts.added, counts.here, counts.unread, counts.apart, [...by]) };
      }, (d) => [save({ ...k, ...more, silent, waiting: facts.filter((x) => held.has(x.id)).slice(-WAITING), needs: f.needs.map(({ key, about, kind, ends, issuer, options }) => ({ key, about, kind, ...(ends ? { ends } : {}), ...(issuer ? { issuer: facts.flatMap((x) => (x.is !== 'unread' && x.issuer === issuer ? [x.name] : []))[0] ?? '' } : {}), options })),
        unread: k.unread + f.counts.unread, apart: k.apart + f.apart, others: k.others + counts.others, added: k.added + d.added, ...(d.change ? { last: { change: d.change, at: o.clock(), added: d.added } } : {}) }), ...also]);
    } catch (e) { k = before; throw e; }
  };
  const question = (c: Ctx): { id: Id; title: string; asks: Asks } | undefined => {
    const n = k.needs[0], at = (ms: number) => spoken(c.f, livedOn(c.w, wallAt(Math.floor(ms / 60_000), c.w.zone)), c.today), ask = (key: string, title: string, text: string, options: Asks['options']) => ({ id: MAIL_ASKS, title, asks: { paper: MAIL_ASKS, key, text, options } });
    if (k.left) return ask(LEFT, M.stopped, M.whatOf, [{ key: 'keep', label: M.keepThem }, { key: 'forget', label: M.takeOut }]);
    if (n && mailOn(c)) return ask(n.key, M.wrote(n.issuer ?? ''), n.about === 'whose' ? PAPER.whose(n.kind, n.ends) : PAPER.which(n.kind, n.ends), n.options.map((x) => ({ key: x.key, label: x.name ?? PAPER.option[x.key] ?? x.key })));
    if (k.ended && !k.ended.said && mailOn(c)) return ask(ENDED, M.ended(at(k.ended.at)), M.endedHow, [{ key: 'ok', label: M.endedOk }]);
    return undefined;
  };
  const note = (c: Ctx, on: boolean): string => {
    const day = (ms: number) => spoken(c.f, livedOn(c.w, wallAt(Math.floor(ms / 60_000), c.w.zone)), c.today); if (!on) return L.mailNote;
    return k.ended ? M.endedNote(day(k.ended.at)) : k.last ? M.readOn(k.added, day(k.last.at)) : k.after !== undefined ? (Object.keys(k.wrote ?? {}).length ? M.lastSeen : M.lastRead)(day((k.after + 86_400) * 1000)) : L.mailNote;
  };
  /** The stretch before what was read, or none when a year is read. The first reading asks for 90 days, and this begins ten days later than that: what was looked at is not opened twice. */
  const older = (): { after: number; before: number } | undefined => {
    const now = o.clock() / 1000, end = Math.floor(now - YEAR), before = Math.floor(k.back ?? now - FIRST); return before - end < DAY ? undefined : { after: Math.max(end, before - STRETCH), before };
  };
  /** What a year brought so far, stretch by stretch, so that it is said once and as a whole. */
  let sum: { added: number; here: number; unread: number; apart: number } | undefined;
  const load = async () => (o.rules ?? (() => import('./mail-rules.ts')))();
  return {
    /** What the next reading has to know: from when on, and which mails were looked at already. */
    since: () => ({ ...(k.after === undefined ? {} : { after: k.after }), have: k.have }),
    /** The same for the past year, stretch by stretch. */
    older: () => { const s = mailOn(o.ctx()) ? older() : undefined; return s && { ...s, have: k.have }; },
    /** What came of it so far, in the place of what it would read. */
    row(c: Ctx, on: boolean): { note: string; missing?: Missing; older?: true } { const none = on ? missing(k) : undefined; return { note: note(c, on), ...(none ? { missing: none } : {}), ...(on && k.looked && Object.keys(k.wrote ?? {}).length && older() ? { older: true as const } : {}) }; },
    on: () => mailOn(o.ctx()), state: () => k,
    /** One reading. `also` goes in the same transaction: that this fact was seen. */
    take: (r: MailRead, also: () => Statement[] = () => []): Promise<Done> => inTurn(async () => {
      if (r.back !== undefined) return past(r, r.back);
      const rules = await load();
      if (!mailOn(o.ctx())) { o.change(() => {}, also); return { ok: false }; }                                            // it was stopped, or everything was forgotten, while it was being read
      const now = o.clock(), whole = r.end === 'all', { ended: _, ...rest } = k, have = [...new Set([...k.have, ...r.seen])].slice(-IDS), first = whole && !k.looked, wrote = { ...k.wrote, ...Object.fromEntries(Object.entries(r.wrote ?? {}).map(([id, x]) => [id, x.name])) };
      const more: Partial<MailKept> = { have, wrote, ...(whole && r.wrote ? { looked: true as const } : {}), ...(whole ? { after: Math.floor(Math.min(r.from, now) / 1000) - 86_400 } : {}) };        // a day over: a mail may be on its way for hours
      const facts = [...k.waiting, ...r.facts.filter((f) => !k.waiting.some((w) => w.id === f.id))]; if (r.end === 'ended') k = { ...rest, ended: k.ended ?? { at: now } }; else k = rest;
      const d = file(rules, facts, r, more, also()); return { ...d, line: [first && Object.keys(wrote).length ? M.theyWrote(Object.values(wrote)) : '', d.line, first ? missing(k)?.line : '', r.end === 'later' ? M.later : r.end === 'ended' ? M.endedHow : '', k.needs.length ? M.asks : ''].filter(Boolean).join(' ') || M.nothingNew };
    }),
    answer: (key: string, option: string): Promise<Done> => inTurn(async () => {
      if (key === ENDED) { if (k.ended) { const next = { ...k, ended: { ...k.ended, said: true as const } }; o.change(() => {}, () => [save(next)]); } return { ok: true }; }
      if (key === LEFT) { if (!k.left) return { ok: false }; const d = option === 'forget' ? takeOut() : { ok: true }; o.change(() => {}, () => [save(EMPTY())]); return d; }
      const n = k.needs[0]; if (!n || n.key !== key || !n.options.some((x) => x.key === option)) return { ok: false };
      const rules = await load(), d = file(rules, k.waiting, { others: 0 }, { answers: { ...k.answers, [key]: option } }), next = question(o.ctx());
      return option === 'not mine' ? { ok: true, line: M.notYours, ...(next ? { asks: next.asks } : {}) } : { ok: true, ...(d.change ? { change: d.change } : {}), ...(d.added ? { line: d.line ?? '' } : {}), ...(next ? { asks: next.asks } : {}) };
    }),
    open: (c: Ctx) => { const q = question(c); return q ? [q] : []; },
    /** It is connected, anew or again: nothing of an earlier leave is held against it. */
    began(): Pick<Done, 'asks'> { const { ended: _, left: __, ...rest } = k; o.change(() => {}, () => [save(rest)]); return {}; },
    /** It is stopped. What waited for an answer goes, and what was filed is asked about. */
    stopped(): Pick<Done, 'asks' | 'line'> { const some = [...o.ctx().s.haps()].some((h) => h.from?.some(ofMail)); o.change(() => {}, () => [save({ ...EMPTY(), ...(some ? { left: true as const } : {}) })]); const asks = question(o.ctx())?.asks; return { line: M.stopped, ...(asks ? { asks } : {}) }; },
    takeOut: (): Done => takeOut(),
    clear() { k = EMPTY(); sum = undefined; },
  };
  /** One stretch of the past. It says nothing of what comes next: a bill or a notice from last spring is no news, and only what was paid counts. */
  async function past(r: MailRead, from: number): Promise<Done> {
    const rules = await load(); if (!mailOn(o.ctx())) return { ok: false };
    const facts = [...k.waiting, ...r.facts.filter((f) => f.is !== 'coming' && f.is !== 'bill' && !k.waiting.some((w) => w.id === f.id))], broke = r.end !== 'all' && !r.more;
    const d = file(rules, facts, r, { have: [...new Set([...k.have, ...r.seen])].slice(-IDS), wrote: { ...k.wrote, ...Object.fromEntries(Object.entries(r.wrote ?? {}).map(([id, x]) => [id, x.name])) }, ...(r.end === 'all' ? { back: from } : {}) });
    sum = { added: (sum?.added ?? 0) + d.counts.added, here: (sum?.here ?? 0) + d.counts.here, unread: (sum?.unread ?? 0) + d.counts.unread, apart: (sum?.apart ?? 0) + d.counts.apart };
    const full = k.waiting.length > ENOUGH, more = !broke && !full && !!older(), s = sum; if (!more) sum = undefined;
    return { ok: true, line: [M.filed(s.added, s.here, s.unread, s.apart), broke || (full && older()) ? M.restLater : '', k.needs.length ? M.asks : ''].filter(Boolean).join(' ') || M.nothingOlder, ...(more ? { more: true as const } : {}) };
  }
  /** What came from mails alone goes, as one change. What a statement or the person also told stays, without the mail behind it. */
  function takeOut(): Done {
    const c = o.ctx(), ops: ((Rec | { id: Id; gone: true }))[] = [...c.s.haps()].filter((h) => h.from?.some(ofMail)).map((h: Happening) => (onlyMail(h) && !changed(c, h) ? { id: h.id, gone: true as const } : { ...h, from: h.from!.filter((s) => !ofMail(s)) }));
    return o.change(() => { const ch = c.s.commit(c.w.me, ops); return { ok: true, ...(ch.ops.length ? { change: ch.at } : {}), line: M.tookOut(ops.length) }; });
  }
}
