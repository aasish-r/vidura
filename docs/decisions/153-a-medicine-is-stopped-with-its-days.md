# 153 A stop or a pause of a medicine that is not simply now is said back with its days

*Since 27 December 2026 only the AI reads what a person says ([226](226-one-road.md)). What stands here of lists, patterns and the files that held them is over. The promise is not, and the tests below hold it.*

**Decided 23 December 2026 by the lead (board, 7983456026), as for the days of a medicine that is set (147).**

**What happened.** "Stop Metformin from February" ended it today. "No Metformin next week" left out tonight's. "No Metformin from 5 January to 7 January" left out one dose of three.

**What holds from now on**
1. **Anything but now is said back in full, and nothing changes before the yes:** "Metformin: off from Tue 5 Jan to Thu 7 Jan. It rings again on Fri 8 Jan. Is that right?" For a stop: the last one that rings, and the first day that it does not.
2. **The days are the person's own words, and every word has to be accounted for.** A day that only a reader wrote is on no button. Is one word left over ("for a few days", "during the trip"), no day is offered: "Metformin still rings. Only this once, or for good?" with *Leave out today, 20:00*, *Stop it for good* and *Leave it*, in this order.
3. **What can be two is two buttons with their days** ("stop it in February", "on 28 and 30 December").
4. **A stop is done at once only when nothing but the stop and its name is said, and one dose only with its name, the leaving out and today** (the lead, 7990323329 and 7998142409). "Today" beside a stop is today's dose and never all. A no before the stop changes nothing and says so.
5. **The same after "Which one?"**, and when a sentence is read again later.
6. **A day that is over is no year of silence,** and another year is always written. A dose that rings already and goes with a yes is named with its day.
7. **Stopping adds nothing.** A last day that stands already is never put later, and days without a dose are said. **Setting it again** lifts what was left out from the day that is said, and nothing rings twice. "Start it again" gives back only what was left out. Is there nothing, it says that nothing was changed; a course is not made longer.
8. **One of two hours a day goes only where it is named.** The other rings on.
9. **A date that is taken out when a medicine is set** ("every day at 9 except 25 December") is not left out by its rule yet. It is named as not understood, nothing rings before an answer, and the day itself is never offered.
10. **A reader who says "taken" where no word of the sentence does is asked about:** "Did you take the one of 20:00?" (it adds to decision 152). 87 of 314 sentences that say nothing of the kind had marked the dose.

11. **Which medicine is meant is settled in one place, before every act on one** (`who-meant.ts`, a file of its own that is fetched before such an act, 10 KB at most; the lead, 8000869215): stopped, left out, moved, put right, begun again or marked. A name that the person did not say is never a reason to act, whoever wrote it. A word that two names share says neither ("vitamin", "Thyronorm" with two strengths). "My" is never somebody else's. That holds too where his is the only one on record: it is asked (proposal 037). "A vitamin" is not Vitamin A. "I took my tablet" marks at once only where exactly one of one's own is due. If the file does not come, nothing is changed.
12. **What is said to ring rings** (the lead, 8000821709). "Do not stop it" and "move tonight's to 9", while it is left out, say that it is off and until when, and ask whether it starts again. Where nothing would ring, no hour is named. **One medicine at one hour is one record:** a course of ten days beside the one without an end puts the last day right, and no second one rings beside it. What is begun again rings at the hour that it has now.
13. **One medicine never rings twice at one hour, a mark is not dropped by "Forget it", and one that is left out is not said to ring** (#86). Moved to an hour at which it rings already, it is asked whether the other one stops. "Forget it" after "Took it" leaves the mark and asks. "I will take it after all", while it is left out, asks whether it starts again.
14. **A dose is marked only when it is certain whose it is and which one** (#86, row 15, and #84 c). Who took it is read from the form of the sentence and not from a list of relatives: "my friend", "the dog", "dost ne", a verb of the third person. Then one's own is asked by its hour: "Did you take the one of 20:00?" A tablet with a name that is not on record ("a sugar tablet") is written down as no other one. **A number that counts tablets is never an hour and never a sum of money.** Two to four, with no name, are asked which. Five to nine bring "All of today's, or more than that?", and "Today's" asks which ones. From ten on the care page comes, as before. "Metformin tonight" beside one that was taken is still to come.
15. **An hour that can be two is asked, whoever read it, and one night has one dose** (#86, #95). "Move Metformin to 9" is the nine close to the hour it has, and otherwise it is asked. Hours that a reader gave to the wrong one of two names are asked with both ways. "Methotrexate 10 mg" beside "Methotrexate" is one medicine, so its days are kept or asked. A tablet that was taken at eight is not moved to one of the same night: nothing is changed, and that is said. An hour that could not be filed is never answered with "Kept": the hours that ring are named.

"Stop Metformin today" stays one tap less: it is done at once, with Undo. "Stop Metformin" is done at once when a model reads it, and asked by the phone alone, as before.

**Weighed**
| | For | Against |
| --- | --- | --- |
| Do it at once and offer Undo, as everywhere | one tap less | a dose that does not ring is not seen until it is missed |
| Ask only where a reader is unsure | few questions | the three that were found were read as sure |
| **Say the days back, and ask** | a wrong day is seen before it counts | a question for every pause |

**Not proven.** No native speaker and no clinician has read the words. Whether a medicine may be stopped is nobody's advice here: nothing is said about it.

**What stops a medicine lies in a file of its own** (`stops.ts`), fetched when somebody stops or skips one. If it does not come, nothing is stopped and it rings on.

**What would change our mind.** If people say yes without reading, the days have to stand larger than the question.

Held by: `packages/engine/test/other-hour.test.ts` "the card shows both ways"; `packages/engine/test/who-meant.test.ts` "both move, and neither is ended"; `packages/engine/test/keeps-days.test.ts` "beside the weekly one"; `packages/engine/test/other-hour.test.ts` "the night has one dose"; `packages/engine/test/who-meant.test.ts` "mine is never Papa"; `packages/engine/test/who-meant.test.ts` "several tablets are how many"; `packages/engine/test/who-meant.test.ts` "rings twice at one hour"; `packages/engine/test/who-meant.test.ts` "never becomes left out"; `packages/engine/test/who-meant.test.ts` "after all"; `packages/engine/test/rings-as-said.test.ts` "the four rows"; `packages/engine/test/rings-as-said.test.ts` "by dice"; `packages/engine/test/dose-off.test.ts` "said back with its days"; `packages/engine/test/dose-off.test.ts` "what nobody understood is asked"; `packages/engine/test/dose-off.test.ts` "a last day that stands"; `packages/engine/test/dose-off.test.ts` "one of two hours"; `packages/engine/test/dose-off.test.ts` "both parts stand on the card, and that day is silent"; `packages/engine/test/dose-off.test.ts` "today is the last one"; `packages/engine/test/dose-off.test.ts` "what is said back is what goes"; `packages/engine/test/dose-off.test.ts` "set again or started again"; `packages/engine/test/one-road.test.ts` "whatever verb points at a medicine"; `packages/engine/test/dose-mark.test.ts` "mark nothing: it rings on".
