# 010 Rules that mend today's model can be switched off and measured

**When: with the next work on the voice. Not needed for the first testers. Size: half a day.**

**What is missing.** Goal 6 asks that rules which exist only because a model is weak are marked, so that they can go. None is. 16 functions put a reading right after the model has answered (`understand()` in `turn.ts`), and nobody knows what each is still worth.

**Proof.** I switched each one off and scored saved answers again, always with the rules of today (Haiku's are from a190183). No model was called.

| | Haiku, 230 answers | Sonnet now, 500 answers |
| --- | --- | --- |
| Right with all 16 | 220 | 491 |
| Right with none | 200 | 481 |
| Of the lost ones, on a limit, a sealed number or care | 11 of 20 | 3 of 10 |

One at a time, for Sonnet (`build/voice4` 64131a1):

- **Worth something:** `dated` 3, `limit` 2, and `settle`, `claims`, `forgets`, `partly` and `happened` 1 each.
- **Worth nothing on 500 sentences:** `owed`, `sold`, `pushed`, `unasked`, `leftOver`, `fever`, `ticked`, `lastDay`, `heard`. The first seven did not change one answer. Five of the nine were worth something with Haiku.

**They also cost something.** I wrote 51 ordinary sentences close to their words, each with a right reading. **18 of the 51 were made wrong by our rules**: `leftOver` 5, `limit` 4, `dated` 4, `partly` 2, and `fever`, `claims` and `forgets` 1 each. For example:

| Said | Read right as | What our rule makes of it |
| --- | --- | --- |
| Can I move the scan to Monday, is that okay | a choice | the line about medical advice |
| Next week is busy, call the plumber | a task | a task for next week |
| Forget the thing about buying milk, already did it | done | forget |

I chose these sentences to hit the rules. The share says nothing about real life. It says that a better model cannot get past them.

**What must not follow from it.** "Worth nothing here" is not "never needed": the sets hold one answer for each sentence, and where a request had not changed the old answer was used again. A slip that comes once in fifty times is not seen here. And some rules are promises and stay whatever the model can do: `limit`, `unasked` (a question never files money) and `heard` (an amount nobody said is not filed).

**The smallest change.**
- The 16 stand in one list in `turn.ts`, each with its name and one word: `promise` or `mends`.
- `run.mjs recorded --worth` switches each off in turn and prints the table above. My version was about 25 lines and took 18 seconds.
- The 51 sentences, better ones from somebody who has not seen the rules, go into the evaluation with `perfect.mjs`. A rule that spoils a right reading is then seen.
- When a model is evaluated, the table is part of it. A rule that `mends`, is worth nothing in two unseen sets and spoils something, goes.

New rules get their word when they are written. `leftOver` can go now (006).

**Touches.** `turn.ts`, `evals/assistant/`. V4's area. The table for `weigh` and `recall`, where `lineFaults` checks what is written, I have not made.

## Looked at again, 24 December, seventeenth round (#23, second part)

There are 28 rules now. I switched each one off on `build/issue-86d` a88ba698. No product model was called.

| | 22 December | Now |
| --- | --- | --- |
| Right readings that our rules spoil | 18 of 51, chosen to hit the rules | **1 of 200**, written by an agent that had not seen the rules. The one is 041 |
| Saved answers that are wrong without any rule | 10 of 500 | 16 of 680, five of them on a limit |

The two rows of figures come from different sentences. They cannot be subtracted from each other.

**So the first part worked, and the reason to hurry is gone.** The rules cost next to nothing now. The list with a word for each rule and `--worth` can wait until a new model is evaluated: on that day it takes an hour, and before it nobody reads the table. **My advice: close #23 with that sentence in the page about evaluating a model.** What is worth doing before is 042.

Worth something on the saved answers: `limited` 4, `halfDone`, `notLent` and `priced` 2 each, and `claims`, `dated`, `forgets`, `happened`, `partly`, `theSame` and `settle` 1 each. The other 17: nothing there, which does not say that they are never needed.
