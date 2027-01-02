// Swaps names, contacts and account numbers for stand-ins before a choice, a search or a look goes to the AI, and back again after. The one reader has its own signs (road.ts), and takes the shapes of numbers from here.
// Order matters. What may be a secret goes first (secrets.ts), then patterns, then the person's own people, then guesses. A last gate reads the finished request.
// One Mask lives for one request, so a stand-in means nothing in the next one.
import type { Id } from '@vidura/core';
import { ALSO_WORDS, GIVEN, PLURAL_TOO } from './names.ts';
import { plainForm } from './plain.ts';
import { ascii, blank, secret, spelled, typed } from './secrets.ts';

/** What the mask puts in the place of a word. */
export const STAND_INS = 'P N PLACE LINK EMAIL UPI IFSC VEHICLE PHONE REF ACCOUNT AMOUNT BIRTH ADDRESS NUMBER'.split(' ');

/** `left`: Vidura asked who that is, and they did not want to say. It is not asked again. */
export interface Person { id: Id; name: string; also?: string[]; is?: string; left?: true }   // is: "husband". It travels with the stand-in, the name does not
/** `name`: their own. `cleared`: this one sentence, which the person has just looked at and said to hold no secret. */
export interface Known { people: Person[]; places: string[]; name?: string; cleared?: string }

// ---- Patterns

