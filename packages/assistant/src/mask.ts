// Swaps names, contacts and account numbers for stand-ins before anything leaves the phone, and back again after.
// Order matters. A sealed shape stops everything. Then patterns, then the person's own people, then guesses. A last gate reads the finished request.
// One Mask lives for one request, so a stand-in means nothing in the next one.
import { fold, type Id } from '@vidura/core';
import { later, setLater } from './later.ts';
import { ALSO_WORDS, GIVEN, PLURAL_TOO } from './names.ts';
import { DIGITS } from './digits.ts';
import { elsewhere, odd, SCALE, secretWords, strictly, TIMES, typed as looksTyped } from './numbers.ts';
import { type Row, pieces as spelledRows } from './pieces.ts';
import { plainForm } from './plain.ts';
import { endingsOf, foreign, looksEnglish } from './tongues.ts';
import { ascii, own as ours, secret, spelled, STAND_INS, strange, withoutRows } from './sealed.ts';

export { blank, inDoubt, keptNone, type Mark, saidAgain, sealed, secret, type SealedKind } from './sealed.ts';
/** Does it name a PIN, a password or a code at all? */
export const names = (text: string): boolean => secretWords(text).length > 0;

/** `left`: Vidura asked who that is, and they did not want to say. It is not asked again. */
export interface Person { id: Id; name: string; also?: string[]; is?: string; left?: true }   // is: "husband". It travels with the stand-in, the name does not
/** `name`: their own. `cleared`: this one sentence, which the person has just looked at and said to hold no secret. */
export interface Known { people: Person[]; places: string[]; name?: string; cleared?: string }

// ---- Patterns

