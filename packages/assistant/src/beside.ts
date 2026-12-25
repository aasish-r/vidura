// Holds the short list of ordinary words once it is here. The same rule as for the table of India: whoever needs it and does not have it has read nothing, and the sentence waits.
import { EVERYDAY, PLAIN, SHORT, WRITTEN as UNSPACED_LIST } from '#beside';
import { byAnotherName as namesAtHand } from '#names';
import { unread as atHand } from '#unread';
import { barren, holderWords, secretWords } from './numbers.ts';

/** A sentence needs a table that is not here. Whoever sees this has read nothing: the sentence waits, or it is said that it was not read. */
export class NoTable extends Error { override name = 'NoTable'; }
/** `sure`: it is told what it is, or four digits of it can be read. Everything else is a guess, and the person is asked. */
/** `row`: no name stands beside it. It is only a long row of plain words, and so is a list of ours in a request. */
export interface Unread { at: number; to: number; sure?: true; row?: true }
interface At { at: number; to: number }
/** Where a secret is named, and where something is that has one. */
export interface Named { secrets: At[]; holders: At[] }
type List = { short: [string, string][]; written: string; plain: string; everyday: string; unread: (text: string, named: Named) => Unread[]; names: (text: string) => Unread[] };
const AT_HAND: List | undefined = SHORT && atHand && namesAtHand && UNSPACED_LIST !== undefined && PLAIN !== undefined && EVERYDAY !== undefined ? { short: SHORT, written: UNSPACED_LIST, plain: PLAIN, everyday: EVERYDAY, unread: atHand, names: namesAtHand } : undefined; let list = AT_HAND;
export const listHere = (): boolean => list !== undefined;
export function words(): List { if (!list) throw new NoTable('the words beside a secret are not here'); return list; }
/** For the tests, which take it away and bring it back. */
export function setList(on: boolean): void { list = on ? AT_HAND : undefined; }
/** Fetches it. Throws when it does not come. */
export async function fetchList(): Promise<void> { if (!list) { const [m, { unread }, { byAnotherName }] = await Promise.all([import('./beside-a-secret.ts'), import('./unread.ts'), import('./by-another-name.ts')]); list = { short: m.SHORT, written: m.WRITTEN, plain: m.PLAIN, everyday: m.EVERYDAY, unread, names: byAnotherName }; } }

