// "Aaj 340 udaa diye canteen mein": money that went, in the everyday words of Hinglish, and of Telugu and Tamil mixed with English. Read on the phone by itself.
// It is read by its parts and not by whole sentences: one sum, one word that says the money went, and besides at most what it went for. Anything else in it, and it stays unread.
import { latinOf } from '@vidura/core';
import type { Act } from './acts.ts';
import { act } from './acts.ts';
import { amountsIn, parseAmount } from './amounts.ts';
import { sealed } from './mask.ts';
import { speaks } from './numbers.ts';

const list = (s: string) => new Set(s.trim().split(/\s+/));
/** A sentence in words, each beside its form in plain Latin letters. */
interface Word { own: string; low: string }
const wordsOf = (s: string): Word[] => s.trim().split(/\s+/).map((own) => ({ own, low: latinOf(own).toLowerCase().normalize('NFC').replace(/^[("'“‘]+|[.,!;:)"'”’।]+$/gu, '') })).filter((w) => w.low);
const MONEY = list('rs inr ₹ rupee rupees rupaye rupaya rupay rupiya rupya rupe rupaiya rupaiye rupye rupa rupayalu rupai rubai roobai roopai rubaa ruba bucks /-'), SCALED = list('k hazaar hazar hajar hajaar thousand sau hundred lakh lac lakhs');
/** The one sum of a sentence: where it stands and what it is. undefined: there is none, or more than one number of any kind. */
export function oneSum(raw: string, usual: string): { words: Word[]; from: number; to: number; said: string; minor: number; bare: boolean } | undefined {
  const words = wordsOf(raw), figures = words.flatMap((w, i) => (/\d/.test(w.low) ? [i] : [])); if (figures.length > 1 || words.length > 14) return undefined;
  let from = figures[0], to = from + 1;
  if (from === undefined) {                                                  // "do sau": in words, and only one that is sure
    const sums = amountsIn(raw, usual); if (sums.filter((x) => x.sure).length !== 1) return undefined;
    for (let n = Math.min(6, words.length); n > 0 && from === undefined; n--) for (let i = 0; i + n <= words.length; i++) { const all = amountsIn(words.slice(i, i + n).map((w) => w.own).join(' '), usual); if (all.length === 1 && all[0].sure && all[0].minor === sums.find((x) => x.sure)!.minor) { from = i; to = i + n; } }
    if (from === undefined) return undefined; while (to - from > 1 && parseAmount(words.slice(from + 1, to).map((w) => w.own).join(' '), usual)?.minor === sums.find((x) => x.sure)!.minor) from++;
  } else if (!/^(?:₹|rs\.?|inr)?\d[\d,]*(?:\.\d{1,2})?(?:k|₹|rs\.?|\/-|\/=)?$/.test(words[from].low)) return undefined;
  while (SCALED.has(words[to]?.low)) to++;
  const said = words.slice(from, to).map((w) => w.low.replace(/\/[-=]$/, '')).join(' '), sum = parseAmount(said, usual); if (!sum || sum.among || sum.minor <= 0) return undefined;
  let bare = !/₹|rs|inr|\/[-=]/.test(words[from].low); if (MONEY.has(words[from - 1]?.low)) { from--; bare = false; } if (MONEY.has(words[to]?.low)) { to++; bare = false; }
  return { words, from, to, said, minor: sum.minor, bare };
}

/** What says that money went. Each is looked for as whole words, in the plain letters of the sentence, longest first. */
const DID = String.raw`(?:di[ay]?e?|diy[ae]|dey?e|dali?e?|daal[aei]|dal[aei]|li[ay]?e?|liy[ae]|ga[iy]?[aei]?|gy[aei]|gaye|kiy?[ae]|kar di[ay]?e?|kar diy[ae]|kar dal[aei]|ho ga[iy]?[aei]?|ho gy[aei]|hog[ay]+[aei]?|hu[aei]|huy[ae])`;
const WENT = new RegExp(`(?<![a-z])(?:${[
  String.raw`u+r?da+h? ${DID}`, String.raw`ud+h?a+ ${DID}`, String.raw`u[dr]+h? ${DID}`, String.raw`ph?oo?n?k ${DID}`, String.raw`fu+n?k ${DID}`, String.raw`thok ${DID}`, String.raw`jh?onk ${DID}`,
  String.raw`lag ${DID}`, String.raw`laga+ ${DID}`, String.raw`lag[ae]+(?:ye|y[ae])?`, String.raw`khar?ch[ae]? ${DID}`, String.raw`kharch[ae]?`, String.raw`nikal ${DID}`, String.raw`chal[ea] ${DID}`, String.raw`kat ${DID}`, String.raw`pad ${DID}`, String.raw`pad[eia]`,
  String.raw`de ${DID}`, String.raw`de (?:aaya|aya|aayi|aaye)`, String.raw`di[ay]?e`, String.raw`diy[ae]`, String.raw`bhar ${DID}`, String.raw`bhar[ea]`, String.raw`chuk[ae]y?e? ?(?:${DID})?`, String.raw`khatam ${DID}`, String.raw`swaha(?: ${DID})?`, String.raw`gay[ae]`,
  String.raw`(?:spend|spent|pay|paid|payment) (?:${DID}|chesanu|chesa|chesaanu|pannen|panniten|panitten|aachu|achu|ayindi|ayyindi)`, 'spent', 'paid', 'spend',
  // Telugu
  String.raw`k[h]?arch?u? (?:ch[ei]s[ae]+nu?|ch[ei]s[ae]+|pett[ae]+nu?|pett[ae]+|ay+[iae]+n?d?[iu]?|ayyayi|ayyay|ayindi|ayyindi|aindi|ay+ipoyindi|aipoyindi|ay+ipoyayi|aipoyayi|poyindi|poyayi)`, String.raw`i+chc?h?[ae]+(?:nu?)?`, String.raw`kat+[ae]+nu?`, String.raw`pet+[ae]+nu?`, 'poyayi', 'poyindi', String.raw`ay+ay+i`, String.raw`ay+indi`, 'aindi', String.raw`ay+ipoy(?:indi|ayi)`, String.raw`aipoy(?:indi|ayi)`,
  // Tamil
  String.raw`s?[ec]h?el+a+v[u]? (?:pan+[ei]+n|pan+it+en|pan+iten|a+ch+u|aay?i?du?ch+u|ay+i?du?ch+u|ayiruchu|senj?en|seithen|seidhen)`, String.raw`selavaa?chu`, String.raw`k[uo]d[ue]t+h?en`, String.raw`k[uo]d[ue]t+h?[ui]t+en`, String.raw`kat+[ei]+nen`, String.raw`kat+it+en`, String.raw`po+t+en`, String.raw`poch+u`, String.raw`poyi?d[ui]ch+u`, String.raw`poiruch+u`, String.raw`a+ch+u`, String.raw`a+[yi]+d[ui]ch+u`,
].join('|')})(?![a-z])`);
/** Bought, eaten, filled: money went for the thing itself. */
const GOT = new RegExp(`(?<![a-z])(?:${[String.raw`(?:khari?d|kharee?d|mangw?a|mang[va]|bharw?a|bhar[va]a|dalw?a|dal[va]a|karw?a|karaa?)y?[aei]*(?: ${DID})?`, String.raw`(?:order|recharge|book) ${DID}`, String.raw`kh[ae]+y[aei]+`, String.raw`kha ${DID}`, String.raw`pi+(?:y[aei]*)?(?: ${DID})?`, String.raw`li[ay]?[aei]`, String.raw`liy[aei]`, 'bought', String.raw`kon+[ae]+nu?`, String.raw`kon+a`, String.raw`v[ae]a?n?g[iu]+nen`, String.raw`v[ae]+n?gi+t+en`].join('|')})(?![a-z])`);
/** With one of these it is another thing: money that came or is owed, a no, a wish, a plan, a doubt, somebody else's, a price that is only asked. */
const ELSE = new RegExp(`(?<![a-z])(?:${String.raw`nah?i+n?|nai|mat|not|no|never|without|bina|didn.?t|kitn[aei]|kya|kaisa|how|what|agar|if|shayad|maybe|ya|or|par|but|lekin|magar
  mil[aei]+|mil[ae]? ${DID}|aay?[aei]*|aa ${DID}|aayenge|received?|got|salary|refund\w*|cashback|credit\w*|jeet[aei]*|kamay[ae]*|wapas|vapas|back|return\w*|udh?a+r|loan|lent|borrow\w*|owes?|owe|karz|baki|baaki|pending|due|bach[aei]*|bachaye|bach ${DID}|saved?|save|budget|limit|se zyada|under|max
  chahiye|chaiye|karn[aei]|den[aei]|bharn[aei]|len[aei]|dun?ga|dungi|denge|dega|degi|dedo|do|dena|karunga|karungi|padeg[aei]|lageg[aei]|lagenge|will|need|want\w*|should|must|price|rate|daam|keemat|costs?|sale|offer|discount|off|remind\w*|yaad|kal tak|tomorrow|next|ivvali|ivvaali|kavali|istha\w*|isthaanu|vachindi|vachayi|ledu|undi|venum|vendum|kudukanum|irukku|illa|illai|vandhuchu|vanthuchu|varum|naalaikku|repu
  lost|kho|gum|gir ${DID}|mile`.split('\n').map((x) => x.trim()).join('|')})(?![a-z])`);
/** Words that say nothing about what it went for. */
const SMALL = list(`aaj aj today abhi abi just now bhai yaar yar arre are oh ugh haha maine mene mainne main mai me mein men mei ne hum humne hamne ham apne apna apni mera meri mere my i we the a an sirf bas only total kul poora poore pura pure almost lagbhag kareeb karib approx about around phir fir se bhi hi to toh na hai hain the tha thi ho
  ka ke ki ko pe par per on for in at of ku kku ki lo la le ki kosam kosame daggara daggira meeda mida kaaga kaga kitta ikku ikki inniki innaiku innaikku innikki innikku ivala ivvala ee eeroju iroju ivalla nenu naanu naan nan naa en ena oru oka konchem konjam aur and`);
const YESTERDAY = list('yesterday kal ninna nethu nettu nethiku netru nethikku nethukku');
const OTHER_DAY = /(?<![a-z])(?:parso+n?|(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:day)?|somvar|somwar|mangalvar|budhvar|guruvar|shukrawar|shukravar|shanivar|shaniwar|ravivar|itwaar|last|pichh?l[aei]|week|hafte|month|mahin[aei]|mah[ie]ne|monna|vaaram|varam|maasam|maasam|jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec)(?![a-z])/;

/** Money that somebody says they spent. null: this is not plainly said, or not only that. */
export function spentOn(raw: string, usual = 'INR'): Act | null {
  if (/[?;]/.test(raw)) return null; const sum = oneSum(raw, usual); if (!sum) return null;
  const { words, from, to } = sum, rest = [...words.slice(0, from), { own: '|', low: '|' }, ...words.slice(to)], line = rest.map((w) => w.low).join(' '); if (ELSE.test(line) || OTHER_DAY.test(line)) return null;
  const went = WENT.exec(line) ?? GOT.exec(line); if (!went) return null;
  // What is left when the sum, the word for spending and the small words are taken out is what it went for.
  const before = line.slice(0, went.index).split(' ').filter(Boolean).length, long = went[0].split(' ').length, left = rest.filter((w, i) => w.low !== '|' && !(i >= before && i < before + long)), day = left.some((w) => YESTERDAY.has(w.low)) ? 'yesterday' : 'today';
  const what = left.filter((w) => !SMALL.has(w.low) && !YESTERDAY.has(w.low)); if (what.length > 4) return null;
  // Somebody it was given to is no thing it was spent on: that may be lent. It is asked about.
  if (/(?<![a-z])de(?: |$)|di[ay]?e|diy[ae]|i+ch|k[uo]d[ue]t/.test(went[0]) && toSomebody(left)) return null;
  return act('spend', { what: what.map((w) => w.own.replace(/^[("'“‘]+|[.,!;:)"'”’।]+$/gu, '')).join(' '), amount: sum.said, day });
}
/** "Kiran ko", "Meera ku": a word with a capital, or one of the family, and the little word for "to". */
const KIN = list('bhai behen didi mummy papa mom dad maa amma appa anna akka dost friend uncle aunty wife husband pati patni beta beti maid driver');
const toSomebody = (w: Word[]): boolean => w.some((x, i) => (KIN.has(x.low) || (i > 0 && /^\p{Lu}/u.test(x.own)) || (i === 0 && /^\p{Lu}\p{Ll}/u.test(x.own))) && /^(?:ko|ku|ki|kku|to)$/.test(w[i + 1]?.low ?? ''));

// ---- One number that could be a sum

/** What is counted, measured, dated or numbered. A number beside one of these is no money, unless it says so. */
const COUNTED = new RegExp(`^(?:${String.raw`am|pm|baj[ae]y?|baje|ghant[ae]|hours?|hrs?|h|min|mins|minutes?|sec|seconds?|days?|din|dino|weeks?|months?|years?|saal|sal|yrs?|gantala|gantalaku|gantalu|nimishalu|mani|manikku|maniku|roju|rojulu|naal|varusham|vayasu
  kgs?|kilos?|g|gms?|grams?|kms?|kilometers?|m|meters?|miles?|cm|mm|ft|feet|inch(?:es)?|ml|l|lit(?:er|re)s?|mg|mcg|units?|degrees?|deg|percent|%|kcal|calories|bpm|mbps|gb|mb|steps|kadam|laps|rounds|sets|reps|pushups?|push-ups?|squats?|pages?|panne|chapters?|marks|runs|wickets|overs|goals|points|votes|likes|followers|views
  tablets?|goli|goliyan|pills?|capsules?|drops|puffs|doses?|spoons?|chammach|log|logon|people|persons?|members|kids|bachche|bacche|students|guests|mandi|per|peru|eggs?|ande|rotis?|chapatis?|idlis?|dosas?|cups?|glass|glasses|bottles?|packets?|pieces?|pcs|copies|tickets?|seats?|photos?|videos?|messages?|msgs?|calls?|mails?|emails?|times|baar|floors?|manzil|st|nd|rd|th|se|sey`.split('\n').map((x) => x.trim()).join('|')})$`);
const NUMBERED = new RegExp(`^(?:${String.raw`room|flat|house|bus|train|gate|platform|sector|floor|class|page|chapter|ch|no|number|num|seat|row|bed|ward|block|plot|lane|line|route|exit|unit|level|version|v|episode|ep|season|part|step|day|week|year|age|umar|umr|weight|wazan|vajan|wajan|height|sugar|glucose|bp|pulse|temp|temperature|fever|bukhar|battery|score|scored|rank|roll|marks|exam|test|got|iphone|galaxy|pixel|redmi|oneplus|windows|ps|gta|at|by|till|until|from|after|before|around|since|born|pin|code|otp|cvv|account|ac|upto|above|below|under|max|min|limit|budget|target|goal`.replace(/\n/g, '|')})$`);
const DUE = /(?<![a-z])(?:mil[aei]|mile|milegi|milega|milenge|aaya|aayi|aaye|aayega|received?|salary|refund\w*|cashback|credited|jeet[aei]*|kamay[ae]*|won|earned|due|pending|baki|baaki|bharna|dena|deni|chahiye|budget|limit|goal|target|price|rate|costs?|kitn[aei]|offer|discount|off|found|lost|kho|remind\w*|yaad|nah?i+n?|not|never|didn.?t|don.?t|no|will|need|want|if|agar|vachindi|vachayi|vandhuchu|venum|kavali|ledu|illa|illai)(?![a-z])/;
/** The one number in a sentence that nobody could read, where it could well be money the person spent: it is worth a question. Not where it is an hour, a date, a dose, a count or a reading, or stands beside a code or a card. */
export function maybeSpent(raw: string, usual = 'INR'): { minor: number; what: string; yesterday: boolean } | undefined {
  if (/[?;:/%°]/.test(raw.replace(/\/-/g, '')) || sealed(raw).length || speaks(raw)) return undefined; const sum = oneSum(raw, usual); if (!sum) return undefined;
  const { words, from, to } = sum, line = words.map((w) => w.low).join(' '), beside = [words[from - 1]?.low, words[to]?.low]; if (DUE.test(line) || OTHER_DAY.test(line)) return undefined;
  if (sum.minor > 10_000_000 || (sum.bare && (sum.minor < 1000 || NUMBERED.test(beside[0] ?? '') || COUNTED.test(beside[1] ?? '')))) return undefined;
  if (/^(?:19|20)\d\d$/.test(sum.said) && sum.bare) return undefined;                        // as likely a year
  const what = [...words.slice(0, from), ...words.slice(to)].filter((w) => !SMALL.has(w.low) && !YESTERDAY.has(w.low)).map((w) => w.own).join(' ');
  return { minor: sum.minor, what, yesterday: words.some((w) => YESTERDAY.has(w.low)) };
}
