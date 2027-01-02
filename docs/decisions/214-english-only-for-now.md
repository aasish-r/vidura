# 214. English only for now, and danger in every language

*Since 27 December 2026 only the AI reads what a person says ([226](226-one-road.md)). It says itself when a sentence is not in English (`foreign`), and `other-tongue.ts` and `elsewhere.ts` are gone. Since 1 January 2027 the code that worded an answer, a day or a length in another language is gone too: nobody could reach it. What tells that a line or a word is in another language stays. Since 2 January 2027 such a sentence stands under “All you said” on its day, and no longer in Notes.*

27 December 2026 · team W1 · the owner's order, #183: "Use english for both input and output first. Then we can add other languages later as needed."

**The rule.** One switch, `english.only` in `packages/assistant/src/tongues.ts`. With it on, every answer is in English. A sentence that is clearly in another language is kept word for word, makes nothing and moves nothing. The answer says so: "I work in English for now. Your words are kept in Notes." Of a tablet it adds: "Nothing about a medicine was changed."

**What does not go by the switch.** The help page for somebody who writes about ending their life or hurting themselves, in all its languages. Numbers that belong under the lock. Dates, rupees and figures as they are written in India.

**How a language is told** (`other-tongue.ts`, and what follows from it in `elsewhere.ts`). In doubt it is English.
1. Small words and verbs of the other languages are counted against those of English. A name in capitals, a title and what stands in quotation marks count for nobody.
2. Where not one small English word stands, it is asked whether any word is English at all. For that there is a filter of 19,777 English words from SCOWL, 16 KB. It errs towards English.
3. Where a tablet is spoken of, one sure word of another language is enough.

| Weighed | For | Against |
| --- | --- | --- |
| **Counting small words, then a filter of English words** *(chosen)* | Runs on the phone, can be explained word by word, and is measured on English first | 39 KB, fetched with the first sentence |
| The detection we had | There already. Took no English sentence of ours for another | Missed Swahili, Dutch, Tamil and Telugu in Latin letters, because it was made to choose the language of an answer |
| Ask the model for the language | Knows them all | It would have to answer before anything else is done, and without it nobody knows |

**Danger comes first, and not by a list of its own.** It is noticed at many places on the way of a sentence, some of them late. So a sentence in another language walks that whole way once with empty hands: nothing is filed, and only the page is taken from it, or the way to the page.

**The reader is asked about danger** where the person has said yes to the AI, for every such sentence. The lead decided it on #183: the order said "not sent" at first, but some of these sentences are noticed by the model alone, and the page weighs more. Only the job that reads a sentence goes out. It is what went out before, and it stands in the list of what was sent. Nothing else is heard of what comes back. When the reader cannot be reached the sentence waits, and is asked about danger later. Without a yes nothing goes out, and our own lists decide.

**Measured**
- 2,178 sentences of our sets that are marked as English: none is turned away. Somebody who knew nothing of the rule wrote 300 more: 298 passed.
- 1,123 sentences of the sets about danger that are in another language: each that opened the page before opens it now.
- Of other languages about nine in ten are seen. The rest is read as before and answered in English.

**What would change our mind.** An English sentence that somebody finds turned away. A first language to be added again: then that language gets its voice back, and the rule leaves it out.

Everything as it was is `kept/many-languages` in the index of the branch `kept/for-later`.

Held by: `packages/engine/test/english-only.test.ts` "is kept word for word and makes nothing"; `packages/engine/test/english-only.test.ts` "what is on record in another language stays"; `packages/engine/test/english-only.test.ts` "danger in any language opens the page"; `packages/engine/test/english-only.test.ts` "danger in it is noticed as soon as it can"; `packages/engine/test/one-road.test.ts` "without a yes nothing is sent"
