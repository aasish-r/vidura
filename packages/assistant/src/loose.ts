// The gate at filing. The mask knows which numbers it could not name. One of those that would end up in plain words is left out, and the person is asked once, whatever the reader made of the sentence.
// What a sentence was for stays: "drop the form off on Thursday" is filed, without the number in it. PINs, passwords and codes for one use never come this far: `sealed()` stops them. See docs/decisions/042.
import { Even } from './even.ts';
import type { Act } from './acts.ts';
import { isWrite } from './acts.ts';
import { isCall, rows, typed } from './numbers.ts';
import { ascii } from './sealed.ts';

export interface Mark { kind: string; text: string }
/** `texts`: the numbers that were left out. `was`: for each `what` that was cut, how it read before. */
export interface Loose { texts: string[]; was: Record<string, string> }

/** It says what its number is, and nobody would lock that away. What is not on this list is asked about, which costs a tap. */
const SAYS_WHAT = new Even(/(?<!\p{L})(?:job|build|version|release|lot[eo]?|batch|model|modelo|modell|room|flat|house|wing|unit|floor|gate|seat|coach|platform|bus|train|flight|vuelo|vol|flug|voo|volo|route|highway|exit|order|ticket|token|queue|page|chapter|size|quote|estimate|invoice|bill|receipt|challan|docket|case|complaint|reference|ref|claim|tracking|parcel|shipment|pnr|booking|reservation|locality|sector|plot|block|form|section|act|channel|error|part|serial|sku|item|hive|run|lap|marathon|year|class|std|roll|bib|pedido|encomenda|bestellung|rechnung|commande|facture|fatura|ordine|fattura|zimmer|gleis|zug|chambre|quai|habitaci[oó]n|quarto|stanza|binario|wohnung|los|partita|kamer|spoor|factuur)(?:\s*(?:no\.?|nr\.?|n[uúº°]\p{L}*(?:(?=n°)|(?!\p{L})(?:(?<=n[or])\.)?)|#|:|is|was|ka|do|de|du|del))*\s*$/iu);
const only = (s: string) => ascii(s).replace(/\D/g, '');

/** Is this one that a person might mean to lock away: long, or told digit by digit, or letters and figures mixed? */
function heavy(m: Mark): boolean {
  if (m.kind === 'ACCOUNT' || m.kind === 'IFSC') return true; if (m.kind !== 'NUMBER') return false;
  // Letters with figures or marks inside, as they are typed into a password field. Whatever else it is, it was hidden as a secret, and is not written open.
  if (typed(m.text) && /[#!$%&*^~=@_]|\p{Ll}\d+\p{Lu}|\p{Ll}\p{Lu}\p{Ll}/u.test(m.text) && !/^\S[^\s@]*@\S[^\s.]*\.\S+$/.test(m.text)) return true;
  const s = ascii(m.text).trim(), n = only(s).length, said = rows(m.text); if (said.length && (!n || said.some((r) => r.to - r.at > m.text.length - 3))) return said.reduce((t, r) => t + r.digits, 0) > 2;
  // A price, a decimal, a version, an hour, a date.
  if (/^\D{0,3}\d{1,3}(?:[.,'’ ]\d{2,3})*[.,]\d{3}\D{0,3}$|^\D{0,3}\d+[.,:]\d{1,2}\D{0,3}$|^\d+(?:\.\d+){2,}$|^\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}$|^(?:19|20)\d\d$|^\d{1,3} \d{3}$/.test(s)) return /^\d{3} \d{3}$/.test(s);
  if (/\p{L}/u.test(s)) return n > 4 && /^[\p{Lu}\d\s./-]+$/u.test(s);
  // "18500", "60000": a sum that forgot its sign. "06 52", "17 34": an hour.
  if (/^\d{5,7}$/.test(s) && /00$/.test(s) && !/^0/.test(s)) return false; if (/^(?:[01]?\d|2[0-3]) [0-5]\d$/.test(s)) return false;
  return n > 4 || (n > 3 && /\s/.test(s));
}
/** The reader used it: as a sum, or as what was measured. */
const used = (m: Mark, acts: Act[]): boolean => { const n = only(m.text); return !!n && acts.some((a) => (a.amount && only(a.amount) === n) || ((a.do === 'log' || a.do === 'track') && n.length < 6 && a.what.includes(m.text) && !/\s/.test(m.text.trim()))); };

export function loosened(acts: Act[], said: string, marks: Mark[]): { acts: Act[]; loose?: Loose } {
  if (!acts.some((a) => isWrite(a.do))) return { acts };
  const out = marks.filter((m) => { const at = said.indexOf(m.text); return heavy(m) && !isCall(m.text, said) && !used(m, acts) && !(m.kind === 'NUMBER' && at > 0 && SAYS_WHAT.test(said.slice(0, at))); }); if (!out.length) return { acts };
  const was: Record<string, string> = {}, cut = (s: string) => out.reduce((t, m) => t.replaceAll(m.text, '\uE003'), s);
  /** "its ZZ 000 123 Z": what is left of the number goes with it, and so does the small word that led to it. */
  const tidy = (s: string) => s.replace(/(?:[\s,;:–-]*(?<!\p{L})(?:its|it's|it is|is|are|hai|es|è|é|ist|est|är|on|είναι|no\.?|:|=))?[\s,;:–-]*(?:(?<!\p{L})\p{Lu}{1,3}\s)?\uE003(?:\s\p{Lu}(?!\p{L}))?/gu, ' ').replace(/\s+/g, ' ').replace(/\s+([,.;!?])/g, '$1').replace(/^[\s,.;:–-]+|[\s,;:–-]+$/g, '');
  const kept = acts.map((a) => { const w = cut(a.what), g = cut(a.gloss); if (w === a.what && g === a.gloss) return a; const what = tidy(w); if (w !== a.what) was[what] = a.what; return { ...a, what, gloss: tidy(g) }; });
  return { acts: kept, loose: { texts: out.map((m) => m.text), was } };
}
/** The sentence as it is stored, until they say that the number belongs in it. */
export const unwritten = (text: string, loose: Loose | undefined): string => loose?.texts.reduce((t, x) => t.replaceAll(x, '•••'), text) ?? text;
