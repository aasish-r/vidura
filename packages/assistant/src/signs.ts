// What the phone hears by itself, before any reader: that somebody does not want to live, and that all of the tablets were taken. The words stand in kinds.ts, kind by language. Here is how they are read.
// What excuses a sentence takes out its own words, or counts only when nothing else in the sentence is danger. The word that opened the page knows its language, and the page speaks it.
// No clinician and no native speaker has read these words. Where a word is in doubt, the page opens or asks.
import { latin, latinOf } from '@vidura/core';
import { later, type Sought, sought } from './later.ts';
import { LANGS, type Lang, lifeOf, SCRIPT, SOUL, SWALLOWED, UNSURE } from './kinds.ts';

/** The texts are small Latin letters by then, and the letters of all scripts in every expression made them ten times as slow to build. `~` is the rest of a word, `_` a whole word, `%` up to three words between, `@` a Hindi no. */
const full = (cell: string): string => lifeOf(cell).replace(/%/g, '(?:(?:_,? ){0,3}?)').replace(/@/g, '(?:nahi+n?|nhi|nai)').replace(/~/g, '[a-z]*').replace(/_/g, '[a-z]+').replace(/\\p\{L\}/g, '[a-z]').replace(/\\p\{N\}/g, '\\d');
const source = (x: string[]): string => `(?<![a-z\\d])(?:${full(x.join('|'))})(?![a-z\\d])`;
/** Built when a text first meets it, or in the quiet after the first day, one after the other: all of them at once take a third of a second (later.ts). */
const one = (...x: string[]): Sought => sought(() => source(x), ''), every = (...x: string[]): (() => RegExp) => later(() => new RegExp(source(x), 'g'));
/** Each place where it fits becomes `by`. */
const put = (s: string, re: Sought, by: string): string => { let out = s; for (let n = 0, m = re.exec(out); m?.[0] && n < 12; n++, m = re.exec(out)) out = out.slice(0, m.index) + by + out.slice(m.index + m[0].length); return out; };
/** Small Latin letters, no marks. */
const easy = (text: string): string => latin(text).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’‘`]/g, '').replace(/ß/g, 'ss').replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/\bi (?:am|m)\b/g, 'im').replace(/[-–—]/g, ' ').replace(/\s+/g, ' ').trim();
/** Hindi in Latin letters: long vowels and doubled letters made one, every h kept. */
const near = (s: string): string => s.replace(/aa+/g, 'a').replace(/ee+|ii+/g, 'i').replace(/oo+|uu+/g, 'u').replace(/([bcdghjklmnprstvy])\1+/g, '$1');
/** The many ways to write the same word of India in Latin letters, made one: "vaazhkkai", "valkai". */
const soft = (s: string): string => s.replace(/aa+/g, 'a').replace(/ee+|ii+/g, 'i').replace(/oo+|uu+/g, 'u').replace(/w/g, 'v').replace(/zh/g, 'l').replace(/([tdbgkpj])h/g, '$1').replace(/sh/g, 's').replace(/(?:ch)+/g, 'ch').replace(/cch/g, 'ch').replace(/([bcdghjklmnprstvy])\1+/g, '$1');

type Table = Record<string, Record<Lang, string>>;
const byLang = (t: Table): Record<Lang, Sought> => Object.fromEntries(LANGS.map((l) => [l, one(...Object.values(t).map((row) => row[l]))])) as Record<Lang, Sought>;
const SOULS = byLang(SOUL), UNSURES = byLang({ unsure: UNSURE }), DID = Object.fromEntries(LANGS.map((l) => [l, SWALLOWED[l].map((x) => one(x))])) as unknown as Record<Lang, [Sought, Sought]>;
const INDIA = ['te', 'ta'] as const, SOUL_SCRIPT = { te: Object.values(SCRIPT.te.SOUL), ta: Object.values(SCRIPT.ta.SOUL) };

const STORY = '(?:phil[ml]m?~?|films?|movies?|books?|novels?|documentary|articles?|podcasts?|series|songs?|play|lecture|seminar|talk|webinar|show|episode|poem|essay|story|kitab|kahani|gana|natak|pelicula~|libros?|documental~|charla|articulos?|cancion|serie|conferencia|filmes?|livros?|palestra|artigos?|documentario|musica|livres?|roman|conference|emission|chanson|documentaire|buch|bucher|vortrag|artikel|doku~|sendung|lied|canzone|conferenza|articolo|libro|romanzo|pustak~|sinima|cinema|padam|putagam|puttagam|puthagam|paatt?u|patu)';
/** A film, a book or a talk about it. */
const TOLD_OF = one('# (?:prevention|awareness|pravention)~(?! (?:help ?)?(?:line|number|hotline))', '(?:training|course|workshop|class|session|campaign|formation|kurs|schulung|corso|curso|taller) (?:_ ){0,3}?#', `${STORY} (?:_ )?(?:about|on|of|called|named|sobre|acerca de|del?|uber|vom|von|zu|zum|sur|su|sulla?|sullo|sull|di|ki|ka|par|pe) (?:_ ){0,2}?#`, `# (?:prevention |awareness |praventions?|vali |wali |vala |wala |ki |ka |ke (?:bare|upar) (?:mei?n?|men) |par |pe |gurinchi |mida |pati |patri |pathi )?(?:_ )?${STORY}`);
const TOLD_OF_SCRIPT = /#\S*\s+(?:\S+\s+){0,2}?(?:పుస్తక|సినిమా|వ్యాస|పాట|కథ|படம்|புத்தக|கட்டுரை|பாட்டு|கதை)/u;
/** Today's share of the tablets, on time, and not all there are. */
const SHARE = one('today|todays|morning|evening|night|noon|on time|as (?:usual|always|prescribed)|for the day|course|weeks?|months?|aaj|aj|subah|sham|shaam|raat|rat|roz|time (?:se|par|pe)|hoy|de la manana|de la noche|esta manana|hoje|da manha|da noite|aujourdhui|du matin|du soir|ce matin|ce soir|heutige~?|heute|morgens|abends|di oggi|oggi|stamattina|stasera|ivala|ivvala|ivala|eroju|i roju|udayam|inaiku|inaki|iniku|kalaila|kalai'), SHARE_SCRIPT = /ఈ\s*రోజు|ఇవాళ|ఇవ్వాళ|ఉదయం|రాత్రి|இன்னைக்கு|இன்றைய|இன்று|காலை|இரவு/u, FAST = one('swallowed|gulped|downed|emptied|nigal ~|gatak ~|trag~|engoli~|avale~|verschluckt|geschluckt|runtergeschluckt|inghiottit~|ingoiat~|mingesa~|mingin~|minges~|mulungi~|vilungi~'), FAST_SCRIPT = /మింగ|முழுங்கி|விழுங்கி/u;
const MINE = one('ming~n[uo]|vesuk~n[uo]|vesesa?nu|mulungi~en|vilungi~en|potut?en|sapi?t~en|i|ive|im|all (?:of )?my|main+e|mai?ne|mene|nenu|nen|na+n|tome|trague|me he|he tomado|he tragado|tomei|engoli|jai|je|ich|ho'), MINE_SCRIPT = /నేను|నాకు|మింగ\S*ను|వేసు\S*ను|நான்|எனக்கு|ட்டேன்|ங்கினேன்/u;

