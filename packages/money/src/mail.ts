// Bank mail, read on the phone. Text in, facts out: no screen, no network, no browser interface, so the same code runs in Android's background engine.
// A mail is believed for one reason only, the domain that signed it. Nothing written in it is ever followed.
import type { Day, Id } from '@vidura/core';
import { dayOfText } from './dates.ts';
import { type Doubt, type Gave, readAlert } from './alert.ts';
import type { Money } from './money.ts';
import { POSTS, type Post, type Sender } from './posts.ts';
import { header, signers, under, whole, writtenTo } from './signed.ts';
import type { Line } from './statement.ts';
import { clean } from './text.ts';

export interface Mail { id: Id; headers: [string, string][]; html?: string; text?: string }
/** name: what the sender is called. home: the currency its accounts are in. app: a payment app, which never makes an entry by itself. */
interface From { id: Id; issuer: string; name: string; home: string; ends?: string; on: 'account' | 'card'; app?: true }
export type MailFact =
  | { is: 'entry'; unit: string; line: Line; /** Most likely a payment, and not certain: it is filed with a question. */ doubt?: Doubt } & From
  | { is: 'coming' | 'bill'; money: Money; day: Day; payee: string; words: string } & From
  | { is: 'nothing'; id: Id; why: 'not proven' | 'not to you' | 'code' | 'failed' | 'offer' | 'asked' | 'no money' }
  | { is: 'unread'; id: Id; issuer: string; /** Which step gave up. */ why?: Gave; text?: string };                                          // from a known sender, and not proved. The text is dropped as soon as it was counted

