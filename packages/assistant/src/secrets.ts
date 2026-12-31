// The one thing that is looked for on the device before a sentence goes to the AI (#192): a password, a PIN, a code that works once, the number of a card or of a paper. A sentence with one goes nowhere.
// It reads English, and the few Hindi words that people in India type among it. It finds a secret by its shape, or by its name with something beside it, and understands nothing else.
// What is only likely is a doubt, and the person is asked: "Is there a secret in this?"
import { plainForm } from './plain.ts';

export type SealedKind = 'pan' | 'card' | 'aadhaar' | 'tax' | 'code' | 'lock' | 'password' | 'passport' | 'voter' | 'gst';
/** `text`: as it stands in the sentence. `as`: the same in one piece, when it was split, disguised or said in words. `doubt`: likely and no more. Whoever does not ask the person takes it for a secret. */
export interface SealedHit { kind: SealedKind; text: string; as?: string; doubt?: true }
interface Hit { kind: SealedKind; at: number; to: number; doubt?: boolean }

const re = (s: string, flags = 'iu') => new RegExp(s, flags), word = (s: string) => `(?<![\\p{L}\\d])(?:${s})(?!\\p{L})`, set = (s: string) => new Set(s.trim().split(/\s+/));
/** Digits of every script as 0 to 9, place for place, so that a match here stands at the same place in the text. */
export const ascii = (s: string): string => s.replace(/\p{Nd}/gu, (c) => { if (c.length > 1) return '00'; const n = c.charCodeAt(0), low = n & 15; return String(/\p{Nd}/u.test(String.fromCharCode(n - low)) ? low : low - 6); });
/** The check digit of a card. */
export const luhn = (s: string): boolean => [...s].reverse().reduce((t, c, i) => { const d = +c * (i % 2 ? 2 : 1); return t + (d > 9 ? d - 9 : d); }, 0) % 10 === 0;
/** The check digit of Aadhaar: turns and flips of a pentagon. */
const FLIP = [1, 5, 7, 6, 2, 8, 3, 0, 9, 4], turn = (a: number, b: number): number => (a < 5 ? (b < 5 ? (a + b) % 5 : 5 + ((a + b) % 5)) : b < 5 ? 5 + ((a - b) % 5) : (a - b + 5) % 5);
export const verhoeff = (s: string): boolean => [...s].reverse().reduce((c, x, i) => { let d = +x; for (let k = i % 8; k > 0; k--) d = FLIP[d]; return turn(c, d); }, 0) === 0;

// ---- Figures that are said as words: "four four seven one", "double four 71", "char char saat ek"

const FIGURE = new Map([...['zero oh shunya', 'one ek', 'two do', 'three teen', 'four char chaar', 'five paanch panch', 'six chhe che', 'seven saat', 'eight aath', 'nine nau'].flatMap((ws, i) => ws.split(' ').map((w) => [w, `${i}`] as const)),
  ...'ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ').map((w, i) => [w, `${10 + i}`] as const), ...'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ').map((w, i) => [w, `${i + 2}0`] as const)]);
const TIMES: Record<string, number> = { double: 2, triple: 3 }, SAYS = `(?:${[...FIGURE.keys(), ...Object.keys(TIMES)].join('|')})(?!\\p{L})`, SAID = re(`(?<![\\p{L}\\d])(?:${SAYS}|\\d+)(?:[\\s,.–-]{1,3}(?:${SAYS}|\\d+(?!\\p{L})))+`, 'giu');
/** Fills the place that a word leaves when its figure stands there, so that every sign keeps its place. */
const FILLER = '\uE003', pad = (s: string, n: number, by = FILLER) => (s + by.repeat(Math.max(0, n - s.length))).slice(0, n);
const inFigures = (text: string): string => text.replace(SAID, (row) => {
  const all = [...row.matchAll(/\p{L}+|\d+|[^\p{L}\d]+/gu)].map((m) => m[0]); if (!all.some((x) => /\p{L}/u.test(x))) return row; const says = (x = '') => FIGURE.get(x.toLowerCase()) ?? (/^\d$/.test(x) ? x : '');
  // "Ninety eight" is 98, and "double five" is 55.
  return all.map((x, i) => { const n = TIMES[x.toLowerCase()], own = says(x), next = says(all[i + 2]); return n ? pad(next.repeat(n - 1), x.length) : !/\p{L}/u.test(x) || !own ? x : pad(/^[2-9]0$/.test(own) && /^[1-9]$/.test(next) ? own[0] : own, x.length); }).join('');
});
/** Rows of figures of which some are words. `said`: how many. */
export const spelled = (text: string): { at: number; to: number; digits: string; said: number }[] => { const plain = ascii(text); return [...plain.matchAll(SAID)].map((m) => ({ at: m.index, to: m.index + m[0].length, digits: inFigures(m[0]).replace(/\D/g, ''), said: (m[0].match(/\p{L}+/gu) ?? []).length })).filter((x) => x.said); };

// ---- What says so by its shape