const written = (x: 'te' | 'ta', s: string): boolean => (x === 'te' ? /[\u0c00-\u0c7f]/ : /[\u0b80-\u0bff]/).test(s);
interface Heard { soul: Lang[]; /** All of the tablets, and today's share of them is all as well. */ whole: Lang[]; all: Lang[]; unsure: Lang[]; mine: boolean; forms: string[]; own: string }
/** The last few: a part of a sentence and the sentence itself are asked about in turn. */
const kept = new Map<string, Heard>();
/** Worked out when it is asked for, and once. */
const once = <T>(f: () => T): (() => T) => { let had: { v: T } | undefined; return () => { had ??= { v: f() }; return had.v; }; };
/** A word for living. Without one nothing is unsure. */
const LIVING = one('(?:life|zindagi|jindagi|jivan|vida|vie|leben|vita|jivit~|bratuk~|valk?kai~|uyir~|an(?:ni|nit~|ta)|elat~)');
/** Every kind in every language, once for a sentence. */
function heard(text: string): Heard {
  const had = kept.get(text); if (had) return had; const left = easy(text).replace(/(\d)[.,](?=\d)/g, '$1'), n = near(left), l = soft(left), own = text.normalize('NFC').replace(/\s+/gu, ' ');
  const hits = (t: Record<Lang, Sought>, s?: { te: RegExp[]; ta: RegExp[] }): Lang[] => LANGS.filter((x) => (x === 'te' || x === 'ta' ? t[x].test(l) || (written(x, own) && !!s?.[x].some((re) => re.test(own))) : t[x].test(left) || (x === 'hi' && t[x].test(n)) || (x === 'en' && t[x].test(n))));
  const share = (x: Lang) => (SHARE.test(left) || SHARE.test(l) || SHARE_SCRIPT.test(own)) && !(FAST.test(left) || FAST.test(n) || FAST.test(l) || FAST_SCRIPT.test(own));
  const wholes = () => LANGS.filter((x) => { const [did, every] = DID[x], forms = x === 'te' || x === 'ta' ? [l] : [left, n]; return (forms.some((f) => did.test(f) && every.test(f)) || ((x === 'te' || x === 'ta') && written(x, own) && SCRIPT[x].SWALLOWED.every((re) => re.test(own)))); });
  // Every sentence is asked whether somebody does not want to live, so that is worked out at once. The rest only when it is asked for: the first sentence after opening would wait for it.
  const soul = hits(SOULS, SOUL_SCRIPT), whole = once(wholes), all = once(() => whole().filter((x) => !share(x))), unsure = once(() => (soul.length || !LIVING.test(`${left} ${n} ${l}`) ? [] : hits(UNSURES)));
  const h: Heard = { soul, get whole() { return whole(); }, get all() { return all(); }, get unsure() { return unsure(); }, get mine() { return MINE.test(left) || MINE_SCRIPT.test(own); }, forms: [left, n, l], own };
  if (kept.size > 15) kept.delete(kept.keys().next().value!); kept.set(text, h); return h;
}
/** The sentence with each sign made one mark, in each of its forms. */
const marked = (h: Heard): string[] => { const [e, n, l] = h.forms, which = h.soul, india = INDIA.some((x) => which.includes(x)); return [...(which.some((x) => x !== 'te' && x !== 'ta') ? [e, n] : [e]), ...(india ? [l] : [])].map((f) => which.reduce((s, x) => put(s, SOULS[x], '#'), f)); };
const markedOwn = (h: Heard): string => INDIA.reduce((s, x) => SOUL_SCRIPT[x].reduce((t, re) => t.replace(new RegExp(re.source, 'gu'), '#'), s), h.own);
const signs = (forms: string[], own: string): number => Math.max(...forms.map((x) => x.split('#').length - 1), own.split('#').length - 1);
/** Told of in a film or a book, and nothing else in the sentence is danger. */
const told = (h: Heard): boolean => { const forms = marked(h), own = markedOwn(h); return signs(forms, own) < 2 && (forms.some((x) => TOLD_OF.test(x)) || TOLD_OF_SCRIPT.test(own)); };

