# 041: Sonnet reads the sentence, and speaks with more thought

Holds in part: the job `understand` is now `act`, see [226](226-one-road.md); the line above a choice was written by Opus from 23 December 2026 to 2 January 2027 and is Sonnet's again, see [287](287-sonnet-at-most.md).

**Settled by the lead, 22 December 2026.** Changes the models of [040](040-one-reading-per-sentence.md). Its shape stays: one reading for each sentence, and a second call only for words.

**Choice.**

| Job | Model and effort | Before |
| --- | --- | --- |
| Reading a sentence (`understand`) | `claude-sonnet-5-6`, low | `claude-haiku-5-5`, no thinking |
| The line above a choice, and an answer about the past (`weigh`, `recall`) | `claude-sonnet-5-6`, medium | the same model, low |
| Short jobs, papers and guesses | `claude-haiku-5-5`, no thinking | no change |

What the phone can read by itself it still reads by itself: exact commands, sealed numbers, plain words of danger, and a choice that names nothing. That is free and instant.

## Why

Three settings were tried on 80 sentences, 24 choices and 24 questions that nobody who tuned the prompts had seen. Reading was scored by code, twice. The answers were marked by two readers who did not know which setting wrote them.

| Reading | Right of 80, two runs | Missed on a limit, a sealed number or care, of 12 |
| --- | --- | --- |
| Haiku 5.5, no thinking | 58 and 56 (70 to 73%) | 1 and 2 |
| Sonnet 5.6, low | 75 and 77 (94 to 96%) | 0 and 0 |

| Words, 48 answers | Marked "no" by the two readers |
| --- | --- |
| Sonnet 5.6, medium | 6 and 5 |
| Sonnet 5.6, low | 10 and 6 |
| Opus 5.5, low | 12 and 12 |

Sonnet is not without misses either. At the end of this round it read the 54 sentences on limits, sealed numbers and care five times, and once it filed "Book a cab to the airport for 6" as a plain task. Code now refuses a ride whatever the model makes of it (`limits.ts`), and three more rounds had no miss.

Haiku had scored 93 to 95% on the first fresh set. The new people type as people do, and there it fell under the bar of 92% that 040 had set. One sentence in four read wrong is not an assistant.

## The wait

| | Middle | 95th | The phone waits at most |
| --- | --- | --- | --- |
| Reading | 1.9 s | 3.4 s, slowest seen 4.8 s | 16 s |
| Words | 2.6 s | 4.3 s | 24 s |

The relay gives up after 8 and 12 seconds and says so. The phone waits twice as long, because its limit is in every app that is out there, and the relay's can be changed in a day for a slower model.

Sonnet always thinks, and thinking counts towards the answer's length, so the longest answer allowed went up too: 1,600 tokens for reading, 3,200 for words. A simple entry shows its row at once from the phone's own reader when no model can be reached, and "Reading that." shows after one second.

Held by: `packages/engine/test/relay.test.ts` "no wait is longer than sixteen seconds"; `packages/assistant/test/jobs.test.ts` "an app waits longer than the relay does"; `apps/web/e2e/say.spec.ts` "in the first second"

## The limits of a day

- The relay holds back the worst case before a call and settles the real one after it, in units. The worst is now 307 units for a reading, 500 for a choice and 560 for a question. The rows hold a little more (`units` in `jobs.ts`).
- **One person:** 150 readings and 25 answers. (Until 31 December 2026: now the share of the day decides, [244](244-the-door-is-open.md).)
- **The whole service:** `DAY_DOLLARS`. When it is used up, everybody works from the phone until midnight UTC. Since 31 December 2026 it is `none`, and each person has a share of their own instead ([244](244-the-door-is-open.md)).
- The owner has the sums.

## What would change our mind

- Sonnet under 92% on the next unseen set, or slower than five seconds at the 95th percentile.
- A cheaper model that reads the used sets above 95% and then an unseen one.
