# 041: Sonnet reads the sentence, and speaks with more thought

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
| Reading | 1.9 s | 3.4 s, slowest seen 4.8 s | 8 s (was 6 s) |
| Words | 2.6 s | 4.3 s | 12 s |

Sonnet always thinks, and thinking counts towards the answer's length, so the longest answer allowed went up too: 1,600 tokens for reading, 3,200 for words. A simple entry shows its row at once from the phone's own reader when no model can be reached, and "Reading that." shows after one second.

## What it costs

Dollars for a million tokens, read on platform.claude.com on 22 December 2026: input 2, cache write 2.50, cache read 0.10, output 10. The instructions are kept in the provider's cache for five minutes after each use. A call that finds them there is *warm*, and one that does not is *cold*.

Tokens are rounded averages from this round's runs over the evaluation sets, 305 of them readings.

| One call | New input | Instructions | Output | Warm | Cold |
| --- | --- | --- | --- | --- | --- |
| Reading | 80 | 3,750 | 150 | $0.0020 | $0.0110 |
| A choice | 150 | 3,480 | 255 | $0.0032 | $0.0116 |
| A question about the past | 100 | 2,700 | 200 | $0.0025 | $0.0090 |

**A person who says 25 sentences a day,** two of them choices and three of them questions about the past. No sentence is counted as read by the phone alone, so this is on the high side.

| How the calls fall | A day | A month of 30 days |
| --- | --- | --- |
| Always warm: many people use the service, so the instructions never leave the cache | $0.064 | **$1.90** |
| One person alone, in 12 short bursts a day: the first reading of each burst is cold, and so are the five answers | $0.21 | **$6.30** |
| One person alone, never two sentences within five minutes | $0.33 | **$9.80** |

With Haiku reading, the same person cost about $0.10 a month for readings when warm. So this choice costs between $1.40 and $8 a month for each person. This is arithmetic from measured tokens and a guessed day. Nobody has used it for a month.

## The limits of a day

- One unit is a hundredth of a cent. The relay holds back the worst case before a call and settles the real price after it. The worst is now 307 units for a reading, 500 for a choice and 560 for a question. The rows hold 350, 500 and 580.
- **One person:** 150 readings and 25 answers. That is about $0.38 on a day when all of it is used, warm, and about $1.90 when every call is cold. Those are average calls. If every call also ran to its longest allowed answer, it would be about $6, and then `DAY_DOLLARS` stops it first.
- **The whole service:** `DAY_DOLLARS` is 2, which is 20,000 units. That pays for about 31 people at 25 sentences each when warm, and about 10 when each is alone. Then everybody works from the phone until midnight UTC. Before it is opened to more than ten people, raise it.

## What would change our mind

- Sonnet under 92% on the next unseen set, or slower than five seconds at the 95th percentile.
- A bill above $5 a month for each person in real use. Then try, in this order: let the phone's own reader answer more of the plain entries, and shorten the reading prompt. Keeping the instructions in the cache for an hour costs more to write, and by our sums it does not help a person who is alone.
- A cheaper model that reads the used sets above 95% and then an unseen one.
