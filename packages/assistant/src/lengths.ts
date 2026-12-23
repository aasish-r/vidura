// A length of time in the words people use: "an hour and a half", "dedh ghanta", "ara ganta", "dreiviertel Stunde". It is read only when every word of it is understood.
// No native speaker has read the words that are not English.
import { worthIn } from './numbers.ts';

export const DAY = 1440; const list = (s: string): string[] => s.split(' ');
/** A word as it is compared: small, and in Latin letters without accents. Signs of other scripts are a part of their word. */
const bare = (w: string): string => (/\p{Script=Latin}/u.test(w) ? w.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/ß/g, 'ss') : w.normalize('NFC'));
export type Sign = 'u' | 'n' | 'h' | 'q' | 'a' | 't' | 'o' | 'f' | 'm' | 'x';   // unit, number, half, quarter, and, article, of, a length and a half, more or less than the number behind it, no clear word
const FIXED = new Map<string, [Sign, number]>();
const put = (sign: Sign, value: number, words: string): void => { for (const w of list(words)) FIXED.set(bare(w), [sign, value]); };
put('u', 1, 'minute minutes min mins mn mint minutinhos minuto minutos minuti minuten minut minat मिनट मिनिट'); put('u', 60, "hour hours hr hrs h hs ghnte horinha horitas hora horas heure heures stunde stunden std ora ore ghanta ghnta ghante ghanto ghanton घंटा घंटे घंटों घण्टा घण्टे"); put('u', DAY, 'day days din dino दिन दिनों dia dias jour jours tag tage tagen giorno giorni'); put('u', 7 * DAY, 'week weeks hafta hafte हफ्ता हफ्ते हफ़्ता हफ़्ते semana semanas semaine semaines woche wochen settimana settimane');
put('h', 0.5, 'half aadha aadhe adha adhe aadhi आधा आधे आधी media medio meia meio demi demie halb halbe halben halbes mezza mezzo mezz ½'); put('q', 0.25, "quarter quarters cuarto cuartos quarto quartos quart quarts viertel quarti ¼");
put('t', 1, "a an the un una uno unos'x um uma une ein eine einen einer eines einem el la il lo le l l' un' un ek एक am");
put('a', 0, 'and & + aur और y e et und plus'); put('o', 0, "of de d d' di da do del von"); put('n', 0.75, 'dreiviertel');
put('f', 1.5, 'dhed dedhh okatinnara okatinara ఒకటిన్నర'); put('f', 2.5, 'rendunnara rendunara రెండున్నర'); put('f', 3.5, 'mudunnara moodunnara mudunara మూడున్నర'); put('f', 4.5, 'nalugunnara నాలుగున్నర'); put('q', 0.25, 'paavu pavu పావు'); put('n', 0.75, 'muppavu mukkal ముప్పావు'); put('f', 1.5, 'dedh derh डेढ़ डेढ anderthalb eineinhalb einundeinhalb'); put('f', 2.5, 'dhai dhaai adhai ढाई अढ़ाई zweieinhalb zweiundeinhalb'); for (const [w, n] of [['drei', 3], ['vier', 4], ['fünf', 5], ['sechs', 6]] as const) put('f', n + 0.5, `${w}einhalb ${w}undeinhalb`);
put('m', 0.5, 'saadhe sadhe saade sarhe saarhe sadhey sade साढ़े साढे'); put('m', 0.25, 'sawa sava savaa sawaa सवा'); put('m', -0.25, 'paune paun pauna पौने पौन पौना');
put('x', 0, 'nnara');
put('x', 0, "or few some several couple about around roughly approx approximately maybe perhaps ~ least most almost nearly over under more less than between to well bit little long shortly just soon early enough while time sometime kuch lagbhag kareeb karib takriban shayad ya thoda thodi thode zyada kam der कुछ लगभग करीब तकरीबन शायद या थोड़ा थोड़ी थोड़े देर ज़्यादा काफी काफ़ी kaafi kafi algunos algunas unos unas par aproximadamente alrededor quizas o u poco rato mas menos bastante mucho casi tiempo alguns algumas uns umas cerca talvez ou pouco mais menos quase bem bastante tempo quelques environ peut-etre peu plus moins presque bien longtemps moment oder paar einige etwa ungefahr circa ca vielleicht kurz lange bisschen mindestens knapp gut rund rechtzeitig alcuni alcune qualche paio forse po largo larga poco piu meno quasi molto ben un-paio tempo prima-o-poi");
FIXED.delete("unos'x"); put('x', 0, 'unos unas');
put('u', 1, 'nimisham nimushamu nimishalu nimushalu nimishala nimushala nimishaalu nimishaala nimisha nimusham నిమిషం నిమిషము నిమిషాలు నిమిషాల నిముషం నిముషాలు నిముషాల'); put('u', 60, 'ganta gantalu gantala gantaalu gantaala గంట గంటలు గంటల'); put('h', 0.5, 'ara arra అర'); put('t', 1, 'oka okka ఒక');
/** One word that is two or three. */
const GLUED: Record<string, [Sign, number][]> = { viertelstunde: [['q', 0.25], ['u', 60]], dreiviertelstunde: [['n', 0.75], ['u', 60]], halbstunde: [['h', 0.5], ['u', 60]], 'demi-heure': [['h', 0.5], ['u', 60]], mezzora: [['h', 0.5], ['u', 60]], gantannara: [['f', 1.5], ['u', 60]], gantanara: [['f', 1.5], ['u', 60]], 'గంటన్నర': [['f', 1.5], ['u', 60]], araganta: [['h', 0.5], ['u', 60]], aragantalo: [['h', 0.5], ['u', 60]], 'అరగంట': [['h', 0.5], ['u', 60]], unora: [['t', 1], ['u', 60]], einviertelstunden: [['x', 0]] };