const GAP = `${FILLER}*[\\s.,:–—_/|·•*~-]{0,3}`, S = `${FILLER}*[ .–—_/|·•*~-]{0,3}`, row = (from: number, to: number, s = S) => `\\d(?:${s}\\d){${from - 1},${to - 1}}(?!\\d)${FILLER}*`;
const CARDS = [re(`(?<!\\d)${row(13, 19)}`, 'gu'), /(?<!\d)(?=(\d{4}([ .-]{1,3})\d{4}\2\d{4}\2\d{4}(?!\d)|\d{4}[ .-]\d{6}[ .-]\d{4,5}(?!\d)|\d{13,19}(?!\d)))\d+/g];
const NUMBER_OF = re(`(?<!\\p{L})(?:upi|utr|rrn|imps|neft|ref(?:erence)?|txn|transaction|order|awb|tracking|invoice|bill|ticket|booking|consumer|policy|folio|acc(?:oun)?t|a/c|parcel|consignment|shipment|meter|pnr|loan|customer|membership|registration|application|complaint)(?: ?(?:no|number|id|ref))?\\.?(?: is)?[ :#/-]*$`);
const SHAPES: [SealedKind, RegExp][] = [
  ['tax', /(?<![\d-])\d{3}-\d{2}-\d{4}(?![\d-])/g], ['tax', re(`${word('ssn|social security')}[^\\d\\n]{0,25}(${row(9, 9)})`, 'giu')], ['gst', /(?<![A-Z\d])\d{2}[ -]?[A-Z]{5}[ -]?\d{4}[ -]?[A-Z][ -]?[A-Z\d][ -]?Z[ -]?[A-Z\d](?![A-Z\d])/gi],
  // The fourth letter of a PAN says whose it is, and only ten are given out. "Rents 1200 a month" has the shape as well, so with gaps in it it is written large, or its word stands in front.
  ['pan', /(?<![A-Z\d])[A-Z]{3}[ABCFGHJLPT][A-Z]\d{4}[A-Z](?![A-Z\d])/gi], ['pan', /(?<![A-Z\d])[A-Z](?:[ .-]?[A-Z]){2}[ .-]?[ABCFGHJLPT][ .-]?[A-Z](?:[ .-]?\d){4}[ .-]?[A-Z](?![A-Z\d])/g], ['pan', re(`${word('pan')}[^\\n]{0,30}?(?<![A-Z\\d])([A-Z](?:[ .-]?[A-Z]){4}(?:${S}\\d){4}${S}[A-Z])(?![A-Z\\d])`, 'giu')],
  ['passport', re(`${word('passport')}[^\\d\\n]{0,30}?(?<![\\p{L}\\d])([A-Z]{0,2}[ -]?${row(7, 9)})`, 'giu')], ['passport', re(`(?<![\\p{L}\\d])([A-Z][ -]?\\d{7})(?!\\d)[^\\d\\n]{0,25}${word('passport')}`, 'giu')], ['voter', re(`${word('voter|epic')}[^\\d\\n]{0,30}?(?<![\\p{L}\\d])([A-Z]{3}[ -]?${row(7, 7)})`, 'giu')],
  ['password', /-----BEGIN [A-Z ]{0,30}PRIVATE KEY-----[^-]*(?:-----END [A-Z ]{0,30}PRIVATE KEY-----)?|(?<![\w-])(?:sk-|[sr]k_(?:live|test)_|gh[pousr]_|github_pat_|glpat-|xox[a-z]-|AKIA|AIza|eyJ[\w-]{8,300}\.)[\w.-]{12,}|(?<![\w/=-])(?:0x)?[\da-f]{64}(?!\w)/gi],
];
function byShape(text: string): Hit[] {
  const out: Hit[] = [], put = (kind: SealedKind, m: RegExpMatchArray, doubt = false) => { const s = m[1] ?? m[0], at = m.index! + (m[1] ? `${m[0]}${text.slice(m.index! + m[0].length, m.index! + 80)}`.indexOf(s) : 0); out.push({ kind, at, to: at + s.length, doubt }); }, before = (m: RegExpMatchArray) => text.slice(Math.max(0, m.index! - 30), m.index), digits = (m: RegExpMatchArray) => (m[1] ?? m[0]).replace(/\D/g, '');
  // Two figures here and two there may be a list of weights: with a right check digit that is a doubt. So is a number that is said to be one of an order, and one of a card with a slip in it.
  for (const c of CARDS) for (const m of text.matchAll(c)) if (luhn(digits(m)) || (digits(m).length === 16 && CARD.test(before(m)))) put('card', m, !luhn(digits(m)) || NUMBER_OF.test(before(m)) || (/(?<!\d)\d{2}(?!\d)/.test(m[1] ?? m[0]) && /\D\d\d\D+\d\d\D/.test(m[1] ?? m[0])));
  // Without its word a right check digit is a doubt: one in ten of all numbers has one. A mobile number with 91 in front has twelve figures too, and so has a payment, which says so.
  for (const m of text.matchAll(re(`(?<!\\d[ .-]?)${row(12, 12)}(?![ .-]?\\d)`, 'gu'))) { const said = AADHAAR.test(text), n = digits(m); if (said || (verhoeff(n) && /^[2-9]/.test(n) && !/^91[6-9]/.test(n) && /^(?:\d{4}(\D*)\d{4}\1\d{4}|\d(?:\D+\d){11})\D*$/.test(m[0]) && !NUMBER_OF.test(before(m)))) put('aadhaar', m, !said); }
  // Small and large letters, a figure and a sign in one word, as sites ask for: nobody calls it a password, and it may be one. An address, a link, a room and an hour are none.
  for (const m of text.matchAll(/\S{8,64}/gu)) { const s = bare(m[0]), i = m.index + m[0].indexOf(s); if (s.length > 7 && MIXED.test(s) && !NO_MIX.test(s) && !/\d[ .-]?$/.test(text.slice(0, i)) /* the end of a number that began before it */) out.push({ kind: 'password', at: i, to: i + s.length, doubt: true }); }
  for (const [kind, shape] of SHAPES) for (const m of text.matchAll(shape)) put(kind, m); return out;
}
const MIXED = /^(?=.*\p{Ll})(?=.*\p{Lu})(?=.*\d)(?=.*[!#$%^&*@~+=?])[\p{L}\d!#$%^&*@~+=?_-]+$/u, NO_MIX = /^(?:[#@]|\d+%|\p{L}+(?:#\p{L}?\d+\p{L}?|[@+&=-]?\d{1,2}(?:[ap]m|\p{L})?)$)|[?&]\p{L}+=|^\S+@\p{L}+$/u;
const AADHAAR = re(word('a+dh?aa?r|uidai')), CARD = re(`${word('cards?|visa|amex|rupay|mastercard')}(?: (?:no\\.?|number|is))*[ :#-]*$`);

// ---- What says so by its name

const LOCK = 'lockers?|doors?|gate|safe|vault|alarm|lock|padlock|keypad|garage|shed|suitcase|trolley|bike|cycle|building|lift|almirah|cupboard|entry|house|flat|apartment|office|gym|parking|society|lobby', BANK = 'atm|cards?|debit|credit|upi|bank|sim|phone|mobile|app|login|net ?banking|laptop|wi-?fi|hdfc|icici|sbi|axis|kotak|paytm|gpay|otp|cvv';
const NAMES = [
  `(?<code>cvv2?|cvc2?|(?:number|digits|three) on the back|otps?|[mt]-?pin|pass ?codes?|one[- ]time (?:code|password|pin)|(?:verification|security|access|unlock|login|secret|2fa|atm|card|digit) codes?)`,
  `(?<lock>(?:${LOCK})(?: door| lock)? (?:codes?|combination|combo)|(?:code|combination) (?:for|of|to) (?:(?:the|my|our) )?(?:\\p{L}+ ){0,2}?(?:${LOCK})|(?:${LOCK}|phone|laptop) (?:opens|unlocks) with)`, `(?<hold>(?:pad)?lock|lockers?|keypad|safe|vault|gate|cash machine)`,
  `(?<post>pin[- ]?codes?)`, `(?<pin>pins?)`, `(?<bare>code|combination)`,
  `(?<pass>pas?s? ?wo?r?ds?|pass(?= ?[:=])|(?:wi-?fi|login|email) pass|passwrd|pass ?phrases?|passwd|pwd|pw|(?:wi-?fi|hotspot|router) (?:key|code|pin)|(?:recovery|private|api|secret|backup) (?:keys?|codes?)|(?:api|access) token)`,
  `(?<net>wi-?fi|hotspot|router|log ?in|user ?(?:name|id))`, `(?<soft>memorable (?:word|name|place)|(?:secret|security|code) ?(?:word|answer|question)|maiden name)`,
].join('|'), NAMED = re(word(NAMES), 'giu');
/** Before these a code is known to everybody, and beside those a pin holds cloth or a note. */
const OPEN = /(?<!\p{L})(?:zip|post(?:al)?|area|country|city|std|discount|promo|coupon|voucher|offer|referral|invite|gift|dress|error|source|status|exit|qr|bar|morse|colou?r|hsn|sac|ifsc|swift|branch|product|item|course|subject|exam|booking|confirmation|tracking|airport|http)[ -]$/iu;
const CLOTH = /(?<!\p{L})(?:safety|hair|bobby|rolling|bowling|drawing|push|lapel|tie|hat|ten|nine|cotter|firing|nose|map|location|drop a)[ -]$/iu, NO_PIN = /^[ -](?:boards?|badges?|cushion|stripes?|point|machine|balls?|wheel|cones?|head|drop|size)(?!\p{L})/iu;
/** "Pin the photos up at 9", "pin it", and not "the pin to my card". */
const TO_PIN = /^\s+(?:the|it|this|that|these|those|them|an?|up|down|to|on|\d+ \p{L}|kar\p{L}*|lag\p{L}*)(?!\p{L})/iu, OWNED = re(`(?<!\\p{L})(?:my|the|our|your|his|her|its|new|old|mera|meri|ka|chang(?:e|ed|ing)|(?:re)?set|updated?|\\p{L}+['’]s|${BANK}|${LOCK})[ -]$`);
/** Signs and small words that may stand between a name and what it names. */
const SMALL = `is|are|was|be|as|now|hai|the|my|our|your|his|her|new|old|current|it|its|it['’]s|this|number|no\\.?|code|for|of|ka|ki|ke|mera|meri|set|changed|updated|to|${BANK}|${LOCK}`, FILL = `(?:[\\s:=>#"'“‘(–—-]+(?![\\s:=>#"'“‘(–—-])|(?:${SMALL})(?![\\p{L}'’])){0,14}`, TELL = `(?:[:=>]|(?<!\\p{L})(?:is|are|was|as|hai|it['’]?s|(?:changed|set|reset|updated|change|update)(?: \\p{L}+){0,3} to)(?!\\p{L}))`;
const HOUR = '(?:[01]?\\d|2[0-3]):[0-5]\\d(?![\\d:])', UNIT = '(?!\\s?(?:%|(?:rs|rupees?|inr|euros?|dollars?|bucks|k|lakhs?|crores?|percent|am|pm|a\\.m|p\\.m|o[\'’]?clock|baje|h|kgs?|g|kms?|m|ml|mbps|gb|min\\p{L}*|sec\\p{L}*|hours?|hrs?|days?|weeks?|months?|years?|times|people|steps|words|digits?|letters|pages?|st|nd|rd|th|a (?:month|year)|per|reps|sets)(?!\\p{L})))';
/** Behind these a number is an hour, a day, a sum or the number of a room. */
const COUNTS = '(?<!(?:₹|\\$|€|£|(?<!\\p{L})(?:rs\\.?|inr|at|by|till|until|before|after|around|about|from|since|in|on|over|under|room|order|ticket|bus|train|flight|invoice|bill|page|row|seat|year|paid|cost|costs|spent))\\s*)', PHONE = '(?!\\+?[6-9]\\d{4} ?\\d{5}(?! ?\\d))';
const NUMBER = `${PHONE}(?:(?<hour>${HOUR})|(?<n>${row(3, 12, GAP)}))${UNIT}`, BEHIND = re(`^${FILL}${NUMBER}`), TOLD = re(`^[^.,;!?()\\n]{0,60}?${TELL}${FILL}${NUMBER}`), LOOSE = re(`^[^.,;!?()\\n\\d]{1,40}?(?<!\\p{L})${COUNTS}(?!(?:19|20)\\d\\d(?!\\d))${PHONE}(?<n>${row(4, 8)})${UNIT}`), BEFORE = re(`(?<![\\p{L}\\d.,@#!_]|[\\p{L}\\d]{2}-)${COUNTS}(?<n>${HOUR}|${row(3, 8)})(?<gap>${FILL}| (?:is|was) (?:[\\p{L}'’]+ ){1,3})$`);
/** Words of an everyday sentence about a password: "is with Ravi", "is wrong", "reset on Friday", "manager". What begins with one of them is no password. */
const ORDINARY = set(`a about above after again ago all already also always an and another any app are as ask at back bad bank be because been before blocked book box broken but buy by call can cancelled case change changed changing check clean correct could delete did different do does done down each easy email empty enter error every everyone everything excellent expire expired expires fast field file find fine first fix fixed for forget forgot forgotten found friday from get getting give go going gone good got great guys had hard has have he help her here hidden hint his how i if important in incorrect inside invalid is issue it its just keep kept last later length let like link list locked login long look lost mail make manager me meeting message missing monday more must my need needed needs never new next nice no not note nothing notebook now of off office ok okay old on once one only open or order our out over page paid paper pay phone pick please policy post private problem prompt protected protection put question read ready remind required reset resets right rules same saturday save saved says screen secret secure security seems send sent set setup shared sheet she should slow so some someone something still stolen stopped store stored strong stuck sunday sure take tell temporary than that the their them then there these they thing this thursday till time to today tomorrow tonight too tuesday under unknown until up update updated us use used very was way we weak wednesday week were what when where which who why will with without wont work working works write written wrong yes yet you your kya nahi nahin bhool gaya gayi badal badalna batao bata yaad protect print printed recharge`);
const ordinary = (w: string): boolean => ORDINARY.has(w.toLowerCase().replace(/['’]s$/, '').replace(/['’]/g, '')), DOES = re(word('reset|chang(?:e|ing)|updat(?:e|ing)|forgot|forget|lost|ask|send|give|tell|share|get|find|need|check|set|create|recover|learn'));
/** Letters with figures or signs among them, as nobody writes a word. Models of things, days, addresses and "5th" are none. */
export const typed = (s: string): boolean => s.length > 3 && ((/\d/.test(s) && /\p{L}/u.test(s)) || /\p{L}[!#$%&*^~=+@_]+[\p{L}\d]|\p{L}{2}[!#$%^*+_=]+$/u.test(s) || /\p{Ll}\p{Lu}\p{Ll}/u.test(s)) && !/^(?:(?:iphone|ipad|galaxy|pixel|windows|redmi|oneplus|playstation|xbox|macbook|office|web)[-\d]|(?:you|link|git|pay|face|what|net)\p{Lu}|https?:|www\.)|@.+\.|^[\d.,:/+-]+\p{L}{0,6}$|^[•\uE002]+$/iu.test(s);
const bare = (s: string) => s.replace(/^["'“‘(]+|["'”’).,;:?]+$/gu, ''), LISTED = '(?:\\(?(?:\\d{1,2}|[a-z])[.)]\\s+|[–•*-]\\s+)?';
/** "The wifi password. It is ...", and a name that ends its line with the thing alone on the next one: as if ":" stood between them. The next line of a list is something else: "change the wifi password", "buy milk". */
function flowing(text: string): string {
  const out = text.replace(GOES_ON, (m, a: string) => pad(`${a}:`, m.length, ' ')), lines = out.split('\n'), two = lines.filter((l) => l.trim()).length === 2; if (lines.length < 2) return out;
  return lines.map((line, i) => {
    const last = (lines[i - 1] ?? '').slice(-60), next = line.replace(START, ''), said = next.trim(), name = last && said ? [...last.matchAll(NAMED)].at(-1) : undefined, joins = name && /^(?: (?:is|hai))?[ :=.–-]*$/.test(last.slice(name.index + name[0].length)) && !DOES.test(lines[i - 1]) && (two || /^\d[\d .–-]*$/.test(said) || (typed(said) && !/\s/.test(said)));
    return joins ? `:${' '.repeat(line.length - next.length)}${next}` : `${i ? '\n' : ''}${line}`;
  }).join('');
}
const START = re(`^\\s*${LISTED}(?:is\\s+)?`), GOES_ON = re(`(${word(NAMES)}[^\\n.,;]{0,12})[.,;!]?\\s{0,4}${LISTED}(?:(?:the new one|it) (?:is|was|has been)|it['’]?s|changed to|(?:i )?set it to)\\s`, 'giu');

/** What one name asks for. `least`: how many figures its number has. `told`: the word means a lot else as well, so "is" or ":" has to say it. `ask`: and even then it is only likely. */
interface Name { at: number; to: number; is: string; kind: SealedKind; least: number; told?: boolean; ask?: boolean }
function named(line: string): Name[] {
  const bank = BANKS.test(line), lock = LOCKS.test(line), whole = ALL_ONE.test(line);
  return [...line.matchAll(NAMED)].flatMap((m): Name[] => {
    const [is] = Object.entries(m.groups!).find(([, x]) => x)!, at = m.index, to = at + m[0].length, before = line.slice(Math.max(0, at - 24), at), rest = line.slice(to, to + 40), code = { at, to, is, kind: lock && !bank ? 'lock' as const : 'code' as const, least: 3 }, password = { at, to, is, kind: 'password' as const, least: 4 };
    switch (is) {
      case 'pass': return [password]; case 'soft': return [{ ...password, told: true, ask: true }]; case 'net': return [{ ...password, is: whole ? 'pass' : is, least: 8, told: true }];
      case 'bare': return OPEN.test(before) ? [] : [{ ...code, least: 4, told: !SIGNS_IN.test(line) }]; case 'hold': return [{ ...code, least: 4, told: true, ask: true }];
      // "PIN code 560038" is a place in India, and six figures long: that of a card has its card beside it. "Pin the photos up at 9" is something to do.
      case 'pin': case 'post': return CLOTH.test(before) || NO_PIN.test(rest) || (is === 'post' && !bank && /^\D{0,20}\d{3} ?\d{3}(?!\d)/.test(rest)) ? [] : [{ ...code, ...(!OWNED.test(before) && (TO_PIN.test(rest) || /s$/i.test(m[0])) ? { told: true, ask: true } : {}) }];
      default: return [code];
    }
  });
}
function byName(line: string, from: number): Hit[] {
  const out: Hit[] = []; for (const n of named(line)) {
    const before = line.slice(Math.max(0, n.at - 90), n.at), rest = line.slice(n.to, n.to + 160), put = (at: number, to: number, doubt = false) => { out.push({ kind: n.kind, at: from + at, to: from + to, doubt: doubt || !!n.ask }); return true; };
    if (number(n, before, rest, line, put)) continue; if (n.is !== 'hold' && n.is !== 'pin' && looksTyped(n, line, rest, put)) continue; if (n.kind === 'password') words(n, before, rest, put);
  }
  return out;
}
type Put = (at: number, to: number, doubt?: boolean) => boolean;
/** The number behind a name, or else the one before it. */
function number(n: Name, before: string, rest: string, line: string, put: Put): boolean {
  const all = (at: number, digits: string, doubt: boolean): boolean => {
    const size = digits.replace(/\D/g, '').length; if (size < n.least) return false; put(at, at + digits.length, doubt || digits.includes(':'));
    for (const m of line.slice(at + digits.length, at + 90).matchAll(/(?<![\d.,])\d{3,8}(?![\d]|[.,]\d)/g)) if (m[0].length === size) put(at + digits.length + m.index, at + digits.length + m.index + size, doubt); return true;          // "4471, no, 4417"
  }, behind = (m: RegExpExecArray | null, doubt = false) => { if (!m) return false; const x = m.groups!.hour ?? m.groups!.n; return all(n.to + m[0].length - x.length, x, doubt); };
  if ((!n.told && behind(BEHIND.exec(rest))) || behind((n.is === 'hold' ? HELD : TOLD).exec(rest)) || (!n.told && n.kind !== 'password' && behind(LOOSE.exec(rest), true))) return true;
  const m = n.is === 'net' || n.is === 'soft' || n.is === 'pin' && n.told ? null : (n.is === 'hold' ? OF : BEFORE).exec(before), told = !!m && TELLING.test(m.groups!.gap); return !!m && (told || !n.told || n.is === 'hold') && all(n.at - before.length + m.index, m.groups!.n, !told);
}
/** Something that looks typed: behind a password anywhere in its sentence, behind everything else right behind the name. */
function looksTyped(n: Name, line: string, rest: string, put: Put): boolean {
  const login = n.is === 'net' && /^[lu]/i.test(line.slice(n.at)); let had = false;
  for (const w of rest.matchAll(/\S+/g)) {
    const s = bare(w[0]), at = n.to + w.index + w[0].indexOf(s), gap = rest.slice(0, w.index), told = () => /(?<!\p{L})with\s*$/iu.test(gap) || TOLD_ALONE.test(gap);
    if (typed(s)) { const near = told() || (!n.told && ONLY_SMALL.test(gap)); if (near || n.is === 'pass' || login) had = put(at, at + s.length, !near); if (had && !login) return true; } if (/[.;]$/.test(w[0])) break;
  }
  return had;
}
/** A few plain words are only a doubt, whatever stands before them: "the wifi password is purple kettle seven". Of "wifi" alone much is said, "is patchy", so there it is one long word. */
function words(n: Name, before: string, rest: string, put: Put): void {
  const doing = DOES.test(before), says = SAYS_IT.exec(rest) ?? (n.is === 'pass' && doing ? /^\s+to\s+/iu.exec(rest) : null), said = says ? rest.slice(says[0].length) : n.is === 'pass' && !doing ? rest : '';
  let end = 0, all = 0; for (const w of said.matchAll(/\S+/g)) { const s = bare(w[0]); if (!/\p{L}/u.test(s) || ordinary(s) || all > 11) break; all++; end = w.index + w[0].indexOf(s) + s.length; if (/[.,;!?]$/.test(w[0])) break; }
  if (all && (n.is !== 'net' || (all === 1 && end > 7 && !/(?:ing|ed|ly|ble|ful|ent|ous|ive)$/i.test(said.slice(0, end))))) { const a = n.to + rest.length - said.length; put(a + said.search(/[^\s"'“‘(]/), a + end, true); return; }
  // "Purplekettle is my wifi password". Not "what is the password", and not "Ravi is the password guy".
  if (n.is === 'pass' && lastly(n, before, rest, put)) return;
  const x = IS_THE.exec(before); if (!x || !/^\s*(?:$|[.,;!?]|(?:for|now|on|at|hai)(?!\p{L}))/iu.test(rest)) return;
  const w = x[1].split(' ').at(-1)!, a = n.at - before.length + before.lastIndexOf(x[1]), b = a + x[1].length; if (typed(bare(w))) put(b - w.length, b, !x[2]); else if (x[2] && !x[1].split(' ').some(ordinary) && /\p{L}{3}/u.test(x[1])) put(a, b, true);
}
/** The words first and the password behind them: "for the portal it is blarg zeep, that is the password", "blarg zeep for the portal, the password", "I use blarg zeep as password", "keep blarg zeep for the portal password". And the name with nothing but a comma before the words. All of it is only a doubt. */
function lastly(n: Name, before: string, rest: string, put: Put): boolean {
  const at = n.at - before.length, ask = (from: number, said: string): boolean => {
    // The last words in a row of which none is an everyday one. "With Ravi" and "to the bank" have none, and neither has a list of things to buy that is longer than a password is said.
    const all = [...said.matchAll(/[^\s,;]+/g)].map((m) => ({ s: bare(m[0]), at: m.index + m[0].indexOf(bare(m[0])) })).filter((w) => w.s); let i = all.length; while (i && !ordinary(all[i - 1].s) && !NO_WORD.test(all[i - 1].s)) i--; const last = all.at(-1), row = all.slice(i); if (!row.length || row.length > 5 || !row.some((w) => /\p{L}{3}/u.test(w.s) || typed(w.s))) return false; return put(from + row[0].at, from + last!.at + last!.s.length, true);
  };
  if (/^\s*(?:$|[.;!?]|(?:for|to|of|on) (?:the |my |our )?[\p{L}-]+(?: [\p{L}-]+)?\s*[.!?]?$|(?:i mean|btw|by the way|ok|okay|right)(?!\p{L}))/iu.test(rest)) {
    // Its own small sentence behind the words. What is told with "it is" is all of it, and without it the place it opens is left out: "blarg zeep for the portal".
    const alone = OWN_CLAUSE.exec(before); if (alone) { const clause = alone[1], is = IT_IS.exec(clause), from = at + alone.index + alone[0].indexOf(clause); if (!DOES.test(clause)) { const short = clause.replace(FOR_WHAT, ''); if (is) return ask(from + is[0].length, short.length > is[0].length ? short.slice(is[0].length) : clause.slice(is[0].length)); if (short !== clause || SAYS_SO.test(alone[2])) return !HAPPENS.test(clause) && ask(from, short); } }
    const as = USED_AS.exec(before) ?? KEPT_FOR.exec(before); if (as) return ask(at + as.index + as[0].indexOf(as[1], as[0].length - as[1].length - as[2].length), as[1]);
  }
  const then = /^\s*,\s+([^\n.,;!?]+)[.!?]?\s*$/u.exec(rest); if (then && !DOES.test(before) && NAME_ALONE.test(before) && !then[1].split(/\s+/).some((w) => ordinary(bare(w)))) return ask(n.to + then[0].indexOf(then[1]), then[1]);
  return false;
}
const NO_WORD = /^(?:i|and|so|\d{1,2}|am|pm|he|we)$/iu, SAYS_SO = /^\s*(?:that|this|it|which)(?!\p{L})/iu, HAPPENS = re(word('call|buy|meet|book|pay|paid|bought|met|went|going|remind|reminds?|has|have|wants?|needs?|lost|told|says|said|asked|came|come|works?|will|must|should|because|if|when|where|who|why|how'));
const OWN_CLAUSE = /(?:^|[.;!?\n]\s+)([^.;!?\n]+?)\s*(?:[,.;–—-]|\()\s*((?:(?:that|this|it|which|['’]s|is|the|my|our|a|as|its) ?)*)$/iu, IT_IS = /^(?:.*(?<!\p{L}))?(?:it['’]?s|it is|is|are|hai)\s+/iu, FOR_WHAT = /\s+(?:for|to|on|opens?|unlocks?|at)\s+(?:the |my |our )?[\p{L}-]+(?: [\p{L}-]+)?$/iu;
const USED_AS = /(?<!\p{L})(?:use|used|using|have|took|chose|set|type|typed|entered|enter|put)\s+([^.,;!?\n]{3,60}?)(\s+as\s+(?:(?:a|the|my|our)\s+)?(?:[\p{L}-]+\s+){0,2})$/iu, KEPT_FOR = /(?<!\p{L})(?:remember|save|note|keep|use|type|enter|write down)(?: down)?:?\s+([^.,;!?\n]{3,60}?)(\s+(?:for|as)\s+(?:(?:the|my|our)\s+)?(?:[\p{L}-]+\s+){0,2})$/iu, NAME_ALONE = /(?:^|[.;!?\n]\s*)(?:(?:the|my|our|new|old|current|\p{L}+['’]s)\s+)*(?:[\p{L}-]+\s+){0,2}$/iu;
const SIGNS_IN = re(word('(?:log|sign)(?:ging|ing)? ?in|verif\\p{L}*|otp|new device')), HELD = re(`^(?: (?:at|in|on|of|to|for|up) [^.,;!?\\n]{1,30}?)?${TELL}\\s*(?!\\d*00(?!\\d))${NUMBER}`), BANKS = re(word(BANK)), LOCKS = re(word(LOCK)), ONLY_SMALL = re(`^${FILL}$`), TELLING = re(`${TELL}|[–-]`), TOLD_ALONE = re(`${TELL}\\s*$`), OF = re(`^\\s*(?<n>\\d(?:${S}\\d){3,5})(?<gap> (?:is )?for (?:the|my|our) (?:\\p{L}+ )?)$`), ALL_ONE = re(word('one word|no (?:spaces?|caps|capitals)|(?:all )?(?:lower ?case|small letters)|with a capital'));
const SAYS_IT = re(`^(?:\\s+(?:for|of|to|on|at|up)(?: [^\\s:=,.;!?]+){1,5}?)?\\s*(?:[:=]|–|-(?=\\s)|(?:is|are|hai)(?!\\p{L}))\\s*(?:now\\s+)?|^[^.,;!?]{0,40}?(?<!\\p{L})(?:changed|set|reset|updated) to\\s+`), IS_THE = /(?:^|[.,;]\s+)([^\s.,;]+(?: [^\s.,;]+){0,3}?) (?:(is|hai|as|[–-]) (?:(?:the|my|our|mera|\p{L}+['’]s) (?:\p{L}+ ){0,2})?|(?:\p{L}+ ){0,2})$/iu;
/** Said with no name at all: figures one by one, as nobody says a sum, and the 12 or 24 words of a wallet alone in a line. */
const ONE_BY_ONE = re(`(?<![\\d.,:/-]${FILLER}*\\s?)${COUNTS}(?!(?:[12][^\\p{L}\\d]+)+(?![\\p{L}\\d]*\\d))\\d(?:${FILLER}*[ -]\\d){3,7}(?!${FILLER}*[ -]?\\d|[.,:/]\\d)${UNIT}`, 'giu');
function nameless(line: string, from: number): Hit[] {
  const alone = line.trim().replace(/^(?:remember|save|note|keep)(?: this)?:? /i, ''), w = alone.split(/\s+/), all: Hit[] = [...line.matchAll(ONE_BY_ONE)].map((m) => ({ kind: 'code', at: from + m.index, to: from + m.index + m[0].length, doubt: true }));
  if ((w.length === 12 || w.length === 24) && w.every((x) => /^(?!(?:the|and|for|with|from|that|this|his|her|our|your|not|was|are|has|had)$)[a-z]{3,8}$/i.test(x)) && w.filter(ordinary).length < 3) all.push({ kind: 'password', at: from + line.indexOf(alone), to: from + line.trimEnd().length, doubt: true }); return all;
}
const SEED = re(word('(?:seed|recovery|secret|backup|wallet) (?:phrase|words?)|mnemonic|seed')), WALLET = /(?<!\p{L})[a-z]{3,8}(?:[\s,.:;/–-]+(?:\d{1,2}[.):]?\s*)?[a-z]{3,8}(?!\p{L})){10,}/giu;

// ---- What the app asks of it

/** The stand-ins of a finished request (mask.ts, road.ts), and a date with its year in front: the digits in them are ours. */
const OURS = /(?<![\p{L}\d])(?:P|N|L|X|T|M|G|F|R|S|W|PLACE|LINK|EMAIL|UPI|IFSC|VEHICLE|PHONE|REF|ACCOUNT|AMOUNT|BIRTH|ADDRESS|NUMBER)\d{1,2}(?!\d)·?|(?<!\d[\s.-]{0,3})20\d\d-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])(?:[T ,]{1,2}(?:at )?[012]\d:[0-5]\d)?(?![\s.-]{0,3}\d)/gu;
/** What is secret in it, in the order in which it stands there. */
export function sealed(text: string): SealedHit[] {
  const plain = plainForm(text, true), seen = inFigures(ascii(plain.text).replace(OURS, (m) => '\uE002'.repeat(m.length))), all = byShape(seen); let at = 0;
  for (const line of flowing(seen).split('\n')) { if (line.trim()) all.push(...byName(line, at), ...nameless(line, at)); at += line.length + 1; }
  if (SEED.test(seen)) for (const m of seen.matchAll(WALLET)) all.push({ kind: 'password', at: m.index, to: m.index + m[0].length });
  // Two that lie over each other are one, and certain if one of them is.
  const out: Hit[] = []; for (const h of all.sort((a, b) => a.at - b.at || b.to - a.to)) { const last = out.at(-1); if (!last || h.at >= last.to) { out.push({ ...h }); continue; } if (last.doubt && !h.doubt) { last.kind = h.kind; last.doubt = false; } last.to = Math.max(last.to, h.to); }
  for (const h of out) while (seen[h.to] === FILLER) h.to++;
  return out.map(({ kind, at, to, doubt }) => { const t = plain.typed(at, to).trim(), s = seen.slice(at, to), as = kind === 'password' ? plain.text.slice(at, to).trim() : s.replace(/[^\p{L}\d]/gu, '').toUpperCase(); return { kind, text: t, ...(as !== t ? { as } : {}), ...(doubt ? { doubt: true as const } : {}) }; });
}
/** Does it name a secret at all? */
export const names = (text: string): boolean => [...plainForm(text).text.matchAll(NAMED)].some((m) => !m.groups!.net && !m.groups!.bare && !m.groups!.hold);
const wordsIn = (s: string): string[] => ascii(plainForm(s).text).toLowerCase().match(/[\p{L}\p{M}\d]+/gu) ?? [];
/** What is a secret in it once the person has looked at `cleared` and touched "No, go on". What is certain stays one, whatever was touched. So does every word that did not stand before their eyes. */
export function secret(text: string, cleared?: string): SealedHit[] { const hit = sealed(text); if (cleared === undefined || hit.some((h) => !h.doubt)) return hit; const seen = new Set(wordsIn(cleared)); return hit.filter((h) => !wordsIn(h.text).every((w) => seen.has(w))); }
/** A part of a sentence, and whether it is what may be the secret. */
export interface Mark { text: string; is?: true }
function marked(text: string, words: string[]): Mark[] {
  const at = [...new Set(words)].flatMap((w) => { const all: [number, number][] = []; for (let i = text.indexOf(w); w && i >= 0; i = text.indexOf(w, i + w.length)) all.push([i, i + w.length]); return all; }).sort((a, b) => a[0] - b[0]), out: Mark[] = []; let from = 0;
  for (const [a, b] of at) { if (b <= from) continue; if (a > from) out.push({ text: text.slice(from, a) }); out.push({ text: text.slice(Math.max(a, from), b), is: true }); from = b; } if (from < text.length) out.push({ text: text.slice(from) }); return out;
}
/** The sentence with the words in question marked, where nothing in it is certain. Nothing, where there is no secret or no doubt. */
export function inDoubt(text: string): Mark[] | undefined { const hit = sealed(text); return !hit.length || hit.some((h) => !h.doubt) ? undefined : marked(text, hit.map((h) => h.text)); }
/** The words that a waiting question is about, said again by themselves while it waits: "blarg zeep". They wait too. */
export function saidAgain(text: string, waiting: readonly Mark[][]): Mark[] | undefined { const asked = new Set(waiting.flat().filter((m) => m.is).flatMap((m) => wordsIn(m.text)).filter((w) => w.length > 2 && !ordinary(w))), again = (text.match(/[\p{L}\p{M}\p{N}\p{Cf}]+/gu) ?? []).filter((w) => wordsIn(w).some((x) => asked.has(x))); return again.length ? marked(text, again) : undefined; }
const HOLE = '•••';
/** The sentence as it may be kept: the secret is gone, the rest is theirs. What is left is read once more, and where it still holds one nothing of it is kept. `of`: only of these kinds. */
export function blank(text: string, cleared?: string, of?: SealedKind[]): string { let out = text; for (let i = 0; i < 4; i++) { const hit = secret(out, cleared).filter((h) => !of || of.includes(h.kind)); if (!hit.length) return out; out = hit.sort((a, b) => b.text.length - a.text.length).reduce((t, h) => t.replaceAll(h.text, HOLE), out); } return HOLE; }
/** Does nothing of a secret stand in what is on record now? Looked at again, and not remembered from the writing. */
export const keptNone = (said: string, stored: readonly string[]): boolean => { const hit = sealed(said).map((h) => plainForm(h.text).text.toLowerCase()); return stored.every((s) => !sealed(s).length && !hit.some((h) => plainForm(s).text.toLowerCase().includes(h))); };
