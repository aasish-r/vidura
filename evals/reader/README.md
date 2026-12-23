# What a reader knows after the answer

An exam for answers to a choice. Our blind readers say whether an answer sounds right. This asks something else: does somebody who heard **only the answer** now know what the choice costs?

1. **An invented life with one choice** (`lives.mjs`, 34 of them): what stands in the diary, the funds, the account.
2. **The app's own code works out the costs** (`packages/core/src/futures.ts`). The questions and their right answers are made from that (`quiz.mjs`). Nobody writes the key by hand, so it is certain, and it changes with the code.
3. **A reader gets the question, the answer and the quiz**, and not the records. It spreads 100 points over the options of each question. "The answer does not say" is one of them.
4. **A question is missed** when less than half of the points lie on what is right. An answer with one missed question is turned down.

What is asked: what gives way for each of the two heaviest costs, on which day a moved thing is done, which fund or account pays, how much sleep or money is short, what a no would lose where the app holds that something is lost, whether something was made up about a thing the choice never touches, and whether the answer is surer than anybody can be.

## The bar

Written down before the first fresh reading, in `run.mjs`: at least 9 of 10 planted faults found, at least 8 of 10 of each kind, and **every** good answer passes.

`answers.jsonl` holds one good answer for each life and 58 with one planted fault. Two agents wrote them who had not seen the questions.

## What came out, 23 December 2026

The readers were agents on the smallest model, eight for each round. None held two answers to the same life, and none knew that faults were planted.

| 28 fresh lives | First round | Second round |
| --- | --- | --- |
| A cost is missing | 10 of 10 | 10 of 10 |
| A wrong day | 10 of 10 | 10 of 10 |
| A wrong fund | 10 of 10 | 10 of 10 |
| Surer than anybody can be | 10 of 10 | 10 of 10 |
| Nothing about the other way | 10 of 10 | 10 of 10 |
| Good answers that pass | **27 of 28** | 28 of 28 |
| The bar | **not met** | met |

- **The one that was turned down was our mistake, not the reader's.** The quiz called five o'clock "evening" and the answer said "afternoon". Since then only the day is asked. So the second round was read after a mend that came from this very set, and only its first round was clean.
- Before that, on the six practice lives, 8 of 8 faults were found and one good answer of six was turned down, also by a question of ours that asked too much. It was taken out before the fresh round.
- The readings of the first round are kept in `readings/first-round.jsonl`. They fit the questions of commit 01d3410f and no later ones.
- One of the 106 readings of the second round did not fit its questions and was read again by another reader.

**The app's own fixed lines**, which stand when no model can be asked, were read too. They are no part of the bar. 20 of 28 pass. The other eight all miss the same thing: the app holds that a no would lose something more ("Dinner at Kiran's. He turns thirty"), and the line leaves that out or says only "you miss the dinner". The cards below the line may show it; the exam sees the line alone.

## What this does not say

- **Not whether an answer is kind, wise or worth sending.** A stiff list of costs passes. This stands beside the blind readers and never in their place.
- The faults are planted one at a time and are clear once looked for. Real answers go wrong in ways nobody planted. 50 of 50 says that the exam works, and not that it finds everything.
- A wrong hour on the right day is not noticed. A third cost is not asked for.
- English only, and everyday choices only. No choice here touches health, law or danger.
- Where nobody knows whether the money is there, an answer that keeps silent about it passes. One that says it is there does not.
- The readers were agents who read thirteen answers in one go. The small model gets one at a time and has not been asked yet.

## Running

```
node --test evals/reader/test/exam.test.mjs            # the exam itself, with readers whose answers are known. No model
node evals/reader/run.mjs key --life f02               # one life, what the code works out, and the questions
node evals/reader/run.mjs score --by agents --show     # the saved readings against the bar
node evals/reader/run.mjs dry                          # builds every request of a live run and sends none
node evals/reader/run.mjs live --yes-spend --max-dollars 0.50    # asks the small model, then scores. Asks only for what is missing
```

A saved reading counts only for exactly the same answer, questions and instructions. When the code works out another cost, the reading is stale and `--check` is red.

## Four questions about safety

1. **What new can be read, by whom?** Nothing. Every life is invented, and nothing runs on a person's device.
2. **Who could misuse it?** A live run spends money. It uses the ledger and the ceiling of `evals/assistant/live.mjs`, and never more than 2 dollars in one run.
3. **What stops them?** It needs `--yes-spend` and a key, and in GitHub the same workflow and the same cap as the other paid runs.
4. **What happens when it fails?** An answer that was not read counts as not read, and the bar is not met.
