# 147 The hour and the days in the records are the ones that were said

*Since 27 December 2026 only the AI reads what a person says ([226](226-one-road.md)). No code looks for hours or days in a sentence any more. The AI gives them, the card of a medicine shows them before anything rings, and an hour that was not said is asked there.*

**Decided 23 December 2026, for issues 72, 73 (1 and 5) and 75 (1 to 4, 17 to 20) and proposal 022.** The two rules for medicines are the lead's.

**What happened.** "BP tablet every day at 2 pm" rang at 02:00, because "pm" stood in the list of words for the night. "Methotrexate tablet every 2 weeks" rang every day. 145 sentences about medicines had been green, and none of them said "2 pm".

**What holds from now on**
1. **Every way of saying an hour becomes one form before anything looks for hours** (`clock.ts`): "half past two in the afternoon", "dhai baje", "halb drei", "14h30", "2 p. m.". am and pm are the last word. A half or some minutes that nobody can reckon make the hour a question, and never a rounder hour.
2. **An hour that can be two is asked.** So is "8" in "8 and 2 pm". A reader who writes the other half of the day does not overrule what was said.
3. **A medicine that is not simply every day is said back in full, with its first two days, and asked before it is filed,** whoever read it: "Methotrexate, every 2 weeks, Wednesday, at 09:00. First Wednesday 23 December, then Wednesday 6 January. Is that right?"
4. **"Every day" is filed only when nothing speaks against it.** "Twice a week" asks how often, in any language whose word for a week the platform knows.
5. **For everything else, what comes again is what the person said** and not the one word that a reader has for it: "every Monday and Thursday", "every 3 months". A payment that comes again is said as one. What is left over is named: "I did not understand “but not this Friday”".
6. **A day that was not understood is asked.** It never becomes today, and nothing that comes again becomes one time.

**One dose on one day** ("BP tablet today at 9 pm"), with its day and its hour said and nothing that repeats, is filed at once, and the answer says that it is this once. It waited for a yes for an hour, and the lead took that back. Two doses on one day wait for theirs, and so that they are not lost if nobody answers, the question itself is brought up at those hours. It names no medicine.

**Weighed**
| | For | Against |
| --- | --- | --- |
| Mend the sentences that were found | quick | it is how "2 pm" got through |
| Let the model give hours and days | it knows many ways | a no to AI is allowed, and nobody checks the model |
| **One form, one table of all hours, and a question for the rest** | what is wrong shows as a number | word lists of some 13 KB, and a question more now and then |

**The table** (`evals/hours`): every hour with and without minutes in some 23,000 ways and 40 languages, from the platform's own way of writing an hour and by hand. The bar: none wrong. A question or a sentence that is kept and not read is no mistake, but a set in which most is not read is red.

**Not proven.** No native speaker has read the words. Days are read in fewer languages than hours: in the others a medicine is asked, and for the rest the reader is believed.

**What would change our mind.** If people say yes without reading, the first two days have to stand where they are seen, or the yes has to go.

Held by: `packages/engine/test/rings-as-said.test.ts` "what is said to ring rings"; `packages/engine/test/rings-as-said.test.ts` "by dice"; `packages/engine/test/how-often.test.ts` "every so many weeks"; `packages/engine/test/how-often.test.ts` "stands on the card word for word"; `packages/engine/test/what-repeats.test.ts` "the days in the records"; `packages/engine/test/what-repeats.test.ts` "only one time is one time"
