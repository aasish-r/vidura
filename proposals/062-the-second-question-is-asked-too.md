# 062 The second question is asked too

**When: now, after #110. Size: two or three hours with its tests.** For whoever holds `turn.ts`. It is so on `build/issue-86n` 0636cfac, on `step9` 86dd099e, and online (b28c0db2).

**What is wrong.** When a sentence holds two things that each have to be asked about, only the first is asked. The second is not filed, not asked and not mentioned. In `resolve`, most questions go through `wonder`, which keeps the first and drops every later one: `p.question ??= ...`. A comment there says that the second thing "waits in the words, which are kept". The words are kept, but nobody is told that something in them is still open. #107 mended this for a missing day, and #108 and #110 for a medicine whose days or hour are asked. Each new kind of question has to remember it anew.

**Proof.** The real engine, Wednesday 23 December 15:26, a stand-in for the model that reads **everything rightly**:

> "Take calcium every Sunday at 8 pm and iron every day at 8 pm"
>
> "Calcium, every Sunday, at 20:00. Is that right?" **Yes**
>
> "Noted. I will put the calcium in your day at 20:00 every Sunday."

The iron is nowhere. Said the other way round, both are asked and both are filed.

Eight things that are each asked about when said alone (a weekly medicine, one that Vidura does not know, one with no hour, one at a second hour, two payments without a sum, an appointment to move, a day that is past), every pair, both orders, with "and" and as two sentences. Every question is answered:

| | One of the two is lost without a word |
| --- | --- |
| `step9` 86dd099e | 60 of 112 |
| `issue-86n` 0636cfac | 60 of 112 |
| with the mend | **8** of 112 |

**What it costs to leave it.** A tablet that never rings, after "Noted". A payment that is missing from the month. The person has every reason to believe that both were taken down.

**The smallest change,** tried and thrown away, two places in `turn.ts`:

1. `wonder` puts a later question behind the first, as `askDay` already does.
2. An answer that is typed ("640", "Friday") says that it was the answer: `{ ...await commit([chosen(deed)], ...), answers: true }`. Without this, what waits behind "How much was it?" is never reached, because only the answers about an hour and a yes or no say so today.

**The 8 that are left** are asked, but the typed answer does not reach them: the question about a sum comes back under the first sentence, after "Friday" was said in another one, and `askedBy` looks only at the sentence just before. That is a third step, and smaller than the other two.

**A door to close behind it:** `behind`, `askDay` and `wonder` are then nearly one function. With one, a new kind of question cannot forget the second thing.

**Tests with both changes in:** all 418 of `assistant` and all 1,317 of `engine` are green on 0636cfac, and none had noticed the fault. The planted faults, lint, the size of an opening and the browser tests were not run.

**To bring along:** the table of 112 as a test, and a planted fault that puts `??=` back.

**Not tried:** the page itself, a real model, three things in one sentence, languages other than English, how many questions in a row a person will bear.

**The four questions:** nothing new is read, kept or sent.