/** Scripts that put no space between words. */
export const UNSPACED = /[〇\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー\p{Script=Hangul}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;
/** The number on a card, by its name. */
const CARD_NUMBER = /(?<![\p{L}\p{M}])(?:(?:debit|credit|atm|bank) ?)?card(?:'s)? ?(?:number|no\.?|num|ka number)(?![\p{L}\p{M}])|(?<![\p{L}\p{M}])(?:n[uú]mero (?:de|da) (?:la )?(?:tarjeta|cart[aã]o)|num[eé]ro de (?:la )?carte|kartennummer|numero della carta|कार्ड (?:का )?(?:नंबर|नम्बर))(?![\p{L}\p{M}])/giu;
/** The short list lies in a file of its own (beside-a-secret.ts) and comes when a sentence names a secret. Without it nobody can say what is one, so nothing is read, sent or kept: the sentence waits (numbers.ts, `fillIndia`). */
let short: Set<string> | undefined;
/** Every word of it. Made when it is first needed: most days nobody names a secret. */
export const around = (): Set<string> => { const all = words().short; short ??= new Set(all.flatMap(([, x]) => x.toLowerCase().split(/\s+/)).filter(Boolean)); return short; };
/** The same for the scripts without spaces. Longest first. */
let written: string[] | undefined;
export const WRITTEN = (): string[] => { const all = words().written; written ??= all.split(/\s+/).filter(Boolean).sort((a, b) => b.length - a.length); return written; };
/** What stands beside the name of a secret and cannot be read (unread.ts). Nothing, where no secret is named and nothing that has one. Throws when one is and the rules are not here. */
export function unread(text: string): Unread[] {
  const cards = [...barren(text).matchAll(CARD_NUMBER)].map((m) => ({ at: m.index, to: m.index + m[0].length })), secrets = [...secretWords(text), ...cards].sort((a, b) => a.at - b.at), holders = holderWords(text).sort((a, b) => a.at - b.at);
  return secrets.length || holders.length ? words().unread(text, { secrets, holders }) : [];
}

/** One stem of every name that a secret may have besides PIN and password (by-another-name.ts, which decides). Too much here only fetches the list. */
const STEMS = /(?:word|palabra|palavra|mot|wort|parola|woord|ord|sana|s[lł]owo|slovo|kelime|kata|neno|sz[oó]|cuv[aâ]nt(?:ul)?|shabd|शब्द|слово|λέξη|كلمة|מילה|শব্দ|పదం|ಪದ|சொல்|വാക്ക്|શબ્દ|ਸ਼ਬਦ) ?(?:number |num |no\.? ?|#)?\d|(?:first|second) word|metamask|ledger|trezor|phantom|crypto|bitcoin|back-?up|duress|(?:panic|magic|challenge|verbal|verification|alarm|company) word|hint|seed|phrase|mn[eé]mon|wallet|(?:code|safe(?:ty)?|banking|memorable|key) ?words?|maiden|secr[eè]t|segret|semilla|semente|geheim|hemlig|hemmelig|salai|turva|palautu|tajn|gizli|titkos|rahasia|kunci|pemulihan|benih|keamanan|siri|usalama|gupt|khufiya|raaz|shaadi|s[uú]raksha|s[eé]curit|segur|sicher|sicurez|veiligh|beveilig|säkerh|sikkerh|bezpie|bezpe[cč]|biztons|g[uü]venlik|siguran|recover|recuper|r[eé]cup|herstel|wiederherst|återst|gendann|gjenopp|odzysk|pomocnicz|kluczow|obnovovac|kurtarma|helyre|codew|merk|kod(?:e)?(?:ord|fr)|clave|chave|chiave|passe|m[eé]morabl|de d[eé]part|m[aä]dchen|solter|solteir|jeune fille|nubile|meisjes|flicknamn|pi[gk]enavn|panie[nń]sk|k[iı]zl[iı]k|секретн|кодов|контрольн|тайн|таємн|фраз|восстановл|відновл|μυστικ|ασφαλ|ανάκτησ|κλειδί|سر|أمان|أمني|استرداد|استعادة|بذرة|خفیہ|سیکرٹ|مخفی|رمز|بازیابی|סוד|אבטחה|ביטחון|שחזור|गुप्त|खुफिया|ख़ुफ़िया|सुरक्षा|सीक्रेट|सीड|रिकवरी|वॉलेट|গোপন|নিরাপত্তা|সিড|রিকভারি|రహస్య|భద్రతా|సీక్రెట్|సీడ్|రికవరీ|ರಹಸ್ಯ|ಭದ್ರತಾ|ಸೀಕ್ರೆಟ್|ரகசிய|பாதுகாப்பு|രഹസ്യ|സുരക്ഷാ|ગુપ્ત|સુરક્ષા|ਗੁਪਤ|ਸੁਰੱਖਿਆ|ଗୁପ୍ତ|bí mật|khôi phục|bảo mật|khóa|秘密|合言葉|フレーズ|ワード|助[记記]|恢[复復]|[种種]子|密[语語保]|暗[号號]|安全|비밀|시드|복구|보안|คำ|วลี/iu;
/**
 * Twelve words of three letters and more with nothing but signs and the numbers of a list between them, each perhaps with an "is". Of a script without spaces, twelve pieces.
 * Counted word by word, once through the text, so that a long text costs no more than its length. A little too much is no harm here.
 */
const longRow = (text: string): boolean => {
  let n = 0, number = false;
  for (const [w] of text.matchAll(/[\p{L}\p{M}\p{Nd}〇]+/gu)) {
    const after = number; number = /^\p{Nd}{1,2}$/u.test(w);
    if (UNSPACED.test(w) || /[\p{L}\p{M}]{3}/u.test(w)) { if (++n > 11) return true; } else if (!number && !(after && /^(?:is|es|é|è)$/u.test(w))) n = 0;      // "word 1 is river"
  }
  return false;
};
/** May a secret stand here that is called neither PIN nor password? `ours`: it is a list that we made of somebody's things, and a long row in it says nothing. */
export const otherwiseNamed = (text: string, ours = false): boolean => STEMS.test(text) || (!ours && longRow(text));
/** A secret by another name, and twelve plain words in a row. Always a guess: the person is asked. */
export const byName = (text: string, ours = false): Unread[] => (otherwiseNamed(text, ours) ? words().names(text).filter((x) => !ours || !x.row) : []);