// No word boundary: "Kiran98450 12345" leaves as "P1PHONE1", and both must be found again.
const TOKEN = new RegExp(`(${STAND_INS.join('|')})(\\d{1,2})(?!\\d)`, 'g');
export const STAND_IN = `\\b(?:${STAND_INS.join('|')})\\d+\\b`;
const STREET = 'cross|main|street|st|road|rd|lane|avenue|ave|layout|colony|sector|phase|block|gali|marg|chowk|nagar|vihar|enclave|residency|apartments?|towers?|society|heights';
const PATTERNS: [string, RegExp][] = [
  ['LINK', /\bhttps?:\/\/\S+|\bwww\.\S+/gi],
  ['EMAIL', /[\p{L}\d._%+-]+@[\p{L}\d-]+(?:\.[\p{L}\d-]+)+/giu],
  ['UPI', /\b[\w.-]{2,}@[a-z]{2,}\b/gi],
  ['IFSC', /\b[A-Z]{4}0[A-Z0-9]{6}\b/gi],
  ['VEHICLE', /\b(?:A[PRS]|BR|C[GH]|D[DLN]|G[AJ]|H[PR]|J[HK]|K[AL]|L[AD]|M[HLNPZ]|NL|O[DR]|P[BY]|RJ|SK|T[NRS]|U[KP]|WB)[ -]?\d{1,2}[ -]?(?!jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[A-Z]{1,3}[ -]?\d{4}\b/gi],
  ['BIRTH', /(?<=\b(?:born|dob|birthday is|date of birth)\b\D{0,6})\d{1,2}(?:st|nd|rd|th)?[ /-](?:\p{L}+|\d{1,2})[ /-]\d{2,4}(?!\d)/giu],
  ['PHONE', /(?<![\d,.])(?:\+\d{1,3}[ -]?\d(?:[ -]?\d){7,11}|0?[6-9]\d{4}[ -]?\d{5}|0\d{2,4}[ -]\d{6,8}|\(?\d{3}\)?[ -]\d{3}[ -]\d{4})(?!\d)/g],
  ['REF', /(?<![\p{L}\d])[x*•#]{2,}[ -]?\d{2,6}\b/giu],                                                    // "XX8765", "**1234": what a bank prints of a card
  ['REF', /(?<=\b(?:pnr|customer id|account|acct|a\/c|card (?:no\.?|number)|ending(?: in| with)?|ref(?:erence)?|policy|folio|order|ticket|booking|roll|licen[cs]e|passport)\.?(?: (?:no\.?|number|ending|id))?[ :#-]{0,8})(?:\d{4,18}|[A-Z]\d{7})\b/gi],
  // "Flat 402, Lakeview Residency, 12th Main", then "14/2, 3rd Cross, Malleshwaram, 560003": the numbered part and what follows it.
  ['ADDRESS', /\b(?:flat|house|door|plot|apt|apartment)\b\.?(?: no\.?)? ?#?\d+\w*(?:,[^,\n]{2,40}){0,5}/gi],
  ['ADDRESS', new RegExp(`(?:#?\\b\\d+[\\w/-]*, ?)?\\b(?:\\d+(?:st|nd|rd|th) (?:\\p{L}+ )?(?:${STREET})\\b|\\d+[a-z]? \\p{Lu}\\p{L}+ (?:${STREET})\\b)(?:, ?[^,\\n]{2,30}){0,3}`, 'giu')],
];

/** Numbers, addresses and links that point at somebody, by their fixed shape. The one road puts them under signs too, so that no more leaves than before (#192). A number of eight digits or more is one of them, also when it is a sum. */
export const contacts = (text: string, sign: (found: string) => string): string => SHAPES().reduce((t, re) => t.replace(re, (m) => sign(m)), text);
/** An account as a bank prints it, in groups: "5010 0234 5678 90", "50100-2345-6789". It is looked for before what stands behind a word such as "acct", which would take its first group alone. */
const GROUPED = /(?<![\p{Nd},.])\p{Nd}{3,}(?:(?:[ \u00a0.-]\p{Nd}{3,}){2,}(?:[ \u00a0.-]\p{Nd}{1,2})?|(?:-\p{Nd}{4,})+)(?!\p{Nd}|[,.]\p{Nd})/gu;
const SHAPES = (): RegExp[] => { const all = PATTERNS.map(([, re]) => re), at = PATTERNS.findIndex(([kind]) => kind === 'REF'); return [...all.slice(0, at), GROUPED, ...all.slice(at), /(?<![\p{Nd},.])(?:\p{Nd}{8,}|(?=(?:\p{Nd},?){8})\p{Nd}{1,3}(?:,\p{Nd}{2,3})+)(?!\p{Nd}|[,.]\p{Nd})/gu]; };

// ---- Long numbers. Not a pattern but a count, so a number nobody thought of is caught too

const long = (r: { digits: string; said: number }) => r.said > 2 && r.digits.length > 7;
/** Eight digits or more, however they are spaced, broken or written. */
const RUN = /\d(?:[^\p{L}\p{M}\p{N}\uE000\uE001]{0,4}\d){7,}/gu;
/** `PIECE`: what such a run may be made of without being an account: dates, hours, and sums of money in a list. */
const callable = (run: string, before = '') => before === '+' || /^(?:0?[6-9]\d{4}[ -]?\d{5}|0\d{2,4}[ -]\d{6,8}|\d{3}\)?[ -]\d{3}[ -]\d{4})$/.test(run);
const PIECE = /(?<iso>20\d\d-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01]))(?!\d|[./-]\d)|(?<date>(?:0?[1-9]|[12]\d|3[01])([/.-])(?:0?[1-9]|[12]\d|3[01])\3(?:20\d\d|[2-4]\d))(?!\d|[./-]\d)|(?<time>(?:[01]?\d|2[0-3]):[0-5]\d(?::[0-5]\d)?)(?![\d:])|(?<sum>\d{1,3}(?:,\d{2,3})*,\d{3}(?:\.\d{1,2})?|[1-9]\d{0,6}(?:\.\d{1,2})?)(?!\d|[.,:/-]\d)/y;
/** "My account number is 1.1.2050, 100": it was just said whose number this is, so it is one number and neither a date nor a sum. */
const NUMBER_OF = /(?<![\p{L}\p{N}])(?:(?:account|acct|a\/c|ac|card|customer|policy|folio|member(?:ship)?|loan|iban)[ .]{1,2}(?:numbers?|no|nr|num|id)|account(?:number))(?!\p{L})[ .:#=-]*(?:is(?!\p{L})[ :]*)?$/iu;
/** Reads a run as such a list, or gives up. */
function pieces(run: string): { kind: 'when' | 'sum' | 'gap'; at: number; to: number; plain: string }[] | null {
  const s = ascii(run), out: ReturnType<typeof pieces> & object = []; let at = 0, last = '';
  while (at < s.length) {
    PIECE.lastIndex = at; const m = PIECE.exec(s); if (!m) return null;
    const g = m.groups!, kind = g.sum ? 'sum' : 'when', to = at + m[0].length;
    out.push({ kind, at, to, plain: g.iso ? `${g.iso.slice(0, 4)}, month ${g.iso.slice(5, 7)}, day ${g.iso.slice(8)}` : g.date ? g.date.replace(/[/.-](\d+)$/, ' of $1') : m[0] });
    const gap = s.slice(to).match(/^[\s,;–-]+/)?.[0] ?? ''; if (to < s.length && !gap) return null;
    if (kind === 'sum' && last === 'sum' && !/,\s|\n/.test(s.slice(out.at(-2)!.at, at))) return null;                    // "5010 0234": spaces alone join one number, they do not part two
    if (gap) out.push({ kind: 'gap', at: to, to: to + gap.length, plain: kind === 'when' ? (/[–-]/.test(gap) ? ' to ' : ' and ') : gap }); at = to + gap.length; last = kind;
  }
  return out;
}

// ---- Names

const list = (s: string) => new Set(s.trim().split(/\s+/));
/** Words that carry meaning and name nobody by themselves. */
const KIN = list('amma appa ammi abbu mummy mum mom mommy papa pa dad daddy maa ma baba dadi nani nana dada bhai didi bhaiya bhabhi chacha chachi mama mami mausi bua uncle aunty aunt auntie sister brother husband wife son daughter boss manager landlord maid grandma grandpa granny');
const BRANDS = list('swiggy zomato uber ola rapido zara myntra amazon flipkart airtel jio hotstar netflix spotify prime bigbasket blinkit zepto metro google gmail slack instagram whatsapp youtube claude vidura tesco lidl aldi ikea toit blue tokai third wave starbucks dmart decathlon croma nykaa irctc indigo paytm gpay phonepe cred visa mastercard paypal apple microsoft zoom teams notion walmart target costco');
const PLACES = list('goa pune mumbai delhi bengaluru bangalore chennai kolkata hyderabad mysuru mysore pondicherry coorg ooty munnar kerala kochi jaipur udaipur agra lucknow ahmedabad surat indore bhopal nagpur manali shimla ladakh leh rishikesh varanasi amritsar chandigarh gurgaon noida london paris berlin lisbon porto madrid rome oslo bergen dublin leeds chicago york boston dubai singapore bangkok bali tokyo nairobi mombasa lagos india nepal spain france italy portugal norway kenya brazil');
const COMMON = list(`rs inr usd eur gbp euro euros dollar dollars dear customer i i'm i've i'll i'd monday tuesday wednesday thursday friday saturday sunday mon tue tues wed thu thur thurs fri sat sun january february march april may june july august september october november december jan feb mar apr jun jul aug sep sept oct nov dec
bp pan otp emi upi pnr ifsc tv ok note q1 q2 q3 q4 hindi english tamil telugu kannada marathi bengali spanish portuguese ramadan ramzan thanksgiving halloween ugadi baisakhi lohri janmashtami sankranti christmas diwali holi eid pongal onam navratri easter dussehra ganesh god
rent salary gym dentist doctor passport review bill electricity water gas internet phone dinner lunch breakfast coffee tea milk bread vegetables groceries meeting call office school bank tickets ticket flight train bus cab auto petrol film movie birthday wedding anniversary party gift cake insurance tax taxes loan deposit fund savings run walk yoga guitar swim sleep weight sugar headache migraine tablet medicine period doctor's laptop car bike house home book books form visa trip leave holiday plan week weekend today tomorrow tonight yesterday paid the a an and to for with my
new old first last second third next final big small little good best better extra spare own used weekly monthly daily yearly annual family school college university kids baby emergency rainy wholesale honeymoon retirement morning evening afternoon night early late full half free open winter`);

const everyday = (w: string): boolean => KIN.has(w) || BRANDS.has(w) || PLACES.has(w) || COMMON.has(w), bare = (w: string) => w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').replace(/['’]s$/, '');

/** A name made of everyday words, brands and places alone, such as "Amazon" or "Salary": it points at nobody. */
export const nobodys = (name: string): boolean => name.split(/[^\p{L}\p{M}'’]+/u).filter(Boolean).every((w) => everyday(bare(w))) && /\p{L}/u.test(name);
/** One letter apart, for names of five letters or more. */
function near(a: string, b: string): boolean {
  if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const x = a.slice(i), y = b.slice(i); return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y;
}
const SHOP = list('store stores traders medicals medical pharmacy cafe hotel restaurant sweets bakery electricals enterprises services electronics textiles jewellers opticals hospital clinic diagnostics tailors salon kitchen foods mart supermarket motors travels');
const touching = (gap: string) => /^ ?$/.test(gap);
const TITLE = /^(dr|mr|mrs|ms|miss|shri|smt|prof|professor|sir)$/i, AFTER = /^(uncle|aunty|auntie|aunt|ji|bhai|bhaiya|didi|bhabhi|sir|madam|anna|akka|chechi|chettan|garu)$/i;
const PERSON_NEXT = /^(with|w|met|meet|call|called|told|tell|ask|asked|from|visit|thank|paid|owe|named|lend|lent|send|sent|give|gave)$/i;
/** What only a person does, gets or is called: "bina ne", "lena ko 500", "asha owes me". */
const PERSON_DOES = /^(?:ne|ko|says|said|told|tells|wants|wanted|asked|asks|called|calls|came|comes|owes|paid|wrote|thinks|keeps|has|had|got|gave|gives|sent|took|takes|will|can|does|lent|borrowed|signed)$/i;
/** What is said of a person, and now and then of a thing: "kiran aayi thi". */
const PERSON_IS = /^(?:(?:aa?y|ga?y|bol|rah)[aie]|th[ai]|bimaa?r)$/i, STATE = /^(?:ill|sick|unwell|here|home|away|angry|upset|crying|pregnant|married|sad|tired|hurt|dead|coming)$/i;
/** What is glued to the end of a name: "Kiran'll", and in Hindi typed in a hurry "kiranko". */
const TAIL = /['’]\p{Ll}+$/u, HINDI_TAIL = /(?:ko|ka|ki|ke|ne|se|ji|la|bhai|didi)$/i;
const STOP = list('the my our your his her their this that it me him them us you a an some any is any was be are not no i we and or but aur ek kal aaj later again back when if tomorrow today tonight now in at on for to of about ya every saying');
/** A number of three figures or more that says neither what it is a sum of nor what it measures. "Met 1240 people", "rs 1200", "sugar 142", a year and an hour do, and what they say stands here. */
const UNIT = '(?:₹|%|€|(?:rs|rupees?|inr|euros?|dollars?|pounds|quid|bucks|k|lakhs?|crores?|thousand|steps|people|words|pages|kcal|calories|kms?|kilos?|kg|g|ml|l|m|miles|metres|sq|mins?|minutes|hours?|days|stars|am|pm|show|train|bus|flight|today|tonight|tomorrow|tmrw)(?!\\p{L}))';
const SAID_OF = '(?:(?:rs\\.?|inr|usd|ksh|class|room|flat)|(?:bp|pressure|sugar|pulse|weight|fever|temp(?:erature)?)(?: (?:was|is|at|as|of|over|on))?)', AN_HOUR = '(?:at|by|from|till|until|before|after|around|on|not|to|kal|aaj|train|bus|flight|shift|(?:mon|tues?|wed|thurs?|fri|sat|sun)(?:day)?)';
const UNKNOWN = new RegExp(`(?<![\\p{L}\\d.,:/₹$€£-]|(?<!\\p{L})${SAID_OF} ?)(?:(?!(?:20[23]\\d|(?<=(?<!\\p{L})(?:in|since|year) )(?:19|20)\\d\\d)(?!\\d))\\d{3,7}|\\d{1,3}(?:,\\d{2,3})+(?:\\.\\d\\d?)?|(?<!(?<!\\p{L})${AN_HOUR} )\\d{1,6}(?:\\.\\d{1,6})+)(?!\\d|[.,:/-]\\d|\\p{L}| ?${UNIT})|(?<=(?<!\\p{L})exp(?:iry|ires)? )\\d\\d/\\d\\d(?!\\d)`, 'giu');

export class Mask {
  private back = new Map<string, string>();
  private made = new Map<string, { text: string; id?: Id; is?: string }>();
  private count: Record<string, number> = {};
  private hiddenNames = new Set<string>();         // without accents, to know one again; two that differ by an accent are two names all the same
  private worded = new Map<string, string>();      // "17/12 of 2026" back to "17/12/2026"
  private joined = new Set<string>();              // "xACCOUNT1": stand-ins that follow a letter, so that "STEP1" in an answer is left alone
  private known: Known;
  constructor(known: Known) { this.known = hideable(known); }

  /** One person or place is one stand-in, however it is typed: two would be two people to the model, and "tara" would have no fever while Tara had one.
   *  It comes back as their own record spells it. A name nobody has on record comes back with its capital, once it has been seen with one. Everything else comes back exactly. */
  private token(kind: string, text: string, known?: Person | string): string {
    const p = typeof known === 'object' ? known : undefined, name = kind === 'P' || kind === 'N';
    const key = p ? `known|${p.id}` : known ? `place|${bare(text)}` : name && bare(text).length > 2 ? `name|${text.normalize('NFC').toLowerCase()}` : `${kind}|${text}`, had = this.back.get(key);
    if (name && !p) this.hiddenNames.add(bare(text));
    // Typed by the first name alone, it comes back as the first name: "buy a rose" is not "buy a Rose Thomas". The full name wins once it is there.
    const short = p && /\s/.test(p.name) && ![p.name, ...(p.also ?? [])].some((n) => bare(n) === bare(text)), own = short ? (ALSO_WORDS.has(bare(text)) ? text : p.name.split(/\s+/)[0]) : p?.name;
    if (had) { const m = this.made.get(had)!; if (short ? /^\p{Ll}/u.test(m.text) && /^\p{Lu}/u.test(own!) : p ? true : name && /^\p{Ll}/u.test(m.text) && /^\p{Lu}/u.test(text)) m.text = own ?? text; return had; }
    this.count[kind] = (this.count[kind] ?? 0) + 1; const t = `${kind}${this.count[kind]}`;
    this.back.set(key, t); this.made.set(t, { text: own ?? (known as string | undefined) ?? text, ...(p ? { id: p.id, is: p.is } : {}) }); return t;
  }

  /** It is read in its plain form (plain.ts), and each thing that is hidden comes back as it was typed. A PIN or a password in a record of theirs does not come back: it stays here. */
  hide(words: string): string {
    const text = blank(words, this.known.cleared, ['code', 'lock', 'password']), plain = plainForm(text), before = new Set(this.made.keys()), out = this.shaped(this.hidden(plain.text));
    if (plain.text !== text) for (const [t, m] of this.made) { const i = before.has(t) || m.text === t ? -1 : plain.text.indexOf(m.text); const typed = i < 0 ? '' : plain.typed(i, i + m.text.length); if (typed && plainForm(typed).text === m.text) m.text = typed; }
    return out;
  }
  /** What looks like a password only now, and would be stopped by the last gate: stand-ins run into what was typed beside them ("MenonP1EMAIL1$1"), and a word of the next line, which stands behind "pw" since the two lines are one. It goes under a mark, whole. */
  private shaped(sent: string): string {
    for (let i = 0, was = ''; i < 4 && was !== sent; i++) {
      was = sent; for (const h of secret(sent, this.known.cleared)) if (h.kind === 'password' && h.doubt) { const { text, bad } = this.show(h.text), line = sent; if (!bad.length) sent = sent.replace(new RegExp(`(?<![\\p{L}\\p{N}])${literal(h.text)}(?![\\p{L}\\p{N}])`, 'gu'), (_, at: number) => this.number(text, `shaped|${line}|${at}`, (t) => t)); }
    }
    return sent;
  }
  /** "P1" typed by the person stands for itself, and our own numbers start after it. */
  private own(text: string): void {
    for (const m of text.matchAll(TOKEN)) if (!this.made.has(m[0])) { this.count[m[1]] = Math.max(this.count[m[1]] ?? 0, +m[2]); this.made.set(m[0], { text: m[0] }); }
  }
  private hidden(text: string): string {
    this.own(text);
    const held: string[] = [], hold = (t: string) => `\uE000${held.push(t) - 1}\uE001`; let out = text.replace(TOKEN, (t) => hold(t));
    // "Nine eight four five zero one": a long number said as words is as long as one in figures.
    for (const r of spelled(out).filter(long).reverse()) out = out.slice(0, r.at) + hold(this.token(r.digits.length === 10 ? 'PHONE' : 'ACCOUNT', out.slice(r.at, r.to))) + out.slice(r.to);
    for (const [kind, re] of PATTERNS) {
      if (kind === 'PHONE') out = this.long(out, hold);                                                    // whole runs first: a rule that took half of one would let the other half go
      out = swap(out, ascii(out), re, (m) => hold(this.token(kind, m)));
    }
    const theirs = (again: boolean) => {
      for (const p of this.known.places) out = out.replace(place(p), (m) => hold(this.token('PLACE', m, p)));
      // Names of more than one word go first, whole, and with an s that lost its apostrophe: "kiran shahs house".
      for (const p of this.known.people) for (const n of [p.name, ...(p.also ?? [])]) if (/\s/.test(n)) out = out.replace(whole(n), (m) => hold(this.token('P', m, p))).replace(whole(`${n}s`), (m) => `${hold(this.token('P', m.slice(0, -1), p))}'s`);
      // "pay Kiran5000": a name we are sure of, with a number straight after it.
      out = out.replace(again ? /(?<![\p{L}'’]\p{M}*)\p{L}[\p{L}\p{M}]+(?=\p{Nd})/gu : /(?<![\p{L}\p{N}'’]\p{M}*)\p{L}[\p{L}\p{M}]+(?=\p{Nd})/gu, (m, at: number) => { const p = this.find(m), low = bare(m); return p || begins(this.known, m).length || (again && (seam(out, at, held) || lostApostrophe(this.known, m).length)) || (GIVEN.has(low) && !ALSO_WORDS.has(low) && !everyday(low)) ? hold(this.token('P', m, p)) : m; });
    };
    theirs(false);
    // "Blue#moon42 on the box": it looks like a password, and nothing says so.
    out = out.replace(/(?<![^\s"“(])[^\s"“”()\uE000\uE001{}]*[!#$%^*=+_][^\s"“”()\uE000\uE001{}.,;:?]*/gu, (m, at: number) => (typed(m) ? this.number(m, `typed|${text}|${at}`, hold) : m));
    const rest = (walk: string) => { out = this.names(out, held, hold).replace(UNKNOWN, (m, at: number) => this.number(m, `${text}|${walk}${at}`, hold)); };   // a place of the second walk is none of the first: two figures would have one mark
    rest('');
    // Only now, and on what can still be read: whatever was hidden by then stays hidden, and no word is judged otherwise because another one was parted.
    const first = out; out = this.apart(out, hold); theirs(true); if (out !== first) rest('again ');
    // A stand-in and a digit would run together ("P15000"), so a dot goes between them and is taken out again by `show`.
    const sent = out.replace(/\uE000(\d+)\uE001/gu, (m, i) => (held[+i] ? m : '')).replace(/\uE000(\d+)\uE001(?=(\p{M}*\p{Nd})?(?:\uE000(\d+)\uE001)?)/gu, (_, i, digit, then) => { const t = held[+i]; if (!(digit || /^\p{Nd}/u.test(held[+(then ?? -1)] ?? ''))) return t; this.worded.set(`${t}·`, this.made.get(t)?.text ?? t); return `${t}·`; });
    for (const m of sent.matchAll(TOKEN)) { const before = sent[m.index - 1] ?? ''; if (/[A-Za-z_]/.test(before)) this.joined.add(before + m[0]); }
    return sent;
  }

  /** "Asha'sDr Menon", "AshaKiran": a name we know with the next word run into it. An empty place goes between the two, so that each is read as a word of its own. `seam` says which word stood behind one. */
  private apart(text: string, hold: (t: string) => string): string {
    const all = [...this.known.people.flatMap((p) => [p.name, ...(p.also ?? [])].flatMap((n) => { const first = n.split(/\s+/)[0]; return begins(this.known, first).length ? [n, first] : [n]; })), ...this.known.places].filter((n) => n.length > 2).sort((a, b) => b.length - a.length).map(literal); if (!all.length) return text;
    const one = all.join('|'), run = new RegExp(`(?<![\\p{L}\\p{M}])(?:${one})(['’]s)?(?=[\\p{L}\\p{Nd}])`, 'giu'), next = new RegExp(`^(?:${one})`, 'iu');
    // "Raghu'Asha": the gate would stop it for the second, and the first may be a name as well.
    text = text.replace(new RegExp(`(?<![\\p{L}\\p{M}'’])([\\p{L}\\p{M}'’]*[\\p{L}\\p{M}])(['’]+)(?=(?:${one})(?![\\p{L}\\p{M}]))`, 'giu'), (_, front: string, sign: string) => { const p = this.find(front); return `${hold(this.token(p ? 'P' : 'N', front, p))}${sign}${hold('')}`; });
    for (let was = ''; was !== text;) { was = text; text = was.replace(run, (m, owns: string | undefined, at: number) => {
      const rest = was.slice(at + m.length), word = /^[\p{L}\p{M}]+/u.exec(was.slice(at))![0];
      return owns || (!this.find(word) && !GIVEN.has(bare(word)) && !everyday(bare(word)) && (next.test(rest) || (/\p{Lu}$/u.test(m) ? /^[^\p{Ll}\p{Lu}]/u : /^\P{Ll}/u).test(rest))) ? m + hold('') : m;
    }); }
    return text;
  }

  private places = new Map<string, string>();
  /** Every number that nobody can say what it is, and whatever looks like a password in a sentence that names none. It comes back in the answer.
   *  A mark says nothing of what it hides: not how long it is, and not that two are the same. So each place in each line has a mark of its own, and the same line hidden twice gets the same one.
   *  A request has room for 99. After that the words are "a number", which nobody can turn back. */
  private number(typed: string, place: string, hold: (t: string) => string): string {
    let t = this.places.get(place); if (t) return hold(t);
    const n = (this.count.NUMBER ?? 0) + 1; if (n > 99) return 'a number'; this.count.NUMBER = n; t = `NUMBER${n}`; this.places.set(place, t); this.made.set(t, { text: typed }); return hold(t);
  }

  /** Dates and hours are put into words ("17/12 of 2026"), long amounts keep their place as AMOUNT1, and any other long run is an account of some kind. */
  private long(text: string, hold: (t: string) => string): string {
    return swap(text, ascii(text), RUN, (run, at) => {
      const money = /^\d+(?:\.\d{1,2})?$/.test(ascii(run)) && (/(?:₹|\brs\.?|\binr|€|£|\$)\s*$/i.test(text.slice(0, at)) || /^\s*(?:rupees|rs|inr|euros?|pounds|dollars)\b/i.test(text.slice(at + run.length))), read = pieces(run), parts = NUMBER_OF.test(text.slice(Math.max(0, at - 60), at)) || (text[at - 1] === '#' && read?.[0].kind === 'when') ? null : read;   // "folio #1/1/20" is a number and no date: as a date it was let through to the last gate, which held the whole request back (#91). "Table #4, 25/12/2026" keeps its day
      if (money) return hold(this.token('AMOUNT', run)); if (!parts) return hold(this.token(callable(ascii(run), text[at - 1]) ? 'PHONE' : 'ACCOUNT', run));
      // What we write in the place of a date is held, so that no later rule takes a piece out of our own words.
      let out = '', said = '', worded = ''; const close = () => { if (worded) { this.worded.set(worded, said); out += hold(worded); said = worded = ''; } };
      parts.forEach((p, i) => {
        const typed = run.slice(p.at, p.to), joins = p.kind === 'gap' && (parts[i - 1]?.kind === 'when' || parts[i + 1]?.kind === 'when');
        if (p.kind === 'when' || joins) { said += typed; worded += joins && parts[i - 1]?.kind !== 'when' ? ' and ' : p.plain; } else { close(); out += p.kind === 'sum' ? hold(this.token('AMOUNT', typed)) : typed; }
      });
      close(); return out;
    });
  }

  /** Stand-ins of which nobody can say whether they are a person: "seema" is a name and a border. */
  private doubts = new Set<string>(); private certain = new Set<string>();
  /** Told beside a text that holds one, so that no answer is built on a guess. */
  unsure(text: string): string { const all = [...new Set(text.match(TOKEN) ?? [])].filter((t) => this.doubts.has(t)); return all.length ? ` (${all.join(' and ')}: a person, or only an everyday word of theirs. Nobody knows which, so nothing may rest on it.)` : ''; }
  private names(text: string, held: string[], hold: (t: string) => string): string {
    const w = [...text.matchAll(/\p{L}[\p{L}\p{M}'’]*(?![\p{L}\p{M}'’\d])/gu)].map((m) => ({ 0: this.unglue(m[0]), index: m.index })), capital = (x: string) => /^\p{Lu}/u.test(x), titled = w.length > 3 && w.filter((m) => capital(m[0])).length / w.length >= 0.6, sum = (at?: string) => /^(?:NUMBER|AMOUNT)\d/.test(held[+(at ?? -1)] ?? '');
    let out = '', at = 0, named = false;
    w.forEach((m, i) => {
      const s = m[0], poss = s.match(/['’]s$/i)?.[0] ?? '', word = s.slice(0, s.length - poss.length), low = bare(word), prev = w[i - 1]?.[0] ?? '', next = w[i + 1]?.[0] ?? '', end = m.index + s.length;
      const gap = i ? text.slice(w[i - 1].index + prev.length, m.index) : '', starts = !i || /[.!?\n:]|["“«„]$/.test(gap), joins = touching(text.slice(end, w[i + 1]?.index)), inside = !starts && !titled && capital(word);
      const p = this.find(word), owner = p || poss ? [] : lostApostrophe(this.known, word, next && joins ? next : '', inside);
      if (owner.length) { out += `${text.slice(at, m.index)}${hold(this.token(owner.length > 1 ? 'N' : 'P', word.slice(0, -1), owner.length > 1 ? undefined : owner[0]))}'s`; at = end; named = false; return; }
      // What says that it is a person: only the sentence around it counts. `both`: the name is an everyday word as well, "rose", "will", and needs such a sign.
      const keep = everyday(low), both = ALSO_WORDS.has(low), cue = ((TITLE.test(prev) && !PERSON_DOES.test(word)) || (AFTER.test(next) && joins)) && !KIN.has(low) && !STOP.has(low) && low.length > 1, does = joins && PERSON_DOES.test(next), sure = cue || !!poss || PERSON_NEXT.test(prev) || does || inside;
      const behind = /^\s*(?:(?:₹|rs\.?|[$€£])\s*)?(?:\uE000(\d+)\uE001|(?!20[23]\d(?!\d))\d{2,}(?![\d:.]*\s?(?:am|pm|h|:)))/iu.exec(text.slice(end, end + 40)), money = !!behind && (!behind[1] || sum(behind[1])), gave = /^(?:kar|karwa|de|le|bol|bata)$/i.test(prev);      // "order kar diya", "karwa lena": what stands behind such a word is the rest of the verb
      let kind = '', doubt = false;
      if (p) kind = 'P'; else if (gave && !sure) kind = '';
      else if (begins(this.known, word).length) kind = 'N';                                                                          // two people are called Kiran: hidden, and tied to neither
      else if (!both && !keep && low.length > 2 && !STOP.has(low) && this.hiddenNames.has(low)) { kind = 'N'; doubt = !sure; }    // hidden once in this request, hidden everywhere in it
      else if (TITLE.test(word) && joins && next) kind = '';                                                                         // "Dr" is not the name, what follows is
      else if (cue) kind = 'P';
      else if (!PLURAL_TOO.has(low) && this.close(low)) kind = 'N';                                                                  // Karan is not a misspelt Kiran: hidden, and never tied to him
      else if (GIVEN.has(low) && !both && (!COMMON.has(low) || (low === 'ganesh' && (money || sure)))) { kind = 'P'; doubt = !sure; }
      else if (both && !COMMON.has(low) && (inside || does || money || (joins && (PERSON_IS.test(next) || (/^(?:is|was)$/i.test(next) && STATE.test(w[i + 2]?.[0] ?? '')))) || (!starts && PERSON_NEXT.test(prev)))) { kind = 'P'; doubt = !does && !inside && !PERSON_NEXT.test(prev); }
      else if (low === 'may' && word === 'May' && does) kind = 'P';
      else if (named && touching(gap) && capital(word) && !keep && !SHOP.has(low)) kind = 'N';                                       // the name after a name
      else if (!keep && inside && /^(?:\p{Lu}['’])?\p{Lu}[\p{Ll}\p{M}]+$/u.test(word)) kind = 'N';                                   // a capital where none is needed: some name
      if (!kind && seam(text, m.index, held) && !TITLE.test(word)) kind = 'N';                                // it was run into a name we know: nobody can say what it is
      const t = kind ? this.token(kind, word, p) : ''; if (t && doubt) { if (!this.certain.has(t)) this.doubts.add(t); } else if (t) { this.certain.add(t); this.doubts.delete(t); }
      out += text.slice(at, m.index) + (kind ? hold(t) + poss : s); at = end; named = Boolean(kind);
    });
    return out + text.slice(at);
  }
  /** The name inside a word that has something glued to its end. Every other word comes back as it is. */
  private unglue(s: string): string {
    const known = (x: string) => !!this.find(x) || begins(this.known, x).length > 0; if (known(s.replace(/['’]s$/, ''))) return s;
    const quoted = s.replace(/['’]+$/, ''); if (quoted !== s && known(quoted)) return quoted;
    const name = s.replace(TAIL, ''); if (name !== s && !/['’]s$/.test(s) && (known(name) || GIVEN.has(bare(name)))) return name; const stem = s.replace(HINDI_TAIL, ''); return stem !== s && stem.length > 3 && !GIVEN.has(bare(s)) && this.find(stem) ? stem : s;
  }
  private find(word: string): Person | undefined {
    const low = bare(word), whole = this.known.people.find((p) => [p.name, ...(p.also ?? [])].some((n) => bare(n) === low)); if (whole) return whole;
    // "manoj" is Manoj Kumar when only one person begins that way.
    const first = begins(this.known, word); return first.length === 1 ? first[0] : undefined;
  }
  private close = (low: string) => this.known.people.some((p) => [p.name, ...(p.also ?? [])].some((n) => near(low, bare(n))));

  /** Put the words back. `bad` names stand-ins this phone never made: an answer that holds one is thrown away. */
  show(text: string): { text: string; bad: string[] } {
    const bad: string[] = [], own = [...this.worded.keys()].sort((a, b) => b.length - a.length).map(literal);   // the longest first: one may begin with another
    // In one walk: a figure that is put back first would run into the stand-in before it, and "P1" and "5000" would be "P15000".
    const out = text.replace(new RegExp([...own, TOKEN.source].join('|'), 'g'), (t, _k, _n, at: number) => { const typed = this.worded.get(t); if (typed !== undefined) return typed; const before = text[at - 1] ?? ''; if (/[A-Za-z_]/.test(before) && !this.joined.has(before + t)) return t; const m = this.made.get(t); if (!m) bad.push(t); return m?.text ?? t; }); return { text: out, bad };
  }
  who(token: string): { name: string; id?: Id } | undefined { const m = this.made.get(token.match(TOKEN)?.[0] ?? ''); return m && { name: m.text, ...(m.id ? { id: m.id } : {}) }; }
  /** Somebody hidden here has died, by what their own record says they are: "late wife". */
  get mourned(): boolean { return [...this.made.values()].some((m) => gone(m.is)); }
}
/** Those whose full name begins with this word: "kiran" for Kiran Shah and Kiran Rao, also when the word means something else ("will it rain", for who knows a Will Smith: it comes back whole). Not for months, days and the like ("May Chen"). */
export const begins = (k: Known, word: string): Person[] => {
  const low = bare(word); if (low.length < 3 || TITLE.test(low) || KIN.has(low) || COMMON.has(low) || PLACES.has(low)) return [];
  return k.people.filter((p) => [p.name, ...(p.also ?? [])].some((n) => /\s/.test(n) && bare(n.split(/\s+/)[0]) === low));
};
/** Is this word a name, of a person, a place or a brand, and so written with its capital? */
/** Who somebody is to the person says that they have died: "late brother". */
export const gone = (is?: string): boolean => /\b(late|died|dead|passed away|deceased|in memory)\b/i.test(is ?? '');
export const isName = (k: Known, word: string): boolean => { const w = bare(word.replace(/['’]s$/i, '')); return w.length > 1 && (PLACES.has(w) || BRANDS.has(w) || [...k.people.flatMap((p) => [p.name, ...(p.also ?? [])]), ...k.places].some((n) => n.split(/\s+/).some((x) => bare(x) === w)) || KIN.has(w)); };
/** What an s without its apostrophe can stand before when the word is also an everyday plural: "roses room", "marks birthday". */
const OWNED = /^(?:place|house|home|room|flat|office|desk|car|bike|phone|number|laptop|bag|birthday|bday|b'day|wedding|engagement|party|funeral|school|class|exam|teacher|team|boss|mom|mum|mother|dad|father|parents|wife|husband|partner|sister|brother|son|daughter|kids?|baby|family|friends?|dog|cat|money|rent|fees?|share|treat|gift|present|turn|idea|message|text|call|email|visit|flight|train|appointment|doctor|operation|surgery|medicines?|tablets?|cake|book|ghar|shaadi|janamdin)$/i;
/** Whose name this is, when the apostrophe was left out: "ellies room", "ashas place". Nobody, when somebody is called just that ("Thomas"), or when it is an everyday word and nothing says otherwise. */
export function lostApostrophe(k: Known, word: string, next = '', capital = false): Person[] {
  const low = bare(word); if (!/^\p{Script=Latin}{3,}s$/iu.test(word) || (PLURAL_TOO.has(low) && !capital && !OWNED.test(next))) return [];
  const all = (w: string) => { const whole = k.people.filter((p) => [p.name, ...(p.also ?? [])].some((n) => bare(n) === w)); return whole.length ? whole : begins(k, w); };
  return all(low).length ? [] : all(low.slice(0, -1));
}
/** "Amma" on the list of people still names nobody to a stranger, so it is left in. */
const hideable = (k: Known): Known => ({ places: k.places, people: [...(k.name ? [{ id: 'me', name: k.name, is: 'the person themselves' }] : []), ...k.people.filter((p) => !KIN.has(bare(p.name)))] });
/** Replace what `re` finds in `seen`, which is the same text with its digits made plain, by the words that stand there in `text`. */
function swap(text: string, seen: string, re: RegExp, put: (m: string, at: number) => string): string {
  let out = '', at = 0; for (const m of seen.matchAll(re)) { if (!m[0]) continue; out += text.slice(at, m.index) + put(text.slice(m.index, m.index + m[0].length), m.index); at = m.index + m[0].length; } return out + text.slice(at);
}
const literal = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Did the word at this place stand run into a name (`apart`)? */
const seam = (text: string, at: number, held: string[]): boolean => { const i = /\uE000(\d+)\uE001$/.exec(text.slice(Math.max(0, at - 9), at))?.[1]; return !!i && held[+i] === ''; };
const whole = (s: string) => new RegExp(`(?<![\\p{L}\\p{M}])${literal(s)}(?![\\p{L}\\p{M}])`, 'giu');
const place = (s: string) => new RegExp(whole(s).source.replace(/ +/g, ' *'), 'giu');

/** The last gate, run on the finished request. A fault in a rule above, or a field somebody forgot to mask, must not be able to send. */
export function leaks(sent: string, known: Known): string[] {
  const request = plainForm(sent, true).text, plain = ascii(request.replace(TOKEN, 'x')), found: string[] = secret(request, known.cleared).map((h) => h.kind); known = hideable(known);
  if (plain.search(RUN) >= 0 || spelled(request).some(long)) found.push('number');                                                                          // asks nothing of the patterns above, so their holes are not its holes
  for (const [kind, re] of PATTERNS) if (!['REF', 'BIRTH', 'ADDRESS'].includes(kind) && ascii(request).search(re) >= 0) found.push(kind.toLowerCase());
  for (const p of known.people) for (const n of [p.name, ...(p.also ?? [])]) if (whole(n).test(request) || (/\s/.test(n) && whole(`${n}s`).test(request))) found.push('person');
  for (const m of request.matchAll(/(?<![\p{L}\p{M}\p{N}'’])(\p{L}[\p{L}\p{M}]*)(?![\p{L}\p{M}])(?= (\p{L}+)|)/gu)) {
    const [, w, next] = m, stem = w.replace(HINDI_TAIL, '');              // a first name alone is that person too, and so are "ashas place" and "kiranko"
    if (begins(known, w).length || (/s$/i.test(w) && !/['’]/.test(request[m.index + w.length] ?? '') && lostApostrophe(known, w, next).length) || (stem !== w && stem.length > 3 && !GIVEN.has(bare(w)) && known.people.some((p) => [p.name, ...(p.also ?? [])].some((n) => bare(n) === bare(stem))))) found.push('person');
  }
  for (const p of known.places) if (place(p).test(request)) found.push('place');
  return [...new Set(found)];
}
