// Bank mail, read on the phone. Text in, facts out: no screen, no network, no browser interface, so the same code runs in Android's background engine.
// Built, and off: see MAIL. A mail is believed for one reason only, the domain that signed it. Nothing written in it is ever followed.
import type { Day, Id, Source } from '@vidura/core';
import { DATE, dayOfText } from './dates.ts';
import { addDays, Draft, gap, leg, moves, total, type Known } from './draft.ts';
import { bill, fileLines, home, type Answers, type Filing, empty } from './file.ts';
import { past, sort, UNSORTED } from './categories.ts';
import { nameOf, noise } from './match.ts';
import { estimate, parseMinor, type Money } from './money.ts';
import type { MailPattern, Pack } from './pack.ts';
import { calm, clean, fold, alike, tag } from './text.ts';
import { currencyOf } from './table.ts';
import { kindOf, type Line } from './statement.ts';

/** Off until the owner has a Google project. The engine does not ask for mail while this is false, and `readMail` reads nothing unless told to. */
export const MAIL = false;

export interface Mail { id: Id; headers: [string, string][]; html?: string; text?: string }
/** A wording the phone has learned from an answer that code confirmed. It holds the bank's own words, with everything that varies blanked out. Kept on the device. */
export interface Learned { id: string; issuer: string; text: string; way: 'out' | 'in'; on?: 'card' }
export type MailFact =
  | { is: 'entry'; id: Id; issuer: string; pattern: string; unit: string; line: Line; ends?: string; on: 'account' | 'card'; sure: boolean }
  | { is: 'coming' | 'renews' | 'bill'; id: Id; issuer: string; pattern: string; money?: Money; day: Day; payee: string; ends?: string; on: 'account' | 'card'; words: string }
  | { is: 'nothing'; id: Id; why: 'off' | 'not proven' | 'code' | 'failed' | 'offer' | 'asked' }
  | { is: 'unread'; id: Id; issuer: string; text: string };                                          // from a known bank, in words nobody has read yet. `text` may go to `read_paper`, masked

// ---- who signed it
/** The domains whose signature Google checked. Only the first such header counts, and only Google's: a sender can write any number of others further down. */
export function signers(m: Mail): string[] {
  const h = m.headers.find(([k]) => k.toLowerCase() === 'authentication-results')?.[1].replace(/\s+/g, ' ').trim() ?? ''; if (!/^mx\.google\.com\s*;/i.test(h)) return [];
  return h.split(';').filter((x) => /^\s*dkim=pass\b/i.test(x)).flatMap((x) => /\bheader\.(?:i=[^\s@]*@|d=)([a-z0-9.-]+)/i.exec(x)?.[1].toLowerCase() ?? []);
}
export const issuerOf = (m: Mail, p: Pack): string | undefined => { const by = signers(m); return p.issuers.find((i) => i.signers.some((s) => by.some((d) => d === s || d.endsWith(`.${s}`))))?.id; };

