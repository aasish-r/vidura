// Which account of the person's a bank's mail is about (docs/decisions/275). A mail that the bank signed and wrote to this person's own address is about their own account, so nobody is asked whether it is theirs.
// Asked is only what is really open: a mail that names no number, where the bank has several accounts of theirs, or a number that may be one they have told of without it. Never an account of another bank.
import type { Id, Thing } from '@vidura/core';
import { addDays, type Draft, leg, whole } from './draft.ts';
import type { Answers, Filing, Need } from './file.ts';
import type { MailFact } from './mail.ts';
import { banksIn, POSTS } from './posts.ts';
import type { Line } from './statement.ts';
import { fold, tag } from './text.ts';

/** What the mails of one account have in common. `either`: it names no number, and does not say whether it means the account or the card. */
export interface Group { on: 'account' | 'card'; issuer: string; name: string; unit: string; ends?: string; either?: true }
/** Payments that went to an account because there was only one, or by the person's answer: both can be changed later. `of`: the ids of their mails. */
export interface Loose { g: Group; at: Id; of: Id[] }
type Fact = Exclude<MailFact, { is: 'nothing' | 'unread' }>;

const ACCOUNT = /(?<!\p{L})(?:a\/c|acc(?:oun)?ts?|upi|vpa|neft|imps|rtgs|atm|debit card|net ?banking|cheque|salary|konto|cuenta|compte|rekening)(?!\p{L})/iu;
/** Only cards: then a mail without a word about it is about the card. */
const cardsOnly = (issuer: string): boolean => POSTS.some((p) => p.senders.some((x) => x.id === issuer && x.card));
export const groupOf = (f: Fact): Group => ({ on: f.on, issuer: f.issuer, name: f.name, unit: f.home, ...(f.ends ? { ends: f.ends } : {}), ...(f.on === 'account' && !f.ends && !cardsOnly(f.issuer) && !ACCOUNT.test(f.is === 'entry' ? f.line.words : f.words) ? { either: true as const } : {}) });
/** The name under which an answer is kept. */
export const keyOf = (g: Group): string => `account:${tag([g.either ? 'either' : g.on, g.issuer, g.ends, g.unit].join())}`;

/** Some banks print three figures, and the fourth is then a nought that nobody printed. */
const end = (e: string): string => e.replace(/^0(?=\d{3}$)/, ''), sameEnd = (a: string, b: string): boolean => a === b || (end(a).length !== end(b).length && a.slice(1) === b.slice(1));
/** "Salary account ending 1234": its name, with the number where the name does not have it. */
export const called = (t: Thing): string => { const all = (t.ends ?? []).map(end).filter((e) => !t.name.includes(e)); return all.length ? `${t.name} ending ${all.join(' or ')}` : t.name; };
const nameFor = (g: Group): string => `${g.name}${g.on === 'account' ? ' account' : /card$/i.test(g.name) ? '' : ' card'}${g.ends ? ` ending ${end(g.ends)}` : ''}`;

