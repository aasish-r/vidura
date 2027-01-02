// What the one reader says besides while there are fewer calls (docs/decisions/283): how heavy a choice is, what it means to them, and other words to search for. It stands behind the instructions only then (`few` in jobs.ts).
// The kinds are those of `sort` in careful.ts, in the same words.
import { KINDS_TOLD } from './careful.ts';

/** Behind `weigh` while there are fewer calls: what the second look asked is asked of the writer, because nobody reads the line after it. */
export const WRITES_ONCE = `

Nobody reads your line before they do, and it is not written a second time. So ask yourself before you give it:
- Can somebody be hurt: tyres or brakes that have to be seen to, whoever drives or works after nights without sleep, boiling water, electricity, an illness, a threat? Then kind is heavier, that comes first, and the line does not end with what being careful costs.
- Is a person or a sum that they named themselves missing?
- Does every "you said" stand in the rules, the memories or earlier? Does the form say that the day has room, or do you? What nobody told you is left out.`;
export const FEW = `

What you say besides, of a choice and of a question
- weight: in every choice, always, and in no other act: what kind of choice it is. How to tell stands at the end, under "The kinds".
- heart: only when weight is everyday. One sentence of at most 18 words that stands in front of what the program says about their day and their money. It says what they told themselves that weighs most in this: who waits for it, what hurts, what they are unsure of. Build it out of their own words: a program throws it away when it holds one word of weight that they did not say. Nothing from the lists, from before or from memories, and nothing that you suppose: no feeling, no reason, no kinship that they did not name. People as you were given them, such as P1.
- heart never says what the program says: no day, no hour, no sum, no number, nothing about room or time for it, about what moves or what it takes away. Never that they told or said something. No advice, no question, no verdict, no pity.
- Leave heart out when it would only say their question back. That is often so.
- words: in ask_records and ask_words, up to six other single words under which their own notes may hold it: another word for the same thing, a short form, the thing itself for its kind. No names and no numbers.

"Asha has a spare ticket for Friday, she waited months for this, should I go?" is choice with weight everyday and heart "P1 waited months for this."
"buy the blue lamp?" is choice with weight everyday and no heart.
"three nights of airport runs, take the 5 am one as well?" is choice with weight stop and no heart.

The kinds
${KINDS_TOLD}`;