// ---- text
const ENTITY: Record<string, string> = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", '#8377': '₹', '#x20b9': '₹', '#39': "'" };
/** A mail as one line of plain text. Walked once from left to right, so that a mail made to be slow is not. */
export function plain(m: Mail): string {
  if (!m.html) return clean((m.text ?? '').slice(0, 40_000), 4000);
  const s = m.html.slice(0, 200_000), low = s.toLowerCase(); let out = '';
  for (let i = 0; i < s.length && out.length < 40_000;) {
    const open = s.indexOf('<', i); if (open < 0) { out += s.slice(i); break; }
    out += s.slice(i, open); const hide = ['<style', '<script', '<!--'].find((t) => low.startsWith(t, open)), until = hide === '<!--' ? '-->' : hide ? `</${hide.slice(1)}` : '>', end = low.indexOf(until, open + 1); if (end < 0) break;
    const close = hide && hide !== '<!--' ? s.indexOf('>', end) : end + until.length - 1; if (close < 0) break; out += ' '; i = close + 1;
  }
  return clean(out.replace(/&(#?\w{1,8});/g, (all, e: string) => ENTITY[e.toLowerCase()] ?? all), 4000);
}

// ---- patterns
const AMOUNT = String.raw`(?<cur>Rs\.?|₹|[A-Z]{3})\s?(?<amount>\d[\d,]*(?:\.\d+)?)`;
const compiled = new Map<string, RegExp>();
const re = (text: string) => { const r = compiled.get(text) ?? new RegExp(text.replace('{A}', AMOUNT).replace('{D}', `(?<date>${DATE})`), 'iu'); compiled.set(text, r); return r; };
type Shape = Pick<MailPattern, 'id' | 'what' | 'text' | 'way' | 'on' | 'kind'>;

export function readMail(m: Mail, p: Pack, o: { on?: boolean; learned?: Learned[] } = {}): MailFact {
  const nothing = (why: Extract<MailFact, { is: 'nothing' }>['why']): MailFact => ({ is: 'nothing', id: m.id, why });
  if (!(o.on ?? MAIL)) return nothing('off');
  const issuer = issuerOf(m, p); if (!issuer) return nothing('not proven');
  const text = plain(m); for (const r of p.refuse) if (re(r.text).test(text)) return nothing(r.why);
  const known: Shape[] = p.mails.filter((x) => x.issuer === '*' || x.issuer === issuer), learned: Shape[] = (o.learned ?? []).filter((l) => l.issuer === issuer).map((l) => ({ ...l, what: 'entry' }));
  for (const s of [...known, ...learned]) {
    const g = re(s.text).exec(text)?.groups; if (!g) continue;
    const got = fields(g, p); if (!got.money || !got.day) return { is: 'unread', id: m.id, issuer, text };
    const on = s.on ?? (/card/i.test(g.on ?? '') ? 'card' : 'account'), common = { id: m.id, issuer, pattern: s.id, ...(got.ends ? { ends: got.ends } : {}), on } as const;
    if (s.what !== 'entry') return { is: s.what, ...common, money: got.money, day: got.day, payee: got.payee, words: sentence(text, g[0] ?? '', got.payee) };
    const n = s.way === 'in' ? got.money.n : -got.money.n;
    return { is: 'entry', ...common, unit: got.money.unit, sure: true, line: { day: got.day, n, words: sentence(text, g.amount ?? '', got.payee), payee: got.payee, ...(got.ref ? { ref: got.ref } : {}), kind: s.kind ?? kindOf(got.payee, n, on, p) } };
  }
  return { is: 'unread', id: m.id, issuer, text };
}
function fields(g: Record<string, string | undefined>, p: Pack) {
  const unit = g.cur ? currencyOf(g.cur, p) : p.unit, n = unit && g.amount ? parseMinor(g.amount, unit, p.decimal) : null, day = g.date ? dayOfText(g.date.trim(), p.dates) : null, digits = g.ends?.replace(/\D/g, '') ?? '';
  return { money: unit && n ? { n, unit } : undefined, day, payee: calm(clean(g.payee ?? '', 80)), ref: g.ref, ends: digits.length >= 3 ? digits.slice(-4) : undefined };
}
/** The one sentence an entry was read from, kept so that "why do you think this?" has an answer. */
const sentence = (text: string, amount: string, payee: string): string => { const at = Math.max(0, text.indexOf(amount || payee)), from = Math.max(text.lastIndexOf('. ', at) + 1, at - 120, 0); return clean(text.slice(from, from + 200), 200); };

// ---- an answer from `read_paper`
/** Words a model copied out of the mail. It is told to copy and never to work anything out. */
export interface Copied { amount?: string; currency?: string; date?: string; payee?: string; ends?: string; reference?: string }
/**
 * Believe an answer only as far as the mail itself carries it. Every piece must stand in the text, the amount must stand beside its currency and near a verb for money
 * moving, and every other figure must be explained as a limit or a balance. Which way the money went is read here and never asked of the model.
 */
export function check(f: Extract<MailFact, { is: 'unread' }>, c: Copied, p: Pack): { fact: Extract<MailFact, { is: 'entry' }>; learned: Learned } | undefined {
  const { text } = f, there = (s?: string) => !s || text.includes(s); if (!Object.values(c).every((v) => v === undefined || (typeof v === 'string' && there(v)))) return undefined;
  if (!c.amount || !c.currency || !c.date || !c.payee) return undefined;
  const all = [...text.matchAll(new RegExp(AMOUNT, 'gu'))].filter((m) => currencyOf(m.groups!.cur, p)), hit = all.find((m) => m.groups!.amount === c.amount && m.groups!.cur === c.currency); if (!hit) return undefined;
  if (all.some((m) => m !== hit && !p.figures.some((w) => fold(text.slice(Math.max(0, m.index - 60), m.index)).includes(fold(w))))) return undefined;
  const around = (words: string[]) => Math.min(...words.flatMap((w) => [...text.matchAll(new RegExp(`\\b${w}\\b`, 'gi'))].map((m) => Math.abs(m.index - hit.index)))), out = around(p.verbs.out), inn = around(p.verbs.in); if (Math.min(out, inn) > 80 || out === inn) return undefined;
  const got = fields({ cur: c.currency, amount: c.amount, date: c.date, payee: c.payee, ref: c.reference && /^\w*\d{8,}\w*$/.test(c.reference) ? c.reference : undefined, ends: c.ends }, p); if (!got.money || !got.day || got.payee.length < 2 || /^\W*$/.test(got.payee)) return undefined;
  const way = out < inn ? 'out' : 'in', on = /credit card/i.test(text) ? 'card' as const : undefined, n = way === 'in' ? got.money.n : -got.money.n, learned: Learned = { id: `learned:${tag(shapeOf(text, c))}`, issuer: f.issuer, text: shapeOf(text, c), way, ...(on ? { on } : {}) };
  return { learned, fact: { is: 'entry', id: f.id, issuer: f.issuer, pattern: learned.id, unit: got.money.unit, sure: false, on: on ?? 'account', ...(got.ends ? { ends: got.ends } : {}), line: { day: got.day, n, words: sentence(text, c.amount, got.payee), payee: got.payee, ...(got.ref ? { ref: got.ref } : {}), kind: kindOf(got.payee, n, on ?? 'account', p) } } };
}
/** The mail's own words around the pieces, as a pattern. Anything with a digit in it becomes a blank, and it starts at the sentence with the amount, so a greeting is left out. It stays on the device, sealed. */
function shapeOf(text: string, c: Copied): string {
  const pieces: [string, string][] = [[c.payee!, '(?<payee>.+?)'], [c.date!, '{D}'], ...(c.ends ? [[c.ends, String.raw`(?<ends>[*X\d]+)`] as [string, string]] : []), ...(c.reference ? [[c.reference, String.raw`(?<ref>\w+)`] as [string, string]] : [])];
  const at = text.search(new RegExp(`${c.currency!.replace(/[.$]/g, '\\$&')}\\s?${c.amount!.replace(/[.]/g, '\\.')}`)), spots = pieces.map(([s, r]) => ({ from: text.indexOf(s), to: text.indexOf(s) + s.length, r })), money = { from: at, to: text.indexOf(c.amount!, at) + c.amount!.length, r: '{A}' };
  const all = [money, ...spots].filter((s) => s.from >= 0).sort((a, b) => a.from - b.from).filter((s, i, l) => i === 0 || s.from >= l[i - 1].to);
  const start = Math.max(text.lastIndexOf('. ', all[0].from) + 2, text.lastIndexOf(', ', all[0].from) + 2, all[0].from - 60, 0), literal = (s: string) => s.split(/(\s+)/).map((w) => (/\d/.test(w) ? String.raw`\S+` : /^\s+$/.test(w) ? String.raw`\s+` : w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))).join('');
  let out = '', i = start; for (const s of all) { out += literal(text.slice(i, s.from)) + s.r; i = s.to; }
  return out + literal(text.slice(i, i + 12).replace(/\S*$/, ''));
}

// ---- to records
/**
 * Facts from mails to records. Entries for accounts that are known are filed at once. An account nobody has confirmed is asked about, all of them together, and until
 * then nothing from it counts. A foreign amount is written with an estimate if the day's rate is there; the statement's own figure replaces it later.
 */
export function proposeMail(all: MailFact[], k: Known, answers: Answers = {}): Filing {
  const out = empty(), d = new Draft(k), told = new Set([...k.s.haps()].flatMap((h) => (h.from ?? []).map((s) => s.id))), facts = all.filter((f) => !told.has(f.id)),     // a mail read twice says nothing new
    seen = past(d), unit = k.pack.unit;
  const account = (f: { issuer: string; ends?: string; on: 'account' | 'card' }): Id | undefined => home(d, { kind: f.on, unit, proof: 'none', from: k.today, to: k.today, lines: [], left: 0, issuer: f.issuer, ...(f.ends ? { ends: f.ends } : {}) }, answers, out, true);
  const groups = Map.groupBy(facts.filter((f) => f.is === 'entry'), (f) => `${f.on}|${f.issuer}|${f.ends ?? ''}`);
  for (const fs of groups.values()) {
    const at = account(fs[0]); if (!at) continue;
    const lines = new Map(fs.map((f) => {
      if (f.unit === unit) return [f.line, f.id] as const;
      const abroad = { n: f.line.n, unit: f.unit }, e = k.rates && estimate(abroad, unit, k.rates); return [{ ...f.line, n: e?.n ?? 0, foreign: abroad, about: true } as Line, f.id] as const;
    }));
    fileLines(d, at, [...lines.keys()], { id: (l) => lines.get(l)!, as: 'bank mail', unit, add: true }, seen, out);
  }
  for (const f of facts) {
    if (f.is !== 'coming' && f.is !== 'renews' && f.is !== 'bill') continue;
    const at = account(f); if (!at || (f.money && f.money.unit !== unit)) continue; const src: Source = { id: f.id, as: 'bank mail', ...(f.money ? { n: f.money.n } : {}), words: f.words };
    if (f.is === 'bill') { if (f.money) bill(d, at, { n: f.money.n, by: f.day }, unit, src, addDays(f.day, -30)); continue; }
    commit(d, at, f.payee, f.day, f.money?.n, unit, src, seen);
  }
  out.counts.unread = facts.filter((f) => f.is === 'unread').length;
  return { ...out, records: d.records() };
}
/** Something that will happen because someone has committed to it: the bank's notice before a debit, a shop's renewal date. Drawn below now, exact. */
function commit(d: Draft, account: Id, payee: string, day: Day, n: number | undefined, unit: string, src: Source, seen: ReturnType<typeof past>): void {
  const near = d.between(addDays(day, -5), addDays(day, 5)).filter((h) => alike(nameOf(d, h), payee, noise(d)) && h.act === 'do' && !h.with);
  if (near.some((h) => (h.from ?? []).some((s) => s.id === src.id) || (h.state === 'done' && total(h, unit) === n))) return;                    // told twice, or already paid
  const old = near.filter((h) => h.state === 'planned').sort((a, b) => gap(a.when.day, day) - gap(b.when.day, day))[0], to = sort(d, payee, unit, seen)?.line ?? d.line(UNSORTED, unit), effects = n ? moves(account, to, n, unit) : [];
  if (old) { const kept = old.effects.find((e) => e.kind === 'moves' && d.isSpend(e.thing))?.thing; d.set({ ...old, when: { ...old.when, day }, effects: n ? (leg(old, account, unit) === -n ? old.effects : moves(account, kept ?? to, n, unit)) : old.effects, from: [...(old.from ?? []), src] }); return; }
  d.set({ id: `coming:${tag([account, fold(payee), day].join('|'))}`, act: 'do', state: 'planned', ...d.base([src]), text: payee, when: { day }, effects });
}

/** Gmail's own message format to ours. Pure: Kotlin or the browser fetches, this only unpacks. */
interface GmailPart { mimeType?: string; filename?: string; body?: { data?: string }; parts?: GmailPart[]; headers?: { name: string; value: string }[] }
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