// ---- text
const ENTITY: Record<string, string> = { nbsp: ' ', zwnj: '', zwj: '', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", '#8377': '₹', '#x20b9': '₹', '#39': "'", rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '–', hellip: '…', euro: '€', pound: '£', reg: '', bull: '•', middot: '·' };
/** A mail as one line of plain text. Walked once from left to right, so that a mail made to be slow is not. */
export function plain(m: Mail): string {
  if (!m.html) return clean((m.text ?? '').slice(0, 40_000).replace(/\r/g, '').replace(/[ \t]*\n(?:[ \t]*\n)+/g, ' | ').replace(/\n(?=[^\n]{0,40}?:|[-*•]|\p{Lu}[^\n]{0,28}\n)/gu, ' | '), 4000);
  const s = m.html.slice(0, 200_000), low = s.toLowerCase(); let out = '';
  for (let i = 0; i < s.length && out.length < 40_000;) {
    const open = s.indexOf('<', i); if (open < 0) { out += s.slice(i); break; }
    out += s.slice(i, open); const hide = ['<style', '<script', '<!--'].find((t) => low.startsWith(t, open)), until = hide === '<!--' ? '-->' : hide ? `</${hide.slice(1)}` : '>', end = low.indexOf(until, open + 1); if (end < 0) break;
    const close = hide && hide !== '<!--' ? s.indexOf('>', end) : end + until.length - 1; if (close < 0) break; out += BLOCK.test(low.slice(open, open + 12)) ? ' | ' : /^<\/?(?:b|i|u|a|em|strong|span|font|sup|sub|small)\b/.test(low.slice(open, open + 9)) ? (/\p{Ll}$/u.test(out) && /^(?:[\p{Lu}₹\d]|&(?:#8377|#[xX]20[bB]9|nbsp);)/u.test(s.slice(close + 1, close + 9)) ? ' ' : /\d$/.test(out) && /^<(?:sup|sub|small|font|span)\b/.test(low.slice(open, open + 6)) && /^\s*\d/.test(s.slice(close + 1, close + 9)) ? ' ' : '') : ' '; i = close + 1;
  }
  return clean(out.replace(/&(#?\w{1,8});/g, (all, e: string) => ENTITY[e.toLowerCase()] ?? all), 8000).replace(/ ?\|(?: ?\|)+ ?/g, ' | ').replace(/^ ?\| | \| ?$/g, '').slice(0, 4000);
}
const BLOCK = /^<\/?(?:p|div|tr|td|th|table|br|li|ul|ol|h[1-6]|section|title|head|body)\b/;

// ---- reading
/** Who on our list signed it. A sender with two countries is taken in the one whose money the mail speaks of. */
export function senderOf(m: Mail, text = ''): { post: Post; sender: Sender } | undefined {
  const by = signers(m); if (!by.length) return undefined;
  const all = POSTS.flatMap((post) => post.senders.filter((x) => x.signers.some((s) => by.some((d) => under(d, s)))).map((sender) => ({ post, sender }))); if (all.length < 2) return all[0];
  const count = (u: string) => (text.match(MONEY[u] ?? /$^/g) ?? []).length; return all.sort((a, b) => count(b.post.unit) - count(a.post.unit))[0];
}
const MONEY: Record<string, RegExp> = { INR: /\bRs\b|₹|\bINR\b/gi, USD: /\$|\bUSD\b/g, GBP: /£|\bGBP\b/g, EUR: /€|\bEUR\b/g };

/** `me`: the address of this mailbox. A mail that was written to somebody else is not read as this person's. */
export function readMail(m: Mail, o: { me?: string } = {}): MailFact {
  const nothing = (why: Extract<MailFact, { is: 'nothing' }>['why']): MailFact => ({ is: 'nothing', id: m.id, why });
  if (!senderOf(m)) return nothing('not proven'); if (o.me !== undefined && !toMe(m, o.me)) return nothing('not to you');
  const text = plain(m), from = senderOf(m, text)!, { post, sender } = from, sent = dayOfHead(header(m, 'date')), r = readAlert(text, clean(header(m, 'subject'), 300), sent, post, sender);
  if (r.is === 'nothing') return nothing(r.why); if (r.is === 'unread') return { is: 'unread', id: m.id, issuer: sender.id, why: r.why, text };
  const common = { id: m.id, issuer: sender.id, name: sender.name, home: post.unit, on: r.on, ...(r.ends ? { ends: r.ends } : {}), ...(sender.app ? { app: true as const } : {}) }, payee = r.payee || sender.name;
  if (r.is !== 'entry') return { is: r.is, ...common, money: r.money, day: r.day, payee, words: r.words };
  const n = r.way === 'in' ? r.money.n : -r.money.n, foreign = r.home ? { n, unit: r.money.unit } : undefined, own = r.home ?? r.money;
  return { is: 'entry', ...common, ...(r.doubt ? { doubt: r.doubt } : {}), unit: own.unit, line: { day: r.day, n: r.way === 'in' ? own.n : -own.n, words: r.words, payee, ...(r.ref ? { ref: r.ref } : {}), ...(r.at ? { at: r.at } : {}), kind: r.kind, ...(foreign ? { foreign } : {}) } };
}
/** Its signature covers the address, and that address is this mailbox. */
export const toMe = (m: Mail, me: string): boolean => writtenTo(m, me) && signers(m).some((d) => POSTS.some((p) => p.senders.some((x) => x.signers.some((s) => under(d, s)))) && whole(m, d));
/** The day in the head of a mail, as it is written there: the bank's own clock. */
function dayOfHead(s: string): Day | undefined { const m = /(\d{1,2}) (\p{L}{3}) (\d{4})/u.exec(s); return m ? dayOfText(m[0], { order: 'dmy' }) ?? undefined : undefined; }

/** Gmail's own message format to ours. Pure: Kotlin or the browser fetches, this only unpacks. */
export interface GmailPart { mimeType?: string; filename?: string; body?: { data?: string }; parts?: GmailPart[]; headers?: { name: string; value: string }[] }
export function fromGmail(m: { id: string; payload?: GmailPart }): Mail {
  const mail: Mail = { id: `mail:${m.id}`, headers: (m.payload?.headers ?? []).map((h) => [h.name, h.value]) };
  const walk = (p: GmailPart, deep: number): void => { if (deep > 8) return; if (p.body?.data && !p.filename) { if (p.mimeType === 'text/html') mail.html ??= utf8(p.body.data); else if (p.mimeType === 'text/plain') mail.text ??= utf8(p.body.data); } for (const q of p.parts ?? []) walk(q, deep + 1); };
  if (m.payload) walk(m.payload, 0); return mail;
}
/** Base64url to text by hand: Android's background engine has neither atob nor TextDecoder. */
export function utf8(b64: string): string {
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', bytes: number[] = []; let bits = 0, held = 0;
  for (const c of b64.slice(0, 400_000).replace(/\+/g, '-').replace(/\//g, '_')) { const v = A.indexOf(c); if (v < 0) continue; held = ((held << 6) | v) & 0xffffff; bits += 6; if (bits >= 8) { bits -= 8; bytes.push((held >> bits) & 255); } }
  let out = '';
  for (let i = 0; i < bytes.length;) { const b = bytes[i++], more = b < 0x80 ? 0 : b >> 5 === 6 ? 1 : b >> 4 === 14 ? 2 : b >> 3 === 30 ? 3 : -1; let code = more === 0 ? b : more < 0 ? 0xfffd : b & (0x3f >> more); for (let k = 0; k < more; k++) { if ((bytes[i] ?? 0) >> 6 !== 2) { code = 0xfffd; break; } code = (code << 6) | (bytes[i++] & 63); } out += code > 0x10ffff ? '\ufffd' : String.fromCodePoint(code); }
  return out;
}
