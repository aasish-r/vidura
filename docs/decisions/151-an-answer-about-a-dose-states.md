# 151 An answer about a dose states what stands on record, and never says a bare yes or no

**Decided 23 December 2026 by the lead, for issues 69 and 77 h.**

**What happened.** Only the BP tablet was on record, and marked. "Did I take the thyroid tablet?" was answered with "Yes. You marked it at 10:00." On Wednesday "Did I take the BP tablet yesterday?" was answered for Wednesday. Each case could be mended by itself, and the next one was found within the hour. What was wrong was the form: "yes" answers a question that Vidura may have misunderstood, and whoever hears it leaves out a tablet or takes a second one.

**What holds from now on**
1. **Every line has the name, the day and, among several, the hour:** "BP tablet, today: marked at 10:00." No yes and no no stands in it. "Did I miss it?" and "Did I take two?" get the same statement, and it answers them.
2. **What is not on record comes first:** "I know of no thyroid tablet. Marked today: BP tablet, 10:00." So does somebody else's tablet. What is on record and not marked is named behind it. **Where nobody can tell for certain whether it is on record,** because the name is in another script, a slip away, or of another strength, that is said, and all marks of the day are listed with their names: "I am not sure which one you mean. Marked today: ..." None is picked. A general word alone ("the vitamin", "my tablets") is every one that is called so. **"Not marked" never stands without "I cannot tell whether you took it".** In doubt it is the unsure answer: a denial that is wrong is a second tablet, and the mark of another one is a tablet left out.
3. **It is a question about a dose only when a medicine is named in it,** by a word for one or by a name on record, or when it is a bare "it". No task is offered for one that was not read.
4. **The day is the one that was said.** One that is not understood is asked about. Every day but today has its date beside it. After midnight "last night" and "yesterday" can be two days, and both are shown.
5. **Nothing is denied that is marked,** also when nothing was due that day.
6. **What was said since and nobody read stands in the answer,** with its hour, whatever the marks say. A question is never quoted as something that was said: of a sentence that does both, only the half that tells is, and a doubt ("or was that the thyroid one?") stays whole.
7. **No model words it,** and a day that a reader gives counts only where the words say none. If the rules for this cannot be fetched, the question stays unread, and nothing else answers it.
8. **The day of a mark is in the words too.** "Took it yesterday", which a reader takes for today, is yesterday's. Where the words say a time that nobody can put a day to, nothing is marked, and the sentence stands in the answer.

**Weighed**
| | For | Against |
| --- | --- | --- |
| "Yes", with the name behind it | warm, and short | whoever hears only the first word is told what was not asked |
| Mend each case | small | that was tried, and the next reader found four more |
| **State the record** | true also when the question was misunderstood | drier, and longer with several tablets |

**Not proven.** No native speaker and no clinician has read the words. A few words for one illness are one in all the languages we answer in (thyroid, pressure, sugar, heart, iron, calcium, vitamin); for others a name in another language is denied, and what is on record stands behind it.

**What would change our mind.** If people do not find their answer in the statement, its order changes, and not the rule.

Held by: `packages/engine/test/dose-asked.test.ts` "the day that was said"; `packages/engine/test/dose-asked.test.ts` "what is not on record"; `packages/engine/test/dose-asked.test.ts` "after midnight both"; `packages/engine/test/dose-asked.test.ts` "when nothing was due"; `packages/engine/test/dose-asked.test.ts` "one thing told"; `packages/engine/test/dose-asked.test.ts` "a name fits by a word"; `packages/engine/test/dose-asked.test.ts` "nobody can match for certain"; `packages/engine/test/dose-asked.test.ts` "nobody offers to make a task"; `packages/engine/test/dose-asked.test.ts` "the day of a mark is in the words"; `packages/assistant/test/turn.test.ts` "never worded by a model".
