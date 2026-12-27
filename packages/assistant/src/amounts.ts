// Turns the words of an amount into whole smallest units. No model does this sum.
// "1.2 lakh", "1,20,000", "18k", "2 x 350", "840/2", "dhai hazaar", "paune do sau", "45 euros", "KSh 4,500", "12,50 €"
import { latin, latinOf } from '@vidura/core';
import type { Measure, Money } from './acts.ts';
import { HINDI } from './digits.ts';
import { digitWord, isWorth, joined, needWhole, NoTable, readIn, tens, wordsIn, worth } from './numbers.ts';
import { plainForm } from './plain.ts';
import { ascii, spelled } from './sealed.ts';
import { everyday } from './tongues.ts';

const UNIT: Record<string, number> = { sau: 100, hundred: 100, k: 1e3, hazaar: 1e3, hazar: 1e3, hajar: 1e3, hajaar: 1e3, thousand: 1e3, elfu: 1e3, mil: 1e3, ribu: 1e3, rb: 1e3, tausend: 1e3, mila: 1e3, duizend: 1e3, tusen: 1e3, bin: 1e3, laki: 1e5, juta: 1e6, jt: 1e6, hundert: 100, honderd: 100, ratus: 100,  lakh: 1e5, lac: 1e5, lakhs: 1e5, l: 1e5, crore: 1e7, crores: 1e7, cr: 1e7, m: 1e6, mn: 1e6, million: 1e6 };
/** These are thousands in one place and everyday words in another: "500 mila" is Hindi for "got 500", and "bin" is without. They count only with the money of their own country. */
const ONLY_WITH: Record<string, string> = { mila: 'EUR CHF', bin: 'TRY', laki: 'KES TZS UGX' };
/** The only units that mean something with no number before them: "sau rupaye". "Mil gaye" is not a thousand. */
const ALONE = new Set('sau hundred hazaar hazar hajar hajaar thousand lakh lac crore'.split(' '));
const NUM: Record<string, number> = {
  ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, che: 6, saat: 7, aath: 8, nau: 9, das: 10, gyarah: 11, barah: 12, pandrah: 15, bees: 20, pachees: 25, pachchees: 25, tees: 30, chalis: 40, chaalis: 40, pachas: 50, pachaas: 50, sattar: 70, assi: 80, nabbe: 90,
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
/** Hindi in its own letters, 0 to 99. Each is turned into a word of ours before anything is read, because in Latin letters "साठ" and "साथ" are one. */
const bare = (w: string) => w.normalize('NFD').replace(/[\u093c\u200c\u200d]/g, '').replace(/ँ/g, 'ं'), DEVA = new Map(HINDI.split(' ').flatMap((ws, n) => ws.split('/').map((w) => [bare(w), `~${n}`] as const)));
for (const k of DEVA.values()) NUM[k] = +k.slice(1);
/** Hindi says "half more", "a quarter more" and "a quarter less" before the number they change. */
const SHIFT: Record<string, number> = { sadhe: 0.5, saadhe: 0.5, sarhe: 0.5, sava: 0.25, sawa: 0.25, savaa: 0.25, paune: -0.25, pone: -0.25, paun: -0.25 };
const HALVES: Record<string, number> = { dhai: 2.5, dhaai: 2.5, adhai: 2.5, dedh: 1.5, derh: 1.5 };

/** What a sign or a word can stand for. `family`: it is the person's own currency when that is one of these.
 *  `ask`: no country leads, so for anybody else it is asked and never guessed. With no `ask` it means the first: "dollars" said in Delhi are American, and stand on the row to be seen. */
const SIGNS: { re: RegExp; is: string; family?: string; ask?: string }[] = [
  { re: /r\$|\breais\b|\breal\b|\bbrl\b/, is: 'BRL' }, { re: /₹|\binr\b/, is: 'INR' },
  { re: /\brs\b\.?|\brupees?\b|\brupaye?\b|\brupiya\b/, is: 'INR', family: 'INR PKR LKR NPR MUR SCR', ask: 'INR PKR LKR' },
  { re: /(?<!\p{L})(?:rupa+y[ai]*(?:lu|la)?|ruba+i|రూపాయ\p{L}*\p{M}*|రూపాయలు|ரூபா\p{L}*\p{M}*|ரூபாய்)(?![\p{L}\p{M}])/u, is: 'INR', family: 'INR LKR' },
  { re: /\bbucks?\b/, is: 'USD', family: 'USD CAD AUD NZD SGD HKD INR PKR ZAR', ask: 'USD CAD AUD' },
  { re: /€|\beuros?\b|\beur\b/, is: 'EUR' }, { re: /£|\bquid\b|\bgbp\b/, is: 'GBP' }, { re: /\bpounds?\b/, is: 'GBP', family: 'GBP EGP' },
  { re: /\bksh\b\.?|\bkes\b|\bbob\b/, is: 'KES' }, { re: /\bshillings?\b/, is: 'KES', family: 'KES TZS UGX', ask: 'KES TZS UGX' },
  { re: /\bkr\b\.?|\bkroner?\b|\bkronor\b|\bkrona\b/, is: 'NOK', family: 'NOK SEK DKK ISK', ask: 'NOK SEK DKK' },
  { re: /\baed\b/, is: 'AED' }, { re: /\bdirhams?\b|\bdhs?\b/, is: 'AED', family: 'AED MAD', ask: 'AED MAD' }, { re: /\byen\b|\bjpy\b/, is: 'JPY' }, { re: /¥/, is: 'JPY', family: 'JPY CNY' },
  { re: /zł|\bzlot\p{L}*/u, is: 'PLN' }, { re: /₱/, is: 'PHP' }, { re: /₦|\bnaira\b/, is: 'NGN' },
  { re: /\bpesos?\b/, is: 'MXN', family: 'MXN ARS CLP COP UYU DOP PHP', ask: 'MXN ARS COP PHP' }, { re: /\bfrancs?\b|\bfranken\b/, is: 'CHF', family: 'CHF XOF XAF RWF', ask: 'CHF XOF' },
  { re: /\$|\bdollars?\b/, is: 'USD', family: 'USD CAD AUD SGD NZD HKD MXN ARS CLP COP' }, { re: /\busd\b/, is: 'USD' },
];
const CODE = /\b(inr|eur|gbp|usd|kes|brl|aed|jpy|nok|sek|dkk|isk|cad|aud|sgd|nzd|chf|pkr|lkr|npr|bdt|ngn|zar|tzs|ugx|mxn|kwd|bhd|omr|qar|sar|pln|php)$/;
/** How many decimals a currency has. From ISO 4217, pinned here because Intl gives display habits, not the standard (R5). */
const NONE = new Set('BIF CLP DJF GNF ISK JPY KMF KRW PYG RWF UGX UYI VND VUV XAF XOF XPF'.split(' ')), THREE = new Set('BHD IQD JOD KWD LYD OMR TND'.split(' '));
export const decimals = (currency: string): number => (NONE.has(currency) ? 0 : THREE.has(currency) ? 3 : 2);
/** Where 1.200 is twelve hundred. */
const DOTS = new Set('EUR BRL DKK NOK SEK ISK IDR VND ARS CLP COP TRY PLN CZK HUF'.split(' '));

/** Digits of any Indian script as 0 to 9, and Devanagari number words in Latin letters. */
const plain = (s: string): string => latin(s.replace(/[\u0900-\u0963\u0970-\u097f\u200c\u200d]+/g, (w) => DEVA.get(bare(w)) ?? w).replace(/[\u0966-\u096f\u09e6-\u09ef\u0a66-\u0a6f\u0ae6-\u0aef\u0be6-\u0bef\u0c66-\u0c6f\u0ce6-\u0cef\u0d66-\u0d6f]/g, (c) => String((c.codePointAt(0)! - 6) & 15))).toLowerCase();

/** `among`: the word names no country and the person's own money is none of these. Then `minor` and `currency` are only a stand-in, and the person is asked. */
export type Parsed = Money & { among?: Money[] };
export function parseAmount(raw: string, usual = 'INR'): Parsed | null {
  needWhole(String(raw));
  let s = plain(closed(String(raw))).replace(/\b(about|around|roughly|approx|or so|only|total|almost|nearly|cash|lagbhag|karib)\b\.?/g, ' ').trim(), currency = usual, ask: string[] | undefined;
  if (!s) return null;
  for (const { re, is, family, ask: from } of SIGNS) if (re.test(s)) { const own = family?.split(' ').includes(usual); currency = own ? usual : is; ask = own ? undefined : from?.split(' '); s = s.replace(re, ' ').trim(); break; }
  const code = s.match(CODE); if (code) { ask = undefined; currency = code[1].toUpperCase(); s = s.replace(CODE, ' ').trim(); }
  const op = s.match(/^(.+?)\s*([×*/]|(?<=\d\s?)x(?=\s?\d)|(?<=\s)x(?=\s))\s*(.+)$/);                             // the x in "sixteen" multiplies nothing
  let v: number | null;
  if (op) {
    const a = number(op[1], currency), b = number(op[3], currency);
    if (a === null || b === null || (op[2] === '/' && b === 0)) return null;
    v = op[2] === '/' ? a / b : a * b;
  } else v = number(s, currency) ?? worth(s)?.n ?? null;
  const of = (c: string) => (v === null ? 0 : Math.round(v * 10 ** decimals(c))), minor = of(currency);
  return v === null || !Number.isSafeInteger(minor) ? null : { minor, currency, ...(ask ? { among: ask.map((c) => ({ minor: of(c), currency: c })) } : {}) };
}

/** One written figure: thousands marks out, decimal comma to a point. */
function figure(t: string, currency: string): string {
  if (DOTS.has(currency) && /^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(t)) return t.replace(/\./g, '').replace(',', '.');
  if (/^\d+,\d{1,2}$/.test(t)) return t.replace(',', '.');
  return t.replace(/(\d),(?=\d)/g, '$1');
}
function number(s: string, currency: string): number | null {
  let total = 0, cur: number | null = null, shift = 0, scaled = false; const each = s.replace(/(\d)([a-z])/g, '$1 $2').split(/[\s-]+/).filter(Boolean);
  for (const [i, w] of each.entries()) {
    if (w === 'and' && scaled && cur === null && each[i + 1] in NUM) continue;                     // "one hundred and eighty"
    const t = figure(w, currency);
    if (/^\d+(\.\d+)?$/.test(t)) { if (cur !== null) return null; cur = +t; }
    else if (t in NUM) cur = cur !== null && cur >= 20 && cur % 10 === 0 && NUM[t] < 10 ? cur + NUM[t] : cur === null ? NUM[t] : Number.NaN;
    else if (t in HALVES) cur = HALVES[t];
    else if (t in SHIFT) shift = SHIFT[t];
    else if (t in UNIT && (!Object.hasOwn(ONLY_WITH, t) || ONLY_WITH[t].split(' ').includes(currency)) && (cur !== null || ALONE.has(t))) { total += ((cur ?? 1) + shift) * UNIT[t]; cur = null; shift = 0; scaled = true; }
    // "Ek hajar donshe", "teenso": the hundreds joined to their number.
    else if (t.length > 3 && cur === null && !shift && joined(t)) { total += joined(t); scaled = true; }
    else return null;                                              // anything unknown: refuse, never guess
  }
  if (cur !== null) total += cur + shift; else if (!scaled) return null;
  return Number.isFinite(total) ? total : null;
}

/** "7 240 kr": a gap for thousands, as Sweden, France and Poland write it. Only beside a word for money: "bus 7 240" is two numbers. */
const COINS = String.raw`(?:kr\b|kronor|kroner|kronen|sek|nok|dkk|€|euros?|eur|zł|zlot\p{L}*|₽|руб\p{L}*|kč|korun\p{L}*|ft|lei|francs?|chf|usd|\$|£)`;
const GAPS = new RegExp(String.raw`(?<![\d.,])\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?=(?:,\d{1,2})?[ \u00a0\u202f]?${COINS})|(?<=(?:€|£|\$|kr\.?|rp|zł)[ \u00a0]?)\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?!\d)`, 'giu');
/** "500 mil gaye" is Hindi for "got 500", and no half a million. */
const GOT = /(?<!\p{L})mil(?=\s+(?:ga|gy|chuk|rah|ja|jaa|sak|k(?:ar|e)?(?!\p{L})|na(?!\p{L})|nahi|liy|gae))/giu;
const closed = (s: string): string => s.replace(GOT, 'milgaya').replace(GAPS, (m) => m.replace(/\D/g, ''));
/** What stands before "sau" or "hundred" and is no number, though it is one in some language far away. */
const LINK = new Set('pe par ke ka ki ko se ne me mein aur bhi hi to ya yaar the a an of for in on at and or paid pay spent gave got cost costs diye diya liye lage kal aaj'.split(' '));
/** Read by the tables of numbers.ts, in a language of India, and by nothing else. */
const byWorth = (phrase: string, currency: string): boolean => number(phrase, currency) === null && Boolean(worth(phrase)?.indian);
const list = (s: string) => new Set(s.trim().split(/\s+/));
const latinish = (w: string): string => latinOf(w).toLowerCase();
/** What stands beside a sum in the languages of India and is no number: what was done with the money, and what money is called. */
const BESIDE = new Set(`dile dila dili ghetle zale lagle milale bhade kharch rupaye rupay rupees rupya taka dilam diyechi dilo peyechi khoroch aapya apya didha lidha thaya malya ditte dite lage laye mile kotte kotti kodutte bantu sikkitu koduthu kitti ichanu icchanu ichesanu kattanu vachindi ayyindi kuduthen kudutten vandhuchu aachu pannen kosam ku ki
  दिले दिला दिली घेतले झाले लागले मिळाले भाडे खर्च रुपये रुपया दिए दिया दिये लगे मिले दिइयो টাকা দিলাম দিয়েছি দিলো পেয়েছি লাগলো খরচ ভাড়া આપ્યા દીધા લીધા થયા મળ્યા રૂપિયા ભાડું ખર્ચ ਦਿੱਤੇ ਲੱਗੇ ਮਿਲੇ ਰੁਪਏ ਕਿਰਾਇਆ روپے دیے دیا لگے ملے کرایہ ଦେଲି ଟଙ୍କା ಕೊಟ್ಟೆ ರೂಪಾಯಿ ಬಂತು ಬಾಡಿಗೆ ಖರ್ಚು കൊടുത്തു രൂപ കിട്ടി വാടക ఇచ్చాను ఇచ్చా కట్టాను వచ్చింది అయ్యింది రూపాయలు குடுத்தேன் கொடுத்தேன் ரூபாய் ஆச்சு வந்துச்சு வாடகை`.split(/\s+/).map((w) => latinish(w)));
/** "A hundred", "a thousand" in one word. No number stands before these. */
const ONE_OF = list('veyyi vanda noota nuta noru nooru noothi nootri shambhar eksho వెయ్యి వంద నూట నూరు நூறு நூத்தி நூற்று शंभर একশো');
/** One letter wrong, missing, too many or two in the wrong order counts as one. */
function apart(a: string, b: string, most: number): boolean {
  if (Math.abs(a.length - b.length) > most) return false; let two: number[] = [], one = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const now = [i]; for (let j = 1; j <= b.length; j++) now[j] = Math.min(one[j] + 1, now[j - 1] + 1, one[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1), i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] ? two[j - 2] + 1 : 99); two = one; one = now; }
  return one[b.length] <= most;
}
/** Without its accents. Plain letters have none and pass as they are: the whole table goes through here beside each number, and a page of "at 1 at 1" took five times as long. */
const unmarked = (w: string) => (/^[a-z]*$/i.test(w) ? w : w.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC'));
/** The words that join two parts of a number. */
/** Words that may stand around the figure within one sum: "about 500", "500 or so". The same ones that `parseAmount` takes out. */
const AROUND = /\b(?:about|around|roughly|approx|or|so|only|total|almost|nearly|cash|lagbhag|karib)\b/;
const JOINS = /^(?:and|y|e|et|aur)$/;
/** Small words that stand before a sum as a matter of course, and behind one. */
const SMALL: Record<string, Set<string>> = {
  en: list('the save spend for from to on or of the our your in at a an i we he she they you me and by with as is it so no all only'), hi: list('de di dena dega dun lo le pe par ke ka ki ko se ne me mein aur bhi hi to ya yaar kal aaj ye wo woh kya jo ek'),
  es: list('no los las de del en un una unos unas por para con son a al el la lo se me te le les y o que mis sus es'), pt: list('os as no na nos nas um uma uns umas de do da dos das em por para com e o a ao se me te que'),
  fr: list('les des du de en un une la le l à au aux son sa ses mon ma mes pour par sur avec et on est ce ces ou où il se que y'),
};
/** Usual words of each language that are one letter from a number word: "for" and four, "mi" and mil. Beside a sum they say nothing. Before one, or behind "and", or between two numbers that would be one sum with the number word in their place, they do. */
const USUAL: Record<string, Set<string>> = {
  hi: list(`tea do dono din dil dal dam das bas bus sab aab sath saath sat ath hath haath nahi naya naye tab teen tel ten bes bhai char chai chor car paas pass pas panch pani lag lage laga lakh la laya karo kar kaar chalo so sone sona sun seb`),
  en: list(`on once done gone none one ones bone cone tone zone lone phone or ore to too twos who the then them there these tree trees threw for four our hour hours your pour tour sour flour foul from fire five fives file fine find give live drive dive hive wife life like fix mix six sit sir sin sip sic sick tax seven sever event eight eighth eighths height weight might light right night fight sight tight nine mine line fine dine wine vine pine nice knife tin tan ton tons tea tee ten tent tents teen teens den hen men pen pens yen then en tell test text next went eleventh twelfth fifth sixth seventh ninth tenth thirsty party forth fort forts mighty nifty hundreds thousands hundredth thousandth hire core score an any ad add aid end hand band land sand and rent cent cents dinner lent sent lunch cab a i in is it as at us up by my me we he so no go do of off out new now not net tip tips toy top tap lack laugh lac mill mall mail mails mile miles million bin ban bun sum son sun pan`),
  es: list(`no uso uñas unos unas unido una junto nada luna cuna uva usa das dos des dios los nos os más mes doy voy son sin res tren tras tres tos tarde cuadro cuarto circo seis sets ses ser siente siete ocio ochos nueva nuevo nieve nueve mueve onda hoce doce dulce dice dicen dije dose trece crece trace truco quinta quinto viene vente vientre renta cien bien cine cita cena cenas cerca cientos cierto cuento siento viento mi mí mía mis mil mal miel mili fin fue gas gasté por para con del el la las lo un en al a de que se su sus y ya pan día días euros pesos eur mitad mito vil mio`),
  pt: list(`no na nos nas um uma uns umas num numa um dos das de do da dias dia dois pois mais mas mês três tres trem trás traz tarde cinto circo seis sais sei ser sem set sede oito noite nove novo nova neve move onde ontem doce doze dose dez diz fez vez des desde meu minha mil mal mel mim cem sem com bem tem cento cinto conto quando quanto quatro quadro quarto quinta quinto vinte vento venda viagem trinta tinta por para o a os as e é ao à em pão luz euros reais eur`),
  fr: list(`un une on en au eu nu nos nous vous ou où du de des deux ceux doux eux feu feux jeu jeudi peux veux yeux trois trop mois rois très trous quarte quart quarts cinq cinéma six si sic sit dit dis dix soir sept ses set sent sert sept huit huis nuit suit cuit fruit neuf neufs neuve veuf oeuf onze onde douze douce doute quinze quinte quinzaine seize seine vingts vint vent vente rente rentre trente tente cent cents ce ces cet cette sent dent lent vent gens mille milles ville villes fille filles famille elle le la les l à a et est pour par pas pain vin avec sur sans son sa mes mon ma euros euro eur loyer hier bus thé`),
};
/** What a word next to a sum may have been meant as: a number word one letter lost, wrong, too many or changed with its neighbour. In a long word two. Or it begins with one: "quatrecent" is "quatre cent". `close`: one letter, and nothing else. */
function slipOf(w0: string, table: string[], close = false): string[] {
  const w = unmarked(w0); if (!/^[\p{L}\p{M}]+$/u.test(w)) return []; const near = (x: string) => table.filter((v0) => { const v = unmarked(v0); return v !== x && v.length > (close ? 0 : 1) && apart(x, v, !close && x.length > 6 && v.length > 6 ? 2 : 1); });
  const whole = near(w); if (close || w.length < 5) return whole;
  return [...whole, ...table.filter((v) => v.length > 2 && w.length > v.length + 1 && w.startsWith(v)).flatMap((v) => { const end = w.slice(v.length), two = table.includes(end) ? [`${v} ${end}`] : near(end).map((x) => `${v} ${x}`); return two.length || v.length < 4 ? two : [v]; })];
}
const ENGLISH = Object.keys(NUM).slice(Object.keys(NUM).indexOf('one')).filter((x) => /^[a-z]+$/.test(x)), UNITS = Object.keys(UNIT).filter((x) => /^[a-z]{2,}$/.test(x)), EN = [...ENGLISH, ...UNITS, 'and'], HI = [...Object.keys(NUM).filter((x) => /^[a-z]+$/.test(x) && !ENGLISH.includes(x)), ...UNITS, ...Object.keys(HALVES), ...Object.keys(SHIFT)], BIG = Object.keys(UNIT).filter((x) => /^[a-z]{5,}$/.test(x));
/** Every sum in a sentence, and what may have been meant by those that a word nobody knows has cut in two. */
function scan(text: string, usual: string): { sums: (Parsed & { sure: boolean; text: string })[]; cuts: { could: Set<number>; big: boolean }[] } {
  needWhole(text);
  // A sentence that ends parts two numbers: "2,000. chhe aur bachi hain" is not 2,006.
  // So does a comma before a figure: "3 mil, 7 más" is not 3,007. "One thousand, two hundred", all in words, stays one.
  const whole = plain(closed(text)).replace(/(?<=\d)[.,;](?=\s)|[,;](?=\s+\d)/g, ' ; ').replace(/[?!:"“”()|]|[.,](?=\s|$)/g, ' ').split(/\s+/).filter(Boolean), w: string[] = [], tied: boolean[] = [];
  // A word with a hyphen is looked at in its pieces: "sixante-quatorze".
  for (const x of whole) (/\d/.test(x) ? [x] : x.split(/(?<=[\p{L}\p{M}])[-\u2010\u2011]+(?=\p{L})/u)).forEach((y, k) => { w.push(y); tied.push(k > 0); });
  const said = (from: number, to: number) => w.slice(from, to).reduce((s, x, k) => (k ? `${s}${tied[from + k] ? '-' : ' '}${x}` : x), ''), inNumber = (x: string | undefined) => x !== undefined && (/\d/.test(x) || x in NUM || x in UNIT || x in HALVES || x in SHIFT || isWorth(x)), out: Parts['sums'] = [], cuts: ReturnType<typeof scan>['cuts'] = [];
  // No number has the same word twice in a row, or two figures side by side. Without this, a page of "one one one" is looked at twenty times over.
  const runs = (from: number) => { let k = from; while (k < w.length && k < from + 24 && !(k > from && (w[k] === w[k - 1] || (/\d/.test(w[k]) && /\d/.test(w[k - 1])))) && (inNumber(w[k]) || (JOINS.test(w[k]) && inNumber(w[k + 1])))) k++; return k; };
  /** A number of more than six words has a hundred or a thousand in it. */
  const reach = (i: number) => { const n = Math.min(20, runs(i) - i + 1); return n > 6 && w.slice(i, i + n).some((x) => (x in UNIT && UNIT[x] >= 100) || worth(x)?.scaled) ? n : 6; };
  // Can this word stand in a sum at all? Asked once for a word, because a page of other words would try six lengths at each of them.
  const asked = new Map<string, boolean>(), fits = (x: string) => { let is = asked.get(x); if (is === undefined) { is = /[\d×*/]/.test(x) || x === 'x' || inNumber(x) || JOINS.test(x) || AROUND.test(x) || CODE.test(x) || SIGNS.some(({ re }) => re.test(x)); asked.set(x, is); } return is; };
  /** The number words of a language, and what a word may be a slip of in it: asked once each. */
  const tables = new Map<string, string[]>(), tableOf = (l: string) => { let t = tables.get(l); if (!t) { t = l === 'units' ? BIG : l === 'en' ? EN : l === 'hi' ? HI : wordsIn(l); tables.set(l, t); } return t; };
  const slipped = new Map<string, string[]>(), slips = (l: string, x: string, close: boolean) => { const k = `${l} ${close ? 1 : 0} ${x}`; let is = slipped.get(k); if (!is) { is = slipOf(x, tableOf(l), close); slipped.set(k, is); } return is; };
  /** What was no sum the last time is none now. */
  const none = new Set<string>();
  const afarWord = new Map<string, boolean>(), only = (x: string) => { let is = afarWord.get(x); if (is === undefined) { is = !(x in NUM || x in UNIT || x in HALVES || x in SHIFT) && !JOINS.test(x) && isWorth(x) && !joined(x) && !AROUND.test(x) && !CODE.test(x) && !SIGNS.some(({ re }) => re.test(x)); afarWord.set(x, is); } return is; };
  const fitting = (i: number) => { const most = Math.min(reach(i), w.length - i); let n = 0, figures = false, open = false, afar = false;
    // Never one sum: two figures with no hundred, thousand or sign between them, and a figure beside a word that only the tables of numbers.ts know ("at 1", and "at" is eight somewhere).
    for (; n < most && fits(w[i + n]); n++) { const x = w[i + n], figure = /\d/.test(x); if (figure ? open || afar : figures && only(x)) break; if (figure) { figures = open = !/[×*/]/.test(x) ; } else if (x in UNIT || x === 'x' || /[×*/]/.test(x)) open = false; else if (only(x)) afar = true; }
    return n; };
  for (let i = 0; i < w.length; i++) for (let n = fitting(i); n > 0; n--) {
    const phrase = said(i, i + n); if (none.has(phrase)) continue; const a = parseAmount(phrase, usual); if (!a) none.add(phrase);
    if (a) {
      // "Aaru sau", "do sau aravai": a word for a number that cannot be read here, beside one that can. Then nobody knows the sum, least of all as the smaller half of it. It is asked for.
      const before = w[i - 1] ?? ';', after = w[i + n] ?? ';', strange = (x: string) => x !== ';' && !everyday(x) && !(x in UNIT);
      if ((ALONE.has(w[i]) && !LINK.has(before) && !(before in UNIT) && digitWord(before)) || (!/^[\d.,]+$/.test(phrase) && !(after in NUM) && after.length > 3 && !LINK.has(after) && !(after in UNIT) && digitWord(after))) { i += n - 1; break; }
      const cut = cutAt(i, i + n); if (cut) { cuts.push({ could: cut.could, big: a.minor >= 100 * 10 ** decimals(a.currency) }); i = Math.max(cut.to, runs(cut.to)) - 1; break; }
      if (ALONE.has(w[i]) && strange(before) && /\p{L}/u.test(before)) { out.push({ ...a, text: phrase, sure: false }); i += n - 1; break; }   // "umpteen hundred", "chai sau": believed only when the reader says so too
      out.push({ ...a, text: phrase, sure: /\d/.test(phrase) || w.slice(i, i + n).some((x) => ALONE.has(x)) || (n > 1 && w.slice(i, i + n).some((_, k, all) => worth(all.slice(0, k + 1).join(' '))?.scaled)) }); i += n - 1; break; }
  }
  return { sums: out, cuts };

  /**
   * "Dos mil trecientos", "tres mi trescientos", "forty fiv", "এক হাজার দুশো": a word nobody knows touches a sum in words. Half a sum is no sum, whatever the reader says, and it is asked for.
   * The question is always whether it would be one sum with a number word in the place of that word, so "two hundred for two shirts" stays two hundred.
   */
  function cutAt(from: number, to: number): { to: number; could: Set<number> } | undefined {
    const mine = w.slice(from, to), words = mine.some((x) => /\p{L}/u.test(x) && inNumber(x)), phrase = said(from, to), could = new Set<number>(); if (!words && !mine.some((x) => /\d/.test(x))) return undefined;
    if (words && byWorth(phrase, usual)) {
      // A language of India joins a number into one word, and not every such word is in the table: there any unknown word cuts it.
      const odd = (x: string | undefined) => x !== undefined && x !== ';' && !everyday(x) && !(x in UNIT) && !LINK.has(x) && !BESIDE.has(latinish(x)) && /\p{L}/u.test(x), big = mine.some((x) => (x in UNIT && UNIT[x] >= 100) || worth(x)?.scaled);
      // Behind it any such word. Before it only where the number of a hundred or a thousand is missing, or where the word looks like a slip of one: "rickshaw two thousand" is two thousand.
      const bare = !ONE_OF.has(mine[0]) && (mine[0] in UNIT || Boolean(worth(mine[0])?.scaled)), like = (x: string) => readIn(phrase).flatMap((l) => slips(l, x, false)), figure = (x: string[]) => parseAmount(x.join(' '), usual)?.minor; let slip = false;
      if (odd(w[from - 1])) for (const c of like(w[from - 1])) { const v = figure([c, ...mine]); if (v !== undefined) { could.add(v); slip = true; } }
      const behind = odd(w[to]), end = behind ? runs(to + 1) : to; if (behind) for (const c of like(w[to])) for (let e = end; e > to; e--) { const v = figure([...mine, c, ...w.slice(to + 1, e)]); if (v !== undefined) { could.add(v); slip = true; break; } }
      return slip || (big && (behind || (bare && odd(w[from - 1])))) ? { to: end, could } : undefined;
    }
    // Which languages can it be? Those whose tables read it, and English with Hindi in Latin letters where our own list does.
    const langs = !words ? ['units'] : [...(number(phrase, usual) !== null ? ['en', 'hi'].filter((l) => mine.every((x) => !(x in NUM) || (l === 'en' ? EN : HI).includes(x) || x.startsWith('~'))) : []), ...readIn(phrase).filter((l) => USUAL[l])], sum = (...x: string[][]) => parseAmount(x.flat().join(' '), usual)?.minor; let end = -1;
    // Hindi and Marathi or Gujarati alike, "ek hajar": a word that ends as their joined hundreds do, and is none that is known, cuts it as it would there.
    if (words && mine.some((x) => (x in UNIT && UNIT[x] >= 1000)) && /^\p{L}{2,}(?:sh[eo]|so|sau|शे|সো)$/u.test(w[to] ?? '') && !inNumber(w[to])) end = runs(to + 1);
    for (const l of langs) {
      const table = tableOf(l), own = new Set(table), tongues = l === 'units' ? ['en', 'hi'] : langs, small = (x: string) => tongues.some((t) => SMALL[t].has(x)), quiet = (x: string) => x.length < 2 || small(x) || tongues.some((t) => USUAL[t].has(x)) || BESIDE.has(x), known = (x: string | undefined) => x === undefined || x === ';' || /\d/.test(x) || x.startsWith('~') || own.has(x) || SIGNS.some(({ re }) => { const y = unmarked(x); return re.exec(y)?.[0].length === y.length; });
      // Behind it, or between it and the rest.
      for (const at of JOINS.test(w[to] ?? '') ? [to, to + 1] : [to]) {
        const x = w[at]; if (x === undefined || (JOINS.test(x) ? at + 1 in w : known(x))) continue;
        const left = w.slice(from, at), rest = runs(at + 1), tie = tied[at] || (tied[at + 1] && inNumber(w[at + 1])), usualWord = !tie && (at > to ? x.length < 2 || small(x) : quiet(x));
        if (tie && l !== 'units') end = Math.max(end, rest);
        for (let e = Math.min(rest, at + 12); e > at; e--) {
          const right = w.slice(at + 1, e), more = right.some((y) => /\p{L}/u.test(y) && !JOINS.test(y));
          if (more && !usualWord && !JOINS.test(x) && sum(left, right) !== undefined && l !== 'units') end = Math.max(end, rest);
          let got = false; if (more || !usualWord) for (const c of slips(l, x, usualWord)) { const v = sum(left, [c], right); if (v !== undefined && !(more && right.length && JOINS.test(right[0]) && c === right[0])) { could.add(v); end = Math.max(end, rest); got = true; } }
          if (got) break;
        }
      }
      // Before it.
      const at = JOINS.test(w[from - 1] ?? '') ? from - 2 : from - 1, x = w[at]; if (l === 'units' || known(x) || (!tied[at + 1] && (x.length < 2 || small(x)))) continue;
      if (tied[at + 1]) end = Math.max(end, to);
      for (const c of slips(l, x, false)) { const v = sum([c], w.slice(at + 1, to)); if (v !== undefined) { could.add(v); end = Math.max(end, to); } }
    }
    return end < 0 ? undefined : { to: end, could };
  }
}
type Parts = ReturnType<typeof scan>;
/** Every amount in a sentence. Always the longest phrase: "paune do sau" is 175, and never also "do sau", 200. One that is cut in two is not among them.
 *  `sure` is false for a lone number word, because "do" is also "give" and "one" is also "that one". */
export const amountsIn = (text: string, usual = 'INR'): Parts['sums'] => scan(text, usual).sums;
/** Has such a word cut a sum of a hundred or more? For the count of needless questions (evals/heard/slips.mjs). */
export const cutsIn = (text: string, usual = 'INR'): boolean => scan(text, usual).cuts.some((c) => c.big);
/** What a sum with a slip in it may have been, in smallest units: "dos mil trecientos" is 2,300. It is offered, and never filed by itself. */
export function meantBy(text: string, usual = 'INR'): Money[] {
  const could = [...new Set(scan(text, usual).cuts.flatMap((c) => [...c.could]))]; if (!could.length) return [];
  // The money that the sentence names, wherever in it. Where that leaves open which one, nothing is offered.
  const low = plain(text), named = SIGNS.map(({ re }) => re.exec(low)?.[0]).find(Boolean) ?? low.split(/\s+/).find((x) => new RegExp(`^${CODE.source}`).test(x)), as = named ? parseAmount(`1 ${named}`, usual) : undefined; if (named && (!as || as.among)) return [];
  const currency = as?.currency ?? usual; return could.map((n) => ({ minor: Math.round(n * 10 ** (decimals(currency) - decimals(usual))), currency }));
}

const SCALE: [RegExp, NonNullable<Measure['unit']>, number][] = [
  [/^(?:kgs?|kilos?)$/, 'g', 1000], [/^(?:g|grams?)$/, 'g', 1], [/^(?:lbs?|pounds)$/, 'g', 453.592],
  [/^(?:kms?|k)$/, 'm', 1000], [/^(?:m|met(?:er|re)s?)$/, 'm', 1], [/^miles?$/, 'm', 1609.344],
  [/^(?:h|hrs?|hours?|ghante?)$/, 'min', 60], [/^(?:mins?|minutes?)$/, 'min', 1],
];
/** "Fifteen units", "sixty four point two", "do goli": the number that was said, as a figure. */
function figured(s: string): string {
  if (/^\d/.test(s)) return s; const w = s.split(/\s+/);
  for (let n = Math.min(5, w.length); n > 0; n--) { const v = number(w.slice(0, n).join(' '), 'INR'); if (v === null) continue; const rest = w.slice(n); if (rest[0] in NUM || /^(?:over|by|upon|and)$/.test(rest[0] ?? '')) return s;              // "one ten over seventy" is nobody's 1
    const dot = rest[0] === 'point' || rest[0] === 'dashamlav' ? rest.slice(1).findIndex((x) => !(x in NUM) || NUM[x] > 9) : -2, far = dot === -1 ? rest.length - 1 : dot; if (far > 0) return [`${v}.${rest.slice(1, far + 1).map((x) => NUM[x]).join('')}`, ...rest.slice(far + 1)].join(' '); return [String(v), ...rest].join(' '); }
  return s;
}
/** A reading, not money: 64.2 kg, 5.2 km, 110, 101.4, 140/90. A pair is kept as said: nothing is divided. */
export function parseMeasure(raw: string): Measure | null {
  const low = plain(raw).trim(), read = figured(low), own = raw.trim().split(/\s+/), more = read.split(' ').length - 1;
  // The unit stays in the letters it was said in.
  const text = read !== low && /[\u0900-\u0d7f]/.test(raw) && more ? [read.split(' ')[0], ...own.slice(-more)].join(' ') : read, pair = text.match(/^(\d{2,3})\s*(?:\/|over|by)\s*(\d{2,3})/); if (pair) return { text: `${pair[1]}/${pair[2]}` };
  const m = text.match(/^(\d[\d,]*(?:\.\d+)?)\s*([a-z°%]*)/); if (!m) return null;
  const n = +m[1].replace(/,/g, ''), unit = SCALE.find(([re]) => re.test(m[2]));
  if (unit) return { text, n: Math.round(n * unit[2]), unit: unit[1] };
  return Number.isInteger(n) ? { text, n, unit: 'count' } : { text, n: Math.round(n * 10), unit: 'tenth' };
}
/** What a goal aims for, when that is kilos, kilometres or hours and no sum of money. "10k", "2m" and "pounds" are money, unless the words are about a run or a weight. */
export function goalIn(a: { what: string; gloss: string; amount: string }, said: string): Measure | undefined {
  const m = parseMeasure(a.amount), body = /\b(run|running|walk|walking|jog|jogging|cycle|cycling|swim|swimming|weigh|weight|wazan|marathon)\b/i.test(`${a.what} ${a.gloss} ${said}`);
  return m?.unit && ['g', 'm', 'min'].includes(m.unit) && (body || !/\d\s*(k|m|pounds)$/i.test(a.amount.trim())) ? m : undefined;
}

const RUNS = /\d+(?:[.,'\u00a0\u202f]\d+)*/g;
/** One written figure, in each way it can be meant: "1,200" is 1200, and "7.30" is seven thirty. */
const writtenAs = (run: string): string[] => { const all = [run, run.replace(/\D/g, ''), ...run.split(/\D+/), run.replace(/[^\d.]/g, ''), run.replace(',', '.')]; return all.map((x) => x.replace(/^0+(?=\d)/, '').replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '')); };
/** What makes a small figure a large one: "3 lakh", "2 cr", "3 dozen". It is a part of the figure before it. */
const LARGER = /^(?:lakhs?|lacs?|crores?|cr|thousands?|hundreds?|millions?|mio|mn|billions?|bn|m|k|dozens?|darjan|docenas?|duzias?|douzaines?|dutzend|dozzin[ae]|सौ|हज़ार|हजार|लाख|करोड़|दर्जन)$/, larger = (x: string | undefined): boolean => !!x && (LARGER.test(x) || (Object.hasOwn(UNIT, x) && UNIT[x] >= 100)), kind = (x: string): string => (Object.hasOwn(UNIT, x) ? String(UNIT[x]) : x.replace(/s$/, '').replace(/^(?:darjan|docena|duzia|douzaine|dutzend|dozzin[ae]|दर्जन)$/, 'dozen').replace(/^cr$/, 'crore').replace(/^lac$/, 'lakh').replace(/^(?:m|mio|mn)$/, 'million').replace(/^bn$/, 'billion'));
const pieces = (s: string): string[] => s.toLowerCase().normalize('NFC').replace(/(\d)[\s-]*(?=\p{L})/gu, '$1 ').match(/\d+(?:[.,]\d+)*|[\p{L}\p{M}]+/gu) ?? [];
/** A number that is written with no digit: ½, Ⅻ, and the signs of Chinese and Japanese, which are letters to Unicode. */
const NO_DIGITS = /[〇零一二三四五六七八九十百千万萬億亿兆两兩壹贰貳叁參肆伍陆陸柒捌玖拾佰仟廿卅]+|(?!\p{Nd})\p{N}/gu;
/** The small words for an amount. Whoever says one of a row may mean any other of it. */
const PARTS = ['half|halves|halved?|halving|½|1 ?[/⁄] ?2|0?[.,]5|a+dh[aie]|आध[ाीे]|medi[oa]s?|mitad|mei[oa]s?|metade|demi[es]?|moiti[eé]|halb\\p{L}*|h[aä]lfte|mezz[oa]|met[aà]|sagam|సగం|అర|paa?thi|பாதி|அரை', 'doubl(?:e|ed|es|ing)|డబుల్|டபுள்|डबल|twice|2 ?x|two times|2 times|do ?guna|d[ou]gun[aie]|dugn[aie]|द[ुो]गुन[ाीे]|dobles?|doblar|dobros?|dobrar|doppel\\p{L}*|verdoppel\\p{L}*|doppi[oae]|raddoppia\\p{L}*|rettimpu|రెట్టింపు|irattippu|இரட்டிப்பு', 'tripl(?:e|ed|es|ing)|treble|thrice|3 ?x|three times|3 times|teen ?guna|tigun[aie]|तिगुन[ाीे]|dreifach\\p{L}*', 'quarters?|¼|1 ?[/⁄] ?4|0?[.,]25|chautha\\p{L}*|pa+v|चौथाई|पाव|cuart[oa]s?|quartos?|quarts?|viertel|quart[oi]']
  .map((x) => new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])(?:${x})(?![\\p{L}\\p{M}\\p{N}])`, 'iu'));
const signsSaid = (written: string, said: string): boolean => PARTS.every((p) => !p.test(written) || p.test(said)) && (written.match(NO_DIGITS) ?? []).every((x) => said.includes(x) || PARTS.some((p) => p.test(x)));
/** One word that is a number and hardly anything else. "One", "once", "do" and "ten" in the languages where such a word also says something else are left out, and so are the ordinals: "the third floor". */
const SAYS_ONE = /^(?:two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|(?:thir|four|fif|six|seven|eigh|nine)teen|grands?|dozens?|(?:two|three|four|five|six|seven|eight|nine|ten|hundred|many)fold|paanch|panch|chh?ah|saat|aath|barah|pandrah|cuatro|cinco|siete|ocho|nueve|quatro|sete|oito|nove|quatre|cinq|sept|huit|neuf|vier|fünf|sechs|sieben|acht|neun|quattro|cinque|sette|otto)$/;
const FRACTION = /(?<![\p{L}\p{M}])(?:(?:one|two|three|four|a)[- ](?:third|fourth|fifth|sixth|seventh|eighth|ninth|tenth)s?|(?:un|deux) tiers|(?:un|dos) tercios?|tihai|तिहाई)(?![\p{L}\p{M}])/giu, ORDINAL = /^\s+(?:floor|time|day|place|person|house|street|lane|class|grade|birthday|one|row|gate|bus|exam|round|part|chapter|visit|dose)/iu, ROMAN = /(?<![\p{L}\p{M}\p{N}])(?=[IVX]{2,}(?![\p{L}\p{M}\p{N}]))X{0,3}(?:IX|IV|V?I{0,3})(?![\p{L}\p{M}\p{N}])/gu;
/** "One" and "give" in other scripts, and what is an everyday word in another language. */
const ALSO_ELSE = /^(?:once|cento|cents?|mille|दो|एक|सौ|один|одна|одно|এক|ఒక|ఒకటి|ஒரு|ஒன்று|ಒಂದು|ഒരു|એક|ਇੱਕ|ਇਕ|ایک|دو|یک|واحد|واحدة|אחד|אחת|ένα|ένας|μία|μια)$/;
const isNumber = (w: string): boolean => { try { return SAYS_ONE.test(w) || (w.length > 3 && !ALSO_ELSE.test(w) && !larger(w) && (tens(w) || (isWorth(w) && (worth(w)?.n ?? 0) > 9))) || (/[^\p{Script=Latin}\p{M}]/u.test(w) && w.length > 1 && !ALSO_ELSE.test(w) && !larger(w) && digitWord(w)); } catch (e) { if (e instanceof NoTable) return false; throw e; } };
/** A single word for a number in a title was said too, or its figure was. "Fifty five" is looked at as one. */
function wordsSaid(written: string, said: string): boolean {
  const own = written.match(/[\p{L}\p{M}]+/gu) ?? [], low = said.toLowerCase(), theirs = new Set(low.match(/[\p{L}\p{M}]+/gu) ?? []); let known: Set<string> | undefined;
  if ((written.match(ROMAN) ?? []).some((x) => !theirs.has(x.toLowerCase())) || [...written.matchAll(FRACTION)].some((m) => !low.includes(m[0].toLowerCase()) && !ORDINAL.test(written.slice(m.index + m[0].length)))) return false;
  const value = (s: string): string | undefined => { const a = parseAmount(s); return a ? String(a.minor / 10 ** decimals(a.currency)) : worth(s)?.n.toString(); };
  for (let i = 0; i < own.length; i++) {
    if (!isNumber(own[i].toLowerCase()) || theirs.has(own[i].toLowerCase())) continue; let j = i; while (j + 1 < own.length && isNumber(own[j + 1].toLowerCase())) j++;
    known ??= new Set([...(ascii(plainForm(said).text).match(RUNS) ?? []).flatMap(writtenAs), ...spelled(said).flatMap((r) => writtenAs(r.digits)), ...[...theirs].flatMap((w) => value(w) ?? []), ...amountsIn(said).map((a) => String(a.minor / 10 ** decimals(a.currency)))]);
    const row = own.slice(i, j + 1).map((x) => x.toLowerCase()), all = value(row.join(' ')); if (!(all && known.has(all)) && !row.every((w) => theirs.has(w) || (value(w) !== undefined && known!.has(value(w)!)))) return false; i = j;
  }
  return true;
}
/** Does every figure in `written` stand in `said`, in figures or in words for numbers? A reader that adds one puts a wrong sum, or an answer, into somebody's own list. */
export function figuresSaid(written: string, said: string): boolean {
  if (!signsSaid(written.normalize('NFC'), said.normalize('NFC'))) return false;
  if (!wordsSaid(written, said)) return false;
  const runs = ascii(plainForm(written).text).match(RUNS); if (!runs && !pieces(written).some(larger)) return true;
  const text = ascii(plainForm(said).text), known = new Set((text.match(RUNS) ?? []).flatMap(writtenAs)), worth = (n: number, currency: string) => { known.add(String(n / 10 ** decimals(currency))); };
  for (const a of amountsIn(text)) worth(a.minor, a.currency); for (const w of text.split(/[\s,.;:!?"“”()]+/)) { const a = w && parseAmount(w); if (a) worth(a.minor, a.currency); } for (const r of spelled(text)) for (const x of writtenAs(r.digits)) known.add(x);
  // "Pay 3 lakh" was not said by "call Kiran at 3". The sum has to have been said, in figures or in words, or the two side by side.
  const own = pieces(ascii(plainForm(written).text)), theirs = pieces(text), worthOf = (x: string): string[] => { const a = parseAmount(x); return [...(/^\d/.test(x) ? writtenAs(x) : []), ...(a ? [String(a.minor / 10 ** decimals(a.currency))] : [])]; };
  const whole = new Set<string>(); for (let i = 1; i < own.length; i++) {
    if (!larger(own[i]) || larger(own[i - 1])) continue; const n = worthOf(own[i - 1]); if (!n.length) continue; const sum = parseAmount(`${own[i - 1]} ${own[i]}`), all = sum ? String(sum.minor / 10 ** decimals(sum.currency)) : '';
    if (all && !n.includes(all) && known.has(all)) whole.add(own[i - 1]); else if (!theirs.some((x, k) => k > 0 && larger(x) && kind(x) === kind(own[i]) && worthOf(theirs[k - 1]).some((y) => n.includes(y)))) return false;
  }
  if (!runs) return true;
  // Of a run that was written in one piece the whole has to have been said, and not only its parts: "12" and "00" do not make 1200.
  return runs.every((r) => { if (whole.has(r)) return true; const [, joined, ...rest] = writtenAs(r); return /\D/.test(r) ? known.has(joined) || rest.filter(Boolean).every((x) => known.has(x)) : known.has(joined); });
}