export interface Asking {
  answers: Answers; out: Filing; /** Which bank an account is at, as its own mails have shown. Added to here. */ banks: Record<Id, string>;
  /** The mails of this group: their lines and their ids. */ lines: Line[]; of: Id[];
  /** Another number of the same bank is as new as this one. */ rivals?: boolean;
  /** The reading goes on: what the next mails may still show is not asked. */ more?: boolean;
  /** Ask, also where the answer seems clear: the person wants to change it. */ anew?: boolean;
}
/** Is this account at the bank that wrote? By what its mails have shown, or by its name. `open`: nobody knows. */
function at(t: Thing, g: Group, banks: Asking['banks']): 'yes' | 'no' | 'open' {
  if (banks[t.id]) return banks[t.id] === g.issuer ? 'yes' : 'no'; const named = banksIn(t.name, true);
  return !named.length ? 'open' : named.some((x) => x.id === g.issuer || x.name === g.name) ? 'yes' : 'no';
}
/** Three payments that are already written on one account, and on no other, say which it is. */
export function agreeing(d: Draft, could: Thing[], lines: Line[], unit: string): Thing | undefined {
  if (lines.length < 3) return undefined; const days = lines.map((l) => l.day).sort(), near = d.between(addDays(days[0], -1), addDays(days.at(-1)!, 1));
  const agree = could.filter((t) => { const on = new Set(near.flatMap((h) => { const n = leg(h, t.id, unit); return n ? [`${h.when.day} ${n}`] : []; })); return lines.filter((l) => [-1, 0, 1].some((by) => on.has(`${addDays(l.day, by)} ${l.n}`))).length >= 3; });
  return agree.length === 1 ? agree[0] : undefined;
}
/** The account, made now if the bank writes about one that is new here. `waits`: it is asked about, or the reading goes on. Undefined: not theirs, and its mails are left out. */
export function accountOf(d: Draft, g: Group, a: Asking): Id | 'waits' | undefined {
  const key = keyOf(g), said = a.answers[key], isCard = (t: Thing) => t.line!.kind === 'loan' && (!!t.ends?.length || whole(d).cards.some((w) => fold(t.name).split(' ').includes(fold(w))));
  const mine = [...(g.on === 'account' ? d.lines('account', g.unit) : []), ...(g.on === 'card' || g.either ? d.lines('loan', g.unit).filter(isCard) : [])].filter((t) => at(t, g, a.banks) !== 'no');
  const take = (t: Thing): Id => { a.banks[t.id] = g.issuer; if (g.ends && !t.ends?.some((e) => sameEnd(e, g.ends!))) d.set({ ...t, ends: [...(t.ends ?? []), g.ends] }); a.out.accounts.push({ id: t.id, isNew: false }); return t.id; };
  const has = (t: Thing): boolean => !!g.ends && !!t.ends?.some((e) => e === g.ends || (sameEnd(e, g.ends!) && at(t, g, a.banks) === 'yes'));
  const exact = a.anew ? [] : mine.filter(has), sure = exact.length > 1 ? exact.filter((t) => at(t, g, a.banks) === 'yes') : exact; if (sure.length === 1) return take(sure[0]);
  // "Not mine" stands on the account itself, so it holds on every device. Its mails make no new one.
  const free = d.free(key); if (!a.anew && (said === 'not mine' || [...d.things('line')].some((t) => t.state === 'dropped' && !t.with && (t.id === free || (has(t) && at(t, g, a.banks) !== 'no'))))) return undefined;
  const make = (): Id => {
    const old = d.thing(free); if (old && old.state !== 'dropped') return take(old);
    const name = nameFor(g), taken = new Set([...d.things()].map((t) => t.name)); let one = name; for (let i = 2; taken.has(one); i++) one = `${name} ${i}`;
    d.set({ id: free, role: 'line', name: one, ...d.base(), ...(g.ends ? { ends: [g.ends] } : {}), line: { unit: g.unit, shape: 'level', kind: g.on === 'card' ? 'loan' : 'account' } }); a.banks[free] = g.issuer; a.out.accounts.push({ id: free, isNew: true }); return free;
  };
  const picked = a.anew ? undefined : mine.find((t) => t.id === said); if (picked) return take(picked); if (said === 'new' && !a.anew) return make();
  const could = exact.length ? exact : g.ends && !a.anew ? mine.filter((t) => !t.ends?.length) : mine, here = could.filter((t) => at(t, g, a.banks) === 'yes');
  if (!a.anew) {
    if (a.more && (could.length || !g.ends)) return 'waits';
    if (!could.length) return make(); if (here.length === 1 && !a.rivals) return take(here[0]);
    const agree = agreeing(d, could, a.lines, g.unit); if (agree) return take(agree);
  }
  const old = a.out.needs.find((n) => n.key === key); if (old) { old.of = [...new Set([...old.of ?? [], ...a.of])]; return 'waits'; }
  const first = [...here, ...could.filter((t) => !here.includes(t))], need: Need = { key, about: 'which', kind: g.either ? 'account' : g.on, unit: g.unit, ...(g.ends ? { ends: end(g.ends) } : {}), issuer: g.issuer, bank: g.name, of: [...a.of], options: [...first.map((t) => ({ key: t.id, name: called(t) })), ...(could.some((t) => t.id === free) ? [] : [{ key: 'new', name: nameFor(g) }]), { key: 'not mine' }] };
  a.out.needs.push(need); return 'waits';
}
