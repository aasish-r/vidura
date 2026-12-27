# 152 What a sentence marks as taken is in its words, part by part

*Since 27 December 2026 only the AI reads what a person says ([226](226-one-road.md)). The AI says what was taken, code finds the turn it belongs to, and a doubt marks nothing.*

**Decided 23 December 2026 by the lead, after the keeper's reading (board, 7988764732).** It goes on from decision 151.

**What happened.** A reader has one field for a day and none for a doubt. "Took the BP tablet yesterday", read as today, marked today's, and nothing rang. "I will take it tomorrow, promise" and "I nearly took it" were marked as taken. Of "the BP and thyroid tablets" one was marked, and nobody said so. "Yesterday morning" marked the dose of the evening.

**What holds from now on.** A tablet that is not marked rings once more, and one that is marked wrongly is silent.
1. **A day counts only beside the taking,** in the same part of the sentence. "Took the BP tablet, dinner yesterday was late" is today's. Where both could be, it is asked.
2. **Each medicine has the day of its own part.** Of two that are named as taken, both are marked and both are named in the answer. Where that is not certain ("all my tablets"), none is, and it is said.
3. **Nothing is marked when the taking has not happened or is not said to have:** will, nearly, almost, should have, spat out, if, whether, I wonder, not sure; bought, carried along, a habit. "I haven't taken it yet" is still to come and goes on ringing; "did not take it today" is left out. The answer says that nothing is marked and that it rings as before, and the sentence stands in the answer to "Did I take it?".
4. **Somebody else's tablet never marks one's own,** in any script. Who is named beside it is enough for a question.
5. **Of two hours a day it is the one that was said,** and otherwise it is asked.
6. **Taken twice, or thrown up: the mark stands,** and one line beside it points to a pharmacist or a doctor, in C2's words. Nothing is said about the next dose. Without the mark the tablet would ring again, and that would be advice. Two hours that are over and unmarked are what "twice" meant, and get no line. The sentence stands before every later answer about that tablet.

**Weighed**
| | For | Against |
| --- | --- | --- |
| Ask the reader for more: a doubt, a day for each | it knows every language | nobody checks it, and it was wrong here |
| One day for the whole sentence, from the words | small | that was the first mend, and "the doctor comes on Monday" marked Monday |
| **The sentence in parts, and doubt marks nothing** | wrong only towards one ring too many | word lists, and a question more now and then |

**Not proven.** No native speaker has read the words. "I think I took it" marks nothing, and some people will find that slow. The words for a doubt are known in nine languages; in others the reader is believed.

**What would change our mind.** If people press "Taken" a second time after saying it, the words for a doubt are too many.

Held by: `packages/engine/test/dose-mark.test.ts` "a day counts where it stands"; `packages/engine/test/dose-mark.test.ts` "where both days could be"; `packages/engine/test/dose-mark.test.ts` "of two that were taken both"; `packages/engine/test/dose-mark.test.ts` "a promise, a doubt"; `packages/engine/test/dose-mark.test.ts` "in any script"; `packages/engine/test/dose-mark.test.ts` "two hours a day"; `packages/engine/test/dose-mark.test.ts` "points to who can judge it"; `packages/engine/test/dose-table.test.ts` "for every medicine".
