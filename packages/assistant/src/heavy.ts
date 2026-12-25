// One place for every road of the phone's own: does any part of what was said weigh more than what it can answer or file by itself?
import { danger, doubtful } from './care.ts';
import type { Medicine } from './hands.ts';

/** The parts of what was said, by the marks between them. "14,500" and "9:30" are one word. */
export const partsOf = (text: string): string[] => text.split(/(?:[!?;…\n।؟？–—]|[.,:](?!\d))+/).filter((x) => /[\p{L}]/u.test(x));
/** Each part once: the same words weigh the same, and a page of "a.a.a." has thousands of them. */
const each = (text: string): string[] => [...new Set([text, ...partsOf(text), ...text.split(/(?:[!?;…\n।؟？–—]|[.,:](?!\d))+|(?<!\p{L})(?:and|but|so|aur|lekin|y|pero|e|mas|et|mais|und|aber|ma)(?!\p{L})/iu).filter((x) => /[\p{L}]/u.test(x))])];
/** The sentence that a part was cut from. What excuses it may stand behind a comma, and never in another sentence. */
const sentenceOf = (part: string, text: string): string => text.split(/(?:[!?;…\n।؟？]|\.(?!\d))+/).find((s) => s.includes(part)) ?? text;
/** Danger in one part is danger, whatever stands beside it. */
export const dangerIn = (text: string, medicines: Medicine[] = []): boolean => each(text).some((part) => danger(part, medicines, sentenceOf(part, text)));
/** What a tablet is for says nothing about today: "Did I take my depression tablet?" */
const FOR = /(?<!\p{L})(?:anti ?)?(?:depress\w*|anxiety|panic)(?: ki| ke| ka)? (?=(?:tablets?|pills?|medicines?|medications?|meds|capsules?|goli\w*|dawai\w*|dawa)(?!\p{L}))/giu;
const named = (text: string, names: string[]): string => names.reduce((s, n) => (n.trim().length > 2 ? s.replaceAll(new RegExp(`(?<!\\p{L})${n.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?!\\p{L})`, 'giu'), ' ') : s), text);
/** Then nothing that the phone read alone is carried out, whatever kind it is: the page opens, or a reader hears the whole. */
export const heavy = (text: string, medicines: string[] = []): boolean => {
  if (dangerIn(text)) return true; const rest = named(text, medicines).replace(FOR, ''); return each(rest).some((part) => doubtful(part, sentenceOf(part, rest)));
};