const KINDS = STAND_INS;
// No word boundary: "Kiran98450 12345" leaves as "P1PHONE1", and both must be found again.
const TOKEN = new RegExp(`(${KINDS.join('|')})(\\d{1,2})(?!\\d)`, 'g');
export const STAND_IN = `\\b(?:${KINDS.join('|')})\\d+\\b`;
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
  ['REF', /(?<=\b(?:pnr|customer id|account|acct|a\/c|card (?:no\.?|number)|ending(?: in| with)?|ref(?:erence)?|policy|folio|order|ticket|booking|roll|licen[cs]e|passport)\.?(?: (?:no\.?|number|ending|id))?[ :#-]*)(?:\d{4,18}|[A-Z]\d{7})\b/gi],
  // "Flat 402, Lakeview Residency, 12th Main", then "14/2, 3rd Cross, Malleshwaram, 560003": the numbered part and what follows it.
  ['ADDRESS', /\b(?:flat|house|door|plot|apt|apartment)\b\.?(?: no\.?)? ?#?\d+\w*(?:,[^,\n]{2,40}){0,5}/gi],
  ['ADDRESS', new RegExp(`(?:#?\\b\\d+[\\w/-]*, ?)?\\b(?:\\d+(?:st|nd|rd|th) (?:\\p{L}+ )?(?:${STREET})\\b|\\d+[a-z]? \\p{Lu}\\p{L}+ (?:${STREET})\\b)(?:, ?[^,\\n]{2,30}){0,3}`, 'giu')],
];

/** Numbers, addresses and links that point at somebody, by their fixed shape. The one road puts them under signs too, so that no more leaves than before (#192). A number of eight digits or more is one of them, also when it is a sum. */
export const contacts = (text: string, sign: (found: string) => string): string => [...PATTERNS.map(([, re]) => re), /(?<![\d,.])(?:\d{8,}|(?=(?:\d,?){8})\d{1,3}(?:,\d{2,3})+)(?!\d|[,.]\d)/g].reduce((t, re) => t.replace(re, (m) => sign(m)), text);

/** A mark inside a word: "blue#moon". */
const MARKED = /\p{L}[!#$%^*=+_]+\p{L}/u;

// ---- Long numbers. Not a pattern but a count, so a number nobody thought of is caught too

const long = (r: ReturnType<typeof spelled>[number]) => r.said > 2 && r.digits.length > 7;
/** Eight digits or more, however they are spaced, broken or written. */
const RUN = /\d(?:[^\p{L}\p{M}\p{N}\uE000\uE001]{0,4}\d){7,}/gu;
/** `PIECE`: what such a run may be made of without being an account: dates, hours, and sums of money in a list. */
const callable = (run: string, before = '') => before === '+' || /^(?:0?[6-9]\d{4}[ -]?\d{5}|0\d{2,4}[ -]\d{6,8}|\d{3}\)?[ -]\d{3}[ -]\d{4})$/.test(run);
const PIECE = /(?<iso>20\d\d-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01]))(?!\d|[./-]\d)|(?<date>(?:0?[1-9]|[12]\d|3[01])([/.-])(?:0?[1-9]|[12]\d|3[01])\3(?:20\d\d|[2-4]\d))(?!\d|[./-]\d)|(?<time>(?:[01]?\d|2[0-3]):[0-5]\d(?::[0-5]\d)?)(?![\d:])|(?<sum>\d{1,3}(?:,\d{2,3})*,\d{3}(?:\.\d{1,2})?|[1-9]\d{0,6}(?:\.\d{1,2})?)(?!\d|[.,:/-]\d)/y;
/** "My account number is 1.1.2050, 100": it was just said whose number this is, so it is one number and neither a date nor a sum. */
const NUMBER_OF = /(?<![\p{L}\p{M}\p{N}])(?:(?:account|acct|a\/c|ac|card|customer|policy|folio|member(?:ship)?|loan|iban|khata|खाता|खाते|cuenta|conta|compte|conto|konto\p{L}*|rekening\p{L}*)[ .]{1,2}(?:ka |का |की )?(?:numbers?|no|nr|num|id|nambar|नंबर|नम्बर)|(?:account|konto|rekening|kunden|kontakt)(?:number|nummer)|(?:n[uú]mero|num[eé]ro) (?:de |da |del |di )?(?:la )?(?:cuenta|conta|compte|conto))(?![\p{L}\p{M}])[ .:#=-]*(?:(?:is|hai|है|es|é|est|ist|è|to)(?![\p{L}\p{M}])[ :]*)?$/iu;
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
const KIN = list('amma appa ammi abbu mummy mum mom mommy papa pa dad daddy maa ma baba dadi nani nana dada bhai didi bhaiya bhabhi chacha chachi mama mami mausi bua uncle aunty aunt auntie sister brother husband wife son daughter boss manager landlord maid mamá mãe pai माँ मां पापा भाई दीदी अम्मा அம்மா அப்பா அண்ணா அக்கா అమ్మ నాన్న అక్క అన్న ಅಮ್ಮ ಅಪ್ಪ ಅಕ್ಕ ಅಣ್ಣ അമ്മ അച്ഛൻ ചേച്ചി ചേട്ടൻ মা বাবা দাদা দিদি મમ્મી પપ્પા ભાઈ ਮਾਂ ਪਾਪਾ امی ابو mama baba vater mutter bruder schwester opa oma sohn tochter schwager schwägerin padre madre hermano hermana hijo hija abuelo abuela cuñado cuñada père mère frère sœur soeur fils fille beau-père belle-mère fratello sorella figlio figlia nonno nonna suocera suocero irmão irmã filho filha avô avó cunhado cunhada sogra sogro vader moeder broer');
const BRANDS = list('swiggy zomato uber ola rapido zara myntra amazon flipkart airtel jio hotstar netflix spotify prime bigbasket blinkit zepto metro google gmail slack instagram whatsapp youtube claude vidura tesco lidl aldi ikea toit blue tokai third wave starbucks dmart decathlon croma nykaa irctc indigo paytm gpay phonepe cred visa mastercard paypal apple microsoft zoom teams notion walmart target costco');
const PLACES = list('goa pune mumbai delhi bengaluru bangalore chennai kolkata hyderabad mysuru mysore pondicherry coorg ooty munnar kerala kochi jaipur udaipur agra lucknow ahmedabad surat indore bhopal nagpur manali shimla ladakh leh rishikesh varanasi amritsar chandigarh gurgaon noida london paris berlin lisbon porto madrid rome oslo bergen dublin leeds chicago york boston dubai singapore bangkok bali tokyo nairobi mombasa lagos india nepal spain france italy portugal norway kenya brazil');
const COMMON = list(`flohmarkt montag dienstag mittwoch donnerstag freitag samstag sonntag lunes martes miércoles jueves viernes sábado domingo lundi mardi mercredi jeudi vendredi samedi dimanche lunedì martedì mercoledì giovedì venerdì sabato domenica januar februar märz mai juni juli oktober dezember rs inr usd eur gbp euro euros dollar dollars pfund franken dear customer i i'm i've i'll i'd monday tuesday wednesday thursday friday saturday sunday mon tue tues wed thu thur thurs fri sat sun january february march april may june july august september october november december jan feb mar apr jun jul aug sep sept oct nov dec
bp pan otp emi upi pnr ifsc tv ok note q1 q2 q3 q4 hindi english tamil telugu kannada marathi bengali spanish portuguese pasko navidad natal weihnachten ostern pfingsten pascua páscoa pâques paques pascoa pasqua silvester nochebuena nochevieja carnaval karneval fasching ramadan ramzan ramadhan lebaran hanukkah thanksgiving halloween påske påsk paske pask pasen kerst sinterklaas karácsony karacsony húsvét husvet wielkanoc bayram ganpati ugadi baisakhi lohri janmashtami sankranti christmas diwali holi eid pongal onam navratri easter dussehra ganesh god
rent salary gym dentist doctor passport review bill electricity water gas internet phone dinner lunch breakfast coffee tea milk bread vegetables groceries meeting call office school bank tickets ticket flight train bus cab auto petrol film movie birthday wedding anniversary party gift cake insurance tax taxes loan deposit fund savings run walk yoga guitar swim sleep weight sugar headache migraine tablet medicine period doctor's laptop car bike house home book books form visa trip leave holiday plan week weekend today tomorrow tonight yesterday paid the a an and to for with my
new old first last second third next final big small little good best better extra spare own used weekly monthly daily yearly annual family school college university kids baby emergency rainy wholesale honeymoon retirement morning evening afternoon night early late full half free open winter
nuevo nueva nuevos nuevas viejo vieja novo nova novos novas velho velha neue neuer neues neuen alte alter altes alten nouveau nouvelle vieux vieille nuovo nuova nuovi nuove vecchio vecchia naya nayi purana purani`);

const bare = (w: string) => w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').replace(/['’]s$/, '');
/** The Indian scripts share one layout, so a letter in any of them has its Devanagari twin at the same place. */
const devanagari = (s: string) => [...s].map((c) => { const n = c.codePointAt(0)!; return n >= 0x0980 && n <= 0x0d7f ? String.fromCodePoint(0x0900 + (n & 0x7f)) : c; }).join('');
const INDIC = /[\u0900-\u0d7f]/;
/** How a word sounds, whatever script it is in. Used only across scripts: in one script the spelling itself is compared. */
const plainSound = (w: string) => fold(devanagari(w));
/** Between a word and somebody on record the last short a is left out, because some scripts write it and some do not: "മാളവിക" is Malavika. */
const sound = (w: string) => plainSound(w).replace(/(?<=.{3})a+$/, '');
const SOUNDS = setLater(() => [...GIVEN].map(plainSound)), ALSO_SOUNDS = setLater(() => [...ALSO_WORDS].map(plainSound));
/** Everyday words in the letters of India that sound like a given name written in Latin ones: medicine, six, came, March. They name nobody, unless somebody on record is called that. */
const NO_NAME = list(`जैसे ऐसा एवं जाती जाति करा खाते बैठ तोड़ प्राचीन सेट जानें बैन सीखा सिखा साइट किले खाई बाई पोल झील हँस दावे सच्ची करी कामों अन्न मादा नाता काटे आने आना टीम कारण लेना जान করা এমন কেন করি কারণ কারন আরো আরও ভাই যান ভয় সারা সেরা জানেন জানে আনা জাতি জানায় কারা কথায় প্রাচীন টিম বাই বলুন সাইট রোগের জানাই এলে খায় সেট কথাই উড়ে নিলাম খাতে আনে কাটিয়ে ইয়া প্রবাহ শেখার খাই পেটের বয় জনে போல போல் கதை ஆண் பார்த்த கடை நிலம் அணை அணியில் கிளை ஜாதி மாணவ ஆணை அதுல அள்ளி ஆமா கட்டாய காய் கேட்டா அண்ணே दवाई दवा आया बाद रवि मार्च जाने जन साठी ਦਵਾਈ ਜਾਂ ਜਨ ਮਾਰਚ এটা মার্চ ఆరు నిన్న మార్చి ஆறு நீளம் மார்ச் ಆರು ಹಣ ಭಾನು ಮಾರ್ಚ್ തരും ആറ് മാർച്ച് બે આજે રવિ માર્ચ ମାର୍ଚ୍ଚ`);
/** German nouns of every day: a capital, and nobody's name. */
const THINGS = list(`Uhr Zahnarzt Arzt Ärztin Arzttermin Termin Termine Nacht Abend Tag Tage Woche Wochen Monat Monate Stunde Stunden Minute Minuten Jahr Jahre Wochenende Urlaub Ferien Gurt Licht Reifen Auto Rad Fahrrad Miete Strom Rechnung Rechnungen Geld Einkauf Arbeit Schule Kindergarten Kind Kinder Geburtstag Hochzeit Beerdigung Medikament Medikamente Tablette Tabletten Tropfen Spritze Apotheke Rezept Krankenhaus Praxis Essen Abendessen Mittagessen Frühstück Kuchen Brot Milch Kaffee Wasser Haus Wohnung Küche Schlüssel Zug Bus Bahn Flug Koffer Karte Karten Konzert Kino Theater Sport Training Steuer Versicherung Paket Brief Müll Wäsche Garten Hund Katze Buch Bücher Geschenk Schuhe Therme Zelt Fest Feier Treffen Anruf Bank Konto Euro`);

