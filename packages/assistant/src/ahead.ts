// "Dentist on Friday at 5 pm, remind me an hour before." How long before is the person's own word, so it is read here, whoever reads the rest of the sentence.
// A length is taken only when every word of it was understood and nothing beside it takes it back. Otherwise the words are named and asked about: a reminder at a wrong hour is heard by nobody.
// With a medicine nothing is read here at all. It has its own rules (gate.ts).
import type { Deed } from './acts.ts';
import type { Answer, Asks, Medicine } from './hands.ts';
import { mealPart } from './meals.ts';
import { meant, namesOne, saysMedicine } from './medicine.ts';
import { worthIn } from './numbers.ts';

const DAY = 1440, list = (s: string): string[] => s.split(' ');
/** A word as it is compared: small, and in Latin letters without accents. Signs of other scripts are a part of their word. */
const bare = (w: string): string => (/\p{Script=Latin}/u.test(w) ? w.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/ß/g, 'ss') : w.normalize('NFC'));
type Sign = 'u' | 'n' | 'h' | 'q' | 'a' | 't' | 'o' | 'f' | 'm' | 'x';   // unit, number, half, quarter, and, article, of, a length and a half, more or less than the number behind it, no clear word
const FIXED = new Map<string, [Sign, number]>();
const put = (sign: Sign, value: number, words: string): void => { for (const w of list(words)) FIXED.set(bare(w), [sign, value]); };
put('u', 1, 'minute minutes min mins mn mint minutinhos minuto minutos minuti minuten minut minat मिनट मिनिट'); put('u', 60, "hour hours hr hrs h hs ghnte horinha horitas hora horas heure heures stunde stunden std ora ore ghanta ghnta ghante ghanto ghanton घंटा घंटे घंटों घण्टा घण्टे"); put('u', DAY, 'day days din dino दिन दिनों dia dias jour jours tag tage tagen giorno giorni'); put('u', 7 * DAY, 'week weeks hafta hafte हफ्ता हफ्ते हफ़्ता हफ़्ते semana semanas semaine semaines woche wochen settimana settimane');
put('h', 0.5, 'half aadha aadhe adha adhe aadhi आधा आधे आधी media medio meia meio demi demie halb halbe halben halbes mezza mezzo mezz ½'); put('q', 0.25, "quarter quarters cuarto cuartos quarto quartos quart quarts viertel quarti ¼");
put('t', 1, "a an the un una uno unos'x um uma une ein eine einen einer eines einem el la il lo le l l' un' un ek एक am");
put('a', 0, 'and & + aur और y e et und plus'); put('o', 0, "of de d d' di da do del von"); put('n', 0.75, 'dreiviertel');
put('f', 1.5, 'dedh derh डेढ़ डेढ anderthalb eineinhalb einundeinhalb'); put('f', 2.5, 'dhai dhaai adhai ढाई अढ़ाई zweieinhalb zweiundeinhalb'); for (const [w, n] of [['drei', 3], ['vier', 4], ['fünf', 5], ['sechs', 6]] as const) put('f', n + 0.5, `${w}einhalb ${w}undeinhalb`);
put('m', 0.5, 'saadhe sadhe sade साढ़े साढे'); put('m', 0.25, 'sawa sava सवा'); put('m', -0.25, 'paune paun pauna पौने पौन पौना');
put('x', 0, "or few some several couple about around roughly approx approximately maybe perhaps ~ least most almost nearly over under more less than between to well bit little long shortly just soon early enough while time sometime kuch lagbhag kareeb karib takriban shayad ya thoda thodi thode zyada kam der कुछ लगभग करीब तकरीबन शायद या थोड़ा थोड़ी थोड़े देर ज़्यादा काफी काफ़ी kaafi kafi algunos algunas unos unas par aproximadamente alrededor quizas o u poco rato mas menos bastante mucho casi tiempo alguns algumas uns umas cerca talvez ou pouco mais menos quase bem bastante tempo quelques environ peut-etre peu plus moins presque bien longtemps moment oder paar einige etwa ungefahr circa ca vielleicht kurz lange bisschen mindestens knapp gut rund rechtzeitig alcuni alcune qualche paio forse po largo larga poco piu meno quasi molto ben un-paio tempo prima-o-poi");
FIXED.delete("unos'x"); put('x', 0, 'unos unas');
/** One word that is two or three. */
const GLUED: Record<string, [Sign, number][]> = { viertelstunde: [['q', 0.25], ['u', 60]], dreiviertelstunde: [['n', 0.75], ['u', 60]], halbstunde: [['h', 0.5], ['u', 60]], 'demi-heure': [['h', 0.5], ['u', 60]], mezzora: [['h', 0.5], ['u', 60]], unora: [['t', 1], ['u', 60]], einviertelstunden: [['x', 0]] };

