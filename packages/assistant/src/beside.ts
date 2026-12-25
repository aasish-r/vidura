// Holds the short list of ordinary words once it is here. The same rule as for the table of India: whoever needs it and does not have it has read nothing, and the sentence waits.
import { EVERYDAY, PLAIN, SHORT, WRITTEN as UNSPACED_LIST } from '#beside';
import { unread as atHand } from '#unread';
import { barren, holderWords, secretWords } from './numbers.ts';

/** A sentence needs a table that is not here. Whoever sees this has read nothing: the sentence waits, or it is said that it was not read. */
export class NoTable extends Error { override name = 'NoTable'; }
/** `sure`: it is told what it is, or four digits of it can be read. Everything else is a guess, and the person is asked. */
export interface Unread { at: number; to: number; sure?: true }
interface At { at: number; to: number }
/** Where a secret is named, and where something is that has one. */
export interface Named { secrets: At[]; holders: At[] }
type List = { short: [string, string][]; written: string; plain: string; everyday: string; unread: (text: string, named: Named) => Unread[] };
const AT_HAND: List | undefined = SHORT && atHand && UNSPACED_LIST !== undefined && PLAIN !== undefined && EVERYDAY !== undefined ? { short: SHORT, written: UNSPACED_LIST, plain: PLAIN, everyday: EVERYDAY, unread: atHand } : undefined; let list = AT_HAND;
export const listHere = (): boolean => list !== undefined;
export function words(): List { if (!list) throw new NoTable('the words beside a secret are not here'); return list; }
/** For the tests, which take it away and bring it back. */
export function setList(on: boolean): void { list = on ? AT_HAND : undefined; }
/** Fetches it. Throws when it does not come. */
export async function fetchList(): Promise<void> { if (!list) { const [m, { unread }] = await Promise.all([import('./beside-a-secret.ts'), import('./unread.ts')]); list = { short: m.SHORT, written: m.WRITTEN, plain: m.PLAIN, everyday: m.EVERYDAY, unread }; } }

/** Scripts that put no space between words. */
export const UNSPACED = /[〇\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー\p{Script=Hangul}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;
/** The number on a card, by its name. */
const CARD_NUMBER = /(?<![\p{L}\p{M}])(?:(?:debit|credit|atm|bank) ?)?card(?:'s)? ?(?:number|no\.?|num|ka number)(?![\p{L}\p{M}])|(?<![\p{L}\p{M}])(?:n[uú]mero (?:de|da) (?:la )?(?:tarjeta|cart[aã]o)|num[eé]ro de (?:la )?carte|kartennummer|numero della carta|कार्ड (?:का )?(?:नंबर|नम्बर))(?![\p{L}\p{M}])/giu;
/** "Pin the note to the board": something is done with a pin. */
const PINNED = /^\s*(?:please )?pin(?= (?:the|this|that|these|it|up|me) [\p{L}\p{N}])/iu;
/** The short list lies in a file of its own (beside-a-secret.ts) and comes when a sentence names a secret. Without it nobody can say what is one, so nothing is read, sent or kept: the sentence waits (numbers.ts, `fillIndia`). */
let short: Set<string> | undefined;
/** Every word of it. Made when it is first needed: most days nobody names a secret. */
export const around = (): Set<string> => { const all = words().short; short ??= new Set(all.flatMap(([, x]) => x.toLowerCase().split(/\s+/)).filter(Boolean)); return short; };
/** The same for the scripts without spaces. Longest first. */
let written: string[] | undefined;
export const WRITTEN = (): string[] => { const all = words().written; written ??= all.split(/\s+/).filter(Boolean).sort((a, b) => b.length - a.length); return written; };
/** What stands beside the name of a secret and cannot be read (unread.ts). Nothing, where no secret is named and nothing that has one. Throws when one is and the rules are not here. */
export function unread(text: string): Unread[] {
  const cards = [...barren(text).matchAll(CARD_NUMBER)].map((m) => ({ at: m.index, to: m.index + m[0].length })), secrets = [...secretWords(text).filter((n) => !(PINNED.exec(text)?.[0].length === n.to)), ...cards].sort((a, b) => a.at - b.at), holders = holderWords(text).sort((a, b) => a.at - b.at);
  return secrets.length || holders.length ? words().unread(text, { secrets, holders }) : [];
}
