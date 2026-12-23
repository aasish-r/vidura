// "Aaj 340 udaa diye canteen mein": money that went, in the everyday words of Hinglish, and of Telugu and Tamil mixed with English. Read on the phone by itself.
// It is read by its parts and not by whole sentences: one sum, one word that says the money went, and besides at most what it went for. Anything else in it, and it stays unread.
import { latinOf } from '@vidura/core';
import { type Act, act } from './acts.ts';
import { amountsIn, parseAmount } from './amounts.ts';
import { later } from './later.ts';
import { sealed } from './mask.ts';
import { speaks } from './numbers.ts';

const list = (s: string) => new Set(s.trim().split(/\s+/));
/** Any of these, as whole words, in the plain letters of a sentence. */
const any = (s: string) => later(() => new RegExp(`(?<![a-z])(?:${s.trim().split(/\s*\n\s*|\s*\|\s*/).join('|')})(?![a-z])`));
/** One word of a sentence, and the same in plain Latin letters. "Gayeee" is "gaye". */
interface Word { own: string; low: string }
const EDGE = /^[("'“‘]+|[.,!;:)"'”’।]+$/gu;
const wordsOf = (s: string): Word[] => s.trim().split(/\s+/).map((own) => ({ own: own.replace(EDGE, ''), low: latinOf(own).toLowerCase().normalize('NFC').replace(EDGE, '').replace(/([a-z])\1{2,}/g, '$1') })).filter((w) => w.low);

// ---- The sum

const MONEY = list('rs inr ₹ rupee rupees rupaye rupaya rupay rupiya rupya rupe rupaiya rupaiye rupye rupa rupayalu rupai rubai roobai roopai rubaa ruba roova rooba bucks /-'), SCALED = list('k hazaar hazar hajar hajaar thousand sau hundred lakh lac lakhs');
/** `bare`: with no word or sign for money beside it. */
interface Sum { words: Word[]; from: number; to: number; said: string; minor: number; bare: boolean }
/** The one number of a sentence, where it reads as a sum. undefined: there is none, or more than one. */
export function oneSum(raw: string, usual: string): Sum | undefined {
  const words = wordsOf(raw), figures = words.flatMap((w, i) => (/\d/.test(w.low) ? [i] : [])); if (figures.length > 1 || words.length > 14) return undefined;
  let from = figures[0], to = from + 1;
  if (from === undefined) {
    // In words, "paanch sau", and only one that is sure: the fewest words that say it.
    const sure = amountsIn(raw, usual).filter((x) => x.sure); if (sure.length !== 1) return undefined; const says = (a: number, b: number) => { const all = amountsIn(words.slice(a, b).map((w) => w.own).join(' '), usual); return all.length === 1 && all[0].minor === sure[0].minor; };
    for (let n = 1; n <= Math.min(7, words.length) && from === undefined; n++) for (let i = 0; i + n <= words.length; i++) if (says(i, i + n)) { from = i; to = i + n; break; } if (from === undefined) return undefined;
  } else if (!/^(?:₹|rs\.?|inr)?\d[\d,]*(?:\.\d{1,2})?(?:k|₹|rs\.?|\/-|\/=)?$/.test(words[from].low)) return undefined;
  while (SCALED.has(words[to]?.low)) to++;
  const said = words.slice(from, to).map((w) => w.low.replace(/\/[-=]$/, '')).join(' '), sum = parseAmount(said, usual); if (!sum || sum.among || sum.minor <= 0) return undefined;
  let bare = !/₹|rs|inr|\/[-=]/.test(words[from].low); if (MONEY.has(words[from - 1]?.low)) { from--; bare = false; } if (MONEY.has(words[to]?.low)) { to++; bare = false; }
  return { words, from, to, said, minor: sum.minor, bare };
}
/** What is counted, measured or dated stands behind its number, and what numbers or measures stands before it. */
const COUNTED = any(String.raw`am|pm|baj[ae]y?|ghant[ae]|hours?|hrs?|h|min|mins|minutes?|sec|seconds?|days?|din|dino|weeks?|months?|years?|saal|sal|yrs?|gantala|gantalaku|gantalu|nimishalu|mani|manikku|maniku|roju|rojulu|naal|naatkal|varusham|vayasu|tare+kh|tari+kh|ta+ri+kh
  kgs?|kilos?|g|gms?|grams?|kms?|kilometers?|m|meters?|miles?|cm|mm|ft|feet|inch(?:es)?|ml|l|lit(?:er|re)s?|mg|mcg|units?|degrees?|deg|percent|kcal|calories|bpm|mbps|gb|mb|steps|kadam|laps|rounds|sets|reps|pushups?|push-ups?|squats?|pages?|panne|chapters?|marks|runs?|wickets?|overs|goals?|points?|votes|likes|followers|views|number|nambar|no
  nimisha\w*|kilomitar|kilometar|kilomeetar|mark|logo|log[ao]n?|aadmi|janalu
  tablets?|goli|goliyan|maathirai|maatralu|pills?|capsules?|drops|puffs|doses?|spoons?|chammach|log|logon|people|persons?|members|kids|bachche|bacche|students|guests|mandi|per|peru|eggs?|ande|rotis?|chapatis?|idlis?|dosas?|cups?|gila+s|glass|glasses|bottles?|packets?|pieces?|pcs|copies|tickets?|seats?|photos?|videos?|messages?|msgs?|calls?|mails?|emails?|times|baar|floors?|manzil|st|nd|rd|th|se|sey`);
const NUMBERED = any(String.raw`hall|room|flat|house|bus|train|gate|platform|sector|floor|class|page|chapter|ch|no|number|nambar|num|seat|row|bed|ward|block|plot|lane|line|route|exit|unit|level|version|v|episode|ep|season|part|step|day|week|year|age|umar|umr|weight|wazan|vajan|wajan|vazan|height|sugar|glucose|bp|pulse|temp|temperature|fever|bukhar|battery|score|scored|rank|roll|marks|exam|test|iphone|galaxy|pixel|redmi|oneplus|windows|ps|gta|at|by|till|until|after|before|since|born|pin|code|otp|cvv|account|ac|upto|above|below|under|max|min|limit|budget|target|goal|in`);
const alone = (re: () => RegExp, w: Word | undefined) => !!w && re().exec(w.low)?.[0] === w.low;
/** A reading, or somebody's age: "bukhar 102 tak gaya", "Meera 26 ki ho gayi". */
const READING = any(String.raw`weigh(?:ed|s)?|measured|bukhar|bukha+r|fever|jwaram|kaichal|temperature|sugar|bp|weight|wazan|vajan`), CURE = any(String.raw`dawai|dava|medicines?|tablets?|doctor|test|strips?|kilo|kg`), AGE = /^(?:k[aei] )?ho g[ay]/;
const reads = ({ words, to }: Sum): boolean => { const line = words.map((w) => w.low).join(' '); return (READING().test(line) && !CURE().test(line)) || (AGE.test(words.slice(to).map((w) => w.low).join(' ')) && !WENT().test(line.replace(/ho g[ay]\w*/g, ''))); };
const counts = ({ words, from, to, bare, ...x }: Sum): boolean => bare && (reads({ words, from, to, bare, ...x }) || alone(NUMBERED, words[from - 1]) || alone(COUNTED, words[to]));

// ---- What was done with it

const DID = String.raw`(?:di[ay]?e?|diy[ae]|dey?e|da+li?[ey]?[ae]?|li[ay]?e?|liy[ae]|ge|ga[iy]?[aei]*|gy[aei]|kiy?[ae]|kar di[ay]?e?|kar diy[ae]|kar da+l[aei]|kar liy?[ae]|karn[aei] pad[aei]|ho ga[iy]?[aei]*|ho gy[aei]|hog[ay]+[aei]?|huy?[aei])`;
/** Money went. */
const WENT = any(String.raw`(?:u+r?da+h?|ud+h?a+|u[dr]+h?|ph?oo?n?k|fu+n?k|thok|jh?onk|lag|laga+|khar?ch[ae]?|nikal|chal[ea]|kat|pad|de|bhar|chuk[ae]y?e?|khatam|swaha|barba+d|ga+yab|dh+i+l[aei]) ${DID}
  lag[ae]+(?:ye|y[ae])?|kharch[ae]?|pad[eia]|de a+y?[aei]+|di[ay]?e|diy[ae]|(?<=(?<![a-z])(?:ko|ka|ki|ne|me|mein|maine) .*)di(?= \||$| maine| aaj| kal)|chad?h?a+y[aei]|bhar[ea]|swaha|ga+yab|(?<!ho )gay[ae]+
  (?:spend|spent|pay|paid|payment) (?:${DID}|ches[ae]+nu?|pan+[ei]+n|pan+in+en|pan+it+en|a+ch+u|ay+indi)|spent|paid|spend
  k[h]?arch?u? (?:ch[ei]s[ae]+nu?|pet+[ae]+nu?|ay+ay+i|ay+ay|a[iy]+indi|a[iy]+poy(?:indi|ayi)|poyindi|poyayi)|i+chc?h?[ae]+(?:nu?)?|kat+[ae]+nu?|kat+[ei]+s[ae]+nu?|pet+[ae]+nu?|kot+i+[ny]+ch[ae]+nu?|vadil(?:indi|ayi)|taga?l[ei]s[ae]+nu?|poyayi|poyindi|ay+ay+i|a[iy]+indi|a[iy]+poy(?:indi|ayi)
  (?:s|ch|c)el+a+vu? (?:pan+[ei]+n|pan+in+en|pan+it+en|a+ch+u|a+[iy]*d[ui]ch+u|ayiruchu|senj?en|seithen|seidhen)|(?:s|ch|c)el+a+vu|selava+chu|k[uo]d[ue]t+h?en|k[uo]d[ue]t+h?[ui]t+(?:en|u)|kat+[ei]+nen|kat+it+en|po+t+en|poch+u|poyi?d[ui]ch+u|poiruch+u|a+ch+u|a+[yi]+d[ui]ch+u|kaali`);
/** Bought, eaten, filled, booked: money went for the thing itself. */
const GOT = any(String.raw`khar?ee?d[aei]*(?: ${DID})?|kharid[aei]*(?: ${DID})?|(?:mang|bhar|dal|kar)a?[vw]?a+y?[aei]*(?: ${DID})?|[a-z]{3,}[vw]a+[yi][aei]*(?: ${DID})?|(?:order|book|le|kha|pi+) ${DID}|le a+y?[aei]+|kh[ae]+y[aei]+|pi+y?[aei]+|li|li[ay]?[aei]|liy[aei]|bought|(?<=mujhse.*)le li[ay]?e|le li[ay]?e(?= .*mujhse)
  (?:chey|ch[ei])y?inch[ae]+nu?|kon+[ae]+nu?|ch[ei]su?kun+[ae]+nu?|(?<=(?:hundi|gudi).*)v[ei]+s[ae]+nu?|(?<=ticket.*)[ei]+d[ue]t+h?en|v[ae]a?n?g[iu]+nen|v[ae]+n?gi+t+en`);
/** "Paid 200 less", "paid 1200 for four of us": a plain English sentence is not read here. It takes a word of ours beside the English one. */
const ENGLISH = /^(?:spend|spent|pay|paid|bought)$/, OURS = any(String.raw`ka|ke|ki|ko|me|mein|mei|pe|par|aaj|kal|abhi|maine|yaar|bhai|kiy?[ae]|hu[ae]|lo|la|le|ku|kosam|ivala|innaiku|inniki|eeroju|ninna|nethu|naanu?|nenu`);
/** "520 ka dinner kiya": done, for that sum. */
const DONE = /(?<=\| (?:ka|ki|ke) (?:[a-z]+ ){1,3}|(?<![a-z])(?:recharge|payment|shopping|repair|service|servicing|booking) )(?:kar )?(?:kiy?[ae]|diy[ae]|liy[ae]|karay?[ae]|karwaya)(?![a-z])/;
/** Somebody it was handed to is no thing it was spent on: that may be lent. */
const HANDED = /^(?:de|di|diy?[ae]|di[ay]?e|i+ch|k[uo]d[ue]t|pay|paid|spend|spent)/;

// ---- What makes it another thing

/** Money that is to be paid, came back or came in, a no, a wish, a plan, a price that is only asked. */
const ELSE = any(String.raw`nah?i+n?|nai|mat|not|no|never|without|bina|didn.?t|don.?t|kitn[aei]|kya|kaisa|how|what|agar|if|shayad|maybe|ya|or|but|lekin|magar|aur|and|mari+yu|mattum
  less|extra|more|fewer|advance|zy?a+da+|ka+m|split|share|claim|each|half|a+dh[aei]|per|us|among|between
  kaash|kash|laut\w*|tirigi|thirigi|thirumb\w*|tirumb\w*|kit+a ir[ui]n\w*|padipoy\w*|tholan\w*|walked|said|(?:i+c+h+|pet+|kon+|kat+)(?:adu|a+ru|indi)|(?:k[uo]d[ue]th?|va+ngin|kat+in|po+t+)(?:a|a+n|a+r|a+ru|a+nga|a+l)
  mil|mil[aei]|mil[ae]?g[aei]|milenge|received?|got|salary|refund\w*|cashback|credit\w*|jeet[aei]*|jit[aei]*|kamay[ae]*|won|earned|wapas|vapas|back|return\w*|udh?a+r|dha+r|appu|kadh?an|katan|rin|loan|lent|borrow\w*|owes?|karz|ba+ki|pending|due|bach[aei]*|bachay[ae]|gir[aei]*|found|lost|kho|gum
  chahiye|chaiye|karn[aei]|den[aei]|bharn[aei]|len[aei]|dun?g[ai]|denge|deg[aei]|dedo|do|karung[ai]|padeg[aei]|lageg[aei]|lagenge|will|need|want\w*|should|must|price|rate|daam|keemat|costs?|sale|offer|discount|off|budget|limit|goal|target|save|saved|remind\w*|yaad|tomorrow|next
  ivvali|ivv?a+li|kavali|kat+a+li|repu|istha\w*|vachindi|vachayi|ledu|[a-z]+a?ledu|undi|venum|vendum|[a-z]+anum|irukku|illa|illai|vandhuchu|vanthuchu|varum|na+laikku|(?:pann|kudukk?|vaang|katt|pod)a?la`);
/** Something came: money, or what the money went for. */
const CAME = any(String.raw`a+y[aei]+|a+ ${DID}|aayenge`);
/** "Dene pade", had to be given: it went. */
const HAD_TO = /(?<![a-z])(?:den|bharn|karn|len)[aei] pad[aei]*(?![a-z])/;
const OTHER_DAY = any(String.raw`parso+n?|(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:day)?|som[vw]a+r|mangal[vw]a+r|budh[vw]a+r|guru[vw]a+r|shukr[vw]a+r|shukra[vw]a+r|shani[vw]a+r|ravi[vw]a+r|itwaar|last|pich+h?l[aei]|week|hafte|month|mahin[aei]|monna|va+ram|ma+sam|jan|feb|mar|apr|june?|july?|aug|sept?|oct|nov|dec`);
const YESTERDAY = list('yesterday kal ninna nethu nettu nethiku netru nethikku nethukku');
/** "Kabir ne": somebody else did it. "Maine" is the speaker. */
export const byAnother = (s: string | Word[]): boolean => (typeof s === 'string' ? wordsOf(s) : s).some((x, i, w) => x.low === 'ne' && i > 0 && !/^(?:mai+n?|me|mein|hum|ham)$/.test(w[i - 1].low));
/** With somebody, or for them: who paid is not said, so it is asked. */
const TOGETHER = any(String.raw`sa+th|ko+da|with|mere liye`);
/** "Papa ne mujhe 1000 diye", "appa enakku 300 kuduthar": it came. */
const GIVEN_ME = /(?<![a-z])(?:mujh?e|enak+u|na+ku)(?![a-z]).*(?<![a-z])(?:di[ay]?e|diy[ae]|k[uo]d[ue]t|i+c+h)|(?<![a-z])di[ay]?e mujhe/;
/** What money is handed over for, and the trades it is handed to. Who else it was given to may owe it: that is asked, because a name in Tamil letters, or typed small, looks like any word. */
const TRADE = any(String.raw`[vw]a+l[aei]|driver|guard|maid|bai|dhobi|malik|security|police\w*|purohit|archanai|dakshin[ae]?|nai|darzi|tailor|plumber|electrician|mechanic|carpenter|painter|doctor|dukaanda+r|dukanda+r|shop|shopkeeper|chemist|pujari|pandit|priest|barber|cook|watchman|sweeper|waiter|coolie|conductor|bhikhari|beggar|landlord|tution|tuition|teacher|akka+ ?kadai|kadai|karar|karan|karanga|vadiki|va+du|atani|ayana
  o?a+to|rick?sh?a+w?|bas|taksi|tiket+u?|din+[ae]r|lanch|kaph?i|ka+fi|ti|bil+u?|hotal|ri+cha+rj
  auto|cab|taxi|uber|ola|rapido|bus|train|metro|petrol|diesel|gas|cylinder|parking|toll|ticket|lunch|dinner|breakfast|tiffin|tea|chaa?i|vadai|bajji|coffee|snacks?|food|saapa+du|sapa+du|bhojanam|canteen|mess|hotel|biryani|juice|milk|doodh|paalu|pa+l|sabzi|vegetables|kaai|kura+galu|groceries|kirana|maligai|rent|kiraya|addhe|vadagai|vaadagai|bill|current|recharge|phone|mobile|internet|wifi|net|data|medicines?|dawai|mandulu|marundhu|marunthu|hospital|checkup|test|fees?|school|college|books?|xerox|print|stationery|haircut|salon|parlour|gym|movie|cinema|padam|film|dress|clothes|shoes|shopping|gift|temple|kovil|gudi|mandir|repair|service|laundry|flowers?|poolu|poo|tip|tips|donation`);
/** Something or somebody that money is known to go to: a shop, a trade, a ride. */
export const known = (what: string): boolean => wordsOf(what).some((w) => alone(TRADE, w));
/** The little word for "to", on its own, or grown onto a name: "Ravikku", "రవికి". Hindi says "ko" of somebody; Telugu "ki" and Tamil "ku" stand behind things as well. */
const TO = /^(?:ko|ku|kku|to|kitta)$/, GROWN = /[a-z]{2}(?:kku|kki)$/, WHEN = /^(?:subah|sham|shaam|raat|dopahar|kal|aaj|morning|evening|night)$/;
/** "Kiran ko", "கிரண் க்கு": money handed to somebody who is no trade. "ki" is "to" only beside a Telugu verb: in Hindi it is "of". */
export const toSomebody = (s: string | Word[]): boolean => {
  const all = typeof s === 'string' ? wordsOf(s) : s, telugu = all.some((x) => /^i+(?:c+h*)+[ae]/.test(x.low)), some = (w: string, x: Word) => !/\d/.test(w) && !WHEN.test(w) && !alone(TRADE, { ...x, low: w });
  return all.some((x, i) => { if (alone(TRADE, all[i - 1])) return false; const next = all[i + 1]?.low ?? ''; return ((TO.test(next) || (telugu && next === 'ki')) && some(x.low === 'ji' ? all[i - 1]?.low ?? 'ji' : x.low, x)) || ((GROWN.test(x.low) || (telugu && /[a-z]{3}ki$/.test(x.low))) && some(x.low.replace(/(?:u?kku|i?kki|ki)$/, ''), x)); });
};
/** Words that say nothing about what it went for. */
const SMALL = list(`aaj aj today abhi abi just now subah sham shaam raat ko dopahar morning evening night bhai yaar yar arre are oh ugh haha maine mene mainne main mai me mein men mei ne hum humne hamne ham apne apna apni mera meri mere my i we the a an sirf bas only total kul poora poore pura pure almost lagbhag kareeb karib approx about around phir fir se bhi hi to toh na hai hain the tha thi ho
  ka ke ki pe par per on for in at of ku kku lo la le kosam kosame daggara daggira meeda mida kaaga kaga ikku ikki inniki innaiku innaikku innikki innikku ivala ivvala ee eeroju iroju ivalla nenu naanu naan nan naa en ena oru oka konchem konjam da ra di ga tho`);
const thingIn = (w: Word[]) => w.filter((x) => x.low !== '|' && !SMALL.has(x.low) && !YESTERDAY.has(x.low));

/** Money that somebody says they spent. null: this is not plainly said, or not only that. */
export function spentOn(raw: string, usual = 'INR'): Act | null {
  if (/[?;]/.test(raw)) return null; const sum = oneSum(raw, usual); if (!sum || counts(sum)) return null;
  const { words, from, to } = sum, rest = [...words.slice(0, from), { own: '|', low: '|' }, ...words.slice(to)]; let line = rest.map((w) => w.low).join(' ').replace(/(?<![a-z])ma[jz]+a+ a+ ?gaya(?![a-z])/, (x) => x.split(' ').map(() => 'the').join(' '));
  const had = HAD_TO.test(line); if (had) line = line.replace(HAD_TO, 'diye diye').replace(CAME(), (x) => x.split(' ').map(() => 'the').join(' ')); else if (CAME().test(line.replace(/(?<![a-z])(?:le|de) a+y?[aei]+/, '').replace(/(?<![a-z])(?<!pais[ae] )a+y[aei]+(?= .*\| (?:diy?e|kharch|lag|paid|spent))/, ''))) return null;
  // "Samosa aur chai, 110 kharcha hua": two things for one sum. After the sum, "and" begins another thing.
  if (ELSE().test(line.replace(/(?<= )(?:aur|and)(?= .*\|)|(?<![a-z])karne(?= k[aei] )/g, 'the')) || OTHER_DAY().test(line) || (byAnother(words) && !/(?<![a-z])mujh?se(?![a-z])/.test(line)) || TOGETHER().test(line) || GIVEN_ME.test(line)) return null;
  const went = WENT().exec(line) ?? GOT().exec(line) ?? DONE.exec(line); if (!went || (ENGLISH.test(went[0]) && !OURS().test(line)) || (HANDED.test(went[0]) && toSomebody(words))) return null;
  // What is left when the sum, the word for spending and the small words are taken out is what it went for.
  const before = line.slice(0, went.index).split(' ').filter(Boolean).length, long = went[0].split(' ').length, low = line.split(' '), left = rest.map((w, i) => ({ own: w.own, low: low[i] })).filter((_, i) => i < before || i >= before + long), what = thingIn(left); if (what.length > 5) return null;
  return act('spend', { what: what.map((w) => w.own).join(' '), amount: sum.said, day: left.some((w) => YESTERDAY.has(w.low)) ? 'yesterday' : 'today' });
}

/** The one number in a sentence that nobody could read, where it could well be money the person spent: it is worth a question. Not where it is an hour, a date, a dose, a count or a reading, is owed or came in, or stands beside a code or a card. */
export function maybeSpent(raw: string, usual = 'INR'): { said: string; minor: number; what: string; yesterday: boolean } | undefined {
  if (/[?;:/%°]/.test(raw.replace(/\/-/g, '')) || sealed(raw).length || speaks(raw) || /\d (?:a|an|per) [a-z]/i.test(raw)) return undefined; const sum = oneSum(raw, usual); if (!sum || counts(sum) || sum.minor > 10_000_000 || (sum.bare && (sum.minor < 1000 || /^(?:19|20)\d\d$/.test(sum.said)))) return undefined;
  const { words, from, to } = sum, line = words.map((w) => w.low).join(' '); if (alone(CAME, words[to]) && !/bill/.test(line)) return undefined;                  // "88 aaye": marks, or money that came
  if (ELSE().test(line.replace(HAD_TO, '').replace(/(?<=(?:bill|biyyam).*)vachindi(?![a-z])|(?<=bill.*)vandhuchu(?![a-z])/, '')) || OTHER_DAY().test(line) || byAnother(words) || GIVEN_ME.test(line)) return undefined;
  return { said: words.slice(from, to).map((w) => w.own).join(' '), minor: sum.minor, what: thingIn([...words.slice(0, from), ...words.slice(to)]).map((w) => w.own).join(' '), yesterday: words.some((w) => YESTERDAY.has(w.low)) };
}
