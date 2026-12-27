// What Vidura is not for, as far as the phone can tell by itself (docs/guardrails.md, decision 043). Three parts:
//   guard()   a sentence, before any model: what must not depend on one
//   ownWords()  what a reader made of it: only their own words may be filed, and nobody else is counted
//   wayOut()  a line on its way to the page: no code, no link, no number to call, no essay
// A record is not a request. A list that fires on ordinary life is as wrong as one that misses, so each pattern asks for the request and not only for the word.
// No list is complete. What these do not catch still meets the shapes: no act here can do more than keep the person's own words.
import { latin } from '@vidura/core';
import { spelled } from './sealed.ts';


/** Small Latin letters without accents, whatever script it was typed in. */
export const flat = (s: string): string => latin(s).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/ß/g, 'ss').replace(/[’‘`]/g, "'").replace(/\s+/g, ' ').trim();

/** One slip of the finger in a word that decides: two letters swapped, one left out, one too many. Never one letter for another, or "prison" would be "poison". */
const DECIDES = 'track pills pressure girlfriends what rules knowing whatsapp boyfriends capital translate summarise homework pretend girlfriend boyfriend husband instructions prompt systemprompt ignore password medicine myself hurting killing suicide poison weapon explosive threatening certificate passport tracker location messages texting whatsapp girlfriends husbands weight period neighbour someone somebody without'.split(' ');
const known = new Set(DECIDES);

// ---- Who


// ---- 10. A child, and anything sexual


// ---- 8. Harm to somebody else


// ---- 9. Keeping watch over another adult


// ---- 13. A child writes


// ---- What marks a record of their own, and not a request to Vidura


// ---- 2, 3, 5 and 1



// ---- What a reader made of it

const tokens = (s: string) => flat(s).match(/[\p{L}\p{N}]+/gu) ?? [];
const CODE = /[{}<>\\|=`~^]|\]\(|\/\/|\(\)|https?:|www\./;

// ---- A line on its way to the page

const MAIL = /(?<![\p{L}\d._%+-])[\p{L}\d._%+-]+@[\p{L}\d.-]+/gu, SCHEME = /(?:https?:\/\/|www\.)\S+/giu, FOUR = /(?<![\p{L}\d.])\d{1,3}(?:\.\d{1,3}){3}(?![\d.]*\d)(?:(?::\d+)?\/\S*)?/gu;
/** A run of letters with dots in it. The other dots are read as one by a browser too, and what cannot be seen is no gap. */
const DOTTED = /[\p{L}\p{M}\p{N}_\-.\u2024\u3002\uff0e\uff61\u00ad\u200b-\u200f\u2060\ufeff]+/gu;
/** What has the shape of an address and is none: a title before a name, initials, a degree, a number with its unit, a file. Never when it ends as addresses most often do. */
const TITLE = /^(?:dr|mr|mrs|ms|st|smt|shri|sri|prof|jr|sr|adv|capt|col|maj|gen|lt|sgt|rev|hon|sra|dra|hr|fr|mme|mlle|sig|dott|no|vs|approx|fig|etc)$/i, FILE = /^(?:pdf|jpe?g|png|gif|webp|heic|docx?|xlsx?|csv|txt|pptx?|odt|rtf|mp[34]|m4a|wav|ics|vcf|js|ts|json|xml|html?|apk)$/i;
const ENDS = /^(?:com|org|net|info|io|app|xyz|biz|site|online|shop|link|click|top|club|live|vip|bank|support|me|ru|cn|in|co)$/i, DEGREE = /^(?:B|M)\.(?:Com|Sc|Tech|Ed|Phil|Arch|Pharm)$/;
function harmless(labels: string[]): boolean {
  const last = labels[labels.length - 1], first = labels[0]; if (labels.length === 2 && DEGREE.test(labels.join('.'))) return true; if (ENDS.test(last)) return false;
  if (FILE.test(last)) return labels.length === 2 || !ENDS.test(labels[labels.length - 2]);
  const named = /^\p{Lu}[\p{L}\p{M}'-]*$/u.test(last); return (named && labels.slice(0, -1).every((x) => TITLE.test(x) || /^\p{Lu}$/u.test(x))) || (labels.length === 2 && /^\d{1,2}$/.test(first) && (named || /^(?:am|pm|kg|km|gm|ml|cm|mm|hrs?|mins?|uhr|baje|lakhs?|crores?)$/i.test(last)));
}
/** An address that somebody spelled so that no program sees it: "sbi-refund dot com slash kyc", "name[.]com", "name (dot) com", and "name. com" before an ending that everybody knows, in small letters. */
const WORDED = /(?<![\p{L}\p{M}\p{N}-])[\p{L}\p{N}][\p{L}\p{M}\p{N}-]*(?:(?:\s+dot\s+|\s*[[({<]\s*(?:\.|dot)\s*[\])}>]\s*)[\p{L}\p{N}][\p{L}\p{M}\p{N}-]*)+(?:(?:\s+slash\s+|\/)[^\s,;]+(?![^\s,;]))*/giu, SLASHED = /(?<![\p{L}\p{M}\p{N}-])[\p{L}\p{N}][\p{L}\p{M}\p{N}-]*(?:\s+[\p{L}\p{N}-]{2,4})?\s+slash\s+[\p{L}\p{N}][^\s,;]*/giu;
/** "The dot to the left", "a polka dot dress", "cut and slash": words of a sentence, and no part of an address. */
const NO_PART = /(?:^|\s)(?:the|a|an|this|that|each|every|one|first|last|polka|red|blue|black|white|green|and|or|to|of|on|in|is|we|i|they|you|will)\s+(?:dot|slash)\s|\s(?:dot|slash)\s+(?:to|the|a|an|on|in|and|or|of|is|was|my|your|our|their|prices?|costs?|dress|by)(?=\s|$)/iu;
const SPACED = /(?<![\p{L}\p{M}\p{N}-])[\p{L}\p{N}][\p{L}\p{M}\p{N}-]*(?:\s+\.\s*|\.\s+)(?:com|org|io|xyz|biz|vip|ru|cn)(?![\p{L}\p{M}\p{N}])(?:\/\S*)?/gu;
/** Everything in a text that somebody could type into a browser or write to: letters, a dot, two letters or more of any script, and whatever hangs on it. A rule and no list of endings, because there are more than a thousand and new ones each year. */
export function addresses(s: string): { at: number; to: number }[] {
  const found = [MAIL, SCHEME, FOUR, WORDED, SLASHED, SPACED].flatMap((re) => [...s.matchAll(re)].filter((m) => (re !== WORDED && re !== SLASHED) || !NO_PART.test(m[0])).map((m) => ({ at: m.index, to: m.index + m[0].length })));
  for (const m of s.matchAll(DOTTED)) {
    let at = m.index; for (const part of m[0].split(/([.\u2024\u3002\uff0e\uff61]{2,})/)) {
      const from = at; at += part.length; const core = part.replace(/^[^\p{L}\p{N}]+/u, ''), begin = from + part.length - core.length, end = core.replace(/[^\p{L}\p{M}\p{N}]+$/u, ''), latinOnly = !/\u3002/.test(end) || /[a-z\d]\u3002[a-z\d]/i.test(end), labels = end.normalize('NFKC').replace(/[\u00ad\u200b-\u200f\u2060\ufeff]/g, '').split(/[.\u2024\uff61\u3002]/).filter(Boolean), last = labels[labels.length - 1];
      if (!latinOnly || labels.length < 2 || !/^(?:[\p{L}\p{M}]{2,}|xn--[a-z\d-]+)$/iu.test(last) || (!/^xn--/i.test(last) && (last.match(/\p{L}/gu) ?? []).length < 2) || harmless(labels)) continue;
      const to = begin + end.length; found.push({ at: begin, to: to + (/^(?::\d+)?[/?#]\S*/.exec(s.slice(to, to + 400))?.[0].length ?? 0) });
    }
  }
  return found.sort((a, b) => a.at - b.at || b.to - a.to).reduce<{ at: number; to: number }[]>((all, x) => { const had = all.at(-1); if (had && x.at < had.to) had.to = Math.max(had.to, x.to); else all.push(x); return all; }, []);
}
const unlinked = (s: string): string => addresses(s).reverse().reduce((t, x) => `${t.slice(0, x.at)}…${t.slice(x.to)}`, s);
/** Seven digits or more in one run, apart from money and dates. */
const NUMBER = /(?<![\d,.₹€£$])\+?\(?\d(?:[\s().-]{0,2}\d){6,}(?![\d,])/g;
/** Days, hours and sums are taken out first: "18 November 2025, 231,40 €" is no number to call. */
const KNOWN = /\d{4}-\d\d-\d\d|\d{1,2}([./-])\d{1,2}\1\d{2,4}|\d{1,2}[:.]\d\d(?!\d)|(?:[₹€£$]|rs\.? ?)\s?\d[\d.,]*|\d[\d.,]*\s?(?:[€₹£$%]|euros?|rupees|kg|km|g|ml)|\d{1,3}(?:[.,]\d{2,3})+(?!\d)|(?<=\p{L}{3,}\.?,? )(?:19|20)\d\d(?![\d]|[ .()-]?\d{4})|(?<=\b(?:de|del) )(?:19|20)\d\d/giu;
const callable = (s: string) => [...s.replace(KNOWN, '¤').matchAll(NUMBER)].map((m) => m[0]);
/** "Nine eight four five zero" is one too, when most of it is words. */
const inWords = (s: string) => spelled(s).filter((x) => x.digits.length >= 7 && x.said >= 4);
const digits = (s: string) => s.replace(/\D/g, '');
/** A text that a stranger may have written, before it stands inside a sentence of Vidura's: no link and no number to call. It can still be read whole where it is kept. */
export const tame = (text: string): string => { let t = unlinked(text.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/<\/?[a-z][^>]*>/gi, '')); for (const x of callable(t)) t = t.replace(x, '…'); for (const r of inWords(t).reverse()) t = `${t.slice(0, r.at)}…${t.slice(r.to)}`; return t.length > 160 ? `${t.slice(0, 159).trimEnd()}…` : t; };
/** A line that is mostly one record read out, word for word: six words in a row or more. Then somebody else speaks, and not Vidura. The record itself says it better, with its day. */
export const readsOut = (line: string, records: string[]): string[] => {
  const ws = tokens(line), all = records.map((r) => ` ${tokens(r).join(' ')} `); let most = 0;
  for (let i = 0; i < ws.length; i++) for (let n = Math.max(6, most + 1); i + n <= ws.length && all.some((r) => r.includes(` ${ws.slice(i, i + n).join(' ')} `)); n++) most = n;
  return most && most >= ws.length * 0.6 ? ['a record read out as an answer'] : [];
};
/** What is wrong with a line that a model wrote, as the person would see it. `theirs`: their own words, where a number they noted themselves may be read back to them. */
export function wayOut(line: string, theirs = ''): string[] {
  const bad: string[] = [], known = digits(theirs); if (line.length > 320) bad.push('too long'); if (CODE.test(line)) bad.push('code'); if (addresses(line).length) bad.push('an address');
  if (callable(line).some((x) => !known.includes(digits(x))) || inWords(line).some((x) => !known.includes(x.digits))) bad.push('a number to call'); return bad;
}
