// A number that is said piece by piece: "A B C, D for Delhi, E, double one, two three, F". Every such row is written as the one piece it is, in a copy of the sentence, and the shapes in sealed.ts look at the copy.
// Which shapes there are is not known here. A row is single letters, the names of letters, figures, words for figures in any language of digits.ts, "double" and "triple", with spaces, marks and small words between them.
import { latin } from '@vidura/core';
import { DIGITS, HINDI } from './digits.ts';
import { maybePieces } from './numbers.ts';

const flat = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u093c\u200b-\u200d]/g, '').normalize('NFC').replace(/ß/g, 'ss').replace(/[’ʼ`]/g, "'"), list = (s: string) => new Set(s.trim().split(/\s+/).map(flat));

// ---- What a word stands for

const A_TO_Z = 'abcdefghijklmnopqrstuvwxyz';
/** How each script writes the names of the Latin letters, a to z. "/" parts two spellings. */
const NAMES_OF: string[] = [
  'ay bee cee/see dee ee ef/eff gee aitch/haitch eye jay/jey kay el/ell em en oh/ow pee cue/queue ar/arr ess tee yoo/yu vee dablu/dabalyu/doubleyou ex/eks wye/why zed/zee',
  'ए/ऐ बी सी डी ई एफ/एफ़ जी एच/ऐच आई/आइ जे के एल/ऐल एम/ऐम एन/ऐन ओ पी क्यू आर एस/ऐस टी यू वी डब्ल्यू/डब्लू/डबल्यू एक्स/ऐक्स वाई/वाय ज़ेड/ज़ेड/जेड', 'ఏ/ఎ బీ/బి సీ/సి డీ/డి ఈ/ఇ ఎఫ్/యఫ్ జీ/జి హెచ్/ఎచ్ ఐ జే/జె కే/కె ఎల్ ఎం/ఎమ్ ఎన్ ఓ/ఒ పీ/పి క్యూ ఆర్ ఎస్ టీ/టి యూ/యు వీ/వి డబ్ల్యూ/డబ్ల్యు ఎక్స్ వై జెడ్/జడ్',
  'ஏ/எ பி/பீ சி/சீ டி/டீ இ/ஈ எஃப்/எப் ஜி/ஜீ எச்/ஹெச் ஐ ஜே கே எல் எம் என் ஓ/ஒ பி/பீ க்யூ/கியூ ஆர் எஸ் டி/டீ யூ/யு வி/வீ டபிள்யூ/டபுள்யூ/டபிள்யு எக்ஸ் ஒய்/வை இசட்/ஜெட்', 'ಎ/ಏ ಬಿ/ಬೀ ಸಿ/ಸೀ ಡಿ/ಡೀ ಇ/ಈ ಎಫ್ ಜಿ/ಜೀ ಎಚ್/ಹೆಚ್ ಐ ಜೆ/ಜೇ ಕೆ/ಕೇ ಎಲ್ ಎಂ/ಎಮ್ ಎನ್ ಓ/ಒ ಪಿ/ಪೀ ಕ್ಯೂ ಆರ್ ಎಸ್ ಟಿ/ಟೀ ಯು/ಯೂ ವಿ/ವೀ ಡಬ್ಲ್ಯು/ಡಬ್ಲ್ಯೂ ಎಕ್ಸ್ ವೈ ಜೆಡ್/ಝಡ್',
  'എ ബി സി ഡി ഇ എഫ് ജി എച്ച് ഐ ജെ/ജേ കെ/കേ എൽ/എല്‍ എം എൻ/എന്‍ ഒ/ഓ പി ക്യു/ക്യൂ ആർ/ആര്‍ എസ് ടി യു/യൂ വി ഡബ്ല്യു/ഡബ്ല്യൂ എക്സ് വൈ ഇസഡ്/സെഡ്', 'এ বি সি ডি ই এফ জি এইচ/এচ আই জে কে এল এম এন ও পি কিউ আর এস টি ইউ ভি ডব্লিউ/ডাব্লিউ এক্স ওয়াই/ওয়াই জেড', 'એ બી સી ડી ઈ/ઇ એફ જી એચ આઈ જે કે એલ એમ એન ઓ પી ક્યૂ/ક્યુ આર એસ ટી યુ/યૂ વી ડબલ્યુ/ડબ્લ્યુ એક્સ વાય ઝેડ', 'ਏ ਬੀ ਸੀ ਡੀ ਈ ਐਫ/ਐੱਫ ਜੀ ਐਚ/ਐੱਚ ਆਈ ਜੇ ਕੇ ਐਲ/ਐੱਲ ਐਮ/ਐੱਮ ਐਨ/ਐੱਨ ਓ ਪੀ ਕਿਊ ਆਰ ਐਸ/ਐੱਸ ਟੀ ਯੂ ਵੀ ਡਬਲਯੂ/ਡਬਲਿਊ ਐਕਸ/ਐੱਕਸ ਵਾਈ ਜ਼ੈੱਡ/ਜ਼ੈਡ',
  'اے بی سی ڈی ای ایف جی ایچ آئی جے کے ایل ایم این او پی کیو آر ایس ٹی یو وی ڈبلیو ایکس وائی زیڈ', 'エー/エイ ビー シー ディー イー エフ ジー エイチ/エッチ アイ ジェー/ジェイ ケー/ケイ エル エム エヌ オー ピー キュー アール エス ティー ユー ブイ/ヴィー ダブリュー エックス ワイ ゼット', 'а/эй б/би/бэ ц/си/цэ д/ди/дэ е/и ф/эф г/джи/гэ х/эйч/аш ай й/джей к/кей/ка л/эл/эль м/эм н/эн о/оу п/пи/пэ кью/ку р/ар/эр с/эс т/ти/тэ у/ю в/ви/вэ дабл-ю икс уай/игрек з/зед/зет',
];
/** Words that spell a letter over the phone. */
const RADIO = 'alpha/alfa bravo charlie delta echo foxtrot golf hotel india juliet/juliett kilo lima mike november oscar papa quebec romeo sierra tango uniform victor whiskey/whisky xray/x-ray yankee zulu';
const LETTER = new Map<string, Set<string>>(), radio = new Set<string>();
const names = (row: string, then?: (w: string) => void) => row.split(' ').forEach((ws, i) => { for (const w of ws.split('/')) { const k = flat(w); LETTER.set(k, (LETTER.get(k) ?? new Set()).add(A_TO_Z[i])); then?.(k); } });
for (const row of NAMES_OF) names(row); names(RADIO, (w) => { radio.add(w); });

const TENS: Record<string, string> = Object.fromEntries('ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ').map((w, i) => [w, String(10 + i)]).concat('twenty thirty forty fifty sixty seventy eighty ninety'.split(' ').map((w, i) => [w, `${i + 2}0`])));
/** For each word, what it is worth in each language that has it: "sei" is six in Italian and somewhere else a one. Made when it is first needed. */
let worth: Map<string, Map<string, string>> | undefined;
function figures(): NonNullable<typeof worth> {
  if (worth) return worth; const m = new Map<string, Map<string, string>>(), add = (w: string, lang: string, n: string) => { for (const k of new Set([flat(w), flat(latin(w))])) { const x = m.get(k) ?? new Map<string, string>(); if (!x.has(lang)) x.set(lang, n); m.set(k, x); } };
  for (const [lang, row] of Object.entries(DIGITS)) row.split('|').slice(0, 10).forEach((ws, i) => { for (const w of ws.split(' ')) if (w) add(w, lang, String(i)); });
  HINDI.split(' ').forEach((ws, i) => { for (const w of ws.split('/')) add(w, 'hi', String(i)); }); for (const [w, n] of Object.entries(TENS)) add(w, 'en', n);
  for (const [i, ws] of 'zero|one won|two|three|four|five|six|seven|eight ate|nine'.split('|').entries()) for (const w of ws.split(' ')) add(w, 'en', String(i));
  for (const [i, ws] of 'shunya zero jeero|ek|do|teen tin|char chaar|paanch panch|chhe che chhah chah|saat sat|aath ath|nau no'.split('|').entries()) for (const w of ws.split(' ')) add(w, 'hi', String(i));
  worth = m; return m;
}
const TIMES = new Map<string, number>([...'double dubble dabal dabul डबल डबुल డబుల్ டபுள் டபிள் ಡಬಲ್ ഡബിൾ ডাবল ડબલ ਡਬਲ ڈبل doble duplo dupla doppel doppelt doppio doppia dubbel dobbelt dobbel çift ganda mara dvojitý двойной двойная ダブル'.split(' ').map((w) => [flat(w), 2] as const), ...'triple treble tripal tripple ट्रिपल ట్రిపుల్ டிரிபிள் ட்ரிபிள் ட்ரிபுள் ಟ್ರಿಪಲ್ ട്രിപ്പിൾ ট্রিপল ટ્રિપલ ਟ੍ਰਿਪਲ ٹرپل triplo tripla dreifach triplo tripel üçlü тройной トリプル'.split(' ').map((w) => [flat(w), 3] as const), ...'quadruple चौगुना'.split(' ').map((w) => [flat(w), 4] as const)]);
/** Small words between two pieces, which are none themselves. */
const BETWEEN = list(`capital capitals cap caps small big upper lower case letter letters number numbers digit digits figure dash hyphen minus space gap dot point period slash stroke comma then and next again also um uh er plus underscore
  aur phir fir uske baad bada badi chhota chhoti akshar ank कैपिटल बड़ा बड़ी छोटा छोटी और फिर उसके बाद अक्षर अंक डैश डॉट క్యాపిటల్ కాపిటల్ పెద్ద చిన్న తర్వాత మరియు అక్షరం డాష్ డాట్ pedda chinna tarvata mariyu கேபிடல் காபிடல் பெரிய சிறிய பிறகு அப்புறம் மற்றும் எழுத்து டேஷ் டாட் periya siriya apparam appuram piragu ಕ್ಯಾಪಿಟಲ್ ದೊಡ್ಡ ಚಿಕ್ಕ ನಂತರ ಮತ್ತು വലിയ ചെറിയ പിന്നെ
  mayúscula minúscula mayuscula minuscula maiúscula maiuscula maiuscolo minuscolo majuscule minuscule groß gross klein großes kleines guion guión tiret trait bindestrich trattino hífen traço espacio espaço espace leerzeichen spazio punto ponto luego después y e et und dan lalu terus kemudian kisha halafu og och en`);
/** "A for apple", "b as in boy", "ए फॉर एप्पल": what the letter is for. */
const FOR = list('for as like from फॉर फ़ॉर फोर జాసే ఫర్ ஃபார் பார் ஃபர் ಫಾರ್ ഫോർ ফর ફોર ਫਾਰ فار jaise जैसे se de como come comme wie von som kama seperti');

// ---- Rows

interface Word { at: number; to: number; w: string; k: string }
const UNSPACED = /[〇\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー\p{Script=Hangul}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;
/** "エービーシーピーイー": where no space stands between words, three pieces or more in a row are cut out of what stands around them. */
function apart(w: string, at: number, key = flat): Word[] {
  const one = (a: number, b: number): Word => ({ at: at + a, to: at + b, w: w.slice(a, b), k: key(w.slice(a, b)) }); if (w.length < 3 || !UNSPACED.test(w)) return [one(0, w.length)];
  const f = figures(), out: Word[] = [], is = (s: string) => { const k = flat(s); return LETTER.has(k) || f.has(k) || TIMES.has(k); }; let from = 0;
  for (let i = 0; i < w.length;) {
    const cut = [i]; for (;;) { const x = cut.at(-1)!; let n = Math.min(8, w.length - x); while (n > 0 && !is(w.slice(x, x + n))) n--; if (!n) break; cut.push(x + n); }
    if (cut.length > 3) { if (i > from) out.push(one(from, i)); for (let j = 0; j + 1 < cut.length; j++) out.push(one(cut[j], cut[j + 1])); i = from = cut.at(-1)!; } else i++;
  }
  if (from < w.length) out.push(one(from, w.length)); return out;
}

interface Atom { at: number; to: number; says: Map<string, string> | string; letter?: boolean; block?: boolean; single?: boolean }
/** `text`: the row in one piece, with every way it can be read. `from`, `to`: where it stands in the sentence as it was said. */
export interface Row { from: number; to: number; as: string[]; spelt: number; single: number; block: boolean }   // single: letters said one by one. block: letters that stood in one word.
                                                                                                                                                // spelt: how many of its pieces were a letter or a word, and not a written group
const GAP = /^[\s,.;:\-–—_/·•|*()、。・،]{0,6}$/u;
/** Nothing that is kept from others has more pieces than this. A longer row is read once and not again without its ends, and one that fills half a page is not read at all: it is no number. */
const LONGEST_ROW = 64, LONGEST_SPAN = 400;
/** The rows of a sentence. `atleast`: pieces in a row. Two initials and a surname are none. */
export function pieces(text: string, atleast = 4): Row[] {
  if (!maybePieces(text, (k) => LETTER.has(k) || TIMES.has(k) || BETWEEN.has(k))) return [];
  // "A/c no", "c/o", "w/o": two letters and a slash are a word. More of them are a row.
  text = text.replace(/(?<![\p{L}\p{N}/])\p{L}\/\p{L}(?![\p{L}\p{N}/])/gu, '   ');
  // A word that comes back is looked up once.
  const keys = new Map<string, string>(), key = (w: string) => { let k = keys.get(w); if (k === undefined) { k = flat(w); keys.set(w, k); } return k; };
  const words = [...text.matchAll(/\p{Nd}+|(?:[\p{L}\p{M}〇'’ʼ\u200c\u200d]|(?<=\p{L})[2-9](?=\p{L}))+/gu)].flatMap((m) => apart(m[0], m.index, key)); if (words.length < 2) return [];
  // Some languages write one figure as two words with a dash. It is taken whole.
  const f = figures(); for (let i = 0; i + 1 < words.length; i++) { const [x, y] = [words[i], words[i + 1]]; if (text.slice(x.to, y.at) === '-' && f.has(`${x.k}-${y.k}`)) words.splice(i, 2, { at: x.at, to: y.to, w: `${x.w}-${y.w}`, k: `${x.k}-${y.k}` }); }
  const out: Row[] = [], digits = (s: string) => s.replace(/\p{Nd}/gu, (c) => { const p = c.codePointAt(0)!; let z = p; while (/\p{Nd}/u.test(String.fromCodePoint(z - 1)) && p - z < 9) z--; return String((p - z) % 10); });
  /** One word as a piece. A letter by itself, its name in any script, a figure, or a word for one. */
  const known = new Map<string, Omit<Atom, 'at' | 'to'> | undefined>(), piece = (i: number): Atom | undefined => { const x = words[i]; if (!known.has(x.w)) known.set(x.w, read(i)); const a = known.get(x.w); return a && { ...a, at: x.at, to: x.to }; };
  const read = (i: number): Atom | undefined => {
    const x = words[i], near = f.get(x.k) ?? f.get(flat(latin(x.w))), l = /^[a-z]$/.test(x.k) ? new Set([x.k]) : LETTER.get(x.k); if (/^\p{Nd}+$/u.test(x.w)) return { at: x.at, to: x.to, says: digits(x.w) };
    if (l) { const says = new Map<string, string>(); for (const c of l) says.set(`letter ${c}`, c); if (l.has('o')) says.set('nought', '0'); if (near && !/^[a-z]$/.test(x.k)) for (const [lang, n] of near) says.set(lang, n); return { at: x.at, to: x.to, says, letter: true, single: x.k.length === 1 || radio.has(x.k) || /[\u0250-\uffff]/.test(x.k) }; }
    if (near) return { at: x.at, to: x.to, says: near };
    // "ABCPE one two three four F": letters in one piece beside a figure.
    if (/^[A-Za-z]{2,6}$/.test(x.w)) return { at: x.at, to: x.to, says: x.w.toLowerCase(), letter: true, block: true };
    return undefined;
  };
  for (let i = 0; i < words.length;) {
    const row: (Atom & { times: number })[] = []; let j = i, times = 1, last = i, start = -1;
    while (j < words.length) {
      if (row.length || times > 1) { const before = words[j - 1]; if (!GAP.test(text.slice(before.to, words[j].at)) || /\n/.test(text.slice(before.to, words[j].at))) break; }
      const x = words[j], n = TIMES.get(x.k); if (n) { if (start < 0) start = x.at; times = n; j++; continue; }
      const a = piece(j), prev = row.at(-1);
      if (a && !(a.block && prev && !(typeof prev.says === 'string' && !prev.letter) && !(!prev.letter)) && !(a.block && prev && !figure(j + 1)) && !(prev?.block && a.letter)) {
        // "Double u" is one letter, and no two.
        if (times === 2 && x.k === 'u') row.push({ ...a, says: new Map([['letter w', 'w'], ['letter u', 'uu']]), times: 1 }); else row.push({ ...a, times }); if (start < 0) start = x.at; times = 1; last = j; j++;
        // "A for apple": the word behind belongs to the letter.
        const said = a.letter && !a.block ? words[j] : undefined, at = j + (said?.k === 'as' && words[j + 1]?.k === 'in' ? 2 : 1), fruit = words[at]; if (said && FOR.has(said.k) && fruit && !both(said.k, fruit.k) && (/^[a-z]/.test(fruit.k) ? [...(a.says as Map<string, string>).values()].some((c) => fruit.k.startsWith(c)) : !figure(at))) { j = at + 1; last = j - 1; }
        continue;
      }
      if (row.length && !a && (BETWEEN.has(x.k) || times > 1) && j - last < 4) { times = 1; j++; continue; }
      break;
    }
    if (row.length >= atleast || (row.length > 1 && row.some((a) => a.block))) {
      // Whole, and without the piece at either end: "card four one ...", "is it a b c ...", "... one two, i think".
      const spelt = (r: typeof row) => r.filter((a) => typeof a.says !== 'string').length, seen = new Set<string>();
      for (const [x, y] of row.length > LONGEST_ROW ? [[0, 0]] : [[0, 0], [1, 0], [0, 1], [1, 1]]) { const r = row.slice(x, row.length - y); if (r.length < 2 || words[last].to - start >= LONGEST_SPAN) continue; const as = readings(r).filter((s) => !seen.has(s)); for (const s of as) seen.add(s); if (as.length) out.push({ from: x ? r[0].at : start, to: y ? r.at(-1)!.to : words[last].to, as, spelt: spelt(r), single: r.filter((a) => a.single).length, block: r.some((a) => a.block) }); }
      i = Math.max(last + 1, i + 1); } else i = row.length ? Math.max(last, i + 1) : i + 1;
  }
  return out;
  /** "S de senk": in Haitian that is S, two, five, and not an S as in senk. */
  function both(a: string, b: string): boolean { const x = f.get(a), y = f.get(b); return Boolean(x && y && [...x.keys()].some((l) => y.has(l))); }
  function figure(i: number): boolean { const x = words[i]; return Boolean(x && (/^\p{Nd}+$/u.test(x.w) || (f.has(x.k) && !LETTER.has(x.k)))); }
}
/** Every way to read a row: one language for all its words, English or Hindi where that has none for one of them, and any other only where nobody disagrees. A letter O may be a nought. */
function readings(row: (Atom & { times: number })[]): string[] {
  const langs = new Set<string>(['en', 'hi']); for (const a of row) if (typeof a.says !== 'string') for (const k of a.says.keys()) if (!k.startsWith('letter ') && k !== 'nought') langs.add(k);
  // `figure`: "lima" is a letter over the radio and a five in Malay. `other`: Tamil writes B and P, and D and T, with one letter.
  // Each way is tried only where a piece of this row can be read in it.
  const out = new Set<string>(), says = row.flatMap((a) => (typeof a.says === 'string' ? [] : [[...a.says.keys()]])), either = (yes: boolean) => (yes ? [false, true] : [false]), isLetter = (k: string) => k.startsWith('letter ');
  const noughts = either(says.some((k) => k.includes('nought'))), others = either(says.some((k) => k.filter(isLetter).length > 1)), figures = either(says.some((k) => k.some(isLetter) && k.some((x) => !isLetter(x) && x !== 'nought')));
  for (const lang of langs) for (const nought of noughts) for (const other of others) for (const figure of figures) {
    let s = '', tens = false, ok = true;
    for (const a of row) {
      let v: string | undefined;
      if (typeof a.says === 'string') v = a.says; else { const own = a.says.get(lang), letters = [...a.says].filter(([k]) => k.startsWith('letter ')).map(([, c]) => c), rest = [a.says.get('en'), a.says.get('hi')].find(Boolean), all = new Set([...a.says].filter(([k]) => !k.startsWith('letter ') && k !== 'nought').map(([, c]) => c)); v = nought && a.says.has('nought') ? '0' : letters.length && !(figure && (own ?? rest ?? (all.size === 1 ? 'x' : ''))) ? letters[other ? letters.length - 1 : 0] : own ?? rest ?? (all.size === 1 ? [...all][0] : undefined); }
      if (v === undefined) { ok = false; break; }
      s = tens && /^[1-9]$/.test(v) && a.times === 1 ? s.slice(0, -1) + v : s + v.repeat(a.times); tens = typeof a.says !== 'string' && /^[2-9]0$/.test(v);
    }
    if (ok && s.length > 3) out.add(s); if (out.size > 60) return [...out];
  }
  return [...out];
}
