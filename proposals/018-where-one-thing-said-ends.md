# 018 Where one thing said ends and the next begins: one place, and the guards stay apart

**When: right after the join of voice, guardrails and medicine. Size: two hours. The answer to #48, for V4.**

**The question of #48.** Which is the smallest first step towards taking a sentence apart once, and what must stay on its own?

**What I found.** It is not sums or hours that a dozen rules read in a dozen ways: sums have one reader already (`amountsIn`). It is **where one part of a sentence ends**. Ten places cut it, each with its own list of commas and "and"s. On 680 saved sentences they disagree in 409.

**Proof that it hurts.** I took server3, keys3, voice4, guardrails, fix-medicine, ear and what-went together. Then 47 sentences, each two halves with "and" or "but" between them, in up to nine languages, given to four rules that put a reading right:

| Rule | Right today | With one cut |
| --- | --- | --- |
| `halfDone`: "the panel is finished **and** the frame is not done" | 8 of 18 | 17 of 18 |
| `leftOver`: "paid 5,000 **but** 15 left", in Spanish | 10 of 18 | 17 of 18 |
| `notLent`: "paid the rent **and** Ravi has not paid" | 0 of 5 | 5 of 5 |
| `sold`: "sold the bike **and** bought a pump" | 3 of 6 | 3 of 6 |

The first one fails in English too: with "but" the task stays open, with "and" it is ticked off. The second files 15 as spent. `sold` lacks words for buying, and that is another matter. These rules only count when the model has slipped; how often that is I did not measure. I chose the sentences to hit the cuts.

**The first step.** `clauses` in `check.ts` gets the joining words of all of them, and `leftOver`, `onTheList`, `halfDone` and `notLent` use it in place of their own. Five lines. I tried it:

- The assistant's 300 tests pass, and all sets give the same figures, 0 missed on a limit.
- Of 680 saved answers **one** changed, for the better: n19 is called "the insurance guy says 14,300 if we renew" and no longer "300 if we renew".
- With a fault in the one place (only the first part is given), 8 tests are red. So it is guarded.

**What stays on its own,** each with its own cut: the numbers that may leave (`numbers.ts`, `sealed.ts`, `pieces.ts`, `mask.ts`), danger (`care.ts`), a dose (`medicine.ts`, `dosed`), and what is not for Vidura (`guard.ts`). Two reasons:

1. **They ask another question.** A guard asks "do we know what this is?", and not to know is the safe answer. A rule about money asks "what is it worth?", and there a guess helps. In one place one of the two gets the wrong answer.
2. **The sets would not notice.** I put the same fault into the guards' cuts as well. Every set still said 0 missed on a limit, and only 2 of 85 tests were red. One mistake there would open several at once, almost unseen. *Those two tests are thin: worth a few more sentences with the dose in the second half.*

**Speed is no reason for it any more.** A sentence takes about 7 ms on this machine, all rules and the test's own work together. At least 40% of that is the search for secrets, which stays. Reading sums is 9%.

**After it,** only if a rule asks for it: where each part stands in the sentence, so that a rule can say which part a sum came from. I would not build that beforehand.

**Touches.** `check.ts`, `told.ts`, one test with the 47 sentences.