export interface Token { w: string; at: number; to: number; signs?: [Sign, number][] }
/** Hindi numbers as they are typed, that are other words elsewhere: "do", "char", "sat". They count right before a word for time only. */
const TYPED: Record<string, number> = { do: 2, tin: 3, teen: 3, char: 4, chaar: 4, panch: 5, che: 6, chhe: 6, cheh: 6, sat: 7, saat: 7, ath: 8, aath: 8, nau: 9, no: 9, das: 10, 'छे': 6, 'छः': 6, 'छह': 6 }, INDIA_TIME = /^(?:gha?nt\p{L}*|mint?|minat|mins?|minutes?|din|haft\p{L}*|घ[\p{L}\p{M}]*|मि[\p{L}\p{M}]*|दिन|ह[\p{L}\p{M}]*)$/iu;
export const signsOf = (w: string, after: string | undefined, next?: string): [Sign, number][] | undefined => {
  if (/^\d+(?:[.,]\d+)?$/.test(w)) return [['n', Number(w.replace(',', '.'))]]; if (w === 'm' && after && /\d$/.test(after)) return [['u', 1]];
  const b = bare(w); if (Object.hasOwn(TYPED, b) && next && INDIA_TIME.test(next)) return [['n', TYPED[b]]]; const one = FIXED.get(b) ?? FIXED.get(b.replace(/'$/, '')); if (GLUED[b]) return GLUED[b]; if (one) return [one];
  const n = /^\p{L}[\p{L}\p{M}-]*$/u.test(w) ? numbered(w) : undefined; if (n !== undefined) return [['n', n]];
  if (!w.includes('-')) return undefined; const all = w.split('-').map((x) => signsOf(x, undefined)); return all.every((x) => !!x) ? all.flat() as [Sign, number][] : undefined;
};
/** English, German and Italian make their numbers by a rule, and so are they made here, up to ninety-nine. The others stand in the table of `numbers.ts`. */
let made: Map<string, number> | undefined;
const byRule = (): Map<string, number> => {
  if (made) return made; const m = new Map<string, number>(), add = (w: string, n: number) => { m.set(w, n); };
  const en = list('one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'), tens = list('twenty thirty forty fifty sixty seventy eighty ninety');
  const de = list('ein zwei drei vier funf sechs sieben acht neun zehn elf zwolf dreizehn vierzehn funfzehn sechzehn siebzehn achtzehn neunzehn'), zig = list('zwanzig dreissig vierzig funfzig sechzig siebzig achtzig neunzig');
  const it = list('uno due tre quattro cinque sei sette otto nove dieci undici dodici tredici quattordici quindici sedici diciassette diciotto diciannove'), anta = list('venti trenta quaranta cinquanta sessanta settanta ottanta novanta');
  for (const all of [en, de, it]) all.forEach((w, k) => { add(w, k + 1); }); add('eins', 1); add('zwo', 2); add('dreiig', 30);
  tens.forEach((t, k) => { const n = (k + 2) * 10; add(t, n); en.slice(0, 9).forEach((u, x) => { for (const sep of [' ', '-', '']) add(`${t}${sep}${u}`, n + x + 1); }); }); add('fourty', 40);
  zig.forEach((t, k) => { const n = (k + 2) * 10; add(t, n); de.slice(0, 9).forEach((u, x) => { for (const sep of ['', ' ']) add(`${u}${sep}und${sep}${t}`, n + x + 1); }); });
  anta.forEach((t, k) => { const n = (k + 2) * 10; add(t, n); it.slice(0, 9).forEach((u, x) => { add(`${/^[uo]/.test(u) ? t.slice(0, -1) : t}${u}`, n + x + 1); }); add(`${t.slice(0, -1)}un`, n + 1); });
  for (const [w, n] of [...m]) if (w.includes('funf') || w.includes('zwolf')) add(w.replaceAll('funf', 'fuenf').replaceAll('zwolf', 'zwoelf'), n);
  made = m; return m;
};
const numbered = (w: string): number | undefined => { const a = byRule().get(bare(w).replace(/\s+/g, ' ')), b = worthIn(w, ['hi', 'te', 'es', 'pt', 'fr']); return a !== undefined && b !== undefined && a !== b ? undefined : a ?? (b && b <= 5000 ? b : undefined); };

/** The parts of a length, as signs. The longest comes first, each has a unit of its own, and nothing may be left. */
const PARTS: [RegExp, (n: number[]) => number][] = [
  [/^nat?hu/, ([n, , ...r]) => (n + 0.5) * r.at(-1)!], [/^nanqu/, ([n, , k, , u]) => (n + k / 4) * u], [/^nat?qu/, ([n, ...r]) => (n + 0.25) * r.at(-1)!],
  [/^[nt]ua(?:t)?h(?!o?t?u)/, ([n, u]) => (n + 0.5) * u], [/^[nt]uanq(?!o?t?u)/, ([n, u, , k]) => (n + k / 4) * u], [/^[nt]unq(?!o?t?u)/, ([n, u, k]) => (n + k / 4) * u], [/^uat?h(?!o?t?u)/, ([u]) => (u === 60 ? 90 : NaN)], [/^uat?q(?!o?t?u)/, ([u]) => (u === 60 ? 75 : NaN)], [/^[nt]ua?t?q(?!o?t?u)/, ([n, u]) => (n + 0.25) * u],
  // "Vingt et une heures", "treinta y una horas".
  [/^natu/, ([n, , , u]) => (n % 10 === 0 && n >= 20 && n < 100 ? (n + 1) * u : NaN)],
  [/^t?ho?t?u/, (r) => 0.5 * r.at(-1)!], [/^nqo?t?u/, ([k, ...r]) => (k / 4) * r.at(-1)!], [/^t?qo?t?u/, (r) => 0.25 * r.at(-1)!], [/^t?fu/, (r) => r.at(-2)! * r.at(-1)!], [/^mnu/, ([m, n, u]) => (n + m) * u], [/^mtu/, ([m, , u]) => (1 + m) * u], [/^mu/, ([m, u]) => (m === 0.5 ? NaN : (1 + m) * u)],
  [/^[nt]u/, ([n, u]) => n * u],
];
export function lengthOf(all: { sign: Sign; n: number }[]): number | undefined {
  let s = all.map((x) => x.sign).join(''), v = all.map((x) => x.n), sum = 0, last = Infinity, parts = 0; if (/x/.test(s)) return undefined;
  while (s) {
    if (parts && s[0] === 'a') { s = s.slice(1); v = v.slice(1); }
    // "One hour thirty": what follows the hours with no unit of its own is minutes.
    if (parts && last === 60 && s === 'n' && v[0] > 0 && v[0] < 60) { sum += v[0]; break; }
    const hit = PARTS.find(([re]) => re.test(s)); if (!hit) return undefined; const { length } = hit[0].exec(s)![0], unit = v[s.slice(0, length).lastIndexOf('u')], got = hit[1](v.slice(0, length)); if (!(unit < last) || !(got > 0) || (parts && got >= last)) return undefined;
    sum += got; last = unit; parts++; s = s.slice(length); v = v.slice(length); if (parts > 3) return undefined;
  }
  return parts && Number.isInteger(Math.round(sum * 100) / 100) && sum <= 30 * DAY ? Math.round(sum) : undefined;
}

const is = (t: Token, sign: Sign): boolean => !!t.signs?.some(([s]) => s === sign);
/** The minutes of these words, if all of them are one length. */
export const measured = (all: Token[], text: string): { minutes?: number } => {
  const out: { sign: Sign; n: number }[] = [], words = (x: Token): boolean => is(x, 'n') && !/\d/.test(x.w);
  for (let i = 0; i < all.length; i++) {
    const t = all[i]; if (!t.signs) return {};
    if (/^\d+$/.test(t.w) && all[i + 1]?.w === '/' && all[i + 2]) { const f = Number(t.w) / Number(all[i + 2].w); if (!/^(?:1\/[24]|3\/4)$/.test(`${t.w}/${all[i + 2].w}`) || !all[i + 3]?.signs?.some(([s, n]) => (s === 'u' && n === 60) || s === 't' || s === 'o')) return {}; if (out.at(-1)?.sign === 'n') out.at(-1)!.n += f; else out.push({ sign: 'n', n: f }); i += 2; continue; }
    // Number words beside each other are one number, if our own table says so: "twenty five", "treinta y cinco".
    let j = i; if (words(t)) for (let k = Math.min(all.length, i + 4); k > i + 1; k--) { const part = all.slice(i, k), n = words(part.at(-1)!) && part.every((x) => words(x) || is(x, 'a') || is(x, 't')) ? numbered(text.slice(t.at, part.at(-1)!.to)) : undefined; if (n !== undefined) { out.push({ sign: 'n', n }); j = k - 1; break; } }
    if (j > i) { i = j; continue; } for (const [sign, n] of t.signs) out.push({ sign, n });
  }
  // "1.30 hours" is an hour and a half to most who write it, and 78 minutes to a machine.
  if (all.some((x) => /[.,]\d/.test(x.w) && !/[.,](?:\d|25|50|75)$/.test(x.w))) return {}; const minutes = lengthOf(out); return minutes === undefined ? {} : { minutes };
};
/** The words and signs of a text, each with what it says about a length. */
export function tokensOf(text: string): Token[] {
  const all: Token[] = [...text.matchAll(/\d+(?:[.,]\d+)?|\p{L}[\p{L}\p{M}]*(?:-\p{L}[\p{L}\p{M}]*)*'?|[^\s]/gu)].map((m) => ({ w: m[0], at: m.index, to: m.index + m[0].length }));
  for (const [i, t] of all.entries()) { const s = signsOf(t.w, all[i - 1]?.w, all[i + 1]?.w); if (s) t.signs = s; } return all;
}