interface Token { w: string; at: number; to: number; signs?: [Sign, number][] }
/** Hindi numbers as they are typed, that are other words elsewhere: "do", "char", "sat". They count right before a word for time only. */
const TYPED: Record<string, number> = { do: 2, tin: 3, teen: 3, char: 4, chaar: 4, panch: 5, che: 6, chhe: 6, cheh: 6, sat: 7, saat: 7, ath: 8, aath: 8, nau: 9, no: 9, das: 10, 'छे': 6, 'छः': 6, 'छह': 6 }, INDIA_TIME = /^(?:gha?nt\p{L}*|mint?|minat|mins?|minutes?|din|haft\p{L}*|घ[\p{L}\p{M}]*|मि[\p{L}\p{M}]*|दिन|ह[\p{L}\p{M}]*)$/iu;
const signsOf = (w: string, after: string | undefined, next?: string): [Sign, number][] | undefined => {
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
const numbered = (w: string): number | undefined => { const a = byRule().get(bare(w).replace(/\s+/g, ' ')), b = worthIn(w, ['hi', 'es', 'pt', 'fr']); return a !== undefined && b !== undefined && a !== b ? undefined : a ?? (b && b <= 5000 ? b : undefined); };

/** The parts of a length, as signs. The longest comes first, each has a unit of its own, and nothing may be left. */
const PARTS: [RegExp, (n: number[]) => number][] = [
  [/^nat?hu/, ([n, , ...r]) => (n + 0.5) * r.at(-1)!], [/^nanqu/, ([n, , k, , u]) => (n + k / 4) * u], [/^nat?qu/, ([n, ...r]) => (n + 0.25) * r.at(-1)!], [/^nhu/, ([n, h, u]) => (n + h) * u],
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

const L = '(?<![\\p{L}\\p{M}\\d])', R = '(?![\\p{L}\\p{M}\\d])', word = (s: string, flags = 'giu'): RegExp => new RegExp(`${L}(?:${s})${R}`, flags);
const BEFORE = word("before(?:hand)?|earlier|ahead|prior|in advance|pehl[aei]|pahl[ei]|पहले|antes|avant|[àa] l'avance|d'avance|vorher|davor|zuvor|fr[üu]her|vor|prima|(?:(?:in|di) )?anticipo|(?:(?:de|con) )?(?:antelaci[oó]n|anticipaci[oó]n)|(?:(?:de|com) )?anteced[eê]ncia");
/** Behind it: "before it", "vor dem". The article goes with it, and the name stays. */
const OF = /^\s+(?:of time|it|that|then|the|my|to|del|de la|de|do|da|du|le|la|l'|dem|der|den|meinem|dello|della|dell'|di|usse|us se)(?![\p{L}\p{M}])/iu;
/** The words that ask for it, in the languages we answer in. */
const ASK = word(`remind(?:ing)? me(?: about it| of it| of| to| that)?|(?:set|give me|send me|with|add|need|want|and) (?:an?|the|any) (?:reminder|alert|alarm)(?: for)?|(?:an? )?(?:reminder|alert)s?|yaad (?:(?:mat|na|nahi|nahin|bhi) )?(?:dila\\p{L}*|kara\\p{L}*|dilw\\p{L}*)(?: (?:do|dena|dijiye|dijiyega|mujhe|chahiye))?|(?:remind|reminder|alert) (?:mat )?(?:kar\\p{L}*|dena|do|chahiye|set)(?: (?:do|dena|dijiye))?|(?:bata|bol|bataa)(?:na|ne|do|o)?(?: (?:dena|do|dijiye|dijiyega))?|(?:रिमाइंडर|रिमाइंड)(?: (?:मत )?(?:कर[\\p{L}\\p{M}]*|दे[\\p{L}\\p{M}]*|चाहिए|लगा[\\p{L}\\p{M}]*))?|बता(?:ना|ने|ओ)?(?: (?:देना|दो|दीजिए|दीजिएगा))?|sag\\p{L}*(?: mir)?|gib mir|याद (?:(?:मत|ना|न|नहीं|भी) )?(?:दिला[\\p{L}\\p{M}]*|करा[\\p{L}\\p{M}]*)(?: (?:दो|देना|दीजिए|दीजिएगा|मुझे))?|(?:me |melo |que me )?recu[eé]rd[ea]\\p{L}*(?: de)?|(?:me |que me )?av[ií]s[ea]\\p{L}*(?: de)?|recordarme(?:lo)?|recordatorio|aviso|(?:que )?(?:me )?lembr[ea]\\p{L}*(?:-me)?(?: de| do| da)?|lembrete|(?:me |le |la )?rappel\\p{L}*(?:-le)?(?:[- ]moi)?(?: de)?|pr[ée]v(?:iens|enez|enir|enue?s?)[- ]?(?:moi)?(?: de)?|(?:mich )?erinner\\p{L}*(?: mich)?(?: bitte)?(?: daran| an(?: den| die| das)?)?|ricord[aei]\\p{L}*(?: di| del| della)?|avvis[aei]\\p{L}*(?: di| del| della)?|promemoria|mi (?:ricordi|avvisi)|(?:me )?(?:lo )?recuerdes?`);
/** Whatever takes it back. "No" before a day is Portuguese for "on the". */
const NOT = word("never ?mind|leave it|forget it|scrap|delete|remove|turn off|switch off|nah|nope|dnt|d[ée]jal[oa]|tampoco|evit[ae]\\p{L}*|deixa|arr[êe]te\\p{L}*|laisse\\p{L}*|smett\\p{L}*|lascia\\p{L}*|lass (?:es|gut|das|mal)|h[öo]r auf|rehne d\\p{L}*|रहने द[\\p{L}\\p{M}]*|chhod\\p{L}*|छोड़[\\p{L}\\p{M}]*|not|n't|\\p{L}+n['’]t|dont|never|without|cancel|skip|stop|forget|no(?! (?:s[áa]bado|domingo|dia|s[áa]b|dom)(?!\\p{L}))|none|nobody|nothing|ness?un\\p{L}*|nessun\\p{L}*|ning[uú]n\\p{L}*|nenhum\\p{L}*|aucun\\p{L}*|nada|nulla|niente|rien|nichts|kabhi|कभी|nahi|nahin|nahee|mat|bina|na(?= yaad| dila)|नहीं|नही|मत|बिना|ना|न|sin|nunca|n[ãa]o|sem|nem|pas|sans|jamais|inutile|nicht|kein\\p{L}*|ohne|nie|niemals|non|senza|mai(?= ricord)|instead of|rather than");
const FILLER = word("bescheid|con|com|avec|with|mir|dir|du|mich|dich|kannst|k[öo]nntest|puedes|puede|pode|peux-tu|pouvez-vous|merci|puoi|ko|को|से|mera|meri|koi|कोई|कृपया|kripya|please|pls|kindly|also|and|aur|y|e|et|und|then|again|just|exactly|only|mujhe|mujhko|मुझे|मुझको|और|bitte|genau|auch|por favor|tambi[ée]n|s'il (?:vous|te) pla[îi]t|svp|aussi|per favore|anche|there(?:'s| is)?|need(?:ed)?|to|i|do|me|can|could|you|would|want|need|es|braucht|il n'y a|pas besoin(?: de)?|hace falta|precisa|necesit\\p{L}*|quiero|quero|je|ne|veux|voglio|ich|will|bisogno|che|que|de|di|serve|ki|zaroorat|zarurat|की|ज़रूरत|है|hai|chahiye|c'è|hay|h[áa]|keine?|brauche|ist|n[öo]tig|wo|it|bhi|भी|mi|ho|se|usse|उससे|इससे|isse|uske|उसके|the|a|an|una?|uma?|une?|eine?n?");

/** `minutes`: the length, understood to its last word. Without it `words` were not, and are to be named. `rest`: the sentence without them. `own`: something to do by itself, so long before something else. */
export interface Ahead { rest: string; words: string; minutes?: number; own?: true }
const is = (t: Token, sign: Sign): boolean => !!t.signs?.some(([s]) => s === sign);
/** "Std.", "Min.": the stop belongs to the short word. */
const dot = (all: Token[], i: number, last = false): boolean => all[i].w === '.' && !!all[i - 1] && is(all[i - 1], 'u') && all[i - 1].to === all[i].at && (!!all[i + 1]?.signs || last);
/** What is given or dripped, in the words that the lists for medicines leave out. In doubt it is one. */
const JAB = /(?<!\p{L})(?:jabs?|shots?|vaccin\p{L}*|vacun\p{L}*|vacin\p{L}*|impf\p{L}*|chemo\p{L}*|quimio\p{L}*|inye\p{L}*|inje\p{L}*|iniezion\p{L}*|spritzen?|piq[uû]\p{L}*|gocce|gotas|gouttes|tropfen|sui|kadha|ors|pastill\p{L}*|p[ií]ldoras?|comprimid\p{L}*|tabletten?|dawai?|teeka|kemo)(?!\p{L})|सुई|टीका|काढ़ा|दवा/iu;
const spans = (re: RegExp, s: string): [number, number][] => [...s.matchAll(re)].map((m) => [m.index, m.index + m[0].length]);
/** undefined: nobody asked to be reminded so long before something, or it is about a medicine or a meal, or it is only a "before" that says when. */
export function aheadIn(said: string, medicines: Medicine[] = []): Ahead | undefined {
  let text = said.normalize('NFC').trim(); const before0 = spans(BEFORE, text); if (!before0.length || !spans(ASK, text).length) return undefined;
  if (JAB.test(text) || saysMedicine(text) || namesOne(text) || meant(text, medicines).length || mealPart(text) || /(?<!\p{L})(?:take|taking|breakfast|lunch|dinner|supper|meals?|food|khana|khane|nashta)(?!\p{L})/iu.test(text)) return undefined;
  text = text.replace(/[’‘`´]/g, "'");
  const tokens: Token[] = [...text.matchAll(/\d+(?:[.,]\d+)?|\p{L}[\p{L}\p{M}]*(?:-\p{L}[\p{L}\p{M}]*)*'?|[^\s]/gu)].map((m) => ({ w: m[0], at: m.index, to: m.index + m[0].length }));
  for (const [i, t] of tokens.entries()) { const all = signsOf(t.w, tokens[i - 1]?.w, tokens[i + 1]?.w); if (all) t.signs = all; }
  // Each "before", with the words of a length in front of it.
  const asks = spans(ASK, text), found: { at: number; to: number; minutes?: number; torn?: true; of?: true }[] = [];
  for (const [b, e] of spans(BEFORE, text)) {
    const end = tokens.findIndex((t) => t.at >= b), upto = end < 0 ? tokens.length : end; let i = upto; while (i > 0 && (tokens[i - 1].signs || /^[-–/]$/.test(tokens[i - 1].w) || dot(tokens, i - 1, i === upto)) && !asks.some(([x, y]) => tokens[i - 1].at < y && tokens[i - 1].to > x)) i--;
    while (i < upto && (is(tokens[i], 'a') || is(tokens[i], 'o'))) i++;
    const mine = tokens.slice(i, upto).filter((t) => t.w !== '.'); if (!mine.some((t) => is(t, 'u') || is(t, 'x') || is(t, 'f'))) continue;
    const of = OF.exec(text.slice(e)); const got = measured(mine, text), odd = got.minutes === undefined && is(mine[0], 'u') && i > 0 && /^\p{L}/u.test(tokens[i - 1].w) && !asks.some(([x, y]) => tokens[i - 1].at < y && tokens[i - 1].to > x) ? tokens[i - 1] : mine[0];      // a number that we do not know is named with it
    found.push({ at: odd.at, ...(alone(tokens, i, text, asks) ? {} : { torn: true as const }), to: e + (of ? of[0].length : 0), ...(of ? { of: true as const } : {}), ...got });
  }
  if (!found.length) return undefined;
  const nots = spans(NOT, text), one = found.length === 1 && asks.length === 1 ? found[0] : undefined, first = Math.min(asks[0][0], found[0].at), last = Math.max(asks.at(-1)![1], found.at(-1)!.to);
  /** What is left of a piece without the words that say nothing. */
  const left = (a: number, b: number, more: [number, number][] = []): string => { let s = text.slice(a, b); for (const [x, y] of [...FILLED(text), ...more]) if (x >= a && y <= b) s = s.slice(0, x - a) + ' '.repeat(y - x) + s.slice(y - a); return s.replace(/[\s.,;:!?¿¡…–—-]+/g, ''); };
  const words = (a: number, b = text.length): string => (b < text.length ? text.slice(a, b).replace(OFF, '') : text.slice(a, b)).replace(/^[\s,.;:!?…–—-]+|[\s,.;:!?…–—-]+$/g, ''), own = (): Ahead => ({ rest: tidy(text), words: words(first, last), own: true });
  const stops = spans(STOP, text), known = one && !one.torn && !nots.length ? one.minutes : undefined, got = (rest: string, w: string, minutes?: number): Ahead => ({ rest: tidy(rest), words: w, ...(minutes === undefined ? {} : { minutes }) });
  // "Dentist on Friday at 5 pm, remind me an hour before": the clause of the reminder is the last one, and every word of it and behind it has to be known.
  if (left(0, first, nots)) {
    const stop = stops.filter(([, b]) => b <= first).at(-1)?.[1] ?? 0; let from = first; for (let was = -1; was !== from;) { was = from; for (const [a, b] of [...FILLED(text), ...nots]) if (a >= stop && a < from && !text.slice(b, from).trim() && b <= from) from = a; }
    const touches = !!left(stop, from, nots), joined = /(?<!\p{L})(?:and|aur|और|y|e|et|und|se|से)(?!\p{L})/iu.test(text.slice(from, first));
    // With no stop between them, the reminder begins behind an hour, a day or an "and". "Tell Asha to remind me" is no such thing.
    if (touches && !joined && !HOUR_ENDS.test(text.slice(stop, from).trim())) { if (!stop || !left(0, stop)) return own(); from = stop; }
    else if (!touches) from = Math.max(stop, 0);
    const clean = !left(from, first) && (!one || !left(Math.min(asks[0][1], one.to), Math.max(asks[0][0], one.at))) && !left(last, text.length);
    return got(text.slice(0, from), words(from), clean ? known : undefined);
  }
  // "Remind me an hour before the dentist on Friday at 5 pm": what stands behind it is the thing, or between it and the asking.
  // "…, never mind", "… before 5": nothing is named behind it, so it is about what was said last, or about nothing.
  const from = nots.some(([, b]) => b <= first) ? 0 : first, after = text.slice(last); if (left(last, text.length) && ((nots.some(([a]) => a >= last) && !/\d/.test(after)) || !/\p{L}/u.test(left(last, text.length, nots)))) return got('', words(from));
  if (!one) return got(after, words(from, last));
  const early = asks[0][0] < one.at, a = early ? asks[0][1] : one.to, b = early ? one.at : asks[0][0], between = left(a, b), behind = left(last, text.length);
  // "Reminder: dentist on Friday at 5 pm, an hour before."
  if (between && early) return !behind && stops.some(([x, y]) => x >= a && !left(y, b)) ? got(text.slice(a, b), words(b), known) : own();
  if (between) return behind ? own() : got(text.slice(a, b), words(first, one.to), known);
  // "…, I mean two": behind the thing only its day or its hour may follow a stop. The rest is named.
  const odd = stops.find(([x, y]) => x > last && left(last, x) && left(y, text.length) && !HOUR_ENDS.test(text.slice(y).replace(/[\s.!?]+$/, '')));
  // "Remind me an hour before. Actually two hours." Said about the reminder, and not a thing of its own that would move the dentist to two hours from now.
  if (SECOND.test(after)) return got('', words(from));
  return odd ? got(text.slice(last, odd[0]), `${words(from, last)} … ${words(odd[1])}`) : got(after, words(from, last), known);
}
/** Where one part of a sentence ends. The point of an hour, a short word or a number is none. */
const STOP = /[,;:!?](?=\s|$)|[¿¡]|(?:\.{2,}|…)|\.(?=\s|$)|\s[–—-]\s/gu;
/** A second thought about what was just said. */
const SECOND = /^[\s,.;:!?…–—-]*(?:actually|i mean|i meant|sorry|wait|no wait|rather|make (?:it|that)|mejor|quiero decir|perd[oó]n|melhor|quer dizer|desculpa|plut[oô]t|je veux dire|pardon|eigentlich|besser|ich meine|meglio|anzi|scusa|volevo dire|matlab|balki|मतलब|बल्कि)(?![\p{L}\p{M}])/iu;
const HOUR_ENDS = /(?:\d|(?<!\p{L})(?:[ap]\.?m\.?|h|hrs?|uhr|baje|o'clock|heures?|horas?|ore|tarde|noche|noite|manh[ãa]|ma[ñn]ana|pomeriggio|sera|soir|matin|morgens?|abends?|today|tomorrow|tonight|noon|\p{L}+day|kal|aaj|hoy|hoje|amanh[ãa]|demain|domani|heute|(?:frei|sams|sonn|mon|diens|donners)tag|mittwoch|viernes|s[áa]bado|domingo|lunes|martes|mi[ée]rcoles|jueves|(?:lun|mar|mercre|jeu|vendre|same)di|dimanche|(?:luned|marted|mercoled|gioved|venerd)[ìi]|sabato|domenica|sexta|segunda|ter[çc]a|quarta|quinta)|बजे|कल|आज)$/iu;
const THANKS = word("thanks?(?: you)?|thx|ok(?:ay)?|sir|madam|gracias|obrigad[oa]|merci|danke|grazie|shukriya|dhanyavaad|शुक्रिया|धन्यवाद|por favor|lo|la|le|es|me lo|c'est|si");
const FILLED = (text: string): [number, number][] => [...spans(FILLER, text), ...spans(THANKS, text)];
/** What stands in front of the length: the beginning, a stop, the asking or a word that says nothing. Never one more word of a length, also behind a stop: "10, 15 minutes", "one hr. and thirty minutes". The hour of the thing itself is none. */
function alone(all: Token[], i: number, text: string, asks: [number, number][]): boolean {
  let k = i - 1; while (k >= 0 && (/^[.,;:!–—-]$/.test(all[k].w) || is(all[k], 'a'))) k--; const t = all[k]; if (!t || asks.some(([a, b]) => t.at < b && t.to > a)) return true;
  if (t.signs && !/(?<!\p{L})(?:à|às|as|las|la|alle|ore|at|um|by|@)\s*\d{1,2}(?:[:.h]\d{0,2})?\s*h?$/iu.test(text.slice(0, t.to))) return false;
  return k < i - 1 || spans(FILLER, text).some(([a, b]) => t.at >= a && t.to <= b);
}
const OFF = /\s+(?:the|my|del|de la|do|da|du|le|la|l'|dem|der|den|dello|della|dell'|di|de)$/iu;
const measured = (all: Token[], text: string): { minutes?: number } => {
  const out: { sign: Sign; n: number }[] = [], words = (x: Token): boolean => is(x, 'n') && !/\d/.test(x.w);
  for (let i = 0; i < all.length; i++) {
    const t = all[i]; if (!t.signs) return {};
    if (/^\d+$/.test(t.w) && all[i + 1]?.w === '/' && all[i + 2]) { const f = Number(t.w) / Number(all[i + 2].w); if (!(f > 0 && f < 1)) return {}; if (out.at(-1)?.sign === 'n') out.at(-1)!.n += f; else out.push({ sign: 'n', n: f }); i += 2; continue; }
    // Number words beside each other are one number, if our own table says so: "twenty five", "treinta y cinco".
    let j = i; if (words(t)) for (let k = Math.min(all.length, i + 4); k > i + 1; k--) { const part = all.slice(i, k), n = words(part.at(-1)!) && part.every((x) => words(x) || is(x, 'a') || is(x, 't')) ? numbered(text.slice(t.at, part.at(-1)!.to)) : undefined; if (n !== undefined) { out.push({ sign: 'n', n }); j = k - 1; break; } }
    if (j > i) { i = j; continue; } for (const [sign, n] of t.signs) out.push({ sign, n });
  }
  // "1.30 hours" is an hour and a half to most who write it, and 78 minutes to a machine.
  if (all.some((x) => /[.,]\d/.test(x.w) && !/[.,](?:\d|25|50|75)$/.test(x.w))) return {}; const minutes = lengthOf(out); return minutes === undefined ? {} : { minutes };
};
const tidy = (raw: string): string => raw.replace(/\s+/g, ' ').replace(/^[\s,.;:!?…–—-]+|[\s,;:…–—-]+$/g, '').replace(/(?:[\s,]+(?:thanks?(?: you)?|thx|please|gracias|obrigad[oa]|merci|danke|grazie|bitte|ok(?:ay)?))+[\s.!?]*$/iu, '').replace(/([.!])[\s.,!?]+$/, '$1').replace(/[\s?]+$/, '');

/** Which of these gets it: the one thing that came of the sentence, with a day. Of several, none. */
const target = (deeds: Deed[]): Deed | undefined => { if (deeds.length !== 1) return undefined; const all = deeds.filter((d) => (d.do === 'event' || d.do === 'task' || d.do === 'move') && d.dose === undefined && (d.when.at || d.when.day || d.repeat)); return all.length === 1 ? all[0] : undefined; };
/** One that has a day and no hour can be reminded of whole days before. An hour before no hour is nothing. */
export const takesAhead = (deeds: Deed[], minutes: number): boolean => { const t = target(deeds); return !!t && (!!t.when.at || t.do === 'move' || minutes % DAY === 0); };
export const withAhead = (deeds: Deed[], minutes: number): Deed[] => { const t = target(deeds); return !t || !takesAhead(deeds, minutes) ? deeds : deeds.map((d) => (d === t ? { ...d, ahead: minutes } : d)); };
const asked = (q: Asks, m: number): Asks => ({ ...q, options: q.options.map((o) => ({ ...o, ...(o.deeds ? { deeds: withAhead(o.deeds, m) } : {}), ...(o.pending && 'deed' in o.pending ? { pending: { ...o.pending, deed: { ...o.pending.deed, ahead: m } } } : {}) })), ...(q.pending && 'deed' in q.pending ? { pending: { ...q.pending, deed: { ...q.pending.deed, ahead: m } } } : {}), ...(q.next ? { next: q.next.map((x) => asked(x, m)) } : {}) });
/** The answer to the rest, with the reminder on it and on whatever is still asked. */
export const onAnswer = (a: Answer, m: number): Answer => ({ ...a, deeds: withAhead(a.deeds, m), ...(a.question ? { question: asked(a.question, m) } : {}) });
/** Is a medicine in it after all? Then the sentence goes the way of every medicine, whole. So does one of which nothing was filed and whose hours are asked about: that is how a name that may be a medicine is asked, and the reminder belongs to what is named there. */
export const dosed = (a: Answer): boolean => a.deeds.some((d) => d.dose !== undefined) || (a.question ? (!a.deeds.length && !!a.question.aside && !!a.question.rings?.length) || [a.question, ...a.question.next ?? []].some((q) => (q.pending && 'deed' in q.pending && q.pending.deed.dose !== undefined) || q.options.some((o) => o.tablet || o.deeds?.some((d) => d.dose !== undefined))) : false);
