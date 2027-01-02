# 287: Sonnet at most, and Haiku for small jobs

**Decided by the owner, 2 January 2027:** "if opus is being used to understand the sentences change it. Sonnet only. Anything more than this is not needed I feel. We are not doing complex research. We are just using some intelligence in day to day life. Sonnet and haiku for smaller tasks should be fine."

## The choice

- Sentences were read by Sonnet already. **The two jobs that Opus had, the line about a choice (`weigh`) and the sentence behind ours (`careful`), go to Sonnet 5.6 at medium effort.** All four jobs are Sonnet now.
- Medium and not high: [150](150-understood-first-and-looked-at-twice.md) measured a middle wait of 4.6 seconds for Sonnet at high.
- `weigh` has the limits of `recall`, which Sonnet at medium does already: 3,200 tokens and 12 seconds. `careful` has those of `act`: 2,400 tokens and 10 seconds. Thinking counts towards the tokens.
- Both jobs have a new version. Their fields and answers are the same.
- Opus is out of the table of jobs, the prices and the settings that a test run may try. The record of a finished test ([evals/dreaming](../../evals/dreaming/README.md)) still names it, so that its saved answers can be found. A new run there asks Sonnet.
- Haiku stays allowed. No job uses it today.

## The price, which the owner accepts

Two blind readers, the same 56 questions ([150](150-understood-first-and-looked-at-twice.md)):

| | "Yes", by each |
| --- | --- |
| Opus 5.6, medium | 43 and 42 |
| Sonnet 5.6, medium | 37 and 36 |

So about one answer in ten that was good may be less good. Those readers saw the instructions of that day. Today's were not tried with Sonnet, and the wait was not measured. No saved answer was lost: the six about a choice that still fit had been written by Opus and are stale now, as the others were.

## What would change our mind

People who say that the answers to their choices are not good.

Held by: `packages/assistant/test/jobs.test.ts` "only the two models this product may use"
