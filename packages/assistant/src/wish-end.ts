// A wish that ends a longer sentence. Fetched where a sentence has more than one part, so that no opening pays for it.
import { bare, heavy, wishOf } from './wish.ts';

/** What is told before a wish and asks for nothing: "The doctor says my sugar is high." An order, a day to come or a figure in it is something to be done, and then the whole sentence waits for somebody who reads all of it. */
const TELLS = /(?<!\p{L})(?:i|im|ive|we|he|she|is|are|was|were|has|had|been|says?|said|told|thi|tha|the|hai|gaya|undi)(?!\p{L})/u, TO_DO = /(?<!\p{L})(?:remind|call|buy|pay|tell|must|should|(?:have|has|needs?) to|need|want|please|tomorrow|tonight|next|will|going to|due|kal|karna|repu)(?!\p{L})/u, TOLD = /^(?:had|got|feeling|spent)|(?:aye|vaye)$/;
/** A wish at the end of a longer sentence: "I was feeling tired so got some medical tests done. Let's track my health". Only what ends it is read as the wish, by the strict rules, and what is told before it stays in the words that are kept. */
export function wishAtTheEnd(said: string): ReturnType<typeof wishOf> {
  if (said.length > 200 || heavy(said)) return undefined; const cut = [...said.matchAll(/[.!।;]\s+|,?\s+(?:so|and so|hence|therefore|isliye|is liye|and now|anduke)\s+|,\s+/giu)].map((m) => [m.index, m.index + m[0].length]);
  for (const [a, b] of cut.reverse()) { const before = bare(said.slice(0, a)), w = wishOf(said.slice(b)); if (w?.known && before) return !/[\d?]/.test(said.slice(0, a)) && !TO_DO.test(before) && said.slice(0, a).split(/[.,;!।]+\s/).every((x) => TELLS.test(bare(x)) || TOLD.test(bare(x))) ? w : undefined; }
  return undefined;
}
