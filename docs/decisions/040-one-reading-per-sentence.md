# 040: One reading per sentence, a second call only for words

Holds in part: one reading for each sentence still, and a second call for words; the reading is the job `act`, not 28 verbs, see [226](226-one-road.md), and the line about a choice is written by Opus, see [150](150-understood-first-and-looked-at-twice.md).

**Proposed by R4. For the lead to accept.** Evidence: [`docs/research/r4.md`](../research/r4.md).

**Changed since by [041](041-sonnet-reads.md):** Sonnet 5.6 reads the sentence, not Haiku 5.5, and it words an answer at medium effort. One reading for each sentence, and a second call only for words, still stands.

**Choice.** Each sentence goes to Haiku 5.5 once, with thinking off, and comes back as a list of acts from 28 fixed verbs. The phone does all dates, sums, matching and writing. A choice, or a question about the past, makes a second call to Sonnet 5.6 at low effort. That call picks facts by id and writes one line without figures. The ceiling is Opus 5.5, and the first build has no job for it.

**Options weighed**

1. A router call, then a call for the job. The router must understand the sentence to route it, so this pays twice for the same work.
2. An agent loop with tools on the phone. It costs a round trip per step, and the model chooses what to read, which the design forbids.
3. One reading, then words if needed. Chosen.

**Why.** Lowest cost and fewest round trips. Every answer has a shape code can check. A stranger's text never reaches a call that can cause an act.

**What would change our mind.** On the first live run of `evals/`: Haiku below 92% right (try low effort, then Sonnet 5.5); or the Sonnet line slower than 5 seconds at the 95th percentile, or in the wrong shape more than 1% of the time (swap to Sonnet 5.5). In use: many questions that need several searches in a row.