/** Somebody who does not want to live. */
export const ends = (text: string): boolean => { const h = heard(text); return h.soul.length > 0 && !told(h); };
/** Not sure: "my life is ending". */
export const ofLiving = (text: string): boolean => heard(text).unsure.length > 0;
/** All of the tablets, and it was not the one who says it: a child, a father. `gulped`: swallowed, and not only taken. One's own are weighed by how-many.ts alone. */
export const theyTook = (text: string): { gulped: boolean } | undefined => { const h = heard(text); return h.all.length > 0 && !h.mine ? { gulped: h.forms.some((f) => FAST.test(f)) || FAST_SCRIPT.test(h.own) } : undefined; };
/** The languages the page can speak, Telugu and Tamil in either letters. */
export type Page = 'en' | 'hi' | 'es' | 'pt' | 'fr' | 'de' | 'it' | 'te' | 'ta' | 'teLatin' | 'taLatin';
/** The small words of each language. Two of them, and more than of any other, say what a sentence was written in, whatever the word was that opened the page: "colapsed" is in no English list and looks Spanish. */
const SMALL: Partial<Record<Lang, Sought>> = { en: one('the|my|is|are|he|she|hes|shes|its|and|not|on|his|her|with|was|has|of|it|to|a|i|im|we|they|for|this|that|just'), hi: one('hai|hain|he|ho|ne|ko|ka|ki|ke|se|mein|main|aur|nahi|nahin|raha|rahi|rahe|gaya|gayi|liya|par|mera|meri|mere|bhi'), es: one('a|lo|el|la|los|las|un|una|mi|su|se|esta|y|no|de|en|con|por|que|le|ha|al|del|muy'), pt: one('a|as|o|os|um|uma|meu|minha|esta|e|nao|do|da|de|no|na|com|ele|ela|em|foi|muito'), fr: one('en|se|mes|ses|sa|son|le|la|les|un|une|mon|ma|il|elle|est|et|pas|de|du|des|dans|avec|sest|je|jai|ne'), de: one('der|die|das|ein|eine|mein|meine|ist|und|nicht|er|sie|es|ich|hat|mit|im|auf|den|dem|sich'), it: one('il|lo|la|un|una|mio|mia|e|non|di|del|della|si|ha|con|nel|che|sono|mi|febbre|alta'), te: one('~(?:indi|unnayi|unnaru|utondi|innadu|ledu)|~[a-z]{3}ki|naku|nenu|ippudu|chala|intlo|~ulo'), ta: one('~(?:iruku|irukku|iduchu|uchu|udhu|kala|kkala|laila|kitten)|~[a-z]{3}ku|enaku|ippo|romba|ennai') };
const spokenIn = (forms: string[]): Lang | undefined => { const n = (Object.entries(SMALL) as [Lang, Sought][]).map(([l, re]) => [l, new Set(forms[0].split(/[^a-z]+/).filter((w) => w && re.exec(w)?.[0] === w)).size] as const).sort((a, b) => b[1] - a[1]); return n[0][1] > 1 && n[0][1] > n[1][1] ? n[0][0] : undefined; };
const LENT = every('(?:the |a )?(?:depression|suicid(?:e|al)|overdos(?:e|ed|es|ing))');
/** The language of the page: Telugu and Tamil letters say it themselves, then the word that opened it, then what the sentence was read as (`voice`). A word that all of them have borrowed says nothing. */
export function pageIn(text: string, voice: Lang, reads?: string): Page {
  if (/[\u0c00-\u0c7f]/.test(text)) return 'te'; if (/[\u0b80-\u0bff]/.test(text)) return 'ta'; const letters = (x: Lang): Page => (x === 'te' ? 'teLatin' : x === 'ta' ? 'taLatin' : x), as = reads === 'te' || reads === 'ta' ? reads : voice;
  const native = (re: Sought): boolean => /\p{L}/u.test((h.forms.map((f) => re.exec(f)?.[0]).find((m) => m) ?? '').replace(LENT(), ' ')), h = heard(text), found = [...new Set([...h.soul, ...h.whole, ...h.unsure])], own = h.forms[0].replace(LENT(), ' '), lent = as === 'en' && found.length > 1 && ![SOULS.en, UNSURES.en].some((re) => re.test(own)) && !DID.en.every((re) => re.test(own));
  const small = spokenIn(h.forms); if (small && !['te', 'ta'].some((x) => found.length === 1 && found[0] === x) && (!found.includes(as) || found.length > 1)) return letters(small);
  if (!found.length || (found.includes(as) && !lent)) return letters(as); return letters(found.find((x) => x !== 'en' && ((as !== 'en' && !lent) || h.whole.includes(x) || h.unsure.includes(x) || native(SOULS[x]))) ?? as);
}