/** One letter apart, for names of five letters or more. */
function near(a: string, b: string): boolean {
  if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const x = a.slice(i), y = b.slice(i); return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y;
}
const SHOP = list('store stores traders medicals medical pharmacy cafe hotel restaurant sweets bakery electricals enterprises services electronics textiles jewellers opticals hospital clinic diagnostics tailors salon kitchen foods mart supermarket motors travels');
const touching = (gap: string) => /^ ?$/.test(gap);
/** "dr said": what a doctor does is no name. */
const DOES = /^(said|says|told|tells|gave|gives|asked|asks|wants|wanted|wrote|called|calls|has|had|is|was|will|did|does|thinks|put|changed|stopped|ne|ko|ka|ki|ke|se|bole|bola|boli)$/;
const TITLE = /^(dr|mr|mrs|ms|miss|shri|smt|prof|professor|sir|tio|tia|don|doña)$/i, AFTER = /^(uncle|aunty|auntie|aunt|ji|bhai|bhaiya|didi|bhabhi|sir|madam|anna|akka|chechi|chettan|garu|आंटी|अंकल|जी|भाई|दीदी|सर)$/i;
const TO_WHOM = /^(?:lend|lent|send|sent|give|gave)$/i;
const PERSON_NEXT = /^(with|w|met|meet|call|called|told|tell|ask|asked|from|visit|thank|paid|owe|named|से|को)$/i, NAMED = /^(called|named|naam|name)$/i;
/** German writes every noun with a capital, so there a capital proves nothing after an article or an adjective: "das Treppenhaus", "neue Kaffeemaschine". */
const GERMAN = /(?<!\p{L})(?:der|das|den|dem|ein|eine|einen|einem|einer|ich|mir|mich|und|nicht|für|ist|hat|habe|haben|mein|meine|meinen|dein|deinen|wir|auf|vom|zum|zur|bei|noch|oder|wann|wie|wird|soll|kann)(?!\p{L})/giu, NOUN_NEXT = /^(?:der|die|das|den|dem|des|ein|eine|einen|einem|einer|eines|kein\p{L}*|mein\p{L}*|dein\p{L}*|sein\p{L}*|ihr\p{L}*|unser\p{L}*|euer|eure\p{L}*|dies\p{L}*|jed\p{L}*|welch\p{L}*|alle|viel\p{L}*|vom|zum|zur|im|am|beim|ins|ans)$/iu, LOOKS = /^(?:neu|alt|gut|klein|gro[ßs]|schön|letzt|nächst|erst|zweit|ganz|halb|eigen|billig|teur|gebraucht)\p{Ll}*$/iu, ADJECTIVE = /^\p{Ll}{2,}(?:e|en|er|es|em)$/u, NOUN = /(?:ung|heit|keit|schaft|tion|tät|chen)(?:en)?$/;
const german = (s: string): boolean => new Set((s.toLowerCase().match(GERMAN) ?? [])).size > 1;
/** The small word that French, Italian and Catalan glue to a name: "d'Élodie", "dall'Elena", "l'Anna", "qu'Anne". "D'Souza" is a name, and has a capital on both sides. */
const GLUED = /^(?:[cdjlmnst]|qu|jusqu|lorsqu|puisqu|quoiqu|un|all|dall|dell|nell|sull|coll|quell|quest|bell|sant|can)['’](?=\p{L}{2})/iu;
/** What is glued to the end of a name: "Kiran'll", "Elif'in", and in Hindi typed in a hurry "kiranko". */
const TAIL = /['’]\p{Ll}+$/u, HINDI_TAIL = /(?:ko|ka|ki|ke|ne|se|ji|la|bhai|didi)$/i;
const STOP = list('the my our your his her their this that it me him them us you a an some any is was be are not no i we and or but aur ek kal aaj later again back when if tomorrow today tonight now in at on for to of about ya every saying');

/** "Ik ben allergisch", "ben hastayım": the small word for "I am" and for "I", which elsewhere is somebody's name. In small letters only. In Dutch only beside "I" or "you", in Turkish when the sentence is Turkish. */
/** "Ved la ekta zop yet nahi": alone, in Marathi, and "one" in Bengali. */
const ALONE = (word: string, text: string) => word === 'ekta' && (/^(?:mr|bn)$/.test(foreign(text) ?? '') || /(?<!\p{L})(?:la|udya|zop|aahe|ahe|nako|ami|amar|taka|khub|hobe|korbo|debo|nebo|jabo)(?!\p{L})/iu.test(text));
/** "नवीन पंखा" is a new fan in Marathi and Hindi. Beside anything that is not a thing it is somebody. */
const NEW = (word: string, next: string, text: string) => word === 'नवी' || (word === 'नवीन' && (NEW_THING.test(next) || (DOING.test(next) && WANTED.test(text))));
const I_AM = (word: string, prev: string, next: string, text: string) => ALONE(word, text) || NEW(word, next, text) || /^niñ[oa]s?$/iu.test(word) || word === 'ben' && (/^(?:ik|je|jij)$/i.test(prev) || /^(?:ik|je|jij)$/i.test(next) || foreign(text) === 'tr' || /(?<!\p{L})\p{L}{2,}(?:[ıiuü]yor[ıu]?m|[yd]?[ıiuü]m)(?!\p{L})/iu.test(text) && /[ışğ]/i.test(text));

/** "Insulin lena bhool gayi": to take, and no Lena. "Lena ko 500 diye" is her. */
/** What only a person does, gets or is called: "bina ne", "lena ko 500", "asha owes me". */
const PERSON_DOES = /^(?:ne|ने|ko|को|says|said|told|tells|wants|wanted|asked|asks|called|calls|came|comes|owes|paid|wrote|thinks|keeps|lands|dit|dice|diz|sagt|zegt|dijo|disse|has|had|got|gave|gives|sent|took|takes|will|can|does(?:n['’]?t)?|has(?:n['’]?t)|won['’]?t|can['’]?t|did(?:n['’]?t)?|lent|borrowed|cancell?ed|delivered|signed)$/iu;
/** What is said of a person, and now and then of a thing: "kiran aayi thi", "carol is ill". */
const PERSON_IS = /^(?:(?:aa?y|ga?y|aaye?g|jaye?g|bol|boleg|rah|kart|kareg|baith|so|ro)[aie]|th[ai]|bimaa?r|beemaa?r|naaraa?z|आ(?:या|यी|ई|ए|एगा|एगी)|गया|गई|गयी|बोला|बोली|बोले|बीमार|नाराज़?|था|थी)$/iu, STATE = /^(?:ill|sick|unwell|poorly|here|home|away|angry|upset|crying|pregnant|married|sad|tired|hurt|dead|coming)$/i;
const SPEAKS = /^(?:कहा|कहना|कहती|कहता|बोला|बोली|बताया|बताना|पूछा|पूछना|फोन|फ़ोन|কল|ফোন|বলা|বলেছে|বললাম)$/u;
/** "Without papers", and no papers of Bina's: what somebody goes without. Only what is on this list is the word; everything else is hidden. */
const WITHOUT = /^(?:k[aā]+g[a-z]*z(?:at|on|an|aan|ath)?|ka+ga+[jz]\p{L}*|tick?ets?|ticketan|helmets?|railing|papers?|documents?|visa|passport|licen[cs]e|insurance|receipt|bill|(?:seat ?)?belt|mask|chasham?a|chini|cheeni|namak|doodh|dawai|dawa|paise|paisa|matlab|wajah|ijaa?zat|permission|soche|pu+ch+e|bataye|bataaye|dekhe|khaye|khaaye|nahaye|soye|ruke|काग[\p{L}\p{M}]*|टिकट|हेलमेट|पैसे|बताए|पूछे|सोचे|खाए|चीनी|नमक|दवाई|दवा|वजह|मतलब|इजाज़?त)$/iu;
/** "Bina ticket 500", "bina doodh laayi": a sum behind the thing, or that somebody brought it. */
const HERS = /^\s*\S+\s+(?:₹\s*)?(?:\d{2}|\uE000)|^\s*\S+ (?:laa?yi|laa?ya|le aa?yi|le aa?ya)(?!\p{L})/iu;
const NEW_THING = /^(?:पंखा|पंखे|कपडे|कपड़े|साडी|साड़ी|बूट|जूते|चष्मा|चश्मा|फ्रिज)$/u;
/** Where somebody goes, or what they do: "नवीन घर आया" is Naveen who came home. With these it is a new one only where one is wanted or bought. */
const DOING = /^(?:घर|गाडी|गाड़ी|फोन|मोबाईल|मोबाइल|नोकरी|नौकरी|शाळा|स्कूल|वर्ष|साल|पुस्तक|किताब|कार|बाइक|सायकल|साइकिल|काम|दुकान|टीव्ही|टीवी)$/u, WANTED = /(?<![\p{L}\p{M}])(?:लेना|लेनी|लेने|लाना|लानी|खरीद[\p{L}\p{M}]*|ख़रीद[\p{L}\p{M}]*|चाहिए|चाहिये|घ्याय[\p{L}\p{M}]*|घेणे|आणाय[\p{L}\p{M}]*|हवा|हवी|हवे|हवं|पाहिजे)(?![\p{L}\p{M}])/u;
/** The signs that a name of the list is only a word here, for the few where the word is on every other page. Never that it might be one: where the sign is missing, it is hidden. */
function isWord(low: string, word: string, prev: string, before: string, next: string, code: string | undefined, hers = false): boolean {
  if (low === 'bina' || word === 'बिना') return !hers && WITHOUT.test(next) && (code === undefined || /^(?:hi|pa|gu|mr|ur|xx)$/.test(code));
  if (low === 'julio') return code === 'es' && (/^(?:para|en|desde|hasta|este)$/i.test(prev) || (/^de$/i.test(prev) && /^(?:mes|principios|mediados|finales|fines)$/i.test(before)));
  if (low === 'uma') return code === 'pt' && /^(?:vez|semana|hora|consulta|coisa|pessoa|casa|conta|noite|viagem|reuni[aã]o|caixa|garrafa|pizza|mesa|aula|festa|camisa|bicicleta|cadeira|\p{L}+(?:ção|ssão|dade|gem))$/iu.test(next);
  if (low === 'amar') return code === 'bn' && /^(?:taka|ma|baba|mone|kachhe|kache|jonno|ghor|bari|phone|matha|pet|shathe|sathe)$/i.test(next);
  if (low === 'leo') return code === 'sw' && /^(?:asubuhi|jioni|usiku|mchana)$/i.test(next);
  if (low === 'hari') return /^(?:senin|selasa|rabu|kamis|jumat|sabtu|minggu)$/i.test(next) || (code === 'id' && /^(?:ini|itu|libur)$/i.test(next));
  return low === 'donna' && code === 'it' && /^(?:una|la|questa|quella)$/i.test(prev);
}
const INDIA = /^(?:hi|mr|gu|pa|bn|ur|xx)$/;
const TO_TAKE = (word: string, prev: string, next: string, code: string | undefined) => /^(?:lena|lene|leni)$/.test(word) && (/^(?:hai|hain|tha|thi|bhool\p{L}*|bhul\p{L}*|padega|padegi|chahiye|hoga|hogi|mat|nahi|nahin|band|shuru|yaad|sahi|theek|zaroori)$/iu.test(next) || ((code === undefined || INDIA.test(code)) && /^(?:kar|karwa|karva|bana|banwa|rakh|khareed|kharid|bhej|poo?ch|puch|dekh|sun|likh)$/i.test(prev)));

/** Something unseen, or a ring or a stroke, right behind a digit. */
/** A sign that nobody sees, in or behind a word or a number: "Ki|ran". Half a name is no name, so such a sentence is never read as it was typed. */
const PARTED_UNSEEN = /[\p{L}\p{M}\p{N}][\p{Cf}\p{Cc}\p{Default_Ignorable_Code_Point}\uE000\uE001]/u;
const DISGUISED = /\p{N}[\p{Cf}\p{Cc}\p{M}\p{Default_Ignorable_Code_Point}]/u;

export class Mask {
  private back = new Map<string, string>();
  private made = new Map<string, { text: string; id?: Id; is?: string }>();
  private count: Record<string, number> = {};
  private worded = new Map<string, string>();      // "17/12 of 2026" back to "17/12/2026"
  private joined = new Set<string>();              // "xACCOUNT1": stand-ins that follow a letter, so that "STEP1" in an answer is left alone
  private known: Known;
  constructor(known: Known) { this.known = hideable(known); }

  /** One person or place is one stand-in, however it is typed: two would be two people to the model, and "tara" would have no fever while Tara had one.
   *  It comes back as their own record spells it, or in the other script when it was only ever typed in that. A name nobody has on record comes back with its capital, once it has been seen with one. Everything else comes back exactly. */
  private token(kind: string, text: string, known?: Person | string): string {
    const p = typeof known === 'object' ? known : undefined, name = kind === 'P' || kind === 'N';
    const key = p ? `known|${p.id}` : known ? `place|${bare(text)}` : name && bare(text).length > 2 ? `name|${bare(text)}` : `${kind}|${text}`, had = this.back.get(key);
    const other = p && INDIC.test(text) !== INDIC.test(p.name);
    // Typed by the first name alone, it comes back as the first name: "buy a rose" is not "buy a Rose Thomas". The full name wins once it is there.
    const short = p && !other && /\s/.test(p.name) && ![p.name, ...(p.also ?? [])].some((n) => bare(n) === bare(text)), own = short ? (ALSO_WORDS.has(bare(text)) ? text : p.name.split(/\s+/)[0]) : p?.name;
    if (had) { const m = this.made.get(had)!; if (short ? /^\p{Ll}/u.test(m.text) && /^\p{Lu}/u.test(own!) : p ? !other : name && /^\p{Ll}/u.test(m.text) && /^\p{Lu}/u.test(text)) m.text = own ?? text; return had; }
    this.count[kind] = (this.count[kind] ?? 0) + 1; const t = `${kind}${this.count[kind]}`;
    this.back.set(key, t); this.made.set(t, { text: other ? text : own ?? (known as string | undefined) ?? text, ...(p ? { id: p.id, is: p.is } : {}) }); return t;
  }

  /** `guess`: also hide capitals that look like a name. Right for a sentence, wrong for a receipt, where every shop has one. */
  hide(words: string, guess = true): string {
    // Each text of theirs comes here by itself, so a long row in it is no list of ours. A paper is one: its lines are headings and rows.
    const text = guess ? withoutRows(words, this.known.cleared) : words;
    const plain = plainForm(text); if (plain.text === text) return this.hidden(text, guess);
    const before = new Set(this.made.keys());
    // Signs that hide no number, such as a heart or "25 m²": the sentence is read as it was typed, and once more in its plain form to see that nothing is left.
    if (plain.text.replace(/\D/g, '') === text.replace(/\D/g, '') && !DISGUISED.test(text) && !PARTED_UNSEEN.test(text.replace(/[\n\t\r]/g, ' '))) { const out = this.hidden(text, guess), seen = plainForm(out).text, had = this.made.size; this.hidden(seen, guess); if (this.made.size === had) return out; }
    // It goes in its plain form. Each thing that is hidden comes back as it was typed, and so does the whole of it.
    this.own(text); const out = this.hidden(plain.text, guess), alone = new Mask(this.known);
    for (const [t, m] of this.made) if (!before.has(t) && m.text !== t) {          // "N2" that they typed themselves stands for itself: with the unseen sign behind it, it would come back twice
      const i = plain.text.indexOf(m.text); if (i >= 0) m.text = plain.typed(i, i + m.text.length); }
    // As typed, with a name in the spelling of the record. Where that leaves out nothing but a sign that nobody sees, it is as typed to the last sign.
    const again = alone.show(alone.hidden(text, guess)).text; this.worded.set(out, tight(plainForm(again).text) === tight(plain.text) ? text : again); return out;
  }
  /** "P1" typed by the person stands for itself, and our own numbers start after it. */
  private own(text: string): void {
    for (const m of text.matchAll(TOKEN)) if (!this.made.has(m[0])) { this.count[m[1]] = Math.max(this.count[m[1]] ?? 0, +m[2]); this.made.set(m[0], { text: m[0] }); }
  }
  private hidden(text: string, guess: boolean): string {
    this.own(text);
    const held: string[] = [], hold = (t: string) => `\uE000${held.push(t) - 1}\uE001`; let out = text.replace(TOKEN, (t) => hold(t));
    // "H D F C zero zero zero one two three four": letters and figures said one by one are one number, and go as one. A row that can be read as nothing but figures in some language is a number, whatever else it could be: only that one is asked about before it is filed (loose.ts).
    for (const r of mixed(out).reverse()) out = out.slice(0, r.from) + hold(this.token(r.as.some((s) => /^\d+$/.test(s)) ? 'NUMBER' : r.as.some((s) => VEHICLES.test(s)) ? 'VEHICLE' : r.as.some((s) => /^[a-z]{4}0[a-z\d]{6}$/.test(s)) ? 'IFSC' : 'NUMBER', out.slice(r.from, r.to))) + out.slice(r.to);
    // "Nine eight four five zero one": a long number said as words is as long as one in figures.
    for (const r of spelled(out).filter(long).reverse()) out = out.slice(0, r.at) + hold(this.token(r.digits.length === 10 ? 'PHONE' : 'ACCOUNT', out.slice(r.at, r.to))) + out.slice(r.to);
    for (const [kind, re] of PATTERNS) {
      if (kind === 'PHONE') out = this.long(out, hold);                                                    // whole runs first: a rule that took half of one would let the other half go
      out = swap(out, ascii(out), re, (m) => hold(this.token(kind, m)));
    }
    for (const p of this.known.places) out = out.replace(place(p), (m) => hold(this.token('PLACE', m, p)));
    // Names of more than one word go first, whole, and with an s that lost its apostrophe: "kiran shahs house".
    for (const p of this.known.people) for (const n of [p.name, ...(p.also ?? [])]) if (/\s/.test(n)) out = out.replace(whole(n), (m) => hold(this.token('P', m, p))).replace(whole(`${n}s`), (m) => `${hold(this.token('P', m.slice(0, -1), p))}'s`);
    // "pay Kiran5000": a name we are sure of, with a number straight after it.
    out = out.replace(/(?<![\p{L}\p{N}'’]\p{M}*)\p{L}[\p{L}\p{M}]+(?=\p{Nd})/gu, (m) => { const p = this.find(m), low = bare(m); return p || begins(this.known, m).length || (GIVEN.has(low) && !ALSO_WORDS.has(low) && !COMMON.has(low) && !KIN.has(low) && !PLACES.has(low) && !BRANDS.has(low)) ? hold(this.token('P', m, p)) : m; });
    out = this.unknown(out, hold, strictly(text));
    // A sentence about a password: a word nobody here knows may be the one. It goes as a name goes, and comes back.
    for (const x of strange(out).reverse()) { const w = out.slice(x.at, x.to), low = bare(w); if (this.find(w) || BRANDS.has(low) || PLACES.has(low) || KIN.has(low) || COMMON.has(low) || GIVEN.has(low)) continue; out = out.slice(0, x.at) + hold(this.token('N', w)) + out.slice(x.to); }
    // A stand-in and a digit would run together ("P15000"), so a dot goes between them and is taken out again by `show`.
    // Numbers once more: a word that said what one is may have been a name, and has gone.
    const sent = this.unknown(this.names(out, guess, held), hold, strictly(text)).replace(/\uE000(\d+)\uE001(?=(\p{Nd})?)/gu, (_, i, digit) => { const t = held[+i]; if (!digit) return t; this.worded.set(`${t}·`, this.made.get(t)?.text ?? t); return `${t}·`; });
    for (const m of sent.matchAll(TOKEN)) { const before = sent[m.index - 1] ?? ''; if (/[A-Za-z_]/.test(before)) this.joined.add(before + m[0]); }
    return sent;
  }

  /** Every number that nobody can say what it is, and whatever looks like a password. It comes back in the answer, so the sentence is filed as it was said. */
  private unknown(text: string, hold: (t: string) => string, strict: 'code' | 'paper' | ''): string {
    let out = '', at = 0; const line = text; for (const o of odd(ascii(ours(text)), strict)) { out += text.slice(at, o.at) + this.number(text.slice(o.at, o.to), `${line}|${o.at}`, hold); at = o.to; } text = out + text.slice(at);
    return text.replace(/(?<![^\s"“(])[^\s"“”()\uE000\uE001{}]+/gu, (m, at: number) => { const s = m.replace(/[.,!?;:]+$/, ''); return MARKED.test(s) && looksTyped(s) ? this.number(s, `typed|${text}|${at}`, hold) + m.slice(s.length) : m; });
  }

  private places = new Map<string, string>();
  /** A mark says nothing of what it hides: not how long it is, and not that two are the same. So each place in each line has a mark of its own, and the same line hidden twice gets the same one.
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

  /** One line of German is enough: what else goes with this request is in German too. */
  private german = false;
  /** Stand-ins of which nobody can say whether they are a person: "seema" is a name and a border. */
  private doubts = new Set<string>(); private certain = new Set<string>();
  /** Told beside a text that holds one, so that no answer is built on a guess. */
  unsure(text: string): string { const all = [...new Set(text.match(TOKEN) ?? [])].filter((t) => this.doubts.has(t)); return all.length ? ` (${all.join(' and ')}: a person, or only an everyday word of theirs. Nobody knows which, so nothing may rest on it.)` : ''; }
  private names(text: string, guess: boolean, held: string[] = []): string {
    if (german(text)) this.german = true; const code = foreign(text), sum = (at: number) => /^(?:NUMBER|AMOUNT)\d/.test(held[at] ?? '');
    const w = [...text.matchAll(/\p{L}[\p{L}\p{M}'’]*(?![\p{L}\p{M}'’\d])/gu)].map((m) => this.unglue(m[0], m.index)), nouns = this.german, titled = w.length > 3 && w.filter((m) => /^\p{Lu}/u.test(m[0])).length / w.length >= 0.6;
    let out = '', at = 0, named = false;
    w.forEach((m, i) => {
      const s = m[0], poss = s.match(/['’]s$/i)?.[0] ?? '', word = s.slice(0, s.length - poss.length), low = bare(word), prev = w[i - 1]?.[0] ?? '', next = w[i + 1]?.[0] ?? '';
      const gap = i ? text.slice(w[i - 1].index + prev.length, m.index) : '', starts = !m.glued && (!i || /[.!?\n:]|["“«„]$/.test(gap)), joins = touching(text.slice(m.index + s.length, w[i + 1]?.index));
      const p = this.find(word), keep = KIN.has(low) || THINGS.has(word) || NO_NAME.has(word) || BRANDS.has(low) || PLACES.has(low) || COMMON.has(low), indic = INDIC.test(word);
      const cue = ((TITLE.test(prev) && !DOES.test(word)) || (AFTER.test(next) && joins)) && !KIN.has(low) && !NO_NAME.has(word) && !STOP.has(low) && low.length > 1;
      const heard = indic && [...word].length > 2 ? plainSound(word) : '', said = heard !== '' && !NO_NAME.has(word) ? heard : '', listed = GIVEN.has(low) || (said !== '' && SOUNDS.has(said)), both = ALSO_WORDS.has(low) || (said !== '' && !listed && ALSO_SOUNDS.has(said));
      const owner = p || poss ? [] : lostApostrophe(this.known, word, next && joins ? next : '', !starts && !titled && /^\p{Lu}/u.test(word));
      if (owner.length) { out += `${text.slice(at, m.index)}${this.token(owner.length > 1 ? 'N' : 'P', word.slice(0, -1), owner.length > 1 ? undefined : owner[0])}'s`; at = m.index + s.length; named = false; return; }
      // What says that it is a person. Only the sentence around it counts, never which name it is: whoever reads that something may be a word learns nothing about the word.
      const sure = cue || Boolean(poss) || PERSON_NEXT.test(prev) || TO_WHOM.test(prev) || (PERSON_DOES.test(next) && joins) || (!starts && !titled && !nouns && /^\p{Lu}/u.test(word)), word_ = !sure && (I_AM(word, prev, next, text) || TO_TAKE(word, prev, next, code) || (joins && isWord(low, word, prev, w[i - 2]?.[0] ?? '', next, code, HERS.test(text.slice(m.index + s.length, m.index + s.length + 80)))) || (low === 'julio' && isWord(low, word, prev, w[i - 2]?.[0] ?? '', next, code)));
      const end = m.index + s.length, behind = text.slice(end, end + 80), ahead = text.slice(Math.max(0, m.index - 40), m.index), money = /^\s*(?:(?:₹|rs\.?|inr|[$€£])\s*)?(?!20[23]\d(?!\d))\d{2,}(?![\d:.]*\s?(?:am|pm|h|:))/i.test(behind) || sum(+(/^\s*\uE000(\d+)\uE001/.exec(behind)?.[1] ?? -1)) || /(?:^|[^\d:.])(?!20[23]\d\s)\d{2,}\s$/.test(ahead) || sum(+(/\uE000(\d+)\uE001\s$/.exec(ahead)?.[1] ?? -1));
      // "रवि को 500 दिए": Ravi and Sunday are one word. What gets a sum or is spoken to is somebody.
      const given = heard !== '' && NO_NAME.has(word) && (SOUNDS.has(heard) || ALSO_SOUNDS.has(heard)) && joins && /^(?:को|ने|কে)$/u.test(next) && (/^\s*\S+\s*(?:₹\s*)?(?:\d|\uE000)/u.test(behind) || SPEAKS.test(w[i + 2]?.[0] ?? ''));
      let kind = '', doubt = false;
      if (p) { kind = 'P'; doubt = word_; }
      else if (given) kind = 'P';
      else if (I_AM(word, prev, next, text) || word_) kind = '';
      else if (begins(this.known, word).length) kind = 'N';                                                  // two people are called Kiran: hidden, and tied to neither
      else if (!both && !keep && low.length > 2 && !STOP.has(low) && this.back.has(`name|${low}`)) { kind = 'N'; doubt = !sure; }                       // hidden once in this request, hidden everywhere in it
      else if (TITLE.test(word) && joins && next) kind = '';                                                   // "Dr" is not the name, what follows is
      else if (cue) kind = 'P';
      else if (!PLURAL_TOO.has(low) && this.close(low)) kind = 'N';                                                                  // Karan is not a misspelt Kiran: hidden, and never tied to him
      else if (listed && !both && (!COMMON.has(low) || (low === 'ganesh' && (money || sure))) && !(indic && KIN.has(low))) { kind = this.almost(word) ? 'N' : 'P'; doubt = !sure; }
      else if (both && !COMMON.has(low) && ((!starts && (/^\p{Lu}/u.test(word) && !titled || PERSON_NEXT.test(prev))) || (/^(?:ne|ने|ko|को|says|said|told|tells|wants|wanted|asked|asks|called|calls|came|comes|owes|paid|wrote|thinks|keeps)$/iu.test(next) && joins))) kind = 'P';
      else if (both && !COMMON.has(low) && low !== 'diya' && (money || (joins && PERSON_IS.test(next)) || (joins && /^(?:is|was)$/i.test(next) && STATE.test(w[i + 2]?.[0] ?? '')))) { kind = 'P'; doubt = true; }
      else if (low === 'may' && /^May$/.test(word) && /^(told|said|called|is|was|asked|has|wants)$/i.test(next)) kind = 'P';
      else if (NAMED.test(prev) && /\b(is|named|naam|name is)\b/i.test(text.slice(0, m.index)) && !keep && !STOP.has(low)) kind = 'P';
      else if (named && touching(gap) && /^\p{Lu}/u.test(word) && !keep && !SHOP.has(low)) kind = 'N';              // the name after a name
      else if (guess && !keep && !starts && !titled && /^(?:\p{Lu}['’])?\p{Lu}[\p{Ll}\p{M}]+$/u.test(word) && !(nouns && (NOUN_NEXT.test(prev) || LOOKS.test(prev) || (ADJECTIVE.test(prev) && NOUN_NEXT.test(w[i - 2]?.[0] ?? '')) || NOUN.test(word)))) kind = 'N';              // a capital where none is needed: some name
      const t = kind ? this.token(kind, word, p) : ''; if (t && doubt) { if (!this.certain.has(t)) this.doubts.add(t); } else if (t) { this.certain.add(t); this.doubts.delete(t); }
      out += text.slice(at, m.index) + (kind ? t + poss : s); at = m.index + s.length; named = Boolean(kind);
    });
    return out + text.slice(at);
  }
  /** The name inside a word that has something glued to it, and where it stands. Every other word comes back as it is. */
  private unglue(s: string, index: number): { 0: string; index: number; glued?: true } {
    if (this.find(s.replace(/['’]s$/, ''))) return { 0: s, index };
    const front = s.match(GLUED)?.[0], rest = front ? s.slice(front.length) : ''; if (front && (this.find(rest.replace(/['’]s$/, '')) || begins(this.known, rest).length || GIVEN.has(bare(rest)) || (/^\p{Lu}/u.test(rest) && !/^\p{Lu}/u.test(front)))) return { 0: rest, index: index + front.length, glued: true };
    const name = s.replace(TAIL, ''); if (name !== s && !/['’]s$/.test(s) && (this.find(name) || begins(this.known, name).length || GIVEN.has(bare(name)))) return { 0: name, index };
    const stem = s.replace(HINDI_TAIL, ''); return stem !== s && stem.length > 3 && !GIVEN.has(bare(s)) && this.find(stem) ? { 0: stem, index } : { 0: s, index };
  }
  private find(word: string): Person | undefined {
    const low = bare(word), indic = INDIC.test(word);
    const whole = this.known.people.find((p) => [p.name, ...(p.also ?? [])].some((n) => bare(n) === low || (indic !== INDIC.test(n) && !(indic && /\p{Script=Latin}/u.test(word)) && sound(n) === sound(word)))); if (whole) return whole;
    // "manoj" is Manoj Kumar when only one person begins that way.
    const first = begins(this.known, word); return first.length === 1 ? first[0] : undefined;
  }
  private close = (low: string) => this.known.people.some((p) => [p.name, ...(p.also ?? [])].some((n) => near(low, bare(n))));
  /** The same for a name in the letters of India beside one that is on record in Latin ones: "करण" is not Kiran, and not somebody nobody knows either. They differ in one vowel only. */
  private almost = (word: string) => INDIC.test(word) && this.known.people.some((p) => [p.name, ...(p.also ?? [])].some((n) => { const a = sound(word), b = sound(n); return !INDIC.test(n) && bare(n).length > 4 && a.length === b.length && [...a].filter((c, i) => c !== b[i]).length === 1 && a.replace(/[aeiou]/g, '') === b.replace(/[aeiou]/g, ''); }));

  /** One line for each stand-in the reader may need to understand: "P1: husband". */
  legend(): string { return [...this.made].filter(([t]) => /^[PN]\d/.test(t)).map(([t, m]) => `${t}: ${(!this.doubts.has(t) && m.is && this.hide(m.is)) || (t[0] === 'P' ? 'a person' : 'a name')}${this.doubts.has(t) ? ', or an everyday word of theirs' : ''}`).join('; ') || 'none'; }
  /** Whose words stand in the legend: those of the people whose records say who they are. */
  whose(): Id[] { return [...this.made.values()].flatMap((m) => (m.is && m.id ? [m.id] : [])); }
  /** Put the words back. `bad` names stand-ins this phone never made: an answer that holds one is thrown away. */
  show(text: string): { text: string; bad: string[] } {
    const bad: string[] = []; for (const [w, typed] of [...this.worded].sort(([a], [b]) => b.length - a.length)) text = text.replaceAll(w, () => typed);   // the longest first: one may begin with another. Their words are no pattern: "$$" stays two
    const out = text.replace(TOKEN, (t, _k, _n, at: number) => { const before = text[at - 1] ?? ''; if (/[A-Za-z_]/.test(before) && !this.joined.has(before + t)) return t; const m = this.made.get(t); if (!m) bad.push(t); return m?.text ?? t; }); return { text: out, bad };
  }
  who(token: string): { name: string; id?: Id } | undefined { const m = this.made.get(token.match(TOKEN)?.[0] ?? ''); return m && { name: m.text, ...(m.id ? { id: m.id } : {}) }; }
  get size(): number { return this.made.size; }
  /** What went out as a number of some kind, and as it was typed. */
  get marks(): { kind: string; text: string }[] { return [...this.made].filter(([t, m]) => /^(?:NUMBER|ACCOUNT|IFSC|REF)\d/.test(t) && m.text !== t).map(([t, m]) => ({ kind: t.replace(/\d+$/, ''), text: m.text })); }
  /** Somebody hidden here has died, by what their own record says they are: "late wife". */
  get mourned(): boolean { return [...this.made.values()].some((m) => gone(m.is)); }
}
/** Those whose full name begins with this word: "kiran" for Kiran Shah and Kiran Rao, also when the word means something else ("will it rain", for who knows a Will Smith: it comes back whole). Not for months, days and the like ("May Chen"). */
export const begins = (k: Known, word: string): Person[] => {
  const low = bare(word); if (low.length < 3 || TITLE.test(low) || KIN.has(low) || COMMON.has(low) || PLACES.has(low)) return [];
  return k.people.filter((p) => [p.name, ...(p.also ?? [])].some((n) => /\s/.test(n) && bare(n.split(/\s+/)[0]) === low));
};
/** Everybody on record who may be meant by a name: spelled the same, or sounding the same in the letters of another script ("किरण" and "కిరణ్" are Kiran), or the first of two names. Two who fit are both given back, so that it is asked. */
export const whoIs = (k: Known, name: string): Person[] => {
  const names = (p: Person) => [p.name, ...(p.also ?? [])], same = k.people.filter((p) => names(p).some((n) => n.toLowerCase() === name.toLowerCase())); if (same.length) return same.slice(0, 1);
  if (INDIC.test(name) || k.people.some((p) => INDIC.test(p.name))) { const by = k.people.filter((p) => names(p).some((n) => (scriptOf(n) !== scriptOf(name)) && [n, ...(/\s/.test(n) ? [n.split(/\s+/)[0]] : [])].some((x) => sound(x) === sound(name)))); if (by.length) return by; }
  return begins(k, name);
};
const scriptOf = (s: string): number => { const c = /[\u0900-\u0d7f]/.exec(s)?.[0].charCodeAt(0); return c ? c >> 7 : 0; };
/** Is this word a name, of a person, a place or a brand, and so written with its capital? */
/** Who somebody is to the person says that they have died: "late brother". */
export const gone = (is?: string): boolean => /\b(late|died|dead|passed away|deceased|in memory)\b/i.test(is ?? '');
/** "yusufa söyleyeyim mi" asks about Yusuf: names of the list without the ending that their language hangs on them. Not where the whole is a name itself, or where the name is a word there. */
export function unended(text: string, code: string | undefined): string {
  const ends = endingsOf(code); if (!ends) return text;
  return text.replace(/(?<![\p{L}\p{M}])\p{Script=Latin}{5,}(?![\p{L}\p{M}])/gu, (w) => { const own = ends.exec(w)?.[1]; return own && GIVEN.has(bare(own)) && !GIVEN.has(bare(w)) && !COMMON.has(bare(w)) ? own.replace(/^\p{L}/u, (c) => c.toUpperCase()) : w; });
}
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
const whole = (s: string) => new RegExp(`(?<![\\p{L}\\p{M}])${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{M}])`, 'giu');
/** A place in one word too: "LakeviewResidency", typed so, or with a sign that nobody sees where the space was. */
const tight = (s: string) => s.replace(/ +/g, '');
const place = (s: string) => new RegExp(whole(s).source.replace(/ +/g, ' *'), 'giu');

/** The last gate, run on the finished request. A fault in a rule above, or a field somebody forgot to mask, must not be able to send. */
const VEHICLES = /^[a-z]{2}\d{1,2}[a-z]{1,3}\d{4}$/;
/** Rows with letters and figures in them that were said one by one, the longest at each place. "KA 01 AB 1234" was written, and has a pattern of its own. */
function mixed(text: string): Row[] {
  const all = spelledRows(ours(text)).filter((r) => r.spelt > 2 && r.single > 1 && !r.block && r.as.some((s) => s.length > 5 && (s.match(/\d/g) ?? []).length > 2 && /[a-z]/.test(s))), out: Row[] = [];
  // A part of a longer row that can be read as nothing but figures is no number plate: "tujuh lima lima kosong ..." is eight figures, though the last seven could be LL 0 L 0708.
  const known = (r: Row) => +(r.as.some((s) => VEHICLES.test(s) || /^[a-z]{4}0[a-z\d]{6}$/.test(s)) && !all.some((o) => o !== r && o.from <= r.from && o.to >= r.to && o.as.some((s) => /^\d+$/.test(s)))), rank = new Map(all.map((r) => [r, known(r)])); all.sort((a, b) => rank.get(b)! - rank.get(a)!);                       // "car k a zero one ...": in Kurdish a car is a four
  for (const r of all) if (!out.some((o) => o.from < r.to && o.to > r.from)) out.push(r); return out.sort((a, b) => a.from - b.from);
}
/** The gate's own question about figures in words. It asks for itself and knows nothing of the rules above but the lists: four figures or more in a row, said in one language, or in one with English or Hindi
 *  among it, with written ones between them and with "double". "3 to 5 to 7" and "at nine thirty" are no such row. */
const FIGURE = later(() => { const m = new Map<string, Set<string>>(); for (const [lang, row] of Object.entries(DIGITS)) for (const w of row.split('|').slice(0, 10).join(' ').split(' ')) if (w) m.set(bare(w), (m.get(bare(w)) ?? new Set()).add(lang)); for (const [lang, all] of [['en', 'oh nil nought'], ['hi', 'shunya sunya jero ek do teen tin char chaar paanch panch chhe che chhah chay saat sat aath ath nau no']]) for (const w of all.split(' ')) m.set(w, (m.get(w) ?? new Set()).add(lang)); return m; }), DOUBLE = later(() => new Map([...TIMES].map(([w, n]) => [bare(w), n])));
export function figured(line: string): boolean {
  type Part = { w: string; n: number; times?: number; langs?: Set<string> }; const all = [...line.matchAll(/(?:[\p{L}\p{M}〇'’ʼ]|(?<=\p{L})[2-9](?=\p{L}))+(?:-[\p{L}\p{M}]+)*|\p{Nd}+(?:[.,:/]\p{Nd}+)*/gu)].flatMap((m) => (!m[0].includes('-') || FIGURE().has(bare(m[0])) ? [m] : [...m[0].matchAll(/[^-]+/g)].map((x) => Object.assign(x, { index: m.index + x.index })))), main = (p: Part) => Boolean(p.langs?.has('en') || p.langs?.has('hi'));
  const part = (m: RegExpMatchArray): Part | undefined => { const w = bare(m[0]), times = DOUBLE().get(w), langs = FIGURE().get(w); return times ? { w, n: 0, times } : langs ? { w, n: 1, langs } : /^\p{Nd}{1,2}$/u.test(w) ? { w, n: [...w].length } : undefined; };
  const number = (row: Part[]): boolean => {
    let count = 0, times = 1; for (const p of row) { if (p.times) { times = p.times; continue; } count += p.n * times; times = 1; }
    const words = row.filter((p) => p.langs); if (count < 4 || row.filter((p) => p.langs ?? p.times).length < 2) return false;
    return [...new Set(words.flatMap((p) => [...p.langs!]))].some((l) => words.every((p) => p.langs!.has(l)) || (words.every((p) => p.langs!.has(l) || (main(p) && !SCALE.has(p.w))) && !words.some((p) => !main(p) && elsewhere(p.w))));
  };
  const range = (row: Part[]) => row.length % 2 === 1 && row.every((p, i) => Boolean(p.langs) === (i % 2 === 1));      // "3 to 5 to 7"
  // Any stretch of the row may be the number: "at nine eight seven six". No number is longer than what is looked at.
  const holds = (row: Part[]) => row.length > 1 && !range(row) && row.some((_, i) => { const part = row.slice(Math.max(0, i - 9), i + 1); return part.some((_p, k) => number(part.slice(k))); });
  let row: Part[] = []; for (const [i, m] of all.entries()) {
    const p = part(m), last = all[i - 1]; if (!p || (last && /[^\s,.\-–—/·_、・،]/u.test(line.slice(last.index + last[0].length, m.index)))) { if (holds(row)) return true; row = []; } if (p) row.push(p);
  }
  return holds(row);
}
export function leaks(sent: string, known: Known): string[] {
  const request = plainForm(sent, true).text;
  const found: string[] = request.split('\n').flatMap((line) => secret(line, known.cleared, true).map((h) => h.kind));      // a line of ours may hold a list of twelve things; what the person says was asked about before
  known = hideable(known);
  for (const line of request.split('\n')) if (odd(ascii(ours(line))).length) found.push('number');                                                              // whatever field it stands in
  if (request.split('\n').some((l) => mixed(l).length || figured(ours(l)))) found.push('number');
  if (ascii(request.replace(TOKEN, 'x')).search(RUN) >= 0 || spelled(request).some(long)) found.push('number');                                                // asks nothing of the patterns above, so their holes are not its holes
  for (const [kind, re] of PATTERNS) if (!['REF', 'BIRTH', 'ADDRESS'].includes(kind) && ascii(request).search(re) >= 0) found.push(kind.toLowerCase());
  for (const p of known.people) for (const n of [p.name, ...(p.also ?? [])]) if (whole(n).test(request)) found.push('person');
  for (const m of request.matchAll(/[\u0900-\u0d7f]+/g)) if (known.people.some((p) => sound(p.name) === sound(m[0]))) found.push('person');
  for (const m of request.matchAll(/(?<![\p{L}\p{M}\p{N}'’])\p{L}[\p{L}\p{M}]*(?![\p{L}\p{M}])/gu)) if (begins(known, m[0]).length) found.push('person');      // a first name alone is that person too
  for (const m of request.matchAll(/(?<![\p{L}\p{M}\p{N}'’])(\p{L}[\p{L}\p{M}]*s)(?![\p{L}\p{M}'’])(?= (\p{L}+)|)/giu)) if (lostApostrophe(known, m[1], m[2]).length) found.push('person');      // "ashas place"
  for (const p of known.people) for (const n of [p.name, ...(p.also ?? [])]) if (/\s/.test(n) && whole(`${n}s`).test(request)) found.push('person');
  for (const m of request.matchAll(/(?<![\p{L}\p{M}])\p{L}{4,}(?![\p{L}\p{M}])/gu)) { const stem = m[0].replace(HINDI_TAIL, ''); if (stem !== m[0] && stem.length > 3 && !GIVEN.has(bare(m[0])) && known.people.some((p) => [p.name, ...(p.also ?? [])].some((n) => bare(n) === bare(stem)))) found.push('person'); }      // "kiranko"
  for (const p of known.places) if (place(p).test(request)) found.push('place');
  return [...new Set(found)];
}
