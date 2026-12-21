// Swaps names, contacts and account numbers for stand-ins before anything leaves the phone, and back again after.
// Order matters. A sealed shape stops everything. Then patterns, then the person's own people, then guesses. A last gate reads the finished request.
// One Mask lives for one request, so a stand-in means nothing in the next one.
import { fold, type Id } from '@vidura/core';
import { ALSO_WORDS, GIVEN } from './names.ts';

export interface Person { id: Id; name: string; also?: string[]; is?: string }   // is: "husband". It travels with the stand-in, the name does not
export interface Known { people: Person[]; places: string[]; name?: string }   // name: their own

// ---- What must never leave, not even masked

const luhn = (s: string) => [...s].reverse().reduce((t, c, i) => { const d = +c * (i % 2 ? 2 : 1); return t + (d > 9 ? d - 9 : d); }, 0) % 10 === 0;
export type SealedKind = 'pan' | 'card' | 'aadhaar' | 'tax' | 'code' | 'password';
export interface SealedHit { kind: SealedKind; text: string }

const PASSWORD = /\b(?:pass ?word|pass ?code|pwd|passwd)\b(?:\s+(?:for|of|to)\s+[\w ]{1,20}?)?\s*(?:is|=|:|hai|-)?\s*["']?([^\s"']{4,})/giu;
export function sealed(text: string): SealedHit[] {
  const hit: SealedHit[] = [], add = (kind: SealedKind, t: string) => { if (!hit.some((h) => h.text === t)) hit.push({ kind, text: t }); };
  for (const m of text.matchAll(/\b[A-Z]{3}[ABCFGHJLPT][A-Z][ -]?\d{4}[ -]?[A-Z]\b/gi)) add('pan', m[0]);
  for (const m of text.matchAll(/(?<!\d)\d(?:[ -]?\d){12,18}(?!\d)/g)) if (luhn(m[0].replace(/\D/g, ''))) add('card', m[0]);
  for (const m of text.matchAll(/(?<!\d)\d{4}([ -])\d{4}\1\d{4}(?![ -]?\d)/g)) add('aadhaar', m[0]);
  for (const m of text.matchAll(/\ba+dh?aa?r\D{0,20}(\d{12})\b/gi)) add('aadhaar', m[1]);
  for (const m of text.matchAll(/(?<!\d)(?:\d{3}-\d{2}-\d{4}|\d{3}\.\d{3}\.\d{3}-\d{2})(?!\d)/g)) add('tax', m[0]);                         // US social security, Brazil's CPF
  // "The OTP is 482913", "CVV 123", "774120 is the otp". Not "pin code 560001", and not a price beside the word.
  for (const m of text.matchAll(/\b(?:otp|cvv|cvc|m?pin|one[- ]time (?:code|password)|verification code|passcode)\b(?!\s*code)[^\d.!?\n]{0,40}?(?<!(?:₹|\brs\.?|\binr|\$|€|£) ?)\b(\d{3,8})\b(?![.,]\d)/gi)) add('code', m[1]);
  for (const m of text.matchAll(/(?<![\d.,₹])\b(\d{4,8})\s+(?:is|hai)?\s*(?:the|my|mera|your)?\s*(?:otp|cvv|cvc|m?pin)\b(?!\s*code)/gi)) add('code', m[1]);
  for (const m of text.matchAll(PASSWORD)) if (/\d|[^\p{L}\p{M}.,!?'’-]/u.test(m[1].replace(/[.,!?]+$/, '')) && !/^[₹$€£]?[\d.,]+k?$/.test(m[1])) add('password', m[1]);
  return hit;
}
/** The sentence as it may be kept: the number is gone, the rest is hers. */
export const blank = (text: string): string => sealed(text).reduce((t, h) => t.replaceAll(h.text, '•••'), text);

// ---- Patterns

const KINDS = 'P N PLACE LINK EMAIL UPI IFSC VEHICLE PHONE REF ACCOUNT BIRTH ADDRESS'.split(' ');
const TOKEN = new RegExp(`\\b(${KINDS.join('|')})(\\d{1,2})\\b`, 'g');
const STREET = 'cross|main|street|st|road|rd|lane|avenue|ave|layout|colony|sector|phase|block|gali|marg|chowk|nagar|vihar|enclave|residency|apartments?|towers?|society|heights';
const PATTERNS: [string, RegExp][] = [
  ['LINK', /\bhttps?:\/\/\S+|\bwww\.\S+/gi],
  ['EMAIL', /[\p{L}\d._%+-]+@[\p{L}\d-]+(?:\.[\p{L}\d-]+)+/giu],
  ['UPI', /\b[\w.-]{2,}@[a-z]{2,}\b/gi],
  ['IFSC', /\b[A-Z]{4}0[A-Z0-9]{6}\b/gi],
  ['VEHICLE', /\b(?:A[PRS]|BR|C[GH]|D[DLN]|G[AJ]|H[PR]|J[HK]|K[AL]|L[AD]|M[HLNPZ]|NL|O[DR]|P[BY]|RJ|SK|T[NRS]|U[KP]|WB)[ -]?\d{1,2}[ -]?(?!jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[A-Z]{1,3}[ -]?\d{4}\b/gi],
  ['PHONE', /(?<![\d,.])(?:\+\d{1,3}[ -]?\d(?:[ -]?\d){7,11}|0?[6-9]\d{4}[ -]?\d{5}|0\d{2,4}[ -]\d{6,8}|\(?\d{3}\)?[ -]\d{3}[ -]\d{4})(?!\d)/g],
  ['REF', /(?<=\b(?:pnr|customer id|account|acct|a\/c|ending|ref(?:erence)?|policy|folio|order|ticket|booking|roll|licen[cs]e|passport)(?: (?:no\.?|number|ending|id))?[ :#-]*)(?:\d{4,18}|[A-Z]\d{7})\b/gi],
  ['ACCOUNT', /(?<![\d,.₹])\d{9,18}(?![\d,.])/g],
  ['BIRTH', /(?<=\b(?:born|dob|birthday is|date of birth)\b\D{0,6})\d{1,2}(?:st|nd|rd|th)?[ /-](?:\p{L}+|\d{1,2})[ /-]\d{2,4}(?!\d)/giu],
  // "Flat 402, Lakeview Residency, 12th Main", then "14/2, 3rd Cross, Malleshwaram, 560003": the numbered part and what follows it.
  ['ADDRESS', /\b(?:flat|house|door|plot|apt|apartment)\b\.?(?: no\.?)? ?#?\d+\w*(?:,[^,\n]{2,40}){0,5}/gi],
  ['ADDRESS', new RegExp(`(?:#?\\b\\d+[\\w/-]*, ?)?\\b(?:\\d+(?:st|nd|rd|th) (?:\\p{L}+ )?(?:${STREET})\\b|\\d+[a-z]? \\p{Lu}\\p{L}+ (?:${STREET})\\b)(?:, ?[^,\\n]{2,30}){0,3}`, 'giu')],
];

// ---- Names

const list = (s: string) => new Set(s.trim().split(/\s+/));
/** Words that carry meaning and name nobody by themselves. */
const KIN = list('amma appa ammi abbu mummy mum mom mommy papa pa dad daddy maa ma baba dadi nani nana dada bhai didi bhaiya bhabhi chacha chachi mama mami mausi bua uncle aunty aunt auntie sister brother husband wife son daughter boss manager landlord maid mamá mãe pai माँ मां पापा भाई दीदी अम्मा mama baba');
const BRANDS = list('swiggy zomato uber ola rapido zara myntra amazon flipkart airtel jio hotstar netflix spotify prime bigbasket blinkit zepto metro google gmail slack instagram whatsapp youtube claude vidura tesco lidl aldi ikea toit blue tokai third wave starbucks dmart decathlon croma nykaa irctc indigo paytm gpay phonepe cred visa mastercard paypal apple microsoft zoom teams notion walmart target costco');
const PLACES = list('goa pune mumbai delhi bengaluru bangalore chennai kolkata hyderabad mysuru mysore pondicherry coorg ooty munnar kerala kochi jaipur udaipur agra lucknow ahmedabad surat indore bhopal nagpur manali shimla ladakh leh rishikesh varanasi amritsar chandigarh gurgaon noida london paris berlin lisbon porto madrid rome oslo bergen dublin leeds chicago york boston dubai singapore bangkok bali tokyo nairobi mombasa lagos india nepal spain france italy portugal norway kenya brazil');
const COMMON = list(`rs inr usd eur gbp dear customer i i'm i've i'll i'd monday tuesday wednesday thursday friday saturday sunday mon tue tues wed thu thur thurs fri sat sun january february march april may june july august september october november december jan feb mar apr jun jul aug sep sept oct nov dec
bp pan otp emi upi pnr ifsc tv ok note q1 q2 q3 q4 hindi english tamil telugu kannada marathi bengali spanish portuguese christmas diwali holi eid pongal onam navratri easter dussehra ganesh god
rent salary gym dentist doctor passport review bill electricity water gas internet phone dinner lunch breakfast coffee tea milk bread vegetables groceries meeting call office school bank tickets ticket flight train bus cab auto petrol film movie birthday wedding anniversary party gift cake insurance tax taxes loan deposit fund savings run walk yoga guitar swim sleep weight sugar headache migraine tablet medicine period doctor's laptop car bike house home book books form visa trip leave holiday plan week weekend today tomorrow tonight yesterday paid the a an and to for with my`);

const bare = (w: string) => w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').replace(/['’]s$/, '');
/** The Indian scripts share one layout, so a letter in any of them has its Devanagari twin at the same place. */
const devanagari = (s: string) => [...s].map((c) => { const n = c.codePointAt(0)!; return n >= 0x0980 && n <= 0x0d7f ? String.fromCodePoint(0x0900 + (n & 0x7f)) : c; }).join('');
const INDIC = /[\u0900-\u0d7f]/;
/** How a word sounds, whatever script it is in. Used only across scripts: in one script the spelling itself is compared. */
const sound = (w: string) => fold(devanagari(w));
const SOUNDS = new Set([...GIVEN].map(sound));

/** One letter apart, for names of five letters or more. */
function near(a: string, b: string): boolean {
  if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const x = a.slice(i), y = b.slice(i); return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y;
}
const SHOP = list('store stores traders medicals medical pharmacy cafe hotel restaurant sweets bakery electricals enterprises services electronics textiles jewellers opticals hospital clinic diagnostics tailors salon kitchen foods mart supermarket motors travels');
const touching = (gap: string) => /^ ?$/.test(gap);
const TITLE = /^(dr|mr|mrs|ms|miss|shri|smt|prof|professor|sir|tio|tia|don|doña)$/i, AFTER = /^(uncle|aunty|auntie|aunt|ji|bhai|bhaiya|didi|bhabhi|sir|madam|anna|akka|chechi|chettan|garu|आंटी|अंकल|जी|भाई|दीदी|सर)$/i;
const PERSON_NEXT = /^(with|w|met|meet|call|called|told|tell|ask|asked|from|visit|thank|paid|owe|named|से|को)$/i, NAMED = /^(called|named|naam|name)$/i;
const STOP = list('the my our your his her their this that it me him them us you a an some any is was be are not no i we and or but aur ek kal aaj later again back when if tomorrow today tonight now in at on for to of about');

export class Mask {
  private back = new Map<string, string>();
  private made = new Map<string, { text: string; id?: Id; is?: string }>();
  private count: Record<string, number> = {};
  private known: Known;
  constructor(known: Known) { this.known = hideable(known); }

  private token(kind: string, text: string, p?: Person): string {
    const key = `${kind}|${p ? p.id : text.toLowerCase()}`, had = this.back.get(key);
    // A person is one stand-in however they are written, but the words must come back exactly, so another spelling gets its own.
    if (had && this.made.get(had)!.text === text) return had;
    const exact = `${key}|${text}`, same = this.back.get(exact); if (same) return same;
    this.count[kind] = (this.count[kind] ?? 0) + 1; const t = `${kind}${this.count[kind]}`;
    this.back.set(had ? exact : key, t); this.made.set(t, { text, ...(p ? { id: p.id, is: p.is } : {}) }); return t;
  }

  /** `guess`: also hide capitals that look like a name. Right for a sentence, wrong for a receipt, where every shop has one. */
  hide(text: string, guess = true): string {
    // "P1" typed by the person stands for itself, and our own numbers start after it.
    for (const m of text.matchAll(TOKEN)) if (!this.made.has(m[0])) { this.count[m[1]] = Math.max(this.count[m[1]] ?? 0, +m[2]); this.made.set(m[0], { text: m[0] }); }
    const held: string[] = [], hold = (t: string) => `\uE000${held.push(t) - 1}\uE001`; let out = text;
    for (const [kind, re] of PATTERNS) out = out.replace(re, (m) => hold(this.token(kind, m)));
    for (const p of this.known.places) out = out.replace(whole(p), (m) => hold(this.token('PLACE', m)));
    // Names of more than one word go first, whole.
    for (const p of this.known.people) for (const n of [p.name, ...(p.also ?? [])]) if (/\s/.test(n)) out = out.replace(whole(n), (m) => hold(this.token('P', m, p)));
    return this.names(out, guess).replace(/\uE000(\d+)\uE001/g, (_, i) => held[+i]);
  }

  private names(text: string, guess: boolean): string {
    const w = [...text.matchAll(/[\p{L}\p{M}][\p{L}\p{M}'’]*(?![\p{L}\p{M}'’\d])/gu)], titled = w.length > 3 && w.filter((m) => /^\p{Lu}/u.test(m[0])).length / w.length >= 0.6;
    let out = '', at = 0, named = false;
    w.forEach((m, i) => {
      const s = m[0], poss = s.match(/['’]s$/)?.[0] ?? '', word = s.slice(0, s.length - poss.length), low = bare(word), prev = w[i - 1]?.[0] ?? '', next = w[i + 1]?.[0] ?? '';
      const gap = i ? text.slice(w[i - 1].index + prev.length, m.index) : '', starts = !i || /[.!?\n:]/.test(gap), joins = touching(text.slice(m.index + s.length, w[i + 1]?.index));
      const p = this.find(word), keep = KIN.has(low) || BRANDS.has(low) || PLACES.has(low) || COMMON.has(low), indic = INDIC.test(word);
      const cue = (TITLE.test(prev) || (AFTER.test(next) && joins)) && !KIN.has(low) && !STOP.has(low) && low.length > 1;
      const listed = GIVEN.has(low) || (indic && [...word].length > 2 && SOUNDS.has(sound(word))), both = ALSO_WORDS.has(low);
      let kind = '';
      if (p) kind = 'P';
      else if (TITLE.test(word) && joins && next) kind = '';                                                   // "Dr" is not the name, what follows is
      else if (cue) kind = 'P';
      else if (this.close(low)) kind = 'N';                                                                  // Karan is not a misspelt Kiran: hidden, and never tied to him
      else if (listed && !both && !COMMON.has(low)) kind = 'P';
      else if (both && !starts && (/^\p{Lu}/u.test(word) && !titled || PERSON_NEXT.test(prev)) && !COMMON.has(low)) kind = 'P';
      else if (low === 'may' && /^May$/.test(word) && /^(told|said|called|is|was|asked|has|wants)$/i.test(next)) kind = 'P';
      else if (NAMED.test(prev) && /\b(is|named|naam|name is)\b/i.test(text.slice(0, m.index)) && !keep && !STOP.has(low)) kind = 'P';
      else if (named && touching(gap) && /^\p{Lu}/u.test(word) && !keep && !SHOP.has(low)) kind = 'N';              // the name after a name
      else if (guess && !keep && !starts && !titled && /^\p{Lu}[\p{Ll}\p{M}]+$/u.test(word)) kind = 'N';              // a capital where none is needed: some name
      out += text.slice(at, m.index) + (kind ? this.token(kind, word, p) + poss : s); at = m.index + s.length; named = Boolean(kind);
    });
    return out + text.slice(at);
  }
  private find(word: string): Person | undefined {
    const low = bare(word), indic = INDIC.test(word);
    return this.known.people.find((p) => [p.name, ...(p.also ?? [])].some((n) => bare(n) === low || (indic !== INDIC.test(n) && sound(n) === sound(word))));
  }
  private close = (low: string) => this.known.people.some((p) => [p.name, ...(p.also ?? [])].some((n) => near(low, bare(n))));

  /** One line for each stand-in the reader may need to understand: "P1: husband". */
  legend(): string { return [...this.made].filter(([t]) => /^[PN]\d/.test(t)).map(([t, m]) => `${t}: ${m.is ?? (t[0] === 'P' ? 'a person' : 'a name')}`).join('; ') || 'none'; }
  /** Put the words back. `bad` names stand-ins this phone never made: an answer that holds one is thrown away. */
  show(text: string): { text: string; bad: string[] } {
    const bad: string[] = [], out = text.replace(TOKEN, (t) => { const m = this.made.get(t); if (!m) bad.push(t); return m?.text ?? t; }); return { text: out, bad };
  }
  who(token: string): { name: string; id?: Id } | undefined { const m = this.made.get(token.match(TOKEN)?.[0] ?? ''); return m && { name: m.text, ...(m.id ? { id: m.id } : {}) }; }
  get size(): number { return this.made.size; }
}
/** "Amma" on the list of people still names nobody to a stranger, so it is left in. */
const hideable = (k: Known): Known => ({ places: k.places, people: [...(k.name ? [{ id: 'me', name: k.name, is: 'the person themselves' }] : []), ...k.people.filter((p) => !KIN.has(bare(p.name)))] });
const whole = (s: string) => new RegExp(`(?<![\\p{L}\\p{M}])${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{M}])`, 'giu');

/** The last gate, run on the finished request. A fault in a rule above, or a field somebody forgot to mask, must not be able to send. */
export function leaks(request: string, known: Known): string[] {
  const found: string[] = sealed(request).map((h) => h.kind); known = hideable(known);
  for (const [kind, re] of PATTERNS) if (!['REF', 'BIRTH', 'ADDRESS'].includes(kind) && request.search(re) >= 0) found.push(kind.toLowerCase());
  for (const p of known.people) for (const n of [p.name, ...(p.also ?? [])]) if (whole(n).test(request)) found.push('person');
  for (const m of request.matchAll(/[\u0900-\u0d7f]+/g)) if (known.people.some((p) => sound(p.name) === sound(m[0]))) found.push('person');
  for (const p of known.places) if (whole(p).test(request)) found.push('place');
  return [...new Set(found)];
}
